#!/usr/bin/env node
// Runs the assertion block of .github/workflows/safari-summary-live-probe.yml on THIS machine, against the REAL jobs API
// and the three real runs the workflow reads, before a runner spends a minute on it. It shows the block green on the
// step as shipped and red on broken ones, which a check that has only ever passed has not shown (Rule 90).
//
// Why it exists (2026-12-08): the first version of the probe block counted the text ": NOT RUN — " on every line. A
// starved leg's ::warning annotation line carries the same text, so each leg counted twice and the probe would have
// failed a correct step on run 47889076377 (2 lines read, 1 expected). That was found by running the real step against
// the real API from this machine, and the first dispatch (run 48086048551) was cancelled while queued. Variant
// M-OLD-COUNT below is that first version, run again.
//
// What it does NOT show: the token. It reads the API with this session's `gh auth token`; the probe workflow reads it
// with the job's own `actions: read` token, which only a runner can show. Nothing here falls back to anything: with no
// token it stops and says so.
//
//   node outbox/safari-summary-live-probe-local-2026-12-08.mjs        (run from the repo root)
//
// Reads, prints, writes nothing in the repo. Exit 0 only when every execution matched its declaration.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = 'jeffunglesbee-create/jubilant-bassoon';
const PROBE = '.github/workflows/safari-summary-live-probe.yml';
const HARNESS = 'outbox/safari-summary-mutation-2026-12-08.mjs';
const CA_BUNDLE = '/root/.ccr/ca-bundle.crt';

function die(message) {
  console.error(message);
  process.exit(1);
}

// An anchor that is not found exactly once is an error, never a pass.
function once(text, anchor, what) {
  const n = text.split(anchor).length - 1;
  if (n !== 1) die('ANCHOR NOT UNIQUE (' + n + ' matches) for ' + what + ': ' + anchor);
}

function swap(text, from, to, what) {
  once(text, from, what);
  const out = text.replace(from, () => to);
  if (out === text) die('MUTATION NOT APPLIED for ' + what);
  return out;
}

// The assertion block: the `run: |` body of the step named "Run it against run ...", dedented by its 10 spaces.
const probeYaml = fs.readFileSync(PROBE, 'utf8');
const stepHeader = '      - name: Run it against run ${{ matrix.run_id }}\n';
once(probeYaml, stepHeader, 'the probe step header');
const afterHeader = probeYaml.slice(probeYaml.indexOf(stepHeader) + stepHeader.length);
const nextStep = afterHeader.indexOf('\n      - name:');
const stepBody = nextStep === -1 ? afterHeader : afterHeader.slice(0, nextStep + 1);
const runHeader = '        run: |\n';
once(stepBody, runHeader, 'the run block header');
const block = [];
for (const line of stepBody.slice(stepBody.indexOf(runHeader) + runHeader.length).split('\n')) {
  if (line.trim() === '') {
    block.push('');
    continue;
  }
  if (!line.startsWith('          ')) break;
  block.push(line.slice(10));
}
const assertion = block.join('\n').trimEnd() + '\n';
if (assertion.split('\n').length < 8) die('THE ASSERTION BLOCK WAS NOT FOUND: read ' + assertion.split('\n').length + ' lines');

// The runs and what each must show, read from the workflow's own matrix.
const runs = [...probeYaml.matchAll(/- run_id: "(\d+)"\n\s+not_run: (\d+)/g)].map((m) => ({ id: m[1], expected: Number(m[2]) }));
if (runs.length !== 3) die('EXPECTED 3 MATRIX ENTRIES, read ' + runs.length);
const [A, B, C] = runs.map((r) => r.id);

// The step exactly as the probe workflow obtains it.
const extracted = spawnSync('node', [HARNESS, '--extract'], { encoding: 'utf8' });
if (extracted.status !== 0 || extracted.stdout.length < 500) die('--extract FAILED: status ' + extracted.status + ', ' + extracted.stdout.length + ' bytes');
const shippedStep = extracted.stdout;

const tokenRead = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' });
const token = tokenRead.status === 0 ? tokenRead.stdout.trim() : '';
if (token === '') die('NO TOKEN: `gh auth token` printed nothing. This script reads the live API and has no fallback.');

// Each variant declares the runs on which the probe must go RED. Everything else must stay green.
const NOT_RUN_TEST = 'if (not job["runner_name"]) and len(job["steps"]) == 0:';
const WARN_TEST = 'if kind != "asserted":';
const DENOM = 'str(counts["not_run"])';
const COUNT = "grep -c -E '^D[0-9]+ — .+: NOT RUN — '";
const variants = [
  { id: 'shipped', what: 'the step and the block as committed', step: shippedStep, block: assertion, red: [] },
  { id: 'M-ALWAYS', what: 'the step calls every leg NOT RUN', step: swap(shippedStep, NOT_RUN_TEST, 'if True:', 'M-ALWAYS'), block: assertion, red: [A, C] },
  { id: 'M-NEVER', what: 'the step never says NOT RUN', step: swap(shippedStep, NOT_RUN_TEST, 'if False:', 'M-NEVER'), block: assertion, red: [A, B] },
  { id: 'M-NOWARN', what: 'the step raises no warning annotation', step: swap(shippedStep, WARN_TEST, 'if False:', 'M-NOWARN'), block: assertion, red: [A, B, C] },
  { id: 'M-DENOM', what: 'the denominator line always says not run: 0', step: swap(shippedStep, DENOM, 'str(0)', 'M-DENOM'), block: assertion, red: [A, B] },
  { id: 'M-OLD-COUNT', what: 'the first version of the block: the text counted on every line', step: shippedStep, block: swap(assertion, COUNT, "grep -c ': NOT RUN — '", 'M-OLD-COUNT'), red: [A, B] },
];

function execute(variant, run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-local-'));
  fs.writeFileSync(path.join(dir, 'summary-step.sh'), variant.step);
  fs.writeFileSync(path.join(dir, 'summary.md'), '');
  const env = {
    ...process.env,
    GH_TOKEN: token,
    GITHUB_API_URL: 'https://api.github.com',
    GITHUB_REPOSITORY: REPO,
    RUNNER_TEMP: dir,
    GITHUB_STEP_SUMMARY: path.join(dir, 'summary.md'),
    PROBE_RUN_ID: run.id,
    EXPECTED_NOT_RUN: String(run.expected),
  };
  if (fs.existsSync(CA_BUNDLE)) env.CURL_CA_BUNDLE = CA_BUNDLE;
  const r = spawnSync('bash', ['-e', '-c', variant.block], { cwd: dir, env, encoding: 'utf8', timeout: 120000 });
  fs.rmSync(dir, { recursive: true, force: true });
  return { red: r.status !== 0, out: r.stdout + r.stderr };
}

console.log('probe block: ' + assertion.split('\n').length + ' lines read from ' + PROBE);
console.log('matrix: ' + runs.map((r) => r.id + ' expects ' + r.expected + ' NOT RUN').join('; '));
console.log('');
let matched = 0;
let total = 0;
const denominators = [];
for (const variant of variants) {
  for (const run of runs) {
    const result = execute(variant, run);
    const declaredRed = variant.red.includes(run.id);
    const ok = result.red === declaredRed;
    total += 1;
    if (ok && !(result.red && result.out.split('\n').find((l) => l.startsWith('PROBE FAILED')) === undefined)) matched += 1;
    // A red is only as declared if it is red for the reason the block exists to give: a PROBE FAILED line.
    const reason = result.out.split('\n').find((l) => l.startsWith('PROBE FAILED'));
    const redForTheRightReason = !result.red || reason !== undefined;
    const settled = ok && redForTheRightReason;
    console.log(variant.id.padEnd(12) + ' ' + run.id + '  ' + (result.red ? 'RED  ' : 'green') + '  declared ' + (declaredRed ? 'RED  ' : 'green') + '  ' + (settled ? 'as declared' : 'MISMATCH') + (result.red ? '  [' + (reason === undefined ? 'NO PROBE FAILED LINE: ' + result.out.split('\n').slice(-3).join(' | ') : reason) + ']' : '') + (settled ? '' : '\n' + result.out.split('\n').slice(-12).join('\n')));
    if (variant.id === 'shipped') {
      const line = result.out.split('\n').find((l) => l.startsWith('legs listed by the jobs API'));
      if (line === undefined) die('THE SHIPPED STEP PRINTED NO DENOMINATOR LINE FOR ' + run.id);
      denominators.push('  ' + run.id + ': ' + line);
    }
  }
}
console.log('');
console.log('the denominator line the shipped step printed per run:');
for (const line of denominators) console.log(line);
console.log('');
console.log('variants:');
for (const variant of variants) console.log('  ' + variant.id.padEnd(12) + variant.what + ' (declared red on ' + (variant.red.length === 0 ? 'none' : variant.red.join(', ')) + ')');
console.log('');
console.log('coverage: ' + variants.length + ' variants x ' + runs.length + ' runs = ' + total + ' executions against the live jobs API (api.github.com); ' + matched + ' of ' + total + ' as declared; token: this session\'s `gh auth token`, not the probe job\'s `actions: read` token (only a runner shows that); the three runs are 3 of the 77 read by the census; the step is the one `--extract` prints from desktop-safari-audit.yml');
if (matched !== total) {
  console.log('RESULT: FAIL');
  process.exit(1);
}
console.log('RESULT: PASS');
