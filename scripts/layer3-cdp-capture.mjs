// scripts/layer3-cdp-capture.mjs: what Chromium itself says about a request the page makes, one row per request.
//
// Why: docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, section 2, Task 2a. The page's GET to the relay's /fd/matches ends net::ERR_FAILED 16 to 56 ms after it is sent
// in some loads and answers 200 in others (8 of 14 loads over two runs; 0 to 6 of 7 per probe run since 2026-12-03). Playwright's page.on('requestfailed') gives the error text and
// nothing else: "ERR_FAILED" is what Chromium writes for a blocked cross-origin read AND for several network failures, and a response it blocks emits no 'response' event at all.
// The Chrome DevTools Protocol does carry the difference: Network.loadingFailed has corsErrorStatus and blockedReason, Network.responseReceivedExtraInfo has the status and
// headers of the answer that arrived on the wire even when the page may not read it, and Network.requestWillBeSent has the stack that made the request (which of the two call
// sites, field.js 19285 or 22423, sent which of the two identical requests).
//
// Three parts. The PURE part (mapEvent, createRouter, summarizeCdpRequests, cdpCoverage, pickWire, frameList) turns protocol parameters into rows and is covered by --self-test and by
// the mutation harness next to this file (outbox/layer3-cdp-capture-mutation-2026-12-04.mjs). The BROWSER part (attachCapture) only wires the protocol's events to the router; it needs
// Chromium, so it is proven by running it against a local page whose "relay" answers in each of the ways that matter (outbox/layer3-cdp-capture-local-proof-2026-12-04.mjs), then by the
// runner's own output. attachCapture's wiring IS mutated, by the local proof's --mutants mode (7 edits: Network.enable, each of the five subscriptions, the match option; 8 of 8 runs
// as declared). Not mutated, stated so the gap is not inferred away (Rule 91): newCDPSession itself, and detach() (which tolerates exactly one failure, a target that is already gone).
//
//   node scripts/layer3-cdp-capture.mjs --self-test

// The answer's headers that say who answered and whether a page could read it. Nothing else is copied: a header value is never kept whole.
export const KEEP_WIRE_HEADERS = ['access-control-allow-origin', 'access-control-allow-methods', 'access-control-allow-headers', 'access-control-max-age', 'content-type', 'content-length',
  'content-encoding', 'server', 'cf-ray', 'cf-cache-status', 'age', 'retry-after', 'x-field-proxy', 'x-relay-error', 'x-cache-ttl', 'vary'];

export const EVENT_NAMES = ['Network.requestWillBeSent', 'Network.responseReceived', 'Network.responseReceivedExtraInfo', 'Network.loadingFailed', 'Network.loadingFinished'];

export function pickWire(headers) {
  const out = {};
  for (const [name, value] of Object.entries(headers || {})) {
    const k = String(name).toLowerCase();
    if (KEEP_WIRE_HEADERS.includes(k)) out[k] = String(value).slice(0, 120);
  }
  return out;
}

// CDP gives a stack as {callFrames:[{functionName, url, lineNumber (0-based), columnNumber (0-based)}], parent?: <stack>}. Flatten it through its async parents, 1-based, bounded.
export function frameList(stack, limit = 5) {
  const out = [];
  for (let s = stack; s && out.length < limit; s = s.parent) {
    for (const f of s.callFrames || []) {
      if (out.length >= limit) break;
      const file = String(f.url || '').split('?')[0].split('/').pop().slice(0, 60);
      out.push({ fn: f.functionName || '(anonymous)', file, line: (f.lineNumber | 0) + 1, col: (f.columnNumber | 0) + 1 });
    }
  }
  return out;
}

// One protocol event -> one raw record, or null for an event this module does not use. `at` is the receipt time the browser part measured; `ts` is the protocol's own
// monotonic clock (seconds), which is what the elapsed times below are taken from: two events can be received in a different order from the one they happened in.
export function mapEvent(name, p, at) {
  switch (name) {
    case 'Network.requestWillBeSent':
      return { ev: 'sent', requestId: p.requestId, at, ts: p.timestamp, url: String(p.request && p.request.url || '').slice(0, 200), method: p.request && p.request.method,
        type: p.type, initiatorType: p.initiator && p.initiator.type, frames: frameList(p.initiator && p.initiator.stack) };
    case 'Network.responseReceived': {
      const r = p.response || {};
      return { ev: 'received', requestId: p.requestId, at, ts: p.timestamp, status: r.status, protocol: r.protocol, connectionReused: r.connectionReused, connectionId: r.connectionId,
        remoteIPAddress: r.remoteIPAddress, fromServiceWorker: r.fromServiceWorker, fromDiskCache: r.fromDiskCache, headers: pickWire(r.headers) };
    }
    case 'Network.responseReceivedExtraInfo':
      return { ev: 'extra', requestId: p.requestId, at, statusCode: p.statusCode, headers: pickWire(p.headers), blockedCookies: (p.blockedCookies || []).length };
    case 'Network.loadingFailed': {
      const c = p.corsErrorStatus || {};
      return { ev: 'failed', requestId: p.requestId, at, ts: p.timestamp, errorText: p.errorText, canceled: !!p.canceled, blockedReason: p.blockedReason || null,
        corsError: c.corsError || null, failedParameter: c.failedParameter || null };
    }
    case 'Network.loadingFinished':
      return { ev: 'finished', requestId: p.requestId, at, ts: p.timestamp, encodedDataLength: p.encodedDataLength };
    default:
      return null;
  }
}

// Which events to keep. The protocol does not promise that an answer's extra-info event comes AFTER the request's announcement ("there is no guarantee whether requestWillBeSent or
// requestWillBeSentExtraInfo will be fired first", and the response side is documented the same way), so a response-side event for a request not yet announced is HELD, not
// dropped, and released right after the announcement if the URL matches. Whatever the router cannot store is counted in `dropped` and printed with the coverage: a silent cap
// reads as "everything was captured". `match` must not be a global or sticky RegExp (test() would carry lastIndex between calls).
export function createRouter({ match, max = 200, maxPending = 2000 }) {
  const tracked = new Set();
  const pending = new Map();
  const raw = [];
  let dropped = 0;
  let pendingCount = 0;
  const keep = (rec) => { if (raw.length < max) raw.push(rec); else dropped += 1; };
  return {
    raw,
    get dropped() { return dropped; },
    push(name, p, at) {
      const rec = mapEvent(name, p, at);
      if (rec === null) return;
      if (rec.ev === 'sent') {
        if (tracked.has(rec.requestId)) { keep(rec); return; }
        const early = pending.get(rec.requestId) || [];
        pending.delete(rec.requestId);
        pendingCount -= early.length;
        if (!match.test(rec.url)) return;
        tracked.add(rec.requestId);
        keep(rec);
        for (const e of early) keep(e);
        return;
      }
      if (tracked.has(rec.requestId)) { keep(rec); return; }
      if (pendingCount >= maxPending) { dropped += 1; return; }
      const held = pending.get(rec.requestId);
      if (held) held.push(rec); else pending.set(rec.requestId, [rec]);
      pendingCount += 1;
    },
  };
}

const ms = (from, to) => (typeof from === 'number' && typeof to === 'number' ? Math.round((to - from) * 1000) : null);

// Raw records -> one row per request, keyed by the protocol's requestId. Two requests for the same URL (the page sends two) are two rows. A redirect re-announces the
// same requestId and stays one row. An event for a request that was never announced makes no row and is counted.
export function summarizeCdpRequests(events) {
  const byId = new Map();
  let orphans = 0;
  for (const e of events) {
    if (e.ev === 'sent') {
      const known = byId.get(e.requestId);
      if (known) { known.redirects += 1; continue; }
      byId.set(e.requestId, { requestId: e.requestId, url: e.url, method: e.method || null, sentAt: e.at, sentTs: e.ts, initiatorType: e.initiatorType || null, frames: e.frames || [],
        redirects: 0, failed: null, received: null, extra: null, finished: false });
      continue;
    }
    const row = byId.get(e.requestId);
    if (!row) { orphans += 1; continue; }
    if (e.ev === 'failed') row.failed = { errorText: e.errorText, canceled: e.canceled, blockedReason: e.blockedReason, corsError: e.corsError, failedParameter: e.failedParameter, msAfterSend: ms(row.sentTs, e.ts) };
    else if (e.ev === 'received') row.received = { status: e.status, protocol: e.protocol, connectionReused: e.connectionReused, connectionId: e.connectionId, remoteIPAddress: e.remoteIPAddress,
      fromServiceWorker: e.fromServiceWorker, fromDiskCache: e.fromDiskCache, headers: e.headers, msAfterSend: ms(row.sentTs, e.ts) };
    else if (e.ev === 'extra') row.extra = { statusCode: e.statusCode, headers: e.headers, blockedCookies: e.blockedCookies };
    else if (e.ev === 'finished') row.finished = true;
  }
  const rows = [...byId.values()].map((r) => ({
    ...r,
    callSite: r.frames.length ? `${r.frames[0].fn}@${r.frames[0].file}:${r.frames[0].line}:${r.frames[0].col}` : `initiator:${r.initiatorType || 'unknown'}`,
    outcome: r.failed ? 'failed' : r.received ? 'responded' : 'none',
  }));
  return { rows, orphans };
}

// Rule 91: the line that goes with the rows says how many there were, and how many say what was on the wire.
export function cdpCoverage(summary) {
  const { rows, orphans } = summary;
  const dropped = summary.dropped || 0;
  const n = (o) => rows.filter((r) => r.outcome === o).length;
  const wire = rows.filter((r) => r.extra !== null).length;
  return `coverage: ${rows.length} requests seen; ${n('failed')} failed, ${n('responded')} responded, ${n('none')} with no outcome; ${wire} of ${rows.length} carry the answer's status from the wire; ${orphans} orphan event(s) ignored; ${dropped} event(s) dropped at the cap`;
}

// One line per request, for the run log. Everything on it is already in the row; nothing is added. `resp=` is the status of a Network.responseReceived event, which a blocked read does not
// get (the local proof, outbox/layer3-cdp-capture-local-proof-2026-12-04.mjs: CORS-blocked rows carry the wire status from the extra-info event and NO response event).
export function describeCdpRow(r) {
  let where = r.url;
  try { const u = new URL(r.url); where = u.pathname + u.search; } catch { where = String(r.url); }
  const head = `${r.method || '?'} ${where.slice(0, 90)} sent@${r.sentAt}ms ${r.callSite}`;
  const wire = r.extra ? r.extra.statusCode : '-';
  if (r.outcome === 'failed') {
    const f = r.failed;
    return `${head} -> failed ${f.errorText} cors=${f.corsError || '-'} blocked=${f.blockedReason || '-'} wire=${wire} resp=${r.received ? r.received.status : '-'} after ${f.msAfterSend}ms`;
  }
  if (r.outcome === 'responded') {
    const x = r.received;
    return `${head} -> responded ${x.status} ${x.protocol || '-'} reused=${x.connectionReused} wire=${wire} after ${x.msAfterSend}ms`;
  }
  return `${head} -> no outcome`;
}

// Over many page loads: in how many was the capture attached at all, how many /fd/ requests were seen, and in how many loads did one fail. loads: [{ fdCdp?: rows, fdCdpError?: string }].
// A load whose capture could not be attached has no fdCdp, and makes the roll-up incomplete: a run that was dispatched to measure the failure must not read as complete without it.
export function cdpRollup(loads) {
  const have = loads.filter((l) => Array.isArray(l.fdCdp));
  const rows = have.flatMap((l) => l.fdCdp);
  const n = (o) => rows.filter((r) => r.outcome === o).length;
  const withFailed = have.filter((l) => l.fdCdp.some((r) => r.outcome === 'failed')).length;
  return {
    attached: have.length, total: loads.length, complete: have.length === loads.length,
    line: `CDP capture attached in ${have.length} of ${loads.length} loads; ${rows.length} /fd/ requests seen (${n('failed')} failed, ${n('responded')} responded, ${n('none')} with no outcome); ${withFailed} of ${have.length} loads had a failed /fd/ request`,
  };
}

// The browser part. Attach BEFORE page.goto: Network.enable after the first request would miss it. `match` is a RegExp tested against the request URL; only matching requests are kept.
export async function attachCapture(ctx, page, { match, t0 = Date.now(), max = 200 } = {}) {
  const cdp = await ctx.newCDPSession(page);
  const router = createRouter({ match, max });
  for (const name of EVENT_NAMES) cdp.on(name, (p) => router.push(name, p, Date.now() - t0));
  await cdp.send('Network.enable');
  // detach() tolerates exactly one state: the target is already gone (the page or context was closed first), which is where a measurement ends anyway. Any other failure propagates.
  const detach = async () => {
    try { await cdp.detach(); } catch (e) { if (!/closed|detached|not attached/i.test(String(e && e.message))) throw e; }
  };
  return { router, summary: () => ({ ...summarizeCdpRequests(router.raw), dropped: router.dropped }), detach };
}

// ── self-test ───────────────────────────────────────────────────────────────────────────────────────────────────────
function selfTest() {
  let failed = 0;
  const check = (name, ok, detail) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
    if (!ok) { failed += 1; if (detail !== undefined) console.log(`      ${JSON.stringify(detail).slice(0, 400)}`); }
  };
  const URL_FD = 'https://relay.example/fd/matches?competitions=PL,BL1&dateFrom=2026-12-04&dateTo=2026-12-04';
  const URL_OTHER = 'https://relay.example/espn/scoreboard?sport=nba';
  const FD = /\/fd\//;
  // frames: [[function, 1-based line], ...], innermost first
  const stackOf = (frames) => ({ callFrames: frames.map(([fn, line]) => ({ functionName: fn, url: 'https://page.example/index.html?v=1', lineNumber: line - 1, columnNumber: 4 })) });
  const sentP = (id, ts, stack, url = URL_FD) => ({ requestId: id, timestamp: ts, type: 'Fetch', request: { url, method: 'GET' }, initiator: { type: 'script', stack } });
  const ev = (name, p, at) => mapEvent(name, p, at);

  // two requests for the SAME url. r1 is blocked (a CORS error, though its answer reached the wire as a 200), r2 is answered, r3 never gets an outcome.
  // The receipt times (the last argument) are deliberately NOT the protocol's own deltas (26 ms and 200 ms): a summary that used them would read 500 and 850.
  const events = [
    ev('Network.requestWillBeSent', sentP('r1', 100.000, stackOf([['fdFetch', 14521], ['fetchESPNScores', 19285]])), 4000),
    ev('Network.requestWillBeSent', sentP('r2', 100.050, stackOf([['fdPrefetchSoccerLive', 12330]])), 4050),
    ev('Network.requestWillBeSent', sentP('r3', 100.060, undefined), 4060),
    ev('Network.responseReceivedExtraInfo', { requestId: 'r1', statusCode: 200, headers: { 'Content-Type': 'application/json', Server: 'cloudflare', 'Set-Cookie': 'secret=1' }, blockedCookies: [] }, 4020),
    ev('Network.loadingFailed', { requestId: 'r1', timestamp: 100.026, type: 'Fetch', errorText: 'net::ERR_FAILED', canceled: false, corsErrorStatus: { corsError: 'MissingAllowOriginHeader', failedParameter: '' } }, 4500),
    ev('Network.responseReceived', { requestId: 'r2', timestamp: 100.250, response: { status: 200, protocol: 'h2', connectionReused: true, connectionId: 7, remoteIPAddress: '104.18.0.1', fromServiceWorker: false, fromDiskCache: false, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' } } }, 4900),
    ev('Network.responseReceivedExtraInfo', { requestId: 'r2', statusCode: 200, headers: { 'access-control-allow-origin': '*', 'cf-cache-status': 'HIT' }, blockedCookies: [] }, 4240),
    ev('Network.loadingFinished', { requestId: 'r2', timestamp: 100.260, encodedDataLength: 120 }, 4260),
  ];
  const s = summarizeCdpRequests(events);
  const byId = Object.fromEntries(s.rows.map((r) => [r.requestId, r]));
  check('cdp: two requests for the same URL are two rows, told apart by requestId', s.rows.length === 3 && byId.r1 && byId.r2 && byId.r1.url === byId.r2.url, s.rows.map((r) => r.requestId));
  check('cdp: a blocked response reads failed, with the CORS error and the status the wire carried',
    byId.r1.outcome === 'failed' && byId.r1.failed.corsError === 'MissingAllowOriginHeader' && byId.r1.failed.errorText === 'net::ERR_FAILED' && byId.r1.extra.statusCode === 200, byId.r1);
  check('cdp: a response that arrived reads responded, with its status, protocol and connection reuse',
    byId.r2.outcome === 'responded' && byId.r2.received.status === 200 && byId.r2.received.protocol === 'h2' && byId.r2.received.connectionReused === true && byId.r2.failed === null && byId.r2.finished === true, byId.r2);
  check('cdp: a request with no outcome reads none', byId.r3.outcome === 'none' && byId.r3.failed === null && byId.r3.received === null, byId.r3);
  check('cdp: milliseconds after send come from the protocol timestamps, not from the order of receipt',
    byId.r1.failed.msAfterSend === 26 && byId.r2.received.msAfterSend === 200, [byId.r1.failed.msAfterSend, byId.r2.received.msAfterSend]);
  check('cdp: the call site is the innermost frame of the initiator stack, and a request with no stack names its initiator type',
    byId.r1.callSite === 'fdFetch@index.html:14521:5' && byId.r2.callSite === 'fdPrefetchSoccerLive@index.html:12330:5' && byId.r3.callSite === 'initiator:script', [byId.r1.callSite, byId.r2.callSite, byId.r3.callSite]);
  check('cdp: the rows carry the answer headers that say who answered and whether a page could read it',
    byId.r1.extra.headers.server === 'cloudflare' && byId.r1.extra.headers['access-control-allow-origin'] === undefined && byId.r2.received.headers['access-control-allow-origin'] === '*' && byId.r2.extra.headers['cf-cache-status'] === 'HIT',
    [byId.r1.extra.headers, byId.r2.received.headers, byId.r2.extra.headers]);

  const late = summarizeCdpRequests([
    ev('Network.requestWillBeSent', sentP('q1', 5.0, stackOf([['f', 1]])), 10),
    ev('Network.responseReceived', { requestId: 'q1', timestamp: 5.1, response: { status: 200, protocol: 'h2', headers: {} } }, 110),
    ev('Network.loadingFailed', { requestId: 'q1', timestamp: 5.4, errorText: 'net::ERR_INCOMPLETE_CHUNKED_ENCODING' }, 410),
  ]).rows[0];
  check('cdp: headers and then a failure read failed, and keep both the response and the failure', late.outcome === 'failed' && late.received.status === 200 && late.failed.errorText === 'net::ERR_INCOMPLETE_CHUNKED_ENCODING', late);

  const redirected = summarizeCdpRequests([
    ev('Network.requestWillBeSent', sentP('d1', 1.0, stackOf([['f', 1]])), 1),
    ev('Network.requestWillBeSent', sentP('d1', 1.1, stackOf([['f', 1]])), 2),
  ]);
  check('cdp: a redirect that re-announces the same requestId is one row with redirects 1', redirected.rows.length === 1 && redirected.rows[0].redirects === 1, redirected.rows);

  const orphan = summarizeCdpRequests([ev('Network.loadingFailed', { requestId: 'nope', timestamp: 1, errorText: 'net::ERR_FAILED' }, 1)]);
  check('cdp: an event for a request never announced makes no row and is counted as an orphan', orphan.rows.length === 0 && orphan.orphans === 1, orphan);

  const deep = { callFrames: [1, 2, 3].map((n) => ({ functionName: `a${n}`, url: 'https://x/y.js', lineNumber: n, columnNumber: 0 })), parent: { callFrames: [4, 5, 6, 7].map((n) => ({ functionName: `b${n}`, url: 'https://x/z.js', lineNumber: n, columnNumber: 0 })) } };
  const fl = frameList(deep);
  check('cdp: frames are flattened through async parents and bounded to 5, 1-based, first frame first', fl.length === 5 && fl[0].fn === 'a1' && fl[0].line === 2 && fl[0].col === 1 && fl[3].fn === 'b4' && fl[4].fn === 'b5', fl);

  // distinct counts on purpose: 2 failed, 3 responded, 1 none, 4 carrying the wire answer. A count that swapped two of them, or read the wrong field, could not print this line.
  const synth = [
    ...[1, 2].map(() => ({ outcome: 'failed', extra: {} })), ...[1, 2, 3].map((i) => ({ outcome: 'responded', extra: i === 3 ? null : {} })), { outcome: 'none', extra: null },
  ];
  const wantCov = "coverage: 6 requests seen; 2 failed, 3 responded, 1 with no outcome; 4 of 6 carry the answer's status from the wire; 2 orphan event(s) ignored; 3 event(s) dropped at the cap";
  check('cdp: coverage counts failed, responded and none, how many carry the wire answer, the orphans and the events dropped at the cap',
    cdpCoverage({ rows: synth, orphans: 2, dropped: 3 }) === wantCov, cdpCoverage({ rows: synth, orphans: 2, dropped: 3 }));
  check('cdp: coverage with no dropped count reads 0 dropped', cdpCoverage({ rows: [], orphans: 0 }).endsWith('0 orphan event(s) ignored; 0 event(s) dropped at the cap'), cdpCoverage({ rows: [], orphans: 0 }));

  const h = pickWire({ 'Content-Type': 'a', 'Set-Cookie': 'secret', Authorization: 'Bearer x', 'X-Relay-Error': 'y'.repeat(300), Server: 'cloudflare' });
  check('cdp: only the named response headers are kept, lower-cased, bounded to 120 characters',
    Object.keys(h).sort().join(',') === 'content-type,server,x-relay-error' && h['x-relay-error'].length === 120 && !('set-cookie' in h) && !('authorization' in h), h);

  const f = mapEvent('Network.loadingFailed', { requestId: 'z', timestamp: 3, errorText: 'net::ERR_BLOCKED_BY_CLIENT', canceled: true, blockedReason: 'inspector', corsErrorStatus: { corsError: 'PreflightInvalidStatus', failedParameter: 'x' } }, 9);
  check('cdp: a loadingFailed event copies errorText, canceled, blockedReason, corsError and failedParameter',
    f.errorText === 'net::ERR_BLOCKED_BY_CLIENT' && f.canceled === true && f.blockedReason === 'inspector' && f.corsError === 'PreflightInvalidStatus' && f.failedParameter === 'x', f);
  check('cdp: an event this module does not use maps to null', mapEvent('Network.dataReceived', { requestId: 'z' }, 1) === null);

  // the run-log lines: exact strings, built by hand from the rows above (r1 blocked, r2 answered, r3 no outcome)
  const base = (sentAt, site) => `GET /fd/matches?competitions=PL,BL1&dateFrom=2026-12-04&dateTo=2026-12-04 sent@${sentAt}ms ${site}`;
  check('describe: a failed row names its error, CORS error, blocked reason, wire status, response status and time',
    describeCdpRow(byId.r1) === `${base(4000, 'fdFetch@index.html:14521:5')} -> failed net::ERR_FAILED cors=MissingAllowOriginHeader blocked=- wire=200 resp=- after 26ms`, describeCdpRow(byId.r1));
  check('describe: a responded row names its status, protocol, connection reuse, wire status and time',
    describeCdpRow(byId.r2) === `${base(4050, 'fdPrefetchSoccerLive@index.html:12330:5')} -> responded 200 h2 reused=true wire=200 after 200ms`, describeCdpRow(byId.r2));
  check('describe: a row with no outcome says so', describeCdpRow(byId.r3) === `${base(4060, 'initiator:script')} -> no outcome`, describeCdpRow(byId.r3));
  const long = describeCdpRow({ ...byId.r3, url: `https://relay.example/fd/matches?${'q=1&'.repeat(60)}` });
  check('describe: the URL is shown as path and query only, bounded to 90 characters', !long.includes('relay.example') && long.startsWith('GET /fd/matches?q=1&') && long.indexOf(' sent@') === 'GET '.length + 90, long.slice(0, 140));
  const failedRow = { outcome: 'failed' };
  // distinct counts on purpose (2 failed, 3 responded, 1 none), and TWO failed requests in ONE load, so "loads with a failed request" and "failed requests" read differently
  const respondedRow = { outcome: 'responded' };
  const rollup = cdpRollup([{ fdCdp: [failedRow, failedRow, respondedRow] }, { fdCdp: [respondedRow, respondedRow, { outcome: 'none' }] }, { fdCdpError: 'attach failed' }]);
  check('rollup: the capture attached in 2 of 3 loads, 6 requests (2 failed, 3 responded, 1 none), a failed request in 1 of 2 loads, and the roll-up is not complete',
    rollup.line === 'CDP capture attached in 2 of 3 loads; 6 /fd/ requests seen (2 failed, 3 responded, 1 with no outcome); 1 of 2 loads had a failed /fd/ request' && rollup.complete === false && rollup.attached === 2 && rollup.total === 3, rollup);
  const whole = cdpRollup([{ fdCdp: [] }, { fdCdp: [failedRow] }]);
  check('rollup: every load attached reads complete, and a load with no /fd/ request counts as attached', whole.complete === true && whole.attached === 2 && whole.line.startsWith('CDP capture attached in 2 of 2 loads; 1 /fd/ requests seen'), whole);

  // the router: which events are kept, in which order
  const done = (requestId, timestamp = 1) => ({ requestId, timestamp, encodedDataLength: 1 });
  const evs = (router) => router.raw.map((r) => `${r.ev}:${r.requestId}`);
  const r1 = createRouter({ match: FD });
  r1.push('Network.requestWillBeSent', sentP('o1', 1, undefined, URL_OTHER), 1);
  r1.push('Network.responseReceived', { requestId: 'o1', timestamp: 2, response: { status: 200, headers: {} } }, 2);
  r1.push('Network.loadingFinished', done('o1', 3), 3);
  check('router: a request whose URL does not match is ignored, with every later event for it', r1.raw.length === 0 && r1.dropped === 0, evs(r1));

  const r2 = createRouter({ match: FD });
  r2.push('Network.requestWillBeSent', sentP('a', 1), 1);
  r2.push('Network.responseReceived', { requestId: 'a', timestamp: 2, response: { status: 200, headers: {} } }, 2);
  r2.push('Network.loadingFinished', done('a', 3), 3);
  check('router: the events of a matching request are kept, in arrival order', evs(r2).join(',') === 'sent:a,received:a,finished:a', evs(r2));

  const r3 = createRouter({ match: FD });
  r3.push('Network.responseReceivedExtraInfo', { requestId: 'e', statusCode: 200, headers: {} }, 1);
  r3.push('Network.requestWillBeSent', sentP('e', 2), 2);
  const r3s = summarizeCdpRequests(r3.raw);
  check('router: a response-side event that arrives BEFORE its request is announced is kept, and follows the announcement',
    evs(r3).join(',') === 'sent:e,extra:e' && r3s.orphans === 0 && r3s.rows[0].extra !== null, [evs(r3), r3s.orphans]);

  const r4 = createRouter({ match: FD });
  r4.push('Network.responseReceivedExtraInfo', { requestId: 'h', statusCode: 302, headers: {} }, 1);
  r4.push('Network.requestWillBeSent', sentP('h', 2, undefined, URL_OTHER), 2);
  r4.push('Network.requestWillBeSent', sentP('h', 3), 3);
  check('router: an early event for a hop that does not match is discarded, not carried into a later matching hop of the same request', evs(r4).join(',') === 'sent:h', evs(r4));

  const r5 = createRouter({ match: FD });
  r5.push('Network.requestWillBeSent', sentP('k', 1), 1);
  r5.push('Network.requestWillBeSent', sentP('k', 2, undefined, URL_OTHER), 2);
  r5.push('Network.responseReceived', { requestId: 'k', timestamp: 3, response: { status: 200, headers: {} } }, 3);
  check('router: a later hop of a tracked request is kept even when its URL does not match', evs(r5).join(',') === 'sent:k,sent:k,received:k', evs(r5));

  const r6 = createRouter({ match: FD, max: 3 });
  r6.push('Network.requestWillBeSent', sentP('m', 1), 1);
  for (let i = 0; i < 4; i += 1) r6.push('Network.loadingFinished', done('m', 2 + i), 2 + i);
  check('router: past the cap, events are not stored AND are counted as dropped', r6.raw.length === 3 && r6.dropped === 2, [r6.raw.length, r6.dropped]);

  const r7 = createRouter({ match: FD, maxPending: 2 });
  for (const id of ['x1', 'x2', 'x3']) r7.push('Network.responseReceivedExtraInfo', { requestId: id, statusCode: 200, headers: {} }, 1);
  check('router: the store for events that came early is bounded, and what it cannot hold is counted as dropped', r7.dropped === 1 && r7.raw.length === 0, [r7.dropped, r7.raw.length]);

  // the bound is on what is held NOW, not on everything that was ever held: events released by an announcement give their places back
  const r9 = createRouter({ match: FD, maxPending: 2 });
  for (let i = 0; i < 2; i += 1) r9.push('Network.responseReceivedExtraInfo', { requestId: 'p', statusCode: 200, headers: {} }, 1);
  r9.push('Network.requestWillBeSent', sentP('p', 2), 2);
  for (let i = 0; i < 2; i += 1) r9.push('Network.responseReceivedExtraInfo', { requestId: 'q', statusCode: 200, headers: {} }, 3);
  check('router: events released by an announcement free their place in the bounded store', r9.dropped === 0 && evs(r9).join(',') === 'sent:p,extra:p,extra:p', [r9.dropped, evs(r9)]);

  const r8 = createRouter({ match: FD });
  r8.push('Network.dataReceived', { requestId: 'a' }, 1);
  check('router: an event name this module does not use is ignored without being counted', r8.raw.length === 0 && r8.dropped === 0);
  return failed;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href && process.argv.includes('--self-test')) {
  const failed = selfTest();
  console.log(failed === 0 ? '\nself-test: all checks passed' : `\nself-test: ${failed} check(s) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}
