#!/usr/bin/env node
// What each browser engine reports as a "page error" when the PAGE'S OWN fetch is refused by the CORS check, and what the page itself can see.
//
//   node scripts/engine-pageerror-probe.mjs [--live <url>] [--json-out <path>]       (from the repo root; needs the `playwright` package and the engines' browsers)
//   ENGINES=chromium            the engines to run (default: webkit,chromium)
//   PW_CHROMIUM_EXECUTABLE=...  a Chromium binary to use instead of Playwright's own (the sandbox has /opt/pw-browsers/chromium and adds --no-sandbox)
//
// Why it exists: run 47303446515 (tests/viewport-all.spec.js on a runner, 2026-12-04) failed `#1 page loads without uncaught JS errors` in WebKit at 11 of 11 viewports and in
// Chromium at none, and the one error each time was "/api.openf1.org/v1/sessions?... due to access control checks." The page wraps that fetch in try/catch (field.js,
// fetchOpenF1CurrentSession), so nothing was uncaught. Playwright 1.61.1's WebKit driver turns every console message with level "error" and source "javascript" into a `pageerror`
// (node_modules/playwright-core/lib/coreBundle.js, `_onConsoleMessage`), and `splitErrorMessage` cuts the text at its first ":", which is why the message starts at "/api.openf1.org":
// the engine's console line began "Fetch API cannot load https://api.openf1.org/...". That is a reading of the driver's source. THIS script is the measurement: a loopback page does the
// things below in each engine and records what Playwright's `pageerror` saw and what the page's own `error` and `unhandledrejection` listeners saw.
//
// The cases (each on a fresh page; origin A serves the page, origin B, another port, is the "other origin"):
//   quiet                                 nothing happens.                                        CONTROL: both instruments must stay empty.
//   control-uncaught-throw                a timer throws.                                         CONTROL: both instruments must see it, in every engine.
//   control-unhandled-rejection           a promise rejects with no handler.                      CONTROL: both instruments must see it, in every engine.
//   handled-fetch-no-acao                 try { await fetch(B/noacao) } catch {}: B answers 200 with no Access-Control-Allow-Origin.   FINDING
//   handled-fetch-no-acao-timeout-signal  the same with AbortSignal.timeout(5000), as the page's own call has it.                         FINDING
//   handled-fetch-acao-404                try { await fetch(B/acao404) } catch {}: B answers 404 WITH the header (what the vendor's 404 does in Chromium).   FINDING
// A control that does not fire makes the whole run INVALID (exit 2): an instrument that cannot see a real error says nothing about a refused fetch (Rule 90).
//
// Coverage is printed in the result line (Rule 91): runs, controls, live loads. The live part (--live) loads the deployed page at 390x844 three times per engine and records
// the OpenF1 answers and every page error with its name, message and stack head; the sandbox cannot reach the page, so it runs on a runner only.
import http from 'node:http';
import fs from 'node:fs';
import process from 'node:process';
import { chromium, webkit } from 'playwright';

const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const LIVE = flag('--live');
const OUT = flag('--json-out');
const ENGINE_NAMES = (process.env.ENGINES || 'webkit,chromium').split(',').map((s) => s.trim()).filter(Boolean);
const LAUNCHERS = { webkit, chromium };
const LIVE_LOADS = 3;

// Installed before any page script, in every case and on the live page: what the PAGE sees of an uncaught error.
const LISTENERS = `
  window.__uncaught = [];
  addEventListener('error', function (e) { window.__uncaught.push({ kind: 'error', message: String(e.message) }); });
  addEventListener('unhandledrejection', function (e) { window.__uncaught.push({ kind: 'unhandledrejection', reason: String((e.reason && e.reason.message) || e.reason) }); });
`;

function caseSource(B) {
  return {
    'quiet': 'window.__done = true;',
    'control-uncaught-throw': "setTimeout(function () { throw new Error('control-uncaught-throw'); }, 0); setTimeout(function () { window.__done = true; }, 80);",
    'control-unhandled-rejection': "Promise.reject(new Error('control-unhandled-rejection')); setTimeout(function () { window.__done = true; }, 80);",
    'handled-fetch-no-acao': `try { await fetch('${B}/noacao'); } catch (e) { window.__caught = String(e && e.name); } window.__done = true;`,
    'handled-fetch-no-acao-timeout-signal': `try { await fetch('${B}/noacao', { signal: AbortSignal.timeout(5000) }); } catch (e) { window.__caught = String(e && e.name); } window.__done = true;`,
    'handled-fetch-acao-404': `try { const r = await fetch('${B}/acao404'); window.__status = r.status; await r.json(); } catch (e) { window.__caught = String(e && e.name); } window.__done = true;`,
  };
}
const CONTROL_CASES = ['quiet', 'control-uncaught-throw', 'control-unhandled-rejection'];

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

async function launch(name) {
  const exec = name === 'chromium' ? process.env.PW_CHROMIUM_EXECUTABLE : undefined;
  return LAUNCHERS[name].launch(exec ? { executablePath: exec, args: ['--no-sandbox'] } : {});
}

function recorders(page, openf1Only) {
  const rec = { pageerrors: [], consoles: [], failed: [], openf1: [] };
  page.on('pageerror', (e) => rec.pageerrors.push({ name: String(e.name), message: String(e.message).slice(0, 260), stackHead: String(e.stack || '').split('\n').slice(0, 3).join(' | ').slice(0, 300) }));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') rec.consoles.push({ type: m.type(), text: m.text().slice(0, 260) }); });
  page.on('requestfailed', (r) => { if (!openf1Only || /api\.openf1\.org/.test(r.url())) rec.failed.push({ url: r.url().slice(0, 140), failure: (r.failure() || {}).errorText || null }); });
  page.on('response', (res) => { if (/api\.openf1\.org/.test(res.url())) rec.openf1.push({ url: res.url().slice(0, 140), status: res.status(), acao: res.headers()['access-control-allow-origin'] ?? null }); });
  return rec;
}

async function runLoopback(engines) {
  const B = http.createServer((req, res) => {
    if (req.url === '/noacao') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}'); return; }
    if (req.url === '/acao404') { res.writeHead(404, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end('{"detail":"No results found."}'); return; }
    res.writeHead(404); res.end();
  });
  const portB = await listen(B);
  const SOURCES = caseSource(`http://127.0.0.1:${portB}`);
  const A = http.createServer((req, res) => {
    const name = decodeURIComponent((req.url || '').replace(/^\/case\//, ''));
    if (!SOURCES[name]) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><meta charset="utf-8"><title>${name}</title><script>${LISTENERS}</script><script>(async function () { ${SOURCES[name]} })();</script>`);
  });
  const portA = await listen(A);
  const results = [];
  for (const engine of engines) {
    const browser = await launch(engine);
    for (const name of Object.keys(SOURCES)) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      const rec = recorders(page, false);
      let reached = true;
      try {
        await page.goto(`http://127.0.0.1:${portA}/case/${encodeURIComponent(name)}`);
        await page.waitForFunction(() => window.__done === true, null, { timeout: 15000 });
        await page.waitForTimeout(500);
      } catch (e) { reached = false; rec.error = String(e.message).split('\n')[0]; }
      const inPage = reached ? await page.evaluate(() => ({ uncaught: window.__uncaught, caught: window.__caught ?? null, status: window.__status ?? null })) : { uncaught: [], caught: null, status: null };
      results.push({ engine, case: name, reached, ...rec, inPage });
      await ctx.close();
    }
    await browser.close();
  }
  A.close(); B.close();
  return results;
}

async function runLive(engines, url) {
  const loads = [];
  for (const engine of engines) {
    const browser = await launch(engine);
    for (let i = 1; i <= LIVE_LOADS; i += 1) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
      await ctx.addInitScript(LISTENERS);
      const page = await ctx.newPage();
      const rec = recorders(page, true);
      let reached = true;
      let cardWaitMs = null;
      try {
        await page.goto(`${url}?wpt`);
        await page.waitForFunction(() => !!window._fieldDataReady, null, { timeout: 25000 });
        await page.waitForTimeout(1500);
        const t0 = Date.now();
        try { await page.waitForFunction(() => document.querySelectorAll('.game-card').length > 0, null, { timeout: 12000, polling: 250 }); } catch (e) { if (e.name !== 'TimeoutError') throw e; }
        cardWaitMs = Date.now() - t0;
        await page.waitForTimeout(6000); // the page's 3 s timers (OpenF1 engine start among them) fire inside this
      } catch (e) { reached = false; rec.error = String(e.message).split('\n')[0]; }
      const inPage = await page.evaluate(() => ({ uncaught: window.__uncaught || [] })).catch(() => ({ uncaught: [] }));
      loads.push({ engine, load: i, reached, cardWaitMs, ...rec, inPage });
      await ctx.close();
    }
    await browser.close();
  }
  return loads;
}

const engines = ENGINE_NAMES.filter((n) => LAUNCHERS[n]);
if (!engines.length) { console.log(`ABORT: no known engine in ENGINES=${process.env.ENGINES}`); process.exit(2); }

const results = await runLoopback(engines);
const row = (e, c) => results.find((r) => r.engine === e && r.case === c);
const controls = [];
for (const e of engines) {
  const q = row(e, 'quiet');
  controls.push({ engine: e, id: 'quiet page: pageerror and the page both see nothing', ok: q.reached && q.pageerrors.length === 0 && q.inPage.uncaught.length === 0 });
  const t = row(e, 'control-uncaught-throw');
  controls.push({ engine: e, id: 'uncaught throw: pageerror sees it and the page sees an `error` event', ok: t.reached && t.pageerrors.length >= 1 && t.inPage.uncaught.some((x) => x.kind === 'error') });
  const r = row(e, 'control-unhandled-rejection');
  controls.push({ engine: e, id: 'unhandled rejection: pageerror sees it and the page sees an `unhandledrejection` event', ok: r.reached && r.pageerrors.length >= 1 && r.inPage.uncaught.some((x) => x.kind === 'unhandledrejection') });
}
const findings = [];
for (const e of engines) {
  for (const name of ['handled-fetch-no-acao', 'handled-fetch-no-acao-timeout-signal', 'handled-fetch-acao-404']) {
    const x = row(e, name);
    findings.push({
      engine: e, case: name, reached: x.reached, caughtByThePage: x.inPage.caught, statusSeenByThePage: x.inPage.status,
      pageerrorCount: x.pageerrors.length, pageSeesUncaught: x.inPage.uncaught.length,
      firstPageerror: x.pageerrors[0] ? `${x.pageerrors[0].name} | ${x.pageerrors[0].message}` : null,
      consoleTexts: x.consoles.map((c) => `${c.type}: ${c.text}`), requestsFailed: x.failed,
    });
  }
}
const live = LIVE ? await runLive(engines, LIVE) : null;

const pwVersion = (() => { try { return JSON.parse(fs.readFileSync('node_modules/playwright/package.json', 'utf8')).version; } catch { return 'version not read'; } })();
console.log(`engines: ${engines.join(', ')}  (playwright ${pwVersion})`);
console.log('\nCONTROLS (each must fire, or the run is INVALID):');
controls.forEach((c) => console.log(`  ${c.ok ? 'fired    ' : 'DID NOT FIRE'}  [${c.engine}] ${c.id}`));
console.log('\nFINDINGS (a page that CATCHES the refused fetch; what each instrument saw):');
findings.forEach((f) => {
  console.log(`  [${f.engine}] ${f.case}: page caught=${f.caughtByThePage} status=${f.statusSeenByThePage}; pageerror x${f.pageerrorCount}; page-visible uncaught x${f.pageSeesUncaught}`);
  if (f.firstPageerror) console.log(`      first pageerror: ${f.firstPageerror}`);
  f.consoleTexts.slice(0, 2).forEach((t) => console.log(`      console ${t}`));
  f.requestsFailed.slice(0, 1).forEach((r) => console.log(`      requestfailed ${r.failure} ${r.url}`));
});
if (live) {
  console.log(`\nLIVE PAGE (${LIVE}?wpt at 390x844, ${LIVE_LOADS} loads per engine; the OpenF1 request is the page's own, 3 s after ready):`);
  live.forEach((l) => {
    const answers = l.openf1.map((o) => `${o.status}/acao=${o.acao}`).join(', ') || 'no answer recorded';
    console.log(`  [${l.engine}] load ${l.load}: reached=${l.reached} cardWaitMs=${l.cardWaitMs}; pageerror x${l.pageerrors.length}; page-visible uncaught x${l.inPage.uncaught.length}; openf1 answers: ${answers}; openf1 requestfailed x${l.failed.length}`);
    l.pageerrors.slice(0, 2).forEach((p) => console.log(`      pageerror ${p.name} | ${p.message.slice(0, 160)}`));
    l.failed.slice(0, 1).forEach((r) => console.log(`      requestfailed ${r.failure}`));
  });
}
const fired = controls.filter((c) => c.ok).length;
const valid = fired === controls.length;
const line = `coverage: ${results.length} loopback runs (${Object.keys(caseSource('')).length} cases x ${engines.length} engines: ${engines.join(', ')}); controls fired ${fired} of ${controls.length}; live page loads ${live ? live.length : 0}${live ? '' : ' (not run: no --live)'}`;
console.log(`\n${line}`);
console.log(valid ? 'VALID: every control fired' : 'INVALID: a control did not fire, so no finding above is read');
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: new Date().toISOString().slice(0, 10), method: 'loopback pages and the deployed page, driven by Playwright', coverage: line, valid, controls, findings, results, live }, null, 1)}\n`);
process.exit(valid ? 0 : 2);
