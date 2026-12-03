// scripts/standings-source-probe.mjs: what the three NBA standings sources do for a fresh browser on a runner.
//
// Why: Desktop Chrome Viewport Audit run 47184078012 (post-deploy, 2026-12-03) failed #1 on one entry, standings:nba-parsed
// ("all 3 fallback sources failed (ESPN, NBA CDN relay, BDL)"), in 3 of 4 loads; Desktop Safari run 47183442649 job 144528721078
// (D1, post-deploy) was clean. fetchNBAStandingsParsed (src/legacy/field.js) swallows each source's failure and records only the
// last line, so the audit cannot say which source failed or how. This probe records what the page's own requests to the three
// sources did, in a fresh browser context per load (the audit's session is a fresh profile per attempt).
//
// Since 2026-12-03g the first source is ESPN's table through the relay's /espn-standings route, not site.api.espn.com, which answers
// a HeadlessChrome user agent with 403 (docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md, Task 1). The id stays 'espn' (it is ESPN's
// payload and the app's parser reads it as such); the matcher is the relay route, and appUrls() reads it from field.js, so a page that
// goes back to site.api.espn.com stops this probe before a browser opens instead of reading as "the first source was never asked".
//
// It observes; it asserts nothing about the app. Its one verdict is whether it could see the chain at all: exit 1 when the first
// source's request (ESPN, the first call of the chain) was seen in NONE of the loads, because then a green exit would read as
// "no failures" when the probe saw nothing (Rule 91: the coverage is printed in the result's own last line).
//
//   node scripts/standings-source-probe.mjs              the live page, the real sources (run from the repo root)
//   node scripts/standings-source-probe.mjs --self-test  the observer against a local fixture page whose sources misbehave on purpose
//   node outbox/standings-probe-mutation-2026-12-03.mjs  the observer broken on purpose, 45 runs: 40 mutants and 5 controls (Rule 90)
//
//   PROBE_TARGET_URL  page to load (default: the audit's own URL)
//   PROBE_LOADS       fresh browser contexts, one load each (default 6)
//   PROBE_WAIT_MS     how long each load is observed (default 25000)
//   PROBE_CHANNEL     'chrome' = the runner's installed Google Chrome, the binary the audit's chromedriver drives
//   PROBE_EXECUTABLE  path to a browser binary Playwright did not download itself (a sandbox whose browser revision differs)
//   PROBE_SW          'allow' (default) or 'block': block = the page's own fetch reaches the network with no service worker in between
//   PROBE_UA          a user agent for every load; each load reads navigator.userAgent back and the run stops if it differs.
//                     Unset = the browser's own. Set but empty is refused: it is neither of those.
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from '@playwright/test';

const SELF_TEST = process.argv.includes('--self-test');
const TARGET = process.env.PROBE_TARGET_URL || 'https://jubilant-bassoon.jeffunglesbee.workers.dev/?wpt';
const LOADS = Number(process.env.PROBE_LOADS || 6);
const WAIT_MS = Number(process.env.PROBE_WAIT_MS || 25000);
const VIEWPORT = { width: 1366, height: 768 };   // the audit's D1

// The exact requests fetchNBAStandingsParsed makes (src/legacy/field.js, read 2026-12-03): ESPN's table through the relay's
// /espn-standings route first (through 2026-12-03f: site.api.espn.com direct), then the relay's NBA CDN passthrough (fetchNBAStandingsViaRelay, RELAY_BASE = .../nba), then BDL through the relay (BDL_RELAY_BASE = .../bdl).
let SOURCES = [
  { id: 'espn', re: /^https:\/\/field-relay-nba\.jeffunglesbee\.workers\.dev\/espn-standings\/basketball\/nba\/standings\?/ },
  { id: 'relay', re: /^https:\/\/field-relay-nba\.jeffunglesbee\.workers\.dev\/nba\/liveData\/standings\/standings_v2\.json/ },
  { id: 'bdl', re: /^https:\/\/field-relay-nba\.jeffunglesbee\.workers\.dev\/bdl\/nba\/v1\/standings\?/ },
];
const HEADERS_KEPT = ['access-control-allow-origin', 'content-type', 'x-relay-tier-gated', 'x-relay-error', 'x-field-source',
  'cf-cache-status', 'age', 'retry-after', 'server'];

const shortJson = (v) => (v == null ? null : JSON.stringify(v).slice(0, 160));

// The matchers above are copies of what the app requests. A matcher that matches nothing is invisible in the result (relay or bdl
// "never requested" reads the same as "ESPN answered, so the chain stopped"), so main() ties each one to the URL src/legacy/field.js
// builds, read from the checkout, and stops before opening a browser when one does not match.
function appUrls(src) {
  const need = (m, what) => { if (!m) throw new Error(`matcher check: cannot find ${what} in src/legacy/field.js`); return m; };
  const start = src.indexOf('async function fetchNBAStandingsParsed()');
  if (start < 0) throw new Error('matcher check: cannot find fetchNBAStandingsParsed in src/legacy/field.js');
  const body = src.slice(start, src.indexOf('\n}\n', start));
  const relayBase = need(src.match(/^const RELAY_BASE = '([^']+)';/m), 'RELAY_BASE')[1];
  const mlbRelay = need(src.match(/^const _MLB_RELAY = '([^']+)';/m), '_MLB_RELAY')[1];
  const bdlBase = need(src.match(/^const BDL_RELAY_BASE\s*=\s*'([^']+)'/m), 'BDL_RELAY_BASE')[1];
  return {
    espn: mlbRelay + need(body.match(/`\$\{_MLB_RELAY\}(\/espn-standings\/[^`]+)`/), 'the first source (the relay /espn-standings route)')[1],
    relay: relayBase + need(src.match(/async function fetchNBAStandingsViaRelay\(\) \{\s*const r = await fetch\(`\$\{RELAY_BASE\}([^`]+)`/), 'the relay standings path')[1],
    bdl: bdlBase + need(body.match(/fetch\(`\$\{BDL_RELAY_BASE\}([^`]+)`/), 'the BDL standings path')[1],
  };
}
function checkMatchers() {
  const urls = appUrls(fs.readFileSync(process.env.PROBE_APP_SOURCE || 'src/legacy/field.js', 'utf8'));
  const bad = SOURCES.filter((s) => !s.re.test(urls[s.id]));
  if (bad.length) throw new Error(`matcher check: ${bad.map((s) => `${s.id} does not match ${urls[s.id]}`).join('; ')}`);
  return SOURCES.map((s) => `${s.id} matches ${urls[s.id]}`);
}

// Reads the body the way the app's own parser for that source does; teams is the app's teams.length.
function summarize(source, text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { return { kind: 'non-json', bytes: text.length, head: text.slice(0, 120) }; }
  if (!d || typeof d !== 'object') return { kind: 'json-scalar', value: shortJson(d) };
  const topKeys = Object.keys(d).slice(0, 12);
  if (source === 'espn') {
    const entries = [];
    (d.children || []).forEach((c) => (c.standings?.entries || []).forEach((e) => entries.push(e)));
    const stat = (e, name) => {
      const s = (e.stats || []).find((x) => x.name === name || x.shortDisplayName === name || x.abbreviation === name);
      return s ? Number(s.value ?? s.displayValue) : null;
    };
    const w = entries[0] ? stat(entries[0], 'wins') : null;
    const l = entries[0] ? stat(entries[0], 'losses') : null;
    return { kind: 'espn', teams: entries.length, children: (d.children || []).length, firstTeam: entries[0]?.team?.displayName ?? null,
      firstGp: w != null && l != null ? w + l : null, seasonHint: shortJson(d.season ?? d.seasons?.[0] ?? null), topKeys };
  }
  if (source === 'relay') {
    let teams = 0;
    ['east', 'west'].forEach((c) => { teams += (d.league?.[c]?.teams || []).length; });
    return { kind: 'relay', teams, leagueKeys: d.league ? Object.keys(d.league).slice(0, 10) : null, topKeys };
  }
  const rows = (d.data || []).map((t) => `${t.team?.city || ''} ${t.team?.name || ''}`.trim()).filter(Boolean);
  return { kind: 'bdl', teams: rows.length, dataLen: Array.isArray(d.data) ? d.data.length : null, meta: shortJson(d.meta), topKeys };
}

async function observeLoad(browser, n, target, waitMs, opts = {}) {
  const ctx = await browser.newContext({ viewport: VIEWPORT, serviceWorkers: opts.sw || 'allow',
    ...(opts.userAgent ? { userAgent: opts.userAgent } : {}) });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const rec = { load: n, swMode: opts.sw || 'allow', userAgent: null, navigations: [], requests: [], console: [], fieldErrors: null, swControlled: null, gotoError: null, evalError: null };
  const open = new Map();
  const pending = [];
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) rec.navigations.push({ t: Date.now() - t0, url: f.url().slice(0, 120) }); });
  page.on('request', (req) => {
    const s = SOURCES.find((x) => x.re.test(req.url()));
    if (!s) return;
    const r = { source: s.id, t: Date.now() - t0, method: req.method(), url: req.url().slice(0, 160), outcome: 'pending' };
    open.set(req, r);
    rec.requests.push(r);
  });
  page.on('requestfailed', (req) => {
    const r = open.get(req);
    if (!r) return;
    r.outcome = 'failed';
    r.failure = req.failure()?.errorText ?? null;
    r.tEnd = Date.now() - t0;
  });
  page.on('response', (res) => {
    const r = open.get(res.request());
    if (!r) return;
    r.outcome = 'response';
    r.tEnd = Date.now() - t0;
    r.status = res.status();
    r.fromServiceWorker = res.fromServiceWorker();
    pending.push((async () => {
      try {
        const h = await res.allHeaders();
        r.headers = {};
        HEADERS_KEPT.forEach((k) => { if (h[k] != null) r.headers[k] = h[k]; });
        r.body = summarize(r.source, await res.text());
      } catch (e) { r.bodyError = String(e.message || e).slice(0, 160); }
    })());
  });
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    const url = m.location().url || '';
    if (SOURCES.some((s) => s.re.test(url)) || /CORS|Access-Control|standings/i.test(m.text())) {
      rec.console.push({ t: Date.now() - t0, type: m.type(), text: m.text().slice(0, 240), url: url.slice(0, 160) });
    }
  });
  try { await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 }); } catch (e) { rec.gotoError = String(e.message || e).slice(0, 200); }
  await page.waitForTimeout(waitMs);
  try {
    rec.fieldErrors = await page.evaluate(() => (window._fieldErrors || []).map((e) => ({ fn: e.fn, err: String(e.err ?? e.message ?? '').slice(0, 200), ts: e.ts })));
    rec.swControlled = await page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
    rec.userAgent = await page.evaluate(() => navigator.userAgent);
  } catch (e) { rec.evalError = String(e.message || e).slice(0, 200); }
  await Promise.allSettled(pending);
  await ctx.close();
  return rec;
}

function line(rec) {
  const by = (id) => {
    const xs = rec.requests.filter((q) => q.source === id);
    if (!xs.length) return '-';
    return xs.map((q) => (q.outcome === 'response'
      ? `${q.status}${q.fromServiceWorker ? '(sw)' : ''}${q.body && q.body.teams != null ? ` teams=${q.body.teams}` : ''} @${q.t}ms`
      : `${q.outcome.toUpperCase()}${q.failure ? ` ${q.failure}` : ''} @${q.t}ms`)).join(' ; ');
  };
  const errs = (rec.fieldErrors || []).map((e) => e.fn).join(',') || '-';
  return `load ${rec.load} | navs=${rec.navigations.length} | espn: ${by('espn')} | relay: ${by('relay')} | bdl: ${by('bdl')} | sw=${rec.swControlled} mode=${rec.swMode} | ua=${String(rec.userAgent).slice(0, 72)} | fieldErrors: ${errs}`
    + (rec.gotoError ? ` | GOTO ERROR ${rec.gotoError}` : '') + (rec.evalError ? ` | EVAL ERROR ${rec.evalError}` : '');
}

// What a pass was told to do, checked against what the page and the network reported. A violation means the pass did not run the way
// it says, so its result must not be read.
function checkInvariants(recs, expected) {
  const v = [];
  if (expected.sw === 'block') {
    recs.forEach((r) => r.requests.forEach((q) => { if (q.fromServiceWorker === true) v.push(`load ${r.load}: sw=block but the ${q.source} answer came from a service worker`); }));
  }
  if (expected.ua) {
    recs.forEach((r) => { if (r.userAgent !== expected.ua) v.push(`load ${r.load}: PROBE_UA not applied (the page reports ${String(r.userAgent).slice(0, 80)})`); });
  }
  return v;
}

function launch() {
  return chromium.launch({ channel: process.env.PROBE_CHANNEL || undefined, executablePath: process.env.PROBE_EXECUTABLE || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
}

// ── self-test: a fixture page runs the same chain as the app against local sources that misbehave on purpose ───────────────────
// Load 1: ESPN answers. Load 2: ESPN 500, relay connection reset, BDL 200 empty and tier-gated, the chain's last line recorded.
// Load 3: a service worker (as sw.js does for ESPN) answers ESPN with its synthetic 200 offline body, relay answers.
function fixtureServer() {
  let pageHits = 0;
  const entries = Array.from({ length: 30 }, (_, i) => ({ team: { displayName: `Team ${i}` }, stats: [{ name: 'wins', value: 41 }, { name: 'losses', value: 41 }] }));
  const teams15 = Array.from({ length: 15 }, (_, i) => ({ teamCity: 'C', teamName: `N${i}` }));
  const page = (s) => `<!doctype html><title>fixture</title><script>
window._fieldErrors = [];
async function chain() {
  const S = ${s};
  try { const r = await fetch('/espn/standings?limit=100&s=' + S); if (r.ok) { const d = await r.json(); if (Array.isArray(d.children) && d.children.length) return; } } catch (e) {}
  try { const r = await fetch('/relay/liveData/standings/standings_v2.json?s=' + S); if (!r.ok) throw new Error('relay ' + r.status); const d = await r.json(); if (d.league) return; } catch (e) {}
  try { const r = await fetch('/bdl/nba/v1/standings?season=2025&s=' + S); if (r.ok) { const d = await r.json(); if (Array.isArray(d.data) && d.data.length) return; } } catch (e) {}
  window._fieldErrors.push({ fn: 'standings:nba-parsed', err: 'all 3 fallback sources failed', ts: Date.now() });
}
async function controlled() {
  if (${s} !== 3) return;
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
}
setTimeout(() => Promise.race([controlled().catch((e) => window._fieldErrors.push({ fn: 'fixture:sw-control', err: String(e), ts: Date.now() })), new Promise((r) => setTimeout(r, 1200))]).then(chain), 200);
</script>`;
  const json = (res, status, obj, extra) => { res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*', ...extra }); res.end(JSON.stringify(obj)); };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const s = Number(u.searchParams.get('s'));
    if (u.pathname === '/') { pageHits++; res.writeHead(200, { 'content-type': 'text/html' }); res.end(page(Number(u.searchParams.get('scenario')) || (((pageHits - 1) % 3) + 1))); return; }
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/sw.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(`self.addEventListener('install', (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
self.addEventListener('fetch', (e) => { if (e.request.url.includes('/espn/')) e.respondWith(new Response(JSON.stringify({ error: 'offline', cached: false }), { headers: { 'content-type': 'application/json' } })); });`);
      return;
    }
    if (u.pathname === '/espn/standings') {
      if (s === 1) return json(res, 200, { children: [{ standings: { entries } }] });
      if (s === 2) { res.writeHead(500, { 'content-type': 'text/plain' }); res.end('boom'); return; }
      return json(res, 200, { error: 'offline', cached: false });
    }
    if (u.pathname === '/relay/liveData/standings/standings_v2.json') {
      if (s === 2) { req.socket.destroy(); return; }
      return json(res, 200, { league: { east: { teams: teams15 }, west: { teams: teams15 } } });
    }
    if (u.pathname === '/bdl/nba/v1/standings') return json(res, 200, { data: [], meta: { tier_required: 'GOAT', upstream_status: 401 } }, { 'x-relay-tier-gated': '1' });
    res.writeHead(404); res.end('no');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function selfTest() {
  const server = await fixtureServer();
  const port = server.address().port;
  const o = `http://127\\.0\\.0\\.1:${port}`;
  SOURCES = [
    { id: 'espn', re: new RegExp(`^${o}/espn/standings\\?`) },
    { id: 'relay', re: new RegExp(`^${o}/relay/liveData/standings/standings_v2\\.json`) },
    { id: 'bdl', re: new RegExp(`^${o}/bdl/nba/v1/standings\\?`) },
  ];
  const browser = await launch();
  const recs = [];
  for (let i = 1; i <= 3; i++) recs.push(await observeLoad(browser, i, `http://127.0.0.1:${port}/`, 1500));
  recs.push(await observeLoad(browser, 4, `http://127.0.0.1:${port}/?scenario=3`, 3000, { sw: 'block' }));   // load 3's page with the worker blocked
  await browser.close();
  server.close();
  recs.forEach((r) => console.log(line(r)));
  const q = (r, id) => r.requests.filter((x) => x.source === id);
  const checks = [
    ['load 1: exactly one request, to espn', recs[0].requests.length === 1 && q(recs[0], 'espn').length === 1],
    ['load 1: espn 200, 30 teams, 82 games played by the first team', q(recs[0], 'espn')[0]?.status === 200 && q(recs[0], 'espn')[0]?.body?.teams === 30 && q(recs[0], 'espn')[0]?.body?.firstGp === 82],
    ['load 1: no field error recorded', recs[0].fieldErrors?.length === 0],
    ['load 2: espn 500, relay failed with a failure text, bdl 200', q(recs[1], 'espn')[0]?.status === 500 && q(recs[1], 'relay')[0]?.outcome === 'failed' && !!q(recs[1], 'relay')[0]?.failure && q(recs[1], 'bdl')[0]?.status === 200],
    ['load 2: bdl body empty and tier-gated (header and meta both read)', q(recs[1], 'bdl')[0]?.body?.teams === 0 && /tier_required/.test(q(recs[1], 'bdl')[0]?.body?.meta || '') && q(recs[1], 'bdl')[0]?.headers?.['x-relay-tier-gated'] === '1'],
    ['load 2: the chain\'s last line was read back from the page', recs[1].fieldErrors?.length === 1 && recs[1].fieldErrors[0].fn === 'standings:nba-parsed'],
    ['load 3: espn 200 with the offline body reads as 0 teams and its keys, relay 200 with 30 teams', q(recs[2], 'espn')[0]?.status === 200 && q(recs[2], 'espn')[0]?.body?.teams === 0 && q(recs[2], 'espn')[0]?.body?.topKeys?.join() === 'error,cached' && q(recs[2], 'relay')[0]?.body?.teams === 30],
    ['load 3: the espn answer is reported as from the service worker and the page as controlled; loads 1 and 2 as neither', q(recs[2], 'espn')[0]?.fromServiceWorker === true && recs[2].swControlled === true && q(recs[0], 'espn')[0]?.fromServiceWorker === false && q(recs[1], 'espn')[0]?.fromServiceWorker === false && recs[0].swControlled === false && recs[1].swControlled === false],
    ['load 3: bdl never requested, no field error', q(recs[2], 'bdl').length === 0 && recs[2].fieldErrors?.length === 0],
    ['every load recorded its main-frame navigation', recs.every((r) => r.navigations.length === 1)],
    ['load 4 (worker blocked): the espn answer came from the network, not a worker, and the page was not controlled', q(recs[3], 'espn')[0]?.status === 200 && q(recs[3], 'espn')[0]?.fromServiceWorker === false && recs[3].swControlled === false && q(recs[3], 'espn')[0]?.body?.topKeys?.join() === 'error,cached'],
    ['the block invariant: clean for load 4, one violation for load 3 (a worker answered it)', checkInvariants([recs[3]], { sw: 'block' }).length === 0 && checkInvariants([recs[2]], { sw: 'block' }).length === 1],
    ['the UA invariant: a mismatch is reported once, and the page reports a user agent string', checkInvariants([recs[0]], { ua: 'not-the-ua' }).length === 1 && typeof recs[0].userAgent === 'string' && recs[0].userAgent.length > 10],
  ];
  let failed = 0;
  checks.forEach(([name, ok]) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed++; });
  console.log(`coverage: self-test ran ${checks.length} checks over 4 fixture loads; ${checks.length - failed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

async function main() {
  const swMode = process.env.PROBE_SW || 'allow';
  const ua = process.env.PROBE_UA;   // undefined = the browser's own; an empty string is refused below, never read as "unset"
  if (swMode !== 'allow' && swMode !== 'block') throw new Error(`PROBE_SW must be allow or block, got ${swMode}`);
  if (ua !== undefined && ua.trim() === '') throw new Error('PROBE_UA is set but empty: unset it for the browser\'s own user agent, or give the user agent to apply');
  checkMatchers().forEach((l) => console.log(`matcher check: ${l}`));
  const browser = await launch();
  console.log(`browser ${browser.version()} channel=${process.env.PROBE_CHANNEL || '(playwright chromium)'} target=${TARGET} loads=${LOADS} waitMs=${WAIT_MS} sw=${swMode} ua=${ua ?? '(browser default)'}`);
  const recs = [];
  for (let i = 1; i <= LOADS; i++) {
    const rec = await observeLoad(browser, i, TARGET, WAIT_MS, { sw: swMode, userAgent: ua });
    console.log(line(rec));
    recs.push(rec);
  }
  await browser.close();
  const violations = checkInvariants(recs, { sw: swMode, ua });
  if (violations.length) throw new Error(`invariant violated, this result must not be read: ${violations.join('; ')}`);
  console.log(`invariants: sw=${swMode}${swMode === 'block' ? ' (no answer came from a service worker)' : ' (not asserted)'}; ua=${ua === undefined ? '(browser default, not asserted)' : 'applied in every load'}`);
  console.log('PROBE-JSON-BEGIN');
  console.log(JSON.stringify({ target: TARGET, browser: 'see first line', swMode, userAgentRequested: ua ?? null, viewport: VIEWPORT, waitMs: WAIT_MS, loads: recs }, null, 2));
  console.log('PROBE-JSON-END');
  const seen = (id) => recs.filter((r) => r.requests.some((q) => q.source === id)).length;
  const chainErr = recs.filter((r) => (r.fieldErrors || []).some((e) => e.fn === 'standings:nba-parsed')).length;
  console.log(`coverage: ${recs.length} of ${LOADS} loads run; requests seen per source: espn in ${seen('espn')}, relay in ${seen('relay')}, bdl in ${seen('bdl')}; `
    + `standings:nba-parsed recorded in ${chainErr} of ${recs.length} loads; first source (espn) seen in ${seen('espn')} of ${recs.length}`);
  process.exitCode = seen('espn') === 0 ? 1 : 0;
}

(SELF_TEST ? selfTest() : main()).catch((e) => { console.error('PROBE FATAL', e && e.stack || e); process.exit(2); });
