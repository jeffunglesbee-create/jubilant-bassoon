#!/usr/bin/env node
// Mutation proof for smoke assertion A759 (a game card writes the size of the bundle it was given as data-streams: EXECUTED helper cases, and the card root tag) and for the page text it pins.
//
//   node outbox/stream-bundle-marker-mutation-2026-12-07.mjs [--json-out <path>]       (from the repo root; no network; index.html must be in sync with src/legacy/field.js)
//
// Each variant is a copy of index.html with ONE edit (Q3: two edits that belong together); the real smoke.js runs on the copy (`node smoke.js <copy>`) and the assertions that fail are read from its own
// output. The control is the unedited file. The text under test is the helper `function streamBundleSize(g){ ... }` and the attribute ` data-streams="${streamBundleSize(g)}"` on the card root tag
// (CC-CMD-2026-12-03-layer1-layer3-masked-reds, Task 10).
//
// THE ASSERTIONS. K1..K12 run the real helper on designed inputs (an array counts its length whatever its entries; a string, an array-like, a null or absent `streams` and a null game are 0; five entries
// are 5, not the 3 chips a row shows). R1 reads the card root tag, cut from the template, and requires the helper's call, with `g`, exactly once. `coverage` is the last assertion, `A759 — coverage`.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run on the fixed source (Rule 90 / Rule 100). "fails" = the A759 assertion ids that must go red, and NO other assertion of smoke.js may.
// (Before the fix was synced into index.html, smoke.js was run on the file without the helper and without the attribute: K1..K12, R1 and coverage were all red. That run is in the session doc.)
//   control  the file as it is.                                                                                                                              fails: none
//   Q1       the attribute is removed from the root tag.                                                                                                       fails: R1
//   Q2       the attribute calls the helper with another argument, streamBundleSize(sec).                                                                       fails: R1
//   Q3       the attribute moves off the root tag onto the .stream-row div: the page still writes it, on the wrong element.                                      fails: R1
//   Q4       the attribute is the constant 0.                                                                                                                   fails: R1
//   Q5       the attribute is computed from the rendered chips, `(streamsHTMLCapped(g.streams,3).match(/stream-chip/g)||[]).length`: a value derived from the subject it is meant to check; the pin names the helper.  fails: R1
//   Q6       the attribute is written twice on the root tag.                                                                                                    fails: R1
//   Q7       the helper loses its Array.isArray guard: a string's length (K6) and an array-like's (K7) are read.                                                 fails: K6 K7
//   Q8       the helper reads `g.stream`: no bundle is ever seen.                                                                                              fails: K1 K8 K11 K12
//   Q9       the helper returns length + 1.                                                                                                                    fails: K1 K2 K8 K11 K12
//   Q10      the helper caps the count at 3, the number of chips a row draws.                                                                                  fails: K11
//   Q11      the helper returns the constant 1.                                                                                                                fails: K1 K2 K3 K4 K5 K6 K7 K8 K9 K10 K11
//   Q12      the helper's declaration is renamed: the cut cannot find it, so no case runs; the coverage assertion (which needs a run) fails.                    fails: K1 K2 K3 K4 K5 K6 K7 K8 K9 K10 K11 K12 coverage
//   Q13      a second copy of the helper's declaration text is added in a comment: the cut refuses a non-unique anchor, no case runs, coverage fails.            fails: K1 K2 K3 K4 K5 K6 K7 K8 K9 K10 K11 K12 coverage
//   Q14      the root tag's closing text (`style="--i:${gi}">`) gains a space: the cut cannot find the end of the tag, so R1 and coverage fail. (A759 aside, the page's own pin on `style="--i:${gi}"` still holds.)  fails: R1 coverage
// A variant whose failing set differs from the declaration is a MISMATCH and is investigated, not explained (Rule 77). The harness asserts that every anchor it edits occurs exactly once and that the edit
// changed the text; a run that printed no results line is a MISMATCH, never a pass.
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

const HELPER = 'function streamBundleSize(g){ return Array.isArray(g && g.streams) ? g.streams.length : 0; }\n';
const ATTR_TAIL = ' data-streams="${streamBundleSize(g)}"${g._gameImportance?';
const ROW = '<div class="stream-row">${window.innerWidth<=600?buildMobileSmartChip(g.streams)';
const ROOT_END = 'style="--i:${gi}">';
const helper = (body) => `function streamBundleSize(g){ ${body} }\n`;

const K = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9', 'K10', 'K11', 'K12'];
const EXPECT = {
  control: [],
  Q1: ['R1'], Q2: ['R1'], Q3: ['R1'], Q4: ['R1'], Q5: ['R1'], Q6: ['R1'],
  Q7: ['K6', 'K7'],
  Q8: ['K1', 'K8', 'K11', 'K12'],
  Q9: ['K1', 'K2', 'K8', 'K11', 'K12'],
  Q10: ['K11'],
  Q11: K.filter((k) => k !== 'K12'),
  Q12: [...K, 'coverage'],
  Q13: [...K, 'coverage'],
  Q14: ['R1', 'coverage'],
};
const VARIANTS = [
  { id: 'control', what: 'the file as it is', text: HTML },
  { id: 'Q1', what: 'the attribute removed from the root tag', text: edit('Q1', [[ATTR_TAIL, '${g._gameImportance?']]) },
  { id: 'Q2', what: 'the attribute calls the helper with another argument', text: edit('Q2', [[ATTR_TAIL, ' data-streams="${streamBundleSize(sec)}"${g._gameImportance?']]) },
  { id: 'Q3', what: 'the attribute moved to the .stream-row div', text: edit('Q3', [[ATTR_TAIL, '${g._gameImportance?'], [ROW, '<div class="stream-row" data-streams="${streamBundleSize(g)}">${window.innerWidth<=600?buildMobileSmartChip(g.streams)']]) },
  { id: 'Q4', what: 'the attribute is the constant 0', text: edit('Q4', [[ATTR_TAIL, ' data-streams="0"${g._gameImportance?']]) },
  { id: 'Q5', what: 'the attribute computed from the rendered chips', text: edit('Q5', [[ATTR_TAIL, ' data-streams="${(streamsHTMLCapped(g.streams,3).match(/stream-chip/g)||[]).length}"${g._gameImportance?']]) },
  { id: 'Q6', what: 'the attribute written twice on the root tag', text: edit('Q6', [[ATTR_TAIL, ' data-streams="${streamBundleSize(g)}" data-streams="${streamBundleSize(g)}"${g._gameImportance?']]) },
  { id: 'Q7', what: 'the helper loses its Array.isArray guard', text: edit('Q7', [[HELPER, helper('return g && g.streams ? g.streams.length : 0;')]]) },
  { id: 'Q8', what: 'the helper reads g.stream', text: edit('Q8', [[HELPER, helper('return Array.isArray(g && g.stream) ? g.stream.length : 0;')]]) },
  { id: 'Q9', what: 'the helper returns length + 1', text: edit('Q9', [[HELPER, helper('return Array.isArray(g && g.streams) ? g.streams.length + 1 : 0;')]]) },
  { id: 'Q10', what: 'the helper caps the count at 3', text: edit('Q10', [[HELPER, helper('return Array.isArray(g && g.streams) ? Math.min(3, g.streams.length) : 0;')]]) },
  { id: 'Q11', what: 'the helper returns the constant 1', text: edit('Q11', [[HELPER, helper('return 1;')]]) },
  { id: 'Q12', what: "the helper's declaration renamed", text: edit('Q12', [[HELPER, HELPER.replace('streamBundleSize', 'streamBundleSizeX')]]) },
  { id: 'Q13', what: "a second copy of the helper's declaration text in a comment", text: edit('Q13', [[HELPER, '// function streamBundleSize(g){ }\n' + HELPER]]) },
  { id: 'Q14', what: "the root tag's closing text gains a space", text: edit('Q14', [[ROOT_END, 'style="--i:${gi}" >']]) },
];

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stream-bundle-mut-'));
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
      const a759 = [];
      const other = [];
      for (const l of failed) {
        const m = l.match(/A759\/(\w+)/);
        if (m) a759.push(m[1]);
        else if (l.includes('A759 — coverage')) a759.push('coverage');
        else other.push(l.trim().slice(0, 160));
      }
      const result = lines.find((l) => l.includes('── Results:'));
      resolve({ id: v.id, what: v.what, exit: code, a759: a759.sort(), other, resultsLine: result ? result.trim() : null });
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
  const ok = JSON.stringify(r.a759) === JSON.stringify([...declared].sort()) && r.other.length === 0 && r.resultsLine !== null;
  if (!ok) mismatches += 1;
  console.log(`${r.id.padEnd(8)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${r.what}`);
  console.log(`         declared: ${declared.length ? declared.join(' ') : '(none fail)'}    observed: ${r.a759.length ? r.a759.join(' ') : '(none fail)'}${r.other.length ? `    OTHER FAILURES: ${r.other.join(' | ')}` : ''}`);
  console.log(`         smoke: ${r.resultsLine === null ? 'NO RESULTS LINE (exit ' + r.exit + ')' : r.resultsLine}`);
  rows.push({ id: r.id, what: r.what, declared, observed: r.a759, otherFailures: r.other, smokeResults: r.resultsLine, ok });
}
const mutants = VARIANTS.length - 1;
const line = `coverage: ${VARIANTS.length} variants (1 control, ${mutants} mutants), each a full run of smoke.js on an edited copy of index.html; ${VARIANTS.length - mismatches} of ${VARIANTS.length} as declared; anchors unique and applied: ${anchorsChecked} of ${anchorsChecked}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-07', method: 'smoke.js on edited copies of index.html; the failing A759 assertion ids read from its own output', coverage: line, rows }, null, 1)}\n`);
fs.rmSync(root, { recursive: true, force: true });
process.exit(mismatches === 0 ? 0 : 1);
