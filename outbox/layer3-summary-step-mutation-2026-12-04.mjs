// Rule 90 for the Layer 3 summary step and the reporter config that feeds it (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 6).
//
// What is claimed. The step "Surface test failures to Step Summary" in .github/workflows/smoke-and-verify.yml (1) walks every nested suite,
// (2) classifies a test by its own status (spec.ok is true for a skipped and for a flaky test, Playwright 1.61.1, measured 2026-12-04),
// (3) checks its counts against the `stats` Playwright wrote into the same report and exits 1 when they differ or when nothing was counted,
// and (4) exits 1 on a failing test. playwright.config.js lists every test in CI and writes the JSON the step reads.
//
// Method. The step's script is read out of the workflow (not retyped) and run, unchanged but for the path it reads, over reports made by two
// REAL `npx playwright test` runs: A (nine tests: top-level, nested, doubly nested; passing, failing, timed out, skipped in the body, fixme,
// flaky) and B (three tests, no failure), plus five edited copies of B (a hidden test, swapped categories, an unknown status, no stats,
// nothing counted) and one run with no results file. Each case has named assertions (A1, A2, ...). Then 16 mutants of the step and 2 of the
// config are applied, each anchor asserted unique and applied, and each mutant's failing assertions must equal the set DECLARED below.
//
// DECLARED BEFORE THE FIRST RUN (Rule 90). Each set was derived from the mechanism, case by case, and is not edited to match a result: a
// mismatch is investigated and the first-run file is kept. Mechanisms, in one line each:
//   M1  walk not recursive: sees the file-level test only, so every case that needs a nested test goes red; E reads "pass, skip differ", not "pass differ".
//   M2  spec.ok first (the old order): skips and flaky counted as passes, so counts differ wherever B or A carries a skip; a failing test is still a failure.
//   M3  flaky classified as a failure: only A has a flaky test.
//   M4  the exit ignores a count mismatch: cases that fail only through the guard exit 0 (C, E, F, H); the message still prints.
//   M5  guard compares totals only: swapped categories with equal totals pass the guard (F); everything else still differs.
//   M6  zero-count guard removed: an empty report with zero stats has nothing that differs (C).
//   M7  the missing-file exit becomes 0 (D1 only; the message still prints).
//   M8  the failure exit is gone, which is the original masking: every case that expects exit 1 through this statement exits 0 (not D, which has its own exit).
//   M9  the ::notice line is not printed (A4). M10 the ::warning line for flaky is not printed (A5).
//   M11 the FAILING TESTS heading is not printed (A3); the bullets under it still are, so G2 stays green.
//   M12 the final else classifies a failure as a pass: A loses its failures; G's unknown status counts as a pass and the counts happen to equal the stats.
//   M13 the guard's expected side is replaced by the step's own counts (vacuous): E, F and H lose their only reason to exit 1.
//   M14 an unknown status is counted as skipped instead of a failure: G reads 1 pass, 0 fail, 2 skip against stats 2 pass, 0 fail, 1 skip, so the guard still exits 1 (G1 stays green) and only the failure list is lost (G2).
//   M15 a skipped test is classified as a failure: every case with a skip reads a failure and a different category split (B1-B4 and the reasons in E and F; A keeps its failure list).
//   M16 the missing-file message is not printed (D2); the exit stays 1.
//   R1  CI reporters lose 'list' (K1). R2  the JSON path no longer matches the step's (K2).
//
// Exit status: 0 = every assertion holds on the committed step and every mutant matched its declared set; 1 = a baseline assertion failed or a mutant did not match;
// 2 = the harness itself is invalid (the real runs did not have the shape this file declares, an anchor was not unique, a mutation was not applied).
//
// Run:  node outbox/layer3-summary-step-mutation-2026-12-04.mjs [--json-out outbox/<file>.json]
import { mkdtempSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const WF = '.github/workflows/smoke-and-verify.yml';
const CONFIG = 'playwright.config.js';
const STEP_PATH = '/tmp/field_browser_results.json';

const DECLARED = {
  M1: ['A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B4', 'E2', 'G2'],
  M2: ['A2', 'A4', 'A5', 'A6', 'B1', 'B2', 'B4', 'E2', 'G2'],
  M3: ['A2', 'A4', 'A5', 'A6'],
  M4: ['C1', 'E1', 'F1', 'H1'],
  M5: ['F1', 'F2'],
  M6: ['C1', 'C2'],
  M7: ['D1'],
  M8: ['A1', 'C1', 'E1', 'F1', 'G1', 'H1'],
  M9: ['A4'],
  M10: ['A5'],
  M11: ['A3'],
  M12: ['A2', 'A3', 'A4', 'A6', 'G1', 'G2'],
  M13: ['E1', 'E2', 'F1', 'F2', 'H1'],
  M14: ['G2'],
  M15: ['A2', 'A4', 'A6', 'B1', 'B2', 'B3', 'B4', 'E2', 'F2'],
  M16: ['D2'],
  R1: ['K1'],
  R2: ['K2'],
};

const MUTANTS = [
  { id: 'M1', what: 'walk is not recursive', anchor: '(s.suites||[]).forEach(x => walk(x, visit));', to: '' },
  { id: 'M2', what: 'classify by spec.ok first', anchor: "if (t.status === 'expected') pass.push(spec.title);", to: 'if (spec.ok) pass.push(spec.title);' },
  { id: 'M3', what: 'flaky is a failure', anchor: "else if (t.status === 'flaky') {", to: "else if (t.status === 'never-flaky') {" },
  { id: 'M4', what: 'exit ignores a count mismatch', anchor: 'if (fail.length > 0 || mismatch) process.exit(1);', to: 'if (fail.length > 0) process.exit(1);' },
  { id: 'M5', what: 'guard compares totals only', anchor: 'const differ = Object.keys(own).filter(k => own[k] !== got[k]);', to: 'const differ = counted === (own.pass + own.fail + own.skip + own.flaky) ? [] : Object.keys(own).filter(k => own[k] !== got[k]);' },
  { id: 'M6', what: 'nothing counted is not a mismatch', anchor: 'const mismatch = counted === 0 || differ.length > 0;', to: 'const mismatch = differ.length > 0;' },
  { id: 'M7', what: 'missing results file exits 0', anchor: 'process.exit(1);  // fail, not silent pass', to: 'process.exit(0);  // fail, not silent pass' },
  { id: 'M8', what: 'no exit on failure (the original masking)', anchor: 'if (fail.length > 0 || mismatch) process.exit(1);', to: 'if (false) process.exit(1);' },
  { id: 'M9', what: 'no ::notice line', anchor: 'console.log(`::notice title=Layer 3 summary step::', to: 'void (`::notice title=Layer 3 summary step::' },
  { id: 'M10', what: 'no ::warning line for flaky tests', anchor: 'flaky.forEach(x => console.log(`::warning', to: 'flaky.forEach(x => void (`::warning' },
  { id: 'M11', what: 'no FAILING TESTS heading', anchor: "console.log('\\nFAILING TESTS:');", to: 'void 0;' },
  { id: 'M12', what: 'a failure is classified as a pass', anchor: 'fail.push({ title: spec.title, err: err.slice(0,300) });', to: 'pass.push(spec.title);' },
  { id: 'M13', what: 'expected side is the step\'s own counts', anchor: 'const own = { pass: st.expected, fail: st.unexpected, skip: st.skipped, flaky: st.flaky };', to: 'const own = { pass: pass.length, fail: fail.length, skip: skip.length, flaky: flaky.length };' },
  { id: 'M14', what: 'an unknown status is skipped, not a failure', anchor: "} else {\n    const err = t.results?.[0]?.error?.message || '(no message)';", to: "} else if (!['unexpected', 'timedOut', 'interrupted'].includes(t.status)) { skip.push(spec.title); } else {\n    const err = t.results?.[0]?.error?.message || '(no message)';" },
  { id: 'M15', what: 'a skipped test is a failure', anchor: "else if (t.status === 'skipped') skip.push(spec.title);", to: "else if (t.status === 'never-skipped') skip.push(spec.title);" },
  { id: 'M16', what: 'no missing-file message', anchor: "console.log('❌ No results file — Playwright crashed before writing JSON');", to: 'void 0;' },
];
const CONFIG_MUTANTS = [
  { id: 'R1', what: "CI reporters lose 'list'", anchor: "? [['list'], ['github'], ['json'", to: "? [['github'], ['json'" },
  { id: 'R2', what: 'CI JSON path no longer the step\'s', anchor: "['json', { outputFile: '/tmp/field_browser_results.json' }]]\n    : [['list']", to: "['json', { outputFile: '/tmp/field_results_elsewhere.json' }]]\n    : [['list']" },
];

// ── the committed step, as the workflow carries it ───────────────────────────────────────────────────────────────────────────────────────
const heredoc = readFileSync(path.join(ROOT, WF), 'utf8').match(/node << 'JSEOF'\n([\s\S]*?)\n\s*JSEOF/);
if (!heredoc) { console.log(`INVALID: the step's script was not found in ${WF}`); process.exit(2); }
const committedStep = heredoc[1].split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');
if (!committedStep.includes(STEP_PATH)) { console.log(`INVALID: the step no longer reads ${STEP_PATH}`); process.exit(2); }
const committedConfig = readFileSync(path.join(ROOT, CONFIG), 'utf8');

// ── two real Playwright runs ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const work = mkdtempSync(path.join(tmpdir(), 'summary-step-'));
symlinkSync(path.join(ROOT, 'node_modules'), path.join(work, 'node_modules'));
function realRun(name, specSource) {
  const dir = path.join(work, name);
  spawnSync('mkdir', ['-p', dir]);
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  writeFileSync(path.join(dir, `${name}.spec.js`), specSource.replaceAll('__COUNTER__', JSON.stringify(path.join(dir, 'counter.txt'))));
  const report = path.join(dir, 'report.json');
  writeFileSync(path.join(dir, 'playwright.config.js'),
    `module.exports = { testDir: '.', testMatch: ['${name}.spec.js'], retries: 1, workers: 1, reporter: [['json', { outputFile: ${JSON.stringify(report)} }]] };\n`);
  const r = spawnSync('npx', ['playwright', 'test'], { cwd: dir, encoding: 'utf8' });
  return { exit: r.status, report: JSON.parse(readFileSync(report, 'utf8')), version: JSON.parse(readFileSync(path.join(ROOT, 'node_modules/@playwright/test/package.json'), 'utf8')).version };
}
const HEAD = "const { test, expect } = require('@playwright/test');\nconst fs = require('fs');\nconst COUNTER = __COUNTER__;\n";
const specA = HEAD + [
  "test('top pass', async () => { expect(1).toBe(1); });",
  "test.describe('Outer', () => {",
  "  test('outer pass', async () => { expect(1).toBe(1); });",
  "  test('outer fail', async () => { expect(1).toBe(2); });",
  "  test('outer skip in body', async () => { test.skip(true, 'no cards'); });",
  "  test.fixme('outer fixme', async () => {});",
  "  test('outer flaky', async () => {",
  "    const n = (fs.existsSync(COUNTER) ? Number(fs.readFileSync(COUNTER, 'utf8')) : 0) + 1;",
  "    fs.writeFileSync(COUNTER, String(n));",
  "    expect(n).toBe(2);",
  '  });',
  "  test('outer timeout', async () => { test.setTimeout(300); await new Promise((r) => setTimeout(r, 2000)); });",
  "  test.describe('Inner', () => {",
  "    test('inner pass', async () => { expect(1).toBe(1); });",
  "    test('inner skip', async () => { test.skip(true, 'no cards'); });",
  '  });', '});', ''].join('\n');
const specB = HEAD + [
  "test('top pass', async () => { expect(1).toBe(1); });",
  "test.describe('G', () => {",
  "  test('G pass', async () => { expect(1).toBe(1); });",
  "  test('G skip', async () => { test.skip(true, 'no cards'); });",
  '});', ''].join('\n');
const runA = realRun('a', specA);
const runB = realRun('b', specB);
const want = { A: { expected: 3, unexpected: 2, skipped: 3, flaky: 1 }, B: { expected: 2, unexpected: 0, skipped: 1, flaky: 0 } };
const pick = (s) => ({ expected: s.expected, unexpected: s.unexpected, skipped: s.skipped, flaky: s.flaky });
if (JSON.stringify(pick(runA.report.stats)) !== JSON.stringify(want.A) || JSON.stringify(pick(runB.report.stats)) !== JSON.stringify(want.B)) {
  console.log(`INVALID: the real runs did not have the declared shape. A ${JSON.stringify(pick(runA.report.stats))} (declared ${JSON.stringify(want.A)}), B ${JSON.stringify(pick(runB.report.stats))} (declared ${JSON.stringify(want.B)})`);
  process.exit(2);
}
console.log(`real runs (Playwright ${runA.version}): A ${JSON.stringify(want.A)} exit ${runA.exit}; B ${JSON.stringify(want.B)} exit ${runB.exit}`);

// ── cases ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const find = (suite, title) => { for (const s of suite.specs ?? []) if (s.title === title) return s; for (const c of suite.suites ?? []) { const f = find(c, title); if (f) return f; } return null; };
const fromB = (edit) => { const r = structuredClone(runB.report); edit(r); return r; };
const caseC = { suites: [], stats: { expected: 0, unexpected: 0, skipped: 0, flaky: 0 } };
const caseE = fromB((r) => { r.suites[0].suites[0].specs = r.suites[0].suites[0].specs.filter((s) => s.title !== 'G pass'); });
const caseF = fromB((r) => { find(r.suites[0], 'G pass').tests[0].status = 'skipped'; });
const caseG = fromB((r) => { find(r.suites[0], 'G pass').tests[0].status = 'weird'; });
const caseH = fromB((r) => { delete r.stats; });

const CASES = [
  { id: 'A', report: runA.report, checks: [
    ['A1', (o) => o.exit === 1],
    ['A2', (o) => o.out.includes('**3 pass · 2 fail · 3 skip**')],
    ['A3', (o) => o.out.includes('FAILING TESTS:') && o.out.includes('  ❌ outer fail') && o.out.includes('  ❌ outer timeout')],
    ['A4', (o) => o.out.includes("::notice title=Layer 3 summary step::3 pass · 2 fail · 3 skip · 1 flaky; Playwright's own totals 3 expected · 2 unexpected · 3 skipped · 1 flaky")],
    ['A5', (o) => o.out.includes('::warning title=Layer 3 flaky test::outer flaky failed, then passed on retry')],
    ['A6', (o) => !o.out.includes('do not equal')]] },
  { id: 'B', report: runB.report, checks: [
    ['B1', (o) => o.exit === 0],
    ['B2', (o) => o.out.includes('**2 pass · 0 fail · 1 skip**')],
    ['B3', (o) => !o.out.includes('FAILING TESTS')],
    ['B4', (o) => !o.out.includes('do not equal')]] },
  { id: 'C', report: caseC, checks: [['C1', (o) => o.exit === 1], ['C2', (o) => o.out.includes('nothing was counted')]] },
  { id: 'D', report: null, checks: [['D1', (o) => o.exit === 1], ['D2', (o) => o.out.includes('No results file')]] },
  { id: 'E', report: caseE, checks: [['E1', (o) => o.exit === 1], ['E2', (o) => /\(pass differ\)/.test(o.out)]] },
  { id: 'F', report: caseF, checks: [['F1', (o) => o.exit === 1], ['F2', (o) => /\(pass, skip differ\)/.test(o.out)]] },
  { id: 'G', report: caseG, checks: [['G1', (o) => o.exit === 1], ['G2', (o) => o.out.includes('  ❌ G pass')]] },
  { id: 'H', report: caseH, checks: [['H1', (o) => o.exit === 1]] },
];
const CHECK_IDS = CASES.flatMap((c) => c.checks.map((x) => x[0])).concat(['K1', 'K2']);

function runStep(stepJs, c) {
  const file = path.join(work, `case-${c.id}.json`);
  if (c.report) writeFileSync(file, JSON.stringify(c.report));
  const env = { ...process.env };
  delete env.GITHUB_STEP_SUMMARY;
  const target = c.report ? file : path.join(work, 'does-not-exist.json');
  const r = spawnSync(process.execPath, ['-e', stepJs.replaceAll(STEP_PATH, target)], { encoding: 'utf8', env });
  return { exit: r.status, out: r.stdout };
}
function configProbe(configSource) {
  const dir = mkdtempSync(path.join(work, 'config-'));
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
  writeFileSync(path.join(dir, 'playwright.config.js'), configSource);
  const r = spawnSync(process.execPath, ['-e', "const c = require('./playwright.config.js'); console.log(JSON.stringify(c.reporter));"], { cwd: dir, encoding: 'utf8', env: { ...process.env, CI: '1' } });
  if (r.status !== 0) return { names: [], jsonPath: null, error: r.stderr.slice(0, 200) };
  const reporters = JSON.parse(r.stdout);
  return { names: reporters.map((x) => x[0]), jsonPath: reporters.find((x) => x[0] === 'json')?.[1]?.outputFile ?? null };
}
function evaluate(stepJs, configSource) {
  const failed = [];
  for (const c of CASES) {
    const o = runStep(stepJs, c);
    for (const [id, test] of c.checks) { let ok = false; try { ok = test(o) === true; } catch { ok = false; } if (!ok) failed.push(id); }
  }
  const k = configProbe(configSource);
  if (!(['list', 'github', 'json'].every((n) => k.names.includes(n)))) failed.push('K1');
  if (k.jsonPath !== STEP_PATH) failed.push('K2');
  return failed;
}

// ── baseline, then mutants ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const baseline = evaluate(committedStep, committedConfig);
console.log(`baseline (the committed step and config): ${CHECK_IDS.length - baseline.length} of ${CHECK_IDS.length} assertions hold${baseline.length ? `; FAILING: ${baseline.join(' ')}` : ''}`);
const rows = [];
let invalid = false;
function apply(source, m) {
  const hits = source.split(m.anchor).length - 1;
  if (hits !== 1) { console.log(`INVALID: ${m.id} anchor occurs ${hits} times, not once`); invalid = true; return null; }
  const out = source.replace(m.anchor, () => m.to);
  if (out === source) { console.log(`INVALID: ${m.id} mutation was not applied`); invalid = true; return null; }
  return out;
}
for (const m of MUTANTS) {
  const step = apply(committedStep, m);
  if (step === null) continue;
  const probeFile = path.join(work, `mutant-${m.id}.js`);
  writeFileSync(probeFile, step);
  const syntax = spawnSync(process.execPath, ['--check', probeFile], { encoding: 'utf8' });
  if (syntax.status !== 0) { console.log(`INVALID: ${m.id} produced a script that does not parse: ${syntax.stderr.split('\n').find((l) => l.includes('Error')) ?? ''}`); invalid = true; continue; }
  rows.push({ id: m.id, what: m.what, failed: evaluate(step, committedConfig) });
}
for (const m of CONFIG_MUTANTS) {
  const cfg = apply(committedConfig, m);
  if (cfg === null) continue;
  rows.push({ id: m.id, what: m.what, failed: evaluate(committedStep, cfg) });
}
let matched = 0;
for (const r of rows) {
  const want = [...DECLARED[r.id]].sort().join(' ');
  const got = [...r.failed].sort().join(' ');
  r.declared = DECLARED[r.id];
  r.matched = want === got;
  if (r.matched) matched += 1;
  console.log(`${r.matched ? 'MATCH   ' : 'MISMATCH'} ${r.id} ${r.what}: red = [${got}]${r.matched ? '' : `, declared [${want}]`}`);
}
const everyCheckKilled = CHECK_IDS.every((id) => rows.some((r) => r.failed.includes(id)));
const neverKilled = CHECK_IDS.filter((id) => !rows.some((r) => r.failed.includes(id)));
console.log(`coverage: ${rows.length} mutants applied (each anchor unique, each result different from the source, each step script parses); ${CHECK_IDS.length - neverKilled.length} of ${CHECK_IDS.length} assertions are turned red by at least one mutant${neverKilled.length ? ` (never red: ${neverKilled.join(' ')})` : ''}; ${CASES.length} cases from 2 real Playwright runs plus 5 edited copies and 1 missing file; the real field_browser.test.js report is not used (it needs the live URL)`);
console.log(`layer3-summary-step-mutation: ${matched} of ${rows.length} mutants matched their declared failing set exactly`);
const jsonOut = process.argv.includes('--json-out') ? process.argv[process.argv.indexOf('--json-out') + 1] : null;
if (jsonOut) writeFileSync(path.resolve(ROOT, jsonOut), JSON.stringify({ playwright: runA.version, baselineFailing: baseline, assertions: CHECK_IDS, rows, matched, total: rows.length, neverRed: neverKilled }, null, 2) + '\n');
if (invalid) process.exit(2);
process.exit(baseline.length === 0 && matched === rows.length && everyCheckKilled ? 0 : 1);
