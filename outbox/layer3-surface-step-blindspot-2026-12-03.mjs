// Measures one claim, and can fail on it:
//   the "Surface test failures to Step Summary" step in .github/workflows/smoke-and-verify.yml cannot see a test that sits
//   inside test.describe(), and every test in field_browser.test.js sits inside one. So the step that is meant to fail
//   the Layer 3 job when a test fails ("fail, not silent pass") cannot fail on a test.
//
// Method. The step's own script is read out of the workflow (not retyped) and run, unchanged but for the path it reads,
// on two Playwright JSON reports made by one real `npx playwright test` run of a three-test spec:
//   SUBJECT  the report with the top-level test removed: one failing and one passing test, both inside a describe.
//   CONTROL  the same two tests with the describe flattened away: the step must see them, or the harness proves nothing.
// Verdict BLIND SPOT PRESENT needs both: the subject reads 0 of 2 and exits 0, the control reads 2 of 2 and exits 1.
//
// Exit status: 0 = blind spot present, 1 = absent (the step sees a describe-nested failure), 2 = the control failed (invalid).
//
// Run:  node outbox/layer3-surface-step-blindspot-2026-12-03.mjs
//       node outbox/layer3-surface-step-blindspot-2026-12-03.mjs --self-test
// --self-test also applies the fix (walk the suites recursively) to a copy of the step, asserting the anchor is unique and
// applied, and requires the verdict to flip to ABSENT: a measurement that cannot change its answer measures nothing.
import { mkdtempSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const WF = '.github/workflows/smoke-and-verify.yml';
const STEP_PATH = '/tmp/field_browser_results.json';
const ANCHOR = "(r.suites||[]).forEach(s => (s.specs||[]).forEach(spec => {";
const FIXED = "const walk = (s, f) => { (s.specs||[]).forEach(f); (s.suites||[]).forEach(x => walk(x, f)); };\n(r.suites||[]).forEach(s => walk(s, spec => {";

const heredoc = readFileSync(path.join(ROOT, WF), 'utf8').match(/node << 'JSEOF'\n([\s\S]*?)\n\s*JSEOF/);
if (!heredoc) throw new Error(`the Surface step's script was not found in ${WF}`);
const committedStep = heredoc[1].split('\n').map((l) => l.replace(/^ {10}/, '')).join('\n');
if (!committedStep.includes(STEP_PATH)) throw new Error(`the step no longer reads ${STEP_PATH}; this harness would test a different step`);

const work = mkdtempSync(path.join(tmpdir(), 'surface-blind-'));
symlinkSync(path.join(ROOT, 'node_modules'), path.join(work, 'node_modules'));
writeFileSync(path.join(work, 'shape.spec.js'), [
  "const { test, expect } = require('@playwright/test');",
  "test('top-level failing test', async () => { expect(1).toBe(2); });",
  "test.describe('Group - always blocking', () => {",
  "  test('nested failing test', async () => { expect(1).toBe(2); });",
  "  test('nested passing test', async () => { expect(1).toBe(1); });",
  '});', '',
].join('\n'));
const reportPath = path.join(work, 'report.json');
writeFileSync(path.join(work, 'playwright.config.js'),
  `module.exports = { testDir: '.', testMatch: ['shape.spec.js'], retries: 0, reporter: [['json', { outputFile: ${JSON.stringify(reportPath)} }]] };\n`);
const pw = spawnSync('npx', ['playwright', 'test'], { cwd: work, encoding: 'utf8' });
if (pw.status !== 1) throw new Error(`the spec was meant to fail (exit 1), got ${pw.status}: ${pw.stderr.slice(0, 300)}`);

const specsOf = (suite) => [...(suite.specs ?? []), ...(suite.suites ?? []).flatMap(specsOf)];
const raw = JSON.parse(readFileSync(reportPath, 'utf8'));
const allSpecs = raw.suites.flatMap(specsOf);
console.log(`real report: ${allSpecs.length} tests (${allSpecs.filter((s) => s.ok).length} ok); file suite holds ${raw.suites[0].specs.length} top-level spec and ${raw.suites[0].suites.length} describe`);

const nested = structuredClone(raw);
nested.suites[0].specs = [];
const flat = structuredClone(nested);
flat.suites[0].specs = flat.suites[0].suites[0].specs;
flat.suites[0].suites = [];

function runStep(stepJs, label, report) {
  const file = path.join(work, `${label.replace(/\W+/g, '-')}.json`);
  writeFileSync(file, JSON.stringify(report));
  const env = { ...process.env };
  delete env.GITHUB_STEP_SUMMARY;
  const r = spawnSync(process.execPath, ['-e', stepJs.replaceAll(STEP_PATH, file)], { encoding: 'utf8', env });
  const counts = r.stdout.match(/\*\*(\d+) pass · (\d+) fail · (\d+) skip\*\*/);
  if (!counts) throw new Error(`${label}: the step printed no counts line: ${r.stdout.slice(0, 200)}`);
  const [pass, fail, skip] = [Number(counts[1]), Number(counts[2]), Number(counts[3])];
  return { label, exit: r.status, pass, fail, skip, seen: pass + fail + skip };
}

function measure(stepJs, name) {
  const subject = runStep(stepJs, `${name} SUBJECT (inside a describe)`, nested);
  const control = runStep(stepJs, `${name} CONTROL (flattened)`, flat);
  for (const r of [subject, control]) console.log(`${r.label}: step reports ${r.pass} pass, ${r.fail} fail, ${r.skip} skip (sees ${r.seen} of 2), exit ${r.exit}`);
  const controlSees = control.seen === 2 && control.fail === 1 && control.exit === 1;
  if (!controlSees) return 'INVALID';
  return subject.seen === 0 && subject.exit === 0 ? 'PRESENT' : 'ABSENT';
}

const suiteSrc = readFileSync(path.join(ROOT, 'field_browser.test.js'), 'utf8').split('\n');
let open = 0, top = 0, inside = 0;
for (const line of suiteSrc) {
  if (/^\s*test\.describe\(/.test(line)) open += 1;
  if (/^\s*test\(/.test(line)) { if (open > 0) inside += 1; else top += 1; }
  if (/^\}\);?\s*$/.test(line) && open > 0) open -= 1;
}
console.log(`field_browser.test.js: ${inside} of ${inside + top} test() calls are inside a describe, ${top} are top-level`);

const verdict = measure(committedStep, 'committed step');
let selfTest = 'not run';
if (process.argv.includes('--self-test')) {
  const hits = committedStep.split(ANCHOR).length - 1;
  if (hits !== 1) throw new Error(`self-test anchor must occur exactly once in the step, found ${hits}`);
  const fixedStep = committedStep.replace(ANCHOR, FIXED);
  if (fixedStep === committedStep || !fixedStep.includes('const walk')) throw new Error('self-test mutation was not applied');
  console.log('self-test: anchor unique (1 of 1), recursive walk applied');
  const fixedVerdict = measure(fixedStep, 'fixed step');
  selfTest = fixedVerdict === 'ABSENT' ? 'passed (the fixed step reads both tests; the verdict flips to ABSENT)' : `FAILED (the fixed step gave ${fixedVerdict})`;
  if (fixedVerdict !== 'ABSENT') process.exitCode = 2;
}
console.log(`coverage: 2 reports (describe-nested, flattened) of one real Playwright run; 1 step script read from ${WF}; ${inside + top} test() calls counted in field_browser.test.js; self-test ${selfTest}`);
if (verdict === 'INVALID') { console.log('verdict: INVALID - the control did not see its own failing test, so the subject proves nothing'); process.exitCode = 2; }
else if (verdict === 'ABSENT') { console.log('verdict: ABSENT - the committed step sees a describe-nested failure'); process.exitCode = process.exitCode ? process.exitCode : 1; }
else console.log(`verdict: BLIND SPOT PRESENT - the committed step reads 0 of 2 describe-nested tests and exits 0 while one fails; it can see ${top} of the ${inside + top} tests in field_browser.test.js`);
