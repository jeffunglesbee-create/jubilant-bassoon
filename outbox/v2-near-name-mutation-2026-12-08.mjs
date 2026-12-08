// Mutation proof for the owner's ruling of 2026-12-08 on docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md: a relay broadcast label equals an SR entry ONLY by exact display name.
// "DAZN has various regional contracts as well as the streaming service so they are not the same." (`DAZN IND`, `DAZN (YES)` are not `DAZN`; `ESPN Deportes` is not `ESPN`.)
// Rule 90 / MUTATE-FIRST-A: A761/B11 (and B1, B2, B8) assert this, and until now NO mutant of outbox/v2-chips-mutation-2026-12-08.mjs turned B11 red (V3 turns only B8, on case). A check that has only
// ever passed has proven nothing; this file gives it the mutants a future "helpful" fuzzy match would be.
//
//   node outbox/v2-near-name-mutation-2026-12-08.mjs            (from the repo root; reads ./index.html and ./smoke.js, which must be in sync with src/legacy/field.js)
//   OUT=<path.json> writes the rows; the exit code is 0 only if every mutation behaved exactly as declared.
//
// Every mutation is applied to a COPY of index.html in a temp directory; nothing in the repo is modified. The harness ABORTS unless the anchor occurs exactly once and the replacement changed the text.
//
// DECLARED BEFORE THE FIRST RUN, from the lookup's text (`Object.keys(SR).find(k => SR[k][0] === label)`, first match in SR key order), from SR's key order and names READ from src/legacy/field.js
// (87 entries; key order: nbc 0, abc 1, espn 2, espn2 3, espnplus 4, peacock 16, paramount 17, nbcsn 27, dazn 64, wnbalp 80, espnapp 56) and from the labels each A761 case offers.
// A case that merely returns a different value is red; A761 itself (the coverage line) is red only when a case THROWS, and none of these mutants makes one throw.
//   N1  `label.startsWith(SR name)`: B1 (NBCSN -> nbc first, DAZN IND -> dazn), B2 (DAZN (YES) -> dazn), B8 ('ESPN ' -> espn), B10 (ESPN+ -> espn, which precedes espnplus), B11, M1 (as B1). B3-B5 green.
//   N2  `label.includes(SR name)`: the same six (B8 here by ' ESPN' and 'ESPN ').
//   N3  `SR name.includes(label)` (the reverse): B2 ('NBA League Pass' -> wnbalp), B7 (label '' is contained in every name -> nbc), B8 ('ESPN ' -> espnapp, 'ESPN App GOTD' contains it). B1, B3-B5, B10, B11, M1 green
//       (NBCSN -> nbcsn, ESPN -> espn, ESPN+ -> espnplus, DAZN IND and ESPN Deportes match no name).
//   N4  the regional suffix stripped (`label.replace(/\s*(\(.*\)|IND|Deportes)$/, '')`): the ruling itself, as code. B1, B2, B11, M1. B8 stays green ('ESPN ' ends in a space, not in a suffix).
//   N5  padding tolerated (`label.trim()`): B8 only (' ESPN' and 'ESPN ' become ESPN); the padding half of B8 has had no mutant until now (V3 is case).
//   E1  EQUIVALENT: the comparison parenthesised, nothing changes.
// Coverage is printed in the result's own last line (Rule 91).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = process.env.OUT || null;
const REPO = process.cwd();
const SRC = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const ids = (...xs) => xs.map((c) => `A761/${c}`);
const A_EXACT = 'SR[k][0] === label)';

const MUT = [
  { id: 'Z0', what: 'control: the source as committed', find: null, expect: [] },
  { id: 'N1', what: 'the label STARTS WITH an SR name (DAZN IND would be DAZN)', find: A_EXACT, repl: 'label.startsWith(SR[k][0]))', expect: ids('B1', 'B2', 'B8', 'B10', 'B11', 'M1') },
  { id: 'N2', what: 'the label CONTAINS an SR name', find: A_EXACT, repl: 'label.includes(SR[k][0]))', expect: ids('B1', 'B2', 'B8', 'B10', 'B11', 'M1') },
  { id: 'N3', what: 'an SR name CONTAINS the label (the reverse)', find: A_EXACT, repl: 'SR[k][0].includes(label))', expect: ids('B2', 'B7', 'B8') },
  { id: 'N4', what: 'a regional suffix is stripped before the lookup: (YES), IND, Deportes', find: A_EXACT, repl: "SR[k][0] === label.replace(/\\s*(\\(.*\\)|IND|Deportes)$/, ''))", expect: ids('B1', 'B2', 'B11', 'M1') },
  { id: 'N5', what: 'padding around the label is tolerated (trim)', find: A_EXACT, repl: 'SR[k][0] === label.trim())', expect: ids('B8') },
  { id: 'E1', what: 'EQUIVALENT: the comparison parenthesised', find: A_EXACT, repl: '(SR[k][0] === label))', expect: [] },
];

const MUTDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'A761-nearname-'));
const rows = [];
let anchorsOk = 0, anchorsNeeded = 0;
for (const m of MUT) {
  let text = SRC;
  if (m.find !== null) {
    anchorsNeeded++;
    const n = SRC.split(m.find).length - 1;
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times (must be exactly 1): ${JSON.stringify(m.find.slice(0, 90))}`); process.exit(3); }
    text = SRC.replace(m.find, () => m.repl);
    if (text === SRC) { console.error(`ABORT ${m.id}: the replacement did not change the page`); process.exit(3); }
    anchorsOk++;
  }
  const file = path.join(MUTDIR, `${m.id}.html`);
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, ['smoke.js', file], { cwd: REPO, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const res = out.match(/── Results: (\d+) passed, (\d+) failed/);
  const failedIds = [...out.matchAll(/^\s*❌\s+(\S+)/gm)].map((x) => x[1]);
  const exp = [...m.expect].sort(), got = [...failedIds].sort();
  const same = JSON.stringify(exp) === JSON.stringify(got);
  const consistent = !!res && Number(res[2]) === failedIds.length;
  rows.push({ id: m.id, what: m.what, expected: exp, got, passed: res ? Number(res[1]) : null, failed: res ? Number(res[2]) : null, verdict: same && consistent ? 'AS-DECLARED' : 'MISMATCH' });
}
fs.rmSync(MUTDIR, { recursive: true, force: true });

console.log('spec A761 (near names are not the SR entry: exact display name only)');
for (const r of rows) {
  console.log(`${r.id}  ${r.verdict.padEnd(11)} failed=${String(r.failed).padStart(2)}  ${r.what}`);
  console.log(`      declared: [${r.expected.map((x) => x.replace('A761/', '')).join(', ')}]`);
  console.log(`      observed: [${r.got.map((x) => x.replace('A761/', '')).join(', ')}]`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
const equiv = rows.filter((r) => r.expected.length === 0 && r.id !== 'Z0').length;
console.log(`\ncoverage: ${rows.length} of ${MUT.length} runs (${MUT.length - 1 - equiv} mutants that must turn rows red, ${equiv} equivalent survivor declared, 1 control); anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} (the control has none); ${rows.length - bad.length} of ${rows.length} behaved exactly as declared; B11 turned red by ${rows.filter((r) => r.got.includes('A761/B11')).length} mutants`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ spec: 'A761', rows, anchorsOk, anchorsNeeded }, null, 2));
process.exit(bad.length ? 1 : 0);
