// Mutation proof for smoke A760 AFTER the owner's ruling on Q3 of docs/CC-CMD-2026-12-07-featured-card-drama-line.md (2026-12-08): the dead dimming rule
// `.game-card.rn-featured{opacity:.65}` is DELETED, and the one rule that remains, `.game-card.rn-featured .card-drama-line{display:none}`, applies ONLY in the
// windows in which Right Now (`#field-right-now`) is displayed. Rule 90 / MUTATE-FIRST-A: an assertion is not trusted until it has failed on purpose.
// This file supersedes outbox/featured-scope-mutation-2026-12-08.mjs for the page after Q3 (that harness anchors on the opacity rule and now ABORTS by design;
// its committed results are the record of the page at e00c72a8 and stay).
//
//   node outbox/featured-dimming-removed-mutation-2026-12-08.mjs            (run from the repo root; reads ./index.html and ./smoke.js)
//   OUT=<path.json> writes the rows; the exit code is 0 only if every mutation behaved exactly as declared.
//
// Every mutation is applied to a COPY of index.html in a temp directory; nothing in the repo is modified. The harness ABORTS (it does not report) unless the anchor
// occurs exactly once in the page AND the replacement changed the text: "NOT CAUGHT" with nothing applied is worse than no test. The set of assertions each mutation must
// fail is declared in this file, derived from the mechanism below BEFORE the first run (and before smoke.js or index.html were edited), and compared EXACTLY.
//
// The mechanism. A760 has five checks and one coverage line:
//   S one <style> block; W exactly two `@media ...{#field-right-now{display:block` windows; R one `@media ...{` block holding exactly ONE rule, the drama line's display:none;
//   E that block's window list, split on commas and normalised (whitespace and case dropped), equals the Right Now windows as a set (E is false when R found no block);
//   O the text `.rn-featured` occurs exactly ONCE in the CSS (the one rule inside that block). O counts TEXT, not rules: a comment that names the class turns it red (Z18, declared);
//   A760 (the coverage line) needs S, W's count of two, R and O all true (it does not read E).
//
// Equivalent survivors are declared as such (expect nothing red) and counted separately: they show what the check deliberately ignores.
//
// Coverage is printed in the result's own last line (Rule 91): mutations run, anchors unique and applied, behaved as declared.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = process.env.OUT || null;
const REPO = process.cwd();
const SRC = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const W_PORTRAIT = '(max-width:600px) and (orientation:portrait)';
const W_LANDSCAPE = '(orientation:landscape) and (min-width:700px) and (max-width:819px)';
const WRAP_OPEN = `@media${W_PORTRAIT},${W_LANDSCAPE}{`;
const R_OPACITY = '  .game-card.rn-featured{opacity:.65;}\n';
const R_LINE = '  .game-card.rn-featured .card-drama-line{display:none;}\n';
const WRAP = `${WRAP_OPEN}\n${R_LINE}}`;
const RN_PORTRAIT = `@media${W_PORTRAIT}{\n  #field-right-now{display:block;}`;
const RN_LANDSCAPE = '#field-right-now{display:block;padding:.3rem .75rem;}';
const P_COMMENT = '/* Show at P1-P3 portrait */';

const ALL = ['A760/S', 'A760/W', 'A760/R', 'A760/E', 'A760/O', 'A760'];

const MUT = [
  { id: 'Z0', what: 'control: the source as committed', find: null, expect: [] },
  { id: 'Z1', what: 'the line rule unscoped, at every viewport (the state before Q1)', find: WRAP, repl: R_LINE.trim(), expect: ['A760/R', 'A760/E', 'A760'] },
  { id: 'Z2', what: 'the block opens with `@media all`: scoped to nothing in particular', find: WRAP_OPEN, repl: '@media all{', expect: ['A760/E'] },
  { id: 'Z3', what: 'portrait window widened: max-width 600px to 700px', find: WRAP_OPEN, repl: WRAP_OPEN.replace('max-width:600px', 'max-width:700px'), expect: ['A760/E'] },
  { id: 'Z4', what: 'landscape window widened: max-width 819px to 899px', find: WRAP_OPEN, repl: WRAP_OPEN.replace('max-width:819px', 'max-width:899px'), expect: ['A760/E'] },
  { id: 'Z5', what: 'the landscape window is dropped from the block (portrait only)', find: WRAP_OPEN, repl: `@media${W_PORTRAIT}{`, expect: ['A760/E'] },
  { id: 'Z6', what: 'a third window is added to the block (min-width 820px)', find: WRAP_OPEN, repl: WRAP_OPEN.replace('{', ',(min-width:820px){'), expect: ['A760/E'] },
  { id: 'Z7', what: 'Right Now\'s portrait window moves (max-width 600px to 640px): the featured block no longer matches it', find: RN_PORTRAIT, repl: RN_PORTRAIT.replace('max-width:600px', 'max-width:640px'), expect: ['A760/E'] },
  { id: 'Z8', what: 'Right Now stops being displayed in landscape 700 to 819px (display:none)', find: RN_LANDSCAPE, repl: '#field-right-now{display:none;padding:.3rem .75rem;}', expect: ['A760/W', 'A760/E', 'A760'] },
  { id: 'Z9', what: 'THE DELETED RULE COMES BACK inside the block (the state before Q3)', find: WRAP, repl: `${WRAP_OPEN}\n${R_OPACITY}${R_LINE}}`, expect: ['A760/R', 'A760/E', 'A760/O', 'A760'] },
  { id: 'Z10', what: 'the line rule is removed from the block (the block is empty)', find: R_LINE, repl: '', expect: ['A760/R', 'A760/E', 'A760/O', 'A760'] },
  { id: 'Z11', what: 'the dimming rule comes back OUTSIDE the block, unscoped', find: WRAP, repl: `${WRAP}\n.game-card.rn-featured{opacity:.65;}`, expect: ['A760/O', 'A760'] },
  { id: 'Z12', what: 'a different dimming (opacity .5) is put inside the block before the line rule', find: WRAP, repl: `${WRAP_OPEN}\n  .game-card.rn-featured{opacity:.5;}\n${R_LINE}}`, expect: ['A760/R', 'A760/E', 'A760/O', 'A760'] },
  { id: 'Z13', what: 'a different rule on the class (outline) is added outside the block', find: WRAP, repl: `${WRAP}\n.game-card.rn-featured{outline:1px solid red;}`, expect: ['A760/O', 'A760'] },
  { id: 'Z14', what: 'a second <style> block is added: the rules are no longer read from one sheet', find: '</head>', repl: '<style>.x{}</style></head>', expect: ALL },
  { id: 'Z15', what: 'EQUIVALENT: the block\'s window list in other case and spacing', find: WRAP_OPEN, repl: WRAP_OPEN.replace('max-width:600px', 'MAX-WIDTH : 600px').replace(',(', ' , ('), expect: [] },
  { id: 'Z16', what: 'EQUIVALENT: the block\'s two windows in the other order', find: WRAP_OPEN, repl: `@media${W_LANDSCAPE},${W_PORTRAIT}{`, expect: [] },
  { id: 'Z17', what: 'opacity is declared inside the line rule itself (display:none;opacity:.65)', find: R_LINE, repl: '  .game-card.rn-featured .card-drama-line{display:none;opacity:.65;}\n', expect: ['A760/R', 'A760/E', 'A760'] },
  { id: 'Z18', what: 'DECLARED LIMIT: a CSS comment that names the class (O counts text, so it turns red though no rule changed)', find: P_COMMENT, repl: '/* Show at P1-P3 portrait; .rn-featured is the featured card */', expect: ['A760/O', 'A760'] },
];

const MUTDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'A760q3-mutants-'));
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
  const r = spawnSync(process.execPath, ['smoke.js', file], { cwd: REPO, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const res = out.match(/── Results: (\d+) passed, (\d+) failed/);
  const failedIds = [...out.matchAll(/^\s*❌\s+(\S+)/gm)].map((x) => x[1]);
  const exp = [...m.expect].sort(), got = [...failedIds].sort();
  const same = JSON.stringify(exp) === JSON.stringify(got);
  const consistent = !!res && Number(res[2]) === failedIds.length;
  rows.push({ id: m.id, what: m.what, expected: exp, got, passed: res ? Number(res[1]) : null, failed: res ? Number(res[2]) : null, verdict: same && consistent ? 'AS-DECLARED' : 'MISMATCH' });
}
fs.rmSync(MUTDIR, { recursive: true, force: true });

console.log('spec A760 (featured card scope, after Q3 (b))');
for (const r of rows) {
  console.log(`${r.id}  ${r.verdict.padEnd(11)} failed=${String(r.failed).padStart(2)}  ${r.what}`);
  console.log(`      declared: [${r.expected.join(', ')}]`);
  console.log(`      observed: [${r.got.join(', ')}]`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
const equiv = rows.filter((r) => r.expected.length === 0 && r.id !== 'Z0').length;
console.log(`\ncoverage: ${rows.length} of ${MUT.length} runs (${MUT.length - 1 - equiv} mutants that must turn rows red, ${equiv} equivalent survivors declared, 1 control); anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} (the control has none); ${rows.length - bad.length} of ${rows.length} behaved exactly as declared`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ spec: 'A760', rows, anchorsOk, anchorsNeeded }, null, 2));
process.exit(bad.length ? 1 : 0);
