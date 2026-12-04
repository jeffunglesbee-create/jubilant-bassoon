#!/usr/bin/env node
// Mutation proof for smoke assertion A755 (fetchPrerenderedJournalism, executed over the relay's answers) and for the fix it pins: the relay's own empty answer
// `200 {brief:null,generatedAt:null}` is "no brief now", every other 200 without a usable brief is still a recorded error.
//
//   node outbox/journalism-null-brief-mutation-2026-12-04.mjs [--json-out <path>]       (from the repo root; no network; index.html must be in sync with src/legacy/field.js)
//
// Each variant is a copy of index.html with ONE edit inside fetchPrerenderedJournalism; the real smoke.js runs on the copy (`node smoke.js <copy>`) and the assertions that
// fail are read from its own output. The control is the unedited file.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). "fails" = the A755 case ids that must go red, and NO other assertion of smoke.js may.
//   control  the file as it is.                                                                                  fails: none
//   P        the empty-answer line is removed (the source before the fix): M1 records two errors.                 fails: M1
//   Q        the error capture on the brief line is removed (the fix swallows everything): E1 to E5 record none.  fails: E1 E2 E3 E4 E5
//   R        the empty-answer test drops its generatedAt half (`brief === null` alone): E2 is swallowed.         fails: E2
//   T        it drops its brief half (`generatedAt === null` alone): E4, a body with no brief key, is swallowed.  fails: E4
//   U        it becomes `!brief && !generatedAt`: {}, '', a missing brief and a null body are all swallowed.      fails: E1 E3 E4 E5
//   V        the empty-answer line sits AFTER the error line, so it is never reached for an empty brief: M1.      fails: M1
//   W        the empty answer returns {} instead of null: M1's first call returns a value that is not null.      fails: M1
//   X        the empty answer is stored in the 5-minute client cache: the second call does not fetch.            fails: M1
//   Y        the brief line's error message is changed: E1 to E5 carry another message.                           fails: E1 E2 E3 E4 E5
//   Z        the brief line's error is recorded under another function label: E1 to E5.                          fails: E1 E2 E3 E4 E5
//   N        the cache store of a usable brief is removed: H1's second call fetches again.                        fails: H1
//   S        the !r.ok line stops recording its error: E6 (503) records none.                                     fails: E6
//   C        the catch block stops recording its error: E7 (not JSON) and E8 (a throw) record none.               fails: E7 E8
// A variant whose failing set differs from the declaration is a MISMATCH and is investigated, not explained (Rule 77). The harness asserts that every anchor it edits occurs
// exactly once and that the edit changed the text; a run that printed no results line is a MISMATCH, never a pass.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();
const HTML = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const count = (s, needle) => { let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
let anchorsChecked = 0;
function edit(id, edits) {
  let cur = HTML;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 110))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
    anchorsChecked += 1;
  }
  if (cur === HTML) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

const MISS = "    if (data?.brief === null && data?.generatedAt === null) return null;\n";
const ERRLINE = "    if (!data?.brief) { captureFieldError('journalism:prerendered-fetch', new Error('relay 200 but no usable data.brief'), true); return null; }\n";
const STORE = '    _journalismCache = data;\n    _journalismFetchedAt = now;\n';
const NOTOK = "    if (!r.ok) { captureFieldError('journalism:prerendered-fetch', new Error('HTTP ' + r.status), true); return null; }\n";
const CATCHREC = "    captureFieldError('journalism:prerendered-fetch', e, true);\n";

const EXPECT = {
  control: [], P: ['M1'], Q: ['E1', 'E2', 'E3', 'E4', 'E5'], R: ['E2'], T: ['E4'], U: ['E1', 'E3', 'E4', 'E5'], V: ['M1'], W: ['M1'], X: ['M1'],
  Y: ['E1', 'E2', 'E3', 'E4', 'E5'], Z: ['E1', 'E2', 'E3', 'E4', 'E5'], N: ['H1'], S: ['E6'], C: ['E7', 'E8'],
};
const VARIANTS = [
  { id: 'control', what: 'the file as it is', text: HTML },
  { id: 'P', what: 'the empty-answer line removed (the source before the fix)', text: edit('P', [[MISS, '']]) },
  { id: 'Q', what: 'the brief line stops recording its error', text: edit('Q', [[ERRLINE, '    if (!data?.brief) { return null; }\n']]) },
  { id: 'R', what: 'the empty-answer test drops its generatedAt half', text: edit('R', [[MISS, '    if (data?.brief === null) return null;\n']]) },
  { id: 'T', what: 'the empty-answer test drops its brief half', text: edit('T', [[MISS, '    if (data?.generatedAt === null) return null;\n']]) },
  { id: 'U', what: 'the empty-answer test becomes !brief && !generatedAt', text: edit('U', [[MISS, '    if (!data?.brief && !data?.generatedAt) return null;\n']]) },
  { id: 'V', what: 'the empty-answer line sits after the error line', text: edit('V', [[MISS + ERRLINE, ERRLINE + MISS]]) },
  { id: 'W', what: 'the empty answer returns {} instead of null', text: edit('W', [[MISS, '    if (data?.brief === null && data?.generatedAt === null) return {};\n']]) },
  { id: 'X', what: 'the empty answer is stored in the client cache', text: edit('X', [[MISS, '    if (data?.brief === null && data?.generatedAt === null) { _journalismCache = data; _journalismFetchedAt = now; return null; }\n']]) },
  { id: 'Y', what: "the brief line's error message is changed", text: edit('Y', [["new Error('relay 200 but no usable data.brief')", "new Error('no brief')"]]) },
  { id: 'Z', what: "the brief line's error is recorded under another label", text: edit('Z', [[ERRLINE, ERRLINE.replace("'journalism:prerendered-fetch'", "'journalism:other'")]]) },
  { id: 'N', what: 'the cache store of a usable brief removed', text: edit('N', [[STORE, '']]) },
  { id: 'S', what: 'the !r.ok line stops recording its error', text: edit('S', [[NOTOK, '    if (!r.ok) { return null; }\n']]) },
  { id: 'C', what: 'the catch block stops recording its error', text: edit('C', [[CATCHREC, '']]) },
];

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'journalism-mut-'));
function runVariant(v) {
  const file = path.join(root, `${v.id}.html`);
  fs.writeFileSync(file, v.text);
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['smoke.js', file], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => p.kill('SIGKILL'), 240000);
    p.on('close', (code) => {
      clearTimeout(timer);
      const lines = out.split('\n');
      const failed = lines.filter((l) => l.includes('❌'));
      const a755 = [];
      const other = [];
      for (const l of failed) {
        const m = l.match(/A755\/(\w+)/);
        if (m) a755.push(m[1]);
        else other.push(l.trim().slice(0, 160));
      }
      const result = lines.find((l) => l.includes('── Results:'));
      resolve({ id: v.id, what: v.what, exit: code, a755: a755.sort(), other, resultsLine: result ? result.trim() : null });
    });
  });
}

const results = [];
const queue = [...VARIANTS];
const WORKERS = 4;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let v = queue.shift(); v; v = queue.shift()) results.push(await runVariant(v));
}));
results.sort((a, b) => VARIANTS.findIndex((v) => v.id === a.id) - VARIANTS.findIndex((v) => v.id === b.id));

let mismatches = 0;
const rows = [];
for (const r of results) {
  const declared = EXPECT[r.id];
  const ok = JSON.stringify(r.a755) === JSON.stringify([...declared].sort()) && r.other.length === 0 && r.resultsLine !== null;
  if (!ok) mismatches += 1;
  console.log(`${r.id.padEnd(8)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${r.what}`);
  console.log(`         declared: ${declared.length ? declared.join(' ') : '(none fail)'}    observed: ${r.a755.length ? r.a755.join(' ') : '(none fail)'}${r.other.length ? `    OTHER FAILURES: ${r.other.join(' | ')}` : ''}`);
  console.log(`         smoke: ${r.resultsLine === null ? 'NO RESULTS LINE (exit ' + r.exit + ')' : r.resultsLine}`);
  rows.push({ id: r.id, what: r.what, declared, observed: r.a755, otherFailures: r.other, smokeResults: r.resultsLine, ok });
}
const mutants = VARIANTS.length - 1;
const line = `coverage: ${VARIANTS.length} variants (1 control, ${mutants} mutants), each a full run of smoke.js on an edited copy of index.html; ${VARIANTS.length - mismatches} of ${VARIANTS.length} as declared; anchors unique and applied: ${anchorsChecked} of ${anchorsChecked}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'smoke.js on edited copies of index.html; the failing A755 case ids read from its own output', coverage: line, rows }, null, 1)}\n`);
fs.rmSync(root, { recursive: true, force: true });
process.exit(mismatches === 0 ? 0 : 1);
