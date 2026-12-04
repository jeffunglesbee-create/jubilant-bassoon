#!/usr/bin/env node
// Mutation proof for scripts/engine-hour-string-probe.mjs: its VERDICT (the finding lines, the control, the coverage line) is shown able to fail, with no browser.
//
//   node outbox/engine-hour-string-probe-mutation-2026-12-04.mjs [--json-out <path>]      (from the repo root)
//
// Verified: 2026-12-04, method: this script runs the probe's own `--from-rows` mode over synthetic rows (the sandbox's engines never return "24", so the rows carry it) for the probe as
// committed and for six mutants of it; the matrix is 7 variants x 5 row sets = 35 runs of a script that launches nothing.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). The row sets:
//   R_OK            a WebKit whose hour12:false reads "24" at the three midnight inputs, hourCycle h23 and both options read "00", and the six control inputs are right
//                   -> exit 0, VALID, the finding line `hour12:false reads "24" in 3 of 3; hourCycle h23 reads "00" in 3 of 3; both options read "00" in 3 of 3`, coverage `1 of 1 engines ran (webkit)`.
//   R_CTRL_H12      one control input reads the wrong hour under hour12:false only            -> exit 2, `CONTROL FAILED` for that instant, INVALID.
//   R_CTRL_H23_ONLY one control input reads the wrong hour under hourCycle h23 only          -> exit 2, `CONTROL FAILED` for that instant, INVALID.
//   R_NONE          no engine ran                                                            -> exit 2, INVALID, coverage `0 of 1 engines ran (none)`.
//   R_PARTIAL       two engines asked, one ran, the other did not                            -> exit 0, VALID, coverage `1 of 2 engines ran (webkit)` and a `DID NOT RUN: firefox` line.
// The control (the probe as committed) must pass all five. Each mutant must fail exactly the row sets declared for it:
//   P1 the finding counts hourCycle h23 reading "24" instead of hour12:false       -> R_OK                  (the finding line says "in 0 of 3")
//   P2 the control no longer compares the hourCycle h23 column                       -> R_CTRL_H23_ONLY       (a wrong h23 hour no longer makes the run INVALID)
//   P3 the control no longer compares the hour12:false column                        -> R_CTRL_H12
//   P4 `valid` ignores control failures                                              -> R_CTRL_H12, R_CTRL_H23_ONLY
//   P5 `valid` ignores whether any engine ran                                        -> R_NONE
//   P6 the coverage line prints the engines asked as the engines that ran            -> R_NONE, R_PARTIAL     (`1 of 1` where 0 ran, `2 of 2` where 1 ran)
//      FIRST RUN (outbox/engine-hour-string-probe-mutation-firstrun-2026-12-04.txt): declared as [R_PARTIAL] alone, and the run observed [R_NONE, R_PARTIAL]. Cause, from the mechanism:
//      the mutant changes the numerator wherever ran differs from asked, which is R_NONE (0 of 1) as well as R_PARTIAL (1 of 2), and R_NONE's check pins `0 of 1 engines ran (none)`.
//      The first declaration forgot that R_NONE pins the coverage line; the mutant is caught by both, as redeclared here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const PROBE = fs.readFileSync(path.join(REPO, 'scripts', 'engine-hour-string-probe.mjs'), 'utf8');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();

const INPUTS = [
  ['2026-10-20T03:30:00Z', '23'], ['2026-10-20T07:59:00Z', '03'], ['2026-10-20T08:00:00Z', '04'], ['2026-11-01T06:30:00Z', '01'], ['2026-11-01T09:00:00Z', '04'],
  ['2027-01-01T05:30:00Z', null], ['2027-03-14T07:30:00Z', '03'], ['2027-03-15T04:30:00Z', null], ['2028-03-01T05:30:00Z', null],
];
const webkitRows = (tweak = () => {}) => INPUTS.map(([iso, expected]) => {
  const r = expected === null
    ? { engine: 'webkit', version: '26.5', iso, hour12False: '24', hourCycleH23: '00', both: '00', expected }
    : { engine: 'webkit', version: '26.5', iso, hour12False: expected, hourCycleH23: expected, both: expected, expected };
  tweak(r);
  return r;
});
const ROWSETS = {
  R_OK: { data: { asked: ['webkit'], ran: ['webkit'], failedToRun: [], rows: webkitRows() },
    ok: (r) => r.exit === 0 && /\nVALID: every control/.test(r.out) && r.out.includes('webkit: hour12:false reads "24" in 3 of 3; hourCycle h23 reads "00" in 3 of 3; both options read "00" in 3 of 3') && r.out.includes('1 of 1 engines ran (webkit)') },
  R_CTRL_H12: { data: { asked: ['webkit'], ran: ['webkit'], failedToRun: [], rows: webkitRows((r) => { if (r.iso === '2026-10-20T03:30:00Z') r.hour12False = '22'; }) },
    ok: (r) => r.exit === 2 && r.out.includes('CONTROL FAILED  [webkit] 2026-10-20T03:30:00Z') && r.out.includes('INVALID') },
  R_CTRL_H23_ONLY: { data: { asked: ['webkit'], ran: ['webkit'], failedToRun: [], rows: webkitRows((r) => { if (r.iso === '2026-10-20T03:30:00Z') r.hourCycleH23 = '22'; }) },
    ok: (r) => r.exit === 2 && r.out.includes('CONTROL FAILED  [webkit] 2026-10-20T03:30:00Z') && r.out.includes('INVALID') },
  R_NONE: { data: { asked: ['webkit'], ran: [], failedToRun: [{ engine: 'webkit', error: 'x' }], rows: [] },
    ok: (r) => r.exit === 2 && r.out.includes('INVALID') && r.out.includes('0 of 1 engines ran (none)') },
  R_PARTIAL: { data: { asked: ['webkit', 'firefox'], ran: ['webkit'], failedToRun: [{ engine: 'firefox', error: 'x' }], rows: webkitRows() },
    ok: (r) => r.exit === 0 && /\nVALID: every control/.test(r.out) && r.out.includes('1 of 2 engines ran (webkit)') && r.out.includes('DID NOT RUN: firefox') },
};
const ROWSET_IDS = Object.keys(ROWSETS);

const MUTANTS = [
  { id: 'P1', what: 'the finding counts hourCycle h23 reading "24" instead of hour12:false', edits: [["midnight.filter((r) => r.engine === engine && r.hour12False === '24').length", "midnight.filter((r) => r.engine === engine && r.hourCycleH23 === '24').length"]], declared: ['R_OK'] },
  { id: 'P2', what: 'the control no longer compares the hourCycle h23 column', edits: [[' || r.hourCycleH23 !== r.expected));', '));']], declared: ['R_CTRL_H23_ONLY'] },
  { id: 'P3', what: 'the control no longer compares the hour12:false column', edits: [['(r.hour12False !== r.expected || r.hourCycleH23 !== r.expected)', '(r.hourCycleH23 !== r.expected)']], declared: ['R_CTRL_H12'] },
  { id: 'P4', what: '`valid` ignores control failures', edits: [['const valid = ran.length > 0 && controlFailures.length === 0;', 'const valid = ran.length > 0;']], declared: ['R_CTRL_H12', 'R_CTRL_H23_ONLY'] },
  { id: 'P5', what: '`valid` ignores whether any engine ran', edits: [['const valid = ran.length > 0 && controlFailures.length === 0;', 'const valid = controlFailures.length === 0;']], declared: ['R_NONE'] },
  { id: 'P6', what: 'the coverage line prints the engines asked as the engines that ran', edits: [['coverage: ${ran.length} of ${asked.length} engines ran', 'coverage: ${asked.length} of ${asked.length} engines ran']], declared: ['R_NONE', 'R_PARTIAL'] },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 100))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ehs-'));
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(root, 'node_modules'));
for (const id of ROWSET_IDS) fs.writeFileSync(path.join(root, `${id}.json`), JSON.stringify(ROWSETS[id].data));

function matrix(variant, text) {
  const dir = path.join(root, variant);
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'scripts', 'engine-hour-string-probe.mjs'), text);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  const failing = [];
  for (const id of ROWSET_IDS) {
    const r = spawnSync(process.execPath, ['scripts/engine-hour-string-probe.mjs', '--from-rows', path.join(root, `${id}.json`)], { cwd: dir, encoding: 'utf8', timeout: 60000 });
    if (!ROWSETS[id].ok({ exit: r.status, out: `\n${r.stdout || ''}` })) failing.push(id);
  }
  return failing;
}
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

const built = MUTANTS.map((m) => ({ m, text: applyEdits(PROBE, m.edits, m.id) }));
const results = [];
let bad = 0;
const control = matrix('control', PROBE);
const controlOk = control.length === 0;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH   '}  the probe as committed fails [${control.join(', ')}] of ${ROWSET_IDS.length} row sets`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, failing: control });
for (const { m, text } of built) {
  const failing = matrix(m.id, text);
  const ok = same(failing, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${failing.join(', ')}]`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: failing, ok });
}
const line = `coverage: ${results.length} of ${MUTANTS.length + 1} variants (${MUTANTS.length} mutants, 1 control) x ${ROWSET_IDS.length} row sets = ${results.length * ROWSET_IDS.length} runs; anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'the probe\'s --from-rows mode over synthetic rows, for the probe and six mutants of it', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
