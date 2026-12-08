// Desktop Safari audit: every leg that got a runner, read from the Actions API and the job logs, and what each failing assertion was
// (2026-12-08; session task #47, "classify each assertion that fails once it runs").
//
// usage: node outbox/safari-legs-classify-2026-12-08.mjs --since=2026-12-03T00:00:00Z --until=2026-12-08T16:00:00Z --cache=<dir>
//   --workflow=<file> --leg=<job name prefix> select another audit with the same harness shape; the defaults are desktop-safari-audit.yml and desktop-safari
//   (the Desktop Chrome audit is --workflow=desktop-chrome-audit.yml --leg=desktop-chrome).
//   needs `gh` with read access to jeffunglesbee-create/jubilant-bassoon. --cache holds <job id>.log files; a log already there is not fetched again.
//   --until pins the window so the same runs come back on any later day (the census, outbox/safari-audit-runner-census-2026-12-08.mjs, does the same).
//
// What it reads, in order: the workflow's runs created inside the window; every run's jobs; for every `desktop-safari (...)` leg that
// STARTED (steps > 0), the job log. A log holds one `##[group]Attempt N` block per try (nick-fields/retry, max_attempts 2), and each
// block holds the JSON object tests/desktop-safari-viewport.js prints: {engine, deviceId, label, viewport, timestamp, dataReady,
// cardsAtStart, cardWaitMs, total, passed, failed, results:[{id, name, pass, actual}]} or, when the harness threw,
// {engine, deviceId, error, results: []}.
//
// Two verdicts per leg: the FINAL attempt decides the leg (an assertion that failed on attempt 1 and passed on attempt 2 does not fail it),
// and a failure on a non-final attempt of a leg that went on to pass is reported on its own as RETRY-MASKED.
//
// Rule 91: the coverage line says how many runs, legs and attempt blocks were asked for and how many were read.
// Rule 90: the printed cross-check (each attempt's own `failed` counter against the number of results with pass === false) is run a
// second time with the predicate broken on purpose; it must disagree there or the run prints NOT CAUGHT and exits 1.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const REPO = 'jeffunglesbee-create/jubilant-bassoon';
const argv = process.argv.slice(2);
function flag(name) {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit === undefined ? undefined : hit.slice(name.length + 3);
}
const WORKFLOW = flag('workflow') === undefined ? 'desktop-safari-audit.yml' : flag('workflow');
const LEG = flag('leg') === undefined ? 'desktop-safari' : flag('leg');
const JRN = 'journalism:prerendered-fetch';
const since = flag('since');
const until = flag('until');
const cache = flag('cache');
if (since === undefined || until === undefined || cache === undefined) {
  console.error('usage: node safari-legs-classify-2026-12-08.mjs --since=<ISO> --until=<ISO> --cache=<dir> [--workflow=<file> --leg=<job name prefix>]');
  process.exit(2);
}
fs.mkdirSync(cache, { recursive: true });

async function gh(endpoint, tries) {
  let last;
  for (let i = 1; i <= tries; i += 1) {
    try {
      const r = await run('gh', ['api', endpoint], { maxBuffer: 256 * 1024 * 1024 });
      return r.stdout;
    } catch (e) {
      last = e;
      await new Promise((res) => setTimeout(res, 4000 * i));
    }
  }
  throw new Error(`gh api ${endpoint} failed ${tries} times: ${last.message.split('\n')[0]}`);
}

async function pool(items, width, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: width }, worker));
  return out;
}

// ---- 1. runs inside the window (paged, newest first) ------------------------------------------------------------------
const runs = [];
for (let page = 1; page <= 10; page += 1) {
  const body = JSON.parse(await gh(`repos/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=100&page=${page}&created=%3E%3D${since}`, 3));
  if (body.workflow_runs.length === 0) break;
  for (const r of body.workflow_runs) if (r.created_at <= until) runs.push({ id: r.id, created: r.created_at, conclusion: r.conclusion, head: r.head_sha.slice(0, 9) });
  if (body.workflow_runs.length < 100) break;
}

// ---- 2. the legs of every run -----------------------------------------------------------------------------------------
const legs = [];
const unreadableRuns = [];
await pool(runs, 6, async (r) => {
  let jobs;
  try { jobs = JSON.parse(await gh(`repos/${REPO}/actions/runs/${r.id}/jobs?per_page=100`, 3)).jobs; } catch (e) { unreadableRuns.push(r.id); return; }
  for (const j of jobs) {
    if (!j.name.startsWith(LEG)) continue;
    legs.push({
      run: r.id, runCreated: r.created, runConclusion: r.conclusion, head: r.head, job: j.id, dev: /D\d/.exec(j.name)[0], conclusion: j.conclusion,
      steps: j.steps.length, started: j.started_at, completed: j.completed_at,
      failedSteps: j.steps.filter((s) => s.conclusion === 'failure').map((s) => s.name),
    });
  }
});
const ran = legs.filter((l) => l.steps > 0).sort((a, b) => (a.started < b.started ? -1 : 1));

// ---- 3. the logs of every leg that ran --------------------------------------------------------------------------------
const logFailures = [];
await pool(ran, 6, async (l) => {
  const file = path.join(cache, `${l.job}.log`);
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return;
  try { fs.writeFileSync(file, await gh(`repos/${REPO}/actions/jobs/${l.job}/logs`, 4)); } catch (e) { logFailures.push(l.job); }
});

// ---- 4. parse ---------------------------------------------------------------------------------------------------------
const STAMP = /^\d{4}-\d\d-\d\dT[\d:.]+Z /;
function attemptBlocks(lines) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const m = /^##\[group\]Attempt (\d+)\s*$/.exec(lines[i]);
    if (m === null) { i += 1; continue; }
    let j = i + 1;
    const body = [];
    while (j < lines.length && !/^##\[endgroup\]/.test(lines[j])) { body.push(lines[j]); j += 1; }
    out.push({ n: Number(m[1]), body });
    i = j + 1;
  }
  return out;
}
function parseBlock(b) {
  const start = b.body.indexOf('{');
  const end = b.body.lastIndexOf('}');
  if (start < 0 || end < start) return { n: b.n, ok: false, why: 'no top-level JSON object' };
  try { return { n: b.n, ok: true, obj: JSON.parse(b.body.slice(start, end + 1).join('\n')) }; } catch (e) { return { n: b.n, ok: false, why: `JSON.parse: ${e.message}` }; }
}
function compact(v) { const s = JSON.stringify(v); return s === undefined ? 'undefined' : s; }
function causeOf(f) {
  if (f.id === '#1' && Array.isArray(f.actual)) return f.actual.map((e) => `${e.fn}: ${e.err}`).sort().join(' || ');
  return compact(f.actual).slice(0, 200);
}

const stat = { legsRan: ran.length, logsRead: 0, logsMissing: [], noBlocks: [], blocks: 0, parsed: 0, unparsed: [] };
const parsedLegs = [];
for (const l of ran) {
  const file = path.join(cache, `${l.job}.log`);
  if (!fs.existsSync(file) || fs.statSync(file).size === 0) { stat.logsMissing.push(l.job); continue; }
  stat.logsRead += 1;
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split('\n').map((x) => x.replace(STAMP, ''));
  const blocks = attemptBlocks(lines);
  if (blocks.length === 0) {
    stat.noBlocks.push(l.job);
    const npm = lines.filter((x) => /^npm error /.test(x) && !/A complete log/.test(x)).slice(0, 2).map((x) => x.slice('npm error '.length));
    parsedLegs.push({ ...l, attempts: [], noBlocks: true, npm, rawJrn: text.includes(JRN) });
    continue;
  }
  stat.blocks += blocks.length;
  const attempts = blocks.map(parseBlock);
  for (const a of attempts) { if (a.ok) stat.parsed += 1; else stat.unparsed.push(`${l.job}#${a.n}: ${a.why}`); }
  parsedLegs.push({ ...l, attempts: attempts.filter((a) => a.ok).map((a) => ({ n: a.n, o: a.obj })), noBlocks: false, npm: [], rawJrn: text.includes(JRN) });
}

console.log(`read at: ${new Date().toISOString()}; input: workflow ${WORKFLOW}, runs created ${since} to ${until}`);
console.log(`coverage: ${runs.length} runs listed, ${runs.length - unreadableRuns.length} read (${unreadableRuns.length} unreadable); ${legs.length} ${LEG} legs listed, ${stat.legsRan} started (steps > 0), ${legs.length - stat.legsRan} never started; ${stat.logsRead} logs read (${stat.logsMissing.length} missing, ${logFailures.length} fetch failures); ${stat.noBlocks.length} logs with no attempt block; ${stat.blocks} attempt blocks, ${stat.parsed} parsed, ${stat.unparsed.length} not`);
for (const u of stat.unparsed) console.log(`  UNPARSED ${u}`);
const concl = new Map();
for (const l of ran) concl.set(l.conclusion, (concl.has(l.conclusion) ? concl.get(l.conclusion) : 0) + 1);
console.log(`legs that started, by job conclusion: ${[...concl.entries()].sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);

// ---- 5. causes --------------------------------------------------------------------------------------------------------
function tally(map, key, leg) { if (!map.has(key)) map.set(key, []); map.get(key).push(leg); }
const finalCauses = new Map();
const maskedCauses = new Map();
let attemptsWithFailure = 0;
for (const l of parsedLegs) {
  if (l.noBlocks) {
    if (l.conclusion === 'failure') tally(finalCauses, `step failed before any assertion: "${l.failedSteps[0]}"; ${l.npm.length > 0 ? l.npm.join('; ') : 'no npm error line'}`, l);
    continue;
  }
  const last = l.attempts[l.attempts.length - 1];
  for (const a of l.attempts) {
    const isFinal = a === last;
    const o = a.o;
    let keys = [];
    if (o.error !== undefined) keys = [`harness threw before its first assertion: ${String(o.error).slice(0, 160)}`];
    else keys = o.results.filter((r) => r.pass === false).map((r) => `${r.id} ${r.name} :: ${causeOf(r)}`);
    if (keys.length > 0) attemptsWithFailure += 1;
    if (isFinal && l.conclusion === 'failure') for (const k of keys) tally(finalCauses, k, l);
    if (!isFinal && l.conclusion === 'success') for (const k of keys) tally(maskedCauses, `${k} [attempt ${a.n}]`, { ...l, ownAttempt: a });
  }
}
function report(title, map) {
  const keys = [...map.keys()].sort((a, b) => map.get(b).length - map.get(a).length);
  console.log(`\n${title}: ${keys.length} distinct`);
  for (const k of keys) {
    const ls = map.get(k);
    const days = new Map();
    for (const l of ls) days.set(l.started.slice(0, 10), (days.has(l.started.slice(0, 10)) ? days.get(l.started.slice(0, 10)) : 0) + 1);
    const times = ls.map((l) => l.started).sort();
    const sw = new Set();
    for (const l of ls) { const o = l.ownAttempt !== undefined ? l.ownAttempt.o : (l.attempts.length > 0 ? l.attempts[l.attempts.length - 1].o : undefined); const r = o === undefined ? undefined : o.results.find((x) => x.id === '#5'); if (r !== undefined) sw.add(r.actual); }
    const ids = ls.length <= 8 ? `; jobs ${ls.map((l) => `${l.job} (run ${l.run} ${l.dev})`).join(', ')}` : '';
    console.log(`- ${ls.length} legs (D1 ${ls.filter((l) => l.dev === 'D1').length}, D3 ${ls.filter((l) => l.dev === 'D3').length}); ${times[0]} to ${times[times.length - 1]}; days ${[...days.entries()].map(([d, n]) => `${d} x${n}`).join(', ')}; heads ${[...new Set(ls.map((l) => l.head))].join(',')}; SW_VERSION ${sw.size === 0 ? 'not read' : [...sw].sort().join(',')}${ids}\n    ${k}`);
  }
}
report('FAILING LEGS (job conclusion failure), cause in the final attempt', finalCauses);
report('RETRY-MASKED (an attempt that is not the leg\'s last, in a leg that concluded success)', maskedCauses);

// ---- 6. what ran after each cause was last seen -----------------------------------------------------------------------
console.log('\nafter each failing-leg cause was last seen: legs that started later, by conclusion');
for (const [k, ls] of finalCauses) {
  const lastSeen = ls.map((l) => l.started).sort().pop();
  const later = parsedLegs.filter((l) => l.started > lastSeen);
  const c = new Map();
  for (const l of later) c.set(l.conclusion, (c.has(l.conclusion) ? c.get(l.conclusion) : 0) + 1);
  console.log(`- last seen ${lastSeen}: ${later.length} legs started later (${[...c.entries()].sort().map(([x, v]) => `${x} ${v}`).join(', ')}) for: ${k.slice(0, 110)}`);
}
console.log('\nafter each retry-masked cause was last seen (any try of a leg): legs that started later, by conclusion');
for (const [k, ls] of maskedCauses) {
  const lastSeen = ls.map((l) => l.started).sort().pop();
  const later = parsedLegs.filter((l) => l.started > lastSeen);
  const c = new Map();
  for (const l of later) c.set(l.conclusion, (c.has(l.conclusion) ? c.get(l.conclusion) : 0) + 1);
  console.log(`- last seen in a leg that started ${lastSeen}: ${later.length} legs started later (${[...c.entries()].sort().map(([x, v]) => `${x} ${v}`).join(', ')}) for: ${k.slice(0, 110)}`);
}

// ---- 6b. the passing legs on each side of every cause ----------------------------------------------------------------
console.log('\nthe passing leg on each side of every cause (job conclusion success; a leg that started in between is not skipped, it is simply not a pass)');
for (const [k, ls] of finalCauses) {
  const times = ls.map((l) => l.started).sort();
  const first = times[0];
  const last = times[times.length - 1];
  const passing = parsedLegs.filter((l) => l.conclusion === 'success');
  const before = passing.filter((l) => l.started < first).sort((a, b) => (a.started < b.started ? 1 : -1))[0];
  const after = passing.filter((l) => l.started > last).sort((a, b) => (a.started < b.started ? -1 : 1))[0];
  const show = (l) => (l === undefined ? 'none in the window' : `${l.started} job ${l.job} (run ${l.run} ${l.dev})`);
  console.log(`- first seen ${first}, last seen ${last}\n    last pass before: ${show(before)}\n    first pass after: ${show(after)}\n    ${k.slice(0, 110)}`);
}

// ---- 6c. the journalism fix, read on the legs by the SW_VERSION each leg printed (#5) ---------------------------------
// A leg's version is the `#5` actual of its final attempt. A leg whose log has no attempt block, or whose final attempt printed no `#5`, is counted apart.
function legVersion(l) {
  if (l.attempts.length === 0) return undefined;
  const r = l.attempts[l.attempts.length - 1].o.results.find((x) => x.id === '#5');
  return r === undefined ? undefined : r.actual;
}
function legCarries(l, needle, id) {
  return l.attempts.some((a) => a.o.results.some((r) => r.id === id && Array.isArray(r.actual) && r.actual.some((e) => String(e.fn) === needle)));
}
const byVersion = new Map();
let noVersion = 0;
for (const l of parsedLegs) {
  const v = legVersion(l);
  if (v === undefined) { noVersion += 1; continue; }
  tally(byVersion, v, l);
}
console.log(`\nthe journalism fix read on the legs, by the SW_VERSION each leg's final attempt printed (#5): ${parsedLegs.length - noVersion} of ${parsedLegs.length} started legs printed one, ${noVersion} printed none`);
const range = (ts) => (ts.length === 0 ? 'none' : `${ts[0]} to ${ts[ts.length - 1]}`);
for (const v of [...byVersion.keys()].sort()) {
  const ls = byVersion.get(v);
  const failed = ls.filter((l) => l.conclusion === 'failure').map((l) => l.started).sort();
  const passed = ls.filter((l) => l.conclusion === 'success').map((l) => l.started).sort();
  console.log(`- ${v}: ${ls.length} legs; failed ${failed.length} (${range(failed)}); passed ${passed.length} (${range(passed)}); carrying ${JRN} in any try: ${ls.filter((l) => legCarries(l, JRN, '#1')).length}`);
}
const FIX_SW = '2026-12-04a';
const fromFix = [...byVersion.entries()].filter(([v]) => v >= FIX_SW).flatMap(([, ls]) => ls);
console.log(`from ${FIX_SW} on (b3ae3286f's own version; its parent printed 2026-12-03h): ${fromFix.length} legs; failed ${fromFix.filter((l) => l.conclusion === 'failure').length}; carrying ${JRN} in any try: ${fromFix.filter((l) => legCarries(l, JRN, '#1')).length}`);
const namedIn = (map) => [...map.entries()].filter(([k]) => k.includes(JRN)).reduce((s, [, ls]) => s + ls.length, 0);
const jrnNamed = namedIn(finalCauses) + namedIn(maskedCauses);
const jrnCount = (id) => parsedLegs.filter((l) => legCarries(l, JRN, id)).length;
const jrnControl = jrnCount('#1');
const jrnMutant = jrnCount('#2');
const jrnRaw = parsedLegs.filter((l) => l.rawJrn).length;
const jrnCaught = jrnRaw === jrnControl && jrnControl === jrnNamed && jrnMutant === 0;
console.log(`journalism cross-check: a plain-text scan of every log finds ${JRN} in ${jrnRaw} legs; ${jrnControl} legs carry it in a #1 entry of any try; the cause tables above name it for ${jrnNamed} legs; mutant (read the entry from #2): ${jrnMutant}: ${jrnCaught ? (jrnRaw === 0 ? 'NOT APPLICABLE (no log of this workflow mentions it)' : 'CAUGHT') : 'NOT CAUGHT'}`);

// ---- 7. cross-check, then the mutant ----------------------------------------------------------------------------------
function crossCheck(countFails) {
  let n = 0;
  let agree = 0;
  const bad = [];
  for (const l of parsedLegs) for (const a of l.attempts) {
    const o = a.o;
    if (typeof o.total !== 'number') continue;
    n += 1;
    const sums = o.passed + o.failed === o.total && o.results.length === o.total;
    if (sums && countFails(o.results) === o.failed) agree += 1; else bad.push(`${l.job}#${a.n}`);
  }
  return { n, agree, bad };
}
const control = crossCheck((rs) => rs.filter((r) => r.pass === false).length);
console.log(`\ncross-check: ${control.agree} of ${control.n} attempts that printed a total have passed + failed = total = results.length and a failed counter equal to the number of results with pass === false`);
if (control.bad.length > 0) console.log(`  DISAGREE: ${control.bad.join(', ')}`);
const withFail = parsedLegs.reduce((s, l) => s + l.attempts.filter((a) => typeof a.o.total === 'number' && a.o.failed > 0).length, 0);
const mutant = crossCheck((rs) => rs.filter((r) => r.pass !== false).length);
const expectMutantAgree = parsedLegs.reduce((s, l) => s + l.attempts.filter((a) => typeof a.o.total === 'number' && a.o.passed === a.o.failed && a.o.passed + a.o.failed === a.o.total).length, 0);
const caught = control.n > 0 && control.agree === control.n && mutant.agree === expectMutantAgree && mutant.agree < control.agree && withFail > 0;
console.log(`mutant (count results with pass !== false): agree ${control.agree} -> ${mutant.agree} of ${mutant.n}; expected ${expectMutantAgree} (attempts with passed === failed); attempts that carry a failure: ${withFail}: ${caught ? 'CAUGHT' : 'NOT CAUGHT'}`);

// ---- 8. the listing ---------------------------------------------------------------------------------------------------
console.log('\nevery failing leg: job run head leg started attempts | final attempt: total/passed/failed | failing ids');
for (const l of parsedLegs.filter((x) => x.conclusion === 'failure')) {
  const last = l.attempts.length > 0 ? l.attempts[l.attempts.length - 1].o : undefined;
  const detail = last === undefined ? 'no attempt block' : (last.error !== undefined ? 'harness threw' : `${last.total}/${last.passed}/${last.failed} | ${last.results.filter((r) => r.pass === false).map((r) => r.id).join(' ')}`);
  console.log(`${l.job} ${l.run} ${l.head} ${l.dev} ${l.started} a${l.attempts.length} | ${detail}`);
}
process.exit(caught && jrnCaught ? 0 : 1);
