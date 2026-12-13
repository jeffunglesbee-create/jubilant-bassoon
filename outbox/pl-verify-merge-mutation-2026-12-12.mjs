#!/usr/bin/env node
// Mutation harness for PL-VERIFY-001 (Rule 90). It breaks _plVerify.pushAllDataSport six ways in COPIES of
// index.html, runs smoke.js on each copy and reports which PL-VERIFY-001 assertions went red. A mutation whose
// anchor is missing or not unique stops the run (exit 2): a result is never printed for a mutation that did not
// happen. Control first: the unchanged file must read zero failed.
// Run from the repo root:  node outbox/pl-verify-merge-mutation-2026-12-12.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const fixed = fs.readFileSync('index.html', 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plv-mut-'));

function stop(msg) { console.error('HARNESS ERROR: ' + msg); process.exit(2); }
function count(hay, needle) { let n = 0; let i = hay.indexOf(needle); while (i >= 0) { n++; i = hay.indexOf(needle, i + 1); } return n; }
function unique(text, needle, what) {
  const n = count(text, needle);
  if (n !== 1) stop(what + ': anchor occurs ' + n + ' times, need exactly 1: ' + JSON.stringify(needle.slice(0, 90)));
}
function replaceOnce(text, from, to, what) {
  unique(text, from, what);
  const out = text.replace(from, () => to);
  if (out === text) stop(what + ': the replacement changed nothing');
  return out;
}
function replaceSpan(text, startAnchor, endAnchor, to, what) {
  unique(text, startAnchor, what + ' (start)');
  unique(text, endAnchor, what + ' (end)');
  const a = text.indexOf(startAnchor);
  const b = text.indexOf(endAnchor, a);
  if (b < a) stop(what + ': end anchor sits before the start anchor');
  const out = text.slice(0, a) + to + text.slice(b + endAnchor.length);
  if (out === text) stop(what + ': the replacement changed nothing');
  return out;
}

function runSmoke(name, text) {
  const file = path.join(dir, name + '.html');
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, ['smoke.js', file], { encoding: 'utf8', timeout: 180000 });
  if (r.error) stop('smoke did not run for ' + name + ': ' + r.error.message);
  const out = String(r.stdout) + '\n' + String(r.stderr);
  const res = out.match(/── Results: (\d+) passed, (\d+) failed/);
  if (!res) stop('no Results line from smoke for ' + name);
  const red = out.split('\n').filter((l) => l.includes('❌'));
  const plv = red.filter((l) => l.includes('PL-VERIFY-001'));
  const cases = plv.map((l) => {
    const m = l.match(/PL-VERIFY-001\/(C\d)/);
    return m ? m[1] : 'coverage';
  });
  return { passed: Number(res[1]), failed: Number(res[2]), plvRed: cases, otherRed: red.length - plv.length };
}

const START = 'if (!ex) { allData.sports.push(sport); return; }';
const END = 'ex.games.push(g);';
const mutants = [
  { id: 'M1', what: 'the original function restored (skip when the sport exists)',
    apply: (t) => replaceSpan(t, START, END, 'if (!ex) allData.sports.push(sport);', 'M1') },
  { id: 'M2', what: 'the once-only test removed (a repeat pushes a second copy)',
    apply: (t) => replaceOnce(t, 'if (!ex.games.some(x => x._id === g._id)) ex.games.push(g);', 'ex.games.push(g);', 'M2') },
  { id: 'M3', what: 'the games list is not made for an entry without one',
    apply: (t) => replaceOnce(t, '      if (!ex.games) ex.games = [];\n', '', 'M3') },
  { id: 'M4', what: 'the early return after appending a new sport removed',
    apply: (t) => replaceOnce(t, START, 'if (!ex) { allData.sports.push(sport); }', 'M4') },
  { id: 'M5', what: 'the game is put first in the entry instead of last',
    apply: (t) => replaceOnce(t, '!ex.games.some(x => x._id === g._id)) ex.games.push(g);', '!ex.games.some(x => x._id === g._id)) ex.games.unshift(g);', 'M5') },
  { id: 'M6', what: 'the once-only test reads the wrong key (g.id for g._id)',
    apply: (t) => replaceOnce(t, 'ex.games.some(x => x._id === g._id)', 'ex.games.some(x => x._id === g.id)', 'M6') },
];

const control = runSmoke('control', fixed);
console.log('control (index.html unchanged): ' + control.passed + ' passed, ' + control.failed + ' failed');
let caught = 0;
for (const m of mutants) {
  const mutated = m.apply(fixed);
  const r = runSmoke(m.id, mutated);
  const verdict = r.plvRed.length > 0 ? 'CAUGHT' : 'NOT CAUGHT';
  if (r.plvRed.length > 0) caught++;
  console.log(m.id + ' ' + m.what.padEnd(66) + ' applied: yes | PL-VERIFY-001 red: ' + (r.plvRed.join(' ') || 'none') +
    ' | other red: ' + r.otherRed + ' | ' + verdict);
}
console.log('coverage: mutants applied ' + mutants.length + ' of ' + mutants.length + ', caught ' + caught + ' of ' + mutants.length +
  '; control failed ' + control.failed);
process.exit(control.failed === 0 && caught === mutants.length ? 0 : 1);
