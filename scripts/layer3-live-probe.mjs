// scripts/layer3-live-probe.mjs: what the deployed page does that the Layer 1 and Layer 3 suites need to know before they are rewritten.
//
// Why: docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Tasks 2, 3 and 5. The 17 BASE_URL tests of viewport_smoke.js, F05, F06, F14, F21
// of field_browser.test.js, and the console and network assertions F03 and F10 all make claims about the DEPLOYED page. A sandbox cannot reach
// the deployed page, so this runs on a runner (.github/workflows/layer-suites-probe.yml) and writes what it saw, in JSON, to outbox/.
//
// Three probes (dom and attribution: one browser launch each; requests: no browser). All OBSERVE; none asserts anything about the app.
//   dom          Per viewport (the five of the 17 tests, 414 portrait at DPR 1 and at DPR 3): the facts each assertion reads. Phone tier,
//                game-card count and padding, drama-line / venue-line / venue-badge counts, the .games-list columns, the ambient panel, the
//                WHOLE FIELD toggle before and after a click, overflow, the arbitrage bar's markup, stream chips, and whether the page's
//                own functions are page globals (they are not, in a module bundle: F05, F06, F14 and F21 depend on that).
//   attribution  F03 and F10 as written, three times each, with the URL the existing assertions drop: every console error WITH the
//                resource URL the browser attached, every non-2xx response (status, URL, resource type), every failed request.
//   requests     The third-party answers the KNOWN_RESPONSES table rests on, asked of the third party directly from the runner: OpenF1's sessions
//                request as the page sends it and in the other multi-value shape, and GitHub's rate-limit state and the debug panel's exact request.
//
// Its own verdict is coverage only (Rule 91): the last line says how many of the viewport cases and how many attribution loads it completed
// out of how many it was asked for, and the exit code is 2 when a case was cut short. Exit 0 means "it looked at everything", whatever it saw.
//
//   node scripts/layer3-live-probe.mjs --probe dom --json-out outbox/layer3-dom-probe-2026-12-03.json
//   node scripts/layer3-live-probe.mjs --probe attribution --reps 3 --json-out outbox/layer3-attribution-probe-2026-12-03.json
//   node scripts/layer3-live-probe.mjs --probe requests --json-out outbox/layer3-requests-probe-2026-12-04.json
//   node scripts/layer3-live-probe.mjs --self-test
//
//   PROBE_LIVE_URL  the deployed URL (default: the production worker)

import fs from 'node:fs';
import { createRequire } from 'node:module';

const LIVE_URL = process.env.PROBE_LIVE_URL || 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
// The relay's football-data proxy: the path whose requests the dom probe follows from request to outcome (see domCase).
const FD_TRACE = /\/fd\//;

// The viewports of the 17 tests. P3 is measured at DPR 1 (what browser.newPage() gives the tests as written) and at DPR 3
// (what getPhoneCapability() needs for 'phone-large': w >= 414 && dpr >= 3).
export const DOM_CASES = [
  { id: 'P3-dpr1', w: 414, h: 896, dpr: 1 },
  { id: 'P3-dpr3', w: 414, h: 896, dpr: 3 },
  { id: 'L1', w: 667, h: 375, dpr: 1 },
  { id: 'L2', w: 932, h: 430, dpr: 1 },
  { id: 'T2', w: 1180, h: 820, dpr: 1 },
  { id: 'D3', w: 1440, h: 900, dpr: 1 },
  { id: 'default-1280', w: 1280, h: 720, dpr: 1 }, // Playwright's default viewport: what field_browser.test.js runs at
];

// What a console 'Failed to load resource' line means is decided by the URL the browser attached, not the text.
export function hostOf(url) {
  try { return new URL(url).host; } catch { return ''; }
}
export function keyOf(url) {
  try { const u = new URL(url); return u.host + u.pathname; } catch { return String(url).slice(0, 120); }
}

// The headers that say who answered and why (Playwright lowercases names). Bounded: a header value is never copied whole.
export const KEEP_HEADERS = ['content-type', 'x-relay-error', 'x-field-source', 'x-source', 'x-ratelimit-remaining', 'retry-after',
  'x-ratelimit-limit', 'x-ratelimit-used', 'x-ratelimit-reset', 'x-ratelimit-resource',
  'access-control-allow-origin', 'cf-cache-status', 'x-field-proxy']; // the last three: whether a cross-origin page could READ this answer, and whether the edge cache served it
export function pickHeaders(h) {
  const out = {};
  for (const k of KEEP_HEADERS) if (Object.prototype.hasOwnProperty.call(h, k)) out[k] = String(h[k]).slice(0, 120);
  return out;
}

// summarize(loads) -> rows: one per (kind, status-or-error, host+path), with how many loads (of loads.length) showed it.
// loads: [{ variant, rep, console: [{ text, url }], responses: [{ status, url, type, body?, headers? }], failed: [{ url, error }] }]
// A response row carries the FIRST sample's body (a bounded prefix) and selected headers: what a 404, a 403 or a 502 SAYS is the evidence
// that separates a documented answer from a fault (null when the load recorded none, e.g. an artifact from before this field existed).
export function summarize(loads) {
  const map = new Map();
  const add = (kind, what, url, variant, rep, sample) => {
    const k = `${variant}|${kind}|${what}|${keyOf(url)}`;
    const row = map.get(k) || {
      variant, kind, what, key: keyOf(url), host: hostOf(url), loads: new Set(), count: 0, sampleUrl: url,
      sampleBody: sample !== undefined && typeof sample.body === 'string' ? sample.body : null,
      sampleHeaders: sample !== undefined && sample.headers !== undefined ? sample.headers : null,
    };
    row.loads.add(rep);
    row.count += 1;
    map.set(k, row);
  };
  for (const l of loads) {
    for (const r of l.responses) add('response', String(r.status), r.url, l.variant, l.rep, r);
    for (const f of l.failed) add('requestfailed', f.error || 'unknown', f.url, l.variant, l.rep);
    for (const c of l.console) add('console', c.url ? 'resource' : 'text', c.url || c.text.slice(0, 100), l.variant, l.rep);
  }
  const reps = (v) => new Set(loads.filter((l) => l.variant === v).map((l) => l.rep)).size;
  return [...map.values()]
    .map((r) => ({ variant: r.variant, kind: r.kind, what: r.what, key: r.key, host: r.host, sampleUrl: r.sampleUrl, sampleBody: r.sampleBody, sampleHeaders: r.sampleHeaders, count: r.count, loadsSeen: r.loads.size, loadsTotal: reps(r.variant) }))
    .sort((a, b) => (a.variant + a.kind + a.what + a.key).localeCompare(b.variant + b.kind + b.what + b.key));
}

async function loadPlaywright() {
  const require = createRequire(import.meta.url);
  return require('@playwright/test');
}

async function launch() {
  const { chromium } = await loadPlaywright();
  const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  return chromium.launch(exe ? { executablePath: exe } : {});
}

// The DevTools-protocol capture of the /fd/ requests (scripts/layer3-cdp-capture.mjs): what Chromium says about each one, which Playwright's events cannot (a blocked read emits no
// 'response' and its 'requestfailed' says only ERR_FAILED). Attached BEFORE navigation. Imported when first needed, not at the top of the file: the --self-test mutation harness
// (outbox/layer3-live-probe-selftest-mutation-2026-12-04.mjs) copies THIS file alone into a temp directory, where a static import would not resolve.
// Returns the function that ends the capture and hands back { rows, coverage, raw }.
async function startFdCapture(ctx, page, t0) {
  const mod = await import('./layer3-cdp-capture.mjs');
  const cap = await mod.attachCapture(ctx, page, { match: FD_TRACE, t0, max: 80 });
  return async () => {
    const summary = cap.summary();
    await cap.detach();
    return { rows: summary.rows, coverage: mod.cdpCoverage(summary), raw: cap.router.raw };
  };
}
const oneLine = (e) => String((e && e.message) || e).split('\n')[0].slice(0, 200);

// ── probe: dom ────────────────────────────────────────────────────────────────────────────────────────────────────
async function domCase(browser, c) {
  const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: c.dpr });
  const page = await ctx.newPage();
  const out = { id: c.id, viewport: { w: c.w, h: c.h, dpr: c.dpr }, ok: false };
  // 2026-12-04: what a field error's text cannot say is WHEN and AGAINST WHAT. Run 47238625528 found scores:fetch-fd-soccer "Failed to fetch" in six of the
  // seven loads, and none in the attribution loads, which stop looking sooner. So: every request to FD_TRACE with each outcome and its time since navigation
  // began, every console error line (a blocked cross-origin read logs one with its reason, a failed network request does not), and each field error's own
  // time. F04 reads the list 2 s after the ready sentinel; the facts below are read after the first card and 3 s more.
  const t0 = Date.now();
  const at = () => Date.now() - t0;
  // 2026-12-04, docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md section 2, Task 2a: the protocol's own account of each /fd/ request, next to Playwright's (fdTrace below).
  let finishCapture = null;
  try { finishCapture = await startFdCapture(ctx, page, t0); } catch (e) { out.fdCdpError = oneLine(e); }
  const fdTrace = [];
  const consoleErrors = [];
  let statusLines = 0;
  // 2026-12-04, a defect in THIS capture: the first version kept `consoleErrors.slice(0, 40)`, and the first 40 console errors of a load are the flood of "Failed to load
  // resource: the server responded with a status of N" lines at ~0.4 s (the attribution probe names those by URL). The line this was added to catch, a blocked cross-origin
  // read of /fd/matches at ~4.5 s, was the one cut. Status lines are now counted, and every OTHER console error is kept (bounded at 60).
  const STATUS_LINE = /^Failed to load resource: the server responded with a status of \d+/;
  page.on('request', (r) => { if (FD_TRACE.test(r.url())) fdTrace.push({ ev: 'request', at: at(), url: r.url().slice(0, 200) }); });
  page.on('response', (r) => { if (FD_TRACE.test(r.url())) fdTrace.push({ ev: 'response', at: at(), status: r.status(), url: r.url().slice(0, 200) }); });
  page.on('requestfailed', (r) => { if (FD_TRACE.test(r.url())) fdTrace.push({ ev: 'failed', at: at(), error: (r.failure() && r.failure().errorText) || 'unknown', url: r.url().slice(0, 200) }); });
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text();
    if (STATUS_LINE.test(text)) { statusLines += 1; return; }
    if (consoleErrors.length < 60) consoleErrors.push({ at: at(), text: text.slice(0, 300), url: m.location().url || '' });
  });
  try {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    try { await page.waitForFunction(() => !!window._fieldDataReady, { timeout: 20000 }); out.dataReadyMs = Date.now() - t0; } catch { out.dataReadyMs = null; }
    try { await page.waitForSelector('.game-card', { timeout: 12000 }); out.firstCardMs = Date.now() - t0; } catch { out.firstCardMs = null; }
    await page.waitForTimeout(3000); // the async settle F03 and F14 allow
    out.facts = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const qa = (s) => [...document.querySelectorAll(s)];
      const cs = (el, p) => (el ? getComputedStyle(el)[p] : null);
      const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
      const cards = qa('.game-card');
      const gl = q('.games-list');
      const amb = q('#ambient-panel');
      const tg = q('#wf-toggle');
      const arb = q('#field-arb');
      const dramaLines = qa('.card-drama-line');
      const venueLine = q('.venue-line');
      const chips = qa('.stream-chip');
      return {
        userAgent: navigator.userAgent,
        innerW: window.innerWidth, innerH: window.innerHeight, dpr: window.devicePixelRatio,
        phoneTier: document.body.dataset.phoneTier ?? null,
        bodyClass: document.body.className,
        scrollW: document.body.scrollWidth, docScrollW: document.documentElement.scrollWidth,
        cards: cards.length,
        card0: cards[0] ? { paddingTop: cs(cards[0], 'paddingTop'), w: rect(cards[0]).w } : null,
        card1TopMinusCard0Top: cards.length > 1 ? rect(cards[1]).top - rect(cards[0]).top : null,
        gamesLists: qa('.games-list').length,
        gamesList0: gl ? { display: cs(gl, 'display'), gridTemplateColumns: cs(gl, 'gridTemplateColumns') } : null,
        sportSectionGames: qa('.sport-section-games').length,
        dramaLines: { count: dramaLines.length, withTight: qa('.card-drama-line[data-drama-tight]').length, firstText: dramaLines[0] ? dramaLines[0].textContent.slice(0, 80) : null,
          firstVariants: dramaLines[0] ? { tight: dramaLines[0].dataset.dramaTight || null, mid: dramaLines[0].dataset.dramaMid || null, full: dramaLines[0].dataset.dramaFull || null } : null },
        venueLines: { count: qa('.venue-line').length, firstDisplay: cs(venueLine, 'display'), firstText: venueLine ? venueLine.textContent.slice(0, 60) : null },
        venueBadges: qa('.venue-badge').length,
        ambient: amb ? { display: cs(amb, 'display'), rect: rect(amb) } : null,
        wfToggle: tg ? { text: tg.textContent, display: cs(tg, 'display'), rect: rect(tg), active: tg.classList.contains('wf-active') } : null,
        mainMarginRight: cs(q('#main'), 'marginRight'),
        columnIds: Object.fromEntries(['field-left', 'field-centre', 'field-right', 'whole-field-toggle', 'wf-toggle', 'field-desk-section', 'field-brief', 'night-owl', 'otw-banner', 'field-arb', 'ambient-panel'].map((i) => [i, !!document.getElementById(i)])),
        testSelectors: {
          's:#whole-field-toggle,[id*=whole-field],[data-mode]': qa('#whole-field-toggle, [id*="whole-field"], [data-mode]').length,
          's:#field-left,.field-left,[id*=field-left]': qa('#field-left, .field-left, [id*="field-left"]').length,
          's:#field-centre,.field-centre,[id*=centre]': qa('#field-centre, .field-centre, [id*="centre"]').length,
          's:#field-right,#ambient-panel,[id*=ambient],.ambient-panel': qa('#field-right, #ambient-panel, [id*="ambient"], .ambient-panel').length,
        },
        arb: arb ? {
          display: cs(arb, 'display'), textHead: arb.textContent.replace(/\s+/g, ' ').trim().slice(0, 160),
          rows: arb.querySelectorAll('.arb-row').length, free: arb.querySelectorAll('.arb-free').length,
          freeText: arb.querySelector('.arb-free') ? arb.querySelector('.arb-free').textContent.replace(/\s+/g, ' ').trim().slice(0, 100) : null,
          innerHtmlLen: arb.innerHTML.length,
        } : null,
        freeBadgeEls: { 'free-badge': qa('.free-badge').length, 'chip-free-badge': qa('.chip-free-badge').length },
        chips: { total: chips.length, cardsWithChip: cards.filter((el) => el.querySelector('.stream-chip')).length, firstTexts: chips.slice(0, 6).map((c) => c.textContent.trim().slice(0, 24)) },
        otw: { banner: !!q('#otw-banner'), bannerDisplay: cs(q('#otw-banner'), 'display'), watchBtn: qa('.otw-watch-btn').length },
        fieldErrors: (window._fieldErrors || []).length,
        // what they are (captureFieldError's entry is { fn, err, ts }): F04 asserts the list is empty after 2 s, the probe waits longer
        fieldErrorsDetail: (window._fieldErrors || []).slice(0, 8).map((e) => ({ fn: String(e.fn).slice(0, 80), err: String(e.err).slice(0, 160), atMs: Math.round(e.ts - performance.timeOrigin) })),
        // bare `typeof name`, as the tests write it: an undeclared name reads 'undefined' and does not throw
        pageGlobals: {
          resolveGameBroadcast: typeof resolveGameBroadcast, buildArbitrageReport: typeof buildArbitrageReport, renderArbitrageBar: typeof renderArbitrageBar,
          getPhoneCapability: typeof getPhoneCapability, initPhoneTier: typeof initPhoneTier, allData: typeof allData, espnScores: typeof espnScores, openBottomSheet: typeof openBottomSheet,
        },
        windowDataReady: !!window._fieldDataReady,
      };
    });
    if (c.id === 'D3') {
      // The toggle's behaviour, which Layer 1 cannot see (its page script never runs): click, read, click back.
      const read = () => page.evaluate(() => {
        const amb = document.querySelector('#ambient-panel');
        const r = amb ? amb.getBoundingClientRect() : null;
        const main = document.querySelector('#main');
        const mr = main ? main.getBoundingClientRect() : null;
        return {
          bodyWfMode: document.body.classList.contains('wf-mode'), label: document.querySelector('#wf-toggle')?.textContent ?? null,
          ls: (() => { try { return localStorage.getItem('field_desktop_mode'); } catch { return 'throws'; } })(),
          ambient: amb ? { display: getComputedStyle(amb).display, left: Math.round(r.left), w: Math.round(r.width) } : null,
          mainRight: mr ? Math.round(mr.right) : null,
        };
      });
      // A click that Playwright refuses is a FINDING, not the end of the case. The first line of its error says only "Timeout"; the lines after it
      // (the "Call log") name what Playwright found: not visible, not stable, or "<element> intercepts pointer events". 2026-12-03 run 47231412923's
      // artifact kept only the first line, so it recorded that the click timed out and not why. The log is Playwright's own verdict on whether a
      // user's click would land, so it is recorded whole (16 lines, each cut at 240 characters).
      const tryClick = async () => {
        try { await page.click('#wf-toggle', { timeout: 5000 }); return { ok: true }; }
        catch (e) { return { ok: false, log: String((e && e.message) || e).split('\n').slice(0, 16).map((l) => l.slice(0, 240)) }; }
      };
      out.toggle = { before: await read() };
      out.toggle.click1 = await tryClick();
      await page.waitForTimeout(400);
      out.toggle.afterClick = await read();
      if (!out.toggle.click1.ok) {
        // What the handler does when the click event is dispatched on the element itself, with no hit-testing: separates "the toggle does not work"
        // from "something covers the toggle" (the call log above says which).
        await page.evaluate(() => document.querySelector('#wf-toggle').click());
        await page.waitForTimeout(400);
        out.toggle.afterDispatchedClick = await read();
      }
      out.toggle.click2 = await tryClick();
      await page.waitForTimeout(400);
      out.toggle.afterSecondClick = await read();
    }
    out.ok = true;
  } catch (e) {
    out.error = String(e && e.message || e).split('\n')[0].slice(0, 300);
  } finally {
    out.fdTrace = fdTrace;
    out.consoleErrors = consoleErrors;
    out.statusLines = statusLines;
    if (finishCapture) {
      try { const r = await finishCapture(); out.fdCdp = r.rows; out.fdCdpCoverage = r.coverage; out.fdCdpRaw = r.raw; } catch (e) { out.fdCdpError = oneLine(e); }
    }
    await ctx.close();
  }
  return out;
}

async function probeDom() {
  const browser = await launch();
  const cases = [];
  for (const c of DOM_CASES) cases.push(await domCase(browser, c));
  await browser.close();
  const done = cases.filter((c) => c.ok).length;
  const { cdpRollup } = await import('./layer3-cdp-capture.mjs');
  const roll = cdpRollup(cases);
  return {
    probe: 'layer3-dom-probe', liveUrl: LIVE_URL, cases, cdp: roll.line,
    coverage: `coverage: ${done} of ${DOM_CASES.length} viewport cases completed (${cases.filter((c) => !c.ok).map((c) => c.id).join(', ') || 'none cut short'}); ${roll.line}`,
    complete: done === DOM_CASES.length && roll.complete,
  };
}

// ── probe: attribution ────────────────────────────────────────────────────────────────────────────────────────────
// What each test waits after the ready sentinel: F02 awaitReady(page, 4000), F03 3000, F10 500 (the /fd/ request goes out about 3 s after it, so F02 and F03 can see it and F10 cannot).
// 2026-12-04: f02 joined the variants; the /fd/matches failure the suite may now be red on is F02's to see.
const BUFFER_MS = { f02: 4000, f03: 3000, f10: 500 };
export const ATTRIBUTION_VARIANTS = Object.keys(BUFFER_MS);

async function attributionLoad(browser, variant, rep) {
  const ctx = await browser.newContext(); // fresh storage, no service worker: a first visit, like each Playwright test
  const page = await ctx.newPage();
  const load = { variant, rep, ok: false, console: [], responses: [], failed: [] };
  const t0 = Date.now();
  let finishCapture = null;
  try { finishCapture = await startFdCapture(ctx, page, t0); } catch (e) { load.fdCdpError = oneLine(e); }
  page.on('console', (m) => { if (m.type() === 'error') load.console.push({ text: m.text().slice(0, 300), url: m.location().url || '' }); });
  const reads = []; // body reads in flight: awaited before the context closes, or the body is gone
  page.on('response', (r) => {
    const status = r.status();
    if (status >= 200 && status < 300) return;
    const row = { status, url: r.url(), type: r.request().resourceType(), body: null, headers: pickHeaders(r.headers()) };
    load.responses.push(row);
    reads.push(r.text().then(
      (t) => { row.body = t.slice(0, 240); },
      (e) => { row.body = `(unavailable: ${String((e && e.message) || e).split('\n')[0].slice(0, 80)})`; },
    ));
  });
  page.on('requestfailed', (r) => load.failed.push({ url: r.url(), error: (r.failure() && r.failure().errorText) || 'unknown' }));
  try {
    await page.goto(variant === 'f10' ? `${LIVE_URL}?debug=1` : LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => !!window._fieldDataReady, { timeout: 20000 });
    load.dataReadyMs = Date.now() - t0;
    await page.waitForTimeout(BUFFER_MS[variant]); // the buffer the test of that name uses
    load.ok = true;
  } catch (e) {
    load.error = String(e && e.message || e).split('\n')[0].slice(0, 300);
  } finally {
    await Promise.allSettled(reads);
    if (finishCapture) {
      try { const r = await finishCapture(); load.fdCdp = r.rows; load.fdCdpCoverage = r.coverage; load.fdCdpRaw = r.raw; } catch (e) { load.fdCdpError = oneLine(e); }
    }
    await ctx.close();
  }
  return load;
}

async function probeAttribution(reps) {
  const browser = await launch();
  const loads = [];
  for (let rep = 1; rep <= reps; rep++) for (const variant of ATTRIBUTION_VARIANTS) loads.push(await attributionLoad(browser, variant, rep));
  await browser.close();
  const done = loads.filter((l) => l.ok).length;
  const asked = reps * ATTRIBUTION_VARIANTS.length;
  const { cdpRollup } = await import('./layer3-cdp-capture.mjs');
  const roll = cdpRollup(loads);
  return {
    probe: 'layer3-attribution-probe', liveUrl: LIVE_URL, reps, loads, cdp: roll.line,
    summary: summarize(loads),
    coverage: `coverage: ${done} of ${asked} page loads completed (${reps} each of ${ATTRIBUTION_VARIANTS.join(', ')} asked for); ${roll.line}`,
    complete: done === asked && roll.complete,
  };
}

// What a JSON body is made of, without keeping the body: whether a field the client reads exists on the first row, and how a list of sessions is ordered. 2026-12-04: the OpenF1
// client takes sessions[sessions.length - 1] and the MLS client reads m.home_club.opta_id, and a 240-character body prefix can say neither (the first row's date is not the last's;
// the keys of a row are cut off). Pure, so the self-test and the mutants reach it. Returns null for a body that is not JSON.
export function bodyShape(text) {
  let j;
  try { j = JSON.parse(text); } catch { return null; }
  const isObj = j !== null && typeof j === 'object' && !Array.isArray(j);
  const list = Array.isArray(j) ? j : isObj && Array.isArray(j.schedule) ? j.schedule : isObj && Array.isArray(j.matches) ? j.matches : null;
  const out = { top: Array.isArray(j) ? 'array' : isObj ? Object.keys(j).slice(0, 12) : typeof j };
  if (list !== null) {
    out.listLength = list.length;
    const first = list[0];
    if (first !== null && typeof first === 'object') out.firstKeys = Object.keys(first).slice(0, 40);
    const starts = list.map((x) => (x !== null && typeof x === 'object' ? x.date_start : undefined)).filter((v) => typeof v === 'string');
    if (starts.length > 1) {
      out.firstStart = starts[0];
      out.lastStart = starts[starts.length - 1];
      out.startsAscending = starts.every((v, i) => i === 0 || starts[i - 1] <= v);
    }
  }
  return out;
}

// ── probe: requests (direct from the runner, no browser) ─────────────────────────────────────────────────────────────
// 2026-12-04. Two third-party answers that field_browser.test.js's KNOWN_RESPONSES table rests on, asked of the third party itself.
//   OpenF1  The page's sessions request answers 404 {"detail":"No results found."} (6 of 6 loads, run 47238625528). Either that is the vendor's empty
//           result for a valid filter (third-party write-ups say so), or its misleading answer to a filter it does not understand (the maintainer's own
//           words on br-g/openf1 issue 400: "The error returned by OpenF1 is misleading here"). The client sends session_type=Race,Qualifying,Sprint
//           (comma-joined); a repeated parameter is the other shape. The same wide date range with each shape separates the two: a valid filter over
//           a range that holds sessions answers 200 with rows.
//   GitHub  The debug panel's unauthenticated request answered 403 in 3 of 3 f10 loads at 93f708ab and in none at 5e83744d. GitHub documents 403 or 429
//           with x-ratelimit-remaining 0 for a spent allowance (60 per hour per IP, unauthenticated; docs.github.com, read 2026-12-04). GET /rate_limit is
//           free and says what this runner's IP has left; the exact panel request is asked too, with the headers that say why it would be refused.
export function directRequests(now) {
  const OF = 'https://api.openf1.org/v1/sessions';
  const GH = { Accept: 'application/vnd.github+json' };
  const MLS = 'https://stats-api.mlssoccer.com';
  const RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev';
  const ORIGIN = new URL(LIVE_URL).origin;
  const today = now.toISOString().slice(0, 10);
  const usToday = new Date(now.getTime() - 5 * 3600 * 1000).toISOString().slice(0, 10); // the US Eastern calendar day (EST, UTC-5: this runs in December), the date the page asks the MLS route for
  return [
    { id: 'openf1-as-sent', url: `${OF}?date_start>=${today}&session_type=Race,Qualifying,Sprint` },
    { id: 'openf1-comma-wide-range', url: `${OF}?date_start>=2026-01-01&session_type=Race,Qualifying,Sprint` },
    { id: 'openf1-single-wide-range', url: `${OF}?date_start>=2026-01-01&session_type=Race` },
    { id: 'openf1-repeated-wide-range', url: `${OF}?date_start>=2026-01-01&session_type=Race&session_type=Qualifying&session_type=Sprint` },
    { id: 'openf1-repeated-today', url: `${OF}?date_start>=${today}&session_type=Race&session_type=Qualifying&session_type=Sprint` },
    // What a FIX would depend on, declared BEFORE the run. (1) session_key=latest: OpenF1 documents it as the most recent session, so it should answer 200 with ONE row, and a client
    // that asks for it never meets the vendor's empty-result 404 (a bounded window on a day with no session does, and Layer 3 would then be red on every day without a session).
    // Its row's date_start must not be later than now: a "latest" that is a future session is not "the one that has started" and the fix must not read it as that. (2) A correctly formed
    // filter over a window no F1 session can fall in (the last week of December: the 2026 season ended 2026-12-06 by the schedule, the 2027 one starts in March) is the control for the
    // premise "an empty result is the vendor's 404, not a 200 with []": declared 404 {"detail":"No results found."}. A 200 [] would mean the as-sent 404 is not the empty-result 404,
    // and the diagnosis of the comma form needs another look.
    { id: 'openf1-sessions-latest', url: `${OF}?session_key=latest` },
    { id: 'openf1-empty-window-control', url: `${OF}?date_start>=2026-12-20&date_start<=2026-12-31&session_type=Race` },
    { id: 'github-rate-limit', url: 'https://api.github.com/rate_limit', headers: GH },
    { id: 'github-actions-runs', url: 'https://api.github.com/repos/jeffunglesbee-create/jubilant-bassoon/actions/runs?per_page=3', headers: GH },
    // MLS: the page's matches request reaches the relay as /mls/stats/v1/matches?match_date%5Bgte%5D=D&match_date%5Blte%5D=D&include=...&per_page=100 and the
    // relay forwards path and query to stats-api.mlssoccer.com. That host answered 404 {"message":"Endpoint Not Found"} (12 of 12, 3 of 3 loads).
    // Three questions in one: does the forwarded URL fail; does the bare path fail (a dead PATH, not a bad query); does a path the relay also allows
    // answer at all (a host that rejects every request would say the same thing).
    { id: 'mls-matches-as-relayed', url: `${MLS}/v1/matches?match_date%5Bgte%5D=${usToday}&match_date%5Blte%5D=${usToday}&include=home_club_match&include=away_club_match&include=home_club&include=away_club&per_page=100` },
    { id: 'mls-matches-bare', url: `${MLS}/v1/matches` },
    { id: 'mls-competitions-control', url: `${MLS}/competitions` },
    // docs/CC-CMD-2026-07-19-fix-mls-live-endpoint.md orders the client onto /matches/seasons/{id}?match_date=D and checked only the top-level key. The client reads
    // m.home_club.opta_id, m.home_club_match.score, m.is_final, m.period and m.minute_display, and the include= parameters that build home_club* belong to /v1/matches. The 2026
    // season is over, so today's schedule is empty; three past Saturdays are asked, and the row's shape says which of those fields exist (an empty one says nothing, and says so).
    { id: 'mls-season-matches-2026-10-17', url: `${MLS}/matches/seasons/MLS-SEA-0001KA?match_date=2026-10-17` },
    { id: 'mls-season-matches-2026-10-24', url: `${MLS}/matches/seasons/MLS-SEA-0001KA?match_date=2026-10-24` },
    { id: 'mls-season-matches-2026-11-07', url: `${MLS}/matches/seasons/MLS-SEA-0001KA?match_date=2026-11-07` },
    // /fd/matches: the request the page sends about 4.5 s after navigation (fdPrefetchSoccerLive: a plain GET with no custom header, so no preflight). The DOM probe saw it end as
    // requestfailed net::ERR_FAILED with NO response event in 6 of 7 loads (runs 47238625528 and 47240758919) and in 0 of 7 (47240253096). A response the page cannot READ is what a
    // missing Access-Control-Allow-Origin leaves, and relayFetch puts CORS on every response it builds, so the question is what the relay answers a runner asked with the page's
    // own Origin: three times, paced. Declared BEFORE the run, so the reading is not chosen afterwards: three 200s carrying access-control-allow-origin "*" mean the relay's answer
    // is readable from here and the page's failure is not that answer (browser side, or something that changes over time); an answer WITHOUT that header, or none, is the relay's
    // or the platform's own, and the page's failure is real for any visitor.
    { id: 'relay-fd-matches-1', url: `${RELAY}/fd/matches?competitions=PL,BL1&dateFrom=${today}&dateTo=${today}`, headers: { Origin: ORIGIN } },
    { id: 'relay-fd-matches-2', url: `${RELAY}/fd/matches?competitions=PL,BL1&dateFrom=${today}&dateTo=${today}`, headers: { Origin: ORIGIN } },
    { id: 'relay-fd-matches-3', url: `${RELAY}/fd/matches?competitions=PL,BL1&dateFrom=${today}&dateTo=${today}`, headers: { Origin: ORIGIN } },
  ];
}

// 2026-12-04, a defect in THIS probe, found reading its first result (run 47240758919): five OpenF1 requests went out back to back, OpenF1 allows 3 a second, and the fifth, the one
// request that would have told an empty day from a broken filter (openf1-repeated-today), came back 429 {"detail":"Rate limit exceeded. Max 3 requests/second."}. The coverage line
// still read "10 of 10 direct requests answered". A 429 speaks about the ASKER, not about the filter in the URL, so it answers nothing (Rule 91: the coverage must not overstate).
export function answersTheQuestion(status) { return status !== 429; }
export function requestsCoverage(rows, asked) {
  const answered = rows.filter((r) => r.answered).length;
  const refused = rows.filter((r) => r.status === 429).length;
  return {
    coverage: `coverage: ${answered} of ${asked} direct requests answered the question (an HTTP error status is an answer; a 429 is the vendor's rate limit, not one: ${refused} refused)`,
    complete: answered === asked,
  };
}

const PACE_MS = 1100; // OpenF1 allows 3 requests a second; one every 1.1 s stays under it with margin. Each row records sentAtMs, so the spacing is in the artifact, not asserted.

async function probeRequests() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const asked = directRequests(now);
  const rows = [];
  const t0 = Date.now();
  for (const q of asked) {
    if (rows.length > 0) await new Promise((resolve) => setTimeout(resolve, PACE_MS));
    const row = { id: q.id, url: q.url, answered: false, sentAtMs: Date.now() - t0 };
    try {
      const res = await fetch(q.url, { headers: q.headers, signal: AbortSignal.timeout(20000) });
      const text = await res.text();
      let items = null; // the row count when the body is a JSON array, else null (an object or a non-JSON body has none)
      try { const j = JSON.parse(text); if (Array.isArray(j)) items = j.length; } catch { items = null; }
      Object.assign(row, { answered: answersTheQuestion(res.status), status: res.status, headers: pickHeaders(Object.fromEntries(res.headers)), items, shape: bodyShape(text), bodyPrefix: text.slice(0, 240) });
    } catch (e) {
      row.error = String((e && e.message) || e).split('\n')[0].slice(0, 200);
    }
    rows.push(row);
  }
  const { coverage, complete } = requestsCoverage(rows, asked.length);
  return { probe: 'layer3-requests-probe', asOf: today, rows, coverage, complete };
}

// ── self-test (Rule 90): the pure part, against synthetic input ──────────────────────────────────────────────────
function selfTest() {
  let bad = 0; let n = 0;
  const check = (name, ok) => { n += 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) bad += 1; };
  check('keyOf drops the query string and keeps host + path', keyOf('https://r.example/a/b?x=1&y=2') === 'r.example/a/b');
  check('keyOf on a non-URL returns a bounded string, not a throw', keyOf('not a url').length > 0);
  check('hostOf on a non-URL is empty', hostOf('::') === '');
  const loads = [
    { variant: 'f03', rep: 1, console: [{ text: 'Failed to load resource: 502', url: 'https://r.example/x?a=1' }], responses: [{ status: 502, url: 'https://r.example/x?a=1', type: 'fetch' }], failed: [] },
    { variant: 'f03', rep: 2, console: [{ text: 'Failed to load resource: 502', url: 'https://r.example/x?a=2' }], responses: [{ status: 502, url: 'https://r.example/x?a=2', type: 'fetch' }, { status: 404, url: 'https://r.example/y', type: 'fetch' }], failed: [{ url: 'https://t.example/z', error: 'net::ERR_ABORTED' }] },
    { variant: 'f10', rep: 1, console: [{ text: 'plain text error', url: '' }], responses: [{ status: 404, url: 'https://r.example/y', type: 'fetch' }], failed: [] },
  ];
  const rows = summarize(loads);
  const find = (v, kind, what, key) => rows.find((r) => r.variant === v && r.kind === kind && r.what === what && r.key === key);
  const r502 = find('f03', 'response', '502', 'r.example/x');
  check('summarize: the same path with two different queries is one row seen in 2 of 2 f03 loads', r502 && r502.count === 2 && r502.loadsSeen === 2 && r502.loadsTotal === 2);
  const r404 = find('f03', 'response', '404', 'r.example/y');
  check('summarize: a 404 seen in 1 of 2 f03 loads reads 1 of 2', r404 && r404.loadsSeen === 1 && r404.loadsTotal === 2);
  check('summarize: f10 is counted apart from f03 for the same URL', find('f10', 'response', '404', 'r.example/y') && find('f10', 'response', '404', 'r.example/y').loadsTotal === 1);
  check('summarize: a failed request keeps its error text', !!find('f03', 'requestfailed', 'net::ERR_ABORTED', 't.example/z'));
  check('summarize: a console line without a URL is kept as text, not dropped', rows.some((r) => r.variant === 'f10' && r.kind === 'console' && r.what === 'text'));
  // by construction: f03 console (x), f03 502 (x), f03 404 (y), f03 failed (z), f10 console text, f10 404 (y) = 6 rows
  check('summarize: exactly 6 distinct rows for the 3 synthetic loads', rows.length === 6);
  check('summarize: a response recorded without a body reads null, not undefined and not a throw', r502 && r502.sampleBody === null && r502.sampleHeaders === null);
  const bodied = summarize([
    { variant: 'f03', rep: 1, console: [], responses: [{ status: 404, url: 'https://r.example/b?n=1', type: 'fetch', body: 'FIRST', headers: { 'content-type': 'a' } }], failed: [] },
    { variant: 'f03', rep: 2, console: [], responses: [{ status: 404, url: 'https://r.example/b?n=2', type: 'fetch', body: 'SECOND', headers: { 'content-type': 'b' } }], failed: [] },
  ]);
  check('summarize: the FIRST sample\'s body and headers ride with the row, a later sample does not replace them', bodied.length === 1 && bodied[0].sampleBody === 'FIRST' && bodied[0].sampleHeaders['content-type'] === 'a' && bodied[0].count === 2);
  const wide = pickHeaders({ 'content-type': 'application/json', 'x-relay-error': 'e', 'set-cookie': 'secret', authorization: 'Bearer x', 'x-ratelimit-remaining': '0' });
  check('pickHeaders keeps the named headers and drops every other one (no cookie or credential is ever copied)', Object.keys(wide).sort().join(',') === 'content-type,x-ratelimit-remaining,x-relay-error');
  check('pickHeaders bounds a long value to 120 characters', pickHeaders({ 'content-type': 'x'.repeat(500) })['content-type'].length === 120);
  check('answersTheQuestion: 200, 403, 404 and 500 answer; a 429 does not', [200, 403, 404, 500].every((s) => answersTheQuestion(s)) && !answersTheQuestion(429));
  const limited = requestsCoverage([{ answered: true, status: 200 }, { answered: false, status: 429 }], 2);
  check('requestsCoverage: a 429 row is counted as refused and not as answered, and the probe is not complete', limited.coverage.includes('1 of 2 direct requests answered') && limited.coverage.includes('1 refused') && limited.complete === false);
  const whole = requestsCoverage([{ answered: true, status: 404 }, { answered: true, status: 200 }], 2);
  check('requestsCoverage: every request answered, one of them a 404, reads complete with 0 refused', whole.coverage.includes('2 of 2 direct requests answered') && whole.coverage.includes('0 refused') && whole.complete === true);
  const asc = bodyShape(JSON.stringify([{ date_start: '2026-12-05T10:00:00+00:00', k: 1 }, { date_start: '2026-12-06T10:00:00+00:00' }, { date_start: '2027-03-01T10:00:00+00:00' }]));
  check('bodyShape: a session list reads its length, first and last start, and ascending order', asc.top === 'array' && asc.listLength === 3 && asc.firstStart.startsWith('2026-12-05') && asc.lastStart.startsWith('2027-03-01') && asc.startsAscending === true && asc.firstKeys.join() === 'date_start,k');
  const desc = bodyShape(JSON.stringify([{ date_start: '2027-03-01T10:00:00+00:00' }, { date_start: '2026-12-05T10:00:00+00:00' }]));
  check('bodyShape: a list whose starts fall reads startsAscending false', desc.startsAscending === false && desc.firstStart.startsWith('2027-03-01') && desc.lastStart.startsWith('2026-12-05'));
  const sched = bodyShape(JSON.stringify({ schedule: [{ home_club: { opta_id: 1 }, is_final: true }], page: 1 }));
  check('bodyShape: a {schedule:[...]} body reads the list inside it and the keys of its first row', Array.isArray(sched.top) && sched.top.join() === 'schedule,page' && sched.listLength === 1 && sched.firstKeys.join() === 'home_club,is_final' && sched.startsAscending === undefined);
  check('bodyShape: a body that is not JSON reads null, and an empty schedule reads length 0 with no keys', bodyShape('Endpoint Not Found') === null && bodyShape('{"schedule":[]}').listLength === 0 && bodyShape('{"schedule":[]}').firstKeys === undefined);
  console.log(`coverage: self-test ran ${n} checks; ${n - bad} passed, ${bad} failed`);
  process.exit(bad ? 1 : 0);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) return selfTest();
  const arg = (name, dflt) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : dflt; };
  const probe = arg('--probe', null);
  const jsonOut = arg('--json-out', null);
  if (probe !== 'dom' && probe !== 'attribution' && probe !== 'requests') { console.error('usage: --probe dom|attribution|requests [--reps N] [--json-out file] | --self-test'); process.exit(64); }
  const result = probe === 'dom' ? await probeDom() : probe === 'requests' ? await probeRequests() : await probeAttribution(Number(arg('--reps', '3')));
  result.generatedBy = 'scripts/layer3-live-probe.mjs';
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(result, null, 2) + '\n');
  if (probe === 'requests') {
    const verdict = (r) => (r.answered ? String(r.status) : r.status === undefined ? 'NO ANSWER' : `REFUSED ${r.status}`);
    for (const r of result.rows) console.log(`${r.id.padEnd(28)} ${verdict(r).padEnd(11)} t=${String(r.sentAtMs).padStart(6)}ms  items=${r.items ?? '-'}  ${r.error ?? ''}`);
  } else if (probe === 'dom') {
    const { describeCdpRow } = await import('./layer3-cdp-capture.mjs');
    for (const c of result.cases) {
      const f = c.facts || {};
      console.log(`${c.id.padEnd(13)} ${c.ok ? 'ok ' : 'CUT'} cards=${f.cards ?? '-'} tier=${f.phoneTier ?? '-'} drama=${f.dramaLines ? f.dramaLines.count : '-'} venueLine=${f.venueLines ? f.venueLines.count : '-'} chips=${f.chips ? f.chips.total : '-'} arb=${f.arb ? f.arb.display : '-'} ${c.error || ''}`);
      if (c.fdCdpError) console.log(`    fd: CAPTURE NOT ATTACHED: ${c.fdCdpError}`);
      for (const r of c.fdCdp || []) console.log(`    fd: ${describeCdpRow(r)}`);
    }
  } else {
    const { describeCdpRow } = await import('./layer3-cdp-capture.mjs');
    for (const r of result.summary) console.log(`${r.variant} ${r.kind.padEnd(13)} ${r.what.padEnd(16)} ${String(r.loadsSeen)}/${r.loadsTotal} loads  ${r.key}`);
    for (const l of result.loads) {
      console.log(`${l.variant}#${l.rep} ${l.ok ? 'ok ' : 'CUT'} ready@${l.dataReadyMs ?? '-'}ms /fd/ requests: ${Array.isArray(l.fdCdp) ? l.fdCdp.length : 'CAPTURE NOT ATTACHED'} ${l.error || l.fdCdpError || ''}`);
      for (const r of l.fdCdp || []) console.log(`    fd: ${describeCdpRow(r)}`);
    }
  }
  console.log(result.coverage);
  process.exit(result.complete ? 0 : 2);
}

main().catch((e) => { console.error(e); process.exit(1); });
