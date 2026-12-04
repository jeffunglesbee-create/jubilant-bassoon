// Rule 90 for Layer 2's closing line and step summary (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 7 (c)).
//
// What is claimed. layer2_review.js no longer ends "Layer 2 complete: 0 pass, 0 fail" under a green check when no review ran (run 47204330599,
// 2026-12-03: four ERRORs). When every review is neither PASS nor FAIL the closing line says "Layer 2 did not run: N of N reviews errored" and the step
// summary carries a warning icon and the count of reviews that did not run; a mix says how many did not run; the per-result cause line stays; the exit stays 0.
//
// Method. The real layer2_review.js is copied into a temp directory beside four tiny PNGs and run as `node -r stub.cjs layer2_review.js` with the CI
// environment (GITHUB_ACTIONS, an OIDC request URL and token, GITHUB_STEP_SUMMARY). The stub answers the OIDC request and the Courier's /layer2 with the
// verdicts of the scenario and refuses any other URL, so nothing reaches the network. Scenarios S1..S6 carry named assertions; then 12 mutants of the copied
// script are applied, each anchor asserted unique and applied, and each mutant's failing assertions must equal the set DECLARED below.
//
// DECLARED BEFORE THE FIRST RUN (Rule 90), from the mechanism, not edited to match a result:
//   L1  the closing line goes back to the old template: no "did not run" anywhere, and "complete" is printed for all-ERROR, mixed and empty sets.
//   L2  `noVerdict === n` can never hold: all-ERROR and the ERROR+UNKNOWN set fall into the complete branch; the empty set is caught earlier by n === 0.
//   L3  the n === 0 branch is gone: the empty set reads "0 of 0 reviews errored" instead of "no reviews were returned" (still no "complete").
//   L4  the complete branch loses its ", N did not run": only the mixed set (3 PASS, 1 ERROR) shows it.
//   L5  the ", N gave no verdict" clause is gone: only the ERROR+UNKNOWN set shows it.
//   L6  the summary icon ignores reviews that did not run: all-ERROR, mixed and empty sets keep a green check.
//   L7  the summary counts line loses "· N did not run": all-ERROR and mixed sets.
//   L8  ERROR is counted as FAIL: all-ERROR reads "complete: 0 pass, 4 fail" under a red icon; the mixed set reads 1 fail; the ERROR+UNKNOWN set reads 2 fail, 2 did not run.
//   L9  the per-result cause line (7658cc2e) is not printed: only the all-ERROR scenario asserts it.
//   L10 the exit becomes 1 (hardening nobody decided): every scenario's exit assertion.
//   L11 and L12 were ADDED AFTER THE FIRST RUN, and their sets declared before the second: the first run matched 10 of 10 mutants but left S2.1, S2.2, S4.1, S4.2 and S4.3 red under no
//       mutant (outbox/layer2-closing-line-mutation-firstrun-2026-12-04.txt), which is an assertion that has only ever passed. A mutant for each unchanged path:
//   L11 FAIL is never counted (the verdict string no longer matches): S2 reads "complete: 2 pass, 0 fail, 2 did not run" under a warning icon (S2.1, S2.2).
//   L12 PASS is never counted: all-PASS reads "did not run: 0 of 4 reviews errored" under a warning icon (S4.1, S4.2, S4.3); S2 reads "2 fail, 2 did not run" (S2.1);
//       the mixed set reads "did not run: 1 of 4 reviews errored, 3 gave no verdict" and "**0 pass · 0 fail · 4 did not run**" (S3.1, S3.3; its icon is a warning either way).
//
// Exit status: 0 = every assertion holds on the committed script and every mutant matched its declared set; 1 = otherwise; 2 = the harness is invalid.
// Run:  node outbox/layer2-closing-line-mutation-2026-12-04.mjs [--json-out outbox/<file>.json]
import { mkdtempSync, writeFileSync, readFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCE = 'layer2_review.js';
const committed = readFileSync(path.join(ROOT, SOURCE), 'utf8');

const DECLARED = {
  L1: ['S1.1', 'S1.2', 'S3.1', 'S5.1', 'S6.1', 'S6.2'],
  L2: ['S1.1', 'S1.2', 'S5.1'],
  L3: ['S6.1'],
  L4: ['S3.1'],
  L5: ['S5.1'],
  L6: ['S1.3', 'S3.2', 'S6.3'],
  L7: ['S1.4', 'S3.3'],
  L8: ['S1.1', 'S1.2', 'S1.3', 'S1.4', 'S3.1', 'S3.2', 'S3.3', 'S5.1'],
  L9: ['S1.5'],
  L10: ['S1.0', 'S2.0', 'S3.0', 'S4.0', 'S5.0', 'S6.0'],
  L11: ['S2.1', 'S2.2'],
  L12: ['S2.1', 'S3.1', 'S3.3', 'S4.1', 'S4.2', 'S4.3'],
};
const MUTANTS = [
  { id: 'L1', what: 'closing line back to the old template', anchor: 'console.log(`\\n${closingLine(results, via)}\\n`);', to: 'console.log(`\\n── Layer 2 complete: ${tally(results).pass} pass, ${tally(results).fail} fail (${via}) ──\\n`);' },
  { id: 'L2', what: 'all-no-verdict branch can never hold', anchor: 'if (noVerdict === n) {', to: 'if (noVerdict === n + 1) {' },
  { id: 'L3', what: 'empty set branch removed', anchor: 'if (n === 0) return `── Layer 2 did not run: no reviews were returned (${via}) ──`;', to: '' },
  { id: 'L4', what: 'complete branch drops the did-not-run count', anchor: 'fail${noVerdict ? `, ${noVerdict} did not run` : \'\'} (${via}) ──`;', to: 'fail (${via}) ──`;' },
  { id: 'L5', what: 'no-verdict clause dropped', anchor: "${other ? `, ${other} gave no verdict` : ''}", to: '' },
  { id: 'L6', what: 'summary icon ignores reviews that did not run', anchor: "const icon = fail > 0 ? '❌' : (n === 0 || noVerdict > 0) ? '⚠️' : '✅';", to: "const icon = fail > 0 ? '❌' : '✅';" },
  { id: 'L7', what: 'summary counts line drops did-not-run', anchor: "${noVerdict ? ` · ${noVerdict} did not run` : ''}", to: '' },
  { id: 'L8', what: 'ERROR counted as FAIL', anchor: "const fail = results.filter(r => r.verdict === 'FAIL').length;", to: "const fail = results.filter(r => r.verdict === 'FAIL' || r.verdict === 'ERROR').length;" },
  { id: 'L9', what: 'per-result cause line not printed', anchor: "if (r.verdict !== 'PASS' && r.verdict !== 'FAIL') console.log(", to: 'if (false) console.log(' },
  { id: 'L11', what: 'FAIL is never counted', anchor: "const fail = results.filter(r => r.verdict === 'FAIL').length;", to: "const fail = results.filter(r => r.verdict === 'FAILED').length;" },
  { id: 'L12', what: 'PASS is never counted', anchor: "const pass = results.filter(r => r.verdict === 'PASS').length;", to: "const pass = results.filter(r => r.verdict === 'PASSED').length;" },
  { id: 'L10', what: 'exit becomes 1', anchor: 'process.exit(0); // non-blocking — remove to harden once baseline confirmed', to: 'process.exit(1); // non-blocking — remove to harden once baseline confirmed' },
];

const WIDTHS = [360, 393, 820, 1200];
const mk = (verdicts, review) => verdicts.map((verdict, i) => ({ width: WIDTHS[i], verdict, review: review ?? (verdict === 'PASS' ? 'VERDICT: PASS\nISSUES: None\nNOTES: None' : verdict === 'FAIL' ? 'VERDICT: FAIL\nISSUES: overlap at 360\nNOTES: None' : 'Request failed: boom') }));
const CAUSE = 'Proxy 404: error code: 1042';
const SCENARIOS = [
  { id: 'S1', results: mk(['ERROR', 'ERROR', 'ERROR', 'ERROR'], CAUSE), checks: [
    ['S1.0', (o) => o.exit === 0],
    ['S1.1', (o) => o.out.includes('Layer 2 did not run: 4 of 4 reviews errored (Courier OIDC)')],
    ['S1.2', (o) => !o.out.includes('Layer 2 complete')],
    ['S1.3', (o) => o.summary.startsWith('## ⚠️ FIELD Viewport AI Review (Layer 2)')],
    ['S1.4', (o) => o.summary.includes('**0 pass · 0 fail · 4 did not run**')],
    ['S1.5', (o) => o.out.split(CAUSE).length - 1 === 4]] },
  { id: 'S2', results: mk(['PASS', 'PASS', 'FAIL', 'FAIL']), checks: [
    ['S2.0', (o) => o.exit === 0],
    ['S2.1', (o) => o.out.includes('Layer 2 complete: 2 pass, 2 fail (Courier OIDC)')],
    ['S2.2', (o) => o.summary.startsWith('## ❌ FIELD Viewport AI Review (Layer 2)')]] },
  { id: 'S3', results: mk(['PASS', 'PASS', 'PASS', 'ERROR']), checks: [
    ['S3.0', (o) => o.exit === 0],
    ['S3.1', (o) => o.out.includes('Layer 2 complete: 3 pass, 0 fail, 1 did not run (Courier OIDC)')],
    ['S3.2', (o) => o.summary.startsWith('## ⚠️ FIELD Viewport AI Review (Layer 2)')],
    ['S3.3', (o) => o.summary.includes('**3 pass · 0 fail · 1 did not run**')]] },
  { id: 'S4', results: mk(['PASS', 'PASS', 'PASS', 'PASS']), checks: [
    ['S4.0', (o) => o.exit === 0],
    ['S4.1', (o) => o.out.includes('Layer 2 complete: 4 pass, 0 fail (Courier OIDC)')],
    ['S4.2', (o) => !o.out.includes('did not run') && !o.summary.includes('did not run')],
    ['S4.3', (o) => o.summary.startsWith('## ✅ FIELD Viewport AI Review (Layer 2)')]] },
  { id: 'S5', results: [...mk(['ERROR', 'ERROR', 'UNKNOWN', 'UNKNOWN'])], checks: [
    ['S5.0', (o) => o.exit === 0],
    ['S5.1', (o) => o.out.includes('Layer 2 did not run: 2 of 4 reviews errored, 2 gave no verdict (Courier OIDC)')]] },
  { id: 'S6', results: [], checks: [
    ['S6.0', (o) => o.exit === 0],
    ['S6.1', (o) => o.out.includes('Layer 2 did not run: no reviews were returned (Courier OIDC)')],
    ['S6.2', (o) => !o.out.includes('Layer 2 complete')],
    ['S6.3', (o) => o.summary.startsWith('## ⚠️ FIELD Viewport AI Review (Layer 2)')]] },
];
const CHECK_IDS = SCENARIOS.flatMap((s) => s.checks.map((c) => c[0]));

const work = mkdtempSync(path.join(tmpdir(), 'layer2-closing-'));
const STUB = [
  "const results = JSON.parse(process.env.L2_RESULTS);",
  "global.fetch = async (url) => {",
  "  const u = String(url);",
  "  if (u.startsWith('http://oidc.invalid/')) return { ok: true, status: 200, json: async () => ({ value: 'stub-token' }), text: async () => '' };",
  "  if (u.startsWith('https://field-deploy.jeffunglesbee.workers.dev/layer2')) return { ok: true, status: 200, json: async () => ({ ok: true, results }), text: async () => '' };",
  "  throw new Error('unexpected fetch ' + u);",
  '};', ''].join('\n');
writeFileSync(path.join(work, 'stub.cjs'), STUB);

function run(scriptSource, scenario, label) {
  const dir = mkdtempSync(path.join(work, `${label}-`));
  mkdirSync(path.join(dir, 'viewport-screenshots'));
  for (const w of WIDTHS) writeFileSync(path.join(dir, 'viewport-screenshots', `vp-${w}.png`), Buffer.from('89504e470d0a1a0a', 'hex'));
  writeFileSync(path.join(dir, SOURCE), scriptSource);
  const summaryFile = path.join(dir, 'summary.md');
  const env = { ...process.env, GITHUB_ACTIONS: 'true', ACTIONS_ID_TOKEN_REQUEST_URL: 'http://oidc.invalid/token?x=1', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 't', GITHUB_STEP_SUMMARY: summaryFile, L2_RESULTS: JSON.stringify(scenario.results), COMMIT_MESSAGE: 'harness' };
  const r = spawnSync(process.execPath, ['-r', path.join(work, 'stub.cjs'), SOURCE], { cwd: dir, encoding: 'utf8', env });
  let summary = '';
  try { summary = readFileSync(summaryFile, 'utf8'); } catch { /* absent: the script did not write one */ }
  return { exit: r.status, out: r.stdout + r.stderr, summary };
}
function evaluate(scriptSource, label) {
  const failed = [];
  for (const s of SCENARIOS) {
    const o = run(scriptSource, s, `${label}-${s.id}`);
    for (const [id, test] of s.checks) { let ok = false; try { ok = test(o) === true; } catch { ok = false; } if (!ok) failed.push(id); }
  }
  return failed;
}

const baseline = evaluate(committed, 'base');
console.log(`baseline (the committed ${SOURCE}): ${CHECK_IDS.length - baseline.length} of ${CHECK_IDS.length} assertions hold${baseline.length ? `; FAILING: ${baseline.join(' ')}` : ''}`);
let invalid = false;
const rows = [];
for (const m of MUTANTS) {
  const hits = committed.split(m.anchor).length - 1;
  if (hits !== 1) { console.log(`INVALID: ${m.id} anchor occurs ${hits} times, not once`); invalid = true; continue; }
  const mutated = committed.replace(m.anchor, () => m.to);
  if (mutated === committed) { console.log(`INVALID: ${m.id} mutation was not applied`); invalid = true; continue; }
  const probeFile = path.join(work, `mutant-${m.id}.js`);
  writeFileSync(probeFile, mutated);
  const syntax = spawnSync(process.execPath, ['--check', probeFile], { encoding: 'utf8' });
  if (syntax.status !== 0) { console.log(`INVALID: ${m.id} produced a script that does not parse`); invalid = true; continue; }
  rows.push({ id: m.id, what: m.what, failed: evaluate(mutated, m.id) });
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
const neverRed = CHECK_IDS.filter((id) => !rows.some((r) => r.failed.includes(id)));
console.log(`coverage: ${rows.length} mutants applied (each anchor unique, each result different from the source, each script parses); ${CHECK_IDS.length - neverRed.length} of ${CHECK_IDS.length} assertions are turned red by at least one mutant${neverRed.length ? ` (never red: ${neverRed.join(' ')})` : ''}; ${SCENARIOS.length} scenarios, each the real ${SOURCE} run in CI mode against a stubbed Courier (no network)`);
console.log(`layer2-closing-line-mutation: ${matched} of ${rows.length} mutants matched their declared failing set exactly`);
const jsonOut = process.argv.includes('--json-out') ? process.argv[process.argv.indexOf('--json-out') + 1] : null;
if (jsonOut) writeFileSync(path.resolve(ROOT, jsonOut), JSON.stringify({ baselineFailing: baseline, assertions: CHECK_IDS, rows, matched, total: rows.length, neverRed }, null, 2) + '\n');
if (invalid) process.exit(2);
process.exit(baseline.length === 0 && matched === rows.length && neverRed.length === 0 ? 0 : 1);
