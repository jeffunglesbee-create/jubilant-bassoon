#!/usr/bin/env node
// Local rig for the chip mutants I and S1 to S3 of outbox/layer3-mutation-2026-12-03.mjs (Rule 90, MUTATE-FIRST-A): the snippets are run on a model page before a runner spends its minutes on them.
//
//   node outbox/layer3-chip-mutants-rig-2026-12-07.mjs [--chromium <executable>] [--json-out f] [--txt-out f]      needs Chromium; no network
//   RIG_SABOTAGE='I:S1'    runs S1's snippet under I's id and declared set     (the set a snippet turns red is not the set declared)
//   RIG_SABOTAGE='I+=throw 1;'   runs I's own snippet, then this one            (an effect with no announcement)
//   RIG_SABOTAGE='I=void 0;'     runs this snippet instead of I's
//   Each must exit 1 with a MISMATCH row naming what failed: the rig is not trusted until it has failed on purpose.
//
// WHAT IT SHOWS. For N0 (the control: a script that does nothing) and each of I, S1, S2, S3, on two model pages (cards all given nothing, the way V2 cards are; and the same cards plus one given a bundle
// of three that draws three chips): which of F05 and F13 would be red, read with THE TEST FILE'S OWN collectStreamCards and judgeStreamCards (both cut from field_browser.test.js between anchors and
// run, the collector inside the page), against the mutant's declared `red` set; that the mutant's one console line is printed (the announcement the harness requires); that the verdict is the same
// before and after the page redraws every card (the page rebuilds its cards from strings, so a mutation that did not survive a redraw would show only on a runner); and that the page stays responsive
// (an observer that re-fired on its own writes would hang the evaluate, and it is timed). The chips of the model page's bundle-bearing card are written by the page's OWN chipHTML and streamsHTMLCapped
// and its root attribute by the page's OWN streamBundleSize, each cut from src/legacy/field.js between anchors and run with stubbed globals, not typed here.
//
// WHAT IT DOES NOT SHOW (Rule 91). That the DEPLOYED page reacts the same way: the cards here are a model (a root, a stream row, buttons), and the real page's cards carry more. The runner run
// (layer3-mutation.yml) is the proof on the deployed page; this is the proof that the snippets, as instruments, do what they say.
import fs from 'node:fs';
import vm from 'node:vm';
import pw from 'playwright';
import { MUTANTS, MARK, wrapSnippet } from './layer3-mutation-2026-12-03.mjs';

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

// ── the test file's own collector and judge ─────────────────────────────────────────────────────────────────────────────────────────────────────
const testSrc = fs.readFileSync('field_browser.test.js', 'utf8');
const collectorSrc = cut(testSrc, 'async function collectStreamCards(page) {', '// Pure (S05 judges designed card sets;', 'collectStreamCards');
const judgeSrc = cut(testSrc, 'const STREAM_MARK = /^\\d+$/;', '// window._fieldErrors is created by the first captureFieldError() call', 'judgeStreamCards');
const collect = new Function(`${collectorSrc}\nreturn collectStreamCards;`)();
const judge = new Function(`${judgeSrc}\nreturn judgeStreamCards;`)();

// ── the page's own chip code ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const field = fs.readFileSync('src/legacy/field.js', 'utf8');
const chipSrc = cut(field, 'function chipHTML(s, srKey, forcehave){', '// ── Mobile Smart Stream Chip', 'chipHTML');
const sizeSrc = cut(field, 'function streamBundleSize(g){', 'function streamsHTMLCapped(streams, cap){', 'streamBundleSize');
const cappedSrc = cut(field, 'function streamsHTMLCapped(streams, cap){', 'function streamsHTML(streams){', 'streamsHTMLCapped');
const sandbox = { MY_SERVICES: new Set(), RSN_KEYS: new Set(), AUTH_LABEL: {}, SERVICE_COST: {}, APP_DEEPLINKS: {}, SR: {}, navigator: { userAgent: 'rig' } };
vm.createContext(sandbox);
vm.runInContext(`${chipSrc}\n${sizeSrc}\n${cappedSrc}`, sandbox);
const bundle = ['NBC', 'Golf Chnl', 'Peacock'].map((name) => ({ key: name.toLowerCase().replace(/\W/g, ''), name, col: '#336699', auth: 'sub', url: 'https://example.invalid/watch', authNote: 'Subscription required' }));
const cardHTML = (g, i) => `<div class="game-card" data-gameid="g${i}" data-streams="${sandbox.streamBundleSize(g)}"><div class="stream-row">${sandbox.streamsHTMLCapped(g.streams, 3)}<button class="cal-btn">cal</button></div></div>`;
// `controlSkipped` is what the CONTROL must say about the page: a model page whose control does not read as designed (a page of cards given nothing must skip, a page with one card given a bundle must not)
// is not a model of what it claims. The first run of this rig passed 10 of 10 with the bundle card's arguments swapped, so the second page had no bundle and the control skipped on both: this is the guard.
const PAGES = {
  'cards all given nothing': { cards: [{}, {}, {}].map(cardHTML).join(''), controlSkipped: ['F05', 'F13'], marks: ['0', '0', '0'] },
  'cards given nothing and one given a bundle of 3': { cards: [{}, {}, { streams: bundle }].map(cardHTML).join(''), controlSkipped: [], marks: ['0', '0', '3'] },
};
const pageHTML = (cards) => `<!doctype html><html><body><div id="main"></div><script>
window.__cards = ${JSON.stringify(cards)};
window.draw = function () { document.getElementById('main').innerHTML = window.__cards; };
window.draw();
setTimeout(window.draw, 700); // the page redraws every card from its strings: new nodes, none of them mutated
</script></body></html>`;

// ── the rows ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Undefined when the variable is not set, so absence stays absence: a default written here collapses "not asked" and "asked for nothing" into one value, which is the pattern the absence-collapse
// ratchet counts (scripts/check-absence-collapse.mjs), and this line was the one new site that turned the first push of this rig red (run 47844975799, job 146718243665: 10 sites against a baseline of 9).
// A variable that is set and names nothing is a mistake, and the rig stops on it (the abort below).
const SABOTAGE = process.env.RIG_SABOTAGE;
const wanted = ['N0', 'I', 'S1', 'S2', 'S3'].map((id) => {
  const m = MUTANTS.find((x) => x.id === id);
  if (!m) abort(`the engine has no mutant ${id}`);
  return { id, snippet: m.snippet, red: m.red.filter((t) => t === 'F05' || t === 'F13') };
});
let sabotaged = null;
const sab = SABOTAGE === undefined ? null : SABOTAGE.match(/^([A-Z0-9]+)([:=]|\+=)(.*)$/s);
const rows = wanted.map((w) => {
  if (!sab || sab[1] !== w.id) return w;
  sabotaged = w.id;
  if (sab[2] === ':') { const o = MUTANTS.find((x) => x.id === sab[3]); if (!o) abort(`no mutant ${sab[3]} to sabotage with`); return { ...w, snippet: o.snippet }; }
  if (sab[2] === '+=') return { ...w, snippet: `${w.snippet}\n${sab[3]}` };
  return { ...w, snippet: sab[3] };
});
if (SABOTAGE !== undefined && !sabotaged) abort(`RIG_SABOTAGE names ${SABOTAGE.slice(0, 20)}, which is none of ${wanted.map((w) => w.id).join(' ')}`);

const browser = await chromium.launch(arg('--chromium') ? { executablePath: arg('--chromium') } : {});
const lines = [];
const out = [];
let bad = 0;

async function readState(page) {
  const cards = await Promise.race([collect(page), new Promise((_, no) => setTimeout(() => no(new Error('the page did not answer within 5 s: the observer may be re-firing on its own writes')), 5000))]);
  const f05 = judge(cards, { needNames: true });
  const f13 = judge(cards, { needNames: false });
  return { cards, red: [f05.verdict === 'fail' ? 'F05' : null, f13.verdict === 'fail' ? 'F13' : null].filter(Boolean), skipped: [f05.verdict === 'skip' ? 'F05' : null, f13.verdict === 'skip' ? 'F13' : null].filter(Boolean) };
}

for (const w of rows) {
  for (const [pageName, model] of Object.entries(PAGES)) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const said = [];
    page.on('console', (msg) => { if (msg.text().startsWith(MARK)) said.push(msg.text()); });
    await page.route('http://model.test/', (route) => route.fulfill({ contentType: 'text/html', body: pageHTML(model.cards) }));
    await page.addInitScript({ content: wrapSnippet(w.id, w.snippet) });
    let verdict = '';
    let ok = false;
    try {
      await page.goto('http://model.test/');
      await page.waitForTimeout(300);
      const before = await readState(page);
      await page.waitForTimeout(900); // past the redraw at 700 ms
      const after = await readState(page);
      const announced = said.some((s) => s === `${MARK} ${w.id} applied`);
      const sameRed = JSON.stringify(before.red) === JSON.stringify(after.red);
      const asDeclared = JSON.stringify(after.red) === JSON.stringify(w.red);
      // the control skips exactly where the model page says it must; a mutant fabricates its own state, so it never skips
      const skipsRight = JSON.stringify(after.skipped) === JSON.stringify(w.id === 'N0' ? model.controlSkipped : []);
      const marksRight = JSON.stringify(before.cards.map((c) => c.mark)) === JSON.stringify(w.id === 'N0' ? model.marks : before.cards.map((c) => c.mark));
      ok = announced && sameRed && asDeclared && skipsRight && marksRight;
      verdict = `${ok ? 'AS-DECLARED' : 'MISMATCH   '} ${w.id.padEnd(3)} on "${pageName}": red ${after.red.join(' ') || 'none'} (declared ${w.red.join(' ') || 'none'}), skipped ${after.skipped.join(' ') || 'none'}; announced ${announced}; same before and after the redraw ${sameRed}${w.id === 'N0' ? `; control marks ${before.cards.map((c) => c.mark).join(',')} (model ${model.marks.join(',')}), chips ${before.cards.map((c) => c.chips.length).join(',')}` : ''}`;
      out.push({ id: w.id, page: pageName, declared: w.red, observed: after.red, skipped: after.skipped, announced, sameBeforeAfterRedraw: sameRed, ok });
    } catch (e) {
      verdict = `MISMATCH    ${w.id.padEnd(3)} on "${pageName}": ${String(e.message).split('\n')[0]}`;
      out.push({ id: w.id, page: pageName, declared: w.red, ok: false, error: String(e.message).split('\n')[0] });
    }
    if (!ok) bad += 1;
    lines.push(verdict);
    await context.close();
  }
}
await browser.close();

const rowsRun = lines.length;
lines.push(`coverage: ${rowsRun - bad} of ${rowsRun} rows as declared (${wanted.length} snippets x ${Object.keys(PAGES).length} model pages); the collector and judge are the test file's own, cut by anchors; the chips and the root attribute of the bundle-bearing card are the page's own, cut by anchors${sabotaged ? `; SABOTAGED: ${sabotaged} by ${SABOTAGE.slice(0, 40)}` : ''}`);
console.log(lines.join('\n'));
if (arg('--txt-out')) fs.writeFileSync(arg('--txt-out'), `${lines.join('\n')}\n`);
if (arg('--json-out')) fs.writeFileSync(arg('--json-out'), `${JSON.stringify({ verified: '2026-12-07', method: 'playwright over model pages, snippets from the engine', coverage: lines[lines.length - 1], rows: out }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
