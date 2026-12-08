#!/usr/bin/env node
// Census of the Desktop Safari Viewport Audit's matrix legs: which legs never got a runner.
//
// WHY THIS EXISTS (2026-12-08). The audit's run went red on push 55d8c0e0a (run 47889076377) with D1
// green and D3 `cancelled`, no runner name, zero steps. A single red run says nothing about how often
// that happens, and the audit's summary job prints nothing about a leg that has no artifact, so the
// only way to see it is the jobs API. This reads the jobs API for every run since a date and prints
// the denominator in the same breath as the count (Rule 91).
//
//   node outbox/safari-audit-runner-census-2026-12-08.mjs [YYYY-MM-DD] [--until=ISO-8601] [--all-mutants] [--json-out=FILE]
//
// Read-only: `gh api` GETs. The default date is 2026-12-03 (the first day the audit's assertions ran
// again; see outbox/cc-session-2026-12-03-safari-audit.md). The six CONTROL runs below are runs of
// 2026-12-07, so a start date after that fails the controls on purpose. Runs keep arriving (every push that
// touches a non-docs path starts one), so the numbers in docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md are
// read with --until=2026-12-08T14:20:00Z: the same 77 runs on any later day.
//
// A "no-runner leg" is a COMPLETED matrix leg whose job has no runner name AND zero steps: no step ran, so no
// assertion ran. A leg still queued or running also has no runner and no steps, and is not judged (see `legs`
// below). The predicate is the thing under test (Rule 90).
//
// DECLARED BEFORE THE FIRST RUN (this is the check the mutants must be unable to pass):
//   controls (runs read by hand on 2026-12-07 from the jobs API):
//     47889076377 -> 1 no-runner leg (D3)   47859318506 -> 1 (D1)   47840938612 -> 1 (D1)
//     47854558913 -> 0                      47844975779 -> 0        47838564909 -> 0
//   mutants of the predicate (--all-mutants), each judged on the controls AND on the full data:
//     M-INVERT          runner present and zero steps         -> CAUGHT
//     M-NEVER           always false                          -> CAUGHT
//     M-CANCELLED-ONLY  any cancelled leg                     -> EQUIVALENT on this data
//     M-RUNNER-ONLY     no runner name, steps ignored         -> EQUIVALENT on this data
//     M-STEPS-ONLY      zero steps, runner ignored            -> EQUIVALENT on this data
//   An EQUIVALENT verdict is only given when the mutant flags exactly the legs the shipped predicate
//   flags; it says the data cannot tell them apart, not that they are the same predicate. A leg
//   cancelled mid-run (a runner and steps) would separate them, and none has occurred yet.
//
// THE INDEPENDENT SIGNAL (added the same day, before the 142 legs that ran were read). The predicate above is
// built from two fields of the job. GitHub also writes a check-run annotation on a job it could not place:
//   "The job was not acquired by Runner of type hosted even after multiple attempts"
// The 12 no-runner legs were read by hand first (a scratch probe: 12 of 12 carry it). DECLARED before the other 142
// were read: 0 of 142 carry it, so the set of legs with the annotation EQUALS the set the predicate flags. Mutants
// of the annotation test (--all-mutants):
//     A-INVERT   annotation absent                          -> CAUGHT
//     A-NEVER    always false                               -> CAUGHT
//     A-LOOSE    /not acquired/ (the text cut short)        -> EQUIVALENT on this data

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const REPO = 'jeffunglesbee-create/jubilant-bassoon';
const WORKFLOW = 'desktop-safari-audit.yml';
const CONTROLS = { 47889076377: 1, 47859318506: 1, 47840938612: 1, 47854558913: 0, 47844975779: 0, 47838564909: 0 };
const TIMEOUT_MARK_S = 902; // the job's timeout-minutes: 15, plus the 1 to 2 s the API shows

const PREDICATES = {
  shipped: (j) => !j.runner_name && j.steps.length === 0,
  'M-INVERT': (j) => Boolean(j.runner_name) && j.steps.length === 0,
  'M-NEVER': () => false,
  'M-CANCELLED-ONLY': (j) => j.conclusion === 'cancelled',
  'M-RUNNER-ONLY': (j) => !j.runner_name,
  'M-STEPS-ONLY': (j) => j.steps.length === 0,
};
const DECLARED = { 'M-INVERT': 'CAUGHT', 'M-NEVER': 'CAUGHT', 'M-CANCELLED-ONLY': 'EQUIVALENT', 'M-RUNNER-ONLY': 'EQUIVALENT', 'M-STEPS-ONLY': 'EQUIVALENT' };

const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function gh(path, ...extra) {
  let last = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const text = execFileSync('gh', ['api', '--method', 'GET', path, ...extra], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
      return JSON.parse(text);
    } catch (e) {
      last = e;
      sleepSync(1500 * attempt); // a GitHub 5xx on one job read ended the first attempt of this census
    }
  }
  throw new Error(`gh api ${path} failed 4 times: ${String(last.stderr ?? last.message).slice(0, 200)}`);
}

const args = process.argv.slice(2);
const since = args.find((a) => /^\d{4}-\d\d-\d\d$/.test(a)) ?? '2026-12-03';
const allMutants = args.includes('--all-mutants');
const jsonOutArg = args.find((a) => a.startsWith('--json-out='));

const untilArg = args.find((a) => a.startsWith('--until='));
const until = untilArg ? untilArg.slice('--until='.length) : null;
const created = until === null ? `>=${since}` : `${since}..${until}`;
const list = gh(`repos/${REPO}/actions/workflows/${WORKFLOW}/runs`, '-f', 'per_page=100', '-f', `created=${created}`);
const runs = list.workflow_runs;
if (list.total_count > runs.length) {
  console.error(`TRUNCATED: ${runs.length} of ${list.total_count} runs; this census does not page`);
  process.exit(2);
}

const allLegs = [];
for (const r of runs) {
  const jobs = gh(`repos/${REPO}/actions/runs/${r.id}/jobs`, '-f', 'per_page=100').jobs.filter((j) => j.name.startsWith('desktop-safari ('));
  for (const j of jobs) {
    const leg = j.name.match(/\((D\d)/);
    allLegs.push({
      run: r.id, head: r.head_sha.slice(0, 9), event: r.event, runConclusion: r.conclusion, created: r.created_at,
      jobId: j.id, leg: leg ? leg[1] : '?', job: j, conclusion: j.conclusion, hasRunner: Boolean(j.runner_name), steps: j.steps.length,
      durS: (Date.parse(j.completed_at) - Date.parse(j.started_at)) / 1000,
      waitS: j.runner_name ? (Date.parse(j.started_at) - Date.parse(r.run_started_at)) / 1000 : null,
    });
  }
}
// A queued or running leg has no runner and no steps YET. The first run of this census (2026-12-08, 14:38Z) read three
// runs a push of that hour had just started and flagged 4 such legs as "never got a runner": 16 against the 12 that
// were declared, and the declared-equivalent mutant M-CANCELLED-ONLY stopped being equivalent, which is how it showed.
// Only a COMPLETED job can have failed to get a runner, so only completed legs are judged; the rest are counted and
// left out of every number below.
const legs = allLegs.filter((x) => x.job.status === 'completed');
const unfinished = allLegs.length - legs.length;
const legsPerRun = new Map();
for (const x of allLegs) legsPerRun.set(x.run, legsPerRun.has(x.run) ? legsPerRun.get(x.run) + 1 : 1);
const runsNotTwoLegs = [...legsPerRun.values()].filter((n) => n !== 2).length;
const byRun = new Map();
for (const x of legs) { if (!byRun.has(x.run)) byRun.set(x.run, []); byRun.get(x.run).push(x); }

// Every judged leg's check-run annotations (a job id is a check-run id). One read per leg; none is skipped.
for (const x of legs) {
  const list = gh(`repos/${REPO}/check-runs/${x.jobId}/annotations`, '-f', 'per_page=100');
  x.ann = list.map((a) => {
    if (typeof a.message !== 'string') throw new Error(`an annotation on job ${x.jobId} has no message`);
    return a.message;
  });
}
const NOT_ACQUIRED = /not acquired by Runner of type hosted/i;
const CAPACITY = /capacity constraints/i;
const ANNOTATION_TESTS = {
  shipped: (x) => x.ann.some((m) => NOT_ACQUIRED.test(m)),
  'A-INVERT': (x) => !x.ann.some((m) => NOT_ACQUIRED.test(m)),
  'A-NEVER': () => false,
  'A-LOOSE': (x) => x.ann.some((m) => /not acquired/i.test(m)),
};
const ANNOTATION_DECLARED = { 'A-INVERT': 'CAUGHT', 'A-NEVER': 'CAUGHT', 'A-LOOSE': 'EQUIVALENT' };

function judgeControls(pred) {
  const lines = [];
  let hits = 0;
  for (const [id, want] of Object.entries(CONTROLS)) {
    const rows = byRun.get(Number(id));
    const got = rows ? rows.filter((x) => pred(x.job)).length : null;
    const hit = got === want;
    if (hit) hits += 1;
    lines.push(`control ${id}: declared ${want}, read ${got === null ? 'RUN NOT IN SET' : got} ${hit ? 'OK' : 'MISMATCH'}`);
  }
  return { hits, lines };
}
const flagged = (pred) => new Set(legs.filter((x) => pred(x.job)).map((x) => `${x.run}/${x.leg}`));
const fmt = (s) => `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s`;
const inc = (obj, key) => { obj[key] = Object.hasOwn(obj, key) ? obj[key] + 1 : 1; };

const out = [];
out.push(`read at: ${new Date().toISOString()}; runs created ${created}`);
out.push(`coverage: ${runs.length} runs read of ${list.total_count} listed since ${since}; ${allLegs.length} matrix legs read, ${legs.length} completed and judged, ${unfinished} not completed (queued or running) and left out of every count below; ${runsNotTwoLegs} runs without exactly 2 legs listed`);
const ctl = judgeControls(PREDICATES.shipped);
out.push(...ctl.lines);
const controlsOk = ctl.hits === Object.keys(CONTROLS).length;
out.push(controlsOk ? `controls: ${ctl.hits} of ${ctl.hits} as declared` : `controls: ${ctl.hits} of ${Object.keys(CONTROLS).length} as declared (MISMATCH)`);

const nr = legs.filter((x) => PREDICATES.shipped(x.job));
out.push(`legs with no runner and 0 steps: ${nr.length} of ${legs.length}; runs with at least one: ${new Set(nr.map((x) => x.run)).size} of ${runs.length}; runs with both legs: ${[...byRun.values()].filter((v) => v.filter((x) => PREDICATES.shipped(x.job)).length === 2).length}`);
out.push('no-runner legs (run, head, created UTC, event, leg, conclusion, duration | run conclusion):');
for (const x of [...nr].sort((a, b) => (a.created < b.created ? -1 : 1))) {
  const atMark = Math.abs(x.durS - TIMEOUT_MARK_S) <= 10;
  out.push(`  ${x.run} ${x.head} ${x.created.slice(5, 16)} ${x.event} ${x.leg} ${x.conclusion} ${fmt(x.durS)} ${atMark ? '(at the 15-minute mark)' : '(NOT at 15 minutes)'} | ${x.runConclusion}`);
}
const ran = legs.filter((x) => x.hasRunner);
const hist = {};
const bucket = (s) => (s < 60 ? '<1m' : s < 270 ? '1-4.5m' : s < 330 ? '~5m' : s < 570 ? '5.5-9.5m' : s < 630 ? '~10m' : s < 900 ? '10.5-15m' : '>=15m');
for (const x of ran) inc(hist, bucket(x.waitS));
out.push(`wait for a runner, legs that got one (${ran.length}): ${JSON.stringify(hist)}; max ${Math.max(...ran.map((x) => x.waitS)).toFixed(0)}s`);
out.push('legs that waited 15 minutes or more and then ran (the 15-minute timeout did not cancel them):');
for (const x of ran.filter((y) => y.waitS >= 900)) out.push(`  ${x.run} ${x.head} ${x.created.slice(5, 16)} ${x.leg} waited ${fmt(x.waitS)}, ran ${fmt(x.durS)}, ${x.conclusion}`);
const ranConc = {};
for (const x of ran) inc(ranConc, x.conclusion);
out.push(`legs that ran: ${ran.length}: conclusions ${JSON.stringify(ranConc)}`);
const cancelledWithRunner = legs.filter((x) => x.conclusion === 'cancelled' && !PREDICATES.shipped(x.job));
out.push(`cancelled legs that HAD a runner or steps: ${cancelledWithRunner.length}`);
const perDay = {};
for (const x of legs) {
  const d = x.created.slice(0, 10);
  if (!Object.hasOwn(perDay, d)) perDay[d] = { legs: 0, noRunner: 0 };
  perDay[d].legs += 1;
  if (PREDICATES.shipped(x.job)) perDay[d].noRunner += 1;
}
out.push('by UTC day (legs, no-runner legs): ' + Object.entries(perDay).sort().map(([d, v]) => `${d} ${v.legs}/${v.noRunner}`).join('  '));
const perLeg = {};
for (const x of nr) inc(perLeg, x.leg);
out.push(`no-runner legs by leg: ${JSON.stringify(perLeg)}`);

const predicateSet = flagged(PREDICATES.shipped);
const annotationSet = (test) => new Set(legs.filter((x) => test(x)).map((x) => `${x.run}/${x.leg}`));
const sameSet = (a, b) => a.size === b.size && [...a].every((k) => b.has(k));
const annotationShipped = annotationSet(ANNOTATION_TESTS.shipped);
const annotationOk = sameSet(annotationShipped, predicateSet);
const ranLegs = legs.filter((x) => !PREDICATES.shipped(x.job));
const hasCapacity = (x) => x.ann.some((m) => CAPACITY.test(m));
out.push(`annotations read: ${legs.length} of ${legs.length} legs`);
out.push(`"not acquired by Runner of type hosted" is on ${nr.filter(ANNOTATION_TESTS.shipped).length} of ${nr.length} no-runner legs and on ${ranLegs.filter(ANNOTATION_TESTS.shipped).length} of ${ranLegs.length} legs that ran`);
out.push(`"capacity constraints" is on ${nr.filter(hasCapacity).length} of ${nr.length} no-runner legs and on ${ranLegs.filter(hasCapacity).length} of ${ranLegs.length} legs that ran`);
out.push(`distinct annotation texts on the no-runner legs: ${JSON.stringify([...new Set(nr.flatMap((x) => x.ann))])}`);
out.push(`the set of legs with the annotation equals the set the predicate flags: ${annotationOk}`);

let mutantsOk = true;
const mutantRows = [];
if (allMutants) {
  const base = flagged(PREDICATES.shipped);
  out.push('mutants of the predicate (controls matched of 6; legs flagged; verdict; declared):');
  for (const [name, declared] of Object.entries(DECLARED)) {
    const pred = PREDICATES[name];
    const c = judgeControls(pred);
    const f = flagged(pred);
    const same = f.size === base.size && [...f].every((k) => base.has(k));
    const verdict = c.hits !== Object.keys(CONTROLS).length ? 'CAUGHT' : same ? 'EQUIVALENT' : 'NOT CAUGHT';
    const asDeclared = verdict === declared;
    if (!asDeclared) mutantsOk = false;
    mutantRows.push({ name, controlsMatched: c.hits, flagged: f.size, verdict, declared, asDeclared });
    out.push(`  ${name}: ${c.hits} of 6, ${f.size} flagged (shipped ${base.size}), ${verdict}, declared ${declared}${asDeclared ? '' : '  <-- NOT AS DECLARED'}`);
  }
  out.push('mutants of the annotation test (legs flagged; verdict; declared):');
  for (const [name, declared] of Object.entries(ANNOTATION_DECLARED)) {
    const s = annotationSet(ANNOTATION_TESTS[name]);
    const verdict = sameSet(s, predicateSet) ? 'EQUIVALENT' : 'CAUGHT';
    const asDeclared = verdict === declared;
    if (!asDeclared) mutantsOk = false;
    mutantRows.push({ name, flagged: s.size, verdict, declared, asDeclared });
    out.push(`  ${name}: ${s.size} flagged (predicate ${predicateSet.size}), ${verdict}, declared ${declared}${asDeclared ? '' : '  <-- NOT AS DECLARED'}`);
  }
  out.push(`mutants: ${mutantRows.filter((m) => m.asDeclared).length} of ${mutantRows.length} behaved as declared; ${mutantRows.filter((m) => m.verdict === 'CAUGHT').length} caught, ${mutantRows.filter((m) => m.verdict === 'EQUIVALENT').length} equivalent on this data`);
}
console.log(out.join('\n'));

if (jsonOutArg) {
  writeFileSync(jsonOutArg.slice('--json-out='.length), JSON.stringify({
    readAt: new Date().toISOString(), since, runsRead: runs.length, runsListed: list.total_count, legsRead: legs.length,
    controlsOk, annotationOk, annotationsRead: legs.length, noRunnerLegs: nr.length, runsWithNoRunnerLeg: new Set(nr.map((x) => x.run)).size, mutants: mutantRows,
    noRunner: nr.map((x) => ({ run: x.run, head: x.head, created: x.created, event: x.event, leg: x.leg, jobId: x.jobId, conclusion: x.conclusion, durationS: x.durS, annotations: x.ann })),
  }, null, 2) + '\n');
}
process.exit(controlsOk && mutantsOk && annotationOk ? 0 : 1);
