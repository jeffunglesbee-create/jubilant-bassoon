#!/usr/bin/env node
// Mutation proof for smoke assertion A758 (fetchNBARelayScores asks the relay's NBA CDN route only when something reads the answer: EXECUTED over the real function text) and for the gate it pins.
//
//   node outbox/fetch-nba-relay-gate-mutation-2026-12-07.mjs [--json-out <path>]       (from the repo root; no network; index.html must be in sync with src/legacy/field.js)
//
// Each variant is a copy of index.html with ONE edit (Y: two edits that belong together); the real smoke.js runs on the copy (`node smoke.js <copy>`) and the assertions that fail are read from its own output.
// The control is the unedited file. The gate under test is the line `if (FIELD_V2_SOURCES.nba && !FIELD_DEBUG) return;` that follows the `RELAY_HEALTHY` guard (CC-CMD-2026-12-03-layer1-layer3-masked-reds, Task 11).
//
// THE CASES (A758/G1..G8, each: healthy?, which sport V2 owns, FIELD_DEBUG, RELAY_PRIMARY, the route's answer):
//   G1 V2 owns NBA, debug off, 200      want: no request             G5 V2 not NBA, debug off, primary on, 200   want: 1 request, the score table written, 1 render
//   G2 V2 owns NBA, debug off, 403      want: no request, no error   G6 V2 not NBA, debug off, primary off, 200   want: 1 request, nothing written, no render
//   G3 V2 owns NBA, debug on, 200       want: 1 request, 1 warning   G7 relay unhealthy                          want: no request
//   G4 V2 owns NBA, debug on, 403       want: 1 request, 1 error     G8 V2 not NBA, debug off, 403               want: 1 request, 1 error
// V2 is {nba:true, nhl:false} in the cases that say "V2 owns NBA" and {nba:false, nhl:true} in the others, so a gate that reads the wrong sport's key is wrong somewhere.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run on the fixed source (Rule 90 / Rule 100). "fails" = the A758 assertion ids that must go red ("coverage" is the last assertion, `A758 — coverage`), and
// NO other assertion of smoke.js may. (Before the fix was applied the control was run once on the unfixed source: it must read MISMATCH with G1 G2 red, and the gate-based variants must ABORT for want of their anchor;
// that run is recorded in the session doc.)
//   control  the file as it is.                                                                                                                               fails: none
//   P1       the gate line is removed: the request is made whatever V2 owns.                                                                                    fails: G1 G2
//   P2       the gate is inverted, `if (!(FIELD_V2_SOURCES.nba && !FIELD_DEBUG)) return;`: it returns exactly where it should ask.                              fails: G1 G2 G3 G4 G5 G6 G8
//   P3       the debug clause is dropped, `if (FIELD_V2_SOURCES.nba) return;`: a debug session no longer sees the request.                                      fails: G3 G4
//   P4       the V2 clause is dropped, `if (!FIELD_DEBUG) return;`: a build that owns no NBA source stops asking, and its score table is never written.         fails: G5 G6 G8
//   P5       the gate reads the NHL key, `FIELD_V2_SOURCES.nhl`: right where nhl equals nba in a case, wrong in the cases built to differ.                     fails: G1 G2 G5 G6 G8
//   P6       the clauses are joined with `||`: it returns when EITHER holds.                                                                                    fails: G3 G4 G5 G6 G8
//   P7       the `RELAY_HEALTHY` guard that was already there is removed: an unhealthy relay is asked (G7 runs with V2 not owning NBA, so the new gate lets it through). fails: G7
//   P8       the gate sits AFTER `await fetchNBAScoreboardViaRelay()` inside the callback: the request is made before the gate is reached.                      fails: G1 G2
//   P9       the existing branch loses its V2 clause, `if (RELAY_PRIMARY) {`: with V2 on and debug on, the relay's number would overwrite the V2 table (G3 keeps its source). fails: G3
//   Y        the dead-code cleanup someone would do: `relayNBAScores` (its declaration and its one write) is removed. The cut starts at that declaration, so no case runs and the coverage assertion fails.   fails: G1 G2 G3 G4 G5 G6 G7 G8 coverage
//   Y2       a second copy of the cut's start anchor is added in a comment: the cut refuses a non-unique anchor, no case runs, coverage fails.                   fails: G1 G2 G3 G4 G5 G6 G7 G8 coverage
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

const GATE = '  if (FIELD_V2_SOURCES.nba && !FIELD_DEBUG) return;\n';
const HEALTH = 'async function fetchNBARelayScores() {\n  if (!RELAY_HEALTHY) return;\n';
const AFTER_AWAIT = '    const games = await fetchNBAScoreboardViaRelay();\n    let disc = 0;\n';
const WRITE_BRANCH = '      if (RELAY_PRIMARY && !FIELD_V2_SOURCES.nba) {\n';
const DECL = 'const relayNBAScores = {};\n';
const WRITE = '      relayNBAScores[key] = g;\n';

const EXPECT = {
  control: [],
  P1: ['G1', 'G2'],
  P2: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G8'],
  P3: ['G3', 'G4'],
  P4: ['G5', 'G6', 'G8'],
  P5: ['G1', 'G2', 'G5', 'G6', 'G8'],
  P6: ['G3', 'G4', 'G5', 'G6', 'G8'],
  P7: ['G7'],
  P8: ['G1', 'G2'],
  P9: ['G3'],
  Y: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'coverage'],
  Y2: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'coverage'],
};
const VARIANTS = [
  { id: 'control', what: 'the file as it is', text: HTML },
  { id: 'P1', what: 'the gate line removed', text: edit('P1', [[GATE, '']]) },
  { id: 'P2', what: 'the gate inverted', text: edit('P2', [[GATE, '  if (!(FIELD_V2_SOURCES.nba && !FIELD_DEBUG)) return;\n']]) },
  { id: 'P3', what: 'the debug clause dropped', text: edit('P3', [[GATE, '  if (FIELD_V2_SOURCES.nba) return;\n']]) },
  { id: 'P4', what: 'the V2 clause dropped', text: edit('P4', [[GATE, '  if (!FIELD_DEBUG) return;\n']]) },
  { id: 'P5', what: 'the gate reads the NHL key', text: edit('P5', [[GATE, '  if (FIELD_V2_SOURCES.nhl && !FIELD_DEBUG) return;\n']]) },
  { id: 'P6', what: 'the clauses joined with ||', text: edit('P6', [[GATE, '  if (FIELD_V2_SOURCES.nba || !FIELD_DEBUG) return;\n']]) },
  { id: 'P7', what: 'the RELAY_HEALTHY guard removed', text: edit('P7', [[HEALTH, 'async function fetchNBARelayScores() {\n']]) },
  { id: 'P8', what: 'the gate sits after the request, inside the callback', text: edit('P8', [[GATE, ''], [AFTER_AWAIT, '    const games = await fetchNBAScoreboardViaRelay();\n    if (FIELD_V2_SOURCES.nba && !FIELD_DEBUG) return;\n    let disc = 0;\n']]) },
  { id: 'P9', what: "the existing branch loses its !FIELD_V2_SOURCES.nba", text: edit('P9', [[WRITE_BRANCH, '      if (RELAY_PRIMARY) {\n']]) },
  { id: 'Y', what: 'relayNBAScores removed (declaration and its one write)', text: edit('Y', [[DECL, ''], [WRITE, '']]) },
  { id: 'Y2', what: "a second copy of the cut's start anchor in a comment", text: edit('Y2', [[DECL, '// const relayNBAScores = {};\n' + DECL]]) },
];

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fetch-nba-relay-gate-mut-'));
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
      const a758 = [];
      const other = [];
      for (const l of failed) {
        const m = l.match(/A758\/(\w+)/);
        if (m) a758.push(m[1]);
        else if (l.includes('A758 — coverage')) a758.push('coverage');
        else other.push(l.trim().slice(0, 160));
      }
      const result = lines.find((l) => l.includes('── Results:'));
      resolve({ id: v.id, what: v.what, exit: code, a758: a758.sort(), other, resultsLine: result ? result.trim() : null });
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
  const ok = JSON.stringify(r.a758) === JSON.stringify([...declared].sort()) && r.other.length === 0 && r.resultsLine !== null;
  if (!ok) mismatches += 1;
  console.log(`${r.id.padEnd(8)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${r.what}`);
  console.log(`         declared: ${declared.length ? declared.join(' ') : '(none fail)'}    observed: ${r.a758.length ? r.a758.join(' ') : '(none fail)'}${r.other.length ? `    OTHER FAILURES: ${r.other.join(' | ')}` : ''}`);
  console.log(`         smoke: ${r.resultsLine === null ? 'NO RESULTS LINE (exit ' + r.exit + ')' : r.resultsLine}`);
  rows.push({ id: r.id, what: r.what, declared, observed: r.a758, otherFailures: r.other, smokeResults: r.resultsLine, ok });
}
const mutants = VARIANTS.length - 1;
const line = `coverage: ${VARIANTS.length} variants (1 control, ${mutants} mutants), each a full run of smoke.js on an edited copy of index.html; ${VARIANTS.length - mismatches} of ${VARIANTS.length} as declared; anchors unique and applied: ${anchorsChecked} of ${anchorsChecked}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-07', method: 'smoke.js on edited copies of index.html; the failing A758 assertion ids read from its own output', coverage: line, rows }, null, 1)}\n`);
fs.rmSync(root, { recursive: true, force: true });
process.exit(mismatches === 0 ? 0 : 1);
