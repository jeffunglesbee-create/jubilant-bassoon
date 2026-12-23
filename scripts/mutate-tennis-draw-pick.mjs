#!/usr/bin/env node
// Rule 90 for the run-time Draw-tab decision (A-TDRAW-16/17/18/22/23 in smoke.js).
//
// Those assertions decide whether a tournament gets a Draw tab from the rows on
// today's card (`round_name`, `status`), not from its name. A check that has only
// ever passed has proven nothing, so each mutation below breaks one thing the
// decision depends on and the named assertions must go red.
//
// MUTATES A COPY of index.html in a temp directory and runs `node smoke.js <copy>`.
// Nothing in the repo is written, so it runs on a dirty tree and cannot leave a
// mutated page behind. (index.html is what the assertions read: the script block is
// byte-identical to src/legacy/field.js after scripts/sync-source.mjs.)
//
// THE HARNESS CHECKS ITSELF FIRST, because NOT CAUGHT with no mutation applied is
// worse than no test (Rule 90's corollary):
//   - CONTROL: the unmutated copy must pass smoke with 0 failures, so a red can only
//     come from the mutation;
//   - every anchor must occur exactly once, and its replacement must be present in
//     the mutated text, or the run is a HARNESS DEFECT and says so.
//
// M12..M26 are the mutants a 2026-11-26 review found by hand that ESCAPED the
// first 11 (the suite stayed green): live rows always counting, a postponed or
// walkover row dropped, the named-event default rank changed, the 250s ranked
// with the 500s, the nav fed from one feed only, the doubles filters removed,
// candidates keyed by name, the scope widened. Each is expected to turn red the
// case that was written for it (a case id in `expect`), so a mutant that the
// OLD text pins catch but no behaviour case catches is still NOT CAUGHT here.
//
// Coverage is printed (Rule 91): `ran N mutations, caught M of N`. A NOT CAUGHT
// line says which assertions went red instead, so "red on a text pin only" is
// visible as such.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'index.html');
const original = fs.readFileSync(SRC, 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mutate-tennis-draw-'));
const copy = path.join(tmp, 'index.html');

const runSmoke = (text) => {
  fs.writeFileSync(copy, text);
  try { return { code: 0, out: execFileSync('node', [path.join(ROOT, 'smoke.js'), copy], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }) }; }
  catch (e) { return { code: e.status ?? 1, out: `${e.stdout || ''}${e.stderr || ''}` }; }
};
// smoke prints `  ❌ <label> — <detail>` for a failure; the ids are the first token of the label.
// The case id may carry a hyphen and lower case (`I-count`, `NM1`), so the class is not [A-Z0-9]:
// a narrower one read `A-TDRAW-22/I-count` as `A-TDRAW-22/I` and credited the wrong case.
const redIds = (out) => out.split('\n').filter((l) => l.includes('❌')).map((l) => (/❌ (A-TDRAW-\d+(?:\/[A-Za-z0-9-]+)?)/.exec(l) || [])[1]).filter(Boolean);
// Every red assertion's first token, for the "red instead" line (a mutation can turn red something that is not an A-TDRAW check).
const anyRed = (out) => out.split('\n').filter((l) => l.includes('❌')).map((l) => (/❌ (\S+)/.exec(l) || [])[1]).filter(Boolean);

const PRED = '    if (!_tennisRowInMainDraw(m)) continue;\n';
const BODY = "  return _TENNIS_MAIN_DRAW_ROUNDS.includes(String(m?.round_name)) && String(m?.status) !== 'cancelled';";
const PICK = ['A-TDRAW-22/B', 'A-TDRAW-22/N1', 'A-TDRAW-22/R2'];
const MUTATIONS = [
  { name: 'M1  the predicate line is deleted from the pick (the exact line the fix added)',
    anchor: PRED, replace: '',
    expect: ['A-TDRAW-22/A1', 'A-TDRAW-22/A2', 'A-TDRAW-22/E', 'A-TDRAW-22/G', 'A-TDRAW-22/B2', 'A-TDRAW-22/D', 'A-TDRAW-22/H', 'A-TDRAW-22/J', 'A-TDRAW-17'] },
  { name: 'M2  a Davis Cup exclusion by name comes back',
    anchor: PRED, replace: PRED + "    if (/^(Davis Cup|Billie Jean King Cup Group I)$/.test(t.name || '')) continue;\n",
    expect: PICK },
  { name: 'M3  the predicate is always true',
    anchor: BODY, replace: '  return true;',
    expect: ['A-TDRAW-22/A1', 'A-TDRAW-22/A2', 'A-TDRAW-22/E', 'A-TDRAW-22/G', 'A-TDRAW-22/B2', 'A-TDRAW-22/D', 'A-TDRAW-22/H', 'A-TDRAW-22/J', 'A-TDRAW-17'] },
  { name: 'M4  the predicate is always false (the pick can never be non-null)',
    anchor: BODY, replace: '  return false;',
    expect: ['A-TDRAW-22/A3', 'A-TDRAW-22/B', 'A-TDRAW-22/F', 'A-TDRAW-22/I', 'A-TDRAW-22/N1', 'A-TDRAW-22/R2', 'A-TDRAW-17'] },
  { name: 'M5  cancelled rows count as main-draw matches',
    anchor: " && String(m?.status) !== 'cancelled';", replace: ';',
    expect: ['A-TDRAW-22/G', 'A-TDRAW-22/J', 'A-TDRAW-17'] },
  { name: 'M6  one round name is misspelled against the relay vocabulary (Quarterfinals -> Quarter-finals)',
    anchor: "                                  'Quarterfinals', 'Semifinals', 'Final'];", replace: "                                  'Quarter-finals', 'Semifinals', 'Final'];",
    expect: ['A-TDRAW-17', 'A-TDRAW-22/B', 'A-TDRAW-22/I', 'A-TDRAW-22/N1', 'A-TDRAW-22/R2'] },
  { name: 'M7  a named event is no longer rankable by default',
    anchor: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 2) : null)', replace: '(_TENNIS_DRAW_NAMED_RANK[t.name]) : null)',
    expect: ['A-TDRAW-16', 'A-TDRAW-22/B', 'A-TDRAW-22/I', 'A-TDRAW-22/N1', 'A-TDRAW-22/R2'] },
  { name: 'M8  the Finals lose their rank-1 preference',
    anchor: "  'ATP Finals': 1, 'WTA Finals': 1,\n};", replace: "  'ATP Finals': 2, 'WTA Finals': 2,\n};",
    expect: ['A-TDRAW-16', 'A-TDRAW-22/K'] },
  { name: 'M9  the sentence "played as ties" comes back for an empty rounds array',
    anchor: "    host.innerHTML = `<div class=\"wct-loading\">${_tdtEsc(res.pick.name)} — today's card lists a main-draw match,`\n      + ` but the relay serves no main-draw round for ${_tdtEsc(d.season)}`\n      + ` (rows served: ${_tdtEsc(d.editionMatches)}, none counted in a main-draw round).</div>`;",
    replace: "    host.innerHTML = `<div class=\"wct-loading\">${_tdtEsc(res.pick.name)} is played as ties, not as a single draw — ${d.editionMatches} matches this season, none of them in a knockout round.</div>`;",
    expect: ['A-TDRAW-22/R1', 'A-TDRAW-18'] },
  { name: 'M10 the predicate is renamed away from the name the relay replay reads',
    anchor: 'function _tennisRowInMainDraw(m){', replace: 'function _rowInDraw(m){',
    expect: ['A-TDRAW-23', 'A-TDRAW-17'] },
  { name: 'M11 a picker declaration moves inside a function (no longer top-level)',
    anchor: 'const _TENNIS_DRAW_TIER_RANK = {', replace: 'if (true) { var _x = 0; }\n  const _TENNIS_DRAW_TIER_RANK = {',
    expect: ['A-TDRAW-23'] },
  { name: 'M12 a postponed main-draw row stops counting (the relay keeps it: it drops only cancelled)',
    anchor: " && String(m?.status) !== 'cancelled';", replace: " && String(m?.status) !== 'cancelled' && String(m?.status) !== 'postponed';",
    expect: ['A-TDRAW-22/P1', 'A-TDRAW-17'] },
  { name: 'M13 a walkover main-draw row stops counting (same: the relay keeps it)',
    anchor: " && String(m?.status) !== 'cancelled';", replace: " && String(m?.status) !== 'cancelled' && String(m?.status) !== 'walkover';",
    expect: ['A-TDRAW-22/P2', 'A-TDRAW-17'] },
  { name: 'M14 every live row counts as a main-draw match, whatever its round_name (the round-robin defect, reopened)',
    anchor: " && String(m?.status) !== 'cancelled';", replace: " && String(m?.status) !== 'cancelled' || String(m?.status) === 'live';",
    expect: ['A-TDRAW-22/L1', 'A-TDRAW-22/L2', 'A-TDRAW-22/NM3', 'A-TDRAW-17'] },
  { name: 'M15 the nav is fed by the by-date rows only (the merged live rows are dropped)',
    anchor: '    _tennisRevealDrawNav(rows);\n', replace: '    _tennisRevealDrawNav(dayRows.filter(_tennisTierAllowed));\n',
    expect: ['A-TDRAW-22/NM1'] },
  { name: 'M16 the nav is fed by the live rows only (the by-date card is dropped)',
    anchor: '    _tennisRevealDrawNav(rows);\n', replace: '    _tennisRevealDrawNav(liveRows.filter(_tennisTierAllowed));\n',
    expect: ['A-TDRAW-22/NM2'] },
  { name: 'M17 the pick ignores is_doubles (the text the doubles pin looks for is still there)',
    anchor: '  for (const m of rows || []) {\n    const t = m?.tournament;\n',
    replace: '  for (const m0 of rows || []) {\n    const m = { ...m0, is_doubles: false };\n    const t = m?.tournament;\n',
    expect: ['A-TDRAW-22/D1'] },
  { name: 'M18 the pick stops skipping Doubles/Boys/Girls/Wheelchair/Quad by tournament name (the regex text stays)',
    anchor: "    if (/Doubles|Boys|Girls|Wheelchair|Quad/i.test(t.name || '')) continue;\n",
    replace: "    if (/Doubles|Boys|Girls|Wheelchair|Quad/i.test('')) continue;\n",
    expect: ['A-TDRAW-22/D2'] },
  { name: 'M19 a named event\'s default rank is 3 (level with the 250s) instead of 2',
    anchor: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 2) : null)', replace: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 3) : null)',
    expect: ['A-TDRAW-22/I', 'A-TDRAW-22/I-count'] },
  { name: 'M20 a named event\'s default rank is 0 (level with a slam)',
    anchor: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 2) : null)', replace: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 0) : null)',
    expect: ['A-TDRAW-22/I-slam'] },
  { name: 'M21 a named event\'s default rank is 1 (level with a 1000)',
    anchor: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 2) : null)', replace: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 1) : null)',
    expect: ['A-TDRAW-22/I-1000'] },
  { name: 'M22 a named event\'s default rank is 9 (below everything)',
    anchor: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 2) : null)', replace: '(_TENNIS_DRAW_NAMED_RANK[t.name] ?? 9) : null)',
    expect: ['A-TDRAW-22/I', 'A-TDRAW-22/I-rev', 'A-TDRAW-22/I-count'] },
  { name: 'M23 the 250s are ranked with the 500s (atp_250 and wta_250 at 2)',
    anchor: '  atp_500: 2, wta_500: 2, atp_250: 3, wta_250: 3,\n', replace: '  atp_500: 2, wta_500: 2, atp_250: 2, wta_250: 2,\n',
    expect: ['A-TDRAW-22/I', 'A-TDRAW-22/I-count'] },
  { name: 'M24 candidate tournaments are keyed by name instead of by id',
    anchor: '    const prev = seen.get(t.id);\n    if (!prev) seen.set(t.id, { id: t.id,', replace: '    const prev = seen.get(t.name);\n    if (!prev) seen.set(t.name, { id: t.id,',
    expect: ['A-TDRAW-22/ID'] },
  { name: 'M25 the scope is widened: challenger is admitted as a tier (in the tier set and the rank table)',
    edits: [
      ["  'atp_500', 'wta_500', 'atp_250', 'wta_250',\n]);", "  'atp_500', 'wta_500', 'atp_250', 'wta_250', 'challenger',\n]);"],
      ['  atp_500: 2, wta_500: 2, atp_250: 3, wta_250: 3,\n', '  atp_500: 2, wta_500: 2, atp_250: 3, wta_250: 3, challenger: 4,\n'],
    ],
    expect: ['A-TDRAW-22/S1'] },
  { name: 'M26 the scope is widened: the named-event list admits every tournament name',
    anchor: 'const TENNIS_NAMED = /^(ATP Finals|WTA Finals|', replace: 'const TENNIS_NAMED = /^(.*|ATP Finals|WTA Finals|',
    expect: ['A-TDRAW-22/S1', 'A-TDRAW-22/S2'] },
  { name: 'M28 the empty-rounds parenthetical goes back to "N matches, none in a main-draw round" (prints "1 matches", and is false for an edition of cancelled rows)',
    anchor: '(rows served: ${_tdtEsc(d.editionMatches)}, none counted in a main-draw round)', replace: '(${_tdtEsc(d.editionMatches)} matches, none in a main-draw round)',
    expect: ['A-TDRAW-22/R1'] },
  // A NEUTRAL edit: behaviour-preserving, so smoke must STAY green. It proves the
  // A-TDRAW-18 check does not depend on how a comment is wrapped: a text search for
  // the old sentence ("played as ties") over the whole page went red on a comment
  // that quotes it on one line, and passed only because the real comment had been
  // hand-wrapped across two.
  { name: 'M27 (neutral) a comment quoting the old sentence on one line is added in the empty-rounds branch',
    anchor: '  if (!rounds.length) {\n', replace: '  if (!rounds.length) {\n    // (neutral edit: an old version of this branch said an event "is played as ties".)\n',
    neutral: true },
];

let harnessDefects = 0, notCaught = 0, caught = 0;
const control = runSmoke(original);
const controlRed = redIds(control.out);
const controlFailed = /Results: \d+ passed, (\d+) failed/.exec(control.out)?.[1];
console.log(`control (unmutated copy): smoke exit ${control.code}, ${controlFailed ?? '?'} failed`);
if (control.code !== 0 || controlFailed !== '0') {
  console.error(`HARNESS DEFECT — the control run is not green, so no red below would mean anything. Red: ${controlRed.join(', ') || '(unparsed)'}`);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(1);
}

// A mutation is one anchor/replace pair or several (`edits`). Every pair must find
// its anchor exactly once in the text it is applied to and must change that text,
// or nothing is mutated and the result is a harness defect, never a verdict.
const applyEdits = (m) => {
  const pairs = m.edits || [[m.anchor, m.replace]];
  let text = original;
  for (const [anchor, replace] of pairs) {
    const hits = text.split(anchor).length - 1;
    if (hits !== 1) return { error: `  ANCHOR      ${m.name}\n              anchor occurs ${hits} time(s), expected 1: ${JSON.stringify(anchor.slice(0, 60))}. NOTHING WAS MUTATED: a harness defect, not a result.` };
    const next = text.replace(anchor, () => replace);
    if (next === text || !next.includes(replace)) return { error: `  NOTAPPLIED  ${m.name}` };
    text = next;
  }
  return { text };
};

for (const m of MUTATIONS) {
  const applied = applyEdits(m);
  if (applied.error) { harnessDefects++; console.error(applied.error); continue; }
  const r = runSmoke(applied.text);
  const red = redIds(r.out);
  if (m.neutral) {
    if (r.code === 0) { caught++; console.log(`  stayed green ${m.name}\n              (a behaviour-neutral edit: smoke exit 0, as it must)`); }
    else { notCaught++; console.error(`  NOT NEUTRAL ${m.name}\n              smoke went red on a behaviour-neutral edit: ${anyRed(r.out).join(', ')}`); }
    continue;
  }
  const missing = m.expect.filter((id) => !red.includes(id));
  if (r.code === 0 || missing.length) {
    notCaught++;
    console.error(`  NOT CAUGHT  ${m.name}\n              still green: ${missing.join(', ') || '(all of them; smoke exit 0)'}\n              smoke exit ${r.code}; red instead: ${anyRed(r.out).join(', ') || '(nothing)'}`);
  } else {
    caught++;
    console.log(`  caught      ${m.name}\n              red: ${red.join(', ')}`);
  }
}

fs.rmSync(tmp, { recursive: true, force: true });
const after = fs.readFileSync(SRC, 'utf8');
if (after !== original) { console.error('FAIL: index.html changed during the run (it must not).'); process.exit(1); }
const ok = notCaught === 0 && harnessDefects === 0;
console.log(`\nran ${MUTATIONS.length} mutations, caught ${caught} of ${MUTATIONS.length} (a neutral edit counts when smoke stays green); not caught ${notCaught}; harness defects ${harnessDefects}.`);
if (ok) console.log('Every mutation asserted its anchor(s) unique and its effect present, a control run on the unmutated copy was green, and index.html was untouched.');
if (notCaught) console.error(`${notCaught} NOT CAUGHT: those are the assertions' real coverage, measured, and a defect of the check.`);
if (harnessDefects) console.error(`${harnessDefects} harness defect(s): those mutations were NOT applied, so they say nothing about the assertions.`);
process.exit(ok ? 0 : 1);
