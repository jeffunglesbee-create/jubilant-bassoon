#!/usr/bin/env node
// Proof for .github/workflows/openf1-live-measure.yml and for main() of scripts/openf1-live-measure.mjs (Rule 90, MUTATE-FIRST-A: a check that has only ever passed has proven nothing).
//
//   TZ=Pacific/Kiritimati node outbox/openf1-live-measure-workflow-proof-2026-12-04.mjs     (from the repo root; needs git and bash, NO network)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// What it runs. The workflow's own text is read back and its pieces are run for real: the "Commit results" and "Artifact stamp" steps against real git (a bare remote, a SHALLOW runner clone
// as actions/checkout makes, an interleaving commit), the "Sample" step's own command line against the script with the vendor's fetch replaced by a scripted one (so nothing here can reach
// api.openf1.org, even when a mutant defeats the day guard), and the schedule table, the guard dates and the file names are checked statically. Every mutant is the real text with ONE
// anchored edit. The harness ABORTS (it does not report) unless every anchor occurs exactly once, the edit changed the text, and the control behaves as declared.
//
// Checks (S = a step run for real, T = the stamp, C = the workflow text):
//   S2  Commit results, a file the base ALREADY HAS, modified by the runner and by another run's commit -> a conflicted rebase (modify/modify): exit 1, the runner's file is not on the remote, and
//       the output carries the two lines of the original failure (layer-suites-probe run 47243030377), so it is that failure and not a lookalike
//   S2b the same collision for a NEW file, which is the shape of this workflow's own samples: the base does not have the name, the runner's untracked sample and another run's commit both add it
//       (add/add): exit 1, nothing of the runner's on the remote, "CONFLICT (add/add)" and the "unmerged files" line in the output (added after the first run, see FIRST RUN below)
//   S3  Commit results, another run's file with a DIFFERENT name landed first -> exit 0, the runner's file is on the remote byte for byte, and "coverage: 1 of 1 ..."
//   S4  Commit results, the remote refuses every push -> exit 1, nothing landed
//   S6  Commit results, nothing written (a day that is not listed) -> exit 0 and "Nothing to commit"
//   T1  Artifact stamp for (run 111, attempt 1), (111, 2), (112, 1) -> three stamps of the form YYYY-MM-DDTHHMMZ-<run>-<attempt>, each on today's UTC date, all different
//   S9  the Sample step's command line on an unlisted day (--now 2026-12-09T10:00Z) -> exit 0, "asked 0 requests", no file
//   S10 the same line on a listed day inside Practice 1 (--now 2026-12-04T09:52Z), the vendor stubbed -> exit 0, a file at the step's own --json-out path with five requests in order,
//       phase running / Practice 1, complete true, clockOverridden true, the position request recorded as the 401 the stub gave
//   S11 the same, the position request throws -> exit 2, the file is still written, complete false, position responded false with the error, the other four responded
//   C1  the schedule read back, one row per entry through the script's own phaseOf, equals the 17 rows declared below
//   C2  the dates of the schedule = the dates the Sample step is given = the dates of the five reference sessions
//   C3  all five phases occur, and every reference session has a sample while it RUNS
//   C4  entries are at least 15 minutes apart and none is on minute 0 or 30
//   C5  the Sample step's output path is matched by the summary step's glob, and the glob matches none of the names this work already wrote to outbox/ (the first design's glob did)
//   C6  the Commit results step and the summary step both run `if: always()` (a sample that came back incomplete must still be committed)
//
// DECLARED BEFORE THE FIRST RUN, from the mechanism. "Broken" = the check's declared outcome did not hold. Slow checks (S10, S11: the script's own 1.1 s pacing, ~4.4 s each) are
// evaluated only for mutants whose edit lies in the Sample step or the script, which is stated in each row; everything else is evaluated for every mutant.
//   G1  the landing check is the old ancestry guard                 -> after a conflicted rebase HEAD is the upstream tip, an ancestor by definition: S2 and S2b exit 0; S3 has no coverage line: [S2, S2b, S3]
//   G2  no landing check at all                                     -> S2, S2b and S4 exit 0 with nothing landed; S3 has no coverage line: [S2, S2b, S3, S4]
//   G3  the byte comparison always succeeds                         -> in S2 and S2b the other run's file is on origin/main, so it counts as landed: [S2, S2b]
//   G4  the byte comparison always fails                            -> S3 lands the file and reports 0 of 1: [S3]
//   G6  the file list is recorded empty                             -> S3 reports 0 of 0 and the `total > 0` clause makes that a failure: [S3]
//   G7  the file list is empty AND the `total > 0` clause is gone   -> 0 of 0 reads as landed: S2, S2b and S4 exit 0, S3 says 0 of 0: [S2, S2b, S3, S4]
//   G11 the attempt is dropped from the stamp                       -> (111,1) and (111,2) collide: [T1]
//   G12 the run id is dropped from the stamp                        -> (111,1) and (112,1) collide: [T1]
//   G14 `git add --all` becomes `git add -u`                        -> a NEW, untracked sample is never staged: "Nothing to commit": S2b and S4 exit 0, S3 lands nothing: [S2b, S3, S4]
//                                                                      (S2 is NOT in the set: its file is already tracked in the base, so `-u` stages it; first declared wrongly, see FIRST RUN)
//   G16 the loop pushes without pulling                             -> in S3 the push is rejected as non-fast-forward; in S2 and S2b the conflict lines never appear: [S2, S2b, S3]
//   W1  the 09:07 entry moves to 10:07                              -> it reads running, not lead-in: [C1]
//   W2  the 09:52 entry is duplicated                               -> 18 rows, two at one instant: [C1, C4]
//   W3  the last entry is removed                                   -> 16 rows: [C1]
//   W4  the Race's running entry (13:52 on 12-06) is removed        -> 16 rows and the Race is never sampled while it runs: [C1, C3]
//   W5  the guard dates lose 2026-12-06                             -> the schedule has a day the guard refuses: [C2]
//   W6  the last entry moves to 12-07                               -> a different row, and a schedule date the guard does not list: [C1, C2]
//   W7  the 09:07 entry moves to 09:00                              -> a different instant, and minute 0: [C1, C4]
//   W8  the summary glob is outbox/openf1-live-*.json               -> it matches the first run's mutation results: [C5]
//   W9  the Sample step writes outbox/openf1-live-measure-<stamp>    -> the summary glob no longer matches what is written: [C5]
//   W10 the Commit results step loses `if: always()`                -> [C6]
//   W11 the summary step loses `if: always()`                       -> [C6]
//   X1  main() exits 0 whatever the sample's completeness           -> S11 expects exit 2: [S11]
//   X2  main() never writes the --json-out file                     -> S10 and S11 read no file: [S10, S11]
//   X3  the artifact says complete: true regardless                 -> S11 expects false (and the exit code, derived from it, is 0): [S11]
//   X4  the artifact carries phase: null                            -> summaryRows reads phase.phase and throws before anything is written: [S10, S11]
//
// FIRST RUN, 2026-12-04 (kept: outbox/openf1-live-measure-workflow-proof-firstrun-2026-12-04.{txt,json}): 25 of 26 behaved as declared. G14 did not break S2, and S2 had been declared broken.
// Not a hole in S3 and S4, which caught it: S2's file is one the base already has, so `git add -u` stages the runner's modification of it and the step goes on to the conflict. The harness
// had no scenario for the collision of a NEW file, which is what this workflow writes. Checked by a command that shares nothing with this harness
// (outbox/openf1-live-measure-g14-confirm-2026-12-04.sh, output in outbox/openf1-live-measure-g14-confirm-result-2026-12-04.txt): in a base that has D1 and not D2, `git add -u` stages D1 only and
// `git add --all` stages D1 and D2. S2b was added to cover that shape, its expectations were written (above) before it was first run, and G1, G2, G3, G7, G14 and G16 now list it. The sets above are
// the corrected ones; the result files are from the rerun with them.
//
// NOT covered, stated so the gap is not inferred away (Rule 91): GitHub's own scheduler (whether it fires these entries, and how late: the script classifies the moment it ACTUALLY ran,
// so a late run is a different phase, not a wrong one); the real vendor; the two `git config` lines and `git status --short`; the wording of FAIL messages beyond what S2 and S3 assert;
// the --summarize reader's file handling (the self-test of the script covers summaryRows); and a runner whose git differs from the one this runs on.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const REPO = process.cwd();
const WORKFLOW = '.github/workflows/openf1-live-measure.yml';
const SCRIPT = 'scripts/openf1-live-measure.mjs';
const OUT = process.env.OUT ? process.env.OUT : null;
const abort = (msg) => { console.error(`ABORT: ${msg}`); process.exit(2); };
const { REFERENCE_SESSIONS, phaseOf } = await import(pathToFileURL(path.join(REPO, SCRIPT)).href);

const SAMPLE_STEP = 'Sample - five paced requests to api.openf1.org, no key';
const SUMMARY_STEP = 'Every sample taken so far, one line per request';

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

// ---- the schedule, read back --------------------------------------------------------------------------------------------------------------------------------------------
const cronEntries = (yaml) => yaml.split('\n').map((l) => /^ {4}- cron: '([^']+)'$/.exec(l)).filter((m) => m !== null).map((m) => m[1]);
const cronInstant = (c) => {
  const f = c.split(' ');
  if (f.length !== 5 || f[4] !== '*' || f[3] !== '12' || !f.slice(0, 3).every((x) => /^\d+$/.test(x))) return null;
  return Date.UTC(2026, 11, Number(f[2]), Number(f[1]), Number(f[0]));
};
const instants = (yaml) => cronEntries(yaml).map(cronInstant);
const iso16 = (ms) => `${new Date(ms).toISOString().slice(0, 16)}Z`;
const tableOf = (yaml) => instants(yaml).filter((x) => x !== null).sort((a, b) => a - b).map((ms) => { const p = phaseOf(ms, REFERENCE_SESSIONS); return `${iso16(ms)} ${p.phase} ${p.session.session_name}`; });
const DECLARED = [
  '2026-12-04T08:52Z outside-before Practice 1', '2026-12-04T09:07Z lead-in Practice 1', '2026-12-04T09:52Z running Practice 1', '2026-12-04T10:37Z lead-out Practice 1',
  '2026-12-04T11:07Z outside-after Practice 1', '2026-12-04T12:37Z lead-in Practice 2', '2026-12-04T13:22Z running Practice 2', '2026-12-04T14:07Z lead-out Practice 2',
  '2026-12-05T10:07Z lead-in Practice 3', '2026-12-05T10:52Z running Practice 3', '2026-12-05T11:37Z lead-out Practice 3',
  '2026-12-05T13:37Z lead-in Qualifying', '2026-12-05T14:22Z running Qualifying', '2026-12-05T15:07Z lead-out Qualifying',
  '2026-12-06T12:37Z lead-in Race', '2026-12-06T13:52Z running Race', '2026-12-06T15:07Z lead-out Race',
];
const uniqSorted = (a) => [...new Set(a)].sort();
const guardDates = (yaml) => {
  const m = /--only-on=([0-9,-]+)/.exec(stepScript(yaml, SAMPLE_STEP));
  if (m === null) return null;
  return m[1].split(',');
};
const PHASES = ['outside-before', 'lead-in', 'running', 'lead-out', 'outside-after'];
const globRe = (g) => new RegExp(`^${g.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);
const EARLIER_NAMES = [
  'outbox/openf1-live-measure-mutation-result-2026-12-04.json', 'outbox/openf1-live-measure-mutation-firstrun-2026-12-04.json',
  'outbox/openf1-live-measure-p31-confirm-result-2026-12-04.txt', 'outbox/openf1-live-measure-mutation-2026-12-04.mjs',
];
const C = {
  C1: (y) => JSON.stringify(tableOf(y)) === JSON.stringify(DECLARED) && instants(y).every((x) => x !== null),
  C2: (y) => {
    const g = guardDates(y);
    if (g === null) return false;
    const cronDates = uniqSorted(instants(y).filter((x) => x !== null).map((ms) => new Date(ms).toISOString().slice(0, 10)));
    const refDates = uniqSorted(REFERENCE_SESSIONS.map((s) => s.date_start.slice(0, 10)));
    return JSON.stringify(uniqSorted(g)) === JSON.stringify(cronDates) && JSON.stringify(cronDates) === JSON.stringify(refDates);
  },
  C3: (y) => {
    const rows = instants(y).filter((x) => x !== null).map((ms) => phaseOf(ms, REFERENCE_SESSIONS));
    const phases = new Set(rows.map((r) => r.phase));
    const runningNames = new Set(rows.filter((r) => r.phase === 'running').map((r) => r.session.session_name));
    return PHASES.every((p) => phases.has(p)) && REFERENCE_SESSIONS.every((s) => runningNames.has(s.session_name));
  },
  C4: (y) => {
    const xs = instants(y).filter((x) => x !== null).sort((a, b) => a - b);
    const gapsOk = xs.every((x, i) => i === 0 || x - xs[i - 1] >= 15 * 60000);
    const minutesOk = xs.every((x) => { const m = new Date(x).getUTCMinutes(); return m !== 0 && m !== 30; });
    return xs.length > 0 && gapsOk && minutesOk;
  },
  C5: (y) => {
    const out = /--json-out "([^"]+)"/.exec(stepScript(y, SAMPLE_STEP));
    const glob = /files=\(([^)\s]+)\)/.exec(stepScript(y, SUMMARY_STEP));
    if (out === null || glob === null) return false;
    const re = globRe(glob[1]);
    const sample = out[1].replace('${STAMP}', '2026-12-04T0852Z-123-1');
    return re.test(sample) && EARLIER_NAMES.every((n) => !re.test(n)) && fs.readdirSync(path.join(REPO, 'outbox')).filter((n) => re.test(`outbox/${n}`)).every((n) => /^openf1-live-sample-\d{4}-\d{2}-\d{2}T\d{4}Z-\d+-\d+\.json$/.test(n));
  },
  C6: (y) => y.includes(`      - name: Commit results\n        if: always()\n`) && y.includes(`      - name: ${SUMMARY_STEP}\n        if: always()\n`),
};

// ---- a real git world for one scenario ----------------------------------------------------------------------------------------------------------------------------------
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'openf1-workflow-proof-'));
const BIN = path.join(TMP, 'bin');
fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'sleep'), '#!/bin/sh\nexit 0\n'); // the step sleeps 5 + 10 + 15 s between failed attempts; the harness does not wait for them
fs.chmodSync(path.join(BIN, 'sleep'), 0o755);
// GIT_CONFIG_GLOBAL and _SYSTEM point at nothing: a runner has no signing program or hooks path in its global git config, and the machine this runs on may (commit.gpgsign).
const GIT_ENV = { GIT_AUTHOR_NAME: 'proof', GIT_AUTHOR_EMAIL: 'proof@example.invalid', GIT_COMMITTER_NAME: 'proof', GIT_COMMITTER_EMAIL: 'proof@example.invalid', GIT_TERMINAL_PROMPT: '0',
  GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, args) => spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...GIT_ENV } });
const must = (r, what) => { if (r.status !== 0) abort(`setup: ${what}: ${String(r.stderr).split('\n')[0]}`); return r; };
const sampleFile = (stamp) => `outbox/openf1-live-sample-${stamp}.json`;

// seedStamp: the sample an earlier run left in the base. runnerStamp: the name this run writes. otherStamp: another run's file that lands AFTER the runner was checked out (null: nobody lands
// anything). rejectPushes: the remote refuses every push. runnerWrites: false leaves the runner's tree as checked out. The runner clone is SHALLOW (depth 1), as actions/checkout makes it.
function world({ seedStamp, runnerStamp, otherStamp, rejectPushes, runnerWrites }) {
  const root = fs.mkdtempSync(path.join(TMP, 'w-'));
  const remote = path.join(root, 'remote.git');
  must(git(root, ['init', '-q', '--bare', '-b', 'main', remote]), 'init bare');
  const seed = path.join(root, 'seed');
  must(git(root, ['clone', '-q', remote, seed]), 'clone seed');
  fs.mkdirSync(path.join(seed, 'outbox'), { recursive: true });
  fs.writeFileSync(path.join(seed, 'package.json'), '{"name":"x"}\n');
  fs.writeFileSync(path.join(seed, sampleFile(seedStamp)), '{"probe":"openf1-live-measure","run":"seed"}\n');
  must(git(seed, ['add', '-A']), 'add base');
  must(git(seed, ['commit', '-q', '-m', 'base']), 'commit base');
  must(git(seed, ['push', '-q', 'origin', 'HEAD:main']), 'push base');
  const runner = path.join(root, 'runner');
  must(git(root, ['clone', '-q', '--depth', '1', '-b', 'main', `file://${remote}`, runner]), 'clone runner (depth 1)');
  if (git(runner, ['rev-parse', '--is-shallow-repository']).stdout.trim() !== 'true') abort('setup: the runner clone is not shallow');
  if (runnerWrites) fs.writeFileSync(path.join(runner, sampleFile(runnerStamp)), '{"probe":"openf1-live-measure","run":"runner"}\n');
  if (otherStamp !== null) {
    fs.writeFileSync(path.join(seed, sampleFile(otherStamp)), '{"probe":"openf1-live-measure","run":"other"}\n');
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

const runStep = (script, w) => {
  const runnerTemp = fs.mkdtempSync(path.join(w.root, 'tmp-'));
  return spawnSync('bash', ['-e', '-c', script], {
    cwd: w.runner, encoding: 'utf8', timeout: 120000,
    env: { ...process.env, ...GIT_ENV, PATH: `${BIN}:${process.env.PATH}`, RUNNER_TEMP: runnerTemp },
  });
};
const landedOnRemote = (w, runnerStamp) => {
  const r = git(w.root, ['--git-dir', w.remote, 'show', `main:${sampleFile(runnerStamp)}`]);
  return r.status === 0 && r.stdout.includes('"run":"runner"') ? 1 : 0;
};

// The two lines of layer-suites-probe run 47243030377's own log (job 144740542064, 2026-12-04): the conflict, and "unmerged files" on the attempts after it.
const CONFLICT_SIGNATURE = ['CONFLICT (content): Merge conflict in outbox/', 'Pulling is not possible because you have unmerged files'];
const ADD_ADD_SIGNATURE = ['CONFLICT (add/add): Merge conflict in outbox/', 'Pulling is not possible because you have unmerged files'];
const SCEN = {
  S2: { world: { seedStamp: 'D1', runnerStamp: 'D1', otherStamp: 'D1', rejectPushes: false, runnerWrites: true }, exit: 1, landed: 0, signature: CONFLICT_SIGNATURE },
  S2b: { world: { seedStamp: 'D0', runnerStamp: 'D1', otherStamp: 'D1', rejectPushes: false, runnerWrites: true }, exit: 1, landed: 0, signature: ADD_ADD_SIGNATURE },
  S3: { world: { seedStamp: 'D0', runnerStamp: 'D2', otherStamp: 'D1', rejectPushes: false, runnerWrites: true }, exit: 0, landed: 1, coverage: 'coverage: 1 of 1 artifact files are on origin/main byte for byte' },
  S4: { world: { seedStamp: 'D0', runnerStamp: 'D2', otherStamp: null, rejectPushes: true, runnerWrites: true }, exit: 1, landed: 0 },
  S6: { world: { seedStamp: 'D0', runnerStamp: 'D0', otherStamp: null, rejectPushes: false, runnerWrites: false }, exit: 0, landed: 0, nothing: true },
};
const brokenCommitScenarios = (yaml) => {
  const out = [];
  const script = stepScript(yaml, 'Commit results');
  for (const id of Object.keys(SCEN)) {
    const s = SCEN[id];
    const w = world(s.world);
    const r = runStep(script, w);
    const text = `${r.stdout}${r.stderr}`;
    const landed = landedOnRemote(w, s.world.runnerStamp);
    const held = r.status === s.exit && landed === s.landed
      && (s.signature === undefined || s.signature.every((x) => text.includes(x)))
      && (s.coverage === undefined || text.includes(s.coverage))
      && (s.nothing !== true || text.includes('Nothing to commit'));
    if (!held) out.push(id);
  }
  return out;
};

// T1: three (run, attempt) pairs must give three different stamps of the declared form, each on today's UTC date.
const stampHolds = (yaml) => {
  const script = stepScript(yaml, 'Artifact stamp');
  const today = new Date().toISOString().slice(0, 10);
  const stamps = [['111', '1'], ['111', '2'], ['112', '1']].map(([id, attempt]) => {
    const envFile = path.join(TMP, `github-env-${id}-${attempt}`);
    fs.writeFileSync(envFile, '');
    const r = spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { ...process.env, GITHUB_ENV: envFile, GITHUB_RUN_ID: id, GITHUB_RUN_ATTEMPT: attempt } });
    const line = fs.readFileSync(envFile, 'utf8').split('\n').find((l) => l.startsWith('STAMP='));
    return r.status === 0 && line !== undefined ? line.slice('STAMP='.length) : null;
  });
  return stamps.every((s) => s !== null && s.startsWith(today) && /^\d{4}-\d{2}-\d{2}T\d{4}Z-\d+-\d+$/.test(s)) && new Set(stamps).size === 3;
};

// ---- the Sample step's own command line, run against the script with the vendor stubbed -------------------------------------------------------------------------------
const STUB = path.join(TMP, 'stub-fetch.mjs');
fs.writeFileSync(STUB, [
  "const mode = process.env.STUB_MODE;",
  "const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });",
  "globalThis.fetch = async (url) => {",
  "  const u = String(url);",
  "  if (mode === 'throw-position' && u.includes('/position?')) throw new TypeError('fetch failed');",
  "  if (u.includes('/sessions?session_key=latest')) return json([{ session_key: 11429, session_name: 'Practice 1', date_start: '2026-12-04T09:30:00+00:00', date_end: '2026-12-04T10:30:00+00:00' }], 200);",
  "  if (u.includes('/sessions?date_start')) return json([], 200);",
  "  if (u.includes('/drivers?')) return json([], 200);",
  "  if (u.includes('/position?')) return json({ detail: 'Real-time data requires a paid subscription' }, 401);",
  "  if (u.includes('/race_control?')) return json([], 200);",
  "  return new Response('unscripted request', { status: 599 });",
  "};",
].join('\n'));
const runSample = (scriptText, yaml, nowIso, stubMode) => {
  const dir = fs.mkdtempSync(path.join(TMP, 's-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.writeFileSync(path.join(dir, 'scripts', 'openf1-live-measure.mjs'), scriptText);
  const step = stepScript(yaml, SAMPLE_STEP).trim();
  const out = /--json-out "([^"]+)"/.exec(step);
  if (out === null) abort('the Sample step has no --json-out "<path>"');
  const r = spawnSync('bash', ['-e', '-c', `${step} --now ${nowIso}`], {
    cwd: dir, encoding: 'utf8', timeout: 60000,
    env: { ...process.env, STAMP: 'T', STUB_MODE: stubMode, NODE_OPTIONS: `--import=${STUB}` },
  });
  const file = path.join(dir, out[1].replace('${STAMP}', 'T'));
  let artifact = null;
  if (fs.existsSync(file)) { try { artifact = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { artifact = { parseError: String(e.message).slice(0, 80) }; } }
  return { status: r.status, text: `${r.stdout}${r.stderr}`, artifact };
};
const IDS5 = 'sessions-latest,sessions-window,drivers-latest,position-latest,race-control-latest';
const sampleChecks = (scriptText, yaml, slow) => {
  const broken = [];
  const s9 = runSample(scriptText, yaml, '2026-12-09T10:00:00Z', 'ok');
  if (!(s9.status === 0 && s9.text.includes('asked 0 requests') && s9.artifact === null)) broken.push('S9');
  if (!slow) return broken;
  const s10 = runSample(scriptText, yaml, '2026-12-04T09:52:00Z', 'ok');
  const a = s10.artifact;
  const ok10 = s10.status === 0 && a !== null && a.probe === 'openf1-live-measure' && a.complete === true && a.clockOverridden === true && a.queriedAtUtc === '2026-12-04T09:52:00.000Z'
    && a.phase !== null && a.phase.phase === 'running' && a.phase.session.session_name === 'Practice 1' && Array.isArray(a.requests) && a.requests.map((r) => r.id).join() === IDS5
    && a.requests[3].status === 401 && a.requests[3].responded === true;
  if (!ok10) broken.push('S10');
  const s11 = runSample(scriptText, yaml, '2026-12-04T09:52:00Z', 'throw-position');
  const b = s11.artifact;
  const ok11 = s11.status === 2 && b !== null && b.complete === false && Array.isArray(b.requests) && b.requests.length === 5 && b.requests[3].responded === false && b.requests[3].error === 'fetch failed'
    && b.requests.filter((r) => r.responded).length === 4;
  if (!ok11) broken.push('S11');
  return broken;
};

const NEW_YAML = fs.readFileSync(path.join(REPO, WORKFLOW), 'utf8');
const REAL_SCRIPT = fs.readFileSync(path.join(REPO, SCRIPT), 'utf8');

// every check on one (workflow text, script text) pair; returns the ids whose declared outcome did not hold
function brokenAll(yaml, scriptText, slow) {
  const out = [];
  for (const id of Object.keys(C)) if (!C[id](yaml)) out.push(id);
  out.push(...brokenCommitScenarios(yaml));
  if (!stampHolds(yaml)) out.push('T1');
  out.push(...sampleChecks(scriptText, yaml, slow));
  return out.sort();
}
const ALL_IDS = [...Object.keys(C), ...Object.keys(SCEN), 'T1', 'S9', 'S10', 'S11'].sort();

// ---- anchors (the workflow's and the script's own text, copied exactly) -------------------------------------------------------------------------------------------------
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
const cron = (c) => `    - cron: '${c}'\n`;
const ALWAYS_COMMIT = '      - name: Commit results\n        if: always()\n';
const ALWAYS_SUMMARY = `      - name: ${SUMMARY_STEP}\n        if: always()\n`;

const MUTANTS = [
  { id: 'G1', why: 'the landing check is the old ancestry guard', file: 'yaml', slow: false, edits: () => [[landingBlock(NEW_YAML), OLD_GUARD]], broken: ['S2', 'S2b', 'S3'] },
  { id: 'G2', why: 'no landing check at all', file: 'yaml', slow: false, edits: () => [[landingBlock(NEW_YAML), '']], broken: ['S2', 'S2b', 'S3', 'S4'] },
  { id: 'G3', why: 'the byte comparison always succeeds', file: 'yaml', slow: false, edits: () => [[A_CMP, ' | true; then']], broken: ['S2', 'S2b'] },
  { id: 'G4', why: 'the byte comparison always fails', file: 'yaml', slow: false, edits: () => [[A_CMP, ' | false; then']], broken: ['S3'] },
  { id: 'G6', why: 'the file list is recorded empty', file: 'yaml', slow: false, edits: () => [[A_LIST, '          : > "$RUNNER_TEMP/probe-artifacts.txt"\n']], broken: ['S3'] },
  { id: 'G7', why: 'the file list is empty and the total > 0 clause is gone', file: 'yaml', slow: false,
    edits: () => [[A_LIST, '          : > "$RUNNER_TEMP/probe-artifacts.txt"\n'], [A_TOTAL, '[ "$landed" -eq "$total" ]']], broken: ['S2', 'S2b', 'S3', 'S4'] },
  { id: 'G11', why: 'the attempt is dropped from the stamp', file: 'yaml', slow: false, edits: () => [[A_ATTEMPT, '" >> "$GITHUB_ENV"']], broken: ['T1'] },
  { id: 'G12', why: 'the run id is dropped from the stamp', file: 'yaml', slow: false, edits: () => [[A_RUNID, ')-${GITHUB_RUN_ATTEMPT}']], broken: ['T1'] },
  { id: 'G14', why: 'git add --all becomes git add -u', file: 'yaml', slow: false, edits: () => [['          git add --all -- outbox\n', '          git add -u -- outbox\n']], broken: ['S2b', 'S3', 'S4'] },
  { id: 'G16', why: 'the loop pushes without pulling', file: 'yaml', slow: false, edits: () => [['git pull --rebase --autostash origin main && git push origin main && break', 'git push origin main && break']], broken: ['S2', 'S2b', 'S3'] },
  { id: 'W1', why: 'the 09:07 entry moves to 10:07', file: 'yaml', slow: false, edits: () => [[cron('7 9 4 12 *'), cron('7 10 4 12 *')]], broken: ['C1'] },
  { id: 'W2', why: 'the 09:52 entry is duplicated', file: 'yaml', slow: false, edits: () => [[cron('52 9 4 12 *'), `${cron('52 9 4 12 *')}${cron('52 9 4 12 *')}`]], broken: ['C1', 'C4'] },
  { id: 'W3', why: 'the last entry is removed', file: 'yaml', slow: false, edits: () => [[cron('7 15 6 12 *'), '']], broken: ['C1'] },
  { id: 'W4', why: "the Race's running entry is removed", file: 'yaml', slow: false, edits: () => [[cron('52 13 6 12 *'), '']], broken: ['C1', 'C3'] },
  { id: 'W5', why: 'the guard dates lose 2026-12-06', file: 'yaml', slow: true, edits: () => [['--only-on=2026-12-04,2026-12-05,2026-12-06', '--only-on=2026-12-04,2026-12-05']], broken: ['C2'] },
  { id: 'W6', why: 'the last entry moves to 12-07', file: 'yaml', slow: false, edits: () => [[cron('7 15 6 12 *'), cron('7 15 7 12 *')]], broken: ['C1', 'C2'] },
  { id: 'W7', why: 'the 09:07 entry moves to 09:00', file: 'yaml', slow: false, edits: () => [[cron('7 9 4 12 *'), cron('0 9 4 12 *')]], broken: ['C1', 'C4'] },
  { id: 'W8', why: 'the summary glob is outbox/openf1-live-*.json', file: 'yaml', slow: false, edits: () => [['files=(outbox/openf1-live-sample-*.json)', 'files=(outbox/openf1-live-*.json)']], broken: ['C5'] },
  { id: 'W9', why: 'the Sample step writes outbox/openf1-live-measure-<stamp>', file: 'yaml', slow: true,
    edits: () => [['--json-out "outbox/openf1-live-sample-${STAMP}.json"', '--json-out "outbox/openf1-live-measure-${STAMP}.json"']], broken: ['C5'] },
  { id: 'W10', why: 'the Commit results step loses if: always()', file: 'yaml', slow: false, edits: () => [[ALWAYS_COMMIT, '      - name: Commit results\n']], broken: ['C6'] },
  { id: 'W11', why: 'the summary step loses if: always()', file: 'yaml', slow: false, edits: () => [[ALWAYS_SUMMARY, `      - name: ${SUMMARY_STEP}\n`]], broken: ['C6'] },
  { id: 'X1', why: 'main() exits 0 whatever the sample\'s completeness', file: 'script', slow: true, edits: () => [['  return process.exit(result.complete ? 0 : 2);', '  return process.exit(0);']], broken: ['S11'] },
  { id: 'X2', why: 'main() never writes the --json-out file', file: 'script', slow: true, edits: () => [['if (out) { fs.mkdirSync(', 'if (false && out) { fs.mkdirSync(']], broken: ['S10', 'S11'] },
  { id: 'X3', why: 'the artifact says complete: true regardless', file: 'script', slow: true, edits: () => [['complete: completeOf(rows),', 'complete: true,']], broken: ['S11'] },
  { id: 'X4', why: 'the artifact carries phase: null', file: 'script', slow: true, edits: () => [['phase: ph, requests: rows,', 'phase: null, requests: rows,']], broken: ['S10', 'S11'] },
];

const count = (hay, needle) => hay.split(needle).length - 1;
const rows = [];
let asDeclared = 0;
let anchorsOk = 0;
let anchorsTotal = 0;

// ---- the control: the workflow and the script exactly as they are -------------------------------------------------------------------------------------------------------
const controlBroken = brokenAll(NEW_YAML, REAL_SCRIPT, true);
if (controlBroken.length > 0) {
  console.error(`ABORT: the control did not behave as declared; broken: [${controlBroken.join(', ')}]`);
  process.exit(2);
}
rows.push({ id: 'control', broken: [], observed: [], status: 'AS-DECLARED', evaluated: ALL_IDS.length });
asDeclared += 1;
console.log(`control   AS-DECLARED  ${ALL_IDS.length} of ${ALL_IDS.length} checks held: ${ALL_IDS.join(' ')}`);

for (const m of MUTANTS) {
  let yaml = NEW_YAML;
  let scriptText = REAL_SCRIPT;
  for (const [find, repl] of m.edits()) {
    anchorsTotal += 1;
    const target = m.file === 'script' ? scriptText : yaml;
    const n = count(target, find);
    if (n !== 1) abort(`${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`);
    const next = target.replace(find, () => repl);
    if (next === target) abort(`${m.id}: the edit changed nothing: ${JSON.stringify(find).slice(0, 110)}`);
    if (m.file === 'script') scriptText = next; else yaml = next;
    anchorsOk += 1;
  }
  // a mutant that no longer extracts into a runnable step is the harness's fault, not a result
  stepScript(yaml, 'Commit results');
  stepScript(yaml, 'Artifact stamp');
  stepScript(yaml, SAMPLE_STEP);
  stepScript(yaml, SUMMARY_STEP);
  const evaluated = m.slow ? ALL_IDS : ALL_IDS.filter((id) => id !== 'S10' && id !== 'S11');
  const observed = brokenAll(yaml, scriptText, m.slow);
  const declared = [...m.broken].sort();
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, why: m.why, broken: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH', evaluated: evaluated.length });
  console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}  (${evaluated.length} of ${ALL_IDS.length} checks evaluated)`);
  console.log(`          declared: [${declared.join(', ')}]   observed: [${observed.join(', ')}]`);
}

const total = rows.length;
const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants, 1 control); ${ALL_IDS.length} checks per control, S10 and S11 evaluated only for the ${MUTANTS.filter((m) => m.slow).length} mutants that touch the Sample step or the script; anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared; the runner clone in every commit-step check is shallow (depth 1); the vendor is stubbed in every run of the script`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', coverage: line, rows }, null, 2)}\n`);
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
