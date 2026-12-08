#!/usr/bin/env node
// Which promise of a SKIPPED view transition rejects, with what name and message, and whether `unhandledrejection` fires, in each browser engine.
//
//   node scripts/engine-view-transition-probe.mjs [--json-out <path>] [--from-rows <file>]      (from the repo root; needs the `playwright` package and the engines' browsers)
//   ENGINES=chromium            the engines to run (default: webkit,chromium,firefox)
//   PW_CHROMIUM_EXECUTABLE=...  a Chromium binary to use instead of Playwright's own (the sandbox has /opt/pw-browsers/chromium and adds --no-sandbox)
//   --from-rows <file>          skip the browsers and judge rows already measured ({engines, rows}); the seam the mutation proof uses to feed the verdict logic rows the sandbox's
//                               Chromium never produces (outbox/engine-view-transition-probe-mutation-2026-12-08.mjs)
//
// Why it exists: docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 8, Task 6(a). `scheduleRenderAll` in src/legacy/field.js calls `document.startViewTransition(doRender)`
// once, 150 ms after the last render request, and drops the returned ViewTransition. Viewport Tests run 47309072258 (job 144959472843) saw `[webkit]` P1 `#1` fail once in 22 WebKit runs
// on the page's own `unhandledrejection` listener: "Old view transition aborted by new view transition." None in 22 Chromium runs. That is one observation; the message is the one an engine
// gives a transition that a newer `startViewTransition` call skipped, and WHICH of the three promises (`ready`, `finished`, `updateCallbackDone`) carries the rejection was not measured.
// The fix designed in that section handles ONE promise by name, so the promise has to be named by a measurement. This script is the measurement.
//
// Each case is a loopback page in a fresh context. Case ids read `<timing>:<handlers>`:
//   timing   single     one `startViewTransition` call.
//            gap0       two calls in the same task (the second skips the first).
//            gap200     two calls 200 ms apart (the page's debounce is 150 ms and a transition animates for 250 ms by default, so this is the overlap the page can produce).
//            gap1500    two calls 1500 ms apart: the first has finished (checked, not assumed), so nothing is skipped.
//            busy       added after the first local run (see E7): the first call's update callback blocks the main thread for 300 ms and the second call is a 100 ms timer set beside it, so
//                       the second call runs the moment the callback returns, before the first transition's `ready` can settle. This is the mechanism the page can produce on a loaded
//                       machine (its render takes 69 ms on average and its debounce timers queue behind it), not an idealised "two calls in one task".
//   handlers dropped    nothing attached to any promise: the page's own pattern.
//            all        a handler on all three promises of each transition (records state, name, message and time).
//            ready | finished | updateCallbackDone    a handler on that ONE promise of each transition and on no other.
// What each page records: its own `error` and `unhandledrejection` listeners (an `unhandledrejection` event is matched by identity, `e.promise === T<n>[promise]`, against the transitions'
// three promises, so the event NAMES the promise it came from), the state each handled promise settled in, the time of each call, and how many update callbacks ran. Playwright's `pageerror`
// is recorded beside them as information, not as a control: the question is what the page can see, and `tests/viewport-all.spec.js` `#1` reads the page's own listeners.
//
// EXPECTATIONS, declared 2026-12-08 from the spec and from the one observation above, BEFORE the first run (Rule 90, Rule 100). A difference from them is a FINDING, not a failure:
//   E3  in at least one engine, with a handler on every promise, T1's `ready` rejects with name AbortError at gap0 and at gap200, and T2's three promises fulfil.
//   E4  WebKit, handlers dropped, gap0 and gap200: `unhandledrejection` fires at least once with the message "Old view transition aborted by new view transition." and the event names T1.ready.
//   E5  Chromium, handlers dropped, gap0 and gap200: `unhandledrejection` never fires (the page's 22 Chromium `#1` runs saw none).
//   E6  in every engine where a dropped row at gap0 or gap200 fires `unhandledrejection`, the row with a handler on ONLY the promise those events name fires none: one handler on that
//       one promise is enough, which is the premise of the fix design.
//   Firefox: no prediction. Its rows are findings, and so is a missing `document.startViewTransition` (the page's feature test then takes the plain `doRender()` branch).
//   E7  (declared later, with its provenance: the first local run, Chromium only, 2026-12-08, printed gap0 `unhandledrejection` x1 naming T1.ready and gap200 x0 with T1.ready fulfilled @6 ms,
//       so a skipped transition rejects `ready` only when the second call lands before `ready` settled; E3 and E5 above were declared before that and are NOT edited, they print DIFFERS
//       for Chromium and that is the finding.) In every engine with the API, `busy:dropped` fires `unhandledrejection` at least once, every event names T1.ready, and `busy:ready`
//       (a handler on only `ready`) fires none. E7 was declared before any `busy` row existed.
// E1 and E2 (one transition fulfils everything; two transitions 1500 ms apart skip nothing) are controls C5 and C6 below.
//
// CONTROLS (Rule 90): every one must fire in every engine. An engine with a control that did not fire is NOT READ (its rows stay in the JSON artifact for diagnosis) and the run is INVALID
// (exit 2); the other engines' rows are still judged, because a control failing in Firefox says nothing about WebKit's instruments. C1 to C4 are about the instruments and apply to every
// engine; C5 to C8 need the engine to have `document.startViewTransition`.
//   C0 every case reached its done marker (a row that did not has no record, and nothing else is computed for that engine).
//   C1 a quiet page: the page and Playwright see nothing.            C2 an uncaught throw: the page's `error` listener sees it.
//   C3 an unhandled rejection: the page's `unhandledrejection` listener sees it.     C4 attribution: a stand-in T1 whose `ready` rejects with no handler is named `T1.ready`.
//   C5 one transition: all three promises fulfil, nothing uncaught, one callback ran.
//   C6 two transitions 1500 ms apart: T1 finished BEFORE the second call, all six promises fulfil, nothing uncaught, two callbacks ran.
//   C7 every two-call case ran both update callbacks.
//   C8 a handler on every promise at gap0, gap200 and busy: `unhandledrejection` does not fire (a handled rejection must not reach the listener).
// Coverage is printed in the result line (Rule 91): runs, engines asked, engines read, engines with the API among them, controls fired, each engine's version.
import http from 'node:http';
import fs from 'node:fs';
import process from 'node:process';
import { chromium, firefox, webkit } from 'playwright';

const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const OUT = flag('--json-out');
const FROM_ROWS = flag('--from-rows');
const ENGINE_NAMES = (process.env.ENGINES || 'webkit,chromium,firefox').split(',').map((s) => s.trim()).filter(Boolean);
const LAUNCHERS = { webkit, chromium, firefox };
const PROMISES = ['ready', 'finished', 'updateCallbackDone'];
const GAP_MS = { gap0: 0, gap200: 200, gap1500: 1500 };
const SETTLE_MS = 1500;
const DROPPED_MESSAGE = 'Old view transition aborted by new view transition.';

const CASES = [
  { id: 'quiet', kind: 'quiet' },
  { id: 'control-uncaught-throw', kind: 'throw' },
  { id: 'control-unhandled-rejection', kind: 'reject' },
  { id: 'control-attribution', kind: 'attribution' },
  { id: 'single:dropped', kind: 'vt', calls: 1, gap: 0, handlers: 'dropped' },
  { id: 'single:all', kind: 'vt', calls: 1, gap: 0, handlers: 'all' },
  ...['gap0', 'gap200'].flatMap((g) => ['dropped', 'all', ...PROMISES].map((h) => ({ id: `${g}:${h}`, kind: 'vt', calls: 2, gap: GAP_MS[g], handlers: h }))),
  ...['dropped', 'all', ...PROMISES].map((h) => ({ id: `busy:${h}`, kind: 'vt', calls: 2, gap: 100, busyMs: 300, handlers: h })),
  { id: 'gap1500:dropped', kind: 'vt', calls: 2, gap: GAP_MS.gap1500, handlers: 'dropped' },
  { id: 'gap1500:all', kind: 'vt', calls: 2, gap: GAP_MS.gap1500, handlers: 'all' },
];

// Installed before any page script: what the PAGE sees of an uncaught error, and, for an unhandled rejection, which transition promise it came from.
const LISTENERS = `
  window.__uncaught = [];
  addEventListener('error', function (e) { window.__uncaught.push({ kind: 'error', message: String(e.message) }); });
  addEventListener('unhandledrejection', function (e) {
    var named = [];
    [['T1', window.__t1], ['T2', window.__t2]].forEach(function (pair) {
      var t = pair[1];
      if (!t) return;
      ['ready', 'finished', 'updateCallbackDone'].forEach(function (pn) { if (e.promise === t[pn]) named.push(pair[0] + '.' + pn); });
    });
    var r = e.reason;
    window.__uncaught.push({ kind: 'unhandledrejection', name: r && r.name ? String(r.name) : null, message: String((r && r.message) || r), promise: named.length ? named.join(',') : null });
  });
`;

// The page's own call, reproduced: a callback that changes the DOM synchronously, the returned object held only in a variable the listener can read.
const PAGE_RUN = `
(async function () {
  var spec = window.__spec;
  var sleep = function (ms) { return new Promise(function (res) { setTimeout(res, ms); }); };
  window.__features = { startViewTransition: typeof document.startViewTransition, visibility: document.visibilityState };
  window.__states = {};
  window.__callAt = {};
  window.__callbacks = 0;
  var t0 = performance.now();
  var at = function () { return Math.round(performance.now() - t0); };
  if (spec.kind === 'throw') { setTimeout(function () { throw new Error('control-uncaught-throw'); }, 0); await sleep(80); }
  else if (spec.kind === 'reject') { Promise.reject(new Error('control-unhandled-rejection')); await sleep(80); }
  else if (spec.kind === 'attribution') { window.__t1 = { ready: Promise.reject(new Error('control-attribution')) }; await sleep(80); }
  else if (spec.kind === 'vt' && typeof document.startViewTransition === 'function') {
    var attach = function (tn, t, which) {
      ['ready', 'finished', 'updateCallbackDone'].forEach(function (pn) {
        if (which !== 'all' && which !== pn) return;
        t[pn].then(
          function () { window.__states[tn + '.' + pn] = { state: 'fulfilled', atMs: at() }; },
          function (e) { window.__states[tn + '.' + pn] = { state: 'rejected', name: e && e.name ? String(e.name) : null, message: String((e && e.message) || e), atMs: at() }; });
      });
    };
    var call = function (n) {
      window.__callAt['T' + n] = at();
      var t = document.startViewTransition(function () {
        window.__callbacks += 1; document.body.setAttribute('data-n', String(n));
        if (n === 1 && spec.busyMs) { var end = performance.now() + spec.busyMs; while (performance.now() < end) { /* hold the main thread: queued timers run after it */ } }
      });
      window['__t' + n] = t;
      if (spec.handlers !== 'dropped') attach('T' + n, t, spec.handlers);
    };
    call(1);
    if (spec.calls === 2 && spec.busyMs) { setTimeout(function () { call(2); }, spec.gap); await sleep(spec.gap + spec.busyMs + spec.settleMs); }
    else { if (spec.calls === 2) { if (spec.gap > 0) await sleep(spec.gap); call(2); } await sleep(spec.settleMs); }
  }
  window.__done = true;
})();`;

const pageHtml = (spec) => `<!doctype html><meta charset="utf-8"><title>${spec.id}</title>
<style>body{margin:0;font:16px sans-serif;background:#101418;color:#e8edf2}main{padding:24px}.card{margin:12px 0;padding:16px;border-radius:8px;background:#1b2229}</style>
<script>window.__spec = ${JSON.stringify(spec)};${LISTENERS}</script>
<main><h1>view transition probe</h1>${'<div class="card">game card</div>'.repeat(12)}</main>
<script>${PAGE_RUN}</script>`;

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

async function launch(name) {
  const exec = name === 'chromium' ? process.env.PW_CHROMIUM_EXECUTABLE : undefined;
  return LAUNCHERS[name].launch(exec ? { executablePath: exec, args: ['--no-sandbox'] } : {});
}

function recorders(page) {
  const rec = { pageerrors: [], consoles: [] };
  page.on('pageerror', (e) => rec.pageerrors.push({ name: String(e.name), message: String(e.message).slice(0, 260) }));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') rec.consoles.push({ type: m.type(), text: m.text().slice(0, 260) }); });
  return rec;
}

async function measure(engines) {
  const server = http.createServer((req, res) => {
    const id = decodeURIComponent((req.url || '').replace(/^\/case\//, ''));
    const spec = CASES.find((c) => c.id === id);
    if (!spec) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(pageHtml({ ...spec, settleMs: SETTLE_MS }));
  });
  const port = await listen(server);
  const rows = {};
  const failedToRun = [];
  const versions = {};
  for (const engine of engines) {
    let browser;
    try { browser = await launch(engine); } catch (e) { failedToRun.push({ engine, error: String(e.message).split('\n')[0] }); continue; }
    versions[engine] = browser.version();
    rows[engine] = {};
    for (const spec of CASES) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      const rec = recorders(page);
      let reached = true;
      try {
        await page.goto(`http://127.0.0.1:${port}/case/${encodeURIComponent(spec.id)}`);
        await page.waitForFunction(() => window.__done === true, null, { timeout: 30000 });
        await page.waitForTimeout(300); // a late `unhandledrejection` is dispatched after the page's own timers
      } catch (e) { reached = false; rec.error = String(e.message).split('\n')[0]; }
      const inPage = reached ? await page.evaluate(() => ({ features: window.__features, states: window.__states, callAt: window.__callAt, callbacks: window.__callbacks, uncaught: window.__uncaught })) : null;
      rows[engine][spec.id] = { reached, ...rec, inPage };
      await ctx.close();
    }
    await browser.close();
  }
  server.close();
  return { rows, failedToRun, versions };
}

// ---- the verdict: pure functions of the rows, so the mutation proof can feed them rows no sandbox engine produces ----
const rejections = (r) => r.inPage.uncaught.filter((u) => u.kind === 'unhandledrejection');
const stateOf = (r, tn, pn) => { const s = r.inPage.states[`${tn}.${pn}`]; return s === undefined ? null : s; };
const fulfilled = (r, tn, pn) => { const s = stateOf(r, tn, pn); return s !== null && s.state === 'fulfilled'; };
const apiPresent = (rows, e) => rows[e]['quiet'].inPage.features.startViewTransition === 'function';
const TWO_CALL_IDS = CASES.filter((c) => c.kind === 'vt' && c.calls === 2).map((c) => c.id);

function judge(rows, engines) {
  const controls = [];
  const C = (engine, id, ok) => controls.push({ engine, id, ok });
  // C0: a row that never reached its done marker has no `inPage` record, so nothing else is computed for that engine (its rows are not read) and the other engines are judged alone.
  const reachedBy = (e) => CASES.every((c) => rows[e][c.id].reached);
  for (const e of engines) C(e, `C0 every case reached its done marker (${CASES.length} cases)`, CASES.every((c) => rows[e][c.id].reached));
  const readable = engines.filter(reachedBy);
  for (const e of readable) {
    const q = rows[e]['quiet'];
    C(e, 'C1 quiet page: the page and Playwright see nothing', q.pageerrors.length === 0 && q.inPage.uncaught.length === 0);
    const t = rows[e]['control-uncaught-throw'];
    C(e, 'C2 uncaught throw: the page sees an `error` event', t.inPage.uncaught.some((u) => u.kind === 'error'));
    const r = rows[e]['control-unhandled-rejection'];
    C(e, 'C3 unhandled rejection: the page sees an `unhandledrejection` event', rejections(r).length >= 1);
    const a = rows[e]['control-attribution'];
    C(e, 'C4 attribution: a stand-in T1 whose `ready` rejects is named T1.ready', rejections(a).some((u) => u.promise === 'T1.ready'));
    if (!apiPresent(rows, e)) continue;
    const s = rows[e]['single:all'];
    C(e, 'C5 one transition: three promises fulfil, nothing uncaught, one callback ran', PROMISES.every((p) => fulfilled(s, 'T1', p)) && s.inPage.uncaught.length === 0 && s.inPage.callbacks === 1);
    const n = rows[e]['gap1500:all'];
    const t1Done = stateOf(n, 'T1', 'finished');
    C(e, 'C6 two transitions 1500 ms apart: T1 finished before the second call, six promises fulfil, nothing uncaught, two callbacks ran',
      t1Done !== null && t1Done.atMs < n.inPage.callAt.T2 && ['T1', 'T2'].every((tn) => PROMISES.every((p) => fulfilled(n, tn, p))) && n.inPage.uncaught.length === 0 && n.inPage.callbacks === 2);
    C(e, `C7 both update callbacks ran in every two-call case (${TWO_CALL_IDS.length} cases)`, TWO_CALL_IDS.every((id) => rows[e][id].inPage.callbacks === 2));
    for (const g of ['gap0', 'gap200', 'busy']) {
      const h = rows[e][`${g}:all`];
      C(e, `C8 ${g}, a handler on every promise: no \`unhandledrejection\``, rejections(h).length === 0);
    }
  }
  // An engine's rows are judged only when every one of ITS controls fired: a control that did not fire in Firefox says nothing about WebKit's instruments.
  const engineOk = (e) => controls.filter((c) => c.engine === e).every((c) => c.ok);
  const measured = readable.filter((e) => engineOk(e) && apiPresent(rows, e));
  const expectations = [];
  const X = (id, text, ok, detail) => expectations.push({ id, text, ok, detail });
  const abortOnReady = measured.filter((e) => ['gap0', 'gap200'].every((g) => {
    const h = rows[e][`${g}:all`];
    const rd = stateOf(h, 'T1', 'ready');
    return rd !== null && rd.state === 'rejected' && rd.name === 'AbortError' && PROMISES.every((p) => fulfilled(h, 'T2', p));
  }));
  X('E3', 'in at least one engine T1.ready rejects with AbortError at gap0 and gap200 and T2 fulfils', measured.length === 0 ? null : abortOnReady.length >= 1, `engines that do: ${abortOnReady.join(', ') || 'none'}`);
  if (measured.includes('webkit')) {
    const evs = ['gap0', 'gap200'].map((g) => rejections(rows.webkit[`${g}:dropped`]));
    X('E4', `WebKit, dropped: the event reads "${DROPPED_MESSAGE}" and names T1.ready, at gap0 and gap200`, evs.every((l) => l.length >= 1 && l.some((u) => u.message === DROPPED_MESSAGE && u.promise === 'T1.ready')), `events at gap0 and gap200: ${evs.map((l) => l.length).join(' and ')}`);
  } else X('E4', 'WebKit, dropped: the event names T1.ready', null, 'WebKit was not measured in this run');
  if (measured.includes('chromium')) {
    const evs = ['gap0', 'gap200'].map((g) => rejections(rows.chromium[`${g}:dropped`]));
    X('E5', 'Chromium, dropped: `unhandledrejection` never fires at gap0 or gap200', evs.every((l) => l.length === 0), `events at gap0 and gap200: ${evs.map((l) => l.length).join(' and ')}`);
  } else X('E5', 'Chromium, dropped: `unhandledrejection` never fires', null, 'Chromium was not measured in this run');
  const firing = measured.filter((e) => ['gap0', 'gap200'].some((g) => rejections(rows[e][`${g}:dropped`]).length >= 1));
  const e6 = firing.map((e) => {
    const named = new Set(['gap0', 'gap200'].flatMap((g) => rejections(rows[e][`${g}:dropped`])).map((u) => u.promise));
    const promises = [...named].filter((n) => n !== null).map((n) => n.split('.')[1]);
    const unnamed = named.has(null);
    const suppressed = promises.length > 0 && !unnamed && promises.every((p) => ['gap0', 'gap200'].every((g) => rejections(rows[e][`${g}:${p}`]).length === 0));
    return { engine: e, named: [...named], suppressed };
  });
  X('E6', 'where a dropped row fires, a handler on ONLY the promise the events name leaves none', e6.length === 0 ? null : e6.every((x) => x.suppressed),
    e6.length === 0 ? 'no engine fired in the dropped rows, so the premise has nothing to test' : e6.map((x) => `${x.engine}: names ${x.named.join(',')}, ${x.suppressed ? 'one handler suffices' : 'ONE HANDLER DOES NOT SUFFICE'}`).join('; '));
  const e7 = measured.map((e) => {
    const d = rejections(rows[e]['busy:dropped']);
    return { engine: e, events: d.length, allNameReady: d.every((u) => u.promise === 'T1.ready'), readyOnlyLeft: rejections(rows[e]['busy:ready']).length };
  });
  X('E7', 'busy, dropped: every engine fires and every event names T1.ready; a handler on only `ready` leaves none', e7.length === 0 ? null : e7.every((x) => x.events >= 1 && x.allNameReady && x.readyOnlyLeft === 0),
    e7.length === 0 ? 'no engine with the API was measured' : e7.map((x) => `${x.engine}: ${x.events} event(s), ${x.allNameReady ? 'all name T1.ready' : 'NOT ALL name T1.ready'}, ${x.readyOnlyLeft} left with a handler on only ready`).join('; '));
  return { controls, expectations, measured, readable };
}

function printRows(rows, engines) {
  for (const e of engines) {
    if (!apiPresent(rows, e)) { console.log(`  [${e}] no document.startViewTransition: the page's feature test takes the plain doRender() branch here, so nothing can reject`); continue; }
    console.log(`  [${e}] (visibility ${rows[e]['quiet'].inPage.features.visibility})`);
    for (const g of ['single', 'gap0', 'gap200', 'busy', 'gap1500']) {
      const d = rows[e][`${g}:dropped`];
      const evs = rejections(d);
      console.log(`    ${g}:dropped   unhandledrejection x${evs.length}${evs.map((u) => ` [${u.name} | ${u.message} | names ${u.promise}]`).join('')}; pageerror x${d.pageerrors.length}`);
      const h = rows[e][`${g}:all`];
      const cells = ['T1', 'T2'].flatMap((tn) => PROMISES.map((p) => { const s = stateOf(h, tn, p); return s === null ? null : `${tn}.${p} ${s.state}${s.state === 'rejected' ? ` ${s.name} "${s.message}"` : ''} @${s.atMs}ms`; })).filter((c) => c !== null);
      console.log(`    ${g}:all       calls at ${JSON.stringify(h.inPage.callAt)}; ${cells.join('; ')}`);
      if (g === 'gap0' || g === 'gap200' || g === 'busy') console.log(`    ${g}:only-X   unhandledrejection with a handler on only ready ${rejections(rows[e][`${g}:ready`]).length}, finished ${rejections(rows[e][`${g}:finished`]).length}, updateCallbackDone ${rejections(rows[e][`${g}:updateCallbackDone`]).length}`);
    }
  }
}

let rows;
let engines;
let failedToRun = [];
let versions = {};
let source;
if (FROM_ROWS) {
  const given = JSON.parse(fs.readFileSync(FROM_ROWS, 'utf8'));
  rows = given.rows;
  engines = given.engines;
  versions = given.versions === undefined ? {} : given.versions;
  source = `rows read from ${FROM_ROWS}: no browser ran`;
} else {
  const asked = ENGINE_NAMES.filter((n) => LAUNCHERS[n]);
  if (!asked.length) { console.log(`ABORT: no known engine in ENGINES=${process.env.ENGINES}`); process.exit(2); }
  const m = await measure(asked);
  rows = m.rows;
  failedToRun = m.failedToRun;
  versions = m.versions;
  engines = asked.filter((n) => rows[n] !== undefined);
  source = 'loopback pages, driven by Playwright';
}

const { controls, expectations, measured, readable } = judge(rows, engines);
const engineOk = (e) => controls.filter((c) => c.engine === e).every((c) => c.ok);
const validEngines = readable.filter(engineOk);
const pwVersion = (() => { try { return JSON.parse(fs.readFileSync('node_modules/playwright/package.json', 'utf8')).version; } catch { return 'version not read'; } })();
console.log(`engines: ${engines.map((e) => (versions[e] === undefined ? e : `${e} ${versions[e]}`)).join(', ')}  (playwright ${pwVersion})${failedToRun.length ? `; DID NOT LAUNCH: ${failedToRun.map((f) => `${f.engine} (${f.error})`).join(', ')}` : ''}`);
console.log('\nCONTROLS (each must fire, or the run is INVALID):');
controls.forEach((c) => console.log(`  ${c.ok ? 'fired       ' : 'DID NOT FIRE'}  [${c.engine}] ${c.id}`));
console.log('\nROWS (what each page saw; `names` is the transition promise the event came from, by identity; only engines whose every control fired are printed):');
printRows(rows, validEngines);
engines.filter((e) => !validEngines.includes(e)).forEach((e) => {
  if (!readable.includes(e)) CASES.filter((c) => !rows[e][c.id].reached).forEach((c) => console.log(`  [${e}] ${c.id}: NOT REACHED (${rows[e][c.id].error})`));
  else console.log(`  [${e}] a control did not fire, so this engine's rows are not read (they are in the JSON artifact for diagnosis)`);
});
console.log('\nEXPECTATIONS (declared 2026-12-08 before the first run; a difference is a finding, not a failure):');
expectations.forEach((x) => console.log(`  ${x.ok === null ? 'not tested  ' : x.ok ? 'as declared ' : 'DIFFERS     '}  ${x.id} ${x.text}\n                  ${x.detail}`));
const fired = controls.filter((c) => c.ok).length;
const valid = engines.every(engineOk) && failedToRun.length === 0;
const runs = engines.reduce((n, e) => n + Object.keys(rows[e]).length, 0);
const line = `coverage: ${runs} loopback runs (${CASES.length} cases x ${engines.length} engines: ${engines.join(', ')}); engines read ${validEngines.length} of ${engines.length}${validEngines.length ? ` (${validEngines.join(', ')})` : ''}; startViewTransition present in ${measured.length} of those${measured.length ? ` (${measured.join(', ')})` : ''}; engines that did not launch ${failedToRun.length}; controls fired ${fired} of ${controls.length}`;
console.log(`\n${line}`);
console.log(valid ? 'VALID: every control fired in every engine' : `INVALID: ${engines.filter((e) => !engineOk(e)).concat(failedToRun.map((f) => f.engine)).join(', ')} did not pass every control or did not launch, and its rows are not read; engines read: ${validEngines.length ? validEngines.join(', ') : 'none'}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: new Date().toISOString().slice(0, 10), method: source, coverage: line, valid, versions, controls, expectations, failedToRun, rows }, null, 1)}\n`);
process.exit(valid ? 0 : 2);
