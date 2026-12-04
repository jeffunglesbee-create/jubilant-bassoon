#!/usr/bin/env node
// Mutation proof for the --self-test of scripts/layer3-cdp-capture.mjs (Rule 90, MUTATE-FIRST-A: a check that has only ever passed has proven nothing).
//
//   node outbox/layer3-cdp-capture-mutation-2026-12-04.mjs        (from the repo root; no browser, no network)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// Why: docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, section 2, Task 2a. The capture module reads what Chromium says about the page's /fd/matches requests, and the
// diagnosis of the intermittent net::ERR_FAILED will rest on its rows (corsError, wire status, call site, connection reuse). Each mutant is a COPY of the module in a temp
// directory; nothing in the repo is modified. A mutant is run ONLY if every anchor occurs exactly once and the edit changed the text; otherwise the harness aborts (exit 2) rather
// than report. The checks a mutant must break are declared HERE, from the mechanism, before any run, and compared EXACTLY. "Broken" means "did not print PASS under its own name":
// a crash that stops the self-test before a check prints breaks that check too, and the declaration says so where it happens (X23).
//
// Two things the first test data could not have caught, found while declaring (and fixed in the module's own self-test BEFORE any mutant was run): the call-site check used a
// one-frame stack, so "first frame" and "last frame" were the same frame; and the receipt times equalled the protocol's own deltas, so a summary that took its milliseconds
// from the order events were RECEIVED in would have read the same numbers. Both would have survived as mutants. The data now has a two-frame stack and receipt times that differ.
//
// NOT mutated, stated so the gap is not inferred away (Rule 91): attachCapture itself (newCDPSession, the five cdp.on calls, Network.enable): it needs Chromium, so it is proven
// by outbox/layer3-cdp-capture-local-proof-2026-12-04.mjs and by the runner's own output. Also not mutated: the 200-character bound on a request URL in mapEvent; the default
// values of max (200) and maxPending (2000), which the checks exercise only with explicit small values; the exact membership of KEEP_WIRE_HEADERS beyond the five names the
// checks use; the rounding in ms().
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TARGET = path.join(REPO, 'scripts', 'layer3-cdp-capture.mjs');
const OUT = process.env.OUT || null;

// Check names are the text the self-test prints after PASS/FAIL; the declarations below name them by a unique prefix.
const C_ROWS = 'cdp: two requests for the same URL are two rows';
const C_FAILED = 'cdp: a blocked response reads failed';
const C_RESP = 'cdp: a response that arrived reads responded';
const C_NONE = 'cdp: a request with no outcome reads none';
const C_MS = 'cdp: milliseconds after send come from the protocol timestamps';
const C_SITE = 'cdp: the call site is the innermost frame';
const C_HDRROWS = 'cdp: the rows carry the answer headers';
const C_LATE = 'cdp: headers and then a failure read failed';
const C_REDIR = 'cdp: a redirect that re-announces the same requestId';
const C_ORPH = 'cdp: an event for a request never announced';
const C_FRAMES = 'cdp: frames are flattened through async parents';
const C_COV = 'cdp: coverage counts failed, responded and none';
const C_COV0 = 'cdp: coverage with no dropped count';
const C_PICK = 'cdp: only the named response headers are kept';
const C_MAPF = 'cdp: a loadingFailed event copies';
const C_MAPN = 'cdp: an event this module does not use maps to null';
const R_NOMATCH = 'router: a request whose URL does not match is ignored';
const R_ORDER = 'router: the events of a matching request are kept';
const R_EARLY = 'router: a response-side event that arrives BEFORE';
const R_DISCARD = 'router: an early event for a hop that does not match';
const R_HOP = 'router: a later hop of a tracked request is kept';
const R_CAP = 'router: past the cap';
const R_PEND = 'router: the store for events that came early is bounded';
const R_FREE = 'router: events released by an announcement free';
const R_UNUSED = 'router: an event name this module does not use';
const D_FAIL = 'describe: a failed row names its error';
const D_RESP = 'describe: a responded row names its status';
const D_NONE = 'describe: a row with no outcome says so';
const D_PATH = 'describe: the URL is shown as path and query only';
const ROLL = 'rollup: the capture attached in 2 of 3 loads';
const ROLL_ALL = 'rollup: every load attached reads complete';
// in the order the self-test prints them
const ALL = [C_ROWS, C_FAILED, C_RESP, C_NONE, C_MS, C_SITE, C_HDRROWS, C_LATE, C_REDIR, C_ORPH, C_FRAMES, C_COV, C_COV0, C_PICK, C_MAPF, C_MAPN,
  D_FAIL, D_RESP, D_NONE, D_PATH, ROLL, ROLL_ALL,
  R_NOMATCH, R_ORDER, R_EARLY, R_DISCARD, R_HOP, R_CAP, R_PEND, R_FREE, R_UNUSED];

// pickWire
const A_LOWER = "const k = String(name).toLowerCase();";
const A_KEEP = "if (KEEP_WIRE_HEADERS.includes(k)) out[k] = String(value).slice(0, 120);";
const A_BOUND = "out[k] = String(value).slice(0, 120);";
// frameList
const A_LINE = "line: (f.lineNumber | 0) + 1,";
const A_COL = "col: (f.columnNumber | 0) + 1 });";
const A_PARENT = "s = s.parent)";
const A_LIMIT = "if (out.length >= limit) break;";
const A_QUERY = ".split('?')[0]";
// mapEvent
const A_INIT = "initiatorType: p.initiator && p.initiator.type,";
const A_COR = "corsError: c.corsError || null,";
const A_BLK = "blockedReason: p.blockedReason || null,";
const A_CAN = "canceled: !!p.canceled,";
const A_STAT = "statusCode: p.statusCode, headers: pickWire(p.headers)";
const A_REUSE = "connectionReused: r.connectionReused, connectionId";
const A_PROTO = "protocol: r.protocol, connectionReused";
const A_DEFAULT = "default:\n      return null;";
// summarizeCdpRequests
const A_KNOWN = "const known = byId.get(e.requestId);";
const A_REDIRECT = "if (known) { known.redirects += 1; continue; }";
const A_ORPHAN = "if (!row) { orphans += 1; continue; }";
const A_MS_F = "failedParameter: e.failedParameter, msAfterSend: ms(row.sentTs, e.ts) };";
const A_MS_R = "fromDiskCache: e.fromDiskCache, headers: e.headers, msAfterSend: ms(row.sentTs, e.ts) };";
const A_FIN = "else if (e.ev === 'finished') row.finished = true;";
const A_OUT = "outcome: r.failed ? 'failed' : r.received ? 'responded' : 'none',";
const A_NONE = "r.received ? 'responded' : 'none'";
// describeCdpRow and cdpRollup (added after the first version of this harness; the roll-up line carries the same two counts as the coverage line, so the swap anchors below include
// the character that tells them apart: "seen;" in the coverage line, "seen (" in the roll-up)
const A_D_COR = "cors=${f.corsError || '-'}";
const A_D_WIRE = "const wire = r.extra ? r.extra.statusCode : '-';";
const A_D_RESP = "resp=${r.received ? r.received.status : '-'}";
const A_D_WHERE = "where = u.pathname + u.search;";
const A_D_BOUND = "where.slice(0, 90)";
const A_D_SENT = "sent@${r.sentAt}ms";
const A_D_NONE = "return `${head} -> no outcome`;";
const A_R_COMPLETE = "complete: have.length === loads.length,";
const A_R_WITHFAILED = "const withFailed = have.filter((l) => l.fdCdp.some((r) => r.outcome === 'failed')).length;";
const A_R_ATTACHED = "attached: have.length,";
const A_R_SWAP = "requests seen (${n('failed')} failed, ${n('responded')} responded";
const A_R_TOTAL = "${have.length} of ${loads.length} loads;";
// cdpCoverage
const A_SWAP = "requests seen; ${n('failed')} failed, ${n('responded')} responded";
const A_WIRE = "r.extra !== null";
const A_ORD = "${orphans} orphan event(s) ignored; ${dropped} event(s) dropped at the cap";
const A_DROPPED = "const dropped = summary.dropped || 0;";
// createRouter
const A_NOMATCH = "if (!match.test(rec.url)) return;";
const A_HOLD = "if (held) held.push(rec); else pending.set(rec.requestId, [rec]);";
const A_RELEASE = "keep(rec);\n        for (const e of early) keep(e);";
const A_DEL = "pending.delete(rec.requestId);";
const A_DEC = "pendingCount -= early.length;";
const A_CAP = "if (raw.length < max) raw.push(rec); else dropped += 1;";
const A_PENDBOUND = "if (pendingCount >= maxPending) { dropped += 1; return; }";
const A_HOPKEEP = "if (tracked.has(rec.requestId)) { keep(rec); return; }\n        const early";
const A_TRACKED = "if (tracked.has(rec.requestId)) { keep(rec); return; }\n      if (pendingCount";

const without = (...names) => ALL.filter((n) => !names.includes(n));

const MUTANTS = [
  { id: 'X1', why: 'pickWire keeps every header: a cookie or a credential would ride into a committed artifact',
    edits: [[A_KEEP, "out[k] = String(value).slice(0, 120);"]], broken: [C_PICK] },
  { id: 'X2', why: 'the 120-character bound is removed from pickWire',
    edits: [[A_BOUND, "out[k] = String(value);"]], broken: [C_PICK] },
  // X3 declares from the mechanism: the test data mixes cases ("Content-Type", "Server", and r2's "Access-Control-Allow-Origin"), so without the lower-casing the allow-list (lower case) matches none of them
  { id: 'X3', why: 'header names are no longer lower-cased: a header sent as "Server" or "Access-Control-Allow-Origin" is dropped by the allow-list',
    edits: [[A_LOWER, "const k = String(name);"]], broken: [C_PICK, C_HDRROWS] },
  { id: 'X4', why: 'a frame line is not made 1-based: every call site reads one line early',
    edits: [[A_LINE, "line: (f.lineNumber | 0),"]], broken: [C_FRAMES, C_SITE, D_FAIL, D_RESP] },
  { id: 'X5', why: 'a frame column is not made 1-based',
    edits: [[A_COL, "col: (f.columnNumber | 0) });"]], broken: [C_FRAMES, C_SITE, D_FAIL, D_RESP] },
  { id: 'X6', why: 'async parent stacks are not followed: the frames that say which function CALLED the one that fetched are lost',
    edits: [[A_PARENT, "s = null)"]], broken: [C_FRAMES] },
  { id: 'X7', why: 'the 5-frame bound is removed from the inner loop (the outer loop only checks between stacks): 7 frames come back',
    edits: [[A_LIMIT, ""]], broken: [C_FRAMES] },
  { id: 'X8', why: 'the query string stays in a frame file name: "index.html?v=1" instead of "index.html"',
    edits: [[A_QUERY, ""]], broken: [C_SITE, D_FAIL, D_RESP] },
  { id: 'X9', why: 'initiatorType is dropped: a request with no stack reads "initiator:unknown" and the parser/preflight/script distinction is lost',
    edits: [[A_INIT, "initiatorType: undefined,"]], broken: [C_SITE, D_NONE] },
  { id: 'X10', why: 'the CORS error is dropped from a failed request: a blocked read would read as a bare ERR_FAILED, the ambiguity this module exists to remove',
    edits: [[A_COR, "corsError: null,"]], broken: [C_FAILED, C_MAPF, D_FAIL] },
  { id: 'X11', why: 'blockedReason is dropped from a failed request',
    edits: [[A_BLK, "blockedReason: null,"]], broken: [C_MAPF] },
  { id: 'X12', why: 'canceled is dropped from a failed request: a page-initiated abort would read as a network failure',
    edits: [[A_CAN, "canceled: false,"]], broken: [C_MAPF] },
  { id: 'X13', why: 'the wire status is dropped from the extra-info event: "the answer was a 200" could no longer be told from "nothing arrived"',
    edits: [[A_STAT, "statusCode: undefined, headers: pickWire(p.headers)"]], broken: [C_FAILED, D_FAIL, D_RESP] },
  { id: 'X14', why: 'connectionReused is dropped: the stale-connection hypothesis could not be read',
    edits: [[A_REUSE, "connectionReused: undefined, connectionId"]], broken: [C_RESP, D_RESP] },
  { id: 'X15', why: 'the protocol (h2/h3/http/1.1) is dropped',
    edits: [[A_PROTO, "protocol: undefined, connectionReused"]], broken: [C_RESP, D_RESP] },
  { id: 'X16', why: 'a request that got headers and then failed reads responded (precedence reversed): a truncated body would read as success',
    edits: [[A_OUT, "outcome: r.received ? 'responded' : r.failed ? 'failed' : 'none',"]], broken: [C_LATE] },
  // X17 declares from the mechanism, and the mechanism is a CRASH: r3 reads "responded" with no response in it, so describeCdpRow(r3) reads received.status of null, and the
  // self-test stops at D_NONE: C_NONE prints FAIL, every check printed between C_NONE and D_NONE still passes, and every check from D_NONE on never prints.
  { id: 'X17', why: 'a request with no outcome reads responded: a request still in flight would read as answered (and the run-log line for it throws)',
    edits: [[A_NONE, "r.received ? 'responded' : 'responded'"]],
    broken: [C_NONE, D_NONE, D_PATH, ROLL, ROLL_ALL, R_NOMATCH, R_ORDER, R_EARLY, R_DISCARD, R_HOP, R_CAP, R_PEND, R_FREE, R_UNUSED] },
  { id: 'X18', why: 'the failure time is taken from the order of receipt, not the protocol clock: 500 ms where the protocol says 26',
    edits: [[A_MS_F, "failedParameter: e.failedParameter, msAfterSend: ms(row.sentAt / 1000, e.at / 1000) };"]], broken: [C_MS, D_FAIL] },
  { id: 'X19', why: 'the response time is taken from the order of receipt, not the protocol clock: 850 ms where the protocol says 200',
    edits: [[A_MS_R, "fromDiskCache: e.fromDiskCache, headers: e.headers, msAfterSend: ms(row.sentAt / 1000, e.at / 1000) };"]], broken: [C_MS, D_RESP] },
  { id: 'X20', why: 'orphan events are no longer counted: the coverage line could not say events had no request',
    edits: [[A_ORPHAN, "if (!row) { continue; }"]], broken: [C_ORPH] },
  { id: 'X21', why: 'a redirect is no longer counted: redirects stays 0',
    edits: [[A_REDIRECT, "if (known) { continue; }"]], broken: [C_REDIR] },
  { id: 'X22', why: 'the finished flag is never set',
    edits: [[A_FIN, ""]], broken: [C_RESP] },
  // X23 declares from the mechanism, and the mechanism is a CRASH: the second and third request for the same URL are skipped, so the self-test's byId.r2 is undefined and the very
  // next check (C_RESP) throws; C_ROWS prints FAIL (1 row, not 3) and C_FAILED PASSES (r1's events still find their row), and no later check prints. Broken: all but C_FAILED.
  { id: 'X23', why: 'a request whose URL is already seen is skipped (rows keyed by URL, the premise the whole design rests on: the page sends TWO identical requests): rows read 1 of 3 and the self-test crashes on the next check',
    edits: [[A_KNOWN, "const known = byId.get(e.requestId);\n      if (!known && [...byId.values()].some((r) => r.url === e.url)) continue;"]], broken: without(C_FAILED) },
  { id: 'X24', why: 'the failed and responded counts are swapped in the coverage line',
    edits: [[A_SWAP, "${n('responded')} failed, ${n('failed')} responded"]], broken: [C_COV] },
  { id: 'X25', why: 'the wire-carried count is inverted: it counts the rows that carry NO wire answer',
    edits: [[A_WIRE, "r.extra === null"]], broken: [C_COV] },
  { id: 'X26', why: 'the orphan and dropped counts trade places in the coverage line',
    edits: [[A_ORD, "${dropped} orphan event(s) ignored; ${orphans} event(s) dropped at the cap"]], broken: [C_COV] },
  { id: 'X27', why: 'a summary with no dropped count prints "undefined event(s) dropped"',
    edits: [[A_DROPPED, "const dropped = summary.dropped;"]], broken: [C_COV0] },
  // X28 declares from the mechanism: without the match filter every announcement is tracked, so the non-matching request o1 is kept (R_NOMATCH) and r4's early event is released into the
  // first hop and the second hop is kept too (R_DISCARD); r5's hops are tracked either way
  { id: 'X28', why: 'the URL match is removed: every request in the page is kept, and the 200-event cap is spent on non-/fd/ traffic',
    edits: [[A_NOMATCH, ""]], broken: [R_NOMATCH, R_DISCARD] },
  // X29-X30: R_FREE also breaks, because it expects the two early events to follow the announcement in order
  { id: 'X29', why: 'an event that arrives before its request is announced is not stored: the answer headers of a blocked request would be lost whenever the protocol delivers them first',
    edits: [[A_HOLD, "if (held) held.push(rec); else void 0;"]], broken: [R_EARLY, R_FREE] },
  { id: 'X30', why: 'held events are released BEFORE the announcement: the summary would see them with no row and call them orphans',
    edits: [[A_RELEASE, "for (const e of early) keep(e);\n        keep(rec);"]], broken: [R_EARLY, R_FREE] },
  { id: 'X31', why: 'held events are not deleted when the announcement arrives: an early event for a non-matching hop is carried into a later matching hop of the same request',
    edits: [[A_DEL, ""]], broken: [R_DISCARD] },
  { id: 'X32', why: 'the held-events counter is not decremented on release: the bound becomes "ever held", and a long page load silently stops holding anything',
    edits: [[A_DEC, ""]], broken: [R_FREE] },
  { id: 'X33', why: 'the cap is off by one: max + 1 events are stored',
    edits: [[A_CAP, "if (raw.length <= max) raw.push(rec); else dropped += 1;"]], broken: [R_CAP] },
  { id: 'X34', why: 'events past the cap are dropped without being counted: the coverage line would read "0 dropped" over a truncated capture',
    edits: [[A_CAP, "if (raw.length < max) raw.push(rec); else void 0;"]], broken: [R_CAP] },
  { id: 'X35', why: 'the bound on held events is removed: unbounded memory on a page with many early events',
    edits: [[A_PENDBOUND, ""]], broken: [R_PEND] },
  { id: 'X36', why: 'events refused by the bound on held events are dropped without being counted',
    edits: [[A_PENDBOUND, "if (pendingCount >= maxPending) { return; }"]], broken: [R_PEND] },
  { id: 'X37', why: 'a later hop of a tracked request is not kept: a redirect would vanish from the capture',
    edits: [[A_HOPKEEP, "if (tracked.has(rec.requestId)) { return; }\n        const early"]], broken: [R_HOP] },
  // X38 declares from the mechanism: after the announcement the later events are not kept (and not counted). R_ORDER, R_HOP (the received event) and R_CAP (the four finished events) all
  // read events that follow an announcement; R_EARLY and R_FREE read events RELEASED by the announcement, which go through keep() directly and are unaffected.
  { id: 'X38', why: 'events that follow an announcement are not kept: a capture would hold every request with nothing after its first line',
    edits: [[A_TRACKED, "if (tracked.has(rec.requestId)) { return; }\n      if (pendingCount"]], broken: [R_ORDER, R_HOP, R_CAP] },
  { id: 'X39', why: 'an event name the module does not use maps to an empty object instead of null (inert in the router, which files it under an undefined id: only the mapping check can see it)',
    edits: [[A_DEFAULT, "default:\n      return {};"]], broken: [C_MAPN] },
  // X40-X46: describeCdpRow. X42 declares from the mechanism: r1 has a wire status (200) and no response event, so reading the wire status from `received` prints "-" for it; r2's two statuses are equal.
  { id: 'X40', why: 'a failed row no longer prints its CORS error: a blocked read would read as a bare ERR_FAILED in the run log, the ambiguity this module exists to remove',
    edits: [[A_D_COR, "cors=-"]], broken: [D_FAIL] },
  { id: 'X41', why: 'the wire status is read from the response event, not the extra-info event: a blocked read (no response event) loses it',
    edits: [[A_D_WIRE, "const wire = r.received ? r.received.status : '-';"]], broken: [D_FAIL] },
  { id: 'X42', why: 'a failed row prints the wire status where the response status belongs: "resp=200" over a request that got no response event',
    edits: [[A_D_RESP, "resp=${wire}"]], broken: [D_FAIL] },
  { id: 'X43', why: 'the whole URL is printed, origin and all, instead of path and query',
    edits: [[A_D_WHERE, "where = u.href;"]], broken: [D_FAIL, D_RESP, D_NONE, D_PATH] },
  { id: 'X44', why: 'the 90-character bound on the printed URL is removed',
    edits: [[A_D_BOUND, "where"]], broken: [D_PATH] },
  { id: 'X45', why: 'the time of sending is read from the protocol clock (seconds, 100) instead of the probe\'s own (milliseconds, 4000)',
    edits: [[A_D_SENT, "sent@${r.sentTs}ms"]], broken: [D_FAIL, D_RESP, D_NONE] },
  { id: 'X46', why: 'a row with no outcome is described as "none" instead of "no outcome"',
    edits: [[A_D_NONE, "return `${head} -> none`;"]], broken: [D_NONE] },
  // X47-X51: cdpRollup. The fixture has distinct counts (2 failed, 3 responded, 1 none), two failed requests in ONE load, and one load whose capture could not be attached.
  { id: 'X47', why: 'the roll-up reports complete whatever was attached: a run that could not attach the capture in some load would read as complete',
    edits: [[A_R_COMPLETE, "complete: true,"]], broken: [ROLL] },
  { id: 'X48', why: 'loads with a failed request are counted as failed REQUESTS: the intermittency rate would read 2 of 2 loads where it is 1 of 2',
    edits: [[A_R_WITHFAILED, "const withFailed = rows.filter((r) => r.outcome === 'failed').length;"]], broken: [ROLL] },
  { id: 'X49', why: 'the attached count is the number of loads asked for: a load with no capture would count as attached',
    edits: [[A_R_ATTACHED, "attached: loads.length,"]], broken: [ROLL] },
  { id: 'X50', why: 'the failed and responded counts are swapped in the roll-up line',
    edits: [[A_R_SWAP, "requests seen (${n('responded')} failed, ${n('failed')} responded"]], broken: [ROLL] },
  { id: 'X51', why: 'the roll-up line says "attached in 2 of 2 loads" where 3 were asked for: the denominator is the attached count',
    edits: [[A_R_TOTAL, "${have.length} of ${have.length} loads;"]], broken: [ROLL] },
];

const parseChecks = (stdout) => {
  const rows = [];
  for (const line of String(stdout).split('\n')) {
    const m = /^(PASS|FAIL)\s\s(.*)$/.exec(line);
    if (m) rows.push({ ok: m[1] === 'PASS', name: m[2] });
  }
  return rows;
};
const count = (hay, needle) => hay.split(needle).length - 1;
const src = fs.readFileSync(TARGET, 'utf8');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'layer3-cdp-mut-'));

const runCopy = (id, text) => {
  const dir = path.join(tmpRoot, id);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'probe.mjs');
  fs.writeFileSync(file, text);
  const parse = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (parse.status !== 0) { console.error(`ABORT ${id}: the mutant does not parse: ${parse.stderr.split('\n').slice(0, 3).join(' | ')}`); process.exit(2); }
  const r = spawnSync(process.execPath, [file, '--self-test'], { cwd: dir, encoding: 'utf8', timeout: 60000 });
  return { checks: parseChecks(r.stdout), exit: r.status };
};

const control = runCopy('control', src);
const names = control.checks.map((x) => x.name);
if (control.checks.length === 0 || control.checks.some((x) => !x.ok) || control.exit !== 0) {
  console.error(`ABORT: the control printed ${control.checks.length} checks, ${control.checks.filter((x) => !x.ok).length} not PASS, exit ${control.exit}`);
  process.exit(2);
}
// every declared check name must resolve to exactly one printed check (a declaration that matches nothing would be an empty expectation), and ALL must be the whole self-test
const resolve = (prefix) => {
  const hits = names.filter((n) => n.startsWith(prefix));
  if (hits.length !== 1) { console.error(`ABORT: the declared check "${prefix}" matches ${hits.length} printed checks, not 1`); process.exit(2); }
  return hits[0];
};
const resolvedAll = ALL.map(resolve);
if (new Set(resolvedAll).size !== names.length) {
  console.error(`ABORT: the declared list names ${new Set(resolvedAll).size} distinct checks but the self-test prints ${names.length}: a check was added or removed without a declaration`);
  process.exit(2);
}
const rows = [{ id: 'control', broken: [], observed: [], status: 'AS-DECLARED' }];
let asDeclared = 1;
let anchorsOk = 0;
let anchorsTotal = 0;
console.log(`control   AS-DECLARED  ${control.checks.length} checks, all PASS`);

for (const m of MUTANTS) {
  const declared = m.broken.map(resolve).sort();
  let text = src;
  for (const [find, repl] of m.edits) {
    anchorsTotal += 1;
    const n = count(text, find);
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    const next = text.replace(find, () => repl);
    if (next === text) { console.error(`ABORT ${m.id}: the edit changed nothing`); process.exit(2); }
    text = next;
    anchorsOk += 1;
  }
  const r = runCopy(m.id, text);
  const passed = new Set(r.checks.filter((x) => x.ok).map((x) => x.name));
  const observed = names.filter((nm) => !passed.has(nm)).sort();
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, why: m.why, broken: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH' });
  console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
  console.log(`          declared: [${declared.map((d) => d.slice(0, 40)).join(' | ')}]`);
  console.log(`          observed: [${observed.map((d) => d.slice(0, 40)).join(' | ')}]`);
}

const total = rows.length;
const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants, ${total - MUTANTS.length} control); anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared; the self-test prints ${names.length} checks`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, rows }, null, 2)}\n`);
fs.rmSync(tmpRoot, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
