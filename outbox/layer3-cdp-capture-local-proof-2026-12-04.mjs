#!/usr/bin/env node
// Local proof of the BROWSER half of scripts/layer3-cdp-capture.mjs (attachCapture): real Chromium, a page, and a "relay" that answers in each of the ways the live /fd/matches
// might (docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, section 2, Task 2a). The pure half is covered by the module's own --self-test and by
// outbox/layer3-cdp-capture-mutation-2026-12-04.mjs; what neither can show is that the five protocol events, as Chromium really delivers them, produce the rows the pure half expects.
//
//   node outbox/layer3-cdp-capture-local-proof-2026-12-04.mjs [--json-out <path>]       the proof against scripts/layer3-cdp-capture.mjs
//   node outbox/layer3-cdp-capture-local-proof-2026-12-04.mjs --mutants [--json-out <path>]   seven edits of attachCapture's wiring, each of which must turn the checks it should red
//   --module <path> aims the proof at another copy of the module (the mutants mode uses it). PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH picks the Chromium, as in the probe.
//
// Verified: 2026-12-04, method: this script, conditions: headless Chromium from the cloud container, two loopback HTTP servers on different ports (so the page's fetches are cross-origin),
// no service worker, no network beyond loopback. It says nothing about the deployed relay: that is the runner's job (layer-suites-probe.yml).
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). Each is a premise the live diagnosis will lean on, so each was written down as a claim to refute:
//   a 200 without Access-Control-Allow-Origin is blocked by Chromium: loadingFailed net::ERR_FAILED with corsErrorStatus.corsError MissingAllowOriginHeader, and the answer that DID arrive
//     on the wire is still visible through responseReceivedExtraInfo (statusCode 200). If that last part were false the capture could not tell "the relay answered and Chromium refused it"
//     from "nothing arrived", which is the whole question.
//   a closed connection with no bytes is loadingFailed with NO corsError, no wire status and no response.
//   a 502 without the header is blocked the same way and shows its 502 on the wire; a 502 WITH the header is an ordinary response.
//   two identical requests are two rows, with two different call sites, and the later one rides a connection the first one opened.
//   a preflight is its own row (method OPTIONS, initiator "preflight"), apart from the request it precedes.
//   nothing is orphaned or dropped, over a capture that is not empty.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const DEFAULT_MODULE = path.join(REPO, 'scripts', 'layer3-cdp-capture.mjs');
const argv = process.argv.slice(2);
const argOf = (name) => { const i = argv.indexOf(name); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : null; };
const MODULE = argOf('--module') || DEFAULT_MODULE;
const OUT = argOf('--json-out');

const E_SEEN = 'capture: every matching request is seen and the non-matching one is not';
const E_OK = 'capture: a 200 with the allow-origin header reads responded';
const E_NOACAO = 'capture: a 200 WITHOUT the allow-origin header reads failed';
const E_RESET = 'capture: a connection closed with no answer reads failed';
const E_502 = 'capture: a 502 without the allow-origin header reads failed';
const E_502C = 'capture: a 502 with the allow-origin header reads responded';
const E_SAME = 'capture: two identical requests are two rows';
const E_PRE = 'capture: a CORS preflight is its own row';
const E_MS = 'capture: milliseconds after send are whole numbers';
const E_ORPH = 'capture: nothing is orphaned or dropped, over a capture that is not empty';
const ALL = [E_SEEN, E_OK, E_NOACAO, E_RESET, E_502, E_502C, E_SAME, E_PRE, E_MS, E_ORPH];

// ── the page and the "relay" ────────────────────────────────────────────────────────────────────────────────────────
const PAGE_LINES = [
  'const RELAY = window.__RELAY__;',
  "function fdOk() { return fetch(RELAY + '/fd/ok?x=1'); }",
  "function fdNoAcao() { return fetch(RELAY + '/fd/noacao'); }",
  "function fdReset() { return fetch(RELAY + '/fd/reset'); }",
  "function fd502() { return fetch(RELAY + '/fd/bad502'); }",
  "function fd502cors() { return fetch(RELAY + '/fd/bad502cors'); }",
  "function fdFirst() { return fetch(RELAY + '/fd/same'); }",
  "function fdSecond() { return fetch(RELAY + '/fd/same'); }",
  "function fdPreflight() { return fetch(RELAY + '/fd/preflight', { headers: { 'X-Test': '1' } }); }",
  "function other() { return fetch(RELAY + '/other/x'); }",
  'async function run() {',
  '  const swallow = (p) => p.then((r) => r.text()).catch(() => null);',
  '  await Promise.all([swallow(fdOk()), swallow(fdNoAcao()), swallow(fdReset()), swallow(fd502()), swallow(fd502cors()), swallow(fdFirst()), swallow(fdPreflight()), swallow(other())]);',
  '  await new Promise((r) => setTimeout(r, 150));',
  '  await swallow(fdSecond());',
  "  document.title = 'done';",
  '}',
  "window.addEventListener('load', run);",
  '',
];
const PAGE_JS = PAGE_LINES.join('\n');
const lineOf = (needle) => PAGE_LINES.findIndex((l) => l.includes(needle)) + 1;

const startServer = (handler) => new Promise((resolve) => {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
});

const relayHandler = (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const cors = { 'Access-Control-Allow-Origin': '*' };
  const send = (status, headers, body) => { res.writeHead(status, headers); res.end(body); };
  if (p === '/fd/ok' || p === '/fd/same') return send(200, { ...cors, 'Content-Type': 'application/json' }, '{"matches":[]}');
  if (p === '/fd/noacao') return send(200, { 'Content-Type': 'application/json' }, '{"matches":[]}');
  if (p === '/fd/reset') { req.socket.destroy(); return undefined; }
  if (p === '/fd/bad502') return send(502, { 'Content-Type': 'text/html', Server: 'proof-edge' }, '<html>bad gateway</html>');
  if (p === '/fd/bad502cors') return send(502, { ...cors, 'Content-Type': 'application/json' }, '{"error":"upstream"}');
  if (p === '/fd/preflight') {
    if (req.method === 'OPTIONS') return send(204, { ...cors, 'Access-Control-Allow-Headers': 'x-test', 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '60' }, '');
    return send(200, { ...cors, 'Content-Type': 'application/json' }, '{"matches":[]}');
  }
  if (p === '/other/x') return send(200, cors, 'x');
  return send(404, cors, 'no');
};

// ── the proof ───────────────────────────────────────────────────────────────────────────────────────────────────────
const pathOf = (row) => { try { return new URL(row.url).pathname; } catch { return ''; } };
const withPath = (rows, p, method = 'GET') => rows.filter((r) => pathOf(r) === p && r.method === method);
const one = (rows, p, method = 'GET') => { const m = withPath(rows, p, method); return m.length === 1 ? m[0] : null; };
const site = (row, fn, marker) => !!row && new RegExp(`^${fn}@page\\.js:${lineOf(marker)}:\\d+$`).test(row.callSite);

async function runProof(modulePath) {
  const mod = await import(pathToFileURL(path.resolve(modulePath)).href);
  const { chromium } = createRequire(import.meta.url)('@playwright/test');
  const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  const relay = await startServer(relayHandler);
  const origin = `http://127.0.0.1:${relay.port}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>proof</title></head><body><script>window.__RELAY__ = ${JSON.stringify(origin)};</script><script src="/page.js"></script></body></html>`;
  const pageSrv = await startServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/page.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(PAGE_JS); return; }
    if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); return; }
    res.writeHead(404); res.end();
  });
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  let summary;
  let version = '';
  try {
    version = browser.version();
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const cap = await mod.attachCapture(ctx, page, { match: /\/fd\//, t0: Date.now() });
    await page.goto(`http://127.0.0.1:${pageSrv.port}/`);
    await page.waitForFunction(() => document.title === 'done', null, { timeout: 15000 });
    await page.waitForTimeout(500);
    summary = cap.summary();
    await cap.detach();
  } finally {
    await browser.close();
    relay.server.close();
    pageSrv.server.close();
  }
  return { summary, coverage: mod.cdpCoverage(summary), version };
}

const evaluate = ({ summary, coverage }) => {
  const rows = summary.rows;
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

  const wantPaths = ['/fd/bad502', '/fd/bad502cors', '/fd/noacao', '/fd/ok', '/fd/preflight', '/fd/reset', '/fd/same'];
  const gets = rows.filter((r) => r.method === 'GET');
  add(E_SEEN, JSON.stringify([...new Set(rows.map(pathOf))].sort()) === JSON.stringify(wantPaths) && gets.length === 8 && rows.every((r) => r.method === 'GET' || r.method === 'OPTIONS'),
    { paths: [...new Set(rows.map(pathOf))].sort(), getRows: gets.length, rows: rows.length });

  const ok = one(rows, '/fd/ok');
  add(E_OK, ok && ok.outcome === 'responded' && ok.received && ok.received.status === 200 && ok.received.headers['access-control-allow-origin'] === '*' && ok.extra && ok.extra.statusCode === 200
    && ok.failed === null && ok.finished === true && site(ok, 'fdOk', 'function fdOk'), ok);

  const na = one(rows, '/fd/noacao');
  add(E_NOACAO, na && na.outcome === 'failed' && na.failed.errorText === 'net::ERR_FAILED' && na.failed.corsError === 'MissingAllowOriginHeader' && na.extra && na.extra.statusCode === 200
    && na.extra.headers['access-control-allow-origin'] === undefined && site(na, 'fdNoAcao', 'function fdNoAcao'), na);

  const rs = one(rows, '/fd/reset');
  add(E_RESET, rs && rs.outcome === 'failed' && rs.failed.corsError === null && rs.extra === null && rs.received === null && /^net::ERR_(EMPTY_RESPONSE|CONNECTION_RESET)$/.test(rs.failed.errorText)
    && site(rs, 'fdReset', 'function fdReset'), rs);

  const b5 = one(rows, '/fd/bad502');
  add(E_502, b5 && b5.outcome === 'failed' && b5.failed.corsError === 'MissingAllowOriginHeader' && b5.extra && b5.extra.statusCode === 502 && site(b5, 'fd502', 'function fd502()'), b5);

  const b5c = one(rows, '/fd/bad502cors');
  add(E_502C, b5c && b5c.outcome === 'responded' && b5c.received.status === 502 && b5c.extra && b5c.extra.statusCode === 502 && b5c.received.headers['access-control-allow-origin'] === '*'
    && site(b5c, 'fd502cors', 'function fd502cors'), b5c);

  const same = withPath(rows, '/fd/same').sort((a, b) => a.sentAt - b.sentAt);
  add(E_SAME, same.length === 2 && same[0].requestId !== same[1].requestId && site(same[0], 'fdFirst', 'function fdFirst') && site(same[1], 'fdSecond', 'function fdSecond')
    && same.every((r) => r.outcome === 'responded' && r.received.status === 200) && same[1].received.connectionReused === true, same);

  const pre = withPath(rows, '/fd/preflight', 'OPTIONS');
  const preGet = withPath(rows, '/fd/preflight', 'GET');
  add(E_PRE, pre.length === 1 && pre[0].initiatorType === 'preflight' && preGet.length === 1 && preGet[0].outcome === 'responded' && preGet[0].received.status === 200, { options: pre, get: preGet });

  const msValues = rows.flatMap((r) => [r.failed && r.failed.msAfterSend, r.received && r.received.msAfterSend].filter((v) => v !== null && v !== undefined));
  add(E_MS, msValues.length > 0 && msValues.every((v) => Number.isInteger(v) && v >= 0 && v < 5000), msValues);

  add(E_ORPH, rows.length > 0 && summary.orphans === 0 && (summary.dropped || 0) === 0 && /^coverage: \d+ requests seen; /.test(coverage), { orphans: summary.orphans, dropped: summary.dropped, coverage });
  return checks;
};

const compact = (r) => ({
  path: pathOf(r), method: r.method, outcome: r.outcome, status: r.received ? r.received.status : null, wireStatus: r.extra ? r.extra.statusCode : null,
  errorText: r.failed ? r.failed.errorText : null, corsError: r.failed ? r.failed.corsError : null, blockedReason: r.failed ? r.failed.blockedReason : null,
  connectionReused: r.received ? r.received.connectionReused : null, protocol: r.received ? r.received.protocol : null, initiatorType: r.initiatorType, callSite: r.callSite,
  msAfterSend: r.failed ? r.failed.msAfterSend : r.received ? r.received.msAfterSend : null, hasReceived: r.received !== null, hasExtra: r.extra !== null,
});

// ── the mutants: edits of attachCapture's wiring. Each is declared from the mechanism before it is run. ──────────────────────────────────────────────────────
const M_ENABLE = "await cdp.send('Network.enable');";
const M_EXTRA = "'Network.responseReceived', 'Network.responseReceivedExtraInfo', 'Network.loadingFailed'";
const M_FAILED = "'Network.responseReceivedExtraInfo', 'Network.loadingFailed', 'Network.loadingFinished'";
const M_SENT = "export const EVENT_NAMES = ['Network.requestWillBeSent', ";
const M_RECEIVED = "'Network.requestWillBeSent', 'Network.responseReceived', ";
const M_FINISHED = "'Network.loadingFailed', 'Network.loadingFinished'];";
const M_MATCH = "const router = createRouter({ match, max });";
const without = (...names) => ALL.filter((n) => !names.includes(n));

const MUTANTS = [
  // B1: Network.enable is never sent, so Chromium emits no Network events: nothing is seen, and every check that needs a row fails, E_ORPH included (it requires a capture that is not empty)
  { id: 'B1', why: 'Network.enable is not sent: the protocol emits nothing', edits: [[M_ENABLE, "await Promise.resolve();"]], broken: ALL },
  // B2: the extra-info event is not subscribed: the status that arrived on the wire is never seen. The rows that need it (ok, noacao, 502, 502cors) fail; the reset row expects NO wire status, and passes
  { id: 'B2', why: 'responseReceivedExtraInfo is not subscribed: the wire status and headers of every answer are lost', edits: [[M_EXTRA, "'Network.responseReceived', 'Network.loadingFailed'"]], broken: [E_OK, E_NOACAO, E_502, E_502C] },
  // B3: loadingFailed is not subscribed: the three requests that fail read as no outcome (or as responded, if Chromium also emits a response for a blocked read)
  { id: 'B3', why: 'loadingFailed is not subscribed: a blocked or reset request has no failure', edits: [[M_FAILED, "'Network.responseReceivedExtraInfo', 'Network.loadingFinished'"]], broken: [E_NOACAO, E_RESET, E_502] },
  // B4: requestWillBeSent is not subscribed: no request is ever announced, so nothing is tracked and every later event is held and never released: nothing is seen
  { id: 'B4', why: 'requestWillBeSent is not subscribed: no request is announced, so nothing is tracked', edits: [[M_SENT, "export const EVENT_NAMES = ["]], broken: ALL },
  // B5: responseReceived is not subscribed: the requests that got an answer read none, so E_OK, E_502C, E_SAME and E_PRE (its GET row) fail; the failed rows keep their failure and their wire status
  { id: 'B5', why: 'responseReceived is not subscribed: an answered request has no response', edits: [[M_RECEIVED, "'Network.requestWillBeSent', "]], broken: [E_OK, E_502C, E_SAME, E_PRE] },
  // B6: loadingFinished is not subscribed: finished stays false; only E_OK asserts it
  { id: 'B6', why: 'loadingFinished is not subscribed: no request ever reads finished', edits: [[M_FINISHED, "'Network.loadingFailed'];"]], broken: [E_OK] },
  // B7: the match is aimed at the wrong URLs: only /other/x is kept, so every check about the /fd/ requests fails, while E_MS (one valid number from /other/x) and E_ORPH (a non-empty capture, no orphans) pass
  { id: 'B7', why: 'the match option is not the one the caller passed: only /other/ requests are kept', edits: [[M_MATCH, "const router = createRouter({ match: /\\/other\\//, max });"]], broken: without(E_MS, E_ORPH) },
];

const parseChecks = (stdout) => {
  const out = [];
  for (const line of String(stdout).split('\n')) {
    const m = /^(PASS|FAIL)\s\s(.*)$/.exec(line);
    if (m) out.push({ ok: m[1] === 'PASS', name: m[2] });
  }
  return out;
};
const count = (hay, needle) => hay.split(needle).length - 1;

async function mutantsMode() {
  const src = fs.readFileSync(DEFAULT_MODULE, 'utf8');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'layer3-cdp-browser-mut-'));
  const runCopy = (id, text) => {
    const dir = path.join(tmp, id);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'cdp.mjs');
    fs.writeFileSync(file, text);
    const parse = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (parse.status !== 0) { console.error(`ABORT ${id}: the mutant does not parse: ${parse.stderr.split('\n').slice(0, 3).join(' | ')}`); process.exit(2); }
    const r = spawnSync(process.execPath, [fileURLToPathSafe(import.meta.url), '--module', file], { cwd: REPO, encoding: 'utf8', timeout: 180000, env: process.env });
    return { checks: parseChecks(r.stdout), exit: r.status, stderr: r.stderr };
  };
  const control = runCopy('control', src);
  const names = control.checks.map((c) => c.name);
  if (control.checks.length !== ALL.length || control.checks.some((c) => !c.ok) || control.exit !== 0) {
    console.error(`ABORT: the control printed ${control.checks.length} checks (expected ${ALL.length}), ${control.checks.filter((c) => !c.ok).length} not PASS, exit ${control.exit}\n${control.stderr.slice(0, 400)}`);
    process.exit(2);
  }
  const resolve = (prefix) => {
    const hits = names.filter((n) => n.startsWith(prefix));
    if (hits.length !== 1) { console.error(`ABORT: the declared check "${prefix}" matches ${hits.length} printed checks, not 1`); process.exit(2); }
    return hits[0];
  };
  const rows = [{ id: 'control', status: 'AS-DECLARED', broken: [], observed: [] }];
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
    const passed = new Set(r.checks.filter((c) => c.ok).map((c) => c.name));
    const observed = names.filter((n) => !passed.has(n)).sort();
    const same = JSON.stringify(observed) === JSON.stringify(declared);
    if (same) asDeclared += 1;
    rows.push({ id: m.id, why: m.why, status: same ? 'AS-DECLARED' : 'MISMATCH', broken: declared, observed });
    console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
    console.log(`          declared: [${declared.map((d) => d.slice(9, 49)).join(' | ')}]`);
    console.log(`          observed: [${observed.map((d) => d.slice(9, 49)).join(' | ')}]`);
  }
  const total = rows.length;
  const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants of attachCapture's wiring, ${total - MUTANTS.length} control); anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared; the proof prints ${names.length} checks`;
  console.log(`\n${line}`);
  if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, rows }, null, 2)}\n`);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
}

function fileURLToPathSafe(u) { return decodeURIComponent(new URL(u).pathname); }

async function main() {
  if (argv.includes('--mutants')) return mutantsMode();
  const result = await runProof(MODULE);
  const checks = evaluate(result);
  for (const c of checks) {
    console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}`);
    if (!c.ok) console.log(`      ${JSON.stringify(c.detail).slice(0, 700)}`);
  }
  const failed = checks.filter((c) => !c.ok).length;
  console.log(`\n${result.coverage}`);
  console.log(`Chromium ${result.version}; ${result.summary.rows.length} rows; ${checks.length - failed} of ${checks.length} checks passed`);
  for (const r of result.summary.rows.map(compact)) console.log(`  ${r.method.padEnd(7)} ${r.path.padEnd(16)} ${r.outcome.padEnd(9)} status=${r.status} wire=${r.wireStatus} cors=${r.corsError} err=${r.errorText} reused=${r.connectionReused} ${r.protocol || ''} initiator=${r.initiatorType} site=${r.callSite} ms=${r.msAfterSend}`);
  if (OUT) {
    fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'local Chromium, two loopback servers on different ports', chromium: result.version, coverage: result.coverage,
      checks: checks.map((c) => ({ name: c.name, ok: c.ok })), rows: result.summary.rows.map(compact) }, null, 2)}\n`);
  }
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e && e.stack || e); process.exit(3); });
