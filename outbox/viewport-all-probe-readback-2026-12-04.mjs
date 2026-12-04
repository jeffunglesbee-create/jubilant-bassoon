// Rule 90 for .github/workflows/viewport-all-probe.yml (docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md, Task 1).
//
// What is claimed. The probe runs the SAME command as viewport-tests.yml with the JSON reporter, writes the report to an absolute path, reads it back
// with a script that (1) prints its coverage (tests, projects, its own counts and Playwright's), (2) names every failing and flaky test by project and
// error, and (3) exits 1 when the report is missing or not JSON, holds no tests, or counts differently from the totals Playwright wrote into it;
// and the commit step adds the file the run wrote.
//
// Method. The read-back script is read out of the workflow (not retyped) and run, unchanged, over a report made by a REAL `npx playwright test` run
// (two projects; a top-level pass; inside a describe a pass, a failure, a skip and a flaky test) and over four edited or absent copies. Then 8
// mutants of that script and 3 of the workflow text are applied, each anchor asserted unique and applied, and each mutant's failing assertions must
// equal the set DECLARED below.
//
// DECLARED BEFORE THE FIRST RUN (Rule 90), each derived from the mechanism and not edited to match a result:
//   X1 comparison with Playwright's totals dropped from the exit: a report whose own totals differ exits 0 (C1).
//   X2 zero-tests guard dropped: an empty report with zero totals has nothing that differs, so it exits 0 (C2).
//   X3 walk not recursive: the nested tests are not seen, so the counts differ from Playwright's and the baseline exits 1 (B1), its coverage line reads fewer tests (B2),
//      and the failing and the flaky test, both inside the describe, are not listed (B3, B4).
//   X4 a flaky test counted as expected: its own counts differ from Playwright's (B1) and the two totals on the coverage line differ (B2); the listing reads each test's own status (B3, B4 hold).
//   X5 no listing of failing or flaky tests (B3, B4).
//   X6 project name dropped: the coverage line reads one project (B2) and no listed line carries a project (B3, B4).
//   X7 the error text is not printed: the failing line carries no assertion text (B3).
//   X8 an unreadable report counts as an empty one and the zero guard is gone: the empty report, the missing file and the non-JSON file all exit 0 (C2, C3, C4).
//   W1 the run step writes a relative report path: the two steps no longer name the same absolute file (K1).
//   W2 the commit step adds a pattern that does not match the report's name (K2).
//   W3 the probe's command differs from viewport-tests.yml's (K3).
//
// Exit status: 0 = every assertion holds on the committed workflow and every mutant matched its declared set; 1 = a baseline assertion failed or a mutant did not
// match; 2 = the harness itself is invalid (the real run did not have the shape this file declares, an anchor was not unique, a mutation was not applied).
//
// Run:  node outbox/viewport-all-probe-readback-2026-12-04.mjs [--json-out outbox/<file>.json]
import { mkdtempSync, writeFileSync, readFileSync, symlinkSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const WF = '.github/workflows/viewport-all-probe.yml';
const SUITE_WF = '.github/workflows/viewport-tests.yml';
const REPORT_NAME = 'viewport-all-report-T.json';
const args = process.argv.slice(2);
const jsonOut = args.includes('--json-out') ? args[args.indexOf('--json-out') + 1] : null;
const invalid = (msg) => { console.log(`INVALID: ${msg}`); process.exit(2); };

const DECLARED = {
  X1: ['C1'], X2: ['C2'], X3: ['B1', 'B2', 'B3', 'B4'], X4: ['B1', 'B2'], X5: ['B3', 'B4'], X6: ['B2', 'B3', 'B4'], X7: ['B3'], X8: ['C2', 'C3', 'C4'],
  W1: ['K1'], W2: ['K2'], W3: ['K3'],
};
const ZERO_GUARD = 'if (rows.length === 0 || differ.length) {';
const READ = "const r = JSON.parse(fs.readFileSync(f, 'utf8'));";
const MUTANTS = [
  { id: 'X1', what: 'comparison with Playwright\'s totals dropped from the exit', edits: [[ZERO_GUARD, 'if (rows.length === 0) {']] },
  { id: 'X2', what: 'zero-tests guard dropped', edits: [[ZERO_GUARD, 'if (differ.length) {']] },
  { id: 'X3', what: 'walk is not recursive', edits: [['(s.suites || []).forEach(x => walk(x, here, visit));', 'void 0;']] },
  { id: 'X4', what: 'a flaky test is counted as expected', edits: [['rows.forEach(x => { by[x.status] = (by[x.status] || 0) + 1; });', "rows.forEach(x => { const k = x.status === 'flaky' ? 'expected' : x.status; by[k] = (by[k] || 0) + 1; });"]] },
  { id: 'X5', what: 'failing and flaky tests are not listed', edits: [["rows.filter(x => x.status === 'unexpected' || x.status === 'flaky').forEach(x => {", 'rows.filter(x => false).forEach(x => {']] },
  { id: 'X6', what: 'project name dropped', edits: [['project: t.projectName,', "project: '',"]] },
  { id: 'X7', what: 'error text not printed', edits: [['const first = x.err ? clean(', 'const first = false ? clean(']] },
  { id: 'X8', what: 'an unreadable report counts as an empty one, and no zero guard', edits: [[READ, "let r; try { r = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { r = { suites: [], stats: { expected: 0, unexpected: 0, skipped: 0, flaky: 0 } }; }"], [ZERO_GUARD, 'if (differ.length) {']] },
];
const WF_MUTANTS = [
  { id: 'W1', what: 'the run step writes a relative report path', anchor: 'PLAYWRIGHT_JSON_OUTPUT_NAME="$GITHUB_WORKSPACE/outbox/viewport-all-report-${STAMP}.json"', to: 'PLAYWRIGHT_JSON_OUTPUT_NAME="outbox/viewport-all-report-${STAMP}.json"' },
  { id: 'W2', what: 'the commit step adds a pattern that is not the report\'s name', anchor: 'git add outbox/viewport-all-report-*.json', to: 'git add outbox/viewport-all-reports-*.json' },
  { id: 'W3', what: 'the probe runs a different config than viewport-tests.yml', anchor: '--config=tests/viewport.playwright.config.js --reporter=json', to: '--config=tests/other.playwright.config.js --reporter=json' },
];

// ── the committed read-back script, as the workflow carries it ─────────────────────────────────────────────────────────────────────────────────────
const wfText = readFileSync(path.join(ROOT, WF), 'utf8');
const heredoc = wfText.match(/node - "\$GITHUB_WORKSPACE\/outbox\/viewport-all-report-\$\{STAMP\}\.json" <<'JSEOF'\n([\s\S]*?)\n\s*JSEOF/);
if (!heredoc) invalid(`the read-back script was not found in ${WF}`);
const committedScript = heredoc[1].split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');

// ── one real Playwright run ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const work = mkdtempSync(path.join(tmpdir(), 'vp-readback-'));
const dir = path.join(work, 'real');
mkdirSync(dir);
symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
writeFileSync(path.join(dir, 'a.spec.js'), [
  "const { test, expect } = require('@playwright/test');",
  "const fs = require('fs');",
  `const COUNTER = ${JSON.stringify(path.join(dir, 'counter-'))};`,
  "test('top pass', async () => { expect(1).toBe(1); });",
  "test.describe('Outer', () => {",
  "  test('outer pass', async () => { expect(1).toBe(1); });",
  "  test('outer fail', async () => { expect(1).toBe(2); });",
  "  test('outer skip in body', async () => { test.skip(true, 'no cards'); });",
  "  test('outer flaky', async ({}, testInfo) => {",
  "    const file = COUNTER + testInfo.project.name;",
  "    const n = (fs.existsSync(file) ? Number(fs.readFileSync(file, 'utf8')) : 0) + 1;",
  "    fs.writeFileSync(file, String(n));",
  "    expect(n).toBe(2);",
  '  });',
  '});', ''].join('\n'));
const reportPath = path.join(dir, 'report.json');
writeFileSync(path.join(dir, 'playwright.config.js'),
  `module.exports = { testDir: '.', testMatch: ['a.spec.js'], retries: 1, workers: 1, projects: [{ name: 'p1' }, { name: 'p2' }], reporter: [['json', { outputFile: ${JSON.stringify(reportPath)} }]] };\n`);
const real = spawnSync('npx', ['playwright', 'test'], { cwd: dir, encoding: 'utf8' });
const realReport = JSON.parse(readFileSync(reportPath, 'utf8'));
const pick = (s) => ({ expected: s.expected, unexpected: s.unexpected, skipped: s.skipped, flaky: s.flaky });
const wantStats = { expected: 4, unexpected: 2, skipped: 2, flaky: 2 };
if (real.status !== 1 || JSON.stringify(pick(realReport.stats)) !== JSON.stringify(wantStats)) {
  invalid(`the real run did not have the declared shape: exit ${real.status}, stats ${JSON.stringify(pick(realReport.stats))}, declared ${JSON.stringify(wantStats)}`);
}

// ── running a read-back script on a report file (or none) ─────────────────────────────────────────────────────────────────────────────────────────
let runNo = 0;
function runScript(script, reportJson) {
  const d = path.join(work, `run-${++runNo}`);
  mkdirSync(d);
  writeFileSync(path.join(d, 'step.js'), script);
  const file = path.join(d, REPORT_NAME);
  if (reportJson !== null) writeFileSync(file, typeof reportJson === 'string' ? reportJson : JSON.stringify(reportJson));
  const r = spawnSync('node', [path.join(d, 'step.js'), file], { encoding: 'utf8' });
  return { exit: r.status, out: `${r.stdout}${r.stderr}` };
}
const edited = (fn) => { const c = JSON.parse(JSON.stringify(realReport)); fn(c); return c; };
const CASES = {
  base: realReport,
  statsOff: edited((c) => { c.stats.expected += 1; }),
  empty: edited((c) => { c.suites = []; c.stats = { expected: 0, unexpected: 0, skipped: 0, flaky: 0 }; }),
  missing: null,
  notJson: 'this is not json',
};
const ASSERTIONS = (res, wfSrc) => {
  const b = res.base, line = (re) => b.out.split('\n').find((l) => re.test(l)) || '';
  const cov = line(/^coverage:/);
  const ownTotals = (cov.match(/this read (\{[^}]*\})/) || [])[1], pwTotals = (cov.match(/Playwright's own totals (\{[^}]*\})/) || [])[1];
  const count = (s, sub) => s.split(sub).length - 1;
  return {
    B1: b.exit === 0,
    B2: /^coverage: 10 tests in the report across 2 project\(s\) \(p1, p2\)/.test(cov) && !!ownTotals && ownTotals === pwTotals,
    B3: /^UNEXPECTED {2}\[p1\] Outer > outer fail:.*Expected: 2/m.test(b.out) && /^UNEXPECTED {2}\[p2\] Outer > outer fail:.*Expected: 2/m.test(b.out),
    B4: /^FLAKY {2}\[p1\] Outer > outer flaky:/m.test(b.out) && /^FLAKY {2}\[p2\] Outer > outer flaky:/m.test(b.out),
    C1: res.statsOff.exit === 1 && /differ from Playwright's own totals/.test(res.statsOff.out),
    C2: res.empty.exit === 1,
    C3: res.missing.exit === 1,
    C4: res.notJson.exit === 1,
    K1: count(wfSrc, '"$GITHUB_WORKSPACE/outbox/viewport-all-report-${STAMP}.json"') === 2,
    K2: count(wfSrc, 'git add outbox/viewport-all-report-*.json') === 1,
    K3: (() => { const m = wfSrc.match(/npx playwright test (tests\/viewport-all\.spec\.js --config=\S+) --reporter=json/); return !!m && readFileSync(path.join(ROOT, SUITE_WF), 'utf8').includes(`npx playwright test ${m[1]}`); })(),
  };
};
function evaluate(script, wfSrc) {
  const res = {};
  for (const [k, v] of Object.entries(CASES)) res[k] = runScript(script, v);
  return ASSERTIONS(res, wfSrc);
}
const unique = (text, anchor, where) => {
  const n = text.split(anchor).length - 1;
  if (n !== 1) invalid(`anchor not unique in ${where} (${n} hits): ${anchor.slice(0, 70)}`);
};

// ── baseline ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const base = evaluate(committedScript, wfText);
const failedBase = Object.entries(base).filter(([, ok]) => !ok).map(([k]) => k);
console.log(`real run (Playwright ${JSON.parse(readFileSync(path.join(ROOT, 'node_modules/@playwright/test/package.json'), 'utf8')).version}): exit ${real.status}, stats ${JSON.stringify(pick(realReport.stats))}`);
console.log(`baseline (the committed workflow): ${Object.keys(base).length - failedBase.length} of ${Object.keys(base).length} assertions hold${failedBase.length ? `; RED: ${failedBase.join(' ')}` : ''}`);

// ── mutants ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const rows = [];
let allMatch = failedBase.length === 0;
const everRed = new Set();
const runMutant = (m, script, wfSrc) => {
  if (script === committedScript && wfSrc === wfText) invalid(`mutant ${m.id} changed nothing`);
  const got = evaluate(script, wfSrc);
  const red = Object.entries(got).filter(([, ok]) => !ok).map(([k]) => k);
  red.forEach((k) => everRed.add(k));
  const want = DECLARED[m.id];
  const match = JSON.stringify([...red].sort()) === JSON.stringify([...want].sort());
  if (!match) allMatch = false;
  rows.push({ id: m.id, what: m.what, declared: want, red, match });
  console.log(`${match ? 'MATCH   ' : 'MISMATCH'} ${m.id} ${m.what}: red = [${red.join(' ')}]${match ? '' : `  declared [${want.join(' ')}]`}`);
};
for (const m of MUTANTS) {
  let script = committedScript;
  for (const [anchor, to] of m.edits) { unique(script, anchor, `the read-back script (${m.id})`); script = script.replace(anchor, () => to); }
  try { new Function(script.replace(/^#!.*\n/, '')); } catch (e) { invalid(`mutant ${m.id} does not parse: ${e.message}`); }
  runMutant(m, script, wfText);
}
for (const m of WF_MUTANTS) {
  unique(wfText, m.anchor, `the workflow (${m.id})`);
  runMutant(m, committedScript, wfText.replace(m.anchor, () => m.to));
}
const neverRed = Object.keys(base).filter((k) => !everRed.has(k));
console.log(`coverage: ${MUTANTS.length + WF_MUTANTS.length} mutants applied (each anchor unique, each result different from the source, each script parses); ${Object.keys(base).length - neverRed.length} of ${Object.keys(base).length} assertions are turned red by at least one mutant${neverRed.length ? `; NEVER RED: ${neverRed.join(' ')}` : ''}; 5 cases from 1 real Playwright run`);
if (neverRed.length) allMatch = false;
console.log(`viewport-all-probe-readback: ${rows.filter((r) => r.match).length} of ${rows.length} mutants matched their declared failing set exactly`);
if (jsonOut) writeFileSync(path.join(ROOT, jsonOut), JSON.stringify({ baseline: base, mutants: rows, neverRed }, null, 2));
process.exit(allMatch ? 0 : 1);
