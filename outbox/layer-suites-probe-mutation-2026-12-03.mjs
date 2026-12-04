// Mutation proof for the self-tests of scripts/layer1-baseurl-probe.mjs and scripts/layer3-live-probe.mjs.
// Rule 90 / MUTATE-FIRST-A: a check that has only ever passed has proven nothing, and a probe that reports on the suites is an observer
// whose own checks must be shown able to fail.
//
//   node outbox/layer-suites-probe-mutation-2026-12-03.mjs      (from the repo root; no browser needed: the self-tests are pure)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// Each mutant is a COPY of one probe in a temp directory; nothing in the repo is modified. The harness ABORTS (it does not report) unless
// every anchor occurs exactly once in the probe AND the edit changed the text AND the mutant still parses: "not caught" with nothing applied
// is worse than no test. The checks a mutant must break are declared HERE, from the mechanism, before any run, and compared EXACTLY: a
// mutant that breaks more or fewer checks than declared is a MISMATCH to investigate, never a pass.
// "Broken" means "did not print PASS": a mutant that makes a self-test crash before it prints anything breaks every check, and says so.
// Checks are named by ordinal (their order in the control run); the control must print exactly the number declared, so adding or
// removing a check forces this file to be re-derived rather than silently shifting the numbers.
//
// NOT mutated, stated so the gap is not inferred away: the PAIR constant of layer1-baseurl-probe.mjs. Its self-test builds the synthetic
// input from the same constant, so a wrong PAIR is invisible to it; what catches a PAIR that does not match viewport_smoke.js is the
// probe's own anchor ("navigation pair": 5 expected) on the real file, on every run. Also not mutated: the FILE_URL anchor, which mode
// live's BASE_URL anchor makes redundant for the one mode that uses FILE_URL (a no-FILE_URL file is refused either way).
// Coverage is printed in the last line (Rule 91): runs made, anchors unique and applied, runs that behaved as declared.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const OUT = process.env.OUT || null;

const TARGETS = {
  l1: {
    file: 'scripts/layer1-baseurl-probe.mjs',
    n: 11,
    // 1 ad pairs->loadAndPrepare, no BASE_URL   2 ad __dirname replaced   3 live one BASE_URL, pairs kept   4 4 pairs refused
    // 5 6 pairs refused   6 no FILE_URL refused   7 no __dirname refused   8 report finds 4 of 17, nested walked
    // 9 report outcomes   10 report: ANSI stripped, first line only   11 report: an absent results array is refused by name
  },
  l3: {
    file: 'scripts/layer3-live-probe.mjs',
    n: 9,
    // 1 keyOf drops the query   2 keyOf non-URL bounded   3 hostOf non-URL empty   4 same path two queries = one row, 2 of 2
    // 5 a 404 in 1 of 2 loads   6 f10 counted apart from f03   7 failed request keeps its error   8 console line without URL kept as text
    // 9 exactly 6 rows for the 3 synthetic loads
  },
};
const ALL = (n) => Array.from({ length: n }, (_, i) => i + 1);

const MUTANTS = [
  // ── layer1-baseurl-probe.mjs ──
  { id: 'A1', target: 'l1', why: 'the pair anchor expects 4, not 5: the first transform throws before any check prints, so every check is broken (a crash, declared as such)',
    edits: [["need('navigation pair', 5, count(text, PAIR));", "need('navigation pair', 4, count(text, PAIR));"]], broken: ALL(11) },
  { id: 'A2', target: 'l1', why: 'mode ad no longer replaces the pairs: its own "0 left" anchor must refuse the no-op (the "unique and applied" guard), crashing the self-test',
    edits: [["text = text.split(PAIR).join('    await loadAndPrepare(page);\\n');", 'text = text;']], broken: ALL(11) },
  { id: 'A3', target: 'l1', why: 'the report reader stops recognising the D3 group: 4 found becomes 3 (check 8) and the outcome list loses one entry (check 9)',
    edits: [['/^(P3|L1|L2|T2|D3)-\\d\\d\\b/', '/^(P3|L1|L2|T2)-\\d\\d\\b/']], broken: [8, 9] },
  { id: 'A4', target: 'l1', why: 'a skipped test is reported as failed: only the outcome list (check 9) sees it',
    edits: [["last.status === 'skipped' ? 'skipped' : 'failed'", "last.status === 'skipped' ? 'failed' : 'failed'"]], broken: [9] },
  { id: 'A5', target: 'l1', why: 'a test with no result is reported as failed instead of did-not-run: only check 9 (P3-02 has no result)',
    edits: [["if (!results.length) outcome = 'did not run';", "if (!results.length) outcome = 'failed';"]], broken: [9] },
  { id: 'A6', target: 'l1', why: 'the ANSI stripper stops being global: only the first escape of the synthetic message is removed (check 10)',
    edits: [['/\\x1b\\[[0-9;]*[A-Za-z]/g', '/\\x1b\\[[0-9;]*[A-Za-z]/']], broken: [10] },
  { id: 'A7', target: 'l1', why: 'the error text is the second line, not the first: check 10',
    edits: [['.filter(Boolean)[0] || \'\';', '.filter(Boolean)[1] || \'\';']], broken: [10] },
  { id: 'A8', target: 'l1', why: 'the "__dirname present" anchor is removed: a file with no __dirname is no longer refused (check 7)',
    edits: [["  need('__dirname present', dirnames > 0 ? dirnames : -1, dirnames);\n", '']], broken: [7] },
  { id: 'A9', target: 'l1', why: 'the report reader collapses an absent results array to an empty one again (the Rule 99 regression): a malformed report reads as "did not run" and only check 11 sees it',
    edits: [["      if (!Array.isArray(t.results)) throw new Error(`readReport: ${JSON.stringify(spec.title)} has no results array`);\n      const results = t.results;", "      const results = t.results || [];"]], broken: [11] }, // absence-ok: the text of a mutant that the harness writes into a COPY of the probe to prove check 11 notices the collapse coming back; nothing here reads external data
  { id: 'A10', target: 'l1', why: 'the guard is deleted: an absent results array now crashes with a TypeError, and check 11 asserts the refusal BY NAME, so a crash does not pass for a refusal',
    edits: [["      if (!Array.isArray(t.results)) throw new Error(`readReport: ${JSON.stringify(spec.title)} has no results array`);\n", '']], broken: [11] },
  // ── layer3-live-probe.mjs ──
  { id: 'B1', target: 'l3', why: 'keyOf keeps the query string: its own check (1), the same-path-two-queries row (4: the key no longer matches) and the row count (9: 8 rows, not 6)',
    edits: [['return u.host + u.pathname; }', 'return u.host + u.pathname + u.search; }']], broken: [1, 4, 9] },
  { id: 'B2', target: 'l3', why: 'a row remembers no load numbers: loadsSeen is 1 for every row, so only the "2 of 2" check (4) breaks (the "1 of 2" check expects 1)',
    edits: [['row.loads.add(rep);', 'row.loads.add(0);']], broken: [4] },
  { id: 'B3', target: 'l3', why: 'the load total ignores the variant: f10 (one load, rep 1) reads 2 loads once f03\'s rep 2 is counted (check 6); f03\'s own total is 2 either way',
    edits: [['new Set(loads.filter((l) => l.variant === v).map((l) => l.rep)).size', 'new Set(loads.map((l) => l.rep)).size']], broken: [6] },
  { id: 'B4', target: 'l3', why: 'a console line with no URL is labelled resource, not text: only check 8',
    edits: [["c.url ? 'resource' : 'text'", "'resource'"]], broken: [8] },
  { id: 'B5', target: 'l3', why: 'a failed request loses its error text: check 7 looks the row up by that text',
    edits: [["f.error || 'unknown'", "'unknown'"]], broken: [7] },
  { id: 'B6', target: 'l3', why: 'hostOf answers a non-empty string for a non-URL: check 3',
    edits: [["catch { return ''; }", "catch { return 'x'; }"]], broken: [3] },
  { id: 'B7', target: 'l3', why: 'keyOf returns an empty string for a non-URL: check 2 (the row for a console text line still exists, so checks 8 and 9 hold)',
    edits: [['String(url).slice(0, 120)', "''"]], broken: [2] },
];

const parseChecks = (stdout) => {
  const rows = [];
  for (const line of String(stdout).split('\n')) {
    const m = /^(PASS|FAIL)\s\s(.*)$/.exec(line);
    if (m) rows.push({ ok: m[1] === 'PASS', name: m[2] });
  }
  return rows;
};

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'layer-suites-mut-'));
const runCopy = (id, target, text) => {
  const dir = path.join(tmpRoot, id, 'scripts');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, path.basename(TARGETS[target].file));
  fs.writeFileSync(file, text);
  const parse = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (parse.status !== 0) throw new Error(`${id}: the mutant does not parse: ${parse.stderr.split('\n').slice(0, 3).join(' | ')}`);
  const r = spawnSync(process.execPath, [file, '--self-test'], { encoding: 'utf8', timeout: 60000 });
  return { checks: parseChecks(r.stdout), exit: r.status };
};
const count = (hay, needle) => hay.split(needle).length - 1;

const controls = {};
const rows = [];
let anchorsOk = 0;
let anchorsTotal = 0;
let asDeclared = 0;

for (const t of Object.keys(TARGETS)) {
  const src = fs.readFileSync(path.join(REPO, TARGETS[t].file), 'utf8');
  const c = runCopy(`control-${t}`, t, src);
  if (c.checks.length !== TARGETS[t].n || c.checks.some((x) => !x.ok) || c.exit !== 0) {
    console.error(`ABORT: control for ${TARGETS[t].file} printed ${c.checks.length} checks (declared ${TARGETS[t].n}), ${c.checks.filter((x) => !x.ok).length} not PASS, exit ${c.exit}`);
    process.exit(2);
  }
  controls[t] = { names: c.checks.map((x) => x.name), src };
  rows.push({ id: `control-${t}`, target: TARGETS[t].file, broken: [], observed: [], status: 'AS-DECLARED' });
  asDeclared += 1;
  console.log(`control-${t.padEnd(3)} AS-DECLARED  ${TARGETS[t].file}: ${c.checks.length} checks, all PASS`);
}

for (const m of MUTANTS) {
  const { src, names } = controls[m.target];
  let text = src;
  for (const [find, repl] of m.edits) {
    anchorsTotal += 1;
    const n = count(text, find);
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 90)}`); process.exit(2); }
    const next = text.replace(find, () => repl);
    if (next === text) { console.error(`ABORT ${m.id}: the edit changed nothing: ${JSON.stringify(find).slice(0, 90)}`); process.exit(2); }
    text = next;
    anchorsOk += 1;
  }
  const r = runCopy(m.id, m.target, text);
  const passed = new Set(r.checks.filter((x) => x.ok).map((x) => x.name));
  const observed = names.map((nm, i) => (passed.has(nm) ? null : i + 1)).filter(Boolean);
  const declared = [...m.broken].sort((a, b) => a - b);
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, target: TARGETS[m.target].file, why: m.why, broken: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH' });
  console.log(`${m.id.padEnd(11)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
  console.log(`            declared: [${declared.join(', ')}]   observed: [${observed.join(', ')}]`);
}

const total = rows.length;
const mutants = MUTANTS.length;
const line = `coverage: ${total} of ${total} runs (${mutants} mutants, ${total - mutants} controls); anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ coverage: line, rows }, null, 2) + '\n');
fs.rmSync(tmpRoot, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
