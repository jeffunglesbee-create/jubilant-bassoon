#!/usr/bin/env node
// Browser proof that the boot starts ONE schedule run, on the real page: the page is built by scripts/build-bundle.mjs from the source BEFORE the change (src/legacy/field.js at the
// ref given by --before-ref, default HEAD), from the working tree (AFTER), and from the working tree WITHOUT the snapshot guard (AFTER-NO-GUARD); each is loaded in real Chromium
// several times under three scenarios, and the same numbers are read from every load.
//
//   node outbox/boot-one-run-proof-2026-12-04.mjs [--loads N] [--before-ref <git ref>] [--json-out <path>]     (from the repo root; PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH picks the Chromium)
//
// Verified: 2026-12-04, method: this script, conditions: headless Chromium from the cloud container, the page served from loopback, api.openf1.org answered by a route with the vendor's
// own 404 body ({"detail":"No results found."}) and the allow-origin header, every other host refused (at once, or after a hold: see the scenarios). It says nothing about the deployed
// page or the vendors: the live check is the Layer 3 log after the deploy (F03 prints "known non-2xx: openf1-sessions-comma-query (known-defect) xN" per load). The snapshot
// is seeded with the page's own database name, version and store (field-snapshots v1, snapshots), so a change of that schema shows as the marker never appearing, not as a pass.
//
// An earlier design (a single-flight guard inside fetchSchedule()) was REFUTED by this kind of load: its page still ran twice and sent 2 requests in 3 of 3 loads, because the first run had
// settled (~220 ms) before the second began (~250-290 ms), so nothing was in flight to join. That result is kept as outbox/boot-single-flight-refuted-result-2026-12-04.{txt,json}.
// The design had passed unit-level assertions and a mutation harness of its own (9 mutants and a control, 10 of 10 runs as declared); those files are not committed, because they pin a
// guard that no longer exists. Mutation shows that a check can fail; only a load shows what the page does. The runs-per-load and request counts below are the check that design failed.
//
// SCENARIOS
//   P  first visit: no snapshot, the other hosts refused at once. Counts only.
//   N  returning visit, restore first: a snapshot is stored, the other hosts are held 3 s so the boot run renders at ~1.5 s (its data race times out), IndexedDB at natural speed so
//      the restore settles first. This is the common order on a real device.
//   R  returning visit, restore late: a snapshot is stored, the other hosts refused at once (the boot run renders at ~0.25 s), each snapshot read delayed 1200 ms (SIMULATED: a slow
//      IndexedDB). This forces the order the guard exists for; it says nothing about how often a device is in it.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). "runs" = assignments of window._fieldDataReady (fetchSchedule() assigns it once per run),
// "requests" = api.openf1.org/v1/sessions requests (fetchSchedule() starts the OpenF1 engine once per run). "marker" = the seeded snapshot's <div id="snapshot-marker"> in the DOM;
// "stale over fresh" = a moment when the marker is in the DOM and a run has already rendered.
//   BEFORE (the old wire): 2 runs and 2 requests in every scenario. N: the marker is painted before any run renders and is gone at the end; the strip shows, goes Live, then hides.
//          R: the first run renders at ~0.25 s, the restore paints the marker at ~1.2 s over it (STALE OVER FRESH), the kick's second run renders at ~1.45 s and removes it: marker gone at the end.
//   AFTER: 1 run and 1 request in every scenario. N: as BEFORE (marker before the render, gone at the end, strip shows, goes Live, hides). R: the restore finds the sentinel set and
//          paints nothing: the marker is NEVER in the DOM and the strip never shows.
//   AFTER-NO-GUARD (R only): 1 run, 1 request; the restore paints the marker over the fresh render and nothing replaces it: stale over fresh, and the marker is STILL in the DOM at the
//          end of the window. This is the mutant that shows the guard is needed once the second run is gone.
//   ABLATE-BOOT, ABLATE-KICK (P only; the OLD source with exactly one of its two boot statements removed: `goToDate(TODAY_ISO);`, or `fetchSchedule().then(markFreshnessLive)` from the kick):
//          1 run and 1 request in every load, each. This is what makes the cause "two statements each start a run" a measurement and not a reading: if either alone still ran twice, the
//          cause would be elsewhere and the fix below would not be the fix.
//   ALL:   every load reaches the ready sentinel; the OpenF1 request is the same URL in every load (how often changed, not what); AFTER throws no page error that BEFORE does not, and no
//          ReferenceError (a scope or temporal-dead-zone mistake in the boot statement would show here, and in nothing else the counts measure).
//   FD TIMER (added after two earlier runs of this script, declared before its first run): `setTimeout(fdPrefetchSoccerLive, 3000)` is a top-level statement of fetchSchedule()'s body
//          (src/legacy/field.js:22423; the function spans 22123-22562), so BEFORE sets it twice per load (once per run) in every scenario, and AFTER, AFTER-NO-GUARD and both ablations
//          set it once. It counts timers SET (a wrapper on window.setTimeout matching the function's name and the 3000 ms delay), not requests: this script captures api.openf1.org only,
//          and whether a request follows also depends on the day's slate holding a soccer section (fdPrefetchSoccerLive returns early without one). It is the local half of a prediction
//          that the second /fd/matches request in the live DOM probes (docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 2) is this second timer; the live half is the DOM
//          probe after the deploy. If the wrapper matched nothing (a bundler rename), BEFORE would show 0 and the check would fail, not pass.
//   HELD REQUESTS (changed after the third run): scripts/check-absence-collapse.mjs (Rule 99) flagged `route.abort('failed').catch(() => {})` on the held-route timer. The timers are now
//          cleared before the context closes, so a late abort cannot reject and nothing is swallowed; a rejection from a live page would now end the run loudly. The script was run
//          again after the change; the committed result is that run's.
//
// WHERE A DECLARED NUMBER (not a count, not an ordering) DIFFERED, read from outbox/boot-one-run-proof-result-2026-12-04.json after the run, comment lines only, no code line changed:
//   N: the marker appeared at 3.15-3.18 s and the boot run's first render at 4.65-4.68 s (declared ~1.5 s for the render). Both fall after the 3 s hold; the mechanism was not
//      isolated. The declared ordering (marker before any render, never over one, gone at the end) held in 3 of 3 loads, which is what the cell asserts.
//   R: the marker appeared at 1.39-1.45 s and the second run's render at 1.40-1.43 s (declared ~1.2 s and ~1.45 s); the first render came at 0.17-0.22 s over the three R cells.
//      Why the marker is ~0.2 s later than the 1200 ms read delay alone was not isolated. The orders the cell exists for held: BEFORE first render, stale paint, second render
//      (3 of 3); AFTER-NO-GUARD first render, stale paint, never replaced (3 of 3); AFTER never painted the marker (3 of 3).
//   P: the old wire's second render came 27-43 ms after the first (3 of 3 loads).
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const argOf = (name) => { const i = argv.indexOf(name); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : null; };
const LOADS = Number(argOf('--loads') || 3);
const BEFORE_REF = argOf('--before-ref') || 'HEAD';
const OUT = argOf('--json-out');
const { chromium } = createRequire(path.join(REPO, 'package.json'))('@playwright/test');
const { attachCapture } = await import(pathToFileURL(path.join(REPO, 'scripts', 'layer3-cdp-capture.mjs')).href);

function git(args) {
  const r = spawnSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
}

// A scratch copy of the repo's build inputs. build-bundle.mjs rewrites index.html IN PLACE, so it must never run in the repo itself.
function buildVariant(label, fieldJs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `bor-${label}-`));
  for (const f of ['index.html', 'sw.js', 'field_utils.js', 'package.json']) fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  fs.cpSync(path.join(REPO, 'src'), path.join(dir, 'src'), { recursive: true });
  fs.cpSync(path.join(REPO, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.writeFileSync(path.join(dir, 'src', 'legacy', 'field.js'), fieldJs);
  const r = spawnSync(process.execPath, ['scripts/build-bundle.mjs'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0 || !/build-bundle: esbuild/.test(r.stdout)) throw new Error(`build of ${label} failed: ${r.stdout}${r.stderr}`);
  return dir;
}

const serve = (dir) => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const p = req.url.split('?')[0];
    const file = p === '/' || p === '/index.html' ? 'index.html' : p.replace(/^\//, '');
    const full = path.join(dir, file);
    if (!full.startsWith(dir) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
    res.end(fs.readFileSync(full));
  });
  server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` }));
});

const SCENARIOS = {
  P: { label: 'first visit, no snapshot, other hosts refused at once', seed: false, hold: 0, idbDelay: 0, windowMs: 6000 },
  N: { label: 'returning visit, restore first: snapshot stored, other hosts held 3 s, IndexedDB at natural speed', seed: true, hold: 3000, idbDelay: 0, windowMs: 7500 },
  R: { label: 'returning visit, restore late: snapshot stored, other hosts refused at once, each snapshot read delayed 1200 ms (simulated)', seed: true, hold: 0, idbDelay: 1200, windowMs: 6000 },
};
const CELLS = [['P', 'before'], ['P', 'after'], ['P', 'ablateBoot'], ['P', 'ablateKick'], ['N', 'before'], ['N', 'after'], ['R', 'before'], ['R', 'after'], ['R', 'afterNoGuard']];

async function loadOnce(browser, origin, sc) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(({ idbDelay }) => {
    window.__readyAssignments = 0;
    window.__timeline = [];
    window.__fdTimers = 0;
    const nativeSetTimeout = window.setTimeout;
    window.setTimeout = function (fn, delay, ...rest) {
      if (typeof fn === 'function' && fn.name === 'fdPrefetchSoccerLive' && delay === 3000) window.__fdTimers += 1;
      return nativeSetTimeout.call(this, fn, delay, ...rest);
    };
    let v;
    Object.defineProperty(window, '_fieldDataReady', { configurable: true, get() { return v; }, set(x) { window.__readyAssignments += 1; v = x; } });
    if (idbDelay) {
      const origGet = IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get = function (...a) {
        const req = origGet.apply(this, a);
        if (this.name !== 'snapshots') return req;
        let handler = null;
        Object.defineProperty(req, 'onsuccess', { configurable: true, get() { return handler; }, set(fn) { handler = fn; req.addEventListener('success', (ev) => { setTimeout(() => fn.call(req, ev), idbDelay); }); } });
        return req;
      };
    }
    let last = '';
    const sample = () => {
      const strip = document.getElementById('freshness-strip');
      const row = { t: Math.round(performance.now()), marker: !!document.getElementById('snapshot-marker'), ready: window.__readyAssignments, strip: strip ? strip.className : null };
      const key = JSON.stringify([row.marker, row.ready, row.strip]);
      if (key !== last) { last = key; window.__timeline.push(row); }
    };
    new MutationObserver(sample).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }, { idbDelay: sc.idbDelay });
  const holds = []; // the timers of held requests: cleared before the context closes, so no late abort can reject
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(origin)) return route.continue();
    if (u.startsWith('https://api.openf1.org/')) return route.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"detail":"No results found."}' });
    if (sc.hold) { holds.push(setTimeout(() => route.abort('failed'), sc.hold)); return undefined; }
    return route.abort('failed');
  });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String((e && e.message) || e).slice(0, 160)));
  if (sc.seed) {
    await page.goto(`${origin}/seed`, { waitUntil: 'domcontentloaded' }); // a 404 from the loopback server: same origin as the page, no application code runs
    await page.evaluate(async () => {
      const db = await new Promise((res, rej) => {
        const q = indexedDB.open('field-snapshots', 1);
        q.onupgradeneeded = (e) => { const d = e.target.result; if (!d.objectStoreNames.contains('snapshots')) d.createObjectStore('snapshots'); };
        q.onsuccess = (e) => res(e.target.result);
        q.onerror = () => rej(q.error);
      });
      const rec = { savedAt: Date.now() - 12 * 60000, url: '/', mainHTML: '<div id="snapshot-marker">snapshot</div>', filtersHTML: '', ambientHTML: '' };
      await new Promise((res, rej) => {
        const tx = db.transaction('snapshots', 'readwrite');
        for (const k of ['mobile-portrait', 'mobile-landscape', 'tablet-ambient', 'laptop', 'desktop', 'ultrawide']) tx.objectStore('snapshots').put(rec, k);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    });
  }
  const cap = await attachCapture(ctx, page, { match: /api\.openf1\.org/, t0: Date.now() });
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  const ready = await page.waitForFunction(() => !!window._fieldDataReady, null, { timeout: 30000 }).then(() => true, () => false);
  await page.waitForTimeout(sc.windowMs); // the boot block's own timers fire inside this window; a second run, if there is one, starts within ~0.3 s of the first
  const assigned = await page.evaluate(() => window.__readyAssignments);
  const timeline = await page.evaluate(() => window.__timeline);
  const fdTimers = await page.evaluate(() => window.__fdTimers);
  const rows = cap.summary().rows;
  await cap.detach();
  for (const h of holds) clearTimeout(h);
  await ctx.close();
  const sessions = rows.filter((r) => /\/v1\/sessions\?/.test(r.url));
  const markerRows = timeline.filter((r) => r.marker);
  const last = timeline.length ? timeline[timeline.length - 1] : null;
  return {
    ready,
    runs: assigned,
    fdTimers,
    requests: sessions.length,
    sessionsUrls: [...new Set(sessions.map((r) => r.url))],
    statuses: sessions.map((r) => (r.received ? r.received.status : r.outcome)),
    pageErrors,
    markerSeen: markerRows.length > 0,
    markerBeforeFresh: markerRows.some((r) => r.ready === 0),
    staleOverFresh: markerRows.some((r) => r.ready > 0),
    markerAtEnd: !!(last && last.marker),
    stripVisible: timeline.some((r) => r.strip && r.strip.includes('is-visible')),
    stripLive: timeline.some((r) => r.strip && r.strip.includes('freshness-live')),
    stripHiddenAtEnd: !(last && last.strip && last.strip.includes('is-visible')),
    timeline,
  };
}

const beforeSha = git(['rev-parse', BEFORE_REF]).trim();
const afterSource = fs.readFileSync(path.join(REPO, 'src', 'legacy', 'field.js'), 'utf8');
const GUARD = '    if (window._fieldDataReady) return false; // fresh cards are already on screen: a snapshot would only paint older ones over them\n';
const guardCount = afterSource.split(GUARD).length - 1;
if (guardCount !== 1) { console.log(`ABORT: the guard line occurs ${guardCount} times in the working tree's field.js (must be 1): the AFTER-NO-GUARD variant would not be what it says`); process.exit(2); }
const beforeSource = git(['show', `${beforeSha}:src/legacy/field.js`]);
// Each edit of the OLD source must find its anchor exactly once, or the ablation would not be what it says.
const BOOT_STMT = '\ngoToDate(TODAY_ISO);\n';
const OLD_KICK_RUN = 'fetchSchedule().then(markFreshnessLive);';
for (const [name, anchor] of [['the old boot statement', BOOT_STMT], ['the old kick\'s run', OLD_KICK_RUN]]) {
  const n = beforeSource.split(anchor).length - 1;
  if (n !== 1) { console.log(`ABORT: ${name} occurs ${n} times in the source at ${beforeSha.slice(0, 8)} (must be 1): the ablation would not be what it says`); process.exit(2); }
}
const SOURCES = {
  before: beforeSource,
  after: afterSource,
  afterNoGuard: afterSource.replace(GUARD, () => ''),
  ablateBoot: beforeSource.replace(BOOT_STMT, () => '\n'),
  ablateKick: beforeSource.replace(OLD_KICK_RUN, () => ''),
};
if (SOURCES.afterNoGuard === SOURCES.after) { console.log('ABORT: removing the guard changed nothing'); process.exit(2); }
if (SOURCES.ablateBoot === SOURCES.before || SOURCES.ablateKick === SOURCES.before) { console.log('ABORT: an ablation changed nothing'); process.exit(2); }

const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const servers = {};
for (const id of ['before', 'after', 'afterNoGuard', 'ablateBoot', 'ablateKick']) {
  const dir = buildVariant(id, SOURCES[id]);
  servers[id] = await serve(dir);
}
const results = {};
for (const [sid, vid] of CELLS) {
  const loads = [];
  for (let i = 0; i < LOADS; i++) loads.push(await loadOnce(browser, servers[vid].origin, SCENARIOS[sid]));
  results[`${sid}/${vid}`] = loads;
  for (const [i, l] of loads.entries()) {
    console.log(`${sid} ${vid.padEnd(12)} load ${i + 1}: ready=${l.ready} runs=${l.runs} fdTimers=${l.fdTimers} requests=${l.requests} [${l.statuses.join(',')}] marker: seen=${l.markerSeen} beforeFresh=${l.markerBeforeFresh} staleOverFresh=${l.staleOverFresh} atEnd=${l.markerAtEnd} strip: visible=${l.stripVisible} live=${l.stripLive} hiddenAtEnd=${l.stripHiddenAtEnd} pageErrors=${l.pageErrors.length}`);
  }
}
for (const s of Object.values(servers)) s.server.close();
await browser.close();

const all = (cell, f) => results[cell].every(f);
const urls = new Set(Object.values(results).flat().flatMap((l) => l.sessionsUrls));
const errsOf = (vid) => new Set(Object.entries(results).filter(([k]) => k.endsWith(`/${vid}`)).flatMap(([, ls]) => ls.flatMap((l) => l.pageErrors)));
const beforeErrs = errsOf('before');
const afterErrs = errsOf('after');
const newErrs = [...afterErrs].filter((e) => !beforeErrs.has(e));
const n = LOADS;
const checks = [
  [`P/BEFORE: 2 runs and 2 requests in ${n} of ${n} loads (the control: the old wire shows the defect)`, all('P/before', (l) => l.runs === 2 && l.requests === 2)],
  [`P/AFTER: 1 run and 1 request in ${n} of ${n} loads`, all('P/after', (l) => l.runs === 1 && l.requests === 1)],
  [`ABLATE-BOOT (old source, the boot statement removed): 1 run and 1 request in ${n} of ${n} loads`, all('P/ablateBoot', (l) => l.runs === 1 && l.requests === 1)],
  [`ABLATE-KICK (old source, the kick's fetchSchedule() removed): 1 run and 1 request in ${n} of ${n} loads`, all('P/ablateKick', (l) => l.runs === 1 && l.requests === 1)],
  [`N/BEFORE: 2 runs and 2 requests in ${n} of ${n} loads`, all('N/before', (l) => l.runs === 2 && l.requests === 2)],
  [`N/AFTER: 1 run and 1 request in ${n} of ${n} loads`, all('N/after', (l) => l.runs === 1 && l.requests === 1)],
  [`N/BEFORE: the marker is painted before any run renders, never over one, and is gone at the end; the strip shows, goes Live and hides (${n} of ${n})`, all('N/before', (l) => l.markerBeforeFresh && !l.staleOverFresh && !l.markerAtEnd && l.stripVisible && l.stripLive && l.stripHiddenAtEnd)],
  [`N/AFTER: the same sequence on the new wire: marker before the render, never over it, gone at the end, strip shows / Live / hides (${n} of ${n}): markFreshnessLive still fires`, all('N/after', (l) => l.markerBeforeFresh && !l.staleOverFresh && !l.markerAtEnd && l.stripVisible && l.stripLive && l.stripHiddenAtEnd)],
  [`R/BEFORE: 2 runs and 2 requests; the marker is painted OVER the fresh render (stale over fresh) and the second run removes it (${n} of ${n})`, all('R/before', (l) => l.runs === 2 && l.requests === 2 && l.staleOverFresh && !l.markerAtEnd)],
  [`R/AFTER: 1 run and 1 request; the marker is never in the DOM and the strip never shows (${n} of ${n})`, all('R/after', (l) => l.runs === 1 && l.requests === 1 && !l.markerSeen && !l.stripVisible && !l.markerAtEnd)],
  [`R/AFTER-NO-GUARD: 1 run and 1 request; the marker is painted over the fresh render and is STILL in the DOM at the end (${n} of ${n}): the guard is what prevents it`, all('R/afterNoGuard', (l) => l.runs === 1 && l.requests === 1 && l.staleOverFresh && l.markerAtEnd)],
  [`ALL: every load reached the ready sentinel (${CELLS.length * n} of ${CELLS.length * n})`, Object.values(results).flat().every((l) => l.ready)],
  [`ALL: the OpenF1 request is one URL in every load (${urls.size} distinct): how often changed, not what`, urls.size === 1],
  [`AFTER: no page error that BEFORE does not throw (${newErrs.length} new), and no ReferenceError (${[...afterErrs].filter((e) => /ReferenceError/.test(e)).length})`, newErrs.length === 0 && ![...afterErrs].some((e) => /ReferenceError/.test(e))],
  [`BEFORE: setTimeout(fdPrefetchSoccerLive, 3000) is set 2x per load in ${3 * n} of ${3 * n} loads (P, N, R): the timer behind a second /fd/matches request`, ['P/before', 'N/before', 'R/before'].every((c) => all(c, (l) => l.fdTimers === 2))],
  [`AFTER, AFTER-NO-GUARD and both ablations: it is set 1x per load in ${6 * n} of ${6 * n} loads`, ['P/after', 'P/ablateBoot', 'P/ablateKick', 'N/after', 'R/after', 'R/afterNoGuard'].every((c) => all(c, (l) => l.fdTimers === 1))],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed += 1; }
const line = `coverage: ${CELLS.length} cells (P x4, N x2, R x3) x ${LOADS} loads = ${CELLS.length * LOADS} loads of bundled pages (BEFORE = ${beforeSha.slice(0, 8)}, AFTER = the working tree, AFTER-NO-GUARD = the working tree without the guard line, ABLATE-BOOT and ABLATE-KICK = BEFORE with one boot statement removed); ${checks.length} checks, ${checks.length - failed} passed`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'bundled pages, headless Chromium, loopback server, OpenF1 stubbed 404, other hosts refused or held', beforeRef: BEFORE_REF, beforeSha, coverage: line, results, checks: checks.map(([name, ok]) => ({ name, ok })) }, null, 1)}\n`);
process.exit(failed === 0 ? 0 : 1);
