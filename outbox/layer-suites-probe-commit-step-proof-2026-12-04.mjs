#!/usr/bin/env node
// Proof for the "Artifact stamp" and "Commit results" steps of .github/workflows/layer-suites-probe.yml (Rule 90, MUTATE-FIRST-A: a check that has only ever passed has
// proven nothing).
//
//   node outbox/layer-suites-probe-commit-step-proof-2026-12-04.mjs      (from the repo root; needs git and bash, no network)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// WHY THIS EXISTS. Run 47243030377 (2026-12-04) ended `success` and its artifacts were never on main. It was queued behind run 47242506097 (the workflow's concurrency group),
// so it was checked out BEFORE that run's artifact commit (c352a207) and wrote the SAME date-named files; its commit then collided with c352a207, `git pull --rebase` stopped on
// the conflict, and the step's guard `git merge-base --is-ancestor HEAD origin/main` passed, because a stopped rebase leaves HEAD at the upstream tip, which is an ancestor of
// origin/main by definition. The guard was written to stop "a lost artifact reading as a green step"; it did not, in exactly the case it was written for.
//
// This harness RUNS THE REAL STEP TEXT, extracted from the workflow file, against real git (a bare remote, a runner clone, an interleaving commit), so nothing here is a copy of the
// step: the old text is read from the commit before the fix (git show), the new text from the working tree, and every mutant is the new text with one anchored edit.
//
// What each scenario declares (from the mechanism, BEFORE any run):
//   S1  OLD step, a run queued behind another: same file names, the other run's commit landed first -> the defect: exit 0 and none of the runner's files on the remote, and the
//       output carries the two lines of run 47243030377's own log (the conflict and "unmerged files"), so it is that failure and not a lookalike.
//   S2  NEW step, the same collision forced (same file names) -> exit 1, none of the runner's files on the remote (correctly reported as lost).
//   S3  NEW step, the realistic queue (another run's artifacts landed first, DIFFERENT names) -> exit 0, all 4 of the runner's files on the remote, and the coverage line says 4 of 4.
//   S4  NEW step, the remote rejects every push -> exit 1, none on the remote.
//   S5  OLD step, the remote rejects every push -> exit 1 (the control: the old guard did catch a plain rejection, so S1 is specifically the conflicted rebase).
//   S6  NEW step, nothing changed -> exit 0 and "Nothing to commit".
//   T1  the stamp step run for (run 111, attempt 1), (111, 2), (112, 1) -> three different STAMP values, each starting with today's date.
// Mutants are edits to the NEW workflow text; the scenarios each must break are declared next to it and compared EXACTLY. "Broken" means the scenario's declared outcome did not
// hold. The harness ABORTS (it does not report) unless every anchor occurs exactly once, the edit changed the text, and the control behaves as declared.
//
// NOT covered, stated so the gap is not inferred away (Rule 91): the two `git config` lines, `git status --short`, the wording of the FAIL messages beyond the one coverage line S3
// asserts, and a runner whose git differs from the one this runs on.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const WORKFLOW = '.github/workflows/layer-suites-probe.yml';
const OLD_REF = '81a308f3'; // the commit before the fix: the step as run 47243030377 ran it
const OUT = process.env.OUT || null;
const KINDS = ['layer1-baseurl-probe', 'layer3-dom-probe', 'layer3-attribution-probe', 'layer3-requests-probe'];
const fileFor = (kind, stamp) => `outbox/${kind}-${stamp}.json`;
const abort = (msg) => { console.error(`ABORT: ${msg}`); process.exit(2); };

// ---- extracting a step's script from workflow text ---------------------------------------------------------------------------------------------------------------------
const stepScript = (yaml, stepName) => {
  const lines = yaml.split('\n');
  const heads = lines.map((l, i) => (l === `      - name: ${stepName}` ? i : -1)).filter((i) => i >= 0);
  if (heads.length !== 1) abort(`the step "${stepName}" occurs ${heads.length} times, not once`);
  let i = heads[0] + 1;
  while (i < lines.length && !lines[i].startsWith('        run:')) {
    if (lines[i].startsWith('      - ')) abort(`the step "${stepName}" has no run: before the next step`);
    i += 1;
  }
  if (i >= lines.length) abort(`the step "${stepName}" has no run:`);
  const rest = lines[i].slice('        run:'.length).trim();
  if (rest !== '|') return `${rest}\n`;
  const body = [];
  for (i += 1; i < lines.length && (lines[i] === '' || lines[i].startsWith('          ')); i += 1) body.push(lines[i].slice(10));
  return `${body.join('\n').replace(/\n+$/, '')}\n`;
};

// ---- a real git world for one scenario -----------------------------------------------------------------------------------------------------------------------------------
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-commit-proof-'));
const BIN = path.join(TMP, 'bin');
fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'sleep'), '#!/bin/sh\nexit 0\n'); // the step sleeps 5 + 10 + 15 s between failed attempts; the harness does not wait for them
fs.chmodSync(path.join(BIN, 'sleep'), 0o755);
// GIT_CONFIG_GLOBAL and _SYSTEM point at nothing: a runner has no signing program or hooks path in its global git config, and the machine this runs on may (commit.gpgsign), which
// would make the step's own `git commit` depend on a key that is not part of what is being proved.
const GIT_ENV = { GIT_AUTHOR_NAME: 'proof', GIT_AUTHOR_EMAIL: 'proof@example.invalid', GIT_COMMITTER_NAME: 'proof', GIT_COMMITTER_EMAIL: 'proof@example.invalid', GIT_TERMINAL_PROMPT: '0',
  GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, args) => spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...GIT_ENV } });
const must = (r, what) => { if (r.status !== 0) abort(`setup: ${what}: ${String(r.stderr).split('\n')[0]}`); return r; };

// seedStamp: the files an earlier run left in the base. runnerStamp: the names this run writes. otherStamp: another run's files that land AFTER the runner was checked out
// (null: nobody lands anything). rejectPushes: the remote refuses every push. runnerWrites: false leaves the runner's tree unchanged apart from package.json.
function world({ seedStamp, runnerStamp, otherStamp, rejectPushes, runnerWrites }) {
  const root = fs.mkdtempSync(path.join(TMP, 'w-'));
  const remote = path.join(root, 'remote.git');
  must(git(root, ['init', '-q', '--bare', '-b', 'main', remote]), 'init bare');
  const seed = path.join(root, 'seed');
  must(git(root, ['clone', '-q', remote, seed]), 'clone seed');
  fs.mkdirSync(path.join(seed, 'outbox'), { recursive: true });
  fs.writeFileSync(path.join(seed, 'package.json'), '{"name":"x"}\n');
  for (const k of KINDS) fs.writeFileSync(path.join(seed, fileFor(k, seedStamp)), `{"kind":"${k}","run":"seed"}\n`);
  must(git(seed, ['add', '-A']), 'add base');
  must(git(seed, ['commit', '-q', '-m', 'base']), 'commit base');
  must(git(seed, ['push', '-q', 'origin', 'HEAD:main']), 'push base');
  const runner = path.join(root, 'runner');
  must(git(root, ['clone', '-q', '-b', 'main', remote, runner]), 'clone runner');
  fs.writeFileSync(path.join(runner, 'package.json'), '{"name":"x","dirty":true}\n'); // what `npm install @playwright/test` leaves behind
  if (runnerWrites) for (const k of KINDS) fs.writeFileSync(path.join(runner, fileFor(k, runnerStamp)), `{"kind":"${k}","run":"runner"}\n`);
  if (otherStamp !== null) {
    for (const k of KINDS) fs.writeFileSync(path.join(seed, fileFor(k, otherStamp)), `{"kind":"${k}","run":"other"}\n`);
    must(git(seed, ['add', '-A']), 'add other');
    must(git(seed, ['commit', '-q', '-m', 'other run result']), 'commit other');
    must(git(seed, ['push', '-q', 'origin', 'HEAD:main']), 'push other');
  }
  if (rejectPushes) {
    const hook = path.join(remote, 'hooks', 'pre-receive');
    fs.writeFileSync(hook, '#!/bin/sh\nexit 1\n');
    fs.chmodSync(hook, 0o755);
  }
  return { root, remote, runner };
}

const run = (script, w, extraEnv) => {
  const runnerTemp = fs.mkdtempSync(path.join(w.root, 'tmp-'));
  return spawnSync('bash', ['-e', '-c', script], {
    cwd: w.runner, encoding: 'utf8', timeout: 120000,
    env: { ...process.env, ...GIT_ENV, PATH: `${BIN}:${process.env.PATH}`, RUNNER_TEMP: runnerTemp, ...extraEnv },
  });
};

// how many of the runner's four files are on the remote with the runner's content
const landedOnRemote = (w, runnerStamp) => KINDS.filter((k) => {
  const r = git(w.root, ['--git-dir', w.remote, 'show', `main:${fileFor(k, runnerStamp)}`]);
  return r.status === 0 && r.stdout.includes('"run":"runner"');
}).length;

// Lines of run 47243030377's own log (job 144740542064, 2026-12-04): "CONFLICT (content): Merge conflict in outbox/layer3-requests-probe-2026-12-04.json", then twice
// "error: Pulling is not possible because you have unmerged files." A scenario that claims to reproduce that run must print them, or it reproduced something else.
const CONFLICT_SIGNATURE = ['CONFLICT (content): Merge conflict in outbox/', 'Pulling is not possible because you have unmerged files'];
const SCEN = {
  S1: { step: 'old', world: { seedStamp: 'D', runnerStamp: 'D', otherStamp: 'D', rejectPushes: false, runnerWrites: true }, exit: 0, landed: 0, signature: CONFLICT_SIGNATURE },
  S2: { step: 'new', world: { seedStamp: 'D', runnerStamp: 'D', otherStamp: 'D', rejectPushes: false, runnerWrites: true }, exit: 1, landed: 0, signature: CONFLICT_SIGNATURE },
  S3: { step: 'new', world: { seedStamp: 'D-0', runnerStamp: 'D-B', otherStamp: 'D-A', rejectPushes: false, runnerWrites: true }, exit: 0, landed: 4,
        coverage: 'coverage: 4 of 4 artifact files are on origin/main byte for byte' },
  S4: { step: 'new', world: { seedStamp: 'D-0', runnerStamp: 'D-B', otherStamp: null, rejectPushes: true, runnerWrites: true }, exit: 1, landed: 0 },
  S5: { step: 'old', world: { seedStamp: 'D-0', runnerStamp: 'D-B', otherStamp: null, rejectPushes: true, runnerWrites: true }, exit: 1, landed: 0 },
  S6: { step: 'new', world: { seedStamp: 'D-0', runnerStamp: 'D-0', otherStamp: null, rejectPushes: false, runnerWrites: false }, exit: 0, landed: 0, nothing: true },
};
const NEW_SCENARIOS = Object.keys(SCEN).filter((id) => SCEN[id].step === 'new');

// returns the scenario ids whose declared outcome did NOT hold
function brokenScenarios(newYaml, oldYaml, ids) {
  const out = [];
  for (const id of ids) {
    const s = SCEN[id];
    const script = stepScript(s.step === 'old' ? oldYaml : newYaml, 'Commit results');
    const w = world(s.world);
    const r = run(script, w, {});
    const text = `${r.stdout}${r.stderr}`;
    const landed = landedOnRemote(w, s.world.runnerStamp);
    const held = r.status === s.exit && landed === s.landed
      && (s.signature === undefined || s.signature.every((x) => text.includes(x)))
      && (s.coverage === undefined || text.includes(s.coverage))
      && (s.nothing !== true || text.includes('Nothing to commit'));
    if (!held) out.push({ id, exit: r.status, landed, tail: text.trim().split('\n').slice(-2).join(' | ').slice(0, 160) });
  }
  return out;
}

// T1: the stamp step. Three (run, attempt) pairs must give three different stamps, each starting with today's UTC date.
function stampHolds(newYaml) {
  const script = stepScript(newYaml, 'Artifact stamp');
  const today = new Date().toISOString().slice(0, 10);
  const stamps = [['111', '1'], ['111', '2'], ['112', '1']].map(([id, attempt]) => {
    const envFile = path.join(TMP, `github-env-${id}-${attempt}`);
    fs.writeFileSync(envFile, '');
    const r = spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { ...process.env, GITHUB_ENV: envFile, GITHUB_RUN_ID: id, GITHUB_RUN_ATTEMPT: attempt } });
    const line = fs.readFileSync(envFile, 'utf8').split('\n').find((l) => l.startsWith('STAMP='));
    return r.status === 0 && line !== undefined ? line.slice('STAMP='.length) : null;
  });
  return stamps.every((s) => s !== null && s.startsWith(today)) && new Set(stamps).size === 3;
}

const NEW_YAML = fs.readFileSync(path.join(REPO, WORKFLOW), 'utf8');
const oldShow = spawnSync('git', ['show', `${OLD_REF}:${WORKFLOW}`], { cwd: REPO, encoding: 'utf8' });
if (oldShow.status !== 0) abort(`git show ${OLD_REF}:${WORKFLOW} failed: ${String(oldShow.stderr).split('\n')[0]}`);
const OLD_YAML = oldShow.stdout;

// ---- anchors (the new workflow's own text, copied exactly) ---------------------------------------------------------------------------------------------------------
const A_LIST = '          git diff --cached --name-only > "$RUNNER_TEMP/probe-artifacts.txt"\n';
const A_CMP = ' | cmp -s - "$f"; then';
const A_TOTAL = '[ "$total" -gt 0 ] && [ "$landed" -eq "$total" ]';
const A_ATTEMPT = '-${GITHUB_RUN_ATTEMPT}" >> "$GITHUB_ENV"';
const A_RUNID = ')-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}';
const LANDING_START = '          git fetch -q origin main\n          total=0; landed=0\n';
const OLD_GUARD = '          git fetch -q origin main\n          git merge-base --is-ancestor HEAD origin/main \\\n            || { echo "FAIL: push did not land after retries"; exit 1; }\n';
const landingBlock = (yaml) => {
  const at = yaml.indexOf(LANDING_START);
  if (at < 0 || yaml.indexOf(LANDING_START, at + 1) >= 0) abort('the landing block start does not occur exactly once');
  const endMarker = '|| { echo "FAIL: the artifacts of this run did not land"; exit 1; }\n';
  const endAt = yaml.indexOf(endMarker, at);
  if (endAt < 0) abort('the landing block end does not occur');
  return yaml.slice(at, endAt + endMarker.length);
};

const MUTANTS = [
  { id: 'G1', why: 'the landing check is the old one (is-ancestor HEAD origin/main): after a conflicted rebase HEAD is the upstream tip, so S2 reads success; S3 loses its coverage line',
    edits: () => [[landingBlock(NEW_YAML), OLD_GUARD]], broken: ['S2', 'S3'] },
  { id: 'G2', why: 'there is no landing check at all: S2 and S4 exit 0 although nothing landed, and S3 has no coverage line',
    edits: () => [[landingBlock(NEW_YAML), '']], broken: ['S2', 'S3', 'S4'] },
  { id: 'G3', why: 'the byte comparison always succeeds (cmp replaced by true): in S2 the other run\'s file EXISTS on origin/main, so it counts as landed',
    edits: () => [[A_CMP, ' | true; then']], broken: ['S2'] },
  { id: 'G4', why: 'the byte comparison always fails (cmp replaced by false): S3 lands everything and reports 0 of 4',
    edits: () => [[A_CMP, ' | false; then']], broken: ['S3'] },
  { id: 'G6', why: 'the file list is recorded empty: S3 reports 0 of 0 and the `total > 0` clause turns that into a failure (S2 and S4 fail anyway)',
    edits: () => [[A_LIST, '          : > "$RUNNER_TEMP/probe-artifacts.txt"\n']], broken: ['S3'] },
  { id: 'G7', why: 'the file list is recorded empty AND the `total > 0` clause is gone: 0 of 0 reads as landed, so S2 and S4 exit 0 and S3 reports 0 of 0',
    edits: () => [[A_LIST, '          : > "$RUNNER_TEMP/probe-artifacts.txt"\n'], [A_TOTAL, '[ "$landed" -eq "$total" ]']], broken: ['S2', 'S3', 'S4'] },
  { id: 'G11', why: 'the attempt is dropped from the stamp: a re-run of one run writes the names of the first attempt',
    edits: () => [[A_ATTEMPT, '" >> "$GITHUB_ENV"']], broken: ['T1'] },
  { id: 'G12', why: 'the run id is dropped from the stamp: two runs on one day write the same names, the collision this exists to prevent',
    edits: () => [[A_RUNID, ')-${GITHUB_RUN_ATTEMPT}']], broken: ['T1'] },
];

const count = (hay, needle) => hay.split(needle).length - 1;
const rows = [];
let asDeclared = 0;
let anchorsOk = 0;
let anchorsTotal = 0;

// ---- the control: the OLD text and the NEW text, exactly as declared -------------------------------------------------------------------------------------------------
const controlBroken = brokenScenarios(NEW_YAML, OLD_YAML, Object.keys(SCEN));
if (controlBroken.length > 0 || !stampHolds(NEW_YAML)) {
  for (const b of controlBroken) console.error(`ABORT: the control scenario ${b.id} did not behave as declared: exit ${b.exit}, ${b.landed} landed; ${b.tail}`);
  if (!stampHolds(NEW_YAML)) console.error('ABORT: the control stamp step did not behave as declared');
  process.exit(2);
}
const allIds = [...Object.keys(SCEN), 'T1'];
rows.push({ id: 'control', broken: [], observed: [], status: 'AS-DECLARED' });
asDeclared += 1;
console.log(`control   AS-DECLARED  ${allIds.length} of ${allIds.length} scenarios held: S1 and S5 (old step) and S2, S3, S4, S6 (new step) and T1 (stamp)`);

for (const m of MUTANTS) {
  let text = NEW_YAML;
  for (const [find, repl] of m.edits()) {
    anchorsTotal += 1;
    const n = count(text, find);
    if (n !== 1) abort(`${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`);
    const next = text.replace(find, () => repl);
    if (next === text) abort(`${m.id}: the edit changed nothing: ${JSON.stringify(find).slice(0, 110)}`);
    text = next;
    anchorsOk += 1;
  }
  // a mutant that no longer extracts into a runnable step is the harness's fault, not a result
  stepScript(text, 'Commit results');
  stepScript(text, 'Artifact stamp');
  const observed = brokenScenarios(text, OLD_YAML, NEW_SCENARIOS).map((b) => b.id);
  if (!stampHolds(text)) observed.push('T1');
  const declared = [...m.broken].sort();
  observed.sort();
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, why: m.why, broken: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH' });
  console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
  console.log(`          declared: [${declared.join(', ')}]   observed: [${observed.join(', ')}]`);
}

const total = rows.length;
const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants, ${total - MUTANTS.length} control); ${allIds.length} scenarios per control; anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, rows }, null, 2)}\n`);
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
