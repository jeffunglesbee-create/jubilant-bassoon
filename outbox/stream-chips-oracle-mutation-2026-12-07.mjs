#!/usr/bin/env node
// Mutation proof for the broadcast chip oracle (S05, S05b and S06 in field_browser.test.js): each edit of the test file must turn exactly the checks it should red (Rule 90).
//
//   node outbox/stream-chips-oracle-mutation-2026-12-07.mjs [--json-out <path>] [--chromium <executable>]      (from the repo root; no network)
//
// `--chromium` is for a machine whose Playwright browser is not where this repo's Playwright looks (the session sandbox: /opt/pw-browsers/chromium). It is written into the SCRATCH copy of
// playwright.config.js only; the repo's config is untouched. On a runner the browser is installed where Playwright expects it and the flag is not needed.
//
// WHAT IS UNDER TEST. F05 and F13 (live page, run on a runner) read each card's data-streams marker and its chips through collectStreamCards(page) and judge them with
// judgeStreamCards(cards, { needNames }). S05 judges 22 designed card sets (verdict AND the printed line, which carries the denominators). S05b runs the collector over a real DOM
// (page.setContent, no network) and composes it with the judge. S06 reads the test file's own source for the wiring of F05 and F13: gated on a card, waits for data-ready, judges with
// the right needNames, prints, skips on a skip, asserts on anything else, and the only two callers of the judge are those two tests. The scratch copy runs `-g "Broadcast chip oracle"`.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). The control must run exactly S05, S05b and S06 and pass all three. A mutant's `declared` is the EXACT set
// of the three that must go red; a mutant whose edit changes nothing, or whose anchor is not unique, aborts the run (NOT CAUGHT with no mutation applied would be worse than no test).
//   judge, S05 reads the designed sets:
//   M1  the unmarked rule off (`c.mark === null` -> false)        -> S05: an unmarked card falls to the malformed rule, still a fail, but J02, J03 and J22 print another line. S05b, S06 pass.
//   M2  an empty marker is a count (/^\d+$/ -> /^\d*$/)           -> S05: J04 `''` is read as 0 and the set skips instead of failing.
//   M3  a negative number is a count (/^-?\d+$/)                  -> S05: J06 `-1` is read as a count below 1 and the set skips instead of failing.
//   M4  the malformed rule off                                    -> S05: J04 to J07 reach the later rules.
//   M5  the liar rule off                                         -> S05: J18 and J19 no longer fail.
//   M6  a zero marker counts as given (`> 0` -> `>= 0`)           -> S05: J08 fails instead of skipping and J11 fails instead of passing. S05b: its V2-beside-a-carrier page fails instead of passing.
//   M7  the skip is returned as a pass                            -> S05: J08. S05b: its all-zero page wants a skip.
//   M8  a card given a bundle that drew nothing is not counted    -> S05: J10 passes. S05b: its empty-carrier page passes.
//   M9  names are never required (`needNames &&` -> `false &&`)   -> S05: J16, J21. S05b: its unnamed-chip page for F05 passes.
//   M10 names are always required (`needNames &&` -> `true &&`)   -> S05: J15. S05b: its F13 unnamed-chip page fails.
//   M11 only the first card given a bundle is judged              -> S05: J12 (the good card first) passes. S05b has single carriers: passes.
//   M12 no card read is a skip, not a fail                        -> S05: J01. S05b has no empty page: passes.
//   M13 the printed line loses its denominator ("1 of 3 cards")   -> S05: the fragments of J09, J11, J14, J15, J17, J20 are gone. S05b, S06 do not read the line.
//   E1  `c.mark === null` -> `c.mark == null`                     -> BOTH PASS: equivalent here. It differs only for `undefined`, which the collector never returns (S05b pins that).
//   collector, S05b reads a real DOM:
//   C1  the card selector typed wrong                             -> S05b: the collector returns no card.
//   C2  the marker attribute typed wrong (data-stream)            -> S05b: every marker reads null.
//   C3  the chip selector typed wrong                             -> S05b: no card has a chip.
//   C4  chips read page-wide, not inside the card                 -> S05b: every card gets every chip, the one outside any card included.
//   C5  the name is the chip's whole textContent (the old rule)   -> S05b: the tooltip is part of every name, and the unnamed chip is named.
//   C6  the name is not trimmed                                   -> S05b: '  ESPN ' keeps its spaces.
//   C7  the first text node, blank or not                         -> BOTH PASS: equivalent on chipHTML's real markup, whose first direct text node IS the name (a blank node before it is not a shape chipHTML writes).
//   wiring, S06 reads the source:
//   T1  F05 asks for no names                                     -> S06: F05 does not judge with needNames true.
//   T2  F13 asks for names                                        -> S06: F13 does not judge with needNames false.
//   T3  F05's expect removed                                      -> S06: F05 asserts nothing on the verdict.
//   T4  F13 skips on anything but a pass                          -> S06: F13's skip line is not the designed one (a red page would skip).
//   T5  F13 reads the cards before waiting for data-ready         -> S06: the wait is gone.
//   T6  a third caller of the judge (in F14)                      -> S06: three calls against the two rows.
//   T7  F05 prints nothing                                        -> S06: the denominators are not printed.
//   T8  F13's card gate removed                                   -> S06: F13 is not gated on a card.
//   T9  F05 asserts the verdict is a fail                         -> S06: the assertion is not `.toBe('pass')`.
//   T10 F05's failure message drops the verdict line              -> S06: the assertion's message no longer carries ${v.say}.
//
// REVISION 2 (2026-12-07, later in the session). F05 and F13 now wait for a card given a bundle before they conclude there is none (awaitStreamCarrier in field_browser.test.js): the Golf card is created
// by a 4000 ms timer that fetchSchedule arms AFTER it sets the data-ready sentinel, and both tests read at sentinel + 2000 ms, so on a day whose first render gave no card a bundle they could never see it
// (the Layer 3 job of 389c2ea read 12 cards and skipped; the handoff browser read 13 a few seconds later). S07 tests the wait on real pages and stubbed errors. The control must now run exactly S05, S05b, S06
// and S07 and pass all four. DECLARED BEFORE THE FIRST RUN OF THIS REVISION, from what each edit changes in the helper and from what S06 and S07 read; the first run's files are kept, and a mismatch is
// investigated, never re-declared. Two existing anchors (the collector's card selector and marker line) were lengthened so they stay unique now that the helper also reads cards; T5's edit is the same
// edit at the new F13 text. S07 reads five pages (a card given a bundle already there; one arriving at 400 ms; cards given nothing and markers that are not counts; no card; a card given nothing
// arriving at 200 ms) and two stubbed errors (a timeout, and a closed page).
//   helper, S07:
//   W1  a zero marker ends the wait (> 0 -> >= 0)                          -> S07: the page of markers that are not given ends the wait at once and says one is on the page.
//   W2  a marker that is not a count ends the wait (the count rule off)    -> S07: the same page, through its "1.5".
//   W3  any error is read as "none appeared" (the rethrow removed)         -> S07: the stubbed closed-page error is returned, not thrown.
//   W4  the cap is 1 ms, not the one passed in                             -> S07: the card that arrives after 400 ms is not waited for.
//   W5  a wait that ran out still says one is on the page                  -> S07: the pages with no card given a bundle say one is.
//   W6  the printed time is the cap, not the time waited                   -> S07: the page with a card already there prints its 3000 ms cap as the time waited.
//   W7  the clock starts after the wait                                    -> S07: every printed wait is 0 ms (the late card, and the pages that waited their whole cap).
//   W8  the printed verdict is inverted                                    -> S07: every line says the other thing.
//   W9  the printed cap is the constant, not the one passed in             -> S07: the lines print 15000 where 3000 and 600 were passed.
//   W10 only the first card is looked at                                   -> S07: the page whose first card is given nothing and second a bundle waits its cap and says none appeared.
//   E2  `e && e.name !== 'TimeoutError'` -> `e.name !== 'TimeoutError'`     -> BOTH PASS: equivalent here. It differs only for a thrown null or undefined, which Playwright does not throw.
//   wiring, S06 reads the source:
//   T11 F05 does not wait for a card given a bundle                        -> S06: F05 has no wait between data-ready and the read.
//   T12 F13 waits for a card given a bundle after it has read the cards    -> S06: the wait is not between data-ready and the read.
//   T13 F13 passes a cap of its own (0)                                    -> S06: the call is not the designed one.
//   T14 F05's wait carries F13's label                                     -> S06: F05's call is not the designed one.
//   T15 a third caller of the wait, in F14                                 -> S06: three calls against the two rows.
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

const TESTS = ['S05', 'S05b', 'S06', 'S07'];

// anchors: each must occur exactly once in the test file, and each edit must change it
const A = {
  unmarked: "const unmarked = cards.filter((c) => c.mark === null);",
  mark: "const STREAM_MARK = /^\\d+$/;",
  malformed: "const malformed = cards.filter((c) => !STREAM_MARK.test(c.mark));",
  liars: "const liars = cards.filter((c) => Number(c.mark) === 0 && c.chips.length > 0);",
  given: "const given = cards.filter((c) => Number(c.mark) > 0);",
  skip: "if (given.length === 0) return { verdict: 'skip',",
  bad: "const bad = given.filter((c) => c.chips.length === 0 || (needNames && !c.chips.some((name) => name !== '')));",
  empty: "if (n === 0) return { verdict: 'fail',",
  counts: "const counts = `${given.length} of ${n} cards were given a bundle and drew",
  cardSel: "Array.from(document.querySelectorAll('.game-card')).map((card) => ({",
  attr: "mark: card.getAttribute('data-streams'),",
  chipSel: "card.querySelectorAll('.stream-chip')",
  nameBody: "      const first = Array.from(chip.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim() !== '');\n      return first ? first.textContent.trim() : '';",
  trim: "return first ? first.textContent.trim() : '';",
  firstNode: "n.nodeType === 3 && n.textContent.trim() !== ''",
  f05Judge: "const v = judgeStreamCards(await collectStreamCards(page), { needNames: true });",
  f13Judge: "const v = judgeStreamCards(await collectStreamCards(page), { needNames: false });",
  f05Expect: "    expect(v.verdict, `Broadcast chips do not name a provider — Pipeline B or the SR registry is not rendering: ${v.say}`).toBe('pass');",
  f13SkipLine: "console.log(`F13: ${v.say}`);\n    if (v.verdict === 'skip') { test.skip(true, v.say); return; }",
  f13Wait: "    await awaitReady(page, 2000);\n    await awaitStreamCarrier(page, 'F13');\n\n    const v = judgeStreamCards(await collectStreamCards(page), { needNames: false });",
  f05Carrier: "    await awaitStreamCarrier(page, 'F05');\n",
  f13Carrier: "    await awaitStreamCarrier(page, 'F13');\n",
  wGiven: "return mark !== null && count.test(mark) && Number(mark) > 0; });",
  wRethrow: "    if (e && e.name !== 'TimeoutError') throw e;\n",
  wTimeout: "}, STREAM_MARK.source, { timeout: maxMs });",
  wFound: "    found = false;\n",
  wPrint: "console.log(`${id}: waited ${Date.now() - t0} ms (cap ${maxMs} ms) for a card given a broadcast bundle: ${found ? 'one is on the page' : 'none appeared'}`);",
  wClock: "  const t0 = Date.now();\n  let found = true;\n  try {",
  wSome: ".some((card) => { const mark = card.getAttribute('data-streams');",
  f14Gate: "    if (!(await cardsRendered(page))) { test.skip(true, 'No game data — skip arbitrage report data test'); return; }",
  f05Print: "    console.log(`F05: ${v.say}`);\n",
  f13Gate: "    if (!(await cardsRendered(page))) { test.skip(true, 'No game cards — skip stream chip test'); return; }",
};

const MUTANTS = [
  { id: 'M1', what: 'the unmarked rule off', edits: [[A.unmarked, "const unmarked = cards.filter((c) => false);"]], declared: ['S05'] },
  { id: 'M2', what: 'an empty marker is a count', edits: [[A.mark, "const STREAM_MARK = /^\\d*$/;"]], declared: ['S05'] },
  { id: 'M3', what: 'a negative number is a count', edits: [[A.mark, "const STREAM_MARK = /^-?\\d+$/;"]], declared: ['S05'] },
  { id: 'M4', what: 'the malformed rule off', edits: [[A.malformed, "const malformed = cards.filter((c) => false);"]], declared: ['S05'] },
  { id: 'M5', what: 'the liar rule off', edits: [[A.liars, "const liars = cards.filter((c) => false);"]], declared: ['S05'] },
  { id: 'M6', what: 'a zero marker counts as given', edits: [[A.given, "const given = cards.filter((c) => Number(c.mark) >= 0);"]], declared: ['S05', 'S05b'] },
  { id: 'M7', what: 'the skip is returned as a pass', edits: [[A.skip, "if (given.length === 0) return { verdict: 'pass',"]], declared: ['S05', 'S05b'] },
  { id: 'M8', what: 'a card given a bundle that drew nothing is not counted', edits: [[A.bad, "const bad = given.filter((c) => (needNames && !c.chips.some((name) => name !== '')));"]], declared: ['S05', 'S05b'] },
  { id: 'M9', what: 'names are never required', edits: [[A.bad, A.bad.replace('needNames &&', 'false &&')]], declared: ['S05', 'S05b'] },
  { id: 'M10', what: 'names are always required', edits: [[A.bad, A.bad.replace('needNames &&', 'true &&')]], declared: ['S05', 'S05b'] },
  { id: 'M11', what: 'only the first card given a bundle is judged', edits: [[A.bad, A.bad.replace('given.filter(', 'given.slice(0, 1).filter(')]], declared: ['S05'] },
  { id: 'M12', what: 'no card read is a skip, not a fail', edits: [[A.empty, "if (n === 0) return { verdict: 'skip',"]], declared: ['S05'] },
  { id: 'M13', what: 'the printed line loses its denominator', edits: [[A.counts, "const counts = `${given.length} cards were given a bundle and drew"]], declared: ['S05'] },
  { id: 'E1', what: '`c.mark === null` -> `c.mark == null`', edits: [[A.unmarked, "const unmarked = cards.filter((c) => c.mark == null);"]], declared: [], equivalent: true },
  { id: 'C1', what: 'the card selector typed wrong', edits: [[A.cardSel, A.cardSel.replace('.game-card', '.game-cardx')]], declared: ['S05b'] },
  { id: 'C2', what: 'the marker attribute typed wrong', edits: [[A.attr, "mark: card.getAttribute('data-stream'),"]], declared: ['S05b'] },
  { id: 'C3', what: 'the chip selector typed wrong', edits: [[A.chipSel, "card.querySelectorAll('.stream-chipx')"]], declared: ['S05b'] },
  { id: 'C4', what: 'chips read page-wide, not inside the card', edits: [[A.chipSel, "document.querySelectorAll('.stream-chip')"]], declared: ['S05b'] },
  { id: 'C5', what: 'the name is the chip\'s whole textContent', edits: [[A.nameBody, "      return chip.textContent.trim();"]], declared: ['S05b'] },
  { id: 'C6', what: 'the name is not trimmed', edits: [[A.trim, "return first ? first.textContent : '';"]], declared: ['S05b'] },
  { id: 'C7', what: 'the first text node, blank or not', edits: [[A.firstNode, "n.nodeType === 3"]], declared: [], equivalent: true },
  { id: 'T1', what: 'F05 asks for no names', edits: [[A.f05Judge, A.f05Judge.replace('needNames: true', 'needNames: false')]], declared: ['S06'] },
  { id: 'T2', what: 'F13 asks for names', edits: [[A.f13Judge, A.f13Judge.replace('needNames: false', 'needNames: true')]], declared: ['S06'] },
  { id: 'T3', what: 'F05\'s expect removed', edits: [[A.f05Expect, '']], declared: ['S06'] },
  { id: 'T4', what: 'F13 skips on anything but a pass', edits: [[A.f13SkipLine, A.f13SkipLine.replace("v.verdict === 'skip'", "v.verdict !== 'pass'")]], declared: ['S06'] },
  { id: 'T5', what: 'F13 reads the cards before waiting for data-ready', edits: [[A.f13Wait, A.f13Wait.replace('    await awaitReady(page, 2000);\n', '')]], declared: ['S06'] },
  { id: 'T6', what: 'a third caller of the judge, in F14', edits: [[A.f14Gate, `${A.f14Gate}\n    judgeStreamCards([], { needNames: false });`]], declared: ['S06'] },
  { id: 'T7', what: 'F05 prints nothing', edits: [[A.f05Print, '']], declared: ['S06'] },
  { id: 'T8', what: 'F13\'s card gate removed', edits: [[A.f13Gate, '']], declared: ['S06'] },
  { id: 'T9', what: 'F05 asserts the verdict is a fail', edits: [[A.f05Expect, A.f05Expect.replace(".toBe('pass')", ".toBe('fail')")]], declared: ['S06'] },
  { id: 'T10', what: 'F05\'s failure message drops the verdict line', edits: [[A.f05Expect, A.f05Expect.replace(': ${v.say}`', '`')]], declared: ['S06'] },
  // revision 2: the wait for a card given a bundle (awaitStreamCarrier), read by S07, and its wiring, read by S06
  { id: 'W1', what: 'a zero marker ends the wait (> 0 -> >= 0)', edits: [[A.wGiven, A.wGiven.replace('> 0', '>= 0')]], declared: ['S07'] },
  { id: 'W2', what: 'a marker that is not a count ends the wait (the count rule off)', edits: [[A.wGiven, 'return mark !== null && Number(mark) > 0; });']], declared: ['S07'] },
  { id: 'W3', what: 'any error is read as "none appeared" (the rethrow removed)', edits: [[A.wRethrow, '']], declared: ['S07'] },
  { id: 'W4', what: 'the cap is 1 ms, not the one passed in', edits: [[A.wTimeout, A.wTimeout.replace('timeout: maxMs', 'timeout: 1')]], declared: ['S07'] },
  { id: 'W5', what: 'a wait that ran out still says one is on the page', edits: [[A.wFound, '']], declared: ['S07'] },
  { id: 'W6', what: 'the printed time is the cap, not the time waited', edits: [[A.wPrint, A.wPrint.replace('${Date.now() - t0} ms (cap', '${maxMs} ms (cap')]], declared: ['S07'] },
  { id: 'W7', what: 'the clock starts after the wait', edits: [[A.wClock, '  let found = true;\n  try {'], [A.wPrint, `const t0 = Date.now();\n  ${A.wPrint}`]], declared: ['S07'] },
  { id: 'W8', what: 'the printed verdict is inverted', edits: [[A.wPrint, A.wPrint.replace("${found ? 'one is on the page' : 'none appeared'}", "${found ? 'none appeared' : 'one is on the page'}")]], declared: ['S07'] },
  { id: 'W9', what: 'the printed cap is the constant, not the one passed in', edits: [[A.wPrint, A.wPrint.replace('(cap ${maxMs} ms)', '(cap ${STREAM_CARRIER_WAIT_MS} ms)')]], declared: ['S07'] },
  { id: 'W10', what: 'only the first card is looked at', edits: [[A.wSome, `.slice(0, 1)${A.wSome}`]], declared: ['S07'] },
  { id: 'E2', what: '`e && e.name !== \'TimeoutError\'` -> `e.name !== \'TimeoutError\'`', edits: [[A.wRethrow, "    if (e.name !== 'TimeoutError') throw e;\n"]], declared: [], equivalent: true },
  { id: 'T11', what: 'F05 does not wait for a card given a bundle', edits: [[A.f05Carrier, '']], declared: ['S06'] },
  { id: 'T12', what: 'F13 waits for a card given a bundle after it has read the cards', edits: [[A.f13Carrier, ''], [A.f13Judge, `${A.f13Judge}\n    await awaitStreamCarrier(page, 'F13');`]], declared: ['S06'] },
  { id: 'T13', what: 'F13 passes a cap of its own (0)', edits: [[A.f13Carrier, "    await awaitStreamCarrier(page, 'F13', 0);\n"]], declared: ['S06'] },
  { id: 'T14', what: 'F05\'s wait carries F13\'s label', edits: [[A.f05Carrier, "    await awaitStreamCarrier(page, 'F13');\n"]], declared: ['S06'] },
  { id: 'T15', what: 'a third caller of the wait, in F14', edits: [[A.f14Gate, `${A.f14Gate}\n    await awaitStreamCarrier(page, 'F14');`]], declared: ['S06'] },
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
  if (cur === text && !MUTANTS.find((m) => m.id === id)?.equivalent) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

function runTests(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `l3chips-${label}-`));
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
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'), ['test', 'field_browser.test.js', '-g', 'Broadcast chip oracle', '--reporter=json', '--retries=0'], { cwd: dir, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch { /* reported below */ }
  const specs = [];
  const walk = (suite) => { for (const sp of suite.specs || []) specs.push({ id: sp.title.split(' ')[0], ok: sp.ok }); for (const s of suite.suites || []) walk(s); };
  if (report) for (const s of report.suites || []) walk(s);
  fs.rmSync(dir, { recursive: true, force: true });
  return { specs, failed: specs.filter((x) => !x.ok).map((x) => x.id), ran: specs.length, parsed: !!report };
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(TEST, m.edits, m.id) }));
const results = [];
let bad = 0;

const control = runTests('control', TEST);
const controlOk = control.parsed && control.ran === TESTS.length && control.failed.length === 0 && same(control.specs.map((x) => x.id), TESTS);
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.ran} tests ran (${control.specs.map((x) => x.id).join(', ')}); failing: [${control.failed.join(', ')}]`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, ran: control.ran, failed: control.failed });

for (const { m, text } of built) {
  const r = runTests(m.id, text);
  const ok = r.parsed && r.ran === TESTS.length && same(r.failed, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${r.failed.join(', ')}]  (${r.ran} tests ran)`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: r.failed, ran: r.ran, ok, equivalent: !!m.equivalent });
}

const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; tests under mutation: ${TESTS.join(' ')}; each shown red by at least one as-declared mutant: ${TESTS.map((t) => `${t} ${results.some((r) => r.id !== 'control' && r.ok && r.declared.includes(t))}`).join(', ')}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-07', method: 'playwright over a mutated scratch copy of field_browser.test.js', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
