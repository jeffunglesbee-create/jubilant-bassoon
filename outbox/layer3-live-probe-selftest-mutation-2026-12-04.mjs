#!/usr/bin/env node
// Mutation proof for the --self-test of scripts/layer3-live-probe.mjs (Rule 90, MUTATE-FIRST-A: a check that has only ever passed has proven nothing).
//
//   node outbox/layer3-live-probe-selftest-mutation-2026-12-04.mjs        (from the repo root; no browser, no network)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// Why now: the probe gained body and header capture (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 5: what a 404, a 403 or a 502 SAYS is
// what separates a documented answer from a fault) and four self-test checks for it. Each mutant is a COPY of the probe in a temp directory; nothing in the repo
// is modified. A mutant is run ONLY if every anchor occurs exactly once and the edit changed the text; otherwise the harness aborts (exit 2) rather than report.
// The checks a mutant must break are declared HERE, from the mechanism, before any run, and compared EXACTLY. "Broken" means "did not print PASS under its own
// name": a crash that stops the self-test before a check prints breaks that check too, and the declaration says so where it happens.
//
// NOT mutated, stated so the gap is not inferred away (Rule 91): the browser half of the probe (attributionLoad's awaiting of the body reads, and the
// fieldErrorsDetail line): it needs a browser and a deployed page, so it is proven by the runner's output, not here. Also not mutated: the pacing (PACE_MS, the
// sleep between direct requests in probeRequests): it is a clock and a network, so it is proven by the sentAtMs column of the committed artifact (consecutive rows
// at least 1000 ms apart), not here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TARGET = path.join(REPO, 'scripts', 'layer3-live-probe.mjs');
const OUT = process.env.OUT || null;

// Check names are the text the self-test prints after PASS/FAIL; the declarations below name them by a unique prefix.
const C_NULL = 'summarize: a response recorded without a body reads null';
const C_FIRST = "summarize: the FIRST sample's body and headers ride with the row";
const C_DROP = 'pickHeaders keeps the named headers and drops every other one';
const C_BOUND = 'pickHeaders bounds a long value to 120 characters';
const C_404 = 'summarize: a 404 seen in 1 of 2 f03 loads reads 1 of 2';
const C_APART = 'summarize: f10 is counted apart from f03 for the same URL';
const C_SIX = 'summarize: exactly 6 distinct rows for the 3 synthetic loads';
const C_SAME = 'summarize: the same path with two different queries is one row';
const C_FAILED = 'summarize: a failed request keeps its error text';
const C_CONSOLE = 'summarize: a console line without a URL is kept as text';
// Added after the first run of Probe D counted a 429 as an answer (run 47240758919, the "10 of 10 answered" line over a row the vendor had refused):
const C_ANS = 'answersTheQuestion: 200, 403, 404 and 500 answer; a 429 does not';
const C_LIM = 'requestsCoverage: a 429 row is counted as refused and not as answered, and the probe is not complete';
const C_WHOLE = 'requestsCoverage: every request answered, one of them a 404, reads complete with 0 refused';
// Added with bodyShape (the OpenF1 client takes the LAST row of the list and the MLS client reads fields off the first: a 240-character prefix can say neither):
const C_SASC = 'bodyShape: a session list reads its length, first and last start, and ascending order';
const C_SDESC = 'bodyShape: a list whose starts fall reads startsAscending false';
const C_SSCHED = 'bodyShape: a {schedule:[...]} body reads the list inside it and the keys of its first row';
const C_SJSON = 'bodyShape: a body that is not JSON reads null, and an empty schedule reads length 0 with no keys';

const A_KEEP = "for (const k of KEEP_HEADERS) if (Object.prototype.hasOwnProperty.call(h, k)) out[k] = String(h[k]).slice(0, 120);";
const A_BOUND = "out[k] = String(h[k]).slice(0, 120);";
const A_FIRST = "    row.loads.add(rep);\n    row.count += 1;";
const A_NULL = "sampleBody: sample !== undefined && typeof sample.body === 'string' ? sample.body : null,";
const A_KEY = "const k = `${variant}|${kind}|${what}|${keyOf(url)}`;";
const A_ANS = "export function answersTheQuestion(status) { return status !== 429; }";
const A_ANSWERED = "const answered = rows.filter((r) => r.answered).length;";
const A_COMPLETE = "complete: answered === asked,";
const A_REFUSED = "const refused = rows.filter((r) => r.status === 429).length;";
const A_ASC = "out.startsAscending = starts.every((v, i) => i === 0 || starts[i - 1] <= v);";
const A_SCHED = "isObj && Array.isArray(j.schedule) ? j.schedule : ";
const A_JSON = "try { j = JSON.parse(text); } catch { return null; }";
const A_FIRST_START = "out.firstStart = starts[0];";
const A_LAST_START = "out.lastStart = starts[starts.length - 1];";

const MUTANTS = [
  { id: 'X1', why: 'pickHeaders keeps every header (the allow-list loop becomes a copy of all): a cookie or a credential would ride into a committed artifact',
    edits: [[A_KEEP, "for (const k of Object.keys(h)) out[k] = String(h[k]).slice(0, 120);"]], broken: [C_DROP] },
  { id: 'X2', why: 'the 120-character bound is removed from pickHeaders',
    edits: [[A_BOUND, "out[k] = String(h[k]);"]], broken: [C_BOUND] },
  { id: 'X3', why: 'the LAST sample wins instead of the first: the row would show the body of whichever response arrived last',
    edits: [[A_FIRST, "    if (sample !== undefined && typeof sample.body === 'string') row.sampleBody = sample.body;\n    row.loads.add(rep);\n    row.count += 1;"]], broken: [C_FIRST] },
  // X4's FIRST declaration listed the five summarize checks and was WRONG: the run observed ten. The console and requestfailed rows are added with no sample, so
  // the bare read throws in the very first summarize() call and the self-test stops there: every check printed AFTER it is broken, including the two pickHeaders
  // checks, which come last. The harness caught the declaration, not the code; it was corrected from the mechanism (the checks after the first summarize() call:
  // the ten below) and re-run, and this note keeps the miss on the record (Rule 90).
  // The THIRD time, same cause: four bodyShape checks were appended after the requestsCoverage ones, so a crash in the first summarize() call keeps them from printing too:
  // seventeen of twenty. Declared from the mechanism (every check printed after the crash) before the run, not copied from the observed list.
  // The SECOND miss on X4, same cause: three checks were appended to the end of the self-test (answersTheQuestion and the two requestsCoverage checks), and a crash in the first
  // summarize() call stops the self-test before ANY later check prints, so they are broken too: thirteen of sixteen. The harness reported MISMATCH on the first run after they were
  // added; the declaration was corrected from the mechanism (everything printed after the crash), and this note keeps the miss on the record (Rule 90).
  { id: 'X4', why: 'a response recorded without a body reads undefined instead of null (the typeof guard is replaced by a bare read): the console and requestfailed rows have no sample at all, so it throws in the first summarize() call and the self-test stops: every check printed after that call is broken, seventeen of twenty',
    edits: [[A_NULL, "sampleBody: sample.body,"]], broken: [C_SAME, C_404, C_APART, C_FAILED, C_CONSOLE, C_SIX, C_NULL, C_FIRST, C_DROP, C_BOUND, C_ANS, C_LIM, C_WHOLE, C_SASC, C_SDESC, C_SSCHED, C_SJSON] },
  { id: 'X5', why: 'the variant is dropped from the row key: f03 and f10 rows with the same URL merge (4 rows become 5 by construction: the f03 404 and the f10 404 on r.example/y become one)',
    edits: [[A_KEY, "const k = `${kind}|${what}|${keyOf(url)}`;"]], broken: [C_404, C_APART, C_SIX] },
  // X6-X9 declare from the mechanism: the two requestsCoverage checks pass literal `answered` flags and never call answersTheQuestion, so X6 reaches C_ANS alone; C_WHOLE has no 429 row and
  // a 404 that is already `answered: true`, so it cannot see a change that only touches how a 429 is counted, a `complete` that is always true, or a refused count of 0.
  { id: 'X6', why: 'answersTheQuestion says every status answers (a 429 included): the rate-limit refusal would count as a measurement again',
    edits: [[A_ANS, "export function answersTheQuestion(status) { return true; }"]], broken: [C_ANS] },
  { id: 'X7', why: 'requestsCoverage counts a 429 row as answered: "10 of 10" over a refused request, the very overstatement this change removes',
    edits: [[A_ANSWERED, "const answered = rows.filter((r) => r.answered || r.status === 429).length;"]], broken: [C_LIM] },
  { id: 'X8', why: 'requestsCoverage reports complete whatever was answered: exit 0 over a refused request',
    edits: [[A_COMPLETE, "complete: true,"]], broken: [C_LIM] },
  { id: 'X9', why: 'the refused count is fixed at 0: the coverage line would never say a request was refused',
    edits: [[A_REFUSED, "const refused = 0;"]], broken: [C_LIM] },
  // X10-X13 declare from the mechanism: C_SSCHED has one row with no date_start, so `starts` is empty and startsAscending is never set (it reads undefined either way); C_SJSON asserts
  // both the null for a non-JSON body and listLength 0 for an empty schedule, so losing the schedule branch breaks it too.
  { id: 'X10', why: 'startsAscending is fixed true: a list that FALLS reads as ascending, and the ordering the OpenF1 client depends on would be reported wrongly',
    edits: [[A_ASC, "out.startsAscending = true;"]], broken: [C_SDESC] },
  { id: 'X11', why: 'a {schedule:[...]} body is no longer read as a list: the MLS season endpoint would show no rows and no keys (and an empty schedule no length)',
    edits: [[A_SCHED, ""]], broken: [C_SSCHED, C_SJSON] },
  { id: 'X12', why: 'a body that is not JSON no longer reads null: it comes back as a shape of "string", as if the vendor had sent data',
    edits: [[A_JSON, "try { j = JSON.parse(text); } catch { j = text; }"]], broken: [C_SJSON] },
  { id: 'X13', why: 'firstStart and lastStart are swapped: the first and last session would read the wrong way round',
    edits: [[A_FIRST_START, "out.firstStart = starts[starts.length - 1];"], [A_LAST_START, "out.lastStart = starts[0];"]], broken: [C_SASC, C_SDESC] },
];

const parseChecks = (stdout) => {
  const rows = [];
  for (const line of String(stdout).split('\n')) {
    const m = /^(PASS|FAIL)\s\s(.*)$/.exec(line);
    if (m) rows.push({ ok: m[1] === 'PASS', name: m[2] });
  }
  return rows;
};
const count = (hay, needle) => hay.split(needle).length - 1;
const src = fs.readFileSync(TARGET, 'utf8');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'layer3-probe-selftest-mut-'));

const runCopy = (id, text) => {
  const dir = path.join(tmpRoot, id);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'probe.mjs');
  fs.writeFileSync(file, text);
  const parse = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (parse.status !== 0) { console.error(`ABORT ${id}: the mutant does not parse: ${parse.stderr.split('\n').slice(0, 3).join(' | ')}`); process.exit(2); }
  const r = spawnSync(process.execPath, [file, '--self-test'], { cwd: dir, encoding: 'utf8', timeout: 60000 });
  return { checks: parseChecks(r.stdout), exit: r.status };
};

const control = runCopy('control', src);
const names = control.checks.map((x) => x.name);
if (control.checks.length === 0 || control.checks.some((x) => !x.ok) || control.exit !== 0) {
  console.error(`ABORT: the control printed ${control.checks.length} checks, ${control.checks.filter((x) => !x.ok).length} not PASS, exit ${control.exit}`);
  process.exit(2);
}
// every declared check name must resolve to exactly one printed check (a declaration that matches nothing would be an empty expectation)
const resolve = (prefix) => {
  const hits = names.filter((n) => n.startsWith(prefix));
  if (hits.length !== 1) { console.error(`ABORT: the declared check "${prefix}" matches ${hits.length} printed checks, not 1`); process.exit(2); }
  return hits[0];
};
const rows = [{ id: 'control', broken: [], observed: [], status: 'AS-DECLARED' }];
let asDeclared = 1;
let anchorsOk = 0;
let anchorsTotal = 0;
console.log(`control   AS-DECLARED  ${control.checks.length} checks, all PASS`);

for (const m of MUTANTS) {
  const declared = m.broken.map(resolve).sort();
  let text = src;
  for (const [find, repl] of m.edits) {
    anchorsTotal += 1;
    const n = count(text, find);
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    const next = text.replace(find, () => repl);
    if (next === text) { console.error(`ABORT ${m.id}: the edit changed nothing`); process.exit(2); }
    text = next;
    anchorsOk += 1;
  }
  const r = runCopy(m.id, text);
  const passed = new Set(r.checks.filter((x) => x.ok).map((x) => x.name));
  const observed = names.filter((nm) => !passed.has(nm)).sort();
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, why: m.why, broken: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH' });
  console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
  console.log(`          declared: [${declared.map((d) => d.slice(0, 48)).join(' | ')}]`);
  console.log(`          observed: [${observed.map((d) => d.slice(0, 48)).join(' | ')}]`);
}

const total = rows.length;
const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants, ${total - MUTANTS.length} control); anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, rows }, null, 2)}\n`);
fs.rmSync(tmpRoot, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
