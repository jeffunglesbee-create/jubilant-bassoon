#!/usr/bin/env node
// Mutation proof for the --self-test of outbox/layer1-css-mutation-2026-12-03.mjs (Rule 90, MUTATE-FIRST-A: a check that has only ever passed has proven nothing).
//
//   node outbox/layer1-css-mutation-selftest-2026-12-03.mjs      (from the repo root; no browser, no network: the self-test is pure)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// WHY THIS EXISTS. The harness reads Playwright's JSON report. Its first version read a missing field as a value that means something (`t.status || 'none'`, `(t.results || [])`): a malformed
// report would have read as "not red", which for a mutant whose declared red set leaves that test out is a pass. The Rule 99 ratchet (STANDARDS Rule 99, scripts/check-absence-collapse.mjs)
// flagged the `|| []` on 2026-12-04 (15 against a baseline of 13) and the fix was by code: walk() now refuses a report it cannot read, by name. These are the mutants that show each refusal,
// and each wording, can fail.
//
// Each mutant is a COPY of the harness in a temp directory; nothing in the repo is modified. The harness ABORTS (it does not report) unless every anchor occurs exactly once, the edit
// changed the text, and the mutant still parses. The checks a mutant must break are declared HERE, from the mechanism, before any run, and compared EXACTLY. "Broken" means "did not print
// PASS": a mutant that crashes the self-test before it prints anything breaks every check, and says so. Checks are named by ordinal (their order in the control run), and the control must
// print exactly the number declared.
//   1 ids read, nested suite walked, leaf suite without a suites key accepted      2 statuses are Playwright's own      3 error text: first line, ANSI stripped, and the two no-error wordings
//   4 no results array refused by name   5 unknown status refused by name   6 missing status refused by name   7 two tests under one id refused by name   8 no specs array refused by name
//
// NOT mutated, stated so the gap is not inferred away (Rule 91): the mutation driver itself (it is run, and its rows are committed, but nothing mutates it), and the wording of the
// refusal messages beyond the substring each check asserts.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TARGET = path.join(REPO, 'outbox', 'layer1-css-mutation-2026-12-03.mjs');
const OUT = process.env.OUT || null;
const N_CHECKS = 8;
const ALL = Array.from({ length: N_CHECKS }, (_, i) => i + 1);

// Anchors are the harness's own lines, copied exactly. A backtick and ${...} are literal characters inside these double-quoted strings.
const G_RESULTS = "    if (!Array.isArray(t.results)) malformed(`${id} has no results array`);\n";
const G_STATUS = "    if (!TEST_STATUSES.has(t.status)) malformed(`${id} has status ${JSON.stringify(t.status)}`);\n";
const G_TESTS = "!Array.isArray(spec.tests) || spec.tests.length !== 1";
const G_SPECS = "  if (!Array.isArray(suite.specs)) malformed(`suite ${JSON.stringify(suite.title)} has no specs array`);\n";
const READ_LAST = "error: resultMessage(t.results[t.results.length - 1])";
const NO_RUN = "  if (r === undefined) return '(the test did not run)';\n";
const NO_ERR = "  if (r.error === undefined) return `(no error: the test ${r.status})`;\n";
const FIRST_LINE = "return stripAnsi(r.error.message).split('\\n').find((l) => l.trim()) ?? '(an error with no text)';";
const CHILDREN = "  if (suite.suites !== undefined) for (const child of suite.suites) walk(child, out);";
const STATUS_FIELD = "out[id] = { status: t.status, error:";

const MUTANTS = [
  { id: 'W1', why: 'the results guard is deleted: a spec with no results array now dies with a TypeError, and check 4 asserts the refusal BY NAME, so a crash does not pass for a refusal',
    edits: [[G_RESULTS, '']], broken: [4] },
  { id: 'W2', why: 'the Rule 99 regression: a missing results array is read as an empty one again, so a malformed report reads as "the test did not run" (no throw at all)',
    edits: [[G_RESULTS, ''], [READ_LAST, 'error: resultMessage((t.results || [])[(t.results || []).length - 1])']], broken: [4] }, // absence-ok: the text of a mutant that the harness writes into a COPY of the harness to prove check 4 notices the collapse coming back; nothing here reads external data
  { id: 'W3', why: 'every status is accepted: an unknown status (check 5) and a missing one (check 6) are no longer refused',
    edits: [[G_STATUS, '']], broken: [5, 6] },
  { id: 'W4', why: 'two tests under one id are accepted (the length test becomes "at least one"): check 7',
    edits: [[G_TESTS, '!Array.isArray(spec.tests) || spec.tests.length < 1']], broken: [7] },
  { id: 'W5', why: 'a test that never ran reads as an empty message instead of saying so: check 3',
    edits: [[NO_RUN, "  if (r === undefined) return '';\n"]], broken: [3] },
  { id: 'W6', why: 'a result with no error reads as an empty message instead of saying so: check 3',
    edits: [[NO_ERR, "  if (r.error === undefined) return '';\n"]], broken: [3] },
  { id: 'W7', why: 'the ANSI stripper is bypassed: the error line keeps its colour codes: check 3',
    edits: [[FIRST_LINE, "return r.error.message.split('\\n').find((l) => l.trim()) ?? '(an error with no text)';"]], broken: [3] },
  { id: 'W8', why: 'the status recorded is always "unexpected", whatever Playwright said: check 2 (the skipped and the expected rows)',
    edits: [[STATUS_FIELD, "out[id] = { status: 'unexpected', error:"]], broken: [2] },
  { id: 'W9', why: 'a leaf suite with no suites key is walked as if it had one: walk() crashes while the first report is built, before any check prints, so every check is broken (a crash, declared as such)',
    edits: [[CHILDREN, '  for (const child of suite.suites) walk(child, out);']], broken: ALL },
  { id: 'W10', why: 'the specs guard is deleted: a suite with no specs array dies with a TypeError, and check 8 asserts the refusal BY NAME',
    edits: [[G_SPECS, '']], broken: [8] },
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
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'layer1-selftest-mut-'));

const runCopy = (id, text) => {
  const dir = path.join(tmpRoot, id);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'harness.mjs');
  fs.writeFileSync(file, text);
  const parse = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (parse.status !== 0) { console.error(`ABORT ${id}: the mutant does not parse: ${parse.stderr.split('\n').slice(0, 3).join(' | ')}`); process.exit(2); }
  const r = spawnSync(process.execPath, [file, '--self-test'], { cwd: dir, encoding: 'utf8', timeout: 60000 });
  return { checks: parseChecks(r.stdout), exit: r.status };
};

const rows = [];
let anchorsOk = 0;
let anchorsTotal = 0;
let asDeclared = 0;

const control = runCopy('control', src);
if (control.checks.length !== N_CHECKS || control.checks.some((x) => !x.ok) || control.exit !== 0) {
  console.error(`ABORT: the control printed ${control.checks.length} checks (declared ${N_CHECKS}), ${control.checks.filter((x) => !x.ok).length} not PASS, exit ${control.exit}`);
  process.exit(2);
}
const names = control.checks.map((x) => x.name);
rows.push({ id: 'control', broken: [], observed: [], status: 'AS-DECLARED' });
asDeclared += 1;
console.log(`control   AS-DECLARED  ${control.checks.length} checks, all PASS`);

for (const m of MUTANTS) {
  let text = src;
  for (const [find, repl] of m.edits) {
    anchorsTotal += 1;
    const n = count(text, find);
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    const next = text.replace(find, () => repl);
    if (next === text) { console.error(`ABORT ${m.id}: the edit changed nothing: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    text = next;
    anchorsOk += 1;
  }
  const r = runCopy(m.id, text);
  const passed = new Set(r.checks.filter((x) => x.ok).map((x) => x.name));
  const observed = names.map((nm, i) => (passed.has(nm) ? null : i + 1)).filter(Boolean);
  const declared = [...m.broken].sort((a, b) => a - b);
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, why: m.why, broken: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH' });
  console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
  console.log(`          declared: [${declared.join(', ')}]   observed: [${observed.join(', ')}]`);
}

const total = rows.length;
const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants, ${total - MUTANTS.length} control); anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, rows }, null, 2)}\n`);
fs.rmSync(tmpRoot, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
