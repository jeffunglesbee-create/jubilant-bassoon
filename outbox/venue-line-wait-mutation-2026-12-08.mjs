#!/usr/bin/env node
// Mutation proof for the venue line wait (S09 and S10 in field_browser.test.js): each edit of awaitVenueLine, of the line in expectLineShown that calls it, or of the six tests that reach it must turn exactly the
// rows it should red (Rule 90).
//
//   node outbox/venue-line-wait-mutation-2026-12-08.mjs [--json-out <path>] [--chromium <executable>]      (from the repo root; no network)
//
// `--chromium` is for a machine whose Playwright browser is not where this repo's Playwright looks (the session sandbox: /opt/pw-browsers/chromium). It is written into the SCRATCH copy of
// playwright.config.js only; the repo's config is untouched. On a runner the browser is installed where Playwright expects it and the flag is not needed.
//
// WHAT IS UNDER TEST. P3-02 and L2-03 (field_browser.test.js, expectLineShown) read the page's `.venue-line` elements at the first card + 3000 ms, and the Golf card is drawn after that, so on a page that does
// carry a venue line both tests skipped with "no .venue-line on any card today" (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 12). awaitVenueLine(page, id, maxMs) now waits, at most
// VENUE_LINE_WAIT_MS, for a `.venue-line` to EXIST (not to be shown: showing it is the judge's business), and prints how long it waited and whether one appeared. S09 runs it against five real pages
// (page.setContent, no network) and two stubbed errors; S10 reads this file's own source for the wiring. The scratch copy runs `-g "Venue line wait"`, which is S09 and S10.
//
// WHY ROWS AND NOT TESTS. S09 and S10 are one test each, so "S09 is red" cannot tell a mutant caught for the right reason from one caught for any other. A failing test names the rows that were not as
// designed (Q01 to Q07 in S09, X01 to X06 in S10), and a mutant's `declared` is the EXACT set of rows it must name. An observed set that differs from the declared one is a MISMATCH, whichever way it differs.
//
// ROWS. S09: Q01 a venue line is already there (ends at once, says so, cap 3000). Q02 one arrives after 400 ms (waited for, not given up on). Q03 none at all, cap 600 (waits the cap, says none appeared).
// Q04 a DRAMA line arrives and no venue line (the wait is for a venue line, not any line). Q05 a venue line that exists and is display:none (the wait ends at once, and the same page is still judged a fail:
// the wait must not turn a hidden line into an absent one). Q06 a stubbed TimeoutError is returned, not thrown. Q07 a stubbed closed-page error is thrown, not read as "none appeared".
// S10: X01 the call is between the data-ready buffer and the read. X02 it is guarded by selector === '.venue-line'. X03 it is given the test's own id and no cap. X04 it is called once in expectLineShown
// and nowhere else. X05 P3-02 and L2-03 ask for '.venue-line' and the four drama tests for '.card-drama-line'. X06 the default cap is the constant and the constant is 15000.
//
// DECLARED BEFORE THE FIRST RUN, from what each edit changes and what each row reads (a mismatch is investigated, never re-declared; the first run's files are kept):
//   awaitVenueLine, S09 rows
//   H1  the wait asks for a SHOWN line (display not none), not an existing one   -> Q05: the hidden line is never "shown", so the wait runs its 3000 ms cap and says none appeared. Q01 to Q04 read lines that are shown or none.
//   H2  any line ends the wait (`.venue-line, .card-drama-line`)                 -> Q04: the drama line that arrives at 200 ms ends the wait and it says one is on the page.
//   H3  the selector typed wrong (`.venue-linex`)                                -> Q01, Q02, Q05: a line that is there is never found, and each says none appeared after its cap.
//   H4  any error is read as "none appeared" (the rethrow removed)               -> Q07: the stubbed closed-page error is returned, not thrown.
//   H5  a wait that ran out still says one is on the page (found never false)    -> Q03, Q04: the two pages with no venue line say one is.
//   H6  the printed time is the cap, not the time waited                         -> Q01, Q02, Q05: each prints its 3000 ms cap as the wait where a short one was designed. Q03 and Q04 waited their cap, so the lie is the truth there.
//   H7  the clock starts after the wait                                          -> Q02, Q03, Q04: each prints ~0 ms where 150 ms or the cap was designed. Q01 and Q05 designed no wait to speak of.
//   H8  the cap passed in is ignored (the constant is the timeout)               -> Q03, Q04: each waits 15000 ms where its 600 ms cap was designed.
//   H9  the printed cap is the constant, not the one passed in                   -> Q01, Q02, Q03, Q04, Q05: each prints 15000 where 3000 or 600 was passed.
//   H10 the printed verdict is inverted                                          -> Q01, Q02, Q03, Q04, Q05: each says the other thing.
//   H11 a timeout is thrown too (the rethrow made unconditional)                -> Q03, Q04, Q06: the two pages whose wait runs out throw instead of saying none appeared, and the stubbed timeout is thrown, not returned. [declared after run 2, before run 3]
//   wiring, S10 rows
//   T1  the call removed from expectLineShown                                    -> X01, X02, X03, X04: no call between the buffer and the read, no guard, no label, no caller.
//   T2  the call moved before the data-ready buffer                              -> X01.
//   T3  the call moved after the read                                            -> X01.
//   T4  the guard removed (every viewport test waits)                            -> X02.
//   T5  the guard inverted (`!==`: only the drama tests wait)                    -> X02.
//   T6  the guard typed for the drama selector                                   -> X02.
//   T7  a cap of its own (0) passed in the call                                  -> X03.
//   T8  a fixed label ('P3-02') in the call                                      -> X03.
//   T9  a second caller of the wait, in F14                                      -> X04.
//   T10 a second call inside expectLineShown                                     -> X04.
//   T11 L2-03 asks for the drama selector                                        -> X05.
//   T12 P3-04 asks for the venue selector                                        -> X05.
//   T13 the constant is 1500                                                     -> X06.
//   T14 the default cap is 1000, not the constant                                -> X06.
//   survivors, declared equivalent, so that "NOT CAUGHT" is a statement and not a surprise (each edit changes the text, none changes what a row reads):
//   E1  `err && err.name !== 'TimeoutError'` -> `err.name !== 'TimeoutError'`   differs only for a thrown null or undefined, which Playwright does not throw.
//   E2  the unused argument `undefined` -> `null`                                waitForFunction's function takes no argument; null and undefined are the same call.
//   N0  `let appeared = true` -> `let appeared = (true)`                         the no-op: the harness itself turns nothing red.
//
// RUNS (each run's files are kept: outbox/venue-line-wait-mutation-result-2026-12-08-run1-partial.txt, -run2.txt and -run2.json, and the final run's .txt and .json). No declared set was changed after a run.
//   run 1, stopped after H5 (5 of 27 mutants): H1, H2, H3 and H5 mismatched by naming Q07 as well as their own rows. The row parser read the whole error message, which carries a code frame, and the frame shows
//     the line that pushes Q07. It now reads only the diff lines that START a received entry (`+   "Q05 ...`). The harness was the defect, not the mutants.
//   run 2, 27 of 28 as declared: T14 (the default cap is 1000) turned nothing red, because S10 pinned the constant and not the default parameter that X06 says it pins: the TEST was weaker than its own row, and was
//     fixed (X06 now also reads the signature), T14's [X06] standing. And no mutant turned Q06 red, so H11 was declared (above) and S09's `run` now records a wait that throws as a row: a thrown wait otherwise
//     crashes the test before it names any row.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TEST = fs.readFileSync(path.join(REPO, 'field_browser.test.js'), 'utf8');
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const OUT = flag('--json-out');
const CHROMIUM = flag('--chromium');

const ROWS = ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'X01', 'X02', 'X03', 'X04', 'X05', 'X06'];
const TESTS = ['S09', 'S10'];

// anchors: each must occur exactly once in the test file, and each edit must change it. The helper's lines carry enough of their neighbours to be unique now that awaitStreamCarrier has the same shape.
const WAIT = "    await page.waitForFunction(() => document.querySelector('.venue-line') !== null, undefined, { timeout: capMs });\n";
const A = {
  wait: WAIT,
  rethrow: `${WAIT}  } catch (err) {\n    if (err && err.name !== 'TimeoutError') throw err;\n`,
  rethrowLine: "    if (err && err.name !== 'TimeoutError') throw err;\n    appeared = false;\n  }\n  console.log(`${id}: waited ${Date.now() - began} ms (cap ${capMs} ms) for a .venue-line",
  found: "    appeared = false;\n  }\n  console.log(`${id}: waited ${Date.now() - began} ms (cap ${capMs} ms) for a .venue-line",
  print: "  console.log(`${id}: waited ${Date.now() - began} ms (cap ${capMs} ms) for a .venue-line: ${appeared ? 'one is on the page' : 'none appeared'}`);",
  clock: `  const began = Date.now();\n  let appeared = true;\n  try {\n${WAIT}`,
  constant: 'const VENUE_LINE_WAIT_MS = 15000;',
  signature: 'async function awaitVenueLine(page, id, capMs = VENUE_LINE_WAIT_MS) {',
  foundInit: "  let appeared = true;\n  try {\n    await page.waitForFunction(() => document.querySelector('.venue-line')",
  ready: "    await awaitReady(page, 3000); // sentinel + 3s: ESPN state patches the drama line in\n",
  call: "    if (selector === '.venue-line') await awaitVenueLine(page, test.info().title.split(' ')[0]); // the Golf card's venue line is drawn after this read (awaitVenueLine)\n",
  read: "    const reading = await linesAt(page, selector);\n",
  l203: "    test('L2-03 — a venue line is shown', async ({ page }) => { await expectLineShown(page, '.venue-line'); });",
  p304: "    test('P3-04 — a drama line is shown', async ({ page }) => { await expectLineShown(page, '.card-drama-line'); });",
  f14Gate: "    if (!(await cardsRendered(page))) { test.skip(true, 'No game data — skip arbitrage report data test'); return; }",
};
const CALL_BODY = "await awaitVenueLine(page, test.info().title.split(' ')[0]);";

const MUTANTS = [
  { id: 'H1', what: 'the wait asks for a SHOWN line, not an existing one', edits: [[A.wait, WAIT.replace("document.querySelector('.venue-line') !== null", "Array.from(document.querySelectorAll('.venue-line')).some((el) => getComputedStyle(el).display !== 'none')")]], declared: ['Q05'] },
  { id: 'H2', what: 'any line ends the wait (venue or drama)', edits: [[A.wait, WAIT.replace("'.venue-line'", "'.venue-line, .card-drama-line'")]], declared: ['Q04'] },
  { id: 'H3', what: 'the selector typed wrong (.venue-linex)', edits: [[A.wait, WAIT.replace("'.venue-line'", "'.venue-linex'")]], declared: ['Q01', 'Q02', 'Q05'] },
  { id: 'H4', what: 'any error is read as "none appeared" (the rethrow removed)', edits: [[A.rethrowLine, A.rethrowLine.replace("    if (err && err.name !== 'TimeoutError') throw err;\n", '')]], declared: ['Q07'] },
  { id: 'H5', what: 'a wait that ran out still says one is on the page', edits: [[A.found, A.found.replace('    appeared = false;\n', '')]], declared: ['Q03', 'Q04'] },
  { id: 'H6', what: 'the printed time is the cap, not the time waited', edits: [[A.print, A.print.replace('${Date.now() - began} ms (cap', '${capMs} ms (cap')]], declared: ['Q01', 'Q02', 'Q05'] },
  { id: 'H7', what: 'the clock starts after the wait', edits: [[A.clock, A.clock.replace('  const began = Date.now();\n', '')], [A.print, `  const began = Date.now();\n${A.print}`]], declared: ['Q02', 'Q03', 'Q04'] },
  { id: 'H8', what: 'the cap passed in is ignored (the constant is the timeout)', edits: [[A.wait, WAIT.replace('{ timeout: capMs }', '{ timeout: VENUE_LINE_WAIT_MS }')]], declared: ['Q03', 'Q04'] },
  { id: 'H9', what: 'the printed cap is the constant, not the one passed in', edits: [[A.print, A.print.replace('(cap ${capMs} ms)', '(cap ${VENUE_LINE_WAIT_MS} ms)')]], declared: ['Q01', 'Q02', 'Q03', 'Q04', 'Q05'] },
  { id: 'H10', what: 'the printed verdict is inverted', edits: [[A.print, A.print.replace("${appeared ? 'one is on the page' : 'none appeared'}", "${appeared ? 'none appeared' : 'one is on the page'}")]], declared: ['Q01', 'Q02', 'Q03', 'Q04', 'Q05'] },
  { id: 'H11', what: 'a timeout is thrown too (the rethrow made unconditional)', edits: [[A.rethrowLine, A.rethrowLine.replace("    if (err && err.name !== 'TimeoutError') throw err;\n", '    throw err;\n')]], declared: ['Q03', 'Q04', 'Q06'] },
  { id: 'T1', what: 'the call removed from expectLineShown', edits: [[A.call, '']], declared: ['X01', 'X02', 'X03', 'X04'] },
  { id: 'T2', what: 'the call moved before the data-ready buffer', edits: [[A.call, ''], [A.ready, `${A.call}${A.ready}`]], declared: ['X01'] },
  { id: 'T3', what: 'the call moved after the read', edits: [[A.call, ''], [A.read, `${A.read}${A.call}`]], declared: ['X01'] },
  { id: 'T4', what: 'the guard removed (every viewport test waits)', edits: [[A.call, A.call.replace("if (selector === '.venue-line') ", '')]], declared: ['X02'] },
  { id: 'T5', what: 'the guard inverted (only the drama tests wait)', edits: [[A.call, A.call.replace("selector === '.venue-line'", "selector !== '.venue-line'")]], declared: ['X02'] },
  { id: 'T6', what: 'the guard typed for the drama selector', edits: [[A.call, A.call.replace("selector === '.venue-line'", "selector === '.card-drama-line'")]], declared: ['X02'] },
  { id: 'T7', what: 'a cap of its own (0) passed in the call', edits: [[A.call, A.call.replace("[0]);", "[0], 0);")]], declared: ['X03'] },
  { id: 'T8', what: 'a fixed label in the call', edits: [[A.call, A.call.replace("test.info().title.split(' ')[0]", "'P3-02'")]], declared: ['X03'] },
  { id: 'T9', what: 'a second caller of the wait, in F14', edits: [[A.f14Gate, `${A.f14Gate}\n    await awaitVenueLine(page, 'F14');`]], declared: ['X04'] },
  { id: 'T10', what: 'a second call inside expectLineShown', edits: [[A.call, `${A.call}    ${CALL_BODY}\n`]], declared: ['X04'] },
  { id: 'T11', what: 'L2-03 asks for the drama selector', edits: [[A.l203, A.l203.replace("expectLineShown(page, '.venue-line')", "expectLineShown(page, '.card-drama-line')")]], declared: ['X05'] },
  { id: 'T12', what: 'P3-04 asks for the venue selector', edits: [[A.p304, A.p304.replace("expectLineShown(page, '.card-drama-line')", "expectLineShown(page, '.venue-line')")]], declared: ['X05'] },
  { id: 'T13', what: 'the constant is 1500', edits: [[A.constant, 'const VENUE_LINE_WAIT_MS = 1500;']], declared: ['X06'] },
  { id: 'T14', what: 'the default cap is 1000, not the constant', edits: [[A.signature, 'async function awaitVenueLine(page, id, capMs = 1000) {']], declared: ['X06'] },
  { id: 'E1', what: "`err && err.name !== 'TimeoutError'` -> `err.name !== 'TimeoutError'`", edits: [[A.rethrow, A.rethrow.replace("err && err.name", 'err.name')]], declared: [], equivalent: true },
  { id: 'E2', what: 'the unused argument undefined -> null', edits: [[A.wait, WAIT.replace('undefined,', 'null,')]], declared: [], equivalent: true },
  { id: 'N0', what: 'let appeared = true -> let appeared = (true) (the no-op)', edits: [[A.foundInit, A.foundInit.replace('let appeared = true;', 'let appeared = (true);')]], declared: [], equivalent: true },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 100))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

const ANSI = /\u001b\[[0-9;]*m/g;

function runTests(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `vlw-${label}-`));
  fs.writeFileSync(path.join(dir, 'field_browser.test.js'), text);
  fs.copyFileSync(path.join(REPO, 'package.json'), path.join(dir, 'package.json'));
  let config = fs.readFileSync(path.join(REPO, 'playwright.config.js'), 'utf8');
  if (CHROMIUM) {
    if (count(config, 'headless: true,') !== 1) { console.log('ABORT: playwright.config.js has no unique `headless: true,` to carry the browser path'); process.exit(2); }
    config = config.replace('headless: true,', () => `headless: true, launchOptions: { executablePath: ${JSON.stringify(CHROMIUM)} },`);
  }
  fs.writeFileSync(path.join(dir, 'playwright.config.js'), config);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.symlinkSync(path.join(REPO, 'docs'), path.join(dir, 'docs'));
  fs.symlinkSync(path.join(REPO, 'index.html'), path.join(dir, 'index.html'));
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'), ['test', 'field_browser.test.js', '-g', 'Venue line wait', '--reporter=json', '--retries=0'], { cwd: dir, encoding: 'utf8', timeout: 150000, maxBuffer: 64 * 1024 * 1024 });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch (e) { report = null; }
  const specs = [];
  const walk = (suite) => {
    for (const sp of Array.isArray(suite.specs) ? suite.specs : []) {
      const texts = [];
      for (const t of Array.isArray(sp.tests) ? sp.tests : []) {
        for (const res of Array.isArray(t.results) ? t.results : []) {
          if (res.error && typeof res.error.message === 'string') texts.push(res.error.message);
          if (Array.isArray(res.errors)) for (const e of res.errors) if (e && typeof e.message === 'string') texts.push(e.message);
        }
      }
      const clean = texts.join('\n').replace(ANSI, '');
      // the rows are read from the lines of the diff that START a received entry (`+   "Q05 ...`), not from the whole message: the message carries a code frame, and a frame that shows the line that pushes
      // Q07 names Q07 in every red S09 (the first run of this harness, kept in outbox/venue-line-wait-mutation-result-2026-12-08-first-run.txt, mismatched on exactly that)
      const rows = [...new Set([...clean.matchAll(/^\+\s+"([QX]\d\d)\b/gm)].map((m) => m[1]).filter((l) => ROWS.includes(l)))];
      specs.push({ id: sp.title.split(' ')[0], ok: sp.ok, rows });
    }
    for (const s of Array.isArray(suite.suites) ? suite.suites : []) walk(s);
  };
  if (report) for (const s of Array.isArray(report.suites) ? report.suites : []) walk(s);
  fs.rmSync(dir, { recursive: true, force: true });
  return { specs, ran: specs.length, parsed: report !== null };
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(TEST, m.edits, m.id) }));
const results = [];
let bad = 0;

// the rows a run names: every red test must name at least one row, or it cannot be judged (a MISMATCH, never a pass)
const rowsOf = (r) => {
  const ids = r.specs.map((x) => x.id).sort();
  const shape = r.parsed && r.ran === TESTS.length && same(ids, TESTS);
  const unnamed = r.specs.some((x) => !x.ok && x.rows.length === 0);
  const rows = [...new Set(r.specs.filter((x) => !x.ok).flatMap((x) => x.rows))];
  return { shape, unnamed, rows, red: r.specs.filter((x) => !x.ok).map((x) => x.id).sort() };
};

const control = runTests('control', TEST);
const c = rowsOf(control);
const controlOk = c.shape && c.red.length === 0;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.ran} tests ran (${control.specs.map((x) => x.id).join(', ')}); red: [${c.red.join(', ')}]`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, ran: control.ran });

for (const { m, text } of built) {
  const r = runTests(m.id, text);
  const o = rowsOf(r);
  const ok = o.shape && !o.unnamed && same(o.rows, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${o.rows.join(', ')}]  (${r.ran} tests ran, red: [${o.red.join(', ')}]${o.unnamed ? ', a red test named no row' : ''})`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: o.rows, red: o.red, ran: r.ran, ok, equivalent: m.equivalent === true });
}

const caught = results.filter((r) => r.id !== 'control' && !r.equivalent && r.ok).length;
const caughtOf = MUTANTS.filter((m) => !m.equivalent).length;
const shown = ROWS.map((row) => `${row} ${results.some((r) => r.id !== 'control' && r.ok && r.declared.includes(row))}`).join(', ');
const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; ${caught} of ${caughtOf} non-equivalent mutants turned exactly their declared rows red; ${results.filter((r) => r.equivalent).length} equivalent survivors declared; each row shown red by at least one as-declared mutant: ${shown}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-08', method: 'playwright over a mutated scratch copy of field_browser.test.js', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
