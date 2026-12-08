#!/usr/bin/env node
// Rule 90 proof for the Desktop Safari audit's `summary` step (2026-12-08).
//
// WHAT IS UNDER TEST. The text of the step "Summarize results" in
// .github/workflows/desktop-safari-audit.yml, EXTRACTED FROM THAT FILE and run as the runner would run it
// (`bash -e`, the YAML block scalar dedented), with `curl` and `sleep` replaced by stubs on PATH. The harness
// does not hold a copy of the step: a copy is almost always locally true (field-laboratory CLAUDE.md,
// "Is this the source, or a copy of the source?").
//
// WHY IT EXISTS. Before this change the step looped over the results files that exist, so a leg that wrote none
// was not mentioned (run 47175020553: header only; run 47889076377: D1's line, nothing on D3; both summary jobs
// concluded success), and a leg whose assertion script crashed printed "D1 — ?: 0/0 passed" (measured 2026-12-08
// by running the pre-change step on the FATAL shape of tests/desktop-safari-viewport.js:327). See
// docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md.
//
// FIXTURES. The jobs lists are REAL CAPTURES of `GET /actions/runs/{id}/jobs` (outbox/safari-summary-fixtures-2026-12-08/):
//   47969794793  both legs ran (success)            47889076377  D3 never got a runner, D1 ran
//   47175020553  neither leg got a runner
// Scenarios S4b, S5a-d and S7-S9 are DERIVED from those by editing a field, and say so. The results files are built
// from the output object at tests/desktop-safari-viewport.js:309-322 (and the FATAL object at :327); they are
// synthetic in their numbers, real in their keys.
//
// DECLARED BEFORE THE FIRST RUN (the table at MUTANTS below is the declaration): 28 mutants of the step text or of
// the job header, each with the scenario(s) that must go red; a 29th (M29, the unfinished-leg guard) and scenario S10
// were added the same day, after the census showed a queued leg is indistinguishable from a starved one without it
// (outbox/safari-audit-runner-census-2026-12-08.mjs). Two are declared EQUIVALENT, with the reason:
//   M02 runner-only predicate   - differs from the shipped one only for a leg with no runner AND steps; steps run on a
//                                 runner, and none of 154 legs read on 2026-12-08 is such a leg.
//   M16 `sleep 5` -> `sleep 6`  - the stub `sleep` records that it was called, not for how long; the length of the
//                                 pause between two API attempts is not a behaviour this harness claims to prove.
// A mutant is CAUGHT only if it is red in a scenario it was DECLARED to be red in. Red somewhere else (a syntax
// error, say) is "wrong reason" and fails the run: a mutant that dies of its own typo proves nothing.
// An anchor that is not found exactly once, or a mutation that changes nothing, is an error, not a NOT CAUGHT:
// printing NOT CAUGHT with nothing mutated is worse than no test (CLAUDE.md, Rule 90 corollary).
//
//   node outbox/safari-summary-mutation-2026-12-08.mjs
//
// Needs bash and python3 on PATH. Exit 0 only if the shipped step passes every assertion and every mutant is as declared.

import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const WORKFLOW = join(HERE, '..', '.github', 'workflows', 'desktop-safari-audit.yml');
const FIXTURES = join(HERE, 'safari-summary-fixtures-2026-12-08');

// ── extracting the step exactly as GitHub would hand it to bash ─────────────────────────────────────────────────
const STEP_ANCHOR = '      - name: Summarize results';
const RUN_KEY = '        run: |';

function extractRun(yaml) {
  const lines = yaml.split('\n');
  const anchors = lines.map((l, i) => (l === STEP_ANCHOR ? i : -1)).filter((i) => i >= 0);
  if (anchors.length !== 1) throw new Error(`step anchor found ${anchors.length} times`);
  const runAt = lines.findIndex((l, i) => i > anchors[0] && l === RUN_KEY);
  if (runAt < 0) throw new Error('no `run: |` line after the step anchor');
  const body = [];
  let indent = null;
  for (let i = runAt + 1; i < lines.length; i++) {
    const l = lines[i];
    if (l.trim() === '') { body.push(''); continue; }
    const lead = l.length - l.trimStart().length;
    if (indent === null) indent = lead;
    if (lead < indent) break;
    body.push(l.slice(indent));
  }
  while (body.length > 0 && body[body.length - 1] === '') body.pop();
  return body.join('\n') + '\n';
}

function summaryHeader(yaml) {
  const first = yaml.indexOf('\n  summary:\n');
  if (first < 0 || yaml.indexOf('\n  summary:\n', first + 1) >= 0) throw new Error('summary job anchor not unique');
  const end = yaml.indexOf('\n    steps:\n', first);
  if (end < 0) throw new Error('summary job has no steps: key');
  return yaml.slice(first, end);
}

// ── stubs ───────────────────────────────────────────────────────────────────────────────────────────────────────
const CURL_STUB = `#!/bin/bash
echo "curl $*" >> "$STUB_LOG"
out=""
prev=""
for a in "$@"; do
  if [ "$prev" = "-o" ]; then out="$a"; fi
  prev="$a"
done
if [ "$STUB_MODE" = "fail" ]; then
  echo "curl: (22) The requested URL returned error: 500" >&2
  exit 22
fi
cp "$STUB_FIXTURE" "$out"
`;
const SLEEP_STUB = `#!/bin/bash
echo "sleep $*" >> "$STUB_LOG"
`;

function runScenario(stepText, sc) {
  const dir = mkdtempSync(join(tmpdir(), 'safari-summary-'));
  try {
    const bin = join(dir, 'bin');
    const runnerTemp = join(dir, 'runner_temp');
    mkdirSync(bin);
    mkdirSync(runnerTemp);
    const stubLog = join(dir, 'stub.log');
    const stepSummary = join(dir, 'step-summary.md');
    const fixture = join(dir, 'fixture-jobs.json');
    writeFileSync(stubLog, '');
    writeFileSync(stepSummary, '');
    writeFileSync(fixture, JSON.stringify(sc.jobs));
    writeFileSync(join(bin, 'curl'), CURL_STUB);
    writeFileSync(join(bin, 'sleep'), SLEEP_STUB);
    chmodSync(join(bin, 'curl'), 0o755);
    chmodSync(join(bin, 'sleep'), 0o755);
    for (const [dev, content] of Object.entries(sc.results)) {
      if (content === null) continue;
      const d = join(dir, 'results', `desktop-safari-${dev}`);
      mkdirSync(d, { recursive: true });
      writeFileSync(join(d, `desktop-safari-${dev}-results.json`), typeof content === 'string' ? content : JSON.stringify(content));
    }
    const script = join(dir, 'step.sh');
    writeFileSync(script, stepText);
    const r = spawnSync('bash', ['-e', script], {
      cwd: dir,
      encoding: 'utf8',
      env: {
        PATH: `${bin}:${process.env.PATH}`,
        HOME: dir,
        LANG: 'C.UTF-8',
        LC_ALL: 'C.UTF-8',
        RUNNER_TEMP: runnerTemp,
        GITHUB_API_URL: 'https://api.github.test',
        GITHUB_REPOSITORY: 'owner/repo',
        GITHUB_RUN_ID: '4242',
        GH_TOKEN: 'tok_test',
        GITHUB_STEP_SUMMARY: stepSummary,
        STUB_LOG: stubLog,
        STUB_FIXTURE: fixture,
        STUB_MODE: sc.curl,
      },
    });
    return {
      code: r.status,
      stdout: r.stdout,
      stderr: r.stderr,
      log: readFileSync(stubLog, 'utf8'),
      stepSummary: readFileSync(stepSummary, 'utf8'),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ── fixtures ────────────────────────────────────────────────────────────────────────────────────────────────────
const real = (runId) => JSON.parse(readFileSync(join(FIXTURES, `jobs-${runId}.json`), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));
const LABEL = { D1: 'Laptop ESSENTIALS', D3: 'Desktop ESSENTIALS' };
const VIEWPORT = { D1: { width: 1366, height: 768 }, D3: { width: 1920, height: 1080 } };
// The output object of tests/desktop-safari-viewport.js:309-322, with this scenario's numbers.
const resultsFile = (dev, total, passed) => ({
  engine: 'webkit', deviceId: dev, label: LABEL[dev], viewport: VIEWPORT[dev], timestamp: '2026-12-08T00:00:00.000Z',
  dataReady: true, cardsAtStart: 30, cardWaitMs: 0, total, passed, failed: total - passed, results: [],
});
// The FATAL object at tests/desktop-safari-viewport.js:327.
const fatalFile = (dev, error) => ({ engine: 'webkit', deviceId: dev, error, results: [] });

const BOTH_RAN = real(47969794793);
const HALF_STARVED = real(47889076377);
const ALL_STARVED = real(47175020553);

function derive(jobs, edit) {
  const j = clone(jobs);
  edit(j);
  return j;
}
const leg = (jobs, dev) => jobs.jobs.find((q) => q.name.startsWith(`desktop-safari (${dev},`));

const SUMMARY_ONLY = derive(BOTH_RAN, (j) => { j.jobs = j.jobs.filter((q) => q.name === 'summary'); j.total_count = j.jobs.length; });
const RENAMED_LEG = derive(BOTH_RAN, (j) => { leg(j, 'D1').name = 'desktop-safari (D1)'; });
const TRUNCATED = derive(BOTH_RAN, (j) => { j.total_count = j.jobs.length + 4; });
const UNFINISHED_LEG = derive(BOTH_RAN, (j) => { const d3 = leg(j, 'D3'); d3.status = 'in_progress'; d3.conclusion = null; d3.runner_name = null; d3.steps = []; });
const RUNNER_NO_STEPS = derive(BOTH_RAN, (j) => { leg(j, 'D1').steps = []; });

const JOBS_URL = 'https://api.github.test/repos/owner/repo/actions/runs/4242/jobs?per_page=100';
const cov = (n, asserted, notRun, noResults, nothing, unreadable) =>
  `legs listed by the jobs API: ${n}; asserted: ${asserted}; not run: ${notRun}; ran without results: ${noResults}; asserted nothing: ${nothing}; results unreadable: ${unreadable}`;
const outLines = (r) => r.stdout.split('\n');
const hasLine = (r, text) => outLines(r).includes(text);
const hasPrefix = (r, prefix) => outLines(r).some((l) => l.startsWith(prefix));
const countPrefix = (r, prefix) => outLines(r).filter((l) => l.startsWith(prefix)).length;
const warn = (dev) => `::warning title=Safari audit leg ${dev} has no result::`;
const calls = (r, word) => r.log.split('\n').filter((l) => l.startsWith(`${word} `));

const SCENARIOS = [
  {
    id: 'S1', note: 'real capture 47969794793: both legs ran; D3 has 3 failing assertions (still an asserted leg)',
    jobs: BOTH_RAN, curl: 'ok',
    results: { D1: resultsFile('D1', 13, 13), D3: resultsFile('D3', 21, 18) },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['header line 1', outLines(r)[0] === '# Desktop Safari Viewport Audit Results'],
      ['header line 2 is a UTC timestamp', /^Timestamp: \d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(outLines(r)[1])],
      ['D1 asserted line, in the pre-change format', hasLine(r, 'D1 — Laptop ESSENTIALS: 13/13 passed')],
      ['D3 asserted line shows passed/total, not total/passed', hasLine(r, 'D3 — Desktop ESSENTIALS: 18/21 passed')],
      ['D1 is printed before D3 although the API lists D3 first', r.stdout.indexOf('D1 — Laptop') >= 0 && r.stdout.indexOf('D1 — Laptop') < r.stdout.indexOf('D3 — Desktop')],
      ['coverage line: 2 listed, 2 asserted', hasLine(r, cov(2, 2, 0, 0, 0, 0))],
      ['no warning annotation', !r.stdout.includes('::warning')],
      ['no NOT RUN', !r.stdout.includes('NOT RUN')],
      ['the step summary carries the D1 line and the coverage line', r.stepSummary.includes('- D1 — Laptop ESSENTIALS: 13/13 passed') && r.stepSummary.includes(cov(2, 2, 0, 0, 0, 0))],
      ['one curl call', calls(r, 'curl').length === 1],
      ['the call is to the run\'s jobs URL', calls(r, 'curl')[0].includes(` ${JOBS_URL}`)],
      ['the call fails on HTTP errors (-f)', calls(r, 'curl')[0].includes(' -f ')],
      ['the call carries the token', calls(r, 'curl')[0].includes('Authorization: Bearer tok_test')],
      ['no sleep when the first read succeeds', calls(r, 'sleep').length === 0],
    ],
  },
  {
    id: 'S2', note: 'real capture 47889076377: D3 never got a runner (the push 55d8c0e0a red), D1 ran',
    jobs: HALF_STARVED, curl: 'ok',
    results: { D1: resultsFile('D1', 13, 13), D3: null },
    expect: (r) => [
      ['exit code 0 (the summary reports, it does not change the run)', r.code === 0],
      ['D1 asserted line', hasLine(r, 'D1 — Laptop ESSENTIALS: 13/13 passed')],
      ['D3 is named NOT RUN with the job conclusion and the reason', hasLine(r, 'D3 — Desktop ESSENTIALS: NOT RUN — the job was cancelled with no runner and 0 steps, so no assertion was made at this viewport')],
      ['one warning annotation, for D3', countPrefix(r, '::warning') === 1 && hasPrefix(r, warn('D3'))],
      ['coverage line: 2 listed, 1 asserted, 1 not run', hasLine(r, cov(2, 1, 1, 0, 0, 0))],
      ['the step summary names D3 NOT RUN', r.stepSummary.includes('- D3 — Desktop ESSENTIALS: NOT RUN')],
    ],
  },
  {
    id: 'S3', note: 'real capture 47175020553: neither leg got a runner, and there is no results directory at all',
    jobs: ALL_STARVED, curl: 'ok',
    results: { D1: null, D3: null },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['D1 NOT RUN', hasPrefix(r, 'D1 — Laptop ESSENTIALS: NOT RUN — the job was cancelled')],
      ['D3 NOT RUN', hasPrefix(r, 'D3 — Desktop ESSENTIALS: NOT RUN — the job was cancelled')],
      ['two warning annotations', countPrefix(r, '::warning') === 2],
      ['coverage line: 2 listed, 0 asserted, 2 not run', hasLine(r, cov(2, 0, 2, 0, 0, 0))],
      ['no passed/total line is printed', !/\d+\/\d+ passed/.test(r.stdout)],
    ],
  },
  {
    id: 'S4', note: 'real capture 47969794793 with D1\'s results file removed: the leg ran and wrote nothing',
    jobs: BOTH_RAN, curl: 'ok',
    results: { D1: null, D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['D1 is named RAN, NO RESULTS FILE with the job conclusion and the missing path', hasLine(r, 'D1 — Laptop ESSENTIALS: RAN, NO RESULTS FILE — the job concluded success and results/desktop-safari-D1/desktop-safari-D1-results.json does not exist')],
      ['D1 is not called NOT RUN (it had a runner and 15 steps)', !r.stdout.includes('D1 — Laptop ESSENTIALS: NOT RUN')],
      ['one warning annotation, for D1', countPrefix(r, '::warning') === 1 && hasPrefix(r, warn('D1'))],
      ['coverage line: 1 asserted, 1 ran without results', hasLine(r, cov(2, 1, 0, 1, 0, 0))],
    ],
  },
  {
    id: 'S4b', note: 'DERIVED from 47969794793: D1 has a runner and 0 steps (a state none of the 154 legs read is in)',
    jobs: RUNNER_NO_STEPS, curl: 'ok',
    results: { D1: null, D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['a leg with a runner is RAN, NO RESULTS FILE, not NOT RUN', hasPrefix(r, 'D1 — Laptop ESSENTIALS: RAN, NO RESULTS FILE') && !r.stdout.includes('D1 — Laptop ESSENTIALS: NOT RUN')],
      ['coverage line: 0 not run, 1 ran without results', hasLine(r, cov(2, 1, 0, 1, 0, 0))],
    ],
  },
  {
    id: 'S5a', note: 'the FATAL shape (tests/desktop-safari-viewport.js:327): the assertion script crashed',
    jobs: BOTH_RAN, curl: 'ok',
    results: { D1: fatalFile('D1', "Cannot read properties of undefined (reading 'bind')"), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['D1 is named ASSERTED NOTHING with the script\'s own error', hasLine(r, "D1 — Laptop ESSENTIALS: ASSERTED NOTHING — the assertion script reported a fatal error: Cannot read properties of undefined (reading 'bind')")],
      ['"0/0 passed" is not printed', !r.stdout.includes('0/0 passed')],
      ['one warning annotation, for D1', countPrefix(r, '::warning') === 1 && hasPrefix(r, warn('D1'))],
      ['coverage line: 1 asserted, 1 asserted nothing', hasLine(r, cov(2, 1, 0, 0, 1, 0))],
    ],
  },
  {
    id: 'S5b', note: 'a results file with total 0 and no error key',
    jobs: BOTH_RAN, curl: 'ok',
    results: { D1: resultsFile('D1', 0, 0), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['D1 is named ASSERTED NOTHING, 0 assertions', hasLine(r, 'D1 — Laptop ESSENTIALS: ASSERTED NOTHING — the results file lists 0 assertions')],
      ['"0/0 passed" is not printed', !r.stdout.includes('0/0 passed')],
      ['coverage line: 1 asserted nothing', hasLine(r, cov(2, 1, 0, 0, 1, 0))],
    ],
  },
  {
    id: 'S5c', note: 'a results file that is not JSON',
    jobs: BOTH_RAN, curl: 'ok',
    results: { D1: '{not json', D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 0', r.code === 0],
      ['D1 is named RESULTS UNREADABLE with the parser error class', hasPrefix(r, 'D1 — Laptop ESSENTIALS: RESULTS UNREADABLE — JSONDecodeError:')],
      ['one warning annotation, for D1', countPrefix(r, '::warning') === 1 && hasPrefix(r, warn('D1'))],
      ['coverage line: 1 results unreadable', hasLine(r, cov(2, 1, 0, 0, 0, 1))],
    ],
  },
  {
    id: 'S5d', note: 'a results file with no "passed" key',
    jobs: BOTH_RAN, curl: 'ok',
    results: { D1: (() => { const f = resultsFile('D1', 13, 13); delete f.passed; return f; })(), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 0 (a missing key is reported, it does not crash the step)', r.code === 0],
      ['D1 is named RESULTS UNREADABLE, KeyError on passed', hasLine(r, "D1 — Laptop ESSENTIALS: RESULTS UNREADABLE — KeyError: 'passed'")],
      ['coverage line: 1 results unreadable', hasLine(r, cov(2, 1, 0, 0, 0, 1))],
    ],
  },
  {
    id: 'S6', note: 'the jobs API fails on every attempt',
    jobs: BOTH_RAN, curl: 'fail',
    results: { D1: resultsFile('D1', 13, 13), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 1', r.code === 1],
      ['stderr says LEG STATUS UNAVAILABLE', r.stderr.includes('LEG STATUS UNAVAILABLE')],
      ['stderr has no Python traceback (the step stopped before python ran)', !r.stderr.includes('Traceback')],
      ['no leg is reported from the results files instead (no fallback)', !r.stdout.includes('passed') && !r.stdout.includes('---')],
      ['three curl attempts', calls(r, 'curl').length === 3],
      ['two sleeps, none after the last attempt', calls(r, 'sleep').length === 2],
      ['nothing was written to the step summary', r.stepSummary === ''],
    ],
  },
  {
    id: 'S7', note: 'DERIVED from 47969794793: the API lists no desktop-safari leg (a rename would do this)',
    jobs: SUMMARY_ONLY, curl: 'ok',
    results: { D1: resultsFile('D1', 13, 13), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 1', r.code === 1],
      ['stderr says NO LEGS LISTED', r.stderr.includes('NO LEGS LISTED')],
      ['no passed line is printed from the results files', !r.stdout.includes('passed')],
    ],
  },
  {
    id: 'S8', note: 'DERIVED from 47969794793: a leg whose name the step does not understand',
    jobs: RENAMED_LEG, curl: 'ok',
    results: { D1: resultsFile('D1', 13, 13), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 1', r.code === 1],
      ['stderr names the leg it could not read', r.stderr.includes('LEG NAME NOT UNDERSTOOD: desktop-safari (D1)')],
    ],
  },
  {
    id: 'S9', note: 'DERIVED from 47969794793: total_count says 7 jobs, the page holds 3',
    jobs: TRUNCATED, curl: 'ok',
    results: { D1: resultsFile('D1', 13, 13), D3: resultsFile('D3', 21, 21) },
    expect: (r) => [
      ['exit code 1', r.code === 1],
      ['stderr says JOBS LIST TRUNCATED', r.stderr.includes('JOBS LIST TRUNCATED: total_count 7, read 3')],
    ],
  },
  {
    id: 'S10', note: 'DERIVED from 47969794793: D3 is still in progress (no runner, no steps yet): not a starved leg',
    jobs: UNFINISHED_LEG, curl: 'ok',
    results: { D1: resultsFile('D1', 13, 13), D3: null },
    expect: (r) => [
      ['exit code 1', r.code === 1],
      ['stderr says LEG NOT FINISHED and names the leg and its status', r.stderr.includes('LEG NOT FINISHED: desktop-safari (D3, Desktop ESSENTIALS) is in_progress')],
      ['the unfinished leg is not reported as NOT RUN', !r.stdout.includes('NOT RUN')],
    ],
  },
];

// Static assertions on the workflow file itself: the conditions under which the step can work at all.
function structure(yaml) {
  const head = summaryHeader(yaml);
  const body = extractRun(yaml);
  return [
    ['the summary job needs the matrix job', head.includes('\n    needs: desktop-safari\n')],
    ['the summary job runs when a leg did not succeed (if: always())', head.includes('\n    if: always()\n')],
    ['the job token is narrowed to actions: read and nothing else', /\n    permissions:\n      actions: read\n(?!      )/.test(head + '\n')],
    ['the step receives the token', yaml.includes('        env:\n          GH_TOKEN: ${{ github.token }}\n        run: |\n')],
    ['the step aborts on any failure', body.startsWith('set -euo pipefail\n')],
  ];
}

function runSuite(yaml, step) {
  const perScenario = [];
  for (const sc of SCENARIOS) {
    const r = runScenario(step, sc);
    let checks;
    try {
      checks = sc.expect(r);
    } catch (e) {
      checks = [[`assertions could not be evaluated (${e.message})`, false]];
    }
    perScenario.push({ id: sc.id, checks });
  }
  perScenario.push({ id: 'T', checks: structure(yaml) });
  return perScenario;
}
const failingIds = (suite) => suite.filter((s) => s.checks.some(([, ok]) => !ok)).map((s) => s.id);
const countChecks = (suite) => suite.reduce((n, s) => n + s.checks.length, 0);

// ── the declaration ─────────────────────────────────────────────────────────────────────────────────────────────
const MUTANTS = [
  { id: 'M01', what: 'never-ran predicate: runner term inverted', target: 'step',
    anchor: 'if (not job["runner_name"]) and len(job["steps"]) == 0:', replacement: 'if bool(job["runner_name"]) and len(job["steps"]) == 0:', declared: 'CAUGHT', by: ['S2', 'S3'] },
  { id: 'M02', what: 'never-ran predicate: runner only (steps ignored)', target: 'step',
    anchor: 'if (not job["runner_name"]) and len(job["steps"]) == 0:', replacement: 'if (not job["runner_name"]):', declared: 'EQUIVALENT', by: [] },
  { id: 'M03', what: 'never-ran predicate: steps only (runner ignored)', target: 'step',
    anchor: 'if (not job["runner_name"]) and len(job["steps"]) == 0:', replacement: 'if len(job["steps"]) == 0:', declared: 'CAUGHT', by: ['S4b'] },
  { id: 'M04', what: 'never-ran predicate: and -> or', target: 'step',
    anchor: 'if (not job["runner_name"]) and len(job["steps"]) == 0:', replacement: 'if (not job["runner_name"]) or len(job["steps"]) == 0:', declared: 'CAUGHT', by: ['S4b'] },
  { id: 'M05', what: 'the NOT RUN label says WAS RUN', target: 'step',
    anchor: ': NOT RUN — the job was ', replacement: ': WAS RUN — the job was ', declared: 'CAUGHT', by: ['S2', 'S3'] },
  { id: 'M06', what: 'no warning annotation for a leg without a result', target: 'step',
    anchor: 'if kind != "asserted":', replacement: 'if False:', declared: 'CAUGHT', by: ['S2'] },
  { id: 'M07', what: 'coverage line prints the asserted count as the listed count', target: 'step',
    anchor: '"legs listed by the jobs API: " + str(len(legs))', replacement: '"legs listed by the jobs API: " + str(counts["asserted"])', declared: 'CAUGHT', by: ['S2'] },
  { id: 'M08', what: 'results path typo (-result.json)', target: 'step',
    anchor: '"-results.json")', replacement: '"-result.json")', declared: 'CAUGHT', by: ['S1'] },
  { id: 'M09', what: 'passed and total swapped in the printed line', target: 'step',
    anchor: 'str(d["passed"]) + "/" + str(d["total"]) + " passed"', replacement: 'str(d["total"]) + "/" + str(d["passed"]) + " passed"', declared: 'CAUGHT', by: ['S1'] },
  { id: 'M10', what: 'zero-legs guard no longer exits', target: 'step',
    anchor: "no job named 'desktop-safari (...)'\", file=sys.stderr)\n    sys.exit(1)", replacement: "no job named 'desktop-safari (...)'\", file=sys.stderr)\n    pass", declared: 'CAUGHT', by: ['S7'] },
  { id: 'M11', what: 'an unrecognised leg name is skipped silently', target: 'step',
    anchor: '        print("LEG NAME NOT UNDERSTOOD: " + job["name"], file=sys.stderr)\n        sys.exit(1)', replacement: '        continue', declared: 'CAUGHT', by: ['S8'] },
  { id: 'M12', what: 'truncation guard removed', target: 'step',
    anchor: 'if listed["total_count"] != len(listed["jobs"]):', replacement: 'if False:', declared: 'CAUGHT', by: ['S9'] },
  { id: 'M13', what: 'API failure no longer exits', target: 'step',
    anchor: 'so no leg is reported" >&2\n  exit 1\n', replacement: 'so no leg is reported" >&2\n  true\n', declared: 'CAUGHT', by: ['S6'] },
  { id: 'M14', what: 'two attempts instead of three', target: 'step',
    anchor: 'for attempt in 1 2 3; do', replacement: 'for attempt in 1 2; do', declared: 'CAUGHT', by: ['S6'] },
  { id: 'M15', what: 'no pause between attempts', target: 'step',
    anchor: '[ "${attempt}" = 3 ] || sleep 5', replacement: 'true', declared: 'CAUGHT', by: ['S6'] },
  { id: 'M16', what: 'pause of 6 s instead of 5 s', target: 'step',
    anchor: '|| sleep 5', replacement: '|| sleep 6', declared: 'EQUIVALENT', by: [] },
  { id: 'M17', what: 'curl no longer fails on HTTP errors', target: 'step',
    anchor: 'curl -sS -f --max-time 30', replacement: 'curl -sS --max-time 30', declared: 'CAUGHT', by: ['S1'] },
  { id: 'M18', what: 'the Authorization header is dropped', target: 'step',
    anchor: '-H "Authorization: Bearer ${GH_TOKEN}" ', replacement: '', declared: 'CAUGHT', by: ['S1'] },
  { id: 'M19', what: 'the jobs URL loses ?per_page=100', target: 'step',
    anchor: '/jobs?per_page=100"', replacement: '/jobs"', declared: 'CAUGHT', by: ['S1'] },
  { id: 'M20', what: 'the FATAL (error key) branch removed', target: 'step',
    anchor: 'if "error" in d:', replacement: 'if False:', declared: 'CAUGHT', by: ['S5a'] },
  { id: 'M21', what: 'the total-0 branch removed', target: 'step',
    anchor: 'if d["total"] == 0:', replacement: 'if False:', declared: 'CAUGHT', by: ['S5b'] },
  { id: 'M22', what: 'the unreadable handler no longer catches KeyError', target: 'step',
    anchor: 'except (ValueError, KeyError, TypeError) as err:', replacement: 'except ValueError as err:', declared: 'CAUGHT', by: ['S5d'] },
  { id: 'M23', what: 'GH_TOKEN env removed from the step', target: 'yaml',
    anchor: '        env:\n          GH_TOKEN: ${{ github.token }}\n', replacement: '', declared: 'CAUGHT', by: ['T'] },
  { id: 'M24', what: 'if: always() removed from the summary job', target: 'yaml',
    anchor: '    if: always()\n    # actions:read', replacement: '    # actions:read', declared: 'CAUGHT', by: ['T'] },
  { id: 'M25', what: 'permissions block removed from the summary job', target: 'yaml',
    anchor: '    permissions:\n      actions: read\n', replacement: '', declared: 'CAUGHT', by: ['T'] },
  { id: 'M26', what: 'needs: desktop-safari removed from the summary job', target: 'yaml',
    anchor: '  summary:\n    needs: desktop-safari\n', replacement: '  summary:\n', declared: 'CAUGHT', by: ['T'] },
  { id: 'M29', what: 'the unfinished-leg guard removed', target: 'step',
    anchor: 'if job["status"] != "completed":', replacement: 'if False:', declared: 'CAUGHT', by: ['S10'] },
  { id: 'M27', what: 'the step summary is not written', target: 'step',
    anchor: 'fh.write("\\n" + coverage + "\\n")', replacement: 'pass', declared: 'CAUGHT', by: ['S1'] },
  { id: 'M28', what: 'legs are printed in API order, not sorted', target: 'step',
    anchor: 'for dev, label, job in sorted(legs, key=lambda leg: leg[0]):', replacement: 'for dev, label, job in legs:', declared: 'CAUGHT', by: ['S1'] },
];

function applyMutant(m, yaml) {
  const base = m.target === 'yaml' ? yaml : extractRun(yaml);
  const hits = base.split(m.anchor).length - 1;
  if (hits !== 1) return { error: `anchor found ${hits} times (needs exactly 1)` };
  const mutated = base.replace(m.anchor, () => m.replacement);
  if (mutated === base) return { error: 'the mutation changed nothing' };
  return m.target === 'yaml' ? { yaml: mutated, step: extractRun(mutated) } : { yaml, step: mutated };
}

// ── run ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const yaml = readFileSync(WORKFLOW, 'utf8');
const step = extractRun(yaml);
// --extract prints the step exactly as this harness runs it, so .github/workflows/safari-summary-live-probe.yml runs the
// same text on a runner against the real jobs API instead of keeping a copy of it.
if (process.argv.includes('--extract')) {
  process.stdout.write(step);
  process.exit(0);
}
const out = [];
out.push(`read at: ${new Date().toISOString()}`);
out.push(`workflow: .github/workflows/desktop-safari-audit.yml, step "Summarize results", ${step.split('\n').length - 1} lines extracted`);

const shipped = runSuite(yaml, step);
let ok = true;
out.push('shipped step, per scenario (assertions, failed):');
for (const s of shipped) {
  const failed = s.checks.filter(([, pass]) => !pass);
  out.push(`  ${s.id}: ${s.checks.length}, ${failed.length}${failed.length > 0 ? '  <-- ' + failed.map(([d]) => d).join(' | ') : ''}`);
  if (failed.length > 0) ok = false;
}
const shippedFailed = shipped.reduce((n, s) => n + s.checks.filter(([, pass]) => !pass).length, 0);
out.push(`shipped: ${countChecks(shipped)} assertions in ${shipped.length} groups (${SCENARIOS.length} scenarios + T), ${shippedFailed} failed`);

out.push('mutants (id, verdict, red in, declared, what):');
let caught = 0;
let equivalent = 0;
let asDeclared = 0;
for (const m of MUTANTS) {
  const a = applyMutant(m, yaml);
  if (a.error) {
    out.push(`  ${m.id}: ERROR ${a.error}  <-- ${m.what}`);
    ok = false;
    continue;
  }
  const suite = runSuite(a.yaml, a.step);
  const red = failingIds(suite);
  const verdict = red.length === 0 ? 'EQUIVALENT' : 'CAUGHT';
  const rightReason = m.declared === 'CAUGHT' ? m.by.every((id) => red.includes(id)) : red.length === 0;
  const fine = verdict === m.declared && rightReason;
  if (verdict === 'CAUGHT') caught += 1;
  if (verdict === 'EQUIVALENT') equivalent += 1;
  if (fine) asDeclared += 1;
  else ok = false;
  out.push(`  ${m.id}: ${verdict}, red in [${red.join(' ')}], declared ${m.declared}${m.by.length > 0 ? ' by [' + m.by.join(' ') + ']' : ''}${fine ? '' : '  <-- NOT AS DECLARED'}  (${m.what})`);
}
out.push(`mutants: ${MUTANTS.length}; ${asDeclared} as declared; ${caught} caught, ${equivalent} equivalent`);
out.push(`coverage: ${SCENARIOS.length} scenarios + T; jobs lists from real captures: 47969794793, 47889076377, 47175020553; derived by editing one field: S4b S7 S8 S9 S10; results files built from tests/desktop-safari-viewport.js:309-327; curl and sleep are stubs, so the live jobs API, the runner's bash and python3 versions, and the token's real permissions are NOT exercised here`);
out.push(ok ? 'RESULT: PASS' : 'RESULT: FAIL');
console.log(out.join('\n'));
process.exit(ok ? 0 : 1);
