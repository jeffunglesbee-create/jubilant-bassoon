#!/usr/bin/env node
// Local rig for the F16 mutants V14 and V15 of outbox/layer3-mutation-2026-12-03.mjs (Rule 90, MUTATE-FIRST-A): the snippets are run on a model page, against F16's own body, before a runner spends its minutes on them.
//
//   node outbox/layer3-f16-mutants-rig-2026-12-10.mjs --chromium <executable> [--json-out f] [--txt-out f]      needs Chromium; the page's requests are all answered by the rig and counted in each row
//   RIG_SABOTAGE='V14:V15'        runs V15's snippet under V14's id and declared set      (the declared set is the same, the assertion that fails is not)
//   RIG_SABOTAGE='V15:V14'        the same the other way round
//   RIG_SABOTAGE='V14=void 0;'    runs this snippet instead of V14's                        (an applied mutant that changes nothing)
//   RIG_SABOTAGE='V15+=throw 1;'  runs V15's own snippet, then this one                     (an effect with no announcement)
//   Each must exit 1 with a MISMATCH row naming what failed: the rig is not trusted until it has failed on purpose.
//
// WHAT IT SHOWS. For the control (no script), N0 (a script that does nothing), V14 and V15, on one model page: what F16's OWN BODY does there, cut from field_browser.test.js between anchors and run with the
// real `expect` (pass, or fail with which message); that the mutant's one console line is printed (the announcement the harness requires); what the sheet looks like after F16, and after a SECOND open through
// the page's own function in a separate task (V14 hides every open, not only the first; V15 empties every rebuild); that the page raised no error; and that it stays responsive (every read is timed, because
// an observer that re-fired on its own writes would hang the page). The model page runs the page's OWN ?wpt bypass, card tap delegation, getEl, isAmnestyState, _bsFocusFirst and openBottomSheet, each cut from
// src/legacy/field.js between anchors, and the page's OWN sheet markup, cut from index.html. Nothing the sheet shows is typed here: `.bs-teams` can only be written by openBottomSheet, because the model
// page has none until it runs (the control checks that).
//
// WHY THE REASON IS PINNED HERE. The engine judges WHICH tests are red, not which assertion failed, and V14 and V15 declare the same set (F16). A V14 that failed F16 at the second assertion, or a V15 at the
// first, would be judged as declared. This rig is where each mutant is shown failing the assertion it was built for (V14 the first, V15 the second). The runner row's `reasons` carry the same message and are
// read separately; the engine does not enforce either, and says so (outbox/layer3-mutation-2026-12-03.mjs, REVISION 6).
//
// WHAT IT DOES NOT SHOW (Rule 91). That the DEPLOYED page reacts the same way: the cards, the sheet's stylesheet and everything else the page runs are not here. The runner run (layer3-mutation.yml) is the
// proof on the deployed page; this is the proof that the snippets, as instruments, do what they say. The coverage line says which names are stubbed. It does not run the other 16 tests or the other 28 mutants.
import fs from 'node:fs';
import pw from 'playwright';
import { expect } from '@playwright/test';
import { MUTANTS, MARK, wrapSnippet, liveUrlOf } from './layer3-mutation-2026-12-03.mjs';

const { chromium } = pw;
const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };
const argv = process.argv.slice(2);
const arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const cut = (text, from, to, what) => {
  const n1 = text.split(from).length - 1;
  const n2 = text.split(to).length - 1;
  if (n1 !== 1 || n2 !== 1) abort(`${what}: anchors occur ${n1} and ${n2} times, not once each: ${from.slice(0, 60)} .. ${to.slice(0, 60)}`);
  const a = text.indexOf(from);
  const b = text.indexOf(to);
  if (!(a < b)) abort(`${what}: the end anchor does not come after the start`);
  return text.slice(a, b);
};
const mustHold = (text, parts, what) => { for (const p of parts) if (!text.includes(p)) abort(`${what}: the cut text does not contain ${p.slice(0, 60)}`); };

// ── F16's own body, from the test file ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const testSrc = fs.readFileSync('field_browser.test.js', 'utf8');
const F16_HEAD = "test('F16 — Game card tap opens bottom sheet', async ({ page }) => {";
const f16Body = cut(testSrc, F16_HEAD, "  });\n\n  test('F17 — Playoff cards have series brief injected'", 'F16').slice(F16_HEAD.length);
mustHold(f16Body, ["page.goto(LIVE_URL + '?wpt'", "locator('.card-body[data-open]')", "locator('#bottom-sheet')", "locator('.bs-teams')"], 'F16');
const LIVE_URL = liveUrlOf(testSrc);
const waitMatch = /^const LOAD_WAIT_MS = (\d+);/m.exec(testSrc);
if (LIVE_URL === null || waitMatch === null) abort('the test file has no LIVE_URL or no LOAD_WAIT_MS constant');
const LOAD_WAIT_MS = Number(waitMatch[1]);
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const runF16 = new AsyncFunction('page', 'test', 'expect', 'LIVE_URL', 'LOAD_WAIT_MS', f16Body);

// ── the page's own code and markup ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const field = fs.readFileSync('src/legacy/field.js', 'utf8');
const wptSrc = cut(field, '// ── ?wpt test mode bypass (PM-26-A · Rule 54)', '// ── Adapter Proof Mode (AVV — 2026-06-29)', 'the ?wpt bypass');
const getElSrc = cut(field, 'function getEl(id) {', '// isToday: returns true if the given ISO timestamp', 'getEl');
const sheetSrc = cut(field, 'function isAmnestyState(state) {', '// ── Bottom sheet: swipe-to-dismiss + focus trap', 'isAmnestyState to openBottomSheet');
const tapSrc = cut(field, '(function initCardTapDelegation() {', 'document.getElementById("refresh-btn").addEventListener("click"', 'the card tap delegation');
mustHold(wptSrc, ["has('wpt')", "localStorage.setItem('field_setup_done', '1')"], 'the ?wpt bypass');
mustHold(sheetSrc, ['function _bsFocusFirst(sheet) {', 'function openBottomSheet(gameId) {', 'class="bs-teams"', "_bsEl2.classList.add('open')"], 'the sheet code');
mustHold(tapSrc, ["e.target.closest('.game-card')", 'openBottomSheet(id)'], 'the card tap delegation');
const indexHtml = fs.readFileSync('index.html', 'utf8');
const sheetHTML = cut(indexHtml, '<!-- Bottom-sheet overlay -->', '<!-- ══ FIELD DESK', 'the sheet markup');
mustHold(sheetHTML, ['id="bottom-sheet"', 'id="bs-content"', 'id="bs-overlay"'], 'the sheet markup');

// What the page's own code reads from the rest of the page, as the smallest values that let the branch this data takes run. Every other name the cut code mentions is listed in the coverage line.
const STUBS = {
  allData: "var allData = { sports: [{ sport: 'NBA', games: [{ _id: 'g1', home: 'Home', away: 'Away', start_time: '2026-12-10T00:30:00Z' }, { _id: 'g2', home: 'Second Home', away: 'Second Away', start_time: '2026-12-10T01:00:00Z' }] }] };",
  espnScores: 'var espnScores = {};',
  _gameBriefCache: 'var _gameBriefCache = {};',
  AMERICAN_SPORTS: "var AMERICAN_SPORTS = new Set(['NBA']);",
  recordWatchOpen: 'function recordWatchOpen() {}',
  buildDramaSparklineSVG: "function buildDramaSparklineSVG() { return ''; }",
  buildStoryTape: "function buildStoryTape() { return ''; }",
  getSmoothedDrama: 'function getSmoothedDrama() { return null; }',
  fmtTime: 'function fmtTime(iso) { return String(iso); }',
  _threadRelease: 'function _threadRelease() {}',
  fetchGameBriefOnDemand: 'function fetchGameBriefOnDemand() { return Promise.resolve(null); }',
  fetchLastMeeting: 'function fetchLastMeeting() { return Promise.resolve(null); }',
};
const NOT_DEFINED = ['teamNick', 'espnPeriodLabel', 'getDramaPeak', 'getDramaSustained', 'getDramaTrend', 'captureFieldError', 'buildScoreNarrativeContext', 'buildDramaArcDescription', 'buildThreadSectionHTML', '_wireThreadSection', '_threadSection', 'scheduleRenderAll', 'fetchPLMatch', 'recordSeriesGame'];
for (const n of NOT_DEFINED) { if (!sheetSrc.includes(n)) abort(`${n} is listed as referenced by the sheet code and is not`); if (n in STUBS) abort(`${n} is both stubbed and listed as not defined`); }
const pageScript = [wptSrc, Object.values(STUBS).join('\n'), getElSrc, sheetSrc, tapSrc].join('\n');
if (/<\/script|<!--/i.test(pageScript)) abort('the page script contains </script or <!--, which an inline script cannot carry');
const card = (id, away, home) => `<div class="game-card" data-gameid="${id}" data-sport="NBA"><div class="card-body" role="button" tabindex="0" data-open="${id}" aria-label="Game intel for ${away} at ${home}">${away} at ${home}</div></div>`;
const MODEL = `<!doctype html><html><head><meta charset="utf-8"><title>model</title></head><body>
<main class="main" id="main">${card('g1', 'Away', 'Home')}${card('g2', 'Second Away', 'Second Home')}</main>
${sheetHTML}
<script>${pageScript}</script>
</body></html>`;

// ── the arms, and what each is declared to do (from the mechanism, before the first run) ──────────────────────────────────────────────────────────
const MSG_OPEN = 'Bottom sheet did not open after card tap';
const MSG_TEAMS = 'Bottom sheet .bs-teams is empty';
const CLOSED_FIRST = { open: false, teams: ['Away @ Home'] };
const GREEN = { reason: null, first: { open: true, teams: ['Away @ Home'] }, reopen: { open: true, teams: ['Second Away @ Second Home'] } };
const WANT = {
  control: GREEN,
  N0: GREEN,
  V14: { reason: MSG_OPEN, first: CLOSED_FIRST, reopen: { open: false, teams: ['Second Away @ Second Home'] } },
  V15: { reason: MSG_TEAMS, first: { open: true, teams: [''] }, reopen: { open: true, teams: [''] } },
};
const SABOTAGE = process.env.RIG_SABOTAGE;
const sab = SABOTAGE === undefined ? null : SABOTAGE.match(/^([A-Z0-9]+)([:=]|\+=)(.*)$/s);
let sabotaged = null;
const arms = ['control', 'N0', 'V14', 'V15'].map((id) => {
  let a;
  if (id === 'control') a = { id, snippet: null, red: [] };
  else {
    const m = MUTANTS.find((x) => x.id === id);
    if (!m) abort(`the engine has no mutant ${id}`);
    if (!m.red.every((t) => t === 'F16')) abort(`${id} declares ${m.red.join(' ')} red, and this rig can only judge F16`);
    a = { id, snippet: m.snippet, red: m.red };
  }
  if (!sab || sab[1] !== id) return a;
  sabotaged = id;
  if (sab[2] === ':') { const o = MUTANTS.find((x) => x.id === sab[3]); if (!o) abort(`no mutant ${sab[3]} to sabotage with`); return { ...a, snippet: o.snippet }; }
  if (sab[2] === '+=') return { ...a, snippet: `${a.snippet}\n${sab[3]}` };
  return { ...a, snippet: sab[3] };
});
if (SABOTAGE !== undefined && !sabotaged) abort(`RIG_SABOTAGE names ${SABOTAGE.slice(0, 20)}, which is none of control N0 V14 V15`);

const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not answer within ${ms} ms: an observer may be re-firing on its own writes`)), ms))]);
const snap = (page) => withTimeout(page.evaluate(() => ({ open: document.getElementById('bottom-sheet').classList.contains('open'), teams: [...document.querySelectorAll('.bs-teams')].map((e) => e.textContent) })), 5000, 'the page');
const firstLine = (message) => String(message).replace(/\x1b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim() !== '');
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

const browser = await chromium.launch(arg('--chromium') ? { executablePath: arg('--chromium') } : {});
const lines = [];
const out = [];
let bad = 0;
// Every request the PAGE makes is answered here and counted: the model document is served, anything else is aborted. The browser itself may still open a connection of its own to the origin (the agent proxy of
// the sandbox reported two refused ones on the first run); those are not the page's requests, and the rows carry only text the model page can produce.
const serveModel = (page, net) => page.route('**/*', (route) => {
  const u = new URL(route.request().url());
  if (u.origin === LIVE_URL && u.pathname === '/') { net.served += 1; return route.fulfill({ contentType: 'text/html', body: MODEL }); }
  net.aborted.push(`${u.origin}${u.pathname}`);
  return route.abort();
});

// The model page starts with a closed, empty sheet, so whatever `.bs-teams` says afterwards was written by the page's own openBottomSheet. Read in a context of its own, on the address without ?wpt, so the arms'
// contexts stay first visits and F16's own load is what sets field_setup_done.
{
  const context = await browser.newContext();
  const page = await context.newPage();
  await serveModel(page, { served: 0, aborted: [] });
  await page.goto(`${LIVE_URL}/`, { waitUntil: 'domcontentloaded' });
  const start = await page.evaluate(() => ({ open: document.getElementById('bottom-sheet').classList.contains('open'), teams: document.querySelectorAll('.bs-teams').length, content: document.getElementById('bs-content').innerHTML.trim(), setup: localStorage.getItem('field_setup_done'), cards: document.querySelectorAll('.game-card').length }));
  await context.close();
  if (!same(start, { open: false, teams: 0, content: '', setup: null, cards: 2 })) abort(`the model page does not start as designed (closed empty sheet, no field_setup_done, two cards): ${JSON.stringify(start)}`);
  lines.push('MODEL-START    the model page starts with a closed, empty sheet, two cards and no field_setup_done (read on the address without ?wpt, in a context of its own)');
}

for (const a of arms) {
  const want = WANT[a.id];
  const context = await browser.newContext(); // a fresh context is always a first visit, as it is for F16 on a runner
  const page = await context.newPage();
  const said = [];
  const errors = [];
  const net = { served: 0, aborted: [] };
  page.on('console', (msg) => { if (msg.text().startsWith(MARK)) said.push(msg.text()); });
  page.on('pageerror', (e) => errors.push(firstLine(e.message)));
  await serveModel(page, net);
  if (a.snippet !== null) await page.addInitScript({ content: wrapSnippet(a.id, a.snippet) });
  let verdict;
  let ok = false;
  try {
    const skips = [];
    let reason = null; // null: F16 passed
    try { await runF16(page, { skip: (c, why) => { if (c) skips.push(String(why)); } }, expect, LIVE_URL, LOAD_WAIT_MS); } catch (e) { reason = firstLine(e.message); }
    const first = await snap(page);
    await withTimeout(page.evaluate(() => openBottomSheet('g2')), 5000, 'the page'); // a second open, in its own task: the mutation's microtask has run by the time the next read starts
    const reopen = await snap(page);
    const announced = said.filter((s) => s === `${MARK} ${a.id} applied`).length;
    const declaredRed = a.red.includes('F16');
    const checks = {
      'F16 did not skip': skips.length === 0,
      'F16 red exactly when declared': (reason !== null) === declaredRed,
      [`F16's message is the declared one`]: want.reason === null ? reason === null : (reason !== null && reason.startsWith(want.reason)),
      'announced exactly once (and not at all for the control)': a.snippet === null ? said.length === 0 : (announced === 1 && said.length === 1),
      'the sheet after F16 is as designed': same(first, want.first),
      'the sheet after a second open is as designed': same(reopen, want.reopen),
      'no page error': errors.length === 0,
      'the page asked for the model document once and for nothing else': net.served === 1 && net.aborted.length === 0,
    };
    const failed = Object.keys(checks).filter((k) => !checks[k]);
    ok = failed.length === 0;
    verdict = `${ok ? 'AS-DECLARED' : 'MISMATCH   '} ${a.id.padEnd(7)} F16 ${reason === null ? 'passed' : `red at "${reason.slice(0, 80)}"`} (declared ${declaredRed ? 'red' : 'green'}); announced ${said.length}; after F16 open ${first.open}, teams ${JSON.stringify(first.teams)}; after a second open ${reopen.open}, ${JSON.stringify(reopen.teams)}; page errors ${errors.length}${errors.length ? ` (${errors[0]})` : ''}; page requests: ${net.served} served, ${net.aborted.length} aborted${net.aborted.length ? ` (${net.aborted.join(' ')})` : ''}${ok ? '' : `; FAILED: ${failed.join(' | ')}`}`;
    out.push({ arm: a.id, declaredRed, observedRed: reason !== null, reason, announced: said.length, afterF16: first, afterSecondOpen: reopen, pageErrors: errors.length, pageRequestsServed: net.served, pageRequestsAborted: net.aborted, failedChecks: failed, ok });
  } catch (e) {
    verdict = `MISMATCH    ${a.id.padEnd(7)} ${firstLine(e.message)}`;
    out.push({ arm: a.id, ok: false, error: firstLine(e.message) });
  }
  if (!ok) bad += 1;
  lines.push(verdict);
  await context.close();
}
await browser.close();

lines.push(`coverage: ${arms.length - bad} of ${arms.length} arms as declared (control, N0, V14, V15 on one model page, F16 only); F16's body is the test file's own, cut by anchors and run with the real expect; the page's own ?wpt bypass, getEl, isAmnestyState, _bsFocusFirst, openBottomSheet and card tap delegation are cut from src/legacy/field.js, the sheet markup from index.html; stubbed (${Object.keys(STUBS).length}): ${Object.keys(STUBS).join(' ')}; referenced by the cut code and undefined here, on branches this data does not take (read from the code, not measured; a reached one would be a page error): ${NOT_DEFINED.join(' ')}; not shown: the deployed page, the sheet's stylesheet, the other 16 tests, the other 28 mutants, the engine's judging${sabotaged ? `; SABOTAGED: ${sabotaged} by ${SABOTAGE.slice(0, 40)}` : ''}`);
console.log(lines.join('\n'));
if (arg('--txt-out')) fs.writeFileSync(arg('--txt-out'), `${lines.join('\n')}\n`);
if (arg('--json-out')) fs.writeFileSync(arg('--json-out'), `${JSON.stringify({ verified: '2026-12-10', method: 'playwright over a model page, F16 body and the page sheet code cut by anchors, snippets from the engine', coverage: lines[lines.length - 1], rows: out }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
