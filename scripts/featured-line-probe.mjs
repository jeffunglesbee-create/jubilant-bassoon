#!/usr/bin/env node
// Deployed-page proof for docs/CC-CMD-2026-12-07-featured-card-drama-line.md Task 4 (Rule 90, rendering: CI-as-proxy). Reads the DEPLOYED page at the four viewports of the Layer 3 tests and writes a manifest of
// booleans, not prose: is the featured card's drama line shown, is Right Now displayed, and how many `@media` rules the browser read as `not all`.
//
//   node scripts/featured-line-probe.mjs [--url <page>] [--out <dir>] [--chromium <executable>] [--expect-sw <version>] [--wait-min <n>]     (a runner: the page is read over the network)
//   node scripts/featured-line-probe.mjs --self-test                                                                                          (no network: the judge, on designed readings)
//
// WHAT IS DESIGNED (Q1 (a), Q2 (a)): the page hides a featured card's drama line exactly where Right Now is displayed. P3 414x896 (DPR 3): Right Now shown, line hidden. L1 667x375, L2 932x430 and T2 1180x820:
// Right Now hidden, line shown. At every viewport no `@media` rule reads `not all`.
//
// THE SLATE DECIDES WHETHER A VIEWPORT CAN BE JUDGED. A featured card is a Right Now card; it carries a drama line only when its game has one. When no featured card carries a line the verdict is
// `no-featured-line`: the manifest says so and the probe is run again on a slate that has one (it is never reported as a pass). `no-cards` (the page drew none) is likewise not a pass. The probe is also not
// a pass while the deployed page is older than this repo's sw.js SW_VERSION: it polls the deployed sw.js for up to --wait-min minutes (default 0) and writes `deployStale: true` otherwise.
//
// Coverage (Rule 91) is printed on the last line: viewports read, cards, featured cards with a line, the slate's moment, the browser. The judge is mutated on purpose in scripts/mutate-featured-line-probe.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export const VIEWPORTS = [
  { id: 'P3', width: 414, height: 896, dpr: 3, wantRightNow: true, wantFeaturedLine: false },
  { id: 'L1', width: 667, height: 375, dpr: 1, wantRightNow: false, wantFeaturedLine: true },
  { id: 'L2', width: 932, height: 430, dpr: 1, wantRightNow: false, wantFeaturedLine: true },
  { id: 'T2', width: 1180, height: 820, dpr: 1, wantRightNow: false, wantFeaturedLine: true },
];

// reading: { cards, featuredWithLine, featuredLinesShown, rightNowShown, notAllRules }. Pure, so the self-test judges designed readings.
export function judgeViewport(vp, r) {
  const notAll = r.notAllRules === 0 ? 'ok' : 'fail';
  if (r.cards === 0) return { verdict: 'no-cards', notAll };
  if (r.featuredWithLine === 0) return { verdict: 'no-featured-line', notAll };
  const state = r.featuredLinesShown === 0 ? 'none' : r.featuredLinesShown === r.featuredWithLine ? 'all' : 'mixed';
  const asDesigned = state === (vp.wantFeaturedLine ? 'all' : 'none') && r.rightNowShown === vp.wantRightNow;
  return { verdict: asDesigned ? 'as-designed' : 'not-as-designed', state, notAll };
}

export function summarize(judged) {
  const as = judged.filter((j) => j.verdict === 'as-designed').length;
  const not = judged.filter((j) => j.verdict === 'not-as-designed').length;
  const notAllFail = judged.filter((j) => j.notAll === 'fail').length;
  return { ok: not === 0 && notAllFail === 0, doneConditionMet: as === judged.length && notAllFail === 0 };
}

const R = (cards, featuredWithLine, featuredLinesShown, rightNowShown, notAllRules) => ({ cards, featuredWithLine, featuredLinesShown, rightNowShown, notAllRules });
const VP = Object.fromEntries(VIEWPORTS.map((v) => [v.id, v]));
// [id, what, viewport, reading, wanted verdict, wanted notAll]. Written from the design above, not from the output.
export const JUDGE_ROWS = [
  ['J01', 'P3: line hidden, Right Now shown', 'P3', R(13, 1, 0, true, 0), 'as-designed', 'ok'],
  ['J02', 'P3: the line is shown where Right Now is (the wrapper is wrong)', 'P3', R(13, 1, 1, true, 0), 'not-as-designed', 'ok'],
  ['J03', 'L1: the line is hidden where Right Now is not (the page before Q1 (a))', 'L1', R(13, 1, 0, false, 0), 'not-as-designed', 'ok'],
  ['J04', 'L1: line shown, Right Now hidden', 'L1', R(13, 1, 1, false, 0), 'as-designed', 'ok'],
  ['J05', 'T2: Right Now displayed on a tablet', 'T2', R(13, 1, 1, true, 0), 'not-as-designed', 'ok'],
  ['J06', 'L2: no featured card carries a line (the slate cannot say)', 'L2', R(13, 0, 0, false, 0), 'no-featured-line', 'ok'],
  ['J07', 'L2: the page drew no cards', 'L2', R(0, 0, 0, false, 0), 'no-cards', 'ok'],
  ['J08', 'L2: two featured lines, one shown', 'L2', R(13, 2, 1, false, 0), 'not-as-designed', 'ok'],
  ['J09', 'T2: as designed, but two rules read not all', 'T2', R(13, 1, 1, false, 2), 'as-designed', 'fail'],
  ['J10', 'T2: line shown, Right Now hidden, no not-all rule', 'T2', R(13, 1, 1, false, 0), 'as-designed', 'ok'],
];
const AS = { P3: R(13, 1, 0, true, 0), L1: R(13, 1, 1, false, 0), L2: R(13, 1, 1, false, 0), T2: R(13, 1, 1, false, 0) };
const withOne = (id, reading) => VIEWPORTS.map((v) => [v, v.id === id ? reading : AS[v.id]]);
// [id, what, [viewport, reading] pairs, wanted ok, wanted doneConditionMet]
export const SUMMARY_ROWS = [
  ['S01', 'all four as designed, no not-all rule', VIEWPORTS.map((v) => [v, AS[v.id]]), true, true],
  ['S02', 'three as designed and T2 has no featured line: ok, but not done', withOne('T2', R(13, 0, 0, false, 0)), true, false],
  ['S03', 'all four as designed, one reads two not-all rules: not ok', withOne('T2', R(13, 1, 1, false, 2)), false, false],
  ['S04', 'L1 is not as designed (the line hidden where Right Now is not): not ok', withOne('L1', R(13, 1, 0, false, 0)), false, false],
];

export function selfTest() {
  const wrong = [];
  for (const [id, what, vpId, reading, wantVerdict, wantNotAll] of JUDGE_ROWS) {
    const j = judgeViewport(VP[vpId], reading);
    if (j.verdict !== wantVerdict || j.notAll !== wantNotAll) wrong.push(`${id} ${what}: got ${j.verdict}/${j.notAll}, wanted ${wantVerdict}/${wantNotAll}`);
  }
  for (const [id, what, pairs, wantOk, wantDone] of SUMMARY_ROWS) {
    const s = summarize(pairs.map(([v, r]) => judgeViewport(v, r)));
    if (s.ok !== wantOk || s.doneConditionMet !== wantDone) wrong.push(`${id} ${what}: got ok ${s.ok} done ${s.doneConditionMet}, wanted ok ${wantOk} done ${wantDone}`);
  }
  return { rows: JUDGE_ROWS.length + SUMMARY_ROWS.length, wrong };
}

async function main() {
  const argv = process.argv.slice(2);
  const flag = (n, d = null) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
  if (argv.includes('--self-test')) {
    const t = selfTest();
    for (const w of t.wrong) console.log(`NOT AS DESIGNED: ${w}`);
    console.log(`self-test: ${t.rows - t.wrong.length} of ${t.rows} rows as designed (${JUDGE_ROWS.length} judge rows, ${SUMMARY_ROWS.length} summary rows)`);
    process.exit(t.wrong.length === 0 ? 0 : 1);
  }
  const URL_ = flag('--url', 'https://jubilant-bassoon.jeffunglesbee.workers.dev');
  const OUT = flag('--out', 'outbox');
  const CHROMIUM = flag('--chromium');
  const WAIT_MIN = Number(flag('--wait-min', '0'));
  const expectSw = flag('--expect-sw') || (fs.readFileSync('sw.js', 'utf8').match(/const SW_VERSION = '([^']+)'/) || [])[1];
  if (!expectSw) { console.error('ABORT: no expected SW_VERSION (sw.js has none and --expect-sw was not given)'); process.exit(2); }

  // the deployed page must be at least this commit's service-worker version (YYYY-MM-DD plus a letter: string order is version order)
  let deployedSw = null;
  const deadline = Date.now() + WAIT_MIN * 60000;
  for (;;) {
    try { const t = await (await fetch(`${URL_}/sw.js?probe=${Date.now()}`)).text(); deployedSw = (t.match(/const SW_VERSION = '([^']+)'/) || [])[1] || null; } catch (e) { deployedSw = null; }
    if (deployedSw && deployedSw >= expectSw) break;
    if (Date.now() >= deadline) break;
    await new Promise((r) => setTimeout(r, 30000));
  }
  const deployStale = !(deployedSw && deployedSw >= expectSw);

  const require = createRequire(import.meta.url);
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch({ headless: true, ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ['--no-sandbox'] });
  const rows = [];
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr });
    const page = await ctx.newPage();
    let loaded = true;
    let loadError = null;
    let navigated = true;
    try { await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 30000 }); } catch (e) { navigated = false; loaded = false; loadError = String(e && e.message || e).split('\n')[0].slice(0, 160); }
    if (navigated) {
      try {
        await page.waitForSelector('.game-card', { timeout: 15000 });
        await page.waitForFunction(() => !!window._fieldDataReady, { timeout: 20000 });
        await page.waitForTimeout(3000);
        await page.waitForSelector('.game-card.rn-featured', { timeout: 6000 }).catch(() => null);
      } catch (e) { loaded = false; loadError = String(e && e.message || e).split('\n')[0].slice(0, 160); }
    }
    // a page that never loaded has nothing to read (the browser's own error page would answer the reads with its own numbers): the reading is the empty one and says why
    const empty = { cards: 0, featuredCards: 0, featuredWithLine: 0, featuredLinesShown: 0, otherLines: 0, otherLinesShown: 0, rightNowShown: false, bodyModes: [], featuredOpacity: null, notAllRules: 0, notAllSelectors: [], mediaRules: 0, unreadableSheets: 0, swVersion: null, phoneTier: null };
    const reading = !navigated ? empty : await page.evaluate(() => {
      const shown = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0; };
      const featured = Array.from(document.querySelectorAll('.game-card.rn-featured'));
      const featuredLines = featured.flatMap((c) => Array.from(c.querySelectorAll('.card-drama-line')));
      const all = Array.from(document.querySelectorAll('.card-drama-line'));
      const rn = document.getElementById('field-right-now');
      const notAll = []; let mediaRules = 0; let unreadable = 0;
      const walk = (rules) => { for (const r of Array.from(rules)) { if (r.media) { mediaRules += 1; if (r.media.mediaText === 'not all') notAll.push(Array.from(r.cssRules).map((x) => x.selectorText).join(', ')); } if (r.cssRules) walk(r.cssRules); } };
      Array.from(document.styleSheets).forEach((s) => { try { walk(s.cssRules); } catch (e) { unreadable += 1; } });
      return {
        cards: document.querySelectorAll('.game-card').length,
        featuredCards: featured.length,
        featuredWithLine: featured.filter((c) => c.querySelector('.card-drama-line')).length,
        featuredLinesShown: featuredLines.filter(shown).length,
        otherLines: all.length - featuredLines.length,
        otherLinesShown: all.filter((el) => !el.closest('.rn-featured')).filter(shown).length,
        rightNowShown: !!rn && getComputedStyle(rn).display !== 'none',
        bodyModes: ['wc-mode', 'pickem-mode', 'stats-mode', 'tennis-mode', 'journalism-mode'].filter((m) => document.body.classList.contains(m)),
        featuredOpacity: featured.length ? getComputedStyle(featured[0]).opacity : null,
        notAllRules: notAll.length, notAllSelectors: notAll, mediaRules, unreadableSheets: unreadable,
        swVersion: window.SW_VERSION || null,
        phoneTier: document.body.dataset.phoneTier || null,
      };
    });
    await ctx.close();
    rows.push({ id: vp.id, width: vp.width, height: vp.height, dpr: vp.dpr, loaded, loadError, reading, judged: judgeViewport(vp, reading) });
  }
  const browserVersion = browser.version();
  await browser.close();

  const summary = summarize(rows.map((r) => r.judged));
  const ranAt = new Date().toISOString();
  const manifest = {
    probe: 'featured-line-probe', ranAt, url: URL_, browser: browserVersion, expectSw, deployedSw, deployStale,
    ...summary, doneConditionMet: summary.doneConditionMet && !deployStale,
    featuredLineShown: Object.fromEntries(rows.map((r) => [r.id, r.judged.verdict === 'no-featured-line' || r.judged.verdict === 'no-cards' ? null : r.judged.state === 'all'])),
    notAllRules: Object.fromEntries(rows.map((r) => [r.id, r.reading.notAllRules])),
    rows,
    note: 'featuredLineShown is null where no featured card carried a line (or no card was drawn): that viewport was not judged and the probe is run again on a slate that has one',
  };
  fs.mkdirSync(OUT, { recursive: true });
  const stamp = ranAt.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const file = path.join(OUT, `featured-line-probe-manifest-${stamp}.json`);
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 1)}\n`);
  for (const r of rows) console.log(`${r.id} ${r.width}x${r.height}  ${r.loaded ? '' : `NOT LOADED (${r.loadError})  `}${r.judged.verdict.padEnd(16)} notAll=${r.reading.notAllRules}  rightNowShown=${r.reading.rightNowShown}  featured: ${r.reading.featuredCards} card(s), ${r.reading.featuredWithLine} with a line, ${r.reading.featuredLinesShown} shown  cards=${r.reading.cards}${r.reading.bodyModes.length ? `  bodyModes=${r.reading.bodyModes.join(',')}` : ''}`);
  const withLine = Math.max(...rows.map((r) => r.reading.featuredWithLine));
  const loadedN = rows.filter((r) => r.loaded).length;
  console.log(`\ncoverage: ${loadedN} viewports loaded and read of ${VIEWPORTS.length}, one browser (${browserVersion}), one slate at ${ranAt} (${rows[0].reading.cards} cards at ${rows[0].id}, up to ${withLine} featured card(s) with a line); deployed sw ${deployedSw} against expected ${expectSw}${deployStale ? ' (STALE: not judged as a pass)' : ''}; not judged: ${rows.filter((r) => r.judged.verdict === 'no-featured-line' || r.judged.verdict === 'no-cards').map((r) => r.id).join(', ') || 'none'}; manifest ${file}`);
  console.log(`doneConditionMet=${manifest.doneConditionMet} ok=${manifest.ok}`);
  // 3: the deployed page is older than this commit; 4: a viewport's page did not load (nothing was read there); 1: something was read and is not as designed; 0: nothing wrong was read (see doneConditionMet for whether all four were judged)
  process.exit(deployStale ? 3 : loadedN < VIEWPORTS.length ? 4 : manifest.ok ? 0 : 1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
