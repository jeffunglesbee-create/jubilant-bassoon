#!/usr/bin/env node
// Layer 3 mutation harness (Rule 90, MUTATE-FIRST-A): each Layer 3 assertion changed by docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md (F02 and F03 and F10's attribution of non-2xx
// responses, F04, F05, F06, F14, and the eight live viewport tests of Task 2: P3-01 P3-02 P3-04 L1-02 L2-01 L2-03 L2-04 T2-03) is run against the DEPLOYED page with ONE script added to it, and must go red on exactly the edit that breaks what it asserts. A check that has only
// ever passed has proven nothing.
//
//   node outbox/layer3-mutation-2026-12-03.mjs --self-test                         no network, no browser (the engine: report reading, announcements, judging, the wrapper, the test file's coupling, the workflow copy)
//   node outbox/layer3-mutation-2026-12-03.mjs --run [--json-out f] [--txt-out f]  needs the network and Chromium: a RUNNER (layer3-mutation.yml). A sandbox cannot reach the page.
//
// HOW (revision 3, 2026-12-04). field_browser.test.js reads LAYER3_MUTANT and LAYER3_MUTANT_SCRIPT (unset in CI, where the suite tests the deployed URL as it always did). When they are set
// it registers, for every test: a page.addInitScript of the mutant (it runs before ANY script of the page, on every navigation, whether the network or the service worker served the
// document), a forward of the mutant's one console line to the test's stdout, and a page.route for the two paths the status mutants request. This harness runs `playwright test
// field_browser.test.js --grep <the tests under mutation> --retries=0` once per mutant, so a red test is reported on its first attempt and none is hidden as flaky. First a CONTROL (the same
// registration, no script) and a NOOP mutant (a script that does nothing, which proves the init-script path alone turns nothing red).
//
// WHY NOT A COPY. Revisions 1 and 2 served a copy of the deployed page from http://127.0.0.1:PORT. Runs 47284449997 and 47286122151 found the control red on F02 F03 F04 F10 while the real Layer 3
// job passed on the same URL the same hour (run 47286109787: 4 skipped, 29 passed). Run 2's recorded reasons named the cause: the browser refused, for CORS, the calls the page makes to
// field-claude-proxy.jeffunglesbee.workers.dev and to site.api.espn.com from the origin http://127.0.0.1:PORT. The page's own origin is part of what it tests, and a copy under another origin
// tests a different page. NOT shown: why those two hosts refuse that origin (an allow-list, or an error answer without the header); the cause does not need it, the origin does.
//
// DECLARED BEFORE THE FIRST RUN OF REVISION 3 (from what each assertion reads, not from output; a mismatch is investigated, never re-declared, and the first run's files are kept). A mutant's
// `red` is the EXACT set of the tests under mutation that must be red; skipped is NOT red (a test that skipped caught nothing). A test that is red in the control cannot be judged: its mutants are
// reported NOT JUDGED and the run fails, with the control's red tests named. NEW AT REVISION 3: a test that ran (passed, or red) without printing the mutant's announcement did not run the
// mutant, so it shows nothing about it: the verdict is NOT APPLIED and the run fails. A skipped test needs no announcement (it caught nothing either way). Declared from the mechanism:
//   control  no test red; F05 and F14 may skip (they need a card and a free game; F13 may skip from revision 5, on a page whose cards were all given no bundle). Basis: run 47286109787 passed the real suite on this URL the same hour. The registration adds a route for
//            two paths no page request names and a console forward, and no script, so nothing new reaches the page.
//   N0       as the control, and every test that ran announces N0.
//   A to K   the `red` sets in MUTANTS below, unchanged from revisions 1 and 2: each rests on what the assertion reads, which this revision does not change.
//   B and C  ask page.route for 503 and 404. page.route does not see a request the SERVICE WORKER answers; sw.js answers only the shell and six API hosts, and in a fresh browser nothing controls
//            the page at document start, where the mutants fire, so a /__mutant request reaches the route in every test that loads the page once (each test under mutation does).
//
// REVISION 4 (2026-12-04): the eight live viewport tests join the table (masked-reds CC-CMD, Task 2 and Done condition 4). They had no mutant, and the comment above their group in field_browser.test.js
// said they had. V1 to V13 and their `red` sets were declared BEFORE their first run, from what each assertion reads and what the page's own rules do (index.html's `[data-phone-tier=...]` rules set
// font-size, padding and the card grid and hide nothing, read 2026-12-04; `.venue-line` and `.card-drama-line` are hidden only by the mutants' own rules), not from output. The eight run at four viewports
// (P3 414x896 at DPR 3, L1 667x375, L2 932x430, T2 1180x820); the seven F tests run at the Desktop Chrome default, 1280x720, which is outside every media window below.
//   V1 V2   the tier the page writes is read back as phone-standard (a MutationObserver rewrites it in the microtask after the page's own write, and a test's read is a separate task, so it cannot see
//           the page's value): P3-01 for phone-large, L2-01 for phone-landscape-wide. Each test is shown to check ITS tier, not any tier.
//   V3      window.devicePixelRatio reads 1, so the page's OWN getPhoneCapability (the only reader of it in field.js besides a debug line) cannot answer phone-large: P3-01. The defect the old test had.
//   V4 V7   every .venue-line (V4) or .card-drama-line (V7) is display:none at every viewport: the venue tests P3-02 L2-03, the drama tests P3-04 L1-02 L2-04 T2-03.
//   V5 V6   the venue lines are hidden in ONE viewport's width window (up to 500px: P3 only; 900 to 1000px: L2 only): the venue test that runs there, and no other.
//   V8 V11  the same for the drama lines, one window per viewport (up to 500px: P3; 600 to 800px: L1; 900 to 1000px: L2; 1100 to 1200px: T2). A test registered at the wrong viewport would not go
//           red under its own window's mutant, and nothing else shows it.
//   V12 V13 both lines are visibility:hidden (V12) or have no height (V13): the other two clauses of the shown predicate (`display` is V4 and V7), so each clause is load-bearing.
// A viewport test whose page carries no line SKIPS (that is data, not layout). Skipped is not red, so a day with no `.card-drama-line` shows the drama tests NOT red and the run fails with the coverage line
// naming them (Rule 91): re-run on a day that has one. Control, 2026-12-04 10:47Z (run 47318025562, job 144993235389): all eight passed, none skipped.
//
// REVISION 5 (2026-12-07): F13 joins the table (TESTS 15 to 16), and F05 and F13 go onto the data-streams oracle (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 10, addendum 2026-12-07): each
// judges the cards the page says it GAVE a bundle (data-streams > 0) and SKIPS, printing why, when no card was given one. Mutant I used to blank the page's REAL chips, which on a page with no card
// given a bundle leaves F05 skipped (no verdict, not red), so its snippet is replaced by one that fabricates the card state it asserts on, as J and K do for F14; its declared set is unchanged.
// S1 to S4's `red` sets were declared BEFORE their first run, from what the judge reads (judgeStreamCards in field_browser.test.js: an unmarked card fails, a card given a bundle that drew no chip fails,
// a card given none that drew one fails, and with needNames a chip must also have a name of its own, which its tooltip text does not give it). Each snippet rebuilds the state it names on every card each
// time the page changes the DOM, observes childList only (its own attribute writes never re-fire it) and is idempotent, so a card the page redraws is mutated again and the rebuild converges in one pass.
//   S1  every card loses its data-streams marker                             -> F05 and F13 red: the page no longer says what a card was given.
//   S2  every card is marked as given a bundle of 3 and draws no chip         -> F05 and F13 red: a card given a bundle drew none.
//   S3  every card is marked as given nothing and draws a named chip          -> F05 and F13 red: the marker and the card disagree (a card with chips of its own keeps them, so the Golf card is a liar too).
//   I   every card is marked as given 1 and draws one chip with no name       -> F05 red and F13 NOT: a chip exists, and only F05 asks for its name (the chip's tooltip is text, so its textContent would have called it named).
// A page with no `.game-card` skips F05 and F13 under all five, and the run fails with the coverage line naming them (Rule 91): re-run on a day that has one. None of the five depends on a card given a bundle:
// each writes the marker itself. NOT covered: that the TEST reads a real day's marker correctly is S05b (a real DOM, offline) and the real job's own F05 and F13, not this table.
//
// REVISION 6 (2026-12-10): F16 joins the table (TESTS 16 to 17) with two mutants, V14 and V15 (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, status addendum 2026-12-10, part 14, item 6;
// outbox/cc-session-2026-12-10-f16-dialog-race.md, Part 5, first row). F16 clicks the first `.card-body[data-open]` and then asserts two things: #bottom-sheet takes the class `open` within 4 s
// ('Bottom sheet did not open after card tap'), and `.bs-teams` has text ('Bottom sheet .bs-teams is empty'). Declared BEFORE the first run of the revision, from what the page does (src/legacy/field.js,
// read 2026-12-10: openBottomSheet adds `open` to #bottom-sheet with classList.add and writes `.bs-teams` once, inside the `content.innerHTML` it assigns; nothing else in field.js writes either, and
// the sheet's markup in index.html gives #bottom-sheet no class but `bottom-sheet`), not from output:
//   V14  every `open` the page adds to #bottom-sheet is taken off again in the microtask that follows (a MutationObserver on class attributes; the test's read is a separate task, so it never sees the
//        page's value, the way V1 and V2 hide the page's tier)  -> F16 red at its FIRST assertion; no other test opens the sheet, so no other is red.
//   V15  every `.bs-teams` is emptied in the microtask after the page writes it (an observer on childList and text)  -> F16 red at its SECOND assertion: the sheet opens, so the first one passes.
// The two share one declared set (['F16']) because the engine judges WHICH tests are red, not which assertion of a test failed. What tells them apart is the reason a red test records (the first line of its
// error message, kept in the row's `reasons`): outbox/layer3-f16-mutants-rig-2026-12-10.mjs runs both snippets on a model page built from the page's OWN openBottomSheet, tap delegation and sheet markup
// and requires each reason, and the runner's row for each must carry the same one. NOT covered (Rule 91): the engine does not enforce the reason (a row reads as declared whichever assertion failed), so that
// comparison is read from the committed result, not run by it; and the rig's model page is not the deployed page (its cards, its other scripts and its first-visit dialog are not in it).
// F16 SKIPS on a page with no `.game-card` (as F05 and F14 do): skipped is not red, so on a day with no card both mutants read MISMATCH and the coverage line names F16: re-run on a day that has one.
// With F16 in TESTS every one of the other 28 runs also runs it, and each of their `red` sets says F16 stays green under it: a mutant that turns it red anywhere else is a stray red, named in its row.
//
// Every injected script is classic JavaScript that runs in the top frame before the page's module script. NOT covered, stated so the gap is not inferred away (Rule 91): these are edits to the
// page's BEHAVIOUR as a test sees it (a request, a console line, an error record, what is drawn in #field-arb and in the chips), not edits to field.js's source, so they show that each
// assertion goes red when its subject is wrong, not that a particular line of field.js produces it; F14 and F05 are data-dependent (no card, no verdict: a skip), and F14's mutants
// fabricate the row they assert on. The page is the deployed one at the moment of each run, so a deploy between two runs of the table changes the page between mutants (its size and sha256
// are recorded once, from one read at the start; the page each test loaded is not hashed). The service worker is allowed, as in the real job, and is not what these mutants test.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

export const LIVE_ORIGIN = 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
export const TESTS = ['F02', 'F03', 'F04', 'F05', 'F06', 'F10', 'F13', 'F14', 'F16', 'P3-01', 'P3-02', 'P3-04', 'L1-02', 'L2-01', 'L2-03', 'L2-04', 'T2-03'];
// The id at the start of a spec's title: F02 or S02b (a letter, two digits, an optional suffix) or P3-01 (the viewport tests: a letter, a digit, a hyphen, two digits). One pattern for every reader.
export const SPEC_ID = /^([FS]\d\d\w?|[PLT]\d-\d\d)\b/;
const TEST_FILE = 'field_browser.test.js';
// The coupling with the test file's registration (checked by the self-test, proven by the runner): the two variables it reads, and the line a mutant's script prints once it has run.
export const ENV_MUTANT = 'LAYER3_MUTANT';
export const ENV_SCRIPT = 'LAYER3_MUTANT_SCRIPT';
export const MARK = '[layer3-mutant]';

// ── the mutants (declared) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const arb = (inner) => `setInterval(function(){var e=document.getElementById('field-arb');if(e){e.style.display='block';e.innerHTML='${inner}';}},50);`;
const pushError = (fn) => `setTimeout(function(){(window._fieldErrors=window._fieldErrors||[]).push({fn:'${fn}',msg:'mutant'});},2000);`;
const GOOD_BAR = '<div class="arb-header">Watch Free Tonight</div><div class="arb-row">r</div>';
// Revision 5 (F05 and F13 on the data-streams oracle; see the header). `body` runs once per `.game-card` (as `c`) each time the page changes the DOM. The observer reads childList only, so the
// attribute writes in a body never re-fire it, and every body is idempotent: a card the page redraws is mutated again, and the rebuild converges after one extra pass.
const eachCard = (body) => `new MutationObserver(function(){document.querySelectorAll('.game-card').forEach(function(c){${body}});}).observe(document,{subtree:true,childList:true});`;
// A broadcast chip as chipHTML writes one: the provider's name is the anchor's own text, then the tooltip span. The tooltip is text too, which is why `textContent` cannot tell a chip with no name from one with.
const addChip = (name) => `var a=document.createElement('a');a.className='stream-chip';a.setAttribute('data-l3m','1');${name === '' ? '' : `a.appendChild(document.createTextNode(${JSON.stringify(name)}));`}var t=document.createElement('span');t.className='chip-tip';t.textContent='Subscription required';a.appendChild(t);var r=c.querySelector('.stream-row')||c;r.insertBefore(a,r.firstChild);`;
// Revision 4 (the eight live viewport tests; see the header). A style rule is a constructed stylesheet adopted by the document: it needs no <head> (an init script runs before the document has one),
// and the page never assigns document.adoptedStyleSheets (field.js has no such line, read 2026-12-04), so nothing of the page's replaces it. `html body` raises the selector over the page's own rules.
const sheet = (css) => `var s=new CSSStyleSheet();s.replaceSync(${JSON.stringify(css)});document.adoptedStyleSheets=document.adoptedStyleSheets.concat([s]);`;
const hide = (selector, media) => sheet(media ? `@media ${media}{html body ${selector}{display:none !important}}` : `html body ${selector}{display:none !important}`);
// The page writes the tier into data-phone-tier on <body>. The observer rewrites it in the microtask after each write, so a test's read (a separate task) never sees the page's own value.
const retier = (from, to) => `new MutationObserver(function(){var b=document.body;if(b&&b.dataset.phoneTier===${JSON.stringify(from)})b.dataset.phoneTier=${JSON.stringify(to)};}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-phone-tier']});`;
const LINES = 'html body .venue-line,html body .card-drama-line';
const WIDTH = { p3: '(max-width:500px)', l1: '(min-width:600px) and (max-width:800px)', l2: '(min-width:900px) and (max-width:1000px)', t2: '(min-width:1100px) and (max-width:1200px)' };
export const MUTANTS = [
  { id: 'N0', what: 'a script that does nothing (the init-script path alone)', snippet: 'void 0;', red: [] },
  { id: 'A', what: 'F02: a request to a host that does not resolve (requestfailed)', snippet: "fetch('https://mutant-nxdomain.invalid/x').catch(function(){});", red: ['F02'] },
  { id: 'B', what: 'F02, F03, F10: a request the test file\'s route answers 503 (a 5xx no KNOWN_RESPONSES entry accounts for)', snippet: "fetch('/__mutant/503').catch(function(){});", red: ['F02', 'F03', 'F10'] },
  { id: 'C', what: 'F03, F10: a request answered 404 that no KNOWN_RESPONSES entry accounts for (F02 counts only 5xx and failures)', snippet: "fetch('/__mutant/404').catch(function(){});", red: ['F03', 'F10'] },
  { id: 'D', what: 'F03, F10: a console error no EXPECTED_CONSOLE_PATTERNS entry matches', snippet: "console.error('MUTANT unexpected console error');", red: ['F03', 'F10'] },
  { id: 'E', what: 'F04: one entry in window._fieldErrors', snippet: pushError('mutant'), red: ['F04'] },
  { id: 'F', what: 'F04, F06: an arbitrage entry in window._fieldErrors', snippet: pushError('renderArbitrageBar'), red: ['F04', 'F06'] },
  { id: 'G', what: 'F06: #field-arb shown with a row and no header', snippet: arb('<div class="arb-row">x</div>'), red: ['F06'] },
  { id: 'H', what: 'F06: #field-arb shown with its header and no row', snippet: arb('<div class="arb-header">Watch Free Tonight</div>'), red: ['F06'] },
  // REVISION 5: I is rebuilt on the oracle (it blanked the page's real chips, which a page with no card given a bundle does not have); S1 to S3 are new. Declared in the header, before the first run.
  { id: 'I', what: 'F05: every card is marked as given a bundle of 1 and draws one chip with no name of its own (F13 asks only for a chip, so it stays green)', snippet: eachCard(`c.setAttribute('data-streams','1');var cs=c.querySelectorAll('.stream-chip');if(!(cs.length===1&&cs[0].hasAttribute('data-l3m'))){cs.forEach(function(x){x.remove();});${addChip('')}}`), red: ['F05'] },
  { id: 'S1', what: 'F05, F13: every card loses its data-streams marker', snippet: eachCard("c.removeAttribute('data-streams');"), red: ['F05', 'F13'] },
  { id: 'S2', what: 'F05, F13: every card is marked as given a bundle of 3 and draws no chip', snippet: eachCard("c.setAttribute('data-streams','3');c.querySelectorAll('.stream-chip').forEach(function(x){x.remove();});"), red: ['F05', 'F13'] },
  { id: 'S3', what: 'F05, F13: every card is marked as given nothing and draws a named chip (the marker and the card disagree)', snippet: eachCard(`c.setAttribute('data-streams','0');if(!c.querySelector('.stream-chip')){${addChip('MutantTV')}}`), red: ['F05', 'F13'] },
  { id: 'J', what: 'F14: the free row counts 0 games (the bar is otherwise well formed, so F06 stays green)', snippet: arb(`${GOOD_BAR}<div class="arb-free"><strong>0 games FREE tonight</strong></div>`), red: ['F14'] },
  { id: 'K', what: 'F14: the free row does not read "N games FREE tonight"', snippet: arb(`${GOOD_BAR}<div class="arb-free"><strong>many games FREE tonight</strong></div>`), red: ['F14'] },
  // REVISION 4: the eight live viewport tests. `red` is declared from the mechanism in the header, before the first run.
  { id: 'V1', what: 'P3-01: the page writes phone-large and it reads back as phone-standard', snippet: retier('phone-large', 'phone-standard'), red: ['P3-01'] },
  { id: 'V2', what: 'L2-01: the page writes phone-landscape-wide and it reads back as phone-standard', snippet: retier('phone-landscape-wide', 'phone-standard'), red: ['L2-01'] },
  { id: 'V3', what: "P3-01: window.devicePixelRatio reads 1, so the page's own getPhoneCapability cannot answer phone-large", snippet: "Object.defineProperty(window,'devicePixelRatio',{get:function(){return 1;},configurable:true});", red: ['P3-01'] },
  { id: 'V4', what: 'P3-02, L2-03: every .venue-line is display:none at every viewport', snippet: hide('.venue-line'), red: ['P3-02', 'L2-03'] },
  { id: 'V5', what: 'P3-02: every .venue-line is display:none up to 500px wide (P3, 414)', snippet: hide('.venue-line', WIDTH.p3), red: ['P3-02'] },
  { id: 'V6', what: 'L2-03: every .venue-line is display:none from 900px to 1000px wide (L2, 932)', snippet: hide('.venue-line', WIDTH.l2), red: ['L2-03'] },
  { id: 'V7', what: 'P3-04, L1-02, L2-04, T2-03: every .card-drama-line is display:none at every viewport', snippet: hide('.card-drama-line'), red: ['P3-04', 'L1-02', 'L2-04', 'T2-03'] },
  { id: 'V8', what: 'P3-04: every .card-drama-line is display:none up to 500px wide (P3, 414)', snippet: hide('.card-drama-line', WIDTH.p3), red: ['P3-04'] },
  { id: 'V9', what: 'L1-02: every .card-drama-line is display:none from 600px to 800px wide (L1, 667)', snippet: hide('.card-drama-line', WIDTH.l1), red: ['L1-02'] },
  { id: 'V10', what: 'L2-04: every .card-drama-line is display:none from 900px to 1000px wide (L2, 932)', snippet: hide('.card-drama-line', WIDTH.l2), red: ['L2-04'] },
  { id: 'V11', what: 'T2-03: every .card-drama-line is display:none from 1100px to 1200px wide (T2, 1180)', snippet: hide('.card-drama-line', WIDTH.t2), red: ['T2-03'] },
  { id: 'V12', what: 'the six line tests: both lines are visibility:hidden at every viewport', snippet: sheet(`${LINES}{visibility:hidden !important}`), red: ['P3-02', 'P3-04', 'L1-02', 'L2-03', 'L2-04', 'T2-03'] },
  { id: 'V13', what: 'the six line tests: both lines have no height at every viewport', snippet: sheet(`${LINES}{height:0 !important;min-height:0 !important;max-height:0 !important;padding:0 !important;margin:0 !important;border:0 !important;overflow:hidden !important}`), red: ['P3-02', 'P3-04', 'L1-02', 'L2-03', 'L2-04', 'T2-03'] },
  // REVISION 6 (2026-12-10): F16. `red` is declared from the mechanism in the header, before the first run. Each observer undoes the page's own write in the microtask after it; a test's read is a separate task.
  { id: 'V14', what: "F16: the page adds `open` to #bottom-sheet and it is taken off again in the next microtask (the test's read never sees it)", snippet: "new MutationObserver(function(){var b=document.getElementById('bottom-sheet');if(b&&b.classList.contains('open'))b.classList.remove('open');}).observe(document,{subtree:true,attributes:true,attributeFilter:['class']});", red: ['F16'] },
  { id: 'V15', what: 'F16: the sheet opens and every `.bs-teams` the page writes is emptied in the next microtask', snippet: "new MutationObserver(function(){document.querySelectorAll('.bs-teams').forEach(function(e){if(e.textContent!=='')e.textContent='';});}).observe(document,{subtree:true,childList:true,characterData:true});", red: ['F16'] },
];

// ── the mutant's script (revision 3) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Top frame only, the snippet, then the announcement. The announcement comes AFTER the snippet, so a snippet that throws announces nothing; it is how the harness knows the mutation was applied in a test.
export function wrapSnippet(id, snippet) {
  if (!/^[A-Za-z0-9]+$/.test(id)) throw new Error(`mutant id ${JSON.stringify(id)} is not alphanumeric`);
  const announce = `console.log('${MARK} ${id} applied');`;
  return `(function(){if(window.top!==window)return;${snippet}\n${announce}})();`;
}

// ── report reading ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Playwright's JSON report (v1.61.1, measured 2026-12-04): suites nest (a describe inside a describe is a suite inside a suite); a spec's tests[0].status is expected | unexpected | flaky | skipped.
const STATUS = { expected: 'passed', unexpected: 'red', skipped: 'skipped', flaky: 'flaky' };
export function redTests(report) {
  if (report.errors && report.errors.length > 0) throw new Error(`the report carries ${report.errors.length} global error(s): ${String(report.errors[0].message || '').split('\n')[0]}`);
  const out = new Map();
  const walk = (s) => {
    for (const spec of s.specs || []) {
      const m = SPEC_ID.exec(spec.title);
      const t = spec.tests && spec.tests[0];
      if (m && t) out.set(m[1], STATUS[t.status] || `unknown:${t.status}`);
    }
    for (const x of s.suites || []) walk(x);
  };
  for (const s of report.suites || []) walk(s);
  return out;
}

// ── why a test is red (added 2026-12-04, after the first run) ──────────────────────────────────────────────────────────────────────────────────────
// The first run (run 47284449997, outbox/layer3-mutation-result-2026-12-04-47284449997-1.{txt,json}) found the control red on F02 F04 F10 and could say only WHICH tests: this file kept
// statuses and no message, and the job log cannot be fetched from the sandbox. A reading that cannot say why is not yet an investigation (Rule 77), so each red test's first error
// message is kept: the custom `expect` message is the first line of Playwright's `error.message` (F02's carries the failing URLs, F04's the _fieldErrors entries, F10's the console
// errors), with terminal colour codes in it even when no terminal is attached (measured 2026-12-04, v1.61.1). This changes what is REPORTED; what is JUDGED is unchanged.
const ANSI = /\u001b\[[0-9;]*m/g;
export const REASON_MAX = 1200;
export const NO_REASON = '(the report carries no error message for this test)';
export function reasonOf(t) {
  const msg = t.results?.[0]?.error?.message;
  const one = typeof msg === 'string' ? msg.replace(ANSI, '').split('\n').map((s) => s.trim()).filter(Boolean).join(' | ') : '';
  if (!one) return NO_REASON;
  return one.length > REASON_MAX ? `${one.slice(0, REASON_MAX)}…` : one;
}
// Only a test the report calls `unexpected` (red) has one: passed, skipped and flaky are not red. An explicit stack, not redTests's recursion, so the two stay independently provable.
export function redReasons(report) {
  const out = new Map();
  const stack = [...(report.suites || [])];
  while (stack.length) {
    const s = stack.pop();
    for (const spec of s.specs || []) {
      const m = SPEC_ID.exec(spec.title);
      const t = spec.tests && spec.tests[0];
      if (m && t && t.status === 'unexpected') out.set(m[1], reasonOf(t));
    }
    stack.push(...(s.suites || []));
  }
  return out;
}

// ── which mutant a test announced (revision 3) ───────────────────────────────────────────────────────────────────────────────────────────────────────
// The test file forwards the one console line the mutant's script prints once it has run, so it lands in that test's stdout: results[].stdout is [{ text }] (measured 2026-12-04, v1.61.1; an
// entry may carry a buffer instead of text). Only a line that is exactly the announcement counts. A test that never ran has no results and announced nothing, which notApplied reports
// for any test that did run.
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ANNOUNCEMENT = new RegExp('^' + reEscape(MARK) + ' ([A-Za-z0-9]+) applied$');
const announced = (text) => text.split('\n').map((l) => l.trim()).map((l) => ANNOUNCEMENT.exec(l)).filter(Boolean).map((m) => m[1]);
export function appliedIds(report) {
  const out = new Map();
  const visit = (s) => {
    for (const spec of s.specs || []) {
      const m = SPEC_ID.exec(spec.title);
      const t = spec.tests && spec.tests[0];
      if (!m || !t) continue;
      const texts = Array.isArray(t.results) ? t.results.flatMap((r) => r.stdout.map((o) => o.text)) : [];
      out.set(m[1], new Set(texts.filter((x) => typeof x === 'string').flatMap(announced)));
    }
    for (const child of s.suites || []) visit(child);
  };
  for (const s of report.suites || []) visit(s);
  return out;
}
export function readReport(report) {
  return { observed: redTests(report), reasons: redReasons(report), applied: appliedIds(report) };
}
// Red, not declared for this mutant, and not red in the control either: the tests a MISMATCH row is about.
export function strayReds(declared, observed, controlRed) {
  return TESTS.filter((t) => !declared.includes(t) && !controlRed.has(t) && observed.get(t) === 'red');
}
// One line per test that is red in the control, in TESTS order. A red test with no reason is an error, not an empty line: readReport guarantees one.
export function reasonLines(controlRed, reasons) {
  return TESTS.filter((t) => controlRed.has(t)).map((t) => {
    if (!reasons.has(t)) throw new Error(`${t} is red in the control and the report gave no reason`);
    return `control ${t} red: ${reasons.get(t)}`;
  });
}

// ── judging ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A test that ran (passed, or red) and did not announce THIS mutant did not run it; a skipped test ran nothing either way.
export function notApplied(id, observed, applied) {
  return TESTS.filter((t) => (observed.get(t) === 'red' || observed.get(t) === 'passed') && !(applied.get(t)?.has(id)));
}
// observed: Map id -> status for the tests that ran. declared: the ids that must be red. controlRed: the ids red with no edit. id: the mutant's. applied: Map test id -> Set of announced mutant ids.
export function judgeMutant(declared, observed, controlRed, id, applied) {
  const missing = TESTS.filter((t) => !observed.has(t));
  if (missing.length) return { verdict: 'mismatch', detail: `did not run: ${missing.join(' ')}` };
  const unapplied = notApplied(id, observed, applied);
  if (unapplied.length) return { verdict: 'not-applied', detail: `its script was not announced in ${unapplied.join(' ')}, so the page never ran it there` };
  const blocked = declared.filter((t) => controlRed.has(t));
  if (blocked.length) return { verdict: 'not-judged', detail: `red in the control, so a mutant cannot show it catches anything: ${blocked.join(' ')}` };
  const red = TESTS.filter((t) => observed.get(t) === 'red' && !controlRed.has(t));
  const same = red.length === declared.length && declared.every((t) => red.includes(t));
  return { verdict: same ? 'as-declared' : 'mismatch', detail: `red ${red.join(' ') || 'none'} (declared ${declared.join(' ') || 'none'})` };
}

// ── the test file's side of the coupling ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// What field_browser.test.js must carry for this harness to work: it reads both variables, forwards the announcement, and answers every /__mutant path a mutant requests. The runner is the
// proof that it does; this is the fast feedback before one (a runner run is minutes).
export function testFileProblems(testSrc, mutants) {
  const problems = [];
  const reads = (name) => new RegExp(`process\\.env\\.${name}\\b`).test(testSrc);
  if (!reads(ENV_MUTANT) || !reads(ENV_SCRIPT)) problems.push(`it does not read both ${ENV_MUTANT} and ${ENV_SCRIPT}`);
  if (!testSrc.includes(`startsWith('${MARK}')`)) problems.push(`it does not forward the console line that starts with ${MARK}`);
  const paths = new Set(mutants.flatMap((m) => [...m.snippet.matchAll(/\/__mutant\/\d+/g)].map((x) => x[0])));
  if (paths.size === 0) problems.push('no mutant requests a /__mutant path, so the route the test file registers answers nothing');
  for (const p of paths) if (!testSrc.includes(`'${p}'`)) problems.push(`it does not answer ${p}, which a mutant requests`);
  return problems;
}
// The page this harness records the identity of must be the page the tests load.
export function liveUrlOf(testSrc) {
  const m = /const LIVE_URL\s*=\s*'([^']+)';/.exec(testSrc);
  return m ? m[1] : null;
}

// ── workflow copy fidelity ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// layer3-mutation.yml's "Commit results" step is a copy of layer-suites-probe.yml's, whose behaviour is proven by outbox/layer-suites-probe-commit-step-proof-2026-12-04.mjs. A copy is
// only as proven as it is identical, so the self-test compares the two texts with the `git add` line (the only line that names this workflow's own files) set aside.
const stepText = (yaml, name) => {
  const lines = yaml.split('\n');
  const heads = lines.map((l, i) => (l === `      - name: ${name}` ? i : -1)).filter((i) => i >= 0);
  if (heads.length !== 1) throw new Error(`the step "${name}" occurs ${heads.length} times, not once`);
  const body = [];
  for (let i = heads[0] + 1; i < lines.length && !lines[i].startsWith('      - '); i += 1) body.push(lines[i]);
  return body.join('\n').replace(/\n+$/, '');
};
export function commitStepDrift(proven, copy) {
  const norm = (t) => t.split('\n').filter((l) => !/^\s*git add /.test(l)).join('\n');
  const addLines = copy.split('\n').filter((l) => /^\s*git add /.test(l));
  const problems = [];
  if (norm(proven) !== norm(copy)) problems.push('the commit step differs from the proven one beyond its git add line');
  if (addLines.length !== 1) problems.push(`the copy has ${addLines.length} git add lines, not one`);
  else if (!/outbox\/layer3-mutation-result-\*\.json/.test(addLines[0]) || !/outbox\/layer3-mutation-result-\*\.txt/.test(addLines[0])) problems.push('its git add line does not name this workflow\'s two result files');
  return problems;
}

// ── running ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function runPlaywright(id, script, reportFile) {
  return new Promise((resolve) => {
    const grep = `(${TESTS.join('|')}) — `;
    const child = spawn('npx', ['playwright', 'test', TEST_FILE, '--grep', grep, '--reporter=json', '--retries=0'], {
      env: { ...process.env, [ENV_MUTANT]: id, [ENV_SCRIPT]: script, PLAYWRIGHT_JSON_OUTPUT_NAME: reportFile }, stdio: ['ignore', 'ignore', 'pipe'],
    });
    let err = '';
    child.stderr.on('data', (d) => { err += String(d); });
    child.on('close', (code) => resolve({ code, err: err.slice(0, 400) }));
  });
}

async function runAll({ jsonOut, txtOut }) {
  const res = await fetch(`${LIVE_ORIGIN}/`);
  const html = await res.text();
  if (res.status !== 200 || html.length < 1_000_000 || !html.includes('_fieldDataReady')) throw new Error(`the deployed page is not the app (status ${res.status}, ${html.length} bytes)`);
  const sha = crypto.createHash('sha256').update(html).digest('hex').slice(0, 16);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l3-mut-'));
  const lines = [`page: ${LIVE_ORIGIN}/ ${html.length} bytes sha256 ${sha} (one read, at the start); each mutant is one init script on the deployed page itself; tests under mutation: ${TESTS.join(' ')} (${TESTS.length}); ${MUTANTS.length} mutants and a control, one Playwright run each, retries 0`];
  const rows = [];

  const once = async (id, snippet) => {
    const reportFile = path.join(dir, `${id}.json`);
    const r = await runPlaywright(id, snippet === null ? '' : wrapSnippet(id, snippet), reportFile);
    if (!fs.existsSync(reportFile)) throw new Error(`${id}: Playwright wrote no report (exit ${r.code}): ${r.err}`);
    return { ...readReport(JSON.parse(fs.readFileSync(reportFile, 'utf8'))), exit: r.code };
  };
  const show = (m) => TESTS.map((t) => `${t} ${m.get(t)}`).join(', ');
  const announcedBy = (m) => Object.fromEntries([...m].map(([t, s]) => [t, [...s]]));

  const control = await once('control', null);
  const controlRed = new Set(TESTS.filter((t) => control.observed.get(t) === 'red'));
  lines.push(`control: ${show(control.observed)}`);
  lines.push(...reasonLines(controlRed, control.reasons));
  rows.push({ id: 'control', statuses: Object.fromEntries(control.observed), reasons: Object.fromEntries(control.reasons), exit: control.exit });

  for (const m of MUTANTS) {
    const r = await once(m.id, m.snippet);
    const j = judgeMutant(m.red, r.observed, controlRed, m.id, r.applied);
    rows.push({ id: m.id, what: m.what, declared: m.red, verdict: j.verdict, detail: j.detail, statuses: Object.fromEntries(r.observed), announced: announcedBy(r.applied), reasons: Object.fromEntries(r.reasons), exit: r.exit });
    const label = { 'as-declared': 'as declared', 'not-judged': 'NOT JUDGED ', 'not-applied': 'NOT APPLIED', mismatch: 'MISMATCH    ' }[j.verdict];
    lines.push(`${m.id.padEnd(3)} ${label} ${m.what}; ${j.detail}; ${show(r.observed)}`);
    for (const t of strayReds(m.red, r.observed, controlRed)) lines.push(`      ${m.id} ${t} red, not declared: ${r.reasons.get(t)}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });

  const mut = rows.filter((r) => r.id !== 'control');
  const as = mut.filter((r) => r.verdict === 'as-declared').length;
  const notJudged = mut.filter((r) => r.verdict === 'not-judged').length;
  const notRun = mut.filter((r) => r.verdict === 'not-applied').length;
  const everyRed = TESTS.map((t) => [t, mut.some((r) => r.verdict === 'as-declared' && r.declared.includes(t))]);
  const skipped = TESTS.filter((t) => control.observed.get(t) === 'skipped');
  lines.push(`coverage: ${as} of ${mut.length} mutants as declared (${notJudged} not judged, ${notRun} not applied); control red: ${[...controlRed].join(' ') || 'none'}; control skipped: ${skipped.join(' ') || 'none'}; tests shown red by at least one as-declared mutant: ${everyRed.filter(([, v]) => v).map(([t]) => t).join(' ') || 'none'} of ${TESTS.join(' ')}`);
  const ok = as === mut.length && notJudged === 0 && notRun === 0 && everyRed.every(([, v]) => v);
  console.log(lines.join('\n'));
  if (txtOut) fs.writeFileSync(txtOut, `${lines.join('\n')}\n`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ page: { origin: LIVE_ORIGIN, bytes: html.length, sha256_16: sha }, tests: TESTS, rows, coverage: lines[lines.length - 1], ok }, null, 2));
  return ok;
}

// ── self-test ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function selfTest() {
  let failed = 0;
  // `cond` is a value or a function. A function is run here, so an exception in it is a FAIL line: the first run of revision 3 of the engine proof (outbox/layer3-mutation-engine-proof-rev3-firstrun-2026-12-04.txt)
  // found two checks (announcements at every depth, readReport carries) that THREW under an edit, which ended the whole self-test with no FAIL line and hid every check after them.
  const check = (name, cond, detail = '') => {
    let ok; let why = detail;
    try { ok = typeof cond === 'function' ? cond() : cond; } catch (e) { ok = false; why = `threw: ${String((e && e.message) || e).slice(0, 120)}`; }
    if (!ok) failed += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || !why ? '' : `: ${why}`}`);
  };
  const spec = (title, status) => ({ title, tests: [{ status, results: [{ status: 'passed', stdout: [] }] }] });

  // report reading: nested suites, every status, an id the harness does not use
  const report = { errors: [], suites: [{ title: 'f', specs: [], suites: [{ title: 'Structural', specs: [spec('F02 — a', 'expected'), spec('F03 — b', 'unexpected')], suites: [{ title: 'deep', specs: [spec('F05 — c', 'skipped'), spec('F14 — d', 'flaky')], suites: [] }] }] }] };
  const m = redTests(report);
  check('redTests reads specs at every depth', m.get('F02') === 'passed' && m.get('F03') === 'red' && m.get('F05') === 'skipped' && m.get('F14') === 'flaky' && m.size === 4, JSON.stringify([...m]));
  let threw = false; try { redTests({ errors: [{ message: 'boom' }], suites: [] }); } catch { threw = true; }
  check('redTests refuses a report with a global error', threw);

  // judging: every verdict, each constructed
  const all = (over) => { const o = new Map(TESTS.map((t) => [t, 'passed'])); for (const [k, v] of Object.entries(over)) o.set(k, v); return o; };
  const none = new Set();
  const said = (id) => new Map(TESTS.map((t) => [t, new Set([id])]));
  const saidExcept = (id, without) => new Map(TESTS.filter((t) => !without.includes(t)).map((t) => [t, new Set([id])]));
  check('judge: exactly the declared tests red is as-declared', judgeMutant(['F02', 'F03'], all({ F02: 'red', F03: 'red' }), none, 'A', said('A')).verdict === 'as-declared');
  check('judge: an extra red test is a mismatch', judgeMutant(['F02'], all({ F02: 'red', F03: 'red' }), none, 'A', said('A')).verdict === 'mismatch');
  check('judge: a declared test that stayed green is a mismatch', judgeMutant(['F02', 'F03'], all({ F02: 'red' }), none, 'A', said('A')).verdict === 'mismatch');
  check('judge: a declared test that SKIPPED caught nothing (mismatch)', judgeMutant(['F14'], all({ F14: 'skipped' }), none, 'A', said('A')).verdict === 'mismatch');
  check('judge: the no-op mutant (declared nothing) with nothing red is as-declared', judgeMutant([], all({}), none, 'N0', said('N0')).verdict === 'as-declared');
  check('judge: a declared test red in the control is NOT JUDGED', judgeMutant(['F02'], all({ F02: 'red' }), new Set(['F02']), 'A', said('A')).verdict === 'not-judged');
  check('judge: a test red in the control is not counted against a mutant that does not target it', judgeMutant(['F03'], all({ F02: 'red', F03: 'red' }), new Set(['F02']), 'A', said('A')).verdict === 'as-declared');
  check('judge: a different test red instead of the declared one is a mismatch (same count, different set)', judgeMutant(['F02'], all({ F03: 'red' }), none, 'A', said('A')).verdict === 'mismatch');
  const partial = all({}); partial.delete('F10');
  check('judge: a test that did not run is a mismatch', judgeMutant([], partial, none, 'N0', said('N0')).verdict === 'mismatch');
  // revision 3: a mutant the page never ran shows nothing, whatever the tests did
  check('judge: a passed test that announced nothing means the mutant was not applied', judgeMutant([], all({}), none, 'N0', saidExcept('N0', ['F03'])).verdict === 'not-applied');
  check('judge: a red test that announced nothing means the mutant was not applied', judgeMutant(['F02'], all({ F02: 'red' }), none, 'A', saidExcept('A', ['F02'])).verdict === 'not-applied');
  check('judge: a skipped test that announced nothing is not counted as unapplied', judgeMutant([], all({ F05: 'skipped' }), none, 'N0', saidExcept('N0', ['F05'])).verdict === 'as-declared');
  check('judge: another mutant\'s announcement does not apply this one', judgeMutant([], all({}), none, 'A', said('B')).verdict === 'not-applied');

  // why a test is red (added 2026-12-04): the first run's control was red and the harness could say only which tests
  const failing = (message) => ({ status: 'unexpected', results: [{ status: 'failed', error: { message }, stdout: [] }] });
  const rspec = (title, t) => ({ title, tests: [t] });
  check('reason: ANSI colour codes are stripped', !/\u001b/.test(reasonOf(failing('Error: \u001b[2mexpect(\u001b[22m\u001b[31mreceived\u001b[39m)'))) && reasonOf(failing('Error: \u001b[31mx\u001b[39m')) === 'Error: x');
  check('reason: lines are joined with " | " and blank lines dropped', reasonOf(failing('a\n\n  b  \n\nc')) === 'a | b | c', reasonOf(failing('a\n\n  b  \n\nc')));
  const long = reasonOf(failing('x'.repeat(REASON_MAX + 500)));
  check('reason: a long message is cut at REASON_MAX and says so', long.length === REASON_MAX + 1 && long.endsWith('…') && long.startsWith('x'.repeat(REASON_MAX)), `length ${long.length}`);
  check('reason: a red test whose report carries no error message says so, never an empty reason', reasonOf({ status: 'unexpected', results: [] }) === NO_REASON && reasonOf(failing('')) === NO_REASON && reasonOf({ status: 'unexpected' }) === NO_REASON);
  const rep2 = { errors: [], suites: [{ title: 'f', specs: [rspec('F02 — a', failing('boom 2')), rspec('F04 — b', { status: 'expected', results: [{ status: 'passed', stdout: [] }] })], suites: [{ title: 'deep', specs: [rspec('F06 — c', failing('boom 6')), rspec('F05 — d', { status: 'skipped', results: [{ status: 'skipped', stdout: [] }] }), rspec('F14 — e', { status: 'flaky', results: [{ status: 'failed', error: { message: 'flake' }, stdout: [] }, { status: 'passed', stdout: [] }] })], suites: [] }] }] };
  const rr = redReasons(rep2);
  check('reasons: only red tests have one, at every depth', rr.size === 2 && rr.get('F02') === 'boom 2' && rr.get('F06') === 'boom 6', JSON.stringify([...rr]));
  const stray = strayReds(['F04'], all({ F02: 'red', F03: 'red', F04: 'red' }), new Set(['F02']));
  check('stray: red, not declared and not red in the control', stray.length === 1 && stray[0] === 'F03', JSON.stringify(stray));
  const rmap = new Map([['F10', 'r10'], ['F02', 'r2'], ['F04', 'r4']]);
  const rl = reasonLines(new Set(['F10', 'F02']), rmap);
  let rlThrew = false; try { reasonLines(new Set(['F03']), rmap); } catch { rlThrew = true; }
  check('control lines: one per red control test in TESTS order, and a red test with no reason is an error', rl.length === 2 && rl[0] === 'control F02 red: r2' && rl[1] === 'control F10 red: r10' && rlThrew, JSON.stringify(rl));
  const rd = readReport(rep2);
  check('readReport: every red test has a reason (statuses and reasons agree)', [...rd.observed].filter(([, s]) => s === 'red').every(([id]) => rd.reasons.has(id)) && rd.observed.get('F02') === 'red' && rd.reasons.get('F02') === 'boom 2');

  // which mutant a test announced (revision 3)
  const line = (id) => ({ text: `${MARK} ${id} applied\n` });
  const aspec = (title, status, stdout) => ({ title, tests: [{ status, results: [{ status: 'passed', stdout }] }] });
  const repA = { errors: [], suites: [{ title: 'f', specs: [aspec('F02 — a', 'expected', [line('X')])], suites: [{ title: 'deep', specs: [aspec('F06 — c', 'expected', [{ text: 'noise\n' }, line('X'), line('Y')]), aspec('F05 — d', 'skipped', [])], suites: [] }] }] };
  check('announcements: read from each test\'s output at every depth', () => {
    const ap = appliedIds(repA);
    return ap.get('F02').has('X') && ap.get('F06').has('X') && ap.get('F06').has('Y') && ap.get('F05').size === 0 && ap.size === 3;
  });
  const noisy = [{ text: `${MARK} X applied and more\n` }, { text: `noise ${MARK} X applied\n` }, { text: `${MARK} X\n` }, { text: `${MARK} applied\n` }, { buffer: 'YWJj' }, { text: `  ${MARK} Z applied  \n${MARK} W applied\n` }];
  check('announcements: only a line that is exactly the announcement counts', () => [...appliedIds({ errors: [], suites: [{ title: 'f', specs: [aspec('F02 — a', 'expected', noisy)], suites: [] }] }).get('F02')].sort().join(',') === 'W,Z');
  check('readReport: carries what each test announced', () => {
    const rdA = readReport({ errors: [], suites: [{ title: 'f', specs: [aspec('F06 — c', 'expected', [line('X')])], suites: [] }] });
    return rdA.applied.get('F06').has('X') && rdA.observed.get('F06') === 'passed';
  });

  // revision 4: the ids of the eight viewport tests (a letter, a digit, a hyphen, two digits) are read by every function that reads a spec's title, from one pattern (SPEC_ID)
  const vspec = (title, status, stdout) => ({ title, tests: [{ status, results: [{ status: status === 'unexpected' ? 'failed' : 'passed', error: { message: 'why' }, stdout }] }] });
  const repV = { errors: [], suites: [{ title: 'f', specs: [], suites: [{ title: 'Viewport contracts on live data', specs: [], suites: [
    { title: 'P3', specs: [vspec('P3-01 — a', 'unexpected', [line('X')]), vspec('P3-02 — b', 'expected', [line('X')])], suites: [] },
    { title: 'L1', specs: [vspec('L1-02 — c', 'skipped', [])], suites: [] },
    { title: 'L2', specs: [vspec('L2-01 — d', 'unexpected', [line('X')]), vspec('L2-03 — e', 'expected', [line('X')]), vspec('L2-04 — f', 'flaky', [line('X')])], suites: [] },
    { title: 'T2', specs: [vspec('T2-03 — g', 'expected', [line('X')])], suites: [] },
  ] }] }] };
  check('viewport ids: redTests reads P3-01 to T2-03 at every depth, one status each', () => {
    const v = redTests(repV);
    return v.get('P3-01') === 'red' && v.get('P3-02') === 'passed' && v.get('L1-02') === 'skipped' && v.get('L2-01') === 'red' && v.get('L2-03') === 'passed' && v.get('L2-04') === 'flaky' && v.get('T2-03') === 'passed' && v.size === 7;
  });
  check('viewport ids: redReasons reads them, and only the red ones have a reason', () => {
    const v = redReasons(repV);
    return v.size === 2 && v.get('P3-01') === 'why' && v.get('L2-01') === 'why';
  });
  check('viewport ids: appliedIds reads what each announced', () => {
    const v = appliedIds(repV);
    return v.size === 7 && ['P3-01', 'P3-02', 'L2-01', 'L2-03', 'L2-04', 'T2-03'].every((id) => v.get(id).has('X')) && v.get('L1-02').size === 0;
  });
  check('viewport ids: SPEC_ID takes the id at the start of a title, and nothing that is not one', () => {
    const taken = (t) => { const r = SPEC_ID.exec(t); return r ? r[1] : null; };
    return TESTS.every((id) => taken(`${id} — x`) === id) && taken('S02b — x') === 'S02b'
      && ['P3-1 — x', 'P3-001 — x', 'p3-01 — x', 'P301 — x', 'X3-01 — x', 'F2 — x'].every((t) => taken(t) === null);
  });

  // the mutant's script, run the way a browser runs it: in a context that has a window, and a console that records
  const runScript = (script, win) => { const logs = []; let threw = false; try { vm.runInNewContext(script, { window: win, console: { log: (x) => logs.push(x) } }); } catch { threw = true; } return { logs, threw }; };
  const topWin = {}; topWin.top = topWin;
  check('wrapSnippet: runs the snippet, then announces the mutant exactly once', () => {
    const r = runScript(wrapSnippet('T1', 'window.ran=1;'), topWin);
    return !r.threw && r.logs.length === 1 && r.logs[0] === `${MARK} T1 applied` && topWin.ran === 1;
  });
  check('wrapSnippet: a frame that is not the top runs nothing and announces nothing', () => {
    const subWin = { top: {} };
    const r = runScript(wrapSnippet('T2', 'window.ran=1;'), subWin);
    return !r.threw && r.logs.length === 0 && subWin.ran === undefined;
  });
  check('wrapSnippet: a snippet that throws announces nothing', () => {
    const r = runScript(wrapSnippet('T3', "throw new Error('x');"), topWin);
    return r.threw && r.logs.length === 0;
  });
  const refusesId = (id) => { try { wrapSnippet(id, 'void 0;'); return false; } catch { return true; } };
  check('wrapSnippet: refuses an id that is not alphanumeric', () => refusesId('a-b') && refusesId('') && refusesId("x');evil('") && !refusesId('K'));

  // the test file's side of the coupling (only where the file exists: the self-test also runs from a tree without it)
  if (fs.existsSync(TEST_FILE)) {
    const src = fs.readFileSync(TEST_FILE, 'utf8');
    const problems = testFileProblems(src, MUTANTS);
    check('test file: carries what the harness needs (reads both variables, forwards the announcement, answers the paths the mutants request)', problems.length === 0, problems.join('; '));
    check('test file: LIVE_URL is the origin this harness records', () => liveUrlOf(src) === LIVE_ORIGIN, `${liveUrlOf(src)} against ${LIVE_ORIGIN}`);
  }
  check('test file: a file with none of it is reported once per missing part', () => testFileProblems('', MUTANTS).length === 4, JSON.stringify(testFileProblems('', MUTANTS)));
  check('test file: LIVE_URL is read from its constant and from nothing else', () => liveUrlOf("const LIVE_URL    = 'https://a.example';\nconst OTHER = 'https://b.example';") === 'https://a.example' && liveUrlOf("const OTHER = 'https://b.example';") === null);

  // the mutants' own shape
  check('mutants: ids are unique and every declared red test is one of the tests under mutation', new Set(MUTANTS.map((x) => x.id)).size === MUTANTS.length && MUTANTS.every((x) => x.red.every((t) => TESTS.includes(t))));
  check('mutants: every test under mutation is declared red by at least one mutant', TESTS.every((t) => MUTANTS.some((x) => x.red.includes(t))));
  check('mutants: every snippet wraps into a script that parses', () => MUTANTS.every((x) => { try { new vm.Script(wrapSnippet(x.id, x.snippet)); return true; } catch { return false; } }));

  // workflow copy fidelity (only where both workflow files exist: the self-test also runs from a tree without the new one)
  const provenFile = '.github/workflows/layer-suites-probe.yml';
  const copyFile = '.github/workflows/layer3-mutation.yml';
  if (fs.existsSync(provenFile) && fs.existsSync(copyFile)) {
    const problems = commitStepDrift(stepText(fs.readFileSync(provenFile, 'utf8'), 'Commit results'), stepText(fs.readFileSync(copyFile, 'utf8'), 'Commit results'));
    check('workflow: the commit step is the proven one with its own git add line', problems.length === 0, problems.join('; '));
  }
  const drift = commitStepDrift('a\ngit add x\nb', 'a\ngit add outbox/layer3-mutation-result-*.json outbox/layer3-mutation-result-*.txt\nc');
  check('workflow: a copy that differs from the proven step is reported', drift.length === 1 && /differs/.test(drift[0]), JSON.stringify(drift));
  check('workflow: a copy whose git add line names other files is reported', commitStepDrift('a\ngit add x\nb', 'a\ngit add outbox/other.json\nb').length === 1);
  check('workflow: an identical step with the right git add line is clean', commitStepDrift('a\ngit add x\nb', 'a\ngit add outbox/layer3-mutation-result-*.json outbox/layer3-mutation-result-*.txt\nb').length === 0);

  console.log(`${failed === 0 ? 'self-test: all checks passed' : `self-test: ${failed} check(s) FAILED`}`);
  return failed === 0;
}

// ── entry ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
  if (argv.includes('--self-test')) process.exit((await selfTest()) ? 0 : 1);
  if (argv.includes('--run')) process.exit((await runAll({ jsonOut: arg('--json-out'), txtOut: arg('--txt-out') })) ? 0 : 1);
  console.error('usage: layer3-mutation-2026-12-03.mjs --self-test | --run [--json-out file] [--txt-out file]');
  process.exit(64);
}
