#!/usr/bin/env node
// Mutation proof for smoke assertion A756 (the OpenF1 engine is dormant: startOpenF1Engine, EXECUTED, plus a census of everything outside the section) and for the gate it pins.
//
//   node outbox/openf1-dormant-mutation-2026-12-04.mjs [--json-out <path>]       (from the repo root; no network; index.html must be in sync with src/legacy/field.js)
//
// Each variant is a copy of index.html with ONE edit; the real smoke.js runs on the copy (`node smoke.js <copy>`) and the assertions that fail are read from its own output. The control is the unedited file.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). "fails" = the A756 assertion ids that must go red ("coverage" is the last assertion, `A756 — coverage`), and NO other assertion
// of smoke.js may. D1 runs the section as shipped; D2 and D3 run it with the flag declaration replaced by true (so a change to the VALUE in the source cannot reach them); census reads the page text outside the section.
//   control  the file as it is.                                                                                                                   fails: none
//   P        the gate line `if(!OPENF1_ENGINE_ENABLED) return;` is removed: the engine runs with the flag false, 4 requests and a timer in D1.       fails: D1
//   Q        the flag's value in the source becomes true: D1 makes requests; D2 and D3 force true anyway.                                           fails: D1
//   R        the gate sits AFTER `await fetchOpenF1CurrentSession()`: the sessions request is made before the gate is reached, 1 request in D1.    fails: D1
//   T        the gate is inverted, `if(OPENF1_ENGINE_ENABLED) return;`: D1 (flag false) proceeds; D2 and D3 (flag true) return at once.            fails: D1 D2 D3
//   U        the gate names an identifier that does not exist (OPENF1_ENGINE_ENABLE): every case throws a ReferenceError.                          fails: D1 D2 D3
//   W        the flag's value becomes the string 'false', which is truthy: D1 proceeds; the controls still replace it with true.                  fails: D1
//   X        an ungated `fetch(OPENF1_BASE + '/sessions')` is added just before the boot call, outside the section: only the census can see it.     fails: census
//   X2       an ungated `fetchOpenF1CurrentSession();` is added just before the boot call: the census again.                                        fails: census
//   Y        the flag declaration is removed: the cut cannot start at it, so no case runs and the coverage assertion (which needs a run) fails.    fails: D1 D2 D3 coverage
// A variant whose failing set differs from the declaration is a MISMATCH and is investigated, not explained (Rule 77). The harness asserts that every anchor it edits occurs exactly once and that the edit changed
// the text; a run that printed no results line is a MISMATCH, never a pass.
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

const FLAG = 'const OPENF1_ENGINE_ENABLED = false;\n';
const GATE = '  if(!OPENF1_ENGINE_ENABLED) return;\n';
const START = 'async function startOpenF1Engine(){\n  if(!OPENF1_ENGINE_ENABLED) return;\n  if(_openF1PollInterval) return;\n  const session=await fetchOpenF1CurrentSession();\n  if(!session.isLive) return;\n';
const START_R = 'async function startOpenF1Engine(){\n  if(_openF1PollInterval) return;\n  const session=await fetchOpenF1CurrentSession();\n  if(!OPENF1_ENGINE_ENABLED) return;\n  if(!session.isLive) return;\n';
// The boot call site is anchored on its first half only, so this file does not quote the call's whole text; the added line goes BEFORE the call.
const BOOT = '  startOpenF1Engine().catch(';

const EXPECT = {
  control: [], P: ['D1'], Q: ['D1'], R: ['D1'], T: ['D1', 'D2', 'D3'], U: ['D1', 'D2', 'D3'], W: ['D1'], X: ['census'], X2: ['census'], Y: ['D1', 'D2', 'D3', 'coverage'],
};
const VARIANTS = [
  { id: 'control', what: 'the file as it is', text: HTML },
  { id: 'P', what: 'the gate line removed', text: edit('P', [[GATE, '']]) },
  { id: 'Q', what: "the flag's value in the source becomes true", text: edit('Q', [[FLAG, 'const OPENF1_ENGINE_ENABLED = true;\n']]) },
  { id: 'R', what: 'the gate sits after the sessions request', text: edit('R', [[START, START_R]]) },
  { id: 'T', what: 'the gate is inverted', text: edit('T', [[GATE, '  if(OPENF1_ENGINE_ENABLED) return;\n']]) },
  { id: 'U', what: 'the gate names an identifier that does not exist', text: edit('U', [[GATE, '  if(!OPENF1_ENGINE_ENABLE) return;\n']]) },
  { id: 'W', what: "the flag's value becomes the truthy string 'false'", text: edit('W', [[FLAG, "const OPENF1_ENGINE_ENABLED = 'false';\n"]]) },
  { id: 'X', what: 'an ungated fetch of OPENF1_BASE is added just before the boot call', text: edit('X', [[BOOT, "  fetch(OPENF1_BASE + '/sessions');\n" + BOOT]]) },
  { id: 'X2', what: 'an ungated fetchOpenF1CurrentSession() is added just before the boot call', text: edit('X2', [[BOOT, '  fetchOpenF1CurrentSession();\n' + BOOT]]) },
  { id: 'Y', what: 'the flag declaration removed', text: edit('Y', [[FLAG, '']]) },
];

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openf1-dormant-mut-'));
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
      const a756 = [];
      const other = [];
      for (const l of failed) {
        const m = l.match(/A756\/(\w+)/);
        if (m) a756.push(m[1]);
        else if (l.includes('A756 — coverage')) a756.push('coverage');
        else other.push(l.trim().slice(0, 160));
      }
      const result = lines.find((l) => l.includes('── Results:'));
      resolve({ id: v.id, what: v.what, exit: code, a756: a756.sort(), other, resultsLine: result ? result.trim() : null });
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
  const ok = JSON.stringify(r.a756) === JSON.stringify([...declared].sort()) && r.other.length === 0 && r.resultsLine !== null;
  if (!ok) mismatches += 1;
  console.log(`${r.id.padEnd(8)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${r.what}`);
  console.log(`         declared: ${declared.length ? declared.join(' ') : '(none fail)'}    observed: ${r.a756.length ? r.a756.join(' ') : '(none fail)'}${r.other.length ? `    OTHER FAILURES: ${r.other.join(' | ')}` : ''}`);
  console.log(`         smoke: ${r.resultsLine === null ? 'NO RESULTS LINE (exit ' + r.exit + ')' : r.resultsLine}`);
  rows.push({ id: r.id, what: r.what, declared, observed: r.a756, otherFailures: r.other, smokeResults: r.resultsLine, ok });
}
const mutants = VARIANTS.length - 1;
const line = `coverage: ${VARIANTS.length} variants (1 control, ${mutants} mutants), each a full run of smoke.js on an edited copy of index.html; ${VARIANTS.length - mismatches} of ${VARIANTS.length} as declared; anchors unique and applied: ${anchorsChecked} of ${anchorsChecked}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'smoke.js on edited copies of index.html; the failing A756 assertion ids read from its own output', coverage: line, rows }, null, 1)}\n`);
fs.rmSync(root, { recursive: true, force: true });
process.exit(mismatches === 0 ? 0 : 1);
