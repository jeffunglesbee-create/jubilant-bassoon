#!/usr/bin/env node
// End-to-end proof of the WIRING between scripts/layer3-live-probe.mjs and scripts/layer3-cdp-capture.mjs: the probe is run for real, in real Chromium, against a local page and a
// local "relay", and what it writes (the JSON artifact, the run log, the exit code) is read back. The capture module has its own proofs (self-test, 51 mutants, a local Chromium proof,
// 7 wiring mutants); what none of them show is that the PROBE attaches the capture before navigation, stores what it returns, prints it, and refuses to call a run complete without it.
//
//   node outbox/layer3-cdp-probe-wiring-proof-2026-12-04.mjs [--json-out <path>]    the proof against scripts/
//   node outbox/layer3-cdp-probe-wiring-proof-2026-12-04.mjs --mutants               eight edits of the probe's wiring, each of which must turn the checks it should red
//   PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH picks the Chromium, as in the probe. Run from the repo root.
//
// Verified: 2026-12-04, method: this script, conditions: headless Chromium from the cloud container, two loopback HTTP servers on different ports, a page that sets window._fieldDataReady on load.
// It says nothing about the deployed page: that is the runner's job (layer-suites-probe.yml).
//
// The page fires THREE requests to /fd/matches: n=0 at parse time (before DOMContentLoaded, so a capture attached after navigation misses it), n=1 100 ms after the ready sentinel (the relay
// answers 200 WITHOUT Access-Control-Allow-Origin: Chromium blocks the read), n=2 40 ms later (200 with the header). EXPECTED per load, declared from that mechanism before the first run:
// three rows: n=0 responded 200 (call site fdEarly), n=1 failed net::ERR_FAILED with corsError MissingAllowOriginHeader and a wire status of 200 (call site fdPrefetchSoccerLive), n=2 responded 200
// (call site fdTimer). Playwright's own trace of the same load: 3 requests, 2 responses, 1 requestfailed carrying only "net::ERR_FAILED".
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const REPO = process.cwd();
const SCRIPTS = path.join(REPO, 'scripts');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();

const W_COMPLETE = 'wiring: the dom probe completes with all 7 cases and the capture attached in all 7';
const W_ROWS = 'wiring: every dom case carries the three /fd/ requests with the outcome and call site the page produced';
const W_ROLLUP = 'wiring: the dom roll-up says 21 requests (7 failed, 14 responded) in 7 of 7 loads, and the coverage line ends with it';
const W_PRINTED = 'wiring: the dom run log prints one fd: line per request, with the CORS error of the blocked one';
const W_PW = 'wiring: Playwright and the protocol agree on how many requests there were, and only the protocol says why the blocked one failed';
const W_ATTR = 'wiring: the attribution probe runs f02, f03 and f10, each with the three requests, its ready time and a roll-up in the coverage line';
const W_BUFFERS = 'wiring: the f02, f03 and f10 windows are the ones field_browser.test.js uses';
const W_NOATTACH = 'wiring: when the capture cannot attach, the dom probe says so in every case, reports 0 of 7, and exits 2';
const ALL = [W_COMPLETE, W_ROWS, W_ROLLUP, W_PRINTED, W_PW, W_ATTR, W_BUFFERS, W_NOATTACH];

// ── the page and the "relay" ────────────────────────────────────────────────────────────────────────────────────────
const PAGE_JS = [
  'const RELAY = window.__RELAY__;',
  'const swallow = (p) => p.then((r) => r.text()).catch(() => null);',
  "function fdEarly() { return fetch(RELAY + '/fd/matches?n=0'); }",
  "function fdPrefetchSoccerLive() { return fetch(RELAY + '/fd/matches?n=1'); }",
  "function fdTimer() { return fetch(RELAY + '/fd/matches?n=2'); }",
  'swallow(fdEarly());',
  "window.addEventListener('load', () => {",
  '  window._fieldDataReady = true;',
  '  setTimeout(() => { swallow(fdPrefetchSoccerLive()); setTimeout(() => swallow(fdTimer()), 40); }, 100);',
  '});',
  '',
].join('\n');

const startServer = (handler) => new Promise((resolve) => {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
});

async function startServers() {
  const relay = await startServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const cors = { 'Access-Control-Allow-Origin': '*' };
    if (u.pathname === '/fd/matches') {
      const n = u.searchParams.get('n');
      res.writeHead(200, n === '1' ? { 'Content-Type': 'application/json' } : { ...cors, 'Content-Type': 'application/json' });
      res.end('{"matches":[]}');
      return;
    }
    res.writeHead(404, cors); res.end('no');
  });
  const origin = `http://127.0.0.1:${relay.port}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>wiring</title><script>window.__RELAY__ = ${JSON.stringify(origin)};</script><script src="/page.js"></script></head><body><button id="wf-toggle">WHOLE FIELD</button><div class="game-card">card</div></body></html>`;
  const page = await startServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (p === '/page.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(PAGE_JS); return; }
    if (p === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); return; }
    res.writeHead(404); res.end();
  });
  return { relay, page, pageOrigin: `http://127.0.0.1:${page.port}` };
}

// ── running the probe from a directory that holds a (possibly edited) copy of it and of the capture module ───────────────────────────────────────────────────
function prepareDir(root, id, { probe, capture }) {
  const dir = path.join(root, id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'layer3-live-probe.mjs'), probe);
  fs.writeFileSync(path.join(dir, 'layer3-cdp-capture.mjs'), capture);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  for (const f of ['layer3-live-probe.mjs', 'layer3-cdp-capture.mjs']) {
    const r = spawnSync(process.execPath, ['--check', path.join(dir, f)], { encoding: 'utf8' });
    if (r.status !== 0) { console.error(`ABORT ${id}: ${f} does not parse: ${r.stderr.split('\n').slice(0, 3).join(' | ')}`); process.exit(2); }
  }
  return dir;
}

function runProbe(dir, pageOrigin, probeArgs, jsonOut) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(dir, 'layer3-live-probe.mjs'), ...probeArgs, '--json-out', jsonOut], {
      cwd: dir, env: { ...process.env, PROBE_LIVE_URL: pageOrigin }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = ''; let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => child.kill('SIGKILL'), 240000);
    child.on('close', (status) => {
      clearTimeout(timer);
      let json = null;
      try { json = JSON.parse(fs.readFileSync(jsonOut, 'utf8')); } catch { json = null; }
      resolve({ status, stdout, stderr, json });
    });
  });
}

async function runAll(root, id, texts, pageOrigin) {
  const real = prepareDir(root, id, texts);
  const refusing = prepareDir(root, `${id}-noattach`, { probe: texts.probe, capture: texts.capture.replace('const cdp = await ctx.newCDPSession(page);', "const cdp = await Promise.reject(new Error('proof: the protocol session was refused'));") });
  if (refusing && !fs.readFileSync(path.join(refusing, 'layer3-cdp-capture.mjs'), 'utf8').includes('proof: the protocol session was refused')) { console.error(`ABORT ${id}: the refusing copy of the capture module was not edited`); process.exit(2); }
  const [dom, attr, noattach] = await Promise.all([
    runProbe(real, pageOrigin, ['--probe', 'dom'], path.join(real, 'dom.json')),
    runProbe(real, pageOrigin, ['--probe', 'attribution', '--reps', '1'], path.join(real, 'attr.json')),
    runProbe(refusing, pageOrigin, ['--probe', 'dom'], path.join(refusing, 'dom.json')),
  ]);
  return { dom, attr, noattach, probeText: texts.probe };
}

// ── the checks ──────────────────────────────────────────────────────────────────────────────────────────────────────
const rowsOf = (c) => (Array.isArray(c.fdCdp) ? [...c.fdCdp].sort((a, b) => a.sentAt - b.sentAt) : []);
const shapeOk = (rows) => rows.length === 3
  && /^fdEarly@page\.js:\d+:\d+$/.test(rows[0].callSite) && rows[0].outcome === 'responded' && rows[0].received.status === 200
  && /^fdPrefetchSoccerLive@page\.js:\d+:\d+$/.test(rows[1].callSite) && rows[1].outcome === 'failed' && rows[1].failed.errorText === 'net::ERR_FAILED'
  && rows[1].failed.corsError === 'MissingAllowOriginHeader' && !!rows[1].extra && rows[1].extra.statusCode === 200
  && /^fdTimer@page\.js:\d+:\d+$/.test(rows[2].callSite) && rows[2].outcome === 'responded' && rows[2].received.status === 200;
const lines = (s) => String(s).split('\n').filter((l) => l.length > 0);

function evaluate({ dom, attr, noattach, probeText }) {
  const out = [];
  const add = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
  const dj = dom.json;
  const cases = dj && Array.isArray(dj.cases) ? dj.cases : [];

  add(W_COMPLETE, dom.status === 0 && cases.length === 7 && cases.every((c) => c.ok && Array.isArray(c.fdCdp)) && !!dj && String(dj.cdp).startsWith('CDP capture attached in 7 of 7 loads;'),
    { status: dom.status, cases: cases.length, cdp: dj && dj.cdp, stderr: dom.stderr.slice(0, 300) });

  add(W_ROWS, cases.length === 7 && cases.every((c) => shapeOk(rowsOf(c))), cases.map((c) => ({ id: c.id, rows: rowsOf(c).map((r) => `${r.callSite} ${r.outcome}`) })));

  const wantRoll = 'CDP capture attached in 7 of 7 loads; 21 /fd/ requests seen (7 failed, 14 responded, 0 with no outcome); 7 of 7 loads had a failed /fd/ request';
  const domLines = lines(dom.stdout);
  add(W_ROLLUP, !!dj && dj.cdp === wantRoll && String(dj.coverage).endsWith(`; ${wantRoll}`) && domLines[domLines.length - 1] === dj.coverage, { cdp: dj && dj.cdp, coverage: dj && dj.coverage, last: domLines[domLines.length - 1] });

  const fdLines = domLines.filter((l) => l.startsWith('    fd: '));
  add(W_PRINTED, fdLines.length === 21 && fdLines.filter((l) => l.includes('cors=MissingAllowOriginHeader') && l.includes('wire=200')).length === 7 && fdLines.filter((l) => l.includes('-> responded 200')).length === 14, { fdLines: fdLines.length });

  add(W_PW, cases.length === 7 && cases.every((c) => {
    const t = Array.isArray(c.fdTrace) ? c.fdTrace : [];
    const failed = t.filter((e) => e.ev === 'failed');
    return t.filter((e) => e.ev === 'request').length === 3 && t.filter((e) => e.ev === 'response').length === 2 && failed.length === 1 && failed[0].error === 'net::ERR_FAILED'
      && rowsOf(c).length === 3 && rowsOf(c)[1].failed && rowsOf(c)[1].failed.corsError === 'MissingAllowOriginHeader';
  }), cases.map((c) => (c.fdTrace || []).map((e) => e.ev).join(',')));

  const aj = attr.json;
  const loads = aj && Array.isArray(aj.loads) ? aj.loads : [];
  const wantAttrRoll = 'CDP capture attached in 3 of 3 loads; 9 /fd/ requests seen (3 failed, 6 responded, 0 with no outcome); 3 of 3 loads had a failed /fd/ request';
  add(W_ATTR, attr.status === 0 && loads.map((l) => l.variant).join() === 'f02,f03,f10' && loads.every((l) => l.ok && typeof l.dataReadyMs === 'number' && shapeOk(rowsOf(l))) && !!aj
    && aj.cdp === wantAttrRoll && String(aj.coverage).startsWith('coverage: 3 of 3 page loads completed (1 each of f02, f03, f10 asked for); ') && String(aj.coverage).endsWith(wantAttrRoll),
  { status: attr.status, variants: loads.map((l) => l.variant), ready: loads.map((l) => l.dataReadyMs), cdp: aj && aj.cdp, coverage: aj && aj.coverage, stderr: attr.stderr.slice(0, 300) });

  const tests = fs.readFileSync(path.join(REPO, 'field_browser.test.js'), 'utf8');
  const windowOf = (id) => {
    const i = tests.indexOf(`test('${id} `);
    if (i < 0) return null;
    const j = tests.indexOf('\n  test(', i + 1);
    const m = /WINDOW_MS = (\d+)/.exec(tests.slice(i, j < 0 ? undefined : j));
    return m ? Number(m[1]) : null;
  };
  const bm = /const BUFFER_MS = \{ f02: (\d+), f03: (\d+), f10: (\d+) \};/.exec(probeText);
  const suite = [windowOf('F02'), windowOf('F03'), windowOf('F10')];
  add(W_BUFFERS, !!bm && suite.every((v) => typeof v === 'number') && JSON.stringify([Number(bm[1]), Number(bm[2]), Number(bm[3])]) === JSON.stringify(suite), { probe: bm && bm.slice(1, 4), suite });

  const nj = noattach.json;
  const nl = lines(noattach.stdout);
  add(W_NOATTACH, noattach.status === 2 && nl.filter((l) => l.startsWith('    fd: CAPTURE NOT ATTACHED: ')).length === 7
    && nl[nl.length - 1].includes('CDP capture attached in 0 of 7 loads; 0 /fd/ requests seen (0 failed, 0 responded, 0 with no outcome); 0 of 0 loads had a failed /fd/ request')
    && !!nj && Array.isArray(nj.cases) && nj.cases.length === 7 && nj.cases.every((c) => c.ok && typeof c.fdCdpError === 'string' && c.fdCdp === undefined),
  { status: noattach.status, notAttached: nl.filter((l) => l.includes('CAPTURE NOT ATTACHED')).length, last: nl[nl.length - 1] });
  return out;
}

// ── the mutants: edits of the probe's wiring. Each is declared from the mechanism before it is run. ─────────────────────────────────────────────────────────────
const A_TRY_DOM = "  try { finishCapture = await startFdCapture(ctx, page, t0); } catch (e) { out.fdCdpError = oneLine(e); }\n";
const A_GOTO_DOM = "await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });";
const A_STORE_DOM = "out.fdCdp = r.rows; ";
const A_COMPLETE_DOM = "complete: done === DOM_CASES.length && roll.complete,";
const A_COVER_DOM = "'none cut short'}); ${roll.line}`,";
const A_PRINT_ERR_DOM = "      if (c.fdCdpError) console.log(`    fd: CAPTURE NOT ATTACHED: ${c.fdCdpError}`);\n";
const A_VARIANTS = "export const ATTRIBUTION_VARIANTS = Object.keys(BUFFER_MS);";
const A_BUFFER = "const BUFFER_MS = { f02: 4000, f03: 3000, f10: 500 };";
const A_READY = "    load.dataReadyMs = Date.now() - t0;\n";

const MUTANTS = [
  // P1: the dom case attaches the capture AFTER navigation has reached DOMContentLoaded. The page's n=0 request goes out while the HTML is still being parsed, so its announcement is
  // never seen: every dom case has two rows, not three. The attribution loads attach early either way, and the refusing copy fails to attach whenever it tries.
  { id: 'P1', why: 'domCase attaches the capture after page.goto: the request sent at parse time is missed', edits: [[A_TRY_DOM, ''], [A_GOTO_DOM, `${A_GOTO_DOM}\n    try { finishCapture = await startFdCapture(ctx, page, t0); } catch (e) { out.fdCdpError = oneLine(e); }`]],
    broken: [W_ROWS, W_ROLLUP, W_PRINTED, W_PW] },
  // P2: the rows are fetched from the capture and not stored: every dom case has no fdCdp at all (so not attached, as far as the roll-up and the completeness check can tell)
  { id: 'P2', why: 'domCase does not store the rows the capture returns', edits: [[A_STORE_DOM, '']], broken: [W_COMPLETE, W_ROWS, W_ROLLUP, W_PRINTED, W_PW] },
  // P3: probeDom's completeness ignores the roll-up: with the capture refused in every case the run would exit 0
  { id: 'P3', why: 'probeDom reports complete without asking whether the capture was attached', edits: [[A_COMPLETE_DOM, 'complete: done === DOM_CASES.length,']], broken: [W_NOATTACH] },
  // P4: the roll-up is not appended to the coverage line: the last line of the run log no longer carries it (W_ROLLUP reads the last line; W_NOATTACH reads "0 of 7" from it)
  { id: 'P4', why: 'probeDom leaves the CDP roll-up out of its coverage line', edits: [[A_COVER_DOM, "'none cut short'})`,"]], broken: [W_ROLLUP, W_NOATTACH] },
  { id: 'P5', why: 'a case whose capture could not be attached prints nothing about it', edits: [[A_PRINT_ERR_DOM, '']], broken: [W_NOATTACH] },
  { id: 'P6', why: 'the attribution variants are the old two: f02 is not run', edits: [[A_VARIANTS, "export const ATTRIBUTION_VARIANTS = ['f03', 'f10'];"]], broken: [W_ATTR] },
  { id: 'P7', why: 'the f02 window is 3000 ms, not the 4000 ms F02 waits', edits: [[A_BUFFER, 'const BUFFER_MS = { f02: 3000, f03: 3000, f10: 500 };']], broken: [W_BUFFERS] },
  { id: 'P8', why: 'an attribution load no longer records when the page was ready', edits: [[A_READY, '']], broken: [W_ATTR] },
];

const count = (hay, needle) => hay.split(needle).length - 1;

async function main() {
  const { relay, page, pageOrigin } = await startServers();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'layer3-cdp-wiring-'));
  const probeSrc = fs.readFileSync(path.join(SCRIPTS, 'layer3-live-probe.mjs'), 'utf8');
  const captureSrc = fs.readFileSync(path.join(SCRIPTS, 'layer3-cdp-capture.mjs'), 'utf8');
  try {
    if (!argv.includes('--mutants')) {
      const r = await runAll(tmp, 'real', { probe: probeSrc, capture: captureSrc }, pageOrigin);
      const checks = evaluate(r);
      for (const c of checks) { console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}`); if (!c.ok) console.log(`      ${JSON.stringify(c.detail).slice(0, 800)}`); }
      const failed = checks.filter((c) => !c.ok).length;
      console.log(`\ncoverage: ${checks.length - failed} of ${checks.length} wiring checks passed, over ${r.dom.json ? r.dom.json.cases.length : 0} dom cases, ${r.attr.json ? r.attr.json.loads.length : 0} attribution loads and 1 run with the capture refused`);
      if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'the probe, real Chromium, local page and relay', checks: checks.map((c) => ({ name: c.name, ok: c.ok })), domCdp: r.dom.json && r.dom.json.cdp, attrCdp: r.attr.json && r.attr.json.cdp }, null, 2)}\n`);
      process.exitCode = failed === 0 ? 0 : 1;
      return;
    }
    const control = evaluate(await runAll(tmp, 'control', { probe: probeSrc, capture: captureSrc }, pageOrigin));
    const names = control.map((c) => c.name);
    if (control.length !== ALL.length || control.some((c) => !c.ok)) { console.error(`ABORT: the control printed ${control.length} checks (expected ${ALL.length}), ${control.filter((c) => !c.ok).length} not PASS`); for (const c of control.filter((x) => !x.ok)) console.error(`  ${c.name}: ${JSON.stringify(c.detail).slice(0, 600)}`); process.exit(2); }
    const resolve = (prefix) => { const hits = names.filter((n) => n.startsWith(prefix)); if (hits.length !== 1) { console.error(`ABORT: the declared check "${prefix}" matches ${hits.length} checks, not 1`); process.exit(2); } return hits[0]; };
    const rows = [{ id: 'control', status: 'AS-DECLARED', broken: [], observed: [] }];
    let asDeclared = 1; let anchorsOk = 0; let anchorsTotal = 0;
    console.log(`control   AS-DECLARED  ${control.length} checks, all PASS`);
    for (const m of MUTANTS) {
      const declared = m.broken.map(resolve).sort();
      let text = probeSrc;
      for (const [find, repl] of m.edits) {
        anchorsTotal += 1;
        const n = count(text, find);
        if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
        const next = text.replace(find, () => repl);
        if (next === text) { console.error(`ABORT ${m.id}: the edit changed nothing`); process.exit(2); }
        text = next; anchorsOk += 1;
      }
      const checks = evaluate(await runAll(tmp, m.id, { probe: text, capture: captureSrc }, pageOrigin));
      const observed = checks.filter((c) => !c.ok).map((c) => c.name).sort();
      const same = JSON.stringify(observed) === JSON.stringify(declared);
      if (same) asDeclared += 1;
      rows.push({ id: m.id, why: m.why, status: same ? 'AS-DECLARED' : 'MISMATCH', broken: declared, observed });
      console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
      console.log(`          declared: [${declared.map((d) => d.slice(8, 48)).join(' | ')}]`);
      console.log(`          observed: [${observed.map((d) => d.slice(8, 48)).join(' | ')}]`);
      if (!same) for (const c of checks.filter((x) => !x.ok)) console.log(`          ${c.name.slice(8, 48)}: ${JSON.stringify(c.detail).slice(0, 300)}`);
    }
    const total = rows.length;
    const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants of the probe's wiring, ${total - MUTANTS.length} control); anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared; the proof has ${names.length} checks`;
    console.log(`\n${line}`);
    if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, rows }, null, 2)}\n`);
    process.exitCode = asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1;
  } finally {
    relay.server.close(); page.server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e && e.stack || e); process.exit(3); });
