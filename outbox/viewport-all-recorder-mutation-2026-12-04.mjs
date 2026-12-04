#!/usr/bin/env node
// Mutation proof for assertion #1 of tests/viewport-all.spec.js after it stopped reading Playwright's `pageerror` and began reading a page-side recorder
// (window `error` and `unhandledrejection` listeners installed by an init script). It runs the REAL `#1` test of the spec, for one viewport (P2), against
// a synthetic page in four modes, for the spec before the change, the spec as it is, and five mutants of it.
//
//   node outbox/viewport-all-recorder-mutation-2026-12-04.mjs [--json-out <path>]      (from the repo root; no network: loopback only, in the sandbox's Chromium)
//
// Verified: 2026-12-04, method: this script (Playwright 1.61.1, @playwright/test CLI, Chromium at PW_CHROMIUM_EXECUTABLE or /opt/pw-browsers/chromium). Conditions: Chromium
// ONLY. This proves the recorder sees what it must see and that each mutant is caught. It does NOT prove anything about WebKit, where the false positive lives; that is
// measured on a runner (scripts/engine-pageerror-probe.mjs, .github/workflows/engine-probes.yml) and by the full viewport probe.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). The `#1` test is PASS or FAIL per cell; the modes of the synthetic page:
//   quiet         nothing happens.
//   throw         a timer throws an Error 300 ms after load (an uncaught exception).
//   reject        a timer rejects a promise with no handler (an unhandled rejection).
//   handled-cors  the page fetches another origin that answers 200 without Access-Control-Allow-Origin, and CATCHES the refusal (what OpenF1's answer is to the page).
// Variants:
//   old   the spec at a72e8e97 (Playwright's `pageerror`): Chromium reports a throw and a rejection as pageerrors and a handled refusal as none (measured on the 11
//         Chromium viewports of run 47303446515: 0 failures).                              quiet PASS, throw FAIL, reject FAIL, handled-cors PASS
//   new   the spec as it is (the recorder): it sees the same two and not the refusal.     quiet PASS, throw FAIL, reject FAIL, handled-cors PASS
//   N1    the init script is never installed: `window.__uncaught` is undefined, and undefined is not [].       FAIL in all four modes
//   N2    the recorder's `error` listener is registered under another event name: a throw goes unseen.        quiet PASS, throw PASS, reject FAIL, handled-cors PASS
//   N3    the `unhandledrejection` listener likewise: a rejection goes unseen.                                  quiet PASS, throw FAIL, reject PASS, handled-cors PASS
//   N4    the assertion is weakened to `toBeDefined()`: the recorder is read and nothing is compared.           PASS in all four modes
//   N5    the init script is installed AFTER the navigation: it reaches no document of this test.             FAIL in all four modes (undefined)
// A cell that differs from the declaration is a MISMATCH and is investigated, not explained (Rule 77). The harness asserts that every anchor it edits is unique and that
// the edit changed the text, and a run with no Playwright result for its cell is a MISMATCH, never a PASS.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();
const BEFORE_COMMIT = 'a72e8e97';
const SPEC_NEW = fs.readFileSync(path.join(REPO, 'tests', 'viewport-all.spec.js'), 'utf8');
const SPEC_OLD = execFileSync('git', ['show', `${BEFORE_COMMIT}:tests/viewport-all.spec.js`], { cwd: REPO, encoding: 'utf8' });
const MODES = ['quiet', 'throw', 'reject', 'handled-cors'];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
let anchorsChecked = 0;
function edit(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 100))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
    anchorsChecked += 1;
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}
// The spec reads its URL from a constant; the rig points it at the synthetic page.
const toRig = (text, id) => edit(text, [["const LIVE_URL = 'https://jubilant-bassoon.jeffunglesbee.workers.dev/?wpt';", 'const LIVE_URL = process.env.LIVE_URL;']], id);

// One letter per mode, in the order of MODES (quiet, throw, reject, handled-cors): p = the `#1` test passes, f = it fails. The header declares each of these.
const EXPECT = { old: 'pffp', new: 'pffp', N1: 'ffff', N2: 'ppfp', N3: 'pfpp', N4: 'pppp', N5: 'ffff' };

const VARIANTS = [
  { id: 'old', what: `the spec at ${BEFORE_COMMIT}: Playwright's pageerror`, text: toRig(SPEC_OLD, 'old') },
  { id: 'new', what: 'the spec as it is: the page-side recorder', text: toRig(SPEC_NEW, 'new') },
  { id: 'N1', what: 'the init script is never installed', text: edit(toRig(SPEC_NEW, 'N1'), [['  await page.addInitScript(UNCAUGHT_RECORDER);\n', '']], 'N1') },
  { id: 'N2', what: "the recorder's error listener is registered under another event name", text: edit(toRig(SPEC_NEW, 'N2'), [["addEventListener('error', function (e) {", "addEventListener('error-disabled', function (e) {"]], 'N2') },
  { id: 'N3', what: "the recorder's unhandledrejection listener is registered under another event name", text: edit(toRig(SPEC_NEW, 'N3'), [["addEventListener('unhandledrejection', function (e) {", "addEventListener('unhandledrejection-disabled', function (e) {"]], 'N3') },
  { id: 'N4', what: 'the assertion is weakened to toBeDefined()', text: edit(toRig(SPEC_NEW, 'N4'), [['expect(await page.evaluate(() => window.__uncaught)).toEqual([]);', 'expect(await page.evaluate(() => window.__uncaught)).toBeDefined();']], 'N4') },
  { id: 'N5', what: 'the init script is installed after the navigation', text: edit(toRig(SPEC_NEW, 'N5'), [[
    '      await trackJSErrors(page);\n      await page.setViewportSize({ width: vp.w, height: vp.h });\n      await page.goto(LIVE_URL);\n',
    '      await page.setViewportSize({ width: vp.w, height: vp.h });\n      await page.goto(LIVE_URL);\n      await trackJSErrors(page);\n']], 'N5') },
];

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const B = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}'); });
const portB = await listen(B);
const pageFor = (mode) => `<!doctype html><html><head><meta charset="utf-8"><title>synthetic ${mode}</title></head><body>
<div id="sport-filters"><button class="filter-btn">All</button></div><div class="games-list"><div class="game-card">x</div></div>
<script>
window._fieldDataReady = true;
var mode = ${JSON.stringify(mode)};
if (mode === 'throw') setTimeout(function () { throw new Error('rig-uncaught-throw'); }, 300);
if (mode === 'reject') setTimeout(function () { Promise.reject(new Error('rig-unhandled-rejection')); }, 300);
if (mode === 'handled-cors') setTimeout(function () { fetch('http://127.0.0.1:${portB}/noacao').then(function (r) { return r.json(); }).catch(function () { window.__caught = true; }); }, 300);
</script></body></html>`;
const A = http.createServer((req, res) => { const mode = new URL(req.url, 'http://x').searchParams.get('mode') || 'quiet'; res.writeHead(200, { 'content-type': 'text/html' }); res.end(pageFor(mode)); });
const portA = await listen(A);

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vp-recorder-'));
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(root, 'node_modules'));
fs.writeFileSync(path.join(root, 'playwright.config.js'), `const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: '.', testMatch: ['spec.js'], timeout: 30000, workers: 1, fullyParallel: false, retries: 0,
  reporter: [['json', { outputFile: process.env.OUT }]],
  use: { headless: true, serviceWorkers: 'block', launchOptions: { executablePath: process.env.PW_CHROMIUM_EXECUTABLE || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] } },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
`);
const CLI = path.join(REPO, 'node_modules', '@playwright', 'test', 'cli.js');

function runCell(variant, mode) {
  fs.writeFileSync(path.join(root, 'spec.js'), variant.text);
  const out = path.join(root, `out-${variant.id}-${mode}.json`);
  try { fs.unlinkSync(out); } catch { /* none yet */ }
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [CLI, 'test', '--config', 'playwright.config.js', '-g', 'P2 .*#1 page loads'], {
      cwd: root, env: { ...process.env, OUT: out, LIVE_URL: `http://127.0.0.1:${portA}/?mode=${mode}` }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    p.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => p.kill('SIGKILL'), 90000);
    p.on('close', () => {
      clearTimeout(timer);
      let cell = { status: 'no-result', first: stderr.split('\n')[0].slice(0, 160), tests: 0 };
      try {
        const j = JSON.parse(fs.readFileSync(out, 'utf8'));
        const tests = [];
        // A leaf suite carries no `suites` and a suite of suites carries no `specs`: an absent list is skipped, not turned into an empty one (Rule 99: the ratchet counts `|| []`).
        const walk = (s) => {
          if (Array.isArray(s.suites)) s.suites.forEach(walk);
          if (Array.isArray(s.specs)) s.specs.forEach((sp) => sp.tests.forEach((t) => tests.push({ title: sp.title, results: t.results })));
        };
        if (Array.isArray(j.suites)) j.suites.forEach(walk);
        const t = tests.filter((x) => /^#1 page loads/.test(x.title));
        cell.tests = tests.length;
        if (tests.length === 1 && t.length === 1) {
          const r = t[0].results[0] || {};
          cell = { status: r.status, tests: 1, first: String((r.error && r.error.message) || '').replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter(Boolean).slice(0, 4).join(' | ').slice(0, 220) };
        }
      } catch { /* leave no-result */ }
      resolve(cell);
    });
  });
}

const rows = [];
let mismatches = 0;
for (const v of VARIANTS) {
  const cells = [];
  for (const mode of MODES) cells.push({ mode, ...(await runCell(v, mode)) });
  const got = cells.map((c) => (c.status === 'passed' ? 'p' : c.status === 'failed' ? 'f' : '?')).join('');
  const ok = got === EXPECT[v.id] && cells.every((c) => c.tests === 1);
  if (!ok) mismatches += 1;
  console.log(`${v.id.padEnd(4)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${v.what}`);
  console.log(`      declared: ${[...EXPECT[v.id]].map((c, i) => `${MODES[i]}=${c === 'p' ? 'PASS' : 'FAIL'}`).join(' ')}`);
  console.log(`      observed: ${cells.map((c) => `${c.mode}=${c.status === 'passed' ? 'PASS' : c.status === 'failed' ? 'FAIL' : String(c.status).toUpperCase()}`).join(' ')}`);
  cells.filter((c) => c.status === 'failed').slice(0, 1).forEach((c) => console.log(`      first failure (${c.mode}): ${c.first}`));
  rows.push({ id: v.id, what: v.what, declared: EXPECT[v.id], observed: got, ok, cells });
}
A.close(); B.close();
const cellsOk = rows.reduce((n, r) => n + [...r.observed].filter((c, i) => c === r.declared[i]).length, 0);
const line = `coverage: ${VARIANTS.length} variants x ${MODES.length} modes = ${VARIANTS.length * MODES.length} runs of the real #1 test (viewport P2, Chromium only); ${cellsOk} of ${VARIANTS.length * MODES.length} cells as declared; ${VARIANTS.length - mismatches} of ${VARIANTS.length} variants as declared; anchors unique and applied: ${anchorsChecked} of ${anchorsChecked}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'the real #1 test of tests/viewport-all.spec.js against a synthetic page, Chromium only', coverage: line, rows }, null, 1)}\n`);
process.exit(mismatches === 0 ? 0 : 1);
