#!/usr/bin/env node
// Rule 90 for the section-label / injector-coverage check. The first mutation
// removes the bundesliga call site and reproduces the live defect exactly as it
// stood for two days: a FIELD_V2_SOURCES key whose games reach espnScores and
// render nothing, while the previous version of this check printed
// "6 key(s) have no injector" and PASSED.
//
// Anchor discipline: exactly-one-match asserted, replacement confirmed on disk,
// `git checkout --` to restore. Only field.js is mutated, so index.html is not
// touched and no sync is needed.
//
// L6 and L7 were added with the move of this check's comment reader onto the
// lexing scanner (docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md,
// Task 6), and were run against the regex reader FIRST: L6 is a false alarm
// there and L7 is not caught, so each fails on the code it replaces. The two
// rows have the opposite polarity to L1-L5:
//   L6 `green`  a change that moves no key and no label, written as comments the
//               block already allows. The gate must stay green. The regex reader
//               pairs the `/*` inside a `// ... /v2/*` comment with the next `*/`
//               in the block and deletes every key between them.
//   L7          the block stops being JavaScript the scanner can read. The gate
//               must refuse, naming the scan, instead of reading keys out of it.
// `edits` is a list of anchors for a row that has to change two places at once.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const SRC = 'src/legacy/field.js';
const sh = (c, a) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const dirty = sh('git', ['status', '--porcelain', '--', SRC]).trim();
if (dirty) { console.error(`FAIL — ${SRC} is dirty; refusing to mutate.\n${dirty}`); process.exit(1); }

const MUTATIONS = [
  { name: 'L1  the bundesliga call site is removed — the defect as it shipped',
    anchor: "  if (FIELD_V2_SOURCES.bundesliga) injectV2SportSection('bundesliga', 'Bundesliga');\n",
    replace: '',
    expect: 'NO INJECTOR bundesliga' },
  { name: 'L2  a call site label drifts from the map',
    anchor: "injectV2SportSection('seriea',   'Serie A')",
    replace: "injectV2SportSection('seriea',   'Serie A ')",
    expect: 'DRIFT     seriea' },
  { name: 'L3  a sport key loses its label',
    anchor: "  afl: 'Australian Football (AFL)', bundesliga: 'Bundesliga',",
    replace: "  bundesliga: 'Bundesliga',",
    expect: 'UNLABELLED afl' },
  { name: 'L4  the nhl call site is removed — the 2026-10-24 defect',
    anchor: "  if (FIELD_V2_SOURCES.nhl) injectV2SportSection('nhl', 'NHL');\n",
    replace: '',
    expect: 'NO INJECTOR nhl' },
  { name: 'L5  the nba call site is removed',
    anchor: "  if (FIELD_V2_SOURCES.nba) injectV2SportSection('nba', 'NBA');\n",
    replace: '',
    expect: 'NO INJECTOR nba' },
  { name: 'L6  two comments the block already allows, a "/v2/*" in a // comment and a later /* ... */, change no key — the gate stays green',
    green: true,
    edits: [
      { anchor: "  nba: true, nhl: true, mlb: true, wnba: true, // Phase 1/2: LIVE\n  mls: true,\n",
        replace: "  nba: true, nhl: true, mlb: true, wnba: true, // Phase 1/2: LIVE\n  mls: true, // each of these is served under /v2/*\n" },
      { anchor: "  cfb: new Date() >= new Date('2026-08-29T00:00:00Z'),\n};",
        replace: "  cfb: new Date() >= new Date('2026-08-29T00:00:00Z'), /* the last key */\n};" },
    ],
    expect: 'PASS' },
  { name: 'L7  the block holds an unterminated string — the gate refuses, naming the scan, instead of reading keys out of it',
    anchor: "  mls: true,\n  afl: true, // Prompt 12B (CC-CMD-2026-06-19)",
    replace: "  mls: true,\n  'unterminated,\n  afl: true, // Prompt 12B (CC-CMD-2026-06-19)",
    expect: 'cannot be read as JavaScript' },
];

let bad = 0;
for (const m of MUTATIONS) {
  const edits = m.edits || [{ anchor: m.anchor, replace: m.replace }];
  const before = fs.readFileSync(SRC, 'utf8');
  // Every anchor must occur exactly once in the ORIGINAL text before anything is written.
  const wrong = edits.map(e => [e, before.split(e.anchor).length - 1]).filter(([, hits]) => hits !== 1);
  if (wrong.length) {
    bad++; console.error(`  ANCHOR  ${m.name}\n          ${wrong.map(([e, hits]) => `anchor occurs ${hits} time(s), expected 1: ${JSON.stringify(e.anchor.slice(0, 70))}`).join('\n          ')}\n          NOTHING WAS MUTATED — harness defect, not a result.`);
    continue;
  }
  // (a function as the replacement, so a "$&" or "$1" in a row's text is text and not a pattern)
  fs.writeFileSync(SRC, edits.reduce((text, e) => text.replace(e.anchor, () => e.replace), before));
  const after = fs.readFileSync(SRC, 'utf8');
  // For a deletion the replacement is empty, so "is it present" is meaningless:
  // assert the ANCHOR is gone instead. A harness that cannot tell these apart
  // reports NOT CAUGHT on a mutation it never applied.
  const applied = edits.every(e => e.replace === '' ? !after.includes(e.anchor) : after.includes(e.replace));
  if (!applied) {
    bad++; console.error(`  NOTAPPLIED  ${m.name}`);
    sh('git', ['checkout', '--', SRC]); continue;
  }

  let out = '', code = 0;
  try { out = sh('node', ['scripts/check-v2-section-labels.mjs']); }
  catch (e) { code = e.status ?? 1; out = `${e.stdout || ''}${e.stderr || ''}`; }
  sh('git', ['checkout', '--', SRC]);

  if (m.green) {
    // The opposite polarity: the mutation moves no key and no label, so the gate has nothing to report.
    if (code !== 0) { bad++; console.error(`  FALSE ALARM  ${m.name}\n          the gate failed on a change that moves no key and no label. Output:\n${out}`); }
    else if (!out.includes(m.expect)) { bad++; console.error(`  WRONG OUTPUT  ${m.name}\n          the gate passed but did not print "${m.expect}". Output:\n${out}`); }
    else console.log(`  held    ${m.name}\n          the gate stayed green, printing "${m.expect}"`);
    continue;
  }
  if (code === 0) { bad++; console.error(`  NOT CAUGHT  ${m.name}\n          check-v2-section-labels still passed.`); }
  else if (!out.includes(m.expect)) {
    bad++; console.error(`  WRONG REASON  ${m.name}\n          failed, but not on "${m.expect}". Output:\n${out}`);
  } else {
    console.log(`  caught  ${m.name}\n          by "${m.expect}"`);
  }
}

const post = sh('git', ['status', '--porcelain', '--', SRC]).trim();
if (post) { console.error(`FAIL — ${SRC} not restored:\n${post}`); process.exit(1); }
console.log(`\nran ${MUTATIONS.length} mutation(s) against scripts/check-v2-section-labels.mjs; each asserted its `
          + `anchor unique and its effect present before the verdict; ${SRC} restored clean`);
if (bad) { console.error(`FAIL — ${bad} mutation(s) not caught, not applied, or not as declared.`); process.exit(1); }
console.log('PASS');
