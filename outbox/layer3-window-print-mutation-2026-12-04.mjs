#!/usr/bin/env node
// Mutation proof for the observation-window pin (S04 and S04b in field_browser.test.js): each edit of the test file must turn exactly the checks it should red.
//
//   node outbox/layer3-window-print-mutation-2026-12-04.mjs [--json-out <path>]      (from the repo root; no network, no browser: the "Observation windows" tests only)
//
// Verified: 2026-12-04, method: this script over a scratch copy of field_browser.test.js (docs/ and node_modules symlinked), conditions: Playwright's own runner with --retries=0; the two
// tests selected by `-g "Observation windows"` are S04 and S04b. docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 3, is the CC-CMD behind them.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). S04 calls the real assertResponsesAccounted with three windows (3000, 500, 1234) and an empty
// response list, captures its console output, and requires each printed `responses:` line to contain `recorded over data-ready + <window> ms,`. S04b reads the test file's own source
// and requires F02, F03, F04 and F10 each to define one `const WINDOW_MS = <n>;`, wait it with `await awaitReady(page, WINDOW_MS);` and print that same constant (through
// `assertResponsesAccounted(responses, WINDOW_MS);` or inside their own line as `data-ready + ${WINDOW_MS} ms`), and every call of assertResponsesAccounted before the S04 group to be
// inside one of those four.
//   W1  the helper's line drops the window           -> S04 red (no line carries `+ 3000 ms,`). S04b reads the callers, not the helper: passes.
//   W2  the helper prints a hard-coded 3000          -> S04 red: the 500 and the 1234 lines are wrong (a constant would pass a single-window test). S04b passes.
//   W3  F03 passes 0 to the helper                   -> S04b red: F03 neither passes WINDOW_MS nor prints it. S04 passes (the helper is untouched).
//   W4  F10 waits 600 and prints 500                 -> S04b red: F10 no longer waits WINDOW_MS. S04 passes.
//   W5  F04's own line drops the window              -> S04b red: F04 no longer prints WINDOW_MS. S04 passes.
//   W6  F02's own line drops the window              -> S04b red, for the same reason in F02. S04 passes.
//   W7  F03's constant renamed (WINDOW_X)            -> S04b red: F03 defines WINDOW_MS 0 times. S04 passes.
//   W8  a fifth caller in F05's body                 -> S04b red: three calls before the S04 group (declaration excluded: two + the new one) against two inside the four tests. S04 passes.
//   W9  F03's window 3000 -> 3500                    -> BOTH PASS: equivalent by design. The numbers are not pinned (widening a window is legitimate); only print = wait is.
//   W10 the line's prefix `responses:` -> `resp:`   -> S04 red: no line starts with `responses: `. S04b passes.
//   W11 the helper's console.log removed             -> S04 red: no line printed at all. S04b passes.
//   W12 F10's call of the helper removed             -> S04b red: F10 prints nothing. S04 passes.
//   W13 F04 waits 2500 and prints 2000               -> S04b red: F04 no longer waits WINDOW_MS. S04 passes.
//   W14 F03 gets a second WINDOW_MS in a nested block-> S04b red: F03 defines it twice (the regex counts both). S04 passes.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TEST = fs.readFileSync(path.join(REPO, 'field_browser.test.js'), 'utf8');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();

const TESTS = ['S04', 'S04b'];

// anchors: each must occur exactly once in the test file, and each edit must change it
const HELPER_PRINT = 'recorded over data-ready + ${windowMs} ms, ${nonOk} with status';
const HELPER_LOG = 'console.log(`responses: ${all.length} recorded over';
const F03_CONST = '    const WINDOW_MS = 3000; // sentinel + 3s for async settle';
const F03_CALL = '    assertResponsesAccounted(responses, WINDOW_MS);\n  });\n\n  // F04 — Runtime: captureFieldError() queue empty';
const F04_WAIT = '    const WINDOW_MS = 2000; // sentinel + 2s buffer\n    await page.goto(LIVE_URL, { waitUntil: \'domcontentloaded\', timeout: 30000 });\n    await awaitReady(page, WINDOW_MS);';
const F04_PRINT = 'read at data-ready + ${WINDOW_MS} ms: ${errs.length} entries';
const F10_WAIT = '    const WINDOW_MS = 500; // debug panel is static HTML\n    await page.goto(LIVE_URL + \'?debug=1\', { waitUntil: \'domcontentloaded\', timeout: 30000 });\n    await awaitReady(page, WINDOW_MS);';
const F10_CALL = '    expect(errors, `Console errors at ?debug=1: ${errors.join(\'; \')}`).toHaveLength(0);\n    assertResponsesAccounted(responses, WINDOW_MS);';
const F02_PRINT = '${responses.length} responses recorded over data-ready + ${WINDOW_MS} ms, ${serverErrors.length} server errors';
const F05_SKIP = 'if (!(await cardsRendered(page))) { test.skip(true, \'No game cards — skip broadcast provider test\'); return; }';

const MUTANTS = [
  { id: 'W1', what: 'the helper\'s line drops the window', edits: [[HELPER_PRINT, 'recorded over data-ready, ${nonOk} with status']], declared: ['S04'] },
  { id: 'W2', what: 'the helper prints a hard-coded 3000', edits: [[HELPER_PRINT, 'recorded over data-ready + 3000 ms, ${nonOk} with status']], declared: ['S04'] },
  { id: 'W3', what: 'F03 passes 0 to the helper', edits: [[F03_CALL, F03_CALL.replace('assertResponsesAccounted(responses, WINDOW_MS);', 'assertResponsesAccounted(responses, 0);')]], declared: ['S04b'] },
  { id: 'W4', what: 'F10 waits 600 and prints 500', edits: [[F10_WAIT, F10_WAIT.replace('awaitReady(page, WINDOW_MS)', 'awaitReady(page, 600)')]], declared: ['S04b'] },
  { id: 'W5', what: 'F04\'s own line drops the window', edits: [[F04_PRINT, 'read at data-ready: ${errs.length} entries']], declared: ['S04b'] },
  { id: 'W6', what: 'F02\'s own line drops the window', edits: [[F02_PRINT, '${responses.length} responses recorded over data-ready, ${serverErrors.length} server errors']], declared: ['S04b'] },
  { id: 'W7', what: 'F03\'s constant renamed WINDOW_X', edits: [[F03_CONST, F03_CONST.replace('WINDOW_MS', 'WINDOW_X')]], declared: ['S04b'] },
  { id: 'W8', what: 'a fifth caller of the helper in F05\'s body', edits: [[F05_SKIP, `${F05_SKIP}\n    assertResponsesAccounted([], 1);`]], declared: ['S04b'] },
  { id: 'W9', what: 'F03\'s window 3000 -> 3500', edits: [[F03_CONST, F03_CONST.replace('3000', '3500')]], declared: [], equivalent: true },
  { id: 'W10', what: 'the line\'s prefix `responses:` -> `resp:`', edits: [[HELPER_LOG, HELPER_LOG.replace('`responses:', '`resp:')]], declared: ['S04'] },
  { id: 'W11', what: 'the helper\'s console.log removed', edits: [[HELPER_LOG, HELPER_LOG.replace('console.log(', 'void (')]], declared: ['S04'] },
  { id: 'W12', what: 'F10\'s call of the helper removed', edits: [[F10_CALL, F10_CALL.replace('\n    assertResponsesAccounted(responses, WINDOW_MS);', '')]], declared: ['S04b'] },
  { id: 'W13', what: 'F04 waits 2500 and prints 2000', edits: [[F04_WAIT, F04_WAIT.replace('awaitReady(page, WINDOW_MS)', 'awaitReady(page, 2500)')]], declared: ['S04b'] },
  { id: 'W14', what: 'F03 gets a second WINDOW_MS in a nested block', edits: [[F03_CONST, `${F03_CONST}\n    { const WINDOW_MS = 1; void WINDOW_MS; }`]], declared: ['S04b'] },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 100))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text && !MUTANTS.find((m) => m.id === id)?.equivalent) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

function runTests(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `l3win-${label}-`));
  fs.writeFileSync(path.join(dir, 'field_browser.test.js'), text);
  for (const f of ['playwright.config.js', 'package.json']) fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.symlinkSync(path.join(REPO, 'docs'), path.join(dir, 'docs'));
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'), ['test', 'field_browser.test.js', '-g', 'Observation windows', '--reporter=json', '--retries=0'], { cwd: dir, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch { /* reported below */ }
  const specs = [];
  const walk = (suite) => { for (const sp of suite.specs || []) specs.push({ id: sp.title.split(' ')[0], ok: sp.ok }); for (const s of suite.suites || []) walk(s); };
  if (report) for (const s of report.suites || []) walk(s);
  fs.rmSync(dir, { recursive: true, force: true });
  return { specs, failed: specs.filter((x) => !x.ok).map((x) => x.id), ran: specs.length, parsed: !!report };
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(TEST, m.edits, m.id) }));
const results = [];
let bad = 0;

const control = runTests('control', TEST);
const controlOk = control.parsed && control.ran === TESTS.length && control.failed.length === 0 && same(control.specs.map((x) => x.id), TESTS);
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.ran} tests ran (${control.specs.map((x) => x.id).join(', ')}); failing: [${control.failed.join(', ')}]`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, ran: control.ran, failed: control.failed });

for (const { m, text } of built) {
  const r = runTests(m.id, text);
  const ok = r.parsed && r.ran === TESTS.length && same(r.failed, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${r.failed.join(', ')}]  (${r.ran} tests ran)`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: r.failed, ran: r.ran, ok, equivalent: !!m.equivalent });
}

const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; each run executed the ${TESTS.length} no-network tests (${TESTS.join(', ')}); ${MUTANTS.filter((m) => m.equivalent).length} equivalent mutant(s) survive by design`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'playwright over a mutated scratch copy of field_browser.test.js', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
