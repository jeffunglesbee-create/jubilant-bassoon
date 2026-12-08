#!/usr/bin/env node
// Before-and-after render for docs/CC-CMD-2026-12-07-featured-card-drama-line.md Q2 (a): the two `.card-drama-line` media queries written `)and(` parse as `not all`, so their rules
// never apply. This renders a card that carries a drama line at L2 (932x430) and T2 (1180x820), as shipped and with the two queries written with spaces, commits four screenshots and the
// computed values the rules change, and prints its own coverage (Rule 91).
//
//   node outbox/featured-q2-render-2026-12-08.mjs --out outbox [--chromium /opt/pw-browsers/chromium] [--stage before|after]      (from the repo root; no network)
//
// `--stage before` renders index.html's stylesheet as it stands; `--stage after` renders it with the two queries written with spaces (the same two edits the commit makes, applied to a COPY here,
// so `before` is runnable at any commit that still has `)and(` and `after` at any commit). The default renders both and requires `before` to still read `not all` twice.
//
// WHAT IS RENDERED: a DESIGNED page, not the deployed one: the page's own `<style>` block (read from index.html), one UNFEATURED `.game-card` holding a `.card-drama-line` with a line taken from
// the 2026-12-07 probe ("Islanders 0–0 Avalanche · underway · P1 17:42") and a second card whose line is long designed text (marked as such: it is not data; it exists so that the wrap rule's
// effect shows). Each card has the page's own skeleton (`.game-card` is a grid whose first column is the 3px `.card-accent`; `.card-body` is the flex column in the second) with a plain label above the
// line, NOT the markup the page's renderer builds, so what is shown is what the two rules do to the line, not the whole card. The first version of this script put the line straight into the grid, where it
// landed in the 3px column and measured 3px wide: every number in that render was true and none of them was about a line anyone could read. The script now refuses to report a line narrower than 200px.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const argv = process.argv.slice(2);
const flag = (n, d = null) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const OUT = flag('--out', 'outbox');
const CHROMIUM = flag('--chromium');
const ONLY = flag('--stage');
const REPO = process.cwd();
const HTML = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const Q1_OLD = '@media(orientation:landscape)and(max-height:430px){.card-drama-line{font-size:.63rem;}}';
const Q1_NEW = '@media(orientation:landscape) and (max-height:430px){.card-drama-line{font-size:.63rem;}}';
const Q2_OLD = '@media(min-width:820px)and(orientation:landscape){.card-drama-line{font-size:.64rem;white-space:normal;max-height:2.8em;}}';
const Q2_NEW = '@media(min-width:820px) and (orientation:landscape){.card-drama-line{font-size:.64rem;white-space:normal;max-height:2.8em;}}';

const sheets = [...HTML.matchAll(/<style>([\s\S]*?)<\/style>/g)];
if (sheets.length !== 1) { console.error(`ABORT: ${sheets.length} <style> blocks, not one`); process.exit(3); }
const CSS = sheets[0][1];
const count = (s, n) => s.split(n).length - 1;
const have = [Q1_OLD, Q2_OLD].map((q) => count(CSS, q));
const haveNew = [Q1_NEW, Q2_NEW].map((q) => count(CSS, q));
// `before` needs the shipped text; at a commit that has already been fixed, `before` is rebuilt from the fixed text by writing the spaces back out (the inverse edit), and says so.
let beforeCss, afterCss, beforeNote;
if (have[0] === 1 && have[1] === 1) { beforeCss = CSS; afterCss = CSS.replace(Q1_OLD, () => Q1_NEW).replace(Q2_OLD, () => Q2_NEW); beforeNote = 'the stylesheet as it stands'; }
else if (haveNew[0] === 1 && haveNew[1] === 1) { beforeCss = CSS.replace(Q1_NEW, () => Q1_OLD).replace(Q2_NEW, () => Q2_OLD); afterCss = CSS; beforeNote = 'the stylesheet with the spaces taken back out (index.html is already fixed)'; }
else { console.error(`ABORT: each query must occur exactly once, in one spelling: old ${JSON.stringify(have)}, new ${JSON.stringify(haveNew)}`); process.exit(3); }
if (beforeCss === afterCss) { console.error('ABORT: before and after are the same text'); process.exit(3); }

const VIEWPORTS = [['L2', 932, 430], ['T2', 1180, 820]];
const SHORT = 'Islanders 0–0 Avalanche · underway · P1 17:42';
const LONG = 'DESIGNED TEXT, NOT DATA: a drama line long enough to run past one row at 1180 pixels, so that the wrap rule shows what it does: the first sentence of this line is about the game, the second is about the series, the third is about the night, and the fourth keeps going until it is cut off by the cap on its height.';
const card = (id, label, text) => `<div class="game-card" id="c${id}"><div class="card-accent"></div><div class="card-body"><div style="font-size:.7rem;color:#9aa">${label}</div><div class="card-drama-line" id="d${id}">${text}</div></div></div>`;
const body = card(1, 'designed card 1: a line from the 2026-12-07 probe', SHORT) + card(2, 'designed card 2: long designed text, not data', LONG);

const browser = await chromium.launch({ headless: true, ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ['--no-sandbox'] });
const manifest = { rendered: '2026-12-08', browser: browser.version(), beforeIs: beforeNote, rows: [] };
const stages = ONLY ? [ONLY] : ['before', 'after'];
let shots = 0;
for (const stage of stages) {
  const css = stage === 'before' ? beforeCss : afterCss;
  for (const [vp, width, height] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
    const read = await page.evaluate(() => {
      const notAll = []; const walk = (rules) => { for (const r of Array.from(rules)) { if (r.media && r.media.mediaText === 'not all') notAll.push(Array.from(r.cssRules).map((x) => x.selectorText)); if (r.cssRules) walk(r.cssRules); } };
      Array.from(document.styleSheets).forEach((s) => { try { walk(s.cssRules); } catch (e) { /* unreadable */ } });
      const one = (id) => { const el = document.getElementById(id); const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); return { fontSize: cs.fontSize, whiteSpace: cs.whiteSpace, maxHeight: cs.maxHeight, boxSizing: cs.boxSizing, paddingTopPx: parseFloat(cs.paddingTop), borderTopPx: parseFloat(cs.borderTopWidth), lineHeightPx: Math.round(parseFloat(cs.lineHeight) * 100) / 100, clientHeightPx: el.clientHeight, scrollHeightPx: el.scrollHeight, heightPx: Math.round(b.height * 100) / 100, widthPx: Math.round(b.width * 100) / 100 }; };
      return { notAll, short: one('d1'), long: one('d2') };
    });
    if (read.short.widthPx < 200 || read.long.widthPx < 200) { console.error(`ABORT: the designed page does not lay the line out (widths ${read.short.widthPx} and ${read.long.widthPx}px, under 200): the numbers would not be about a readable line`); process.exit(3); }
    const file = `featured-q2-render-${stage}-${vp}-${width}x${height}-2026-12-08.png`;
    await page.screenshot({ path: path.join(OUT, file) });
    shots += 1;
    manifest.rows.push({ stage, viewport: vp, width, height, file, ...read });
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'featured-q2-render-manifest-2026-12-08.json'), `${JSON.stringify(manifest, null, 1)}\n`);
for (const r of manifest.rows) console.log(`${r.stage.padEnd(6)} ${r.viewport} ${r.width}x${r.height}  notAll=${r.notAll.length}  short: ${r.short.fontSize} ${r.short.whiteSpace} h=${r.short.heightPx}  long: ${r.long.fontSize} ${r.long.whiteSpace} maxH=${r.long.maxHeight} h=${r.long.heightPx}`);
const beforeNotAll = manifest.rows.filter((r) => r.stage === 'before').map((r) => r.notAll.length);
const afterNotAll = manifest.rows.filter((r) => r.stage === 'after').map((r) => r.notAll.length);
console.log(`\ncoverage: ${shots} screenshots (${stages.join(' and ')} at ${VIEWPORTS.map((v) => v[0]).join(' and ')}), one browser (${manifest.browser}) at DPR 2, a designed page built from index.html's own <style> (not the deployed page, not the page's card markup); \`before\` is ${beforeNote}; not-all rules: before [${beforeNotAll}], after [${afterNotAll}]`);
if (!ONLY && (beforeNotAll.some((n) => n !== 2) || afterNotAll.some((n) => n !== 0))) { console.error('MISMATCH: before must read `not all` twice and after not at all'); process.exit(1); }
