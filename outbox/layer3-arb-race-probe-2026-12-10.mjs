#!/usr/bin/env node
// Mutant G read MISMATCH once. This is the probe for that one question, and the instrument that answers it. Written before any run: the premises, the one command that tests each, and the outcomes it will be
// judged by are declared here first (Rule 100, Rule 90). Whatever the run reads is recorded as it is.
//
//   node outbox/layer3-arb-race-probe-2026-12-10.mjs --self-test                                       no network, no browser: the pure functions, the wrong judges, the generated snippets, the source anchors
//   node outbox/layer3-arb-race-probe-2026-12-10.mjs --rig [--chromium <executable>] [--json-out f] [--txt-out f]    a model page: the instrument is shown on a page whose writes are made on purpose
//   RIG_SABOTAGE=interval-as-observer | observer-late | recorder-off   each must exit 1: the rig is not trusted until it has failed on purpose (an empty value aborts with exit 2)
//   node outbox/layer3-arb-race-probe-2026-12-10.mjs --run [--chromium <executable>] [--json-out f] [--txt-out f]    the deployed page; needs a network that reaches it (a runner)
//
// WHAT HAPPENED. layer3-mutation.yml run 48640514657 (head e410d965, 2026-12-10, 20:29Z to 20:50Z) read mutant G ("#field-arb shown with a row and no header", declared red: F06) as MISMATCH: F06 PASSED under it
// (outbox/layer3-mutation-result-2026-12-10-48640514657-1.txt, row G; the run's step 8 concluded failure on that row alone). G read "as declared" in all 8 earlier committed results (2026-12-04 to 2026-12-08), and
// H, which builds its bar with the same helper, read as declared in the same run. F14 was skipped in every row but J and K, so there was no free game that evening: the page's own bar was HIDDEN.
//
// ALREADY READ (2026-12-10, one command each, so these are not hypotheses): F06's block in field_browser.test.js, the helper `arb` that builds G, and `awaitReady` are byte-identical to the commit of the last run that
// read G as declared (ba735363); the only writer of #field-arb in the page is renderArbitrageBar(), which hides the bar (display:none) when no game is free and no service is set, and otherwise shows it
// (display:flex, its own header, its rows); it runs from renderAll() 300 ms after a render and from the My Services save handler. F06 passes when the bar is hidden, or when it is shown with the header
// 'Watch Free Tonight' and at least one row.
//
// THE HYPOTHESIS (untested, and not to be reported as a finding until a command has tried to refute it). G's mutation is `setInterval(..., 50)`: it re-writes the bar every 50 ms. The page writes the bar too. A read
// that lands after a page write and before G's next tick sees the PAGE's bar: hidden, so F06 passes. The instrument that has no such window is a MutationObserver that puts the mutant's bar back in the microtask after
// the page's write (the pattern V1, V2, V14 and V15 already use): a read is a separate task, so it can only ever see the mutant's bar.
//
// PREMISES, and the command that tests each (a tick means it has been run, a run id or a number says what it read):
//   P1  G was as declared in every earlier result.                       [x] grep of outbox/layer3-mutation-result-*.txt: 8 of 8 as declared, 1 MISMATCH (the run above)
//   P2  F06, `arb` and awaitReady are unchanged since the last as-declared run.   [x] diff and md5 against ba735363: identical
//   P3  F06 can pass under G only if the page's own write is the last write to #field-arb before F06's read.   [ ] this probe: every G load where F06 would pass must have its read inside a recorded page window
//   P4  The page writes #field-arb near F06's read.                      [ ] this probe: the page's write times against the read time, in the G and G2 arms
//   P5  A restore in the microtask leaves no window.                     [ ] --rig: 0 of 40 on a model page, where the interval version passes F06 in at least 32 of 40; --run: G2 passes F06 in 0 loads
//   P6  The recorder sees the page's writes.                             [ ] --rig: an entry for each write on the model page; --run: at least one page entry in 90% of G loads
//
// WHAT IT MEASURES. F06's own sequence, replicated in a Playwright script (not the test file): a fresh Desktop Chrome context per load (what the config's project gives each test), the arm's init scripts, goto
// to the origin with domcontentloaded, `_fieldDataReady`, then 2000 ms, then F06's read of #field-arb. Two arms: G (the interval mutant, byte-identical to G at e410d965, pinned by the self-test) and G2 (the same
// bar, restored by an observer). In every load a recorder watches #field-arb and logs each CHANGE of its state with a time on the page's clock; a state that is not the mutant's bar is a page write, and the time
// from a page write to the next mutant state is a WINDOW. The read is explained when its time is inside a window. 1 load at a time, and 4 at a time (the config runs four workers, and the F16 session measured that
// four loads at once move the page's timing); one runner, one evening, the arms interleaved in a seeded order.
//
// DECLARED OUTCOMES (computed by `judge` below, not by whoever reads the result; the thresholds are these):
//   NOT JUDGED     fewer than 30 G loads or 15 G2 loads read, or more than 10% of loads erroring, or fewer than 90% of G loads carrying a page entry (the recorder is not trusted).
//   NOT SUPPORTED  a G2 load where F06 would pass (the observer does not close the window), or a G load where F06 would pass with its read outside every window (another mechanism), or no G load passed and
//                  no page write came within 200 ms before any read in either arm (the window is not shown to be reachable on this evening).
//   ESTABLISHED    at least one G load where F06 would pass, every such read inside a recorded window, and no G2 load where it would pass.
//   CONSISTENT, NOT OBSERVED   no G load passed, no G2 load passed, and a page write came within 200 ms before a read in at least one load: the window exists and is reachable, and this run did not fall in it.
// Exit 0 for ESTABLISHED and CONSISTENT, NOT OBSERVED; exit 1 for the rest. The result is committed either way.
//
// WHAT IT DOES NOT SHOW (Rule 91). That the real job's four workers with sixteen other tests loading the page behave like four concurrent loads of one page; the rate on any other evening (the page's writes
// depend on the day's games); that a miss in the real job is this mechanism (it shows the mechanism is possible and measures how often it happens here). The coverage line says how many loads of each arm were read.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { wrapSnippet, MARK, LIVE_ORIGIN } from './layer3-mutation-2026-12-03.mjs';

const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };
const firstLine = (message) => String(message).replace(/\x1b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim() !== '');
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} did not answer within ${ms} ms`)), ms))]);
const median = (a) => { if (a.length === 0) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2; };
const round1 = (x) => (x === null ? null : Math.round(x * 10) / 10);
function shuffled(items, seed) {
  const a = [...items];
  let s = seed >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ── the two bars ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const INNER_G = '<div class="arb-row">x</div>';
// G as committed at e410d965 (outbox/layer3-mutation-2026-12-03.mjs, the helper `arb`): a frozen copy, so this probe stays a true record of what was measured after the harness changes.
export const arbInterval = (inner) => `setInterval(function(){var e=document.getElementById('field-arb');if(e){e.style.display='block';e.innerHTML='${inner}';}},50);`;
// G2: the same bar, put back in the microtask after any write to the style or the children of anything in the document. S is the page's own serialization of the bar, captured once after the first write, so the
// comparison cannot differ from the write by a quote or an attribute order, and the observer cannot answer its own write with another one.
export const arbObserver = (inner) => `var X='${inner}',S=null;function apply(){var e=document.getElementById('field-arb');if(!e)return;if(e.style.display!=='block')e.style.display='block';if(S===null){e.innerHTML=X;S=e.innerHTML;}else if(e.innerHTML!==S)e.innerHTML=X;}new MutationObserver(apply).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});apply();`;
export const ARB_G = arbInterval(INNER_G);
export const ARB_G2 = arbObserver(INNER_G);

// The recorder: installed BEFORE the arm's script, so its observer is created first and is notified first (observers are notified in the order they were created): in the G2 arm it sees the page's write before
// the restore. It logs [time, display, header, rows, children, isX] each time that state CHANGES, on the page's clock.
export const RECORDER = [
  '(function(){if(window.top!==window)return;',
  'var L=window.__arbRec=[],last="";',
  'function sig(e){var h=e.querySelector(".arb-header");return [e.style.display,h?h.textContent.trim():null,e.querySelectorAll(".arb-row").length,e.children.length,e.textContent==="x"?1:0];}',
  'new MutationObserver(function(){var e=document.getElementById("field-arb");if(!e)return;var s=sig(e),k=s.join("|");if(k===last)return;last=k;L.push([performance.now()].concat(s));})',
  '.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["style"]});})();',
].join('');
// F06's read of #field-arb, plus the time and the recorder's log. The three fields F06 reads are read exactly as F06 reads them.
export const READ_SRC = '(function(){var el=document.getElementById("field-arb");if(!el)return null;var h=el.querySelector(".arb-header");return {shown:getComputedStyle(el).display!=="none",header:h?h.textContent.trim():null,rows:el.querySelectorAll(".arb-row").length,t:performance.now(),rec:window.__arbRec};})()';

// ── reading a load ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const F06_HEADER = 'Watch Free Tonight';
// F06's decision: the bar must exist; hidden passes; shown needs its header and a row.
export function f06Verdict(bar) {
  if (bar === null) return 'red: missing';
  if (!bar.shown) return 'pass: hidden';
  if (bar.header !== F06_HEADER) return 'red: no header';
  if (!(bar.rows > 0)) return 'red: no row';
  return 'pass: rendered';
}
// A recorder entry is the mutant's bar (G's: shown as block, no header, one row, one child, the text x) or it is the page's.
export const entryKind = (e) => (e[1] === 'block' && e[2] === null && e[3] === 1 && e[4] === 1 && e[5] === 1 ? 'mutant' : 'page');
// A window opens at a page entry and closes at the next mutant entry; one still open at the read has end null.
export function windowsOf(entries) {
  const out = [];
  let open = null;
  for (const e of entries) {
    const kind = entryKind(e);
    if (kind === 'page' && open === null) open = { start: e[0], end: null };
    else if (kind === 'mutant' && open !== null) { open.end = e[0]; out.push(open); open = null; }
  }
  if (open !== null) out.push(open);
  return out;
}
export const inWindow = (t, windows) => windows.some((w) => w.start <= t && (w.end === null || t < w.end));
// One load: what the page's script returned (null when there is no #field-arb) and the page's time at which the load became ready.
export function rowFrom(arm, r, tReady) {
  const row = { arm, error: null, tReady, tRead: null, bar: null, f06: null, windows: [], inWindow: false, pageEntries: 0, entries: 0 };
  if (r === null) { row.error = 'no #field-arb in the page'; return row; }
  if (!Array.isArray(r.rec)) { row.error = 'the recorder is absent (window.__arbRec is not an array)'; return row; }
  row.tRead = r.t;
  row.bar = { shown: r.shown, header: r.header, rows: r.rows };
  row.f06 = f06Verdict(row.bar);
  row.entries = r.rec.length;
  row.pageEntries = r.rec.filter((e) => entryKind(e) === 'page').length;
  row.windows = windowsOf(r.rec);
  row.inWindow = inWindow(r.t, row.windows);
  return row;
}
export function summarize(rows) {
  const ok = rows.filter((r) => r.error === null);
  const passed = ok.filter((r) => r.f06.startsWith('pass'));
  const closed = ok.flatMap((r) => r.windows).filter((w) => w.end !== null).map((w) => w.end - w.start);
  const near = (ms) => ok.filter((r) => r.windows.some((w) => w.start <= r.tRead && w.start > r.tRead - ms)).length;
  const perLoad = ok.map((r) => r.windows.length);
  return {
    n: rows.length, errors: rows.length - ok.length, loads: ok.length,
    misses: passed.length, explained: passed.filter((r) => r.inWindow).length,
    pageLoads: ok.filter((r) => r.pageEntries > 0).length,
    windows: perLoad.reduce((a, b) => a + b, 0), perLoadMin: perLoad.length ? Math.min(...perLoad) : null, perLoadMedian: median(perLoad), perLoadMax: perLoad.length ? Math.max(...perLoad) : null,
    windowMsMedian: round1(median(closed)), windowMsMax: closed.length ? round1(Math.max(...closed)) : null,
    near50: near(50), near200: near(200),
    readMsMedian: round1(median(ok.map((r) => r.tRead))), readyMsMedian: round1(median(ok.map((r) => r.tReady))),
  };
}
// The declared outcomes. g and g2 are the pooled summaries of each arm.
export function judge(g, g2) {
  if (g.loads < 30 || g2.loads < 15) return { verdict: 'NOT JUDGED', why: `too few loads read (G ${g.loads} of ${g.n}, G2 ${g2.loads} of ${g2.n}; the declared minimum is 30 and 15)` };
  if (g.errors > 0.1 * g.n || g2.errors > 0.1 * g2.n) return { verdict: 'NOT JUDGED', why: `more than 10% of loads errored (G ${g.errors} of ${g.n}, G2 ${g2.errors} of ${g2.n})` };
  if (g.pageLoads < 0.9 * g.loads) return { verdict: 'NOT JUDGED', why: `the recorder logged a page entry in only ${g.pageLoads} of ${g.loads} G loads (the declared minimum is 90%): the instrument is not trusted` };
  if (g2.misses > 0) return { verdict: 'NOT SUPPORTED', why: `the observer arm let F06 pass in ${g2.misses} of ${g2.loads} loads: restoring in the microtask does not close the window` };
  if (g.misses > g.explained) return { verdict: 'NOT SUPPORTED', why: `${g.misses - g.explained} of the ${g.misses} G loads where F06 would pass had their read outside every recorded window: another mechanism` };
  if (g.misses > 0) return { verdict: 'ESTABLISHED', why: `F06 would pass in ${g.misses} of ${g.loads} G loads, every read inside a window the page's own write opened, and in 0 of ${g2.loads} G2 loads` };
  if (g.near200 > 0 || g2.near200 > 0) return { verdict: 'CONSISTENT, NOT OBSERVED', why: `no load passed under G or G2; a page write came within 200 ms before the read in ${g.near200} G and ${g2.near200} G2 loads: the window is reachable and this run did not fall in it` };
  return { verdict: 'NOT SUPPORTED', why: 'no G load passed, and no page write came within 200 ms before any read in either arm' };
}
const DECIDED = new Set(['ESTABLISHED', 'CONSISTENT, NOT OBSERVED']);

// ── the page's own writer, for the model page ───────────────────────────────────────────────────────────────────────────────────────────────────
const cut = (text, from, to, what) => {
  const n1 = text.split(from).length - 1;
  const n2 = text.split(to).length - 1;
  if (n1 !== 1 || n2 !== 1) throw new Error(`${what}: anchors occur ${n1} and ${n2} times, not once each`);
  const a = text.indexOf(from);
  const b = text.indexOf(to);
  if (!(a < b)) throw new Error(`${what}: the end anchor does not come after the start`);
  return text.slice(a, b);
};
const WRITER_PARTS = ["el.style.display='none';return;}", "el.style.display='flex';", '<div class="arb-header">Watch Free Tonight</div>', 'function renderArbitrageBar(){'];
function pageWriter() {
  const field = fs.readFileSync('src/legacy/field.js', 'utf8');
  const fn = cut(field, 'function renderArbitrageBar(){', 'function renderWatchWindow(){', 'renderArbitrageBar');
  for (const p of WRITER_PARTS) if (!fn.includes(p)) throw new Error(`renderArbitrageBar no longer contains ${p}`);
  return fn;
}
function modelPage() {
  // Two stubs: the report the function reads, and the services it checks. 'bar' makes one game free (the function shows its bar); 'hide' makes it report no game (the function hides the bar).
  const script = [
    "var __mode = 'bar';",
    "function buildArbitrageReport(){ return __mode === 'bar' ? { freeGames: [{ svcs: ['Peacock'] }], haveGames: [], missGames: [], bestAdd: null, freeCount: 1, haveCount: 0, missCount: 0, totalGames: 1 } : null; }",
    'var MY_SERVICES = new Set();',
    pageWriter(),
    "window.__pageBar = function(){ __mode = 'bar'; renderArbitrageBar(); };",
    "window.__pageHide = function(){ __mode = 'hide'; renderArbitrageBar(); };",
    'window._fieldDataReady = true;',
  ].join('\n');
  if (/<\/script|<!--/i.test(script)) throw new Error('the model script contains </script or <!--');
  return `<!doctype html><html><head><meta charset="utf-8"><title>model</title></head><body>\n<div id="field-arb" aria-live="polite" style="display:none"></div>\n<script>${script}</script>\n</body></html>`;
}

// ── the model-page rig ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const RIG_K = 40;
const SABOTAGES = ['interval-as-observer', 'observer-late', 'recorder-off'];
export async function rig({ chromiumPath = null, sabotage = null, k = RIG_K } = {}) {
  const { chromium, devices } = await import('@playwright/test');
  const MODEL = modelPage();
  let g2Snippet = ARB_G2;
  let gSnippet = ARB_G;
  let recorder = RECORDER;
  if (sabotage === 'interval-as-observer') gSnippet = ARB_G2;
  if (sabotage === 'observer-late') {
    const anchor = 'new MutationObserver(apply)';
    if (ARB_G2.split(anchor).length - 1 !== 1) abort('the observer-late sabotage: its anchor is not unique in the observer snippet');
    g2Snippet = ARB_G2.replace(anchor, 'new MutationObserver(function(){setTimeout(apply,20);})');
    if (g2Snippet === ARB_G2) abort('the observer-late sabotage did not change the snippet');
  }
  if (sabotage === 'recorder-off') recorder = '(function(){})();';
  const arms = [{ id: 'control', snippet: null }, { id: 'G', snippet: gSnippet }, { id: 'G2', snippet: g2Snippet }];
  const browser = await chromium.launch(chromiumPath === null ? {} : { executablePath: chromiumPath });
  const lines = [];
  const out = [];
  let bad = 0;
  let seed = 20261210;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (const arm of arms) {
    const context = await browser.newContext({ ...devices['Desktop Chrome'] });
    const page = await context.newPage();
    const said = [];
    const errors = [];
    const net = { served: 0, aborted: [] };
    page.on('console', (m) => { if (m.text().startsWith(MARK)) said.push(m.text()); });
    page.on('pageerror', (e) => errors.push(firstLine(e.message)));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.origin === LIVE_ORIGIN && u.pathname === '/') { net.served += 1; return route.fulfill({ contentType: 'text/html', body: MODEL }); }
      net.aborted.push(`${u.origin}${u.pathname}`);
      return route.abort();
    });
    await page.addInitScript({ content: recorder });
    if (arm.snippet !== null) await page.addInitScript({ content: wrapSnippet(arm.id, arm.snippet) });
    const rows = [];
    let failed = [];
    let verdict;
    try {
      await page.goto(`${LIVE_ORIGIN}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window._fieldDataReady);
      await page.waitForTimeout(200);
      for (let i = 0; i < k; i += 1) {
        const write = i % 2 === 0 ? '__pageBar' : '__pageHide';
        // The page writes in one task and the read is a later one (a zero-delay timer): a read is always a separate task, as F06's is.
        const r = await withTimeout(page.evaluate(`(async function(){window.${write}();await new Promise(function(r){setTimeout(r,0);});return ${READ_SRC};})()`), 5000, 'the page');
        rows.push(rowFrom(arm.id, r, 0));
        await page.waitForTimeout(Math.floor(rnd() * 60));
      }
      const s = summarize(rows);
      const announced = said.filter((x) => x === `${MARK} ${arm.id} applied`).length;
      const checks = {
        'every read returned a row': s.errors === 0,
        'no page error': errors.length === 0,
        'the page asked for the model document once and for nothing else': net.served === 1 && net.aborted.length === 0,
        'announced exactly once (and not at all for the control)': arm.snippet === null ? said.length === 0 : (announced === 1 && said.length === 1),
      };
      if (arm.id === 'control') {
        checks["F06 passes on the page's own bar and on its own hide (the model and the verdict agree)"] = s.misses === s.loads;
        checks['the recorder logged an entry for every page write'] = s.pageLoads === s.loads && rows.every((r) => r.pageEntries >= 1);
      }
      if (arm.id === 'G') {
        checks[`F06 passes in at least ${Math.ceil(0.8 * k)} of ${k} reads taken one task after a page write (the window is real)`] = s.misses >= Math.ceil(0.8 * k);
        checks['every such read is inside a recorded window (the recorder explains each one)'] = s.explained === s.misses;
      }
      if (arm.id === 'G2') {
        checks[`F06 passes in 0 of ${k} reads (no window)`] = s.misses === 0;
        checks['no read is inside a recorded window'] = rows.every((r) => !r.inWindow);
        checks['the recorder saw the page write before the restore, in at least 90% of loads'] = rows.filter((r) => r.pageEntries > 0).length >= Math.ceil(0.9 * k);
      }
      failed = Object.keys(checks).filter((c) => !checks[c]);
      verdict = `${failed.length === 0 ? 'AS-DECLARED' : 'MISMATCH   '} ${arm.id.padEnd(8)} ${k} reads; F06 would pass in ${s.misses}; of those inside a window ${s.explained}; page entries in ${s.pageLoads} reads; window ms median ${s.windowMsMedian} max ${s.windowMsMax}; announced ${said.length}; page errors ${errors.length}; page requests ${net.served} served, ${net.aborted.length} aborted${failed.length ? `; FAILED: ${failed.join(' | ')}` : ''}`;
      out.push({ arm: arm.id, summary: s, failedChecks: failed, ok: failed.length === 0 });
    } catch (e) {
      verdict = `MISMATCH    ${arm.id.padEnd(8)} ${firstLine(e.message)}`;
      failed = ['threw'];
      out.push({ arm: arm.id, ok: false, error: firstLine(e.message) });
    }
    if (failed.length > 0) bad += 1;
    lines.push(verdict);
    await context.close();
  }
  await browser.close();
  lines.push(`coverage: ${arms.length - bad} of ${arms.length} arms as declared (control, G, G2 on one model page, ${k} reads each, the page write and the read in separate tasks); the page's own renderArbitrageBar is cut from src/legacy/field.js by anchors and run with two stubs (buildArbitrageReport, MY_SERVICES); not shown: the deployed page, how often it writes, the real test file, parallel load${sabotage ? `; SABOTAGED: ${sabotage}` : ''}`);
  return { ok: bad === 0, lines, json: { verified: '2026-12-10', method: 'playwright over a model page that runs the real renderArbitrageBar', coverage: lines[lines.length - 1], rows: out } };
}

// ── the run on the deployed page ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const PLAN = { seq: { G: 40, G2: 30 }, par: { G: 12, G2: 4 }, parallel: 4 };
async function pageIdentity(origin) {
  const res = await fetch(`${origin}/`);
  const html = await res.text();
  if (res.status !== 200 || html.length < 1_000_000 || !html.includes('_fieldDataReady')) throw new Error(`the deployed page is not the app (status ${res.status}, ${html.length} bytes)`);
  return { origin, bytes: html.length, sha256_16: crypto.createHash('sha256').update(html).digest('hex').slice(0, 16) };
}
const ARM_SCRIPT = { G: ARB_G, G2: ARB_G2 };
async function sampleOnce(browser, devices, origin, armId) {
  const context = await browser.newContext({ ...devices['Desktop Chrome'] });
  let row;
  const said = [];
  let pageErrors = 0;
  try {
    const page = await context.newPage();
    page.on('console', (m) => { if (m.text().startsWith(MARK)) said.push(m.text()); });
    page.on('pageerror', () => { pageErrors += 1; });
    await page.addInitScript({ content: RECORDER });
    await page.addInitScript({ content: wrapSnippet(armId, ARM_SCRIPT[armId]) });
    // F06's own sequence: goto with domcontentloaded, awaitReady(page, 2000), then the read.
    await page.goto(origin, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => !!window._fieldDataReady, { timeout: 20000 });
    const tReady = await page.evaluate(() => performance.now());
    await page.waitForTimeout(2000);
    const r = await withTimeout(page.evaluate(READ_SRC), 10000, 'the read');
    row = rowFrom(armId, r, tReady);
  } catch (e) {
    row = { arm: armId, error: firstLine(e.message), tReady: null, tRead: null, bar: null, f06: null, windows: [], inWindow: false, pageEntries: 0, entries: 0 };
  } finally {
    await context.close();
  }
  row.announced = said.filter((x) => x === `${MARK} ${armId} applied`).length;
  row.pageErrors = pageErrors;
  return row;
}
const lineFor = (label, s) => `${label}: ${s.loads} loads read of ${s.n}${s.errors ? ` (${s.errors} errored)` : ''}; F06 would pass in ${s.misses}${s.misses ? ` (inside a recorded window: ${s.explained})` : ''}; page entries in ${s.pageLoads}; windows per load min ${s.perLoadMin} median ${s.perLoadMedian} max ${s.perLoadMax}; window ms median ${s.windowMsMedian} max ${s.windowMsMax}; a page write within 50 ms before the read in ${s.near50} loads, within 200 ms in ${s.near200}; ready at ${s.readyMsMedian} ms (median), read at ${s.readMsMedian} ms`;
export async function runProbe({ origin = LIVE_ORIGIN, chromiumPath = null, plan = PLAN } = {}) {
  const { chromium, devices } = await import('@playwright/test');
  const identity = await pageIdentity(origin);
  const browser = await chromium.launch(chromiumPath === null ? {} : { executablePath: chromiumPath });
  const seqTasks = shuffled([...Array(plan.seq.G).fill('G'), ...Array(plan.seq.G2).fill('G2')], 1210);
  const parTasks = shuffled([...Array(plan.par.G).fill('G'), ...Array(plan.par.G2).fill('G2')], 2610);
  const rows = { seq: { G: [], G2: [] }, par: { G: [], G2: [] } };
  let done = 0;
  try {
    for (const armId of seqTasks) {
      rows.seq[armId].push(await sampleOnce(browser, devices, origin, armId));
      done += 1;
      if (done % 10 === 0) console.log(`progress: ${done} of ${seqTasks.length + parTasks.length} tasks`);
    }
    for (const armId of parTasks) {
      rows.par[armId].push(...await Promise.all(Array.from({ length: plan.parallel }, () => sampleOnce(browser, devices, origin, armId))));
      done += 1;
      if (done % 10 === 0) console.log(`progress: ${done} of ${seqTasks.length + parTasks.length} tasks`);
    }
  } finally { await browser.close(); }
  const sum = (arr) => summarize(arr);
  const parts = { seqG: sum(rows.seq.G), seqG2: sum(rows.seq.G2), parG: sum(rows.par.G), parG2: sum(rows.par.G2) };
  const pooledG = sum([...rows.seq.G, ...rows.par.G]);
  const pooledG2 = sum([...rows.seq.G2, ...rows.par.G2]);
  const verdict = judge(pooledG, pooledG2);
  const lines = [
    `page: ${identity.origin}/ ${identity.bytes} bytes sha256 ${identity.sha256_16} (one read, at the start); one browser, a fresh Desktop Chrome context per load, the arm's init scripts, F06's own wait (_fieldDataReady, then 2000 ms) and read`,
    lineFor('G (interval, 50 ms), 1 at a time', parts.seqG),
    lineFor(`G (interval, 50 ms), ${plan.parallel} at a time`, parts.parG),
    lineFor('G2 (observer), 1 at a time', parts.seqG2),
    lineFor(`G2 (observer), ${plan.parallel} at a time`, parts.parG2),
    `pooled: G ${pooledG.loads} loads, F06 would pass in ${pooledG.misses} (${pooledG.explained} inside a window); G2 ${pooledG2.loads} loads, F06 would pass in ${pooledG2.misses}`,
    `verdict: ${verdict.verdict}: ${verdict.why}`,
    `coverage: ${pooledG.loads + pooledG2.loads} loads read of ${pooledG.n + pooledG2.n} (G ${pooledG.loads}, G2 ${pooledG2.loads}), one runner, one evening, the arms interleaved in a seeded order; F06's sequence replicated in a script, not the test file; ${plan.parallel} concurrent loads in one browser approximate the config's four workers; the page's behaviour on another evening is not shown`,
  ];
  return { ok: DECIDED.has(verdict.verdict), lines, json: { verified: '2026-12-10', page: identity, plan, verdict, summaries: { pooledG, pooledG2, ...parts }, rows, coverage: lines[lines.length - 1] } };
}

// ── self-test ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function selfTest() {
  let failed = 0;
  const check = (name, cond, detail = '') => {
    let ok;
    let why = detail;
    try { ok = typeof cond === 'function' ? cond() : cond; } catch (e) { ok = false; why = `threw: ${String((e && e.message) || e).slice(0, 140)}`; }
    if (!ok) failed += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || !why ? '' : `: ${why}`}`);
  };
  const compiles = (src) => { new vm.Script(src); return true; };

  // F06's decision
  check('f06Verdict: a missing bar is red', f06Verdict(null) === 'red: missing');
  check('f06Verdict: a hidden bar passes', f06Verdict({ shown: false, header: null, rows: 0 }) === 'pass: hidden');
  check('f06Verdict: shown with a row and no header is red (G)', f06Verdict({ shown: true, header: null, rows: 1 }) === 'red: no header');
  check('f06Verdict: shown with its header and no row is red (H)', f06Verdict({ shown: true, header: F06_HEADER, rows: 0 }) === 'red: no row');
  check('f06Verdict: shown with its header and a row passes', f06Verdict({ shown: true, header: F06_HEADER, rows: 2 }) === 'pass: rendered');
  // the entries and the windows
  const M = (t) => [t, 'block', null, 1, 1, 1];
  const PHIDE = (t) => [t, 'none', null, 0, 0, 0];
  const PBAR = (t) => [t, 'flex', F06_HEADER, 1, 2, 0];
  check("entryKind: G's bar is the mutant", entryKind(M(1)) === 'mutant');
  check("entryKind: the page's hide and the page's bar are the page", entryKind(PHIDE(1)) === 'page' && entryKind(PBAR(1)) === 'page');
  check('entryKind: block with a header is the page, not the mutant', entryKind([1, 'block', F06_HEADER, 1, 1, 1]) === 'page');
  const seq = [M(10), PHIDE(100), M(130), PBAR(200)];
  const w = windowsOf(seq);
  check('windowsOf: a closed window and a window still open at the read', JSON.stringify(w) === JSON.stringify([{ start: 100, end: 130 }, { start: 200, end: null }]), JSON.stringify(w));
  check('windowsOf: a second page entry inside an open window opens no second window', windowsOf([PHIDE(5), PBAR(6), M(9)]).length === 1);
  check('inWindow: the start is in, the end is out, the open window holds', inWindow(100, w) && inWindow(129.9, w) && !inWindow(130, w) && !inWindow(150, w) && inWindow(250, w));
  check('windowsOf: no entries, no windows', windowsOf([]).length === 0);
  // rowFrom
  const r1 = rowFrom('G', { shown: false, header: null, rows: 0, t: 110, rec: seq.slice(0, 2) }, 5);
  check('rowFrom: a hidden bar read inside a window is a pass that the window explains', r1.f06 === 'pass: hidden' && r1.inWindow === true && r1.pageEntries === 1, JSON.stringify(r1));
  const r2 = rowFrom('G', { shown: true, header: null, rows: 1, t: 150, rec: seq.slice(0, 3) }, 5);
  check("rowFrom: G's own bar read outside every window is red", r2.f06 === 'red: no header' && r2.inWindow === false);
  check('rowFrom: a missing recorder is an error, not an empty log', rowFrom('G', { shown: true, header: null, rows: 1, t: 1 }, 1).error !== null);
  check('rowFrom: no #field-arb is an error', rowFrom('G', null, 1).error !== null);
  // the judge, and the wrong judges
  const S = (o) => ({ n: 60, errors: 0, loads: 60, misses: 0, explained: 0, pageLoads: 58, near50: 0, near200: 0, ...o });
  const T = (o) => ({ n: 40, errors: 0, loads: 40, misses: 0, explained: 0, pageLoads: 40, near50: 0, near200: 0, ...o });
  const CASES = [
    ['a miss, explained, and the observer clean', S({ misses: 2, explained: 2 }), T({}), 'ESTABLISHED'],
    ['a miss that no window explains', S({ misses: 2, explained: 1 }), T({}), 'NOT SUPPORTED'],
    ['no miss, a page write near a read', S({ near200: 3 }), T({}), 'CONSISTENT, NOT OBSERVED'],
    ['no miss and no page write near a read, in either arm', S({}), T({}), 'NOT SUPPORTED'],
    ['a miss in the observer arm', S({ misses: 2, explained: 2 }), T({ misses: 1, explained: 0 }), 'NOT SUPPORTED'],
    ['the recorder saw a page write in too few G loads', S({ pageLoads: 40 }), T({}), 'NOT JUDGED'],
    ['too few G loads', S({ n: 20, loads: 20, pageLoads: 20 }), T({}), 'NOT JUDGED'],
    ['too few G2 loads', S({}), T({ n: 10, loads: 10 }), 'NOT JUDGED'],
    ['more than 10% of G loads errored', S({ errors: 8, loads: 52, n: 60, pageLoads: 50 }), T({}), 'NOT JUDGED'],
    ['a G2 near-read alone makes the window reachable', S({}), T({ near200: 2 }), 'CONSISTENT, NOT OBSERVED'],
  ];
  const judges = {
    right: judge,
    'ignores the explanation': (g, g2) => (g.loads < 30 || g2.loads < 15 || g.errors > 0.1 * g.n || g2.errors > 0.1 * g2.n ? { verdict: 'NOT JUDGED' } : g.pageLoads < 0.9 * g.loads ? { verdict: 'NOT JUDGED' } : g2.misses > 0 ? { verdict: 'NOT SUPPORTED' } : g.misses > 0 ? { verdict: 'ESTABLISHED' } : g.near200 > 0 || g2.near200 > 0 ? { verdict: 'CONSISTENT, NOT OBSERVED' } : { verdict: 'NOT SUPPORTED' }),
    'ignores the observer arm': (g, g2) => judge(g, { ...g2, misses: 0 }),
    'trusts a recorder that saw nothing': (g, g2) => judge({ ...g, pageLoads: g.loads }, g2),
    'reads only the G arm for reachability': (g, g2) => judge(g, { ...g2, near200: 0 }),
    'accepts few loads': (g, g2) => judge({ ...g, loads: Math.max(g.loads, 30) }, { ...g2, loads: Math.max(g2.loads, 15) }),
    'ignores load errors': (g, g2) => judge({ ...g, errors: 0 }, { ...g2, errors: 0 }),
  };
  for (const [name, fn] of Object.entries(judges)) {
    const bad = CASES.filter(([, g, g2, want]) => fn(g, g2).verdict !== want).map(([what]) => what);
    if (name === 'right') check('judge: every case in the table reads as declared', bad.length === 0, bad.join(' | '));
    else check(`judge: the table tells the right judge from one that ${name}`, bad.length > 0, 'the wrong judge agrees with every case');
  }
  // the generated snippets and the pinned copy of G
  check("G's frozen copy is the interval the harness had at e410d965", ARB_G === "setInterval(function(){var e=document.getElementById('field-arb');if(e){e.style.display='block';e.innerHTML='<div class=\"arb-row\">x</div>';}},50);", ARB_G);
  check('every script this probe installs compiles, wrapped as the engine wraps it', () => compiles(wrapSnippet('G', ARB_G)) && compiles(wrapSnippet('G2', ARB_G2)) && compiles(RECORDER) && compiles(READ_SRC));
  check('the observer snippet writes only when the bar differs (it cannot answer its own write)', ARB_G2.includes('if(e.style.display!==\'block\')') && ARB_G2.includes('else if(e.innerHTML!==S)'));
  // the source anchors the model page and the verdict mirror
  check('the page writer is cut from src/legacy/field.js and holds the statements the model relies on', () => pageWriter().length > 500);
  const testSrc = fs.readFileSync('field_browser.test.js', 'utf8');
  const f06 = cut(testSrc, "test('F06 — Arbitrage Finder deployed", '// F07 — DOM structure', 'F06');
  for (const p of ['await awaitReady(page, 2000);', "getComputedStyle(el).display !== 'none'", "toBe('Watch Free Tonight')", 'toBeGreaterThan(0)']) check(`F06 still contains ${p}`, f06.includes(p));
  console.log(failed === 0 ? 'self-test: all checks passed' : `self-test: ${failed} check(s) FAILED`);
  return failed === 0;
}

// ── command line ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
  const emit = (res) => {
    console.log(res.lines.join('\n'));
    if (arg('--txt-out')) fs.writeFileSync(arg('--txt-out'), `${res.lines.join('\n')}\n`);
    if (arg('--json-out')) fs.writeFileSync(arg('--json-out'), `${JSON.stringify(res.json, null, 1)}\n`);
    process.exit(res.ok ? 0 : 1);
  };
  if (argv.includes('--self-test')) process.exit((await selfTest()) ? 0 : 1);
  else if (argv.includes('--rig')) {
    const sab = process.env.RIG_SABOTAGE;
    if (sab !== undefined && !SABOTAGES.includes(sab)) abort(`RIG_SABOTAGE=${JSON.stringify(sab)} is none of ${SABOTAGES.join(' ')}`);
    emit(await rig({ chromiumPath: arg('--chromium'), sabotage: sab === undefined ? null : sab }));
  } else if (argv.includes('--run')) emit(await runProbe({ chromiumPath: arg('--chromium') }));
  else abort('usage: layer3-arb-race-probe-2026-12-10.mjs --self-test | --rig [--chromium exe] | --run [--chromium exe]  [--json-out f] [--txt-out f]');
}
