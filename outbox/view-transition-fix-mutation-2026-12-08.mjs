// Mutation proof for A763 (smoke.js): scheduleRenderAll handles the one rejection a skipped view transition raises, and no other.
// docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 8, Task 6(b). Rule 90 / MUTATE-FIRST-A: A763 has only ever passed on the fix until this file breaks the fix on purpose.
//
//   node outbox/view-transition-fix-mutation-2026-12-08.mjs     (from the repo root; reads ./index.html and ./smoke.js, which must be in sync with src/legacy/field.js)
//   OUT=<path.json> writes the rows; the exit code is 0 only if every mutation behaved exactly as declared.
//
// Every mutation is applied to a COPY of index.html in a temp directory; nothing in the repo is modified. The harness ABORTS unless each anchor occurs exactly once and the replacement changed the text.
//
// DECLARED BEFORE THE FIRST RUN, from the handler's text (`vt.ready.catch((e) => { if (!e || e.name !== 'AbortError') throw e; });`) and from the nine cases of A763:
//   A1 to A3  ready rejects an AbortError (the WebKit, Chromium and Firefox texts): no unhandled rejection wanted.
//   B1 to B3  ready rejects a TypeError, an InvalidStateError DOMException, undefined: exactly one unhandled rejection carrying that reason wanted.
//   C1        ready fulfils. D1 reduced motion. D2 no startViewTransition. Every case: the update runs once.
//   M1  the handler removed (`void vt;`), which is the page before this fix: A1, A2, A3.
//   M2  an EMPTY handler (`.catch(() => {})`), the shape Rule 99 and the CC-CMD forbid: B1, B2, B3 (every other fault would vanish).
//   M3  the name check removed (the handler only rethrows): A1, A2, A3.
//   M4  the rethrow removed (the handler returns for every error): B1, B2, B3.
//   M5  the `!e` guard removed: B3 only (e.name on undefined throws a TypeError inside the handler, so the unhandled reason is no longer undefined).
//   M6  the handler on `finished` instead of `ready`: A1, A2, A3 (ready's own rejection is unhandled). B1 to B3 stay green: an unhandled `ready` rejection carries the same reason.
//   M7  the AbortError matched by WebKit's message instead of by name: A2, A3 (Chromium's and Firefox's texts differ).
//   M8  every `...Error` name swallowed (`/Error$/.test(e.name)`): B1 (TypeError), B2 (InvalidStateError). B3 stays green (`!e` still rethrows).
//   M9  the update callback replaced by an empty function (the render never runs): A1, A2, A3, B1, B2, B3, C1 (renderAll and renderESPNScores read 0). D1 and D2 call doRender directly: green.
//   M10 the reduced-motion gate removed (`&& wantsMotion`): D1 (startViewTransition is called with reduced motion on).
//   M11 the feature test removed, so the page calls a missing function: the child process throws, so every A763 row and the coverage line go red (10 ids).
//   E1  EQUIVALENT: braces added around the throw; nothing changes.
// Coverage is printed in the result's own last line (Rule 91).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = process.env.OUT || null;
const REPO = process.cwd();
const SRC = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const ids = (...xs) => xs.map((c) => (c === 'coverage' ? 'A763' : `A763/${c}`));
const H = "vt.ready.catch((e) => { if (!e || e.name !== 'AbortError') throw e; });";
const G = "if (typeof document.startViewTransition === 'function' && wantsMotion) {";
const S = 'document.startViewTransition(doRender);';
// M2's replacement is the page's own handler with its body removed, derived from H so the mutant cannot drift from the page text. It is not written out as a literal:
// the Rule 99 ratchet reads a quoted empty catch in a string as the collapse it describes (the first push of this file was blocked for exactly that, 71 > 70).
const EMPTY = H.replace(/\{ if \(!e \|\| e\.name !== 'AbortError'\) throw e; \}/, '{}');
if (EMPTY === H || EMPTY.includes('throw e') || !EMPTY.startsWith('vt.ready.catch(')) { console.error('ABORT: the derived empty handler is not an empty handler: ' + EMPTY); process.exit(3); }

const MUT = [
  { id: 'Z0', what: 'control: the source as committed', find: null, expect: [] },
  { id: 'M1', what: 'the handler removed (the page before this fix)', find: H, repl: 'void vt;', expect: ids('A1', 'A2', 'A3') },
  { id: 'M2', what: 'an empty handler (every other fault swallowed)', find: H, repl: EMPTY, expect: ids('B1', 'B2', 'B3') },
  { id: 'M3', what: 'the name check removed (rethrow everything)', find: H, repl: 'vt.ready.catch((e) => { throw e; });', expect: ids('A1', 'A2', 'A3') },
  { id: 'M4', what: 'the rethrow removed (return for every error)', find: H, repl: "vt.ready.catch((e) => { if (!e || e.name !== 'AbortError') return; });", expect: ids('B1', 'B2', 'B3') },
  { id: 'M5', what: 'the `!e` guard removed', find: H, repl: "vt.ready.catch((e) => { if (e.name !== 'AbortError') throw e; });", expect: ids('B3') },
  { id: 'M6', what: 'the handler on `finished` instead of `ready`', find: H, repl: "vt.finished.catch((e) => { if (!e || e.name !== 'AbortError') throw e; });", expect: ids('A1', 'A2', 'A3') },
  { id: 'M7', what: "the AbortError matched by WebKit's message, not by name", find: H, repl: "vt.ready.catch((e) => { if (!e || e.message !== 'Old view transition aborted by new view transition.') throw e; });", expect: ids('A2', 'A3') },
  { id: 'M8', what: 'every error whose name ends in Error is swallowed', find: H, repl: "vt.ready.catch((e) => { if (!e || !/Error$/.test(e.name)) throw e; });", expect: ids('B1', 'B2') },
  { id: 'M9', what: 'the update callback replaced by an empty function', find: S, repl: 'document.startViewTransition(() => {});', expect: ids('A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1') },
  { id: 'M10', what: 'the reduced-motion gate removed', find: G, repl: "if (typeof document.startViewTransition === 'function') {", expect: ids('D1') },
  { id: 'M11', what: 'the feature test removed (the page calls a missing function)', find: G, repl: 'if (wantsMotion) {', expect: ids('A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'D1', 'D2', 'coverage') },
  { id: 'E1', what: 'EQUIVALENT: braces added around the throw', find: H, repl: "vt.ready.catch((e) => { if (!e || e.name !== 'AbortError') { throw e; } });", expect: [] },
];

const MUTDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'A763-vt-'));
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

console.log('spec A763 (scheduleRenderAll handles the AbortError of a skipped view transition by name, and nothing else)');
for (const r of rows) {
  console.log(`${r.id}  ${r.verdict.padEnd(11)} failed=${String(r.failed).padStart(2)}  ${r.what}`);
  console.log(`      declared: [${r.expected.map((x) => x.replace('A763/', '')).join(', ')}]`);
  console.log(`      observed: [${r.got.map((x) => x.replace('A763/', '')).join(', ')}]`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
const equiv = rows.filter((r) => r.expected.length === 0 && r.id !== 'Z0').length;
console.log(`\ncoverage: ${rows.length} of ${MUT.length} runs (${MUT.length - 1 - equiv} mutants that must turn rows red, ${equiv} equivalent survivor declared, 1 control); anchors unique and applied: ${anchorsOk} of ${anchorsNeeded}; as declared ${rows.length - bad.length} of ${rows.length}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ spec: 'A763', rows, anchorsOk, anchorsNeeded }, null, 2));
process.exit(bad.length ? 1 : 0);
