#!/usr/bin/env node
// Mutation proof for smoke A754 (the boot starts ONE schedule run; a snapshot restore never paints over fresh cards): each edit of the code, or of what the assertions rest on, must
// turn exactly the assertions it should red, and no others.
//
//   node outbox/boot-one-run-mutation-2026-12-04.mjs [--json-out <path>]      (run from the repo root: it copies index.html, mutates the COPY, and runs `node smoke.js <copy>`)
//
// Verified: 2026-12-04, method: this script against the index.html in the working tree, conditions: smoke.js reads every other file relative to the repo root, so only index.html varies.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). A754 cases: R1..R7 execute the real restoreSnapshot() (R1 paints, R2 sentinel set while the
// read is in flight, R3 sentinel set at the call, R4 no snapshot, R5 another path, R6 older than 6 h, R7 the read throws); K1..K4 execute the real kick statement; B1 is the structural
// pin; "A754" is the coverage assertion (every case executed, the real source cut). A408 pins the kick's text.
//   M1  the sentinel guard removed                   -> the snapshot paints over fresh cards: R2 and R3 red (value true, three paints). R1 and R4..R7 never reach the guard's effect.
//   M2  the guard inverted (paint only when ready)   -> R1 red (nothing on screen: returns false, no paint), R2 and R3 red (ready: paints). R4..R7 return before it; R6 returns false
//                                                       at the guard instead of the age check, with the same outcome, so it passes.
//   M3  the guard checked BEFORE the read            -> the check sees "not ready" at the call (the sentinel is set during the read), so it fixes nothing: R2 red. R3 (set at the call)
//                                                       passes, which is why R2 exists.
//   M4  the guard returns true                       -> a skipped restore reports that it restored: R2 and R3 red (value true, nothing painted).
//   M5  the kick starts a second run (the old wire)  -> fetchSchedule() called from the kick: K1..K4 red (runs 1), B1 red (a top-level fetchSchedule( call), A408 red (its pin).
//   M6  the kick marks Live after a FAILED boot run  -> K4 red (marks [0,1]); A408 red.
//   M7  the kick no longer waits for the restore     -> K2 red (the handoff runs when the boot run completes first: [1,1]); K1, K3, K4 unchanged; A408 red.
//                                                       The mutant's text keeps the literal `restoreSnapshot().finally(`: every A754 cut, B1 and A695 read it.
//   M8  the boot statement does not capture its run  -> only B1 can see it (the kick cases stub _bootSchedule): B1 red. The real page would throw a ReferenceError at the kick.
//   M9  the boot statement declared AFTER the kick   -> a temporal dead zone on the real page; only B1 (declared before the kick) sees it: B1 red.
//   M10 a second top-level run, fetchSchedule();     -> B1 red (top-level fetchSchedule( calls 1).
//   M11 a second top-level goToDate(TODAY_ISO);      -> B1 red (starts 2).
//   M12 the guard and the URL check swapped          -> EQUIVALENT: both return false, so no case can tell. Declared to survive; listed so "no mutant survived" is not claimed.
//
// FIRST RUN (kept as outbox/boot-one-run-mutation-firstrun-2026-12-04.{txt,json}): 11 of 13 as declared, two mismatches, both investigated before anything was changed (Rule 77).
//   M10 observed [] where [A754/B1] was declared: NOT CAUGHT. Cause, reproduced with one command: B1's top-level-call regex consumed a line's first character with `[^\s/]`, so it could
//       never match a line that STARTS with `fetchSchedule(`; `fetchSchedule();` at column 0 passed. A defect in the assertion, found only because the mutation was run. The regex now
//       excludes by lookahead (`^(?!async function |function |[\s/])(?:(?!\/\/).)*\bfetchSchedule\(`) and the declaration for M10 stands.
//   M7 observed 15 failing assertions where [A408, A754/K2] was declared. Cause: the first draft of the mutant's text, `restoreSnapshot(); _bootSchedule.then(...)`, no longer contained the
//       literal `restoreSnapshot().finally(` that every A754 cut, B1 and A695 read, so extraction failed and everything downstream went red. The mutation did two things; the declaration
//       described one. The mutant now changes only what it says (above) and the declaration stands.
// Not mutated, and so not claimed: goToDate()'s own body (the boot promise resolving after the run), and the behaviour in a real browser, which
// outbox/boot-one-run-proof-2026-12-04.mjs measures against the bundled page (before, after, and after-without-the-guard).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const SRC = path.join(REPO, 'index.html');
const html = fs.readFileSync(SRC, 'utf8');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();

const GUARD = '    if (window._fieldDataReady) return false; // fresh cards are already on screen: a snapshot would only paint older ones over them\n';
const URLCHK = '    if (snap.url && snap.url !== location.pathname) return false;\n';
const READ = '    const bucket = currentBucket();\n    const snap = await idbGet(FIELD_SNAPSHOT_STORE, bucket);\n';
const KICK = 'restoreSnapshot().finally(() => { _bootSchedule.then(markFreshnessLive); });';
const BOOT = 'const _bootSchedule = goToDate(TODAY_ISO);';
const R = ['A754/R1', 'A754/R2', 'A754/R3', 'A754/R4', 'A754/R5', 'A754/R6', 'A754/R7'];
const K = ['A754/K1', 'A754/K2', 'A754/K3', 'A754/K4'];
const EXPECTED_A754_LINES = R.length + K.length + 2; // + B1 + the coverage assertion

const MUTANTS = [
  { id: 'M1', what: 'the sentinel guard removed', edits: [[GUARD, '']], declared: ['A754/R2', 'A754/R3'] },
  { id: 'M2', what: 'the guard inverted (paint only when ready)', edits: [[GUARD, GUARD.replace('if (window._fieldDataReady)', 'if (!window._fieldDataReady)')]], declared: ['A754/R1', 'A754/R2', 'A754/R3'] },
  { id: 'M3', what: 'the guard checked before the read, not after', edits: [[GUARD, ''], [READ, '    const bucket = currentBucket();\n    if (window._fieldDataReady) return false;\n    const snap = await idbGet(FIELD_SNAPSHOT_STORE, bucket);\n']], declared: ['A754/R2'] },
  { id: 'M4', what: 'the guard returns true', edits: [[GUARD, GUARD.replace('return false', 'return true')]], declared: ['A754/R2', 'A754/R3'] },
  { id: 'M5', what: 'the kick starts a second run (the old wire)', edits: [[KICK, 'restoreSnapshot().finally(() => { fetchSchedule().then(markFreshnessLive); });']], declared: ['A408', ...K, 'A754/B1'] },
  { id: 'M6', what: 'the kick marks Live after a failed boot run', edits: [[KICK, 'restoreSnapshot().finally(() => { _bootSchedule.finally(markFreshnessLive); });']], declared: ['A408', 'A754/K4'] },
  { id: 'M7', what: 'the kick no longer waits for the restore', edits: [[KICK, 'restoreSnapshot().finally(() => {}); _bootSchedule.then(markFreshnessLive);']], declared: ['A408', 'A754/K2'] },
  { id: 'M8', what: 'the boot statement does not capture its run', edits: [[BOOT, 'goToDate(TODAY_ISO);']], declared: ['A754/B1'] },
  { id: 'M9', what: 'the boot statement declared after the kick', edits: [[BOOT, 'void 0;'], [KICK, `${KICK}\n${BOOT}`]], declared: ['A754/B1'] },
  { id: 'M10', what: 'a second top-level run, fetchSchedule();', edits: [[KICK, `${KICK}\nfetchSchedule();`]], declared: ['A754/B1'] },
  { id: 'M11', what: 'a second top-level goToDate(TODAY_ISO);', edits: [[KICK, `${KICK}\ngoToDate(TODAY_ISO);`]], declared: ['A754/B1'] },
  { id: 'M12', what: 'the guard and the URL check swapped (equivalent mutant)', edits: [[URLCHK + GUARD, GUARD + URLCHK]], declared: [], equivalent: true },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
const failing = (out) => [...out.matchAll(/^\s*❌ (A\d+(?:\/[A-Za-z0-9]+)?) /gm)].map((m) => m[1]);
const a754Lines = (out) => (out.match(/^\s*(?:✅|❌) A754(?:\/[A-Za-z0-9]+)? /gm) || []).length;
const totals = (out) => { const m = /Results: (\d+) passed, (\d+) failed/.exec(out); return m ? { passed: Number(m[1]), failed: Number(m[2]) } : null; };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// Apply a mutant's edits in order. Every anchor must occur EXACTLY ONCE in the text as it stands at that step, or the run aborts before smoke is touched: a mutation that was not
// applied would report "not caught" for nothing, and a gate that passes on clean source proves nothing (Rule 90's corollary for harnesses).
function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 90))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

function runSmoke(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `bor-${label}-`));
  const file = path.join(dir, 'index.html');
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, ['smoke.js', file], { cwd: REPO, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  return { out, failed: failing(out), totals: totals(out), a754: a754Lines(out), status: r.status };
}

const results = [];
let bad = 0;

// every mutant is built (and so every anchor checked) before the first smoke run
const built = MUTANTS.map((m) => ({ m, text: applyEdits(html, m.edits, m.id) }));

const control = runSmoke('control', html);
const controlOk = control.failed.length === 0 && !!control.totals && control.totals.failed === 0 && control.a754 === EXPECTED_A754_LINES;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  smoke on the unmutated copy: ${control.totals ? `${control.totals.passed} passed, ${control.totals.failed} failed` : 'no totals line'}; A754 assertions printed: ${control.a754} (declared ${EXPECTED_A754_LINES}); failing: [${control.failed.join(', ')}]`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, failed: control.failed, totals: control.totals, a754: control.a754 });

let applied = 0;
for (const { m, text } of built) {
  applied += 1; // applyEdits aborts the whole run when an anchor is missing or not unique, so reaching here means applied
  const r = runSmoke(m.id, text);
  const ok = r.status !== null && same(r.failed, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${r.failed.join(', ')}]${r.totals ? `  (${r.totals.passed} passed, ${r.totals.failed} failed)` : '  (no totals line)'}`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: r.failed, ok, equivalent: !!m.equivalent, totals: r.totals });
}

const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${applied} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; A754 prints ${control.a754} assertions in the control`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'smoke.js over a mutated copy of index.html', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 && applied === MUTANTS.length ? 0 : 1);
