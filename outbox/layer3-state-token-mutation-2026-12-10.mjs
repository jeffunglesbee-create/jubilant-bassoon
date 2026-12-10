// Rule 90 for the state file's L3 token (FIELD-CURRENT-STATE.md, header line), the one claim in that file CI did not keep true.
//
// What is claimed. Until 2026-12-10 the header said `L3: 15/15` and the file listed F16 to F20 as unbuilt. Both were stale: field_browser.test.js has
// carried F01 to F20 since 733e0a29 (2026-11-19), and the update-current-state job's four sed lines rewrite HEAD, Deployed, File and Smoke only. The token is
// now written from the counts the Surface step in .github/workflows/smoke-and-verify.yml has already checked against Playwright's own totals:
//   (1) the Surface step appends `l3=<n> pass · <n> fail · <n> skip · <n> flaky (at <sha7>)` to $GITHUB_OUTPUT, and only when its counts equal the report's stats;
//   (2) the browser-test job exposes it (outputs.l3 from the step with id `surface`) and update-current-state reads it as needs.browser-test.outputs.l3;
//   (3) set_l3 in the "Commit if changed" step rewrites the header's L3 field from it, and does nothing when the output is empty (the job did not run), after each
//       of the two places that regenerate the header (the first attempt and the retry);
//   (4) the committed FIELD-CURRENT-STATE.md has exactly one L3 field, last on its line (the sed replaces to the end of the line), says nothing about F16 to F20
//       being unbuilt, and carries no hand-typed test counts on its Testing line.
// Why the token comes from a job output and not from /tmp/field_browser_results.json in the update step: that file is written by the browser-test job on its own
// runner; update-current-state is a separate job on another runner, where the path does not exist.
//
// Method. The Surface step's script is read out of the workflow (not retyped) and run unchanged but for the path it reads, over reports made by two REAL
// `npx playwright test` runs (A: failing, flaky, timed out and skipped tests; B: clean with one skip) and four edited copies of B plus one empty report, with
// GITHUB_OUTPUT pointing at a file and GITHUB_SHA fixed. The workflow is parsed as YAML for the wiring (W1, W2). set_l3 is cut out of the workflow text and EXECUTED in bash
// against a copy of the real state file (W4). The state file's own claims are read from the committed file (D1 to D3). Then 19 mutants are applied, each anchor asserted
// unique and applied, each result parsed again (script: node --check; workflow: js-yaml), and each mutant's red assertions must equal the set DECLARED below.
//
// What this does not prove, and what does. GitHub's own handling of $GITHUB_OUTPUT and of needs.<job>.outputs is not exercised here (the same mechanism is already
// used by smoke-static's skip_visual output, whose consumer is `needs.smoke-static.outputs.skip_visual`). The first push after this lands runs it: the bot commit
// "ci: update current state <sha>" must carry a header whose L3 field reads `<n> pass · <n> fail · <n> skip · <n> flaky (at <sha7>)`.
//
// DECLARED BEFORE THE FIRST RUN (Rule 90). Each set was derived from the mechanism, case by case, and is not edited to match a result: a mismatch is investigated
// and the first-run file is kept. Assertions: T1 report A writes its token; T2 report B writes its token; T3 to T7 write nothing when the counts disagree with the
// report's own totals (T3 nothing counted, T4 a hidden test, T5 swapped categories, T6 an unknown status, T7 no stats); T8 the step still runs with no GITHUB_OUTPUT.
// W1 the job output names the Surface step's id; W2 the update step reads the job output, and the job needs browser-test; W4a a token replaces the field and nothing else;
// W4b an empty token changes nothing; W4c a second token replaces the first; W5 set_l3 follows every regeneration of the header. D1, D2, D3 as in (4).
//   S1 the append never runs: T1, T2.
//   S2 the guard on a count mismatch is gone: the five cases whose counts disagree write a token (T3 to T7); T8 and the clean cases are unaffected.
//   S3 the guard on GITHUB_OUTPUT being set is gone: appendFileSync(undefined) throws, so only the run without the variable fails (T8).
//   S4 the commit stamp is gone: T1, T2.   S5 the flaky count is gone: T1, T2.   S6 fail and skip swapped: A reads 3 and 2, B reads 1 and 0, both differ: T1, T2.
//   S9 the stamp is 40 characters, not 7: T1, T2.
//   Y1 the job output block is gone: W1.   Y2 the step has no id: W1.   Y3 the update step has no env for the token: W2.   Y4 the empty-token guard is gone, so a
//   skipped browser-test blanks the field: W4b only.   Y5 the sed pattern no longer matches the field: W4a and W4c (the empty-token case changes nothing either way).
//   Y6a / Y6b one of the two calls is gone: W5.   Y8 update-current-state no longer needs browser-test: W2.
//   F1 the stale gap row is back: D2.   F2 a hand-typed count is back on the Testing line: D3.   F3 a field follows L3: D1.   F4 the L3 field is gone: D1, W4a, W4c.
// CORRECTION TO THE DECLARATION, made after the first run and kept visible: F4 was declared [D1] and the first run read [D1 W4a W4c]
// (outbox/layer3-state-token-mutation-firstrun-2026-12-10.txt, 18 of 19 matched). The harness was right and the declaration was wrong: W4 runs set_l3 against the state
// file, and with no L3 field in it the sed has nothing to replace, so no token can appear. That is the same fact D1 states from the other side, and the red is correct.
// The other 18 declarations were not touched.
//
// Exit status: 0 = every assertion holds on the committed files and every mutant matched its declared set; 1 = a baseline assertion failed or a mutant did not match;
// 2 = the harness itself is invalid (the real runs did not have the declared shape, an anchor was not unique, a mutation was not applied, a mutant did not parse).
//
// Run:  node outbox/layer3-state-token-mutation-2026-12-10.mjs [--json-out outbox/<file>.json]
import { mkdtempSync, writeFileSync, readFileSync, symlinkSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(ROOT, 'package.json'));
const yaml = require('js-yaml');
const WF = '.github/workflows/smoke-and-verify.yml';
const STATE = 'FIELD-CURRENT-STATE.md';
const STEP_PATH = '/tmp/field_browser_results.json';
const FAKE_SHA = '0123456789abcdef0123456789abcdef01234567';
const SURFACE = 'Surface test failures to Step Summary';
const COMMIT = 'Commit if changed';

const DECLARED = {
  S1: ['T1', 'T2'],
  S2: ['T3', 'T4', 'T5', 'T6', 'T7'],
  S3: ['T8'],
  S4: ['T1', 'T2'],
  S5: ['T1', 'T2'],
  S6: ['T1', 'T2'],
  S9: ['T1', 'T2'],
  Y1: ['W1'],
  Y2: ['W1'],
  Y3: ['W2'],
  Y4: ['W4b'],
  Y5: ['W4a', 'W4c'],
  Y6a: ['W5'],
  Y6b: ['W5'],
  Y8: ['W2'],
  F1: ['D2'],
  F2: ['D3'],
  F3: ['D1'],
  F4: ['D1', 'W4a', 'W4c'], // declared ['D1'] before the first run; corrected, see the header
};

// Script mutants: anchors in the Surface step's script (as extracted, de-indented).
const STEP_MUTANTS = [
  { id: 'S1', what: 'the append never runs', anchor: 'if (!mismatch && outPath) fs.appendFileSync(outPath,', to: 'if (false) fs.appendFileSync(outPath,' },
  { id: 'S2', what: 'no guard on a count mismatch', anchor: 'if (!mismatch && outPath)', to: 'if (outPath)' },
  { id: 'S3', what: 'no guard on GITHUB_OUTPUT being set', anchor: 'if (!mismatch && outPath)', to: 'if (!mismatch)' },
  { id: 'S4', what: 'no commit stamp', anchor: ' (at ${String(process.env.GITHUB_SHA).slice(0, 7)})', to: '' },
  { id: 'S5', what: 'no flaky count', anchor: ' · ${got.flaky} flaky (at', to: ' (at' },
  { id: 'S6', what: 'fail and skip swapped', anchor: 'l3=${got.pass} pass · ${got.fail} fail · ${got.skip} skip', to: 'l3=${got.pass} pass · ${got.skip} fail · ${got.fail} skip' },
  { id: 'S9', what: 'stamp is 40 characters', anchor: 'String(process.env.GITHUB_SHA).slice(0, 7)', to: 'String(process.env.GITHUB_SHA).slice(0, 40)' },
];
// Workflow mutants: anchors in the workflow text.
const WF_MUTANTS = [
  { id: 'Y1', what: 'no job output block', anchor: '    outputs:\n      l3: ${{ steps.surface.outputs.l3 }}\n', to: '' },
  { id: 'Y2', what: 'the Surface step has no id', anchor: '        id: surface\n', to: '' },
  { id: 'Y3', what: 'the update step has no env for the token', anchor: '        env:\n          L3_TOKEN: ${{ needs.browser-test.outputs.l3 }}\n', to: '' },
  { id: 'Y4', what: 'no guard on an empty token', anchor: 'if [ -n "$L3_TOKEN" ]; then', to: 'if true; then' },
  { id: 'Y5', what: 'the sed pattern does not match the field', anchor: 'sed -i "s/\\*\\*L3:\\*\\* .*/', to: 'sed -i "s/\\*\\*L3\\*\\* .*/' },
  { id: 'Y6a', what: 'no set_l3 after the first regeneration', anchor: 'FIELD-CURRENT-STATE.md\n          set_l3\n\n          python3 -c "', to: 'FIELD-CURRENT-STATE.md\n\n          python3 -c "' },
  { id: 'Y6b', what: 'no set_l3 after the retry regeneration', anchor: '              set_l3\n              python3 -c "', to: '              python3 -c "' },
  { id: 'Y8', what: 'update-current-state does not need browser-test', anchor: 'needs: [smoke-static, smoke-live, browser-test]', to: 'needs: [smoke-static, smoke-live]' },
];
// State-file mutants: anchors in the committed state file.
const DOC_MUTANTS = [
  { id: 'F1', what: 'the stale gap row is back', anchor: '|-----|-----------|-----|\n', to: '|-----|-----------|-----|\n| F16–F20 behavioral tests not built | [LAYER3-EXT] | ~45 min |\n' },
  { id: 'F2', what: 'a hand-typed count on the Testing line', anchor: 'L3 browser', to: 'L3 browser (15)' },
  { id: 'F3', what: 'a field follows L3', anchor: '**L3:** ', to: '**L3:** 1 pass · **Extra:** 1 · ' },
  { id: 'F4', what: 'the L3 field is gone', anchor: ' · **L3:** ', to: ' · **L9:** ' },
];

// ── the committed files ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const wfText = readFileSync(path.join(ROOT, WF), 'utf8');
const stateText = readFileSync(path.join(ROOT, STATE), 'utf8');
const heredoc = wfText.match(/node << 'JSEOF'\n([\s\S]*?)\n\s*JSEOF/);
if (!heredoc) { console.log(`INVALID: the Surface step's script was not found in ${WF}`); process.exit(2); }
const committedStep = heredoc[1].split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');
if (!committedStep.includes(STEP_PATH)) { console.log(`INVALID: the step no longer reads ${STEP_PATH}`); process.exit(2); }

// ── two real Playwright runs (the same two the Surface-step harness uses) ────────────────────────────────────────────────────────────────
const work = mkdtempSync(path.join(tmpdir(), 'state-token-'));
function realRun(name, specSource) {
  const dir = path.join(work, name);
  mkdirSync(dir, { recursive: true });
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

// ── cases for the Surface step ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const find = (suite, title) => { for (const s of suite.specs ?? []) if (s.title === title) return s; for (const c of suite.suites ?? []) { const f = find(c, title); if (f) return f; } return null; };
const fromB = (edit) => { const r = structuredClone(runB.report); edit(r); return r; };
const caseC = { suites: [], stats: { expected: 0, unexpected: 0, skipped: 0, flaky: 0 } };
const caseE = fromB((r) => { r.suites[0].suites[0].specs = r.suites[0].suites[0].specs.filter((s) => s.title !== 'G pass'); });
const caseF = fromB((r) => { find(r.suites[0], 'G pass').tests[0].status = 'skipped'; });
const caseG = fromB((r) => { find(r.suites[0], 'G pass').tests[0].status = 'weird'; });
const caseH = fromB((r) => { delete r.stats; });
const TOKEN_A = 'l3=3 pass · 2 fail · 3 skip · 1 flaky (at 0123456)\n';
const TOKEN_B = 'l3=2 pass · 0 fail · 1 skip · 0 flaky (at 0123456)\n';
const CASES = [
  { id: 'A', report: runA.report, checks: [['T1', (o) => o.l3 === TOKEN_A]] },
  { id: 'B', report: runB.report, checks: [['T2', (o) => o.l3 === TOKEN_B && o.exit === 0]] },
  { id: 'C', report: caseC, checks: [['T3', (o) => o.exit === 1 && o.l3 === '']] },
  { id: 'E', report: caseE, checks: [['T4', (o) => o.exit === 1 && o.l3 === '']] },
  { id: 'F', report: caseF, checks: [['T5', (o) => o.exit === 1 && o.l3 === '']] },
  { id: 'G', report: caseG, checks: [['T6', (o) => o.exit === 1 && o.l3 === '']] },
  { id: 'H', report: caseH, checks: [['T7', (o) => o.exit === 1 && o.l3 === '']] },
  { id: 'B0', report: runB.report, noOutputVar: true, checks: [['T8', (o) => o.exit === 0 && o.out.includes('**2 pass · 0 fail · 1 skip**')]] },
];
const ASSERTIONS = CASES.flatMap((c) => c.checks.map((x) => x[0])).concat(['W1', 'W2', 'W4a', 'W4b', 'W4c', 'W5', 'D1', 'D2', 'D3']);

function runStep(stepJs, c) {
  const file = path.join(work, `case-${c.id}.json`);
  writeFileSync(file, JSON.stringify(c.report));
  const outFile = path.join(work, `github-output-${c.id}`);
  writeFileSync(outFile, '');
  const env = { ...process.env, GITHUB_SHA: FAKE_SHA };
  delete env.GITHUB_STEP_SUMMARY;
  if (c.noOutputVar) delete env.GITHUB_OUTPUT; else env.GITHUB_OUTPUT = outFile;
  const r = spawnSync(process.execPath, ['-e', stepJs.replaceAll(STEP_PATH, file)], { encoding: 'utf8', env });
  return { exit: r.status, out: r.stdout, err: r.stderr, l3: readFileSync(outFile, 'utf8') };
}

// ── the update job's shell function, executed against a copy of the real state file ─────────────────────────────────────────────────────────
function setL3(runText, token, stateSource, repeat) {
  const fn = runText.match(/set_l3\(\) \{[^\n]*\}/)?.[0];
  if (!fn) return { error: 'set_l3 is not defined in the step' };
  const dir = mkdtempSync(path.join(work, 'state-'));
  writeFileSync(path.join(dir, STATE), stateSource);
  let tokens = [token];
  if (repeat) tokens = repeat;
  for (const t of tokens) {
    const r = spawnSync('bash', ['-ec', `${fn}\nset_l3`], { cwd: dir, encoding: 'utf8', env: { ...process.env, L3_TOKEN: t } });
    if (r.status !== 0) return { error: `bash exited ${r.status}: ${r.stderr.slice(0, 160)}` };
  }
  return { text: readFileSync(path.join(dir, STATE), 'utf8') };
}
const headerOf = (text) => text.split('\n').find((l) => l.includes('**HEAD:**')) ?? '';
const TOK1 = '28 pass · 0 fail · 10 skip · 0 flaky (at abcdef0)';
const TOK2 = '5 pass · 1 fail · 2 skip · 1 flaky (at 1234567)';

function wiringChecks(wfSource, stateSource) {
  const failed = [];
  let doc;
  try { doc = yaml.load(wfSource); } catch { return ['W1', 'W2', 'W4a', 'W4b', 'W4c', 'W5']; }
  const bt = doc?.jobs?.['browser-test'];
  const up = doc?.jobs?.['update-current-state'];
  const surface = bt?.steps?.find((s) => s.name === SURFACE);
  const commit = up?.steps?.find((s) => s.name === COMMIT);
  // W1: the job output is `${{ steps.<id>.outputs.l3 }}` and <id> is the Surface step's id.
  const m = String(bt?.outputs?.l3 ?? '').match(/^\$\{\{ steps\.([A-Za-z0-9_-]+)\.outputs\.l3 \}\}$/);
  if (!(m && surface && surface.id === m[1])) failed.push('W1');
  // W2: the update step's env reads the job output, and the job needs browser-test.
  if (!(commit && commit.env?.L3_TOKEN === '${{ needs.browser-test.outputs.l3 }}' && Array.isArray(up.needs) && up.needs.includes('browser-test'))) failed.push('W2');
  const run = commit?.run ?? '';
  // W4: executed. The expected facts are structural, not a second copy of the sed.
  const before = stateSource;
  const marker = '**L3:** ';
  const at = before.indexOf(marker);
  if (at < 0) {
    // no field in the file: the sed has nothing to replace, so no token can ever appear (W4a, W4c); an empty token still changes nothing (W4b)
    failed.push('W4a', 'W4c');
  } else {
    // the field ends its line: the result must be the original up to the field, then the token, then the original from the end of that line
    const cut = at + marker.length;
    const rest = before.slice(before.indexOf('\n', cut));
    const a = setL3(run, TOK1, before);
    if (a.text !== before.slice(0, cut) + TOK1 + rest) failed.push('W4a');
    const c = setL3(run, TOK1, before, [TOK1, TOK2]);
    if (!(c.text && headerOf(c.text).endsWith(`${marker}${TOK2}`) && (c.text.match(/\*\*L3:\*\*/g) ?? []).length === 1 && !c.text.includes(TOK1))) failed.push('W4c');
  }
  const b = setL3(run, '', before);
  if (!(b.text !== undefined && b.text === before)) failed.push('W4b');
  // W5: after every line that regenerates the Smoke field there is a set_l3 call (the next non-blank line), and there are exactly as many calls as such lines.
  const lines = run.split('\n');
  const smokeAt = lines.map((l, i) => (l.includes('sed -i') && l.includes('Smoke:') ? i : -1)).filter((i) => i >= 0);
  const calls = lines.filter((l) => l.trim() === 'set_l3').length;
  const followed = smokeAt.every((i) => { const next = lines.slice(i + 1).find((l) => l.trim() !== ''); return next !== undefined && next.trim() === 'set_l3'; });
  if (!(smokeAt.length >= 2 && followed && calls === smokeAt.length)) failed.push('W5');
  return failed;
}
function docChecks(stateSource) {
  const failed = [];
  const lines = stateSource.split('\n');
  const header = lines.filter((l) => l.includes('**HEAD:**'));
  // D1: one header line, exactly one L3 field, nothing after it that starts another field (the sed replaces to the end of the line).
  if (!(header.length === 1 && (header[0].match(/\*\*L3:\*\*/g) ?? []).length === 1 && /\*\*L3:\*\* [^*\n]*$/.test(header[0]))) failed.push('D1');
  // D2: the file does not call F16 to F20 unbuilt.
  if (/F16[–-]F20[^\n]*not built/i.test(stateSource) || /\[LAYER3-EXT\]/.test(stateSource)) failed.push('D2');
  // D3: the Testing line carries no hand-typed count.
  const testing = lines.find((l) => l.startsWith('**Testing:**')) ?? '';
  if (!(testing !== '' && !/\(\d+\)/.test(testing))) failed.push('D3');
  return failed;
}

function evaluate({ step = committedStep, wf = wfText, doc = stateText }) {
  const failed = [];
  for (const c of CASES) {
    const o = runStep(step, c);
    for (const [id, test] of c.checks) { let ok = false; try { ok = test(o) === true; } catch { ok = false; } if (!ok) failed.push(id); }
  }
  failed.push(...wiringChecks(wf, doc), ...docChecks(doc));
  return failed;
}

// ── baseline, then mutants ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const baseline = evaluate({});
console.log(`baseline (the committed workflow and state file): ${ASSERTIONS.length - baseline.length} of ${ASSERTIONS.length} assertions hold${baseline.length ? `; FAILING: ${baseline.join(' ')}` : ''}`);
const rows = [];
let invalid = false;
function apply(source, m) {
  const hits = source.split(m.anchor).length - 1;
  if (hits !== 1) { console.log(`INVALID: ${m.id} anchor occurs ${hits} times, not once`); invalid = true; return null; }
  const out = source.replace(m.anchor, () => m.to);
  if (out === source) { console.log(`INVALID: ${m.id} mutation was not applied`); invalid = true; return null; }
  return out;
}
for (const m of STEP_MUTANTS) {
  const step = apply(committedStep, m);
  if (step === null) continue;
  const probeFile = path.join(work, `mutant-${m.id}.js`);
  writeFileSync(probeFile, step);
  const syntax = spawnSync(process.execPath, ['--check', probeFile], { encoding: 'utf8' });
  if (syntax.status !== 0) { console.log(`INVALID: ${m.id} produced a script that does not parse`); invalid = true; continue; }
  rows.push({ id: m.id, what: m.what, failed: evaluate({ step }) });
}
for (const m of WF_MUTANTS) {
  const wf = apply(wfText, m);
  if (wf === null) continue;
  try { yaml.load(wf); } catch (e) { console.log(`INVALID: ${m.id} produced a workflow that does not parse: ${String(e.message).split('\n')[0]}`); invalid = true; continue; }
  rows.push({ id: m.id, what: m.what, failed: evaluate({ wf }) });
}
for (const m of DOC_MUTANTS) {
  const doc = apply(stateText, m);
  if (doc === null) continue;
  rows.push({ id: m.id, what: m.what, failed: evaluate({ doc }) });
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
const neverKilled = ASSERTIONS.filter((id) => !rows.some((r) => r.failed.includes(id)));
console.log(`coverage: ${rows.length} mutants applied (each anchor unique, each result different from the source, each script parses with node --check, each workflow parses as YAML); ${ASSERTIONS.length - neverKilled.length} of ${ASSERTIONS.length} assertions are turned red by at least one mutant${neverKilled.length ? ` (never red: ${neverKilled.join(' ')})` : ''}; ${CASES.length} step cases from 2 real Playwright runs plus 4 edited copies and 1 empty report, the update step's shell function run in bash on a copy of the real state file; GitHub's own handling of $GITHUB_OUTPUT is not exercised here`);
console.log(`layer3-state-token-mutation: ${matched} of ${rows.length} mutants matched their declared failing set exactly`);
const jsonOut = process.argv.includes('--json-out') ? process.argv[process.argv.indexOf('--json-out') + 1] : null;
if (jsonOut) writeFileSync(path.resolve(ROOT, jsonOut), JSON.stringify({ playwright: runA.version, baselineFailing: baseline, assertions: ASSERTIONS, rows, matched, total: rows.length, neverRed: neverKilled }, null, 2) + '\n');
if (invalid) process.exit(2);
process.exit(baseline.length === 0 && matched === rows.length && neverKilled.length === 0 ? 0 : 1);
