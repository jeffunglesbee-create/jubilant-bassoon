// Layer 3 mutation result reader for the F16 order (2026-12-10: "build the F16 mutants").
//
// READS one result file written by outbox/layer3-mutation-2026-12-03.mjs (the workflow's
// outbox/layer3-mutation-result-<date>-<run>-<attempt>.json) and says whether the two F16 mutants
// read as declared. Rule 89: every check names the field it reads, and PASS is a value, not a feeling.
//
//   node outbox/layer3-f16-mutants-read-2026-12-10.mjs <result.json>
//   node outbox/layer3-f16-mutants-read-2026-12-10.mjs --self-test <result.json>
//
// WHAT IT CHECKS (17 checks: 5 shared, 6 for each of the two mutants):
//   the file lists 17 tests with F16 among them, and 31 rows (a control and 30 mutants);
//   the control passes F16 and N0 reads as declared with F16 passed;
//   for V14 and V15 each: verdict as-declared, declared exactly ['F16'], F16 red and the only red test,
//     F16's recorded reason starts with the message built for THAT mutant and not the other's, and F16
//     announced the mutant's id;
//   in every row except the control, V14 and V15 (28 rows, N0 among them) F16 is never red.
//
// WHAT IT DOES NOT SHOW (Rule 91):
//   it reads one file's fields. It cannot tell a file from a runner that ran from one that was typed. The
//   file's provenance is the workflow run (named in the file's name and the session doc), and the reason
//   text is read only by its leading message, not assertion by assertion.
//   It does not judge the other rows. A row that is not as-declared is printed, not judged: row G of run
//   48640514657 is one, and the session doc records it as it is.
//
// --self-test is Rule 90 applied to this reader. It runs the real file (all 17 checks pass), then sixteen
// edited copies of it IN MEMORY, each of which must make exactly the declared checks fail and no others,
// each edit must change the copy (a variant that changed nothing aborts, because a pass with nothing
// applied proves nothing), and every named check must be seen failing at least once.
// The first version of this reader (scratch, not committed) compared the bare message against Playwright's
// text, which begins "Error: ". Its two "starts with" checks failed on the real file (the two FAIL lines of
// its first read), and its "not the other mutant's" check could not fail for any recorded reason, because a
// reason beginning "Error: " never begins with a bare pin. The swapped-reasons variant below is the case
// that finds the second defect: it must fail the "not the other mutant's" check for both mutants.

import fs from 'node:fs';

const PIN = { V14: 'Bottom sheet did not open after card tap', V15: 'Bottom sheet .bs-teams is empty' };
// Playwright records an error's text with a leading "Error: ". Both reason checks read through this one helper.
const bare = (reason) => (typeof reason === 'string' ? reason.replace(/^Error: /, '') : '');

const N = {
  tests: 'tests: 17 under mutation, F16 among them',
  rows: 'rows: 30 mutants and a control',
  control: 'control: F16 passed (not red, not skipped)',
  n0: 'N0: as-declared, F16 passed',
  verdict: (id) => `${id}: verdict as-declared`,
  declared: (id) => `${id}: declared exactly ['F16']`,
  onlyRed: (id) => `${id}: F16 is red, and the only red test`,
  reason: (id) => `${id}: F16's recorded reason starts with the message built for ${id}`,
  notOther: (id) => `${id}: F16's reason is not the other mutant's`,
  announced: (id) => `${id}: F16 announced ${id}`,
  never: 'the other 28 rows (N0 included): F16 is never red',
};

const rowOf = (j, id) => {
  const r = j.rows.find((x) => x.id === id);
  if (r === undefined) throw new Error(`the file has no row ${id}`);
  return r;
};
const redOf = (r) => Object.entries(r.statuses).filter(([, s]) => s === 'red').map(([t]) => t);

function readF16(j) {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: ok === true, detail });
  check(N.tests, j.tests.length === 17 && j.tests.includes('F16'), `${j.tests.length}: ${j.tests.join(' ')}`);
  check(N.rows, j.rows.length === 31 && j.rows[0].id === 'control', `${j.rows.length} rows`);
  const c = rowOf(j, 'control');
  check(N.control, c.statuses.F16 === 'passed', `F16 ${c.statuses.F16}; control red: ${redOf(c).join(' ') || 'none'}`);
  const n0 = rowOf(j, 'N0');
  check(N.n0, n0.verdict === 'as-declared' && n0.statuses.F16 === 'passed', `${n0.verdict}; F16 ${n0.statuses.F16}`);
  for (const id of ['V14', 'V15']) {
    const r = rowOf(j, id);
    const other = id === 'V14' ? 'V15' : 'V14';
    const reason = bare(r.reasons.F16);
    check(N.verdict(id), r.verdict === 'as-declared', r.detail);
    check(N.declared(id), JSON.stringify(r.declared) === '["F16"]', JSON.stringify(r.declared));
    check(N.onlyRed(id), r.statuses.F16 === 'red' && redOf(r).join(' ') === 'F16', `red: ${redOf(r).join(' ') || 'none'}`);
    check(N.reason(id), reason.startsWith(PIN[id]), reason.slice(0, 140));
    check(N.notOther(id), reason !== '' && !reason.startsWith(PIN[other]));
    check(N.announced(id), Array.isArray(r.announced.F16) && r.announced.F16.includes(id), JSON.stringify(r.announced.F16));
  }
  const rest = j.rows.filter((r) => !['control', 'V14', 'V15'].includes(r.id));
  const f16Red = rest.filter((r) => r.statuses.F16 === 'red').map((r) => r.id);
  check(N.never, f16Red.length === 0, f16Red.length ? `red under: ${f16Red.join(' ')}` : `${rest.length} rows; F16 statuses: ${[...new Set(rest.map((r) => r.statuses.F16))].join(' ')}`);
  return checks;
}

const args = process.argv.slice(2);
const selfTest = args[0] === '--self-test';
const file = selfTest ? args[1] : args[0];
if (file === undefined) {
  console.error('usage: node outbox/layer3-f16-mutants-read-2026-12-10.mjs [--self-test] <layer3-mutation-result.json>');
  process.exit(2);
}
const j = JSON.parse(fs.readFileSync(file, 'utf8'));

if (!selfTest) {
  const checks = readF16(j);
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail === undefined ? '' : ` — ${c.detail}`}`);
  const bad = checks.filter((c) => !c.ok).length;
  const notAs = j.rows.filter((r) => r.id !== 'control' && r.verdict !== 'as-declared').map((r) => `${r.id} ${r.verdict}`);
  console.log(`\n${bad === 0 ? `ALL ${checks.length} F16 CHECKS PASS` : `${bad} OF ${checks.length} F16 CHECKS FAILED`}`);
  console.log(`coverage of this reading: ${j.rows.length} rows read; F16's status read in all of them; reasons read for 2 (V14, V15)`);
  console.log(`rows not as-declared (printed, not judged here): ${notAs.length ? notAs.join(' | ') : 'none'}`);
  console.log(`the file's own coverage line: ${j.coverage}`);
  console.log(`the file's own ok: ${j.ok}`);
  process.exit(bad === 0 ? 0 : 1);
}

// ---- --self-test ----
const fails = (checks) => checks.filter((c) => !c.ok).map((c) => c.name).sort();
const VARIANTS = [
  { id: 'swap-reasons', edit: (x) => { const a = rowOf(x, 'V14'); const b = rowOf(x, 'V15'); [a.reasons.F16, b.reasons.F16] = [b.reasons.F16, a.reasons.F16]; }, fails: [N.reason('V14'), N.notOther('V14'), N.reason('V15'), N.notOther('V15')] },
  { id: 'v14-reason-missing', edit: (x) => { delete rowOf(x, 'V14').reasons.F16; }, fails: [N.reason('V14'), N.notOther('V14')] },
  { id: 'stray-f16-red-in-A', edit: (x) => { rowOf(x, 'A').statuses.F16 = 'red'; }, fails: [N.never] },
  { id: 'n0-f16-red', edit: (x) => { rowOf(x, 'N0').statuses.F16 = 'red'; }, fails: [N.n0, N.never] },
  { id: 'control-f16-red', edit: (x) => { rowOf(x, 'control').statuses.F16 = 'red'; }, fails: [N.control] },
  { id: 'v15-f16-skipped', edit: (x) => { rowOf(x, 'V15').statuses.F16 = 'skipped'; }, fails: [N.onlyRed('V15')] },
  { id: 'v15-second-red-test', edit: (x) => { rowOf(x, 'V15').statuses.F06 = 'red'; }, fails: [N.onlyRed('V15')] },
  { id: 'v14-second-red-test', edit: (x) => { rowOf(x, 'V14').statuses.F06 = 'red'; }, fails: [N.onlyRed('V14')] },
  { id: 'v14-not-announced', edit: (x) => { rowOf(x, 'V14').announced.F16 = []; }, fails: [N.announced('V14')] },
  { id: 'v15-not-announced', edit: (x) => { rowOf(x, 'V15').announced.F16 = []; }, fails: [N.announced('V15')] },
  { id: 'v14-declared-wider', edit: (x) => { rowOf(x, 'V14').declared = ['F16', 'F06']; }, fails: [N.declared('V14')] },
  { id: 'v15-declared-wider', edit: (x) => { rowOf(x, 'V15').declared = ['F16', 'F06']; }, fails: [N.declared('V15')] },
  { id: 'v14-verdict-mismatch', edit: (x) => { rowOf(x, 'V14').verdict = 'mismatch'; }, fails: [N.verdict('V14')] },
  { id: 'v15-verdict-mismatch', edit: (x) => { rowOf(x, 'V15').verdict = 'mismatch'; }, fails: [N.verdict('V15')] },
  { id: 'f16-not-under-test', edit: (x) => { x.tests = x.tests.filter((t) => t !== 'F16'); }, fails: [N.tests] },
  { id: 'row-K-missing', edit: (x) => { x.rows = x.rows.filter((r) => r.id !== 'K'); }, fails: [N.rows] },
];

let bad = 0;
const line = (ok, text) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`); if (!ok) bad += 1; };
const real = readF16(j);
const names = real.map((c) => c.name);
line(fails(real).length === 0, `real file: all ${real.length} checks pass (${fails(real).join(' | ') || 'none failing'})`);
const seen = new Set();
const before = JSON.stringify(j);
for (const v of VARIANTS) {
  const copy = structuredClone(j);
  v.edit(copy);
  if (JSON.stringify(copy) === before) { console.log(`ABORT  variant ${v.id} changed nothing`); process.exit(2); }
  const got = fails(readF16(copy));
  const want = [...v.fails].sort();
  for (const g of got) seen.add(g);
  line(JSON.stringify(got) === JSON.stringify(want), `variant ${v.id}: failed ${got.length} (${got.length === want.length && JSON.stringify(got) === JSON.stringify(want) ? 'exactly the declared' : `declared ${want.length}: ${want.join(' | ')}; got: ${got.join(' | ') || 'none'}`})`);
}
const unseen = names.filter((n) => !seen.has(n));
line(unseen.length === 0, `every named check seen failing at least once: ${names.length - unseen.length} of ${names.length}${unseen.length ? ` (never failed: ${unseen.join(' | ')})` : ''}`);
console.log(`\n${bad === 0 ? 'self-test: all checks passed' : `self-test: ${bad} FAILED`}`);
process.exit(bad === 0 ? 0 : 1);
