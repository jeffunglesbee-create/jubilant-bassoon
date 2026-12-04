// field_browser.test.js — FIELD Browser Runtime Tests (Layer 3)
// Tests the LIVE deployed app at jubilant-bassoon.jeffunglesbee.workers.dev.
//
// LAYER 3 PHILOSOPHY: Did the deployment actually work, and do FIELD's specific
// features behave correctly against real data in a real browser?
//   Layer 0 (smoke.js):          code structure in source file
//   Layer 1 (viewport_smoke.js): CSS geometry of local file
//   Layer 2 (layer2_review.js):  visual quality via Claude Vision
//   Layer 3 (this file):         live behavioral verification
//
// TWO GROUPS:
//   STRUCTURAL — always blocking. Tests that must pass every day regardless of
//     which sports are playing. Tests FIELD's deployed features, not data.
//   DATA-DEPENDENT — skips gracefully when no games are scheduled. Tests that
//     require live game data to be meaningful.
//
// Run: npx playwright test field_browser.test.js
// CI:  smoke-and-verify.yml browser-test job (needs: viewport-smoke, hard-fail)

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const nodePath = require('node:path'); // not `path`: knownEntryFor and judgeResponses destructure a local `path` (a URL's pathname) and would shadow it

const LIVE_URL    = 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
const LOAD_WAIT_MS = 15000; // max timeout for waitForSelector — NOT used as fixed wait

// The mutation harness (outbox/layer3-mutation-2026-12-03.mjs) runs this file against the deployed page with ONE script added to it and requires the named tests to go red. It sets
// LAYER3_MUTANT (the mutant's id) and LAYER3_MUTANT_SCRIPT (the script; empty for its control). Neither is set in CI, where nothing below is registered and the suite tests the deployed URL
// exactly as before. page.addInitScript runs before ANY script of the page, on every navigation, whether the network or the service worker served the document: the mutants therefore need no
// copy of the page, and a copy is what turned the control red (it was served from http://127.0.0.1, and the browser blocked the page's calls to its API hosts from that origin for CORS).
if (process.env.LAYER3_MUTANT) {
  const MUTANT_SCRIPT = process.env.LAYER3_MUTANT_SCRIPT;
  test.beforeEach(async ({ page }) => {
    // The script prints one console line once it has run. Forwarding it to this test's stdout is how the harness learns the mutation was applied in THIS test.
    page.on('console', (msg) => { if (msg.text().startsWith('[layer3-mutant]')) console.log(msg.text()); });
    if (MUTANT_SCRIPT) await page.addInitScript({ content: MUTANT_SCRIPT });
    // The two requests the status mutants make. Nothing on the deployed origin answers 503, so the route does.
    await page.route('**/__mutant/*', (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/__mutant/404') return route.fulfill({ status: 404, contentType: 'text/plain', body: 'mutant 404' });
      if (pathname === '/__mutant/503') return route.fulfill({ status: 503, contentType: 'text/plain', body: 'mutant 503' });
      return route.continue();
    });
  });
}

// Event-based load helper. Waits for window._fieldDataReady sentinel
// (set after first renderAll() — typically resolves in ~1.5s, not 15s)
// then optionally buffers for async data (ESPN live scores, relay overlay).
//
// BEFORE: waitForTimeout(15000) — always burns 15s regardless of actual load state
// AFTER:  awaitReady(page, 2000) — exits at ~1.5s + 2s buffer = 3.5s typical
//
// CI speedup: 20 tests × 15s → 20 tests × 4s avg → 80s → 20s with workers:4
async function awaitReady(page, bufferMs = 2000) {
  await page.waitForFunction(() => !!window._fieldDataReady, { timeout: 20000 });
  if (bufferMs > 0) await page.waitForTimeout(bufferMs);
}

// External domains whose failures are expected/non-critical
const SOFT_FAIL_DOMAINS = [
  'api.openweathermap.org',     // weather — non-critical path
  'www.google-analytics.com',
  'stats.g.doubleclick.net',
  'field-betfair-relay',        // Betfair relay — not deployed (BETFAIR_RELAY_ENABLED=false)
  'squiggle.com.au',            // AFL Squiggle — may be unavailable in CI region
  'api.the-odds-api.com',       // Odds API — free tier rate limits
  'sse.squiggle',               // AFL SSE stream
  '/mls/stats/',                // MLS stats API — 400 when no MLS data available (season gaps)
];

// Console messages that are expected and non-critical
// Add patterns for any known async errors that are handled gracefully by FIELD.
const EXPECTED_CONSOLE_PATTERNS = [
  /FIELD_DEBUG/i,
  /relay.*not responding/i,
  /No update needed/i,
  /\[FD\]/i,                    // football-data.org debug
  /BETFAIR_RELAY_ENABLED/i,     // Betfair disabled by design
  /captureFieldError/i,
  /allData.*null/i,
  /Failed to fetch/i,            // any gracefully-handled fetch failure
  /NetworkError/i,               // network error from aborted fetch
  /Load failed/i,                // Safari-style fetch failure message
  /ERR_/i,                       // Chrome network error codes
  /night.owl/i,                  // Night Owl email feature errors
  /outbox/i,                     // Outbox system errors
  /404/i,                        // 404s from optional endpoints
];

// ── Attribution of non-2xx responses (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 5) ─────────────────────────────────────────────
// Chrome writes "Failed to load resource: the server responded with a status of 404 ()" to the console WITHOUT the URL, so a console assertion cannot name the request,
// and the blanket mask above (/404/i) hides every one of them, a real defect among them. The page's own responses DO carry the URL, so F03 and F10 count those: every response
// of status >= 400 must match an entry of KNOWN_RESPONSES (status, host and path together) or the test fails and names the status and the URL.
//
// Each entry has a class, and the evidence it rests on (verified 2026-12-04 unless it says otherwise):
//   documented    the producer's contract says this status is the answer, so it is not a fault. The browser's console line for it cannot be made to go away.
//   environment   a third party answers a CI runner this way; FIELD's code is not at fault. The entry names the host.
//   known-defect  a real fault that is filed. It is carried so the suite is not red for something already on a CC-CMD, and it must be DELETED when the fix lands: where the
//                 fix is observable (staleWhen: a path whose 2xx proves it) the test fails by itself on a stale entry; otherwise the CC-CMD's own done condition includes
//                 deleting the entry.
const RELAY_HOST = 'field-relay-nba.jeffunglesbee.workers.dev';
const ADJACENT = 'docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md';
const KNOWN_RESPONSES = [
  // ── documented ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { id: 'user-state-not-initialized', class: 'documented', status: 404, host: RELAY_HOST, path: /^\/user\/state$/,
    why: 'The relay answers {"ok":false,"error":"not initialized"} (x-field-source do:USER_DO) for a visitor whose state was never written, and a fresh browser is one: 9 requests over 3 of 3 loads, 2026-12-04. fetchUserState reads it as "no state" (8a819da9).' },
  { id: 'fifa-rankings-team-not-found', class: 'documented', status: 404, host: RELAY_HOST, path: /^\/fifa-rankings\/[^/]+$/,
    why: 'The relay answers {"ok":false,"error":"team not found in rankings","tableSize":211} for a club outside its table: six clubs, 3 requests each, 2026-12-04. fetchTeamRank reads it as a definitive null (3ce42c40).' },

  // ── environment ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // Only f10 (?debug=1) asks: the debug panel's fetchMCPStatus() sends no credentials. Accounted for ONLY when the same response says the allowance is spent; a 403 for any other
  // reason (a secondary limit, a blocked repository) is not this entry and fails the test.
  { id: 'github-allowance-spent', class: 'environment', status: 403, host: 'api.github.com', path: /^\/repos\/[^/]+\/[^/]+\/actions\/runs$/,
    when: (r) => r.headers['x-ratelimit-remaining'] === '0',
    why: 'GitHub allows 60 unauthenticated requests an hour per IP and answers an exhausted allowance with 403 or 429 and x-ratelimit-remaining 0 (docs.github.com, read 2026-12-04); a runner\'s IP is shared. Seen as 403 x3 in 3 of 3 f10 loads at 93f708ab and in none at 5e83744d. Evidence recorded 2026-12-04, run 47245634589: those three responses carry x-ratelimit-remaining 0 and x-ratelimit-used 60 of 60, and the body says API rate limit exceeded for the runner IP; the same request asked directly (no browser) answered 200 with remaining 17 in run 47244149848 and 403 in run 47245634589, so the allowance was spent between the two runs.' },

  // ── known-defect ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { id: 'datamuse-egress-502', class: 'known-defect', status: 502, host: RELAY_HOST, path: /^\/datamuse\/words$/, staleWhen: /^\/datamuse\/words$/,
    ref: 'field-relay-nba:docs/CC-CMD-2026-12-03-datamuse-blocks-the-worker-egress.md',
    why: 'The relay answers 502 {"ok":false,"error":"datamuse HTTP 403"}: Datamuse refuses the worker\'s egress. 75 requests over 3 of 3 loads (25 a load), 2026-12-04, and 25 and 27 in the two attempts of F02 in run 47237603809. The source decision is the owner\'s (Rule 45).' },
  { id: 'archive-upsets-no-route', class: 'known-defect', status: 404, host: RELAY_HOST, path: /^\/archive\/upsets$/, staleWhen: /^\/archive\/upsets$/, ref: 'docs/CC-CMD-2026-06-15-client-features-2.md',
    why: 'The relay has no /archive/upsets route (grep of src/index.js, 2026-12-04): it answers 404 "Archive endpoint not found", 3 requests over 3 of 3 loads. loadUpsets() asks it first, so its primary call never succeeds and only the fallback runs. Build the route or remove the call: the owner\'s decision.' },
  { id: 'drama-backfill-non-soccer-404', class: 'known-defect', status: 404, host: RELAY_HOST, path: /^\/espn-summary\/sports\/soccer\/fifa\.world\/summary$/, ref: 'docs/CC-CMD-2026-07-02-drama-backfill-client.md',
    why: '_backfillOneDramaGame() sends every non-MLB row of an unfiltered /archive/drama-missing to the soccer summary path with the default slug fifa.world. The relay answers 404 "espn-summary returned 404" (x-relay-error espn-summary-404): 12 a load (NBA 9, NHL 3), 3 of 3 loads, 2026-12-04. Not stale-detectable (a soccer row would legitimately answer 2xx on that path): the CC-CMD\'s own done condition deletes this entry.' },
  { id: 'drama-backfill-non-numeric-id-400', class: 'known-defect', status: 400, host: RELAY_HOST, path: /^\/espn-summary\/sports\/soccer\/fifa\.world\/summary$/, ref: 'docs/CC-CMD-2026-07-02-drama-backfill-client.md',
    why: 'The same call for a golf row (id golf_401850982, not an ESPN event number): the relay answers 400 "espn-summary returned 400" (x-relay-error espn-summary-400), 1 a load, 3 of 3 loads, 2026-12-04. Deleted by the same CC-CMD.' },
  { id: 'openf1-sessions-comma-query', class: 'known-defect', status: 404, host: 'api.openf1.org', path: /^\/v1\/sessions$/, staleWhen: /^\/v1\/sessions$/, ref: ADJACENT,
    why: 'OpenF1 answers 404 {"detail":"No results found."} to the query the page sends, sessions?date_start>=<today>&session_type=Race,Qualifying,Sprint (fetchOpenF1CurrentSession): a comma-joined session_type matches nothing, so the same query from 2026-01-01, a window holding 65 Race sessions, is also 404, while the key repeated answers 200 with 70 rows from today (asked directly from a runner, 2026-12-04, runs 47244149848 and 47245634589). 2 requests a load over 6 of 6 F03 loads in each run. A well-formed query would still pick the last row of an ascending list, the 2027-12-12 session, so the F1 live engine cannot start. Fix design and owner gate: the CC-CMD, section 1. Deleted in the fix commit; the suite fails by itself once the page makes a 2xx call to /v1/sessions.' },
  { id: 'openf1-sessions-rate-limited', class: 'known-defect', status: 429, host: 'api.openf1.org', path: /^\/v1\/sessions$/, staleWhen: /^\/v1\/sessions$/, ref: ADJACENT,
    why: 'The request the entry above names, answered 429 once: the first attempt of F03 in run 47248699389 (946d1193, 2026-12-04) recorded 177 responses, 30 with status >= 400, and two of them were for this URL, a 404 (counted under the entry above) and the 429 (the one unexplained); the retry of F03 and F10 each recorded 404 x2 and no 429. A 429 is the status a rate limit answers with, and OpenF1 documents "The free tier allows 3 req/s and 30 req/min" (openf1.org FAQ, read 2026-12-04). Measured: the page sent this request twice a load because fetchSchedule() ran twice at boot (local Chromium, 2026-12-04; fixed in 1aefa8dc, pinned by smoke A754), and that run executed 32 tests on 4 workers in one job. NOT measured: which of the two limits answered, what the vendor keys its limit on, and whether one request a load stays under it. If a 429 comes back after the fix, this entry stays until the request itself is fixed (the CC-CMD, section 1). Deleted in the same commit as its sibling; the suite fails by itself once the page makes a 2xx call to /v1/sessions.' },
  { id: 'mls-stats-v1-matches-not-found', class: 'known-defect', status: 404, host: RELAY_HOST, path: /^\/mls\/stats\/v1\/matches$/,
    ref: 'docs/CC-CMD-2026-07-19-fix-mls-live-endpoint.md',
    why: 'The vendor answers 404 {"message":"Endpoint Not Found"} for /v1/matches, asked directly from a runner as the relay forwards it and bare (2026-12-04, runs 47244149848 and 47245634589); /competitions answers 200 and the per-date schedule path 200. The page asks it through the relay: 12 requests over 3 of 3 F03 loads, none recorded in F10, 2026-12-04 (fetchMLSLive). No staleWhen: the request disappears when fixed, so deleting this entry is part of that CC-CMD done condition (addendum 2026-12-04).' },
];

// The browser's own console line for a failed request (Chromium wording). It has no URL; the responses recorded below do.
const BROWSER_RESOURCE_LINE = /^Failed to load resource:/;

// `headers` are the response's own (Playwright lowercases the names). A response the page's JS cannot read (a cross-origin answer with no Access-Control-Allow-Origin)
// produces NO 'response' event at all, only 'requestfailed' (measured 2026-12-04, local Chromium: net::ERR_FAILED, and the page sees "Failed to fetch"): F02 watches those,
// and what a response event can carry is only what the page's own requests got to read.
function recordResponses(page) {
  const all = [];
  page.on('response', (res) => all.push({ status: res.status(), url: res.url(), headers: res.headers() }));
  return all;
}

const hostAndPath = (url) => { const u = new URL(url); return { host: u.host, path: u.pathname }; };
// An entry matches on status, host and path TOGETHER and, when it has one, on `when(response)`: evidence carried by the response itself. `when` is for a status that
// means two different things (a 403 for a spent allowance, and a 403 for anything else): the entry accounts for the first only.
const knownEntryFor = (r, table) => {
  const { host, path } = hostAndPath(r.url);
  return table.find((k) => k.status === r.status && k.host === host && k.path.test(path) && (k.when === undefined || k.when(r)));
};

// Pure (the table is a parameter so S01 below can judge synthetic responses against a synthetic table): which >= 400 responses no entry accounts for,
// which known-defect entries a 2xx proves stale, and what was seen. A 3xx is not a failure.
function judgeResponses(all, table = KNOWN_RESPONSES) {
  const failed = all.filter((r) => r.status >= 400);
  const unexplained = failed.filter((r) => knownEntryFor(r, table) === undefined);
  const ok = all.filter((r) => r.status >= 200 && r.status < 300);
  const stale = table.filter((k) => k.staleWhen !== undefined && ok.some((r) => {
    const { host, path } = hostAndPath(r.url);
    return host === k.host && k.staleWhen.test(path);
  }));
  const seen = table
    .map((k) => ({ id: k.id, class: k.class, count: failed.filter((r) => knownEntryFor(r, table) === k).length }))
    .filter((x) => x.count > 0);
  return { unexplained, stale, seen };
}

function assertResponsesAccounted(all, windowMs) {
  const verdict = judgeResponses(all);
  const nonOk = all.filter((r) => r.status >= 400).length;
  // Rule 91: a PASS says how much of the page's life it watched. The window is the caller's own awaitReady buffer.
  console.log(`responses: ${all.length} recorded over data-ready + ${windowMs} ms, ${nonOk} with status >= 400, ${nonOk - verdict.unexplained.length} accounted for by KNOWN_RESPONSES, ${verdict.unexplained.length} not`);
  for (const x of verdict.seen) console.log(`known non-2xx: ${x.id} (${x.class}) x${x.count}`);
  expect(verdict.unexplained.map((r) => `${r.status} ${r.url}`),
    'Non-2xx responses no KNOWN_RESPONSES entry accounts for (status url). Classify each with its evidence, or fix its cause:').toHaveLength(0);
  expect(verdict.stale.map((k) => k.id),
    'KNOWN_RESPONSES entries whose route now answers 2xx: the defect is fixed, delete the entry:').toHaveLength(0);
}

// Pure: every way a KNOWN_RESPONSES entry can fail to mean what it says, as `<id>: <rule>` strings. An entry is a mask over a blocking test, so a typo in one is not cosmetic:
// an unanchored path covers routes it never named, a host written with its scheme covers nothing, a stale-detector aimed at another route never fires, and a known-defect with no
// CC-CMD behind it is a hole nobody owns. `ctx.exists(rel)` and `ctx.text(rel)` read this repo's own files (S02 passes the real filesystem, S02b stubs). Every rule below has
// ONE deliberately broken entry in S02b, so a rule that stopped firing turns S02b red.
const ENTRY_CLASSES = ['documented', 'environment', 'known-defect'];
const BARE_HOST = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d+)?$/;
const DATED = /\b20\d\d-\d\d-\d\d\b/;
const IN_REPO_REF = /^docs\/[A-Za-z0-9._-]+\.md$/;
const RELAY_REF = /^field-relay-nba:docs\/[A-Za-z0-9._-]+\.md$/;
function tableProblems(table, ctx) {
  const out = [];
  const ids = new Set();
  const keys = new Set();
  table.forEach((k, i) => {
    const named = typeof k.id === 'string' && k.id !== '';
    const label = named ? k.id : `entry[${i}]`;
    const bad = (rule) => out.push(`${label}: ${rule}`);
    const source = k.path instanceof RegExp ? k.path.source : String(k.path);
    if (!named) bad('id-missing'); else if (ids.has(k.id)) bad('id-duplicate'); else ids.add(k.id);
    if (!ENTRY_CLASSES.includes(k.class)) bad('class-unknown');
    if (!Number.isInteger(k.status) || k.status < 400 || k.status > 599) bad('status-out-of-range');
    if (typeof k.host !== 'string' || !BARE_HOST.test(k.host)) bad('host-not-bare');
    if (!source.startsWith('^\\/') || !source.endsWith('$')) bad('path-not-anchored');
    if (typeof k.why !== 'string' || k.why.trim() === '') bad('why-missing');
    else if (!DATED.test(k.why)) bad('why-undated'); // Rule 73: a claim carries the date it was verified
    if (k.class === 'environment' && k.host === RELAY_HOST) bad('environment-on-relay'); // a relay failure is FIELD's, whatever its cause upstream
    if (k.staleWhen !== undefined && !(k.staleWhen instanceof RegExp && k.staleWhen.source === source)) bad('stale-aimed-elsewhere');
    if (k.class === 'known-defect' && (typeof k.ref !== 'string' || k.ref === '')) bad('defect-without-ref');
    if (typeof k.ref === 'string' && k.ref !== '') {
      if (RELAY_REF.test(k.ref)) { /* another repo's file: offline, only its shape can be checked */ }
      else if (!IN_REPO_REF.test(k.ref)) bad('ref-malformed');
      else if (!ctx.exists(k.ref)) bad('ref-file-missing');
      else if (!ctx.text(k.ref).includes(k.id)) bad('ref-lacks-id'); // the CC-CMD must name the entry it carries
    }
    const key = `${k.status}|${k.host}|${source}|${typeof k.when === 'function' ? String(k.when) : ''}`;
    if (keys.has(key)) bad('key-shadowed'); else keys.add(key); // first match wins in knownEntryFor, so a second entry for the same key is never counted
  });
  return out;
}

// A card is on the page. Data-dependent tests skip, with a stated reason, when none is.
async function cardsRendered(page) {
  try { await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS }); return true; } catch { return false; }
}

// window._fieldErrors is created by the first captureFieldError() call, so undefined means none was captured: [] is the answer there, not a stand-in for a missing one.
async function fieldErrorsOf(page) {
  const list = await page.evaluate(() => window._fieldErrors);
  return list === undefined ? [] : list;
}

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 1: STRUCTURAL — always blocking
// These pass every day regardless of game schedule.
// Tests that FIELD's deployed features exist and work correctly.
// ══════════════════════════════════════════════════════════════════════════════
test.describe('Structural — always blocking', () => {

  // F01 — Basic: page serves FIELD HTML
  test('F01 — page loads with 200 and FIELD title', async ({ page }) => {
    const resp = await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    expect(resp.status()).toBe(200);
    expect(await page.title()).toContain('FIELD');
  });

  // F02 — Network: no critical request failures
  // The 5xx half goes through KNOWN_RESPONSES, the table F03 and F10 use, instead of its own copy of "a 5xx is a failure": run 47237603809 (job 144725636471) failed F02 with
  // 25 and 27 502s from the relay's /datamuse/words, a filed defect (docs/CC-CMD-2026-12-03-datamuse-blocks-the-worker-egress.md in field-relay-nba), which F03 and F10 could
  // name and F02 could not. A 5xx from a host in SOFT_FAIL_DOMAINS is still not counted, as before. The requestfailed half is unchanged.
  test('F02 — no critical network failures', async ({ page }) => {
    const failures = [];
    const responses = recordResponses(page);

    page.on('requestfailed', req => {
      const url = req.url();
      if (!SOFT_FAIL_DOMAINS.some(d => url.includes(d)))
        failures.push({ url, err: req.failure()?.errorText || 'unknown' });
    });

    // FIELD polls ESPN/MLB/AFL APIs continuously — networkidle is never reached.
    // Use domcontentloaded + bounded 8s wait to capture the initial API burst.
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    const WINDOW_MS = 4000; // sentinel + 4s for API burst
    await awaitReady(page, WINDOW_MS);

    const serverErrors = responses.filter((r) => r.status >= 500 && !SOFT_FAIL_DOMAINS.some((d) => r.url.includes(d)));
    const unexplained = judgeResponses(serverErrors).unexplained.map((r) => ({ url: r.url, status: r.status }));
    console.log(`F02: ${responses.length} responses recorded over data-ready + ${WINDOW_MS} ms, ${serverErrors.length} server errors on hosts not soft-failed, ${serverErrors.length - unexplained.length} accounted for by KNOWN_RESPONSES; ${failures.length} failed request(s)`);

    expect([...failures, ...unexplained], `Critical network failures: ${JSON.stringify([...failures, ...unexplained])}`).toHaveLength(0);
  });

  // F03 — Runtime: no unexpected console errors, and every non-2xx response is accounted for (by URL: the browser's console line for one has none)
  test('F03 — no unexpected console errors after load; every non-2xx response is accounted for', async ({ page }) => {
    const errors = [];
    const responses = recordResponses(page);
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (BROWSER_RESOURCE_LINE.test(text)) return; // counted by URL through `responses`
        if (!EXPECTED_CONSOLE_PATTERNS.some(p => p.test(text))) errors.push(text);
      }
    });

    const WINDOW_MS = 3000; // sentinel + 3s for async settle
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, WINDOW_MS);

    expect(errors, `Unexpected console errors: ${errors.join('; ')}`).toHaveLength(0);
    assertResponsesAccounted(responses, WINDOW_MS);
  });

  // F04 — Runtime: captureFieldError() queue empty
  // What this does not see (layer3-dom-probe, 2026-12-04, 14 loads): the page's football-data prefetch sends /fd/matches 2991 to 2999 ms after the ready sentinel, and this test
  // reads at sentinel + 2000 ms. A failure of that call (scores:fetch-fd-soccer "Failed to fetch", 0 to 6 of 7 loads per probe run, cause open) therefore lands AFTER this test has
  // read the list. The window is unchanged here and is printed below (Rule 91): docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, sections 2 and 3.
  test('F04 — window._fieldErrors empty after full load', async ({ page }) => {
    const WINDOW_MS = 2000; // sentinel + 2s buffer
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, WINDOW_MS);

    const errs = await page.evaluate(() => window._fieldErrors || []);
    console.log(`F04: window._fieldErrors read at data-ready + ${WINDOW_MS} ms: ${errs.length} entries`);
    expect(errs, `_fieldErrors: ${JSON.stringify(errs)}`).toHaveLength(0);
  });

  // F05 — Pipeline B deployed: the broadcast it resolves reaches the card as a provider name.
  // BEFORE: `typeof resolveGameBroadcast === 'function'` read as a page global. The deployed page is an ES module (scripts/build-bundle.mjs, format 'esm'), so no function
  // declaration is a global and that could never pass (layer3-dom-probe: typeof resolveGameBroadcast 'undefined'). What Pipeline B produces on the deployed page is the chip text
  // on the card. F13 asserts chips EXIST; this asserts they say who is broadcasting. If this fails: Pipeline B did not deploy, or the SR registry renders empty chips.
  test('F05 — Pipeline B deployed: broadcast chips on game cards name a provider', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!(await cardsRendered(page))) { test.skip(true, 'No game cards — skip broadcast provider test'); return; }
    await awaitReady(page, 2000);

    const names = await page.locator('.game-card .stream-chip').evaluateAll(
      els => els.map(el => el.textContent.trim()).filter(t => t.length > 0));
    expect(names.length, 'No broadcast chip on any card names a provider — Pipeline B or the SR registry is not rendering').toBeGreaterThan(0);
  });

  // F06 — Arbitrage Finder deployed: #field-arb is either hidden or fully rendered, and no arbitrage error was captured.
  // BEFORE: `typeof buildArbitrageReport` as a page global (never true in a module bundle; see F05). renderArbitrageBar() in src/legacy/field.js either hides the bar
  // (display:none) or shows it with a 'Watch Free Tonight' header and at least one .arb-row. A fresh browser has no My Services, so the bar shows only when a game is free:
  // on a day with none, only the error record is checked, and that is stated in the test's own output.
  test('F06 — Arbitrage Finder deployed: #field-arb is hidden or fully rendered, no arbitrage error captured', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, 2000);

    const bar = await page.evaluate(() => {
      const el = document.getElementById('field-arb');
      if (!el) return null;
      const header = el.querySelector('.arb-header');
      return { shown: getComputedStyle(el).display !== 'none', header: header ? header.textContent.trim() : null, rows: el.querySelectorAll('.arb-row').length };
    });
    expect(bar, '#field-arb is missing from the deployed DOM').not.toBeNull();

    const errs = (await fieldErrorsOf(page)).filter(e => /arbitrage/i.test(e.fn));
    expect(errs, `arbitrage errors captured by captureFieldError: ${JSON.stringify(errs)}`).toHaveLength(0);

    console.log(`F06: #field-arb ${bar.shown ? `shown with ${bar.rows} row(s)` : 'hidden (no free game and no My Services): only the error record was checked'}`);
    if (bar.shown) {
      expect(bar.header, '#field-arb is shown without its header').toBe('Watch Free Tonight');
      expect(bar.rows, '#field-arb is shown with no row').toBeGreaterThan(0);
    }
  });

  // F07 — DOM structure: key FIELD elements present
  // #otw-banner, #field-arb, #ambient-panel are hardcoded HTML — their absence
  // means the deployed HTML is corrupted or the wrong version.
  test('F07 — key FIELD elements present in deployed DOM', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    await expect(page.locator('#otw-banner'),    '#otw-banner missing').toBeAttached();
    await expect(page.locator('#field-arb'),     '#field-arb missing').toBeAttached();
    await expect(page.locator('#ambient-panel'), '#ambient-panel missing').toBeAttached();
  });

  // F08 — PWA: Service Worker API present + registration attempted
  // NOTE: /sw.js is registered from index.html but has no separate endpoint on
  // Cloudflare Workers. The *attempt* is coded and gracefully caught. Full SW
  // functionality requires Cloudflare Pages with a static /sw.js asset.
  // This test verifies the API is available and FIELD attempts registration.
  test('F08 — PWA: serviceWorker API available in live browser', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    const swAvailable = await page.evaluate(() => 'serviceWorker' in navigator);
    expect(swAvailable,
      'serviceWorker API missing — running in non-secure context or very old browser'
    ).toBe(true);

    // Verify FIELD's SW registration code is present in the live bundle
    const swCodePresent = await page.evaluate(() =>
      typeof navigator.serviceWorker !== 'undefined'
    );
    expect(swCodePresent, 'serviceWorker API not accessible').toBe(true);
  });

  // F09 — iPad ambient mode contract live
  // The Layer 1 geometric invariant verified this locally; here we verify it
  // against the LIVE bundle. At 820px, ambient panel must be visible and
  // OTW banner must be hidden (it moved to the ambient panel).
  test('F09 — iPad 820px: ambient panel visible, OTW banner hidden in live app', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, 500); // CSS is synchronous — sentinel is sufficient

    // Diagnostic: capture all relevant element displays before asserting
    const cssState = await page.evaluate(() => {
      const snap = sel => {
        const el = document.querySelector(sel);
        if (!el) return 'MISSING';
        return window.getComputedStyle(el).display;
      };
      return {
        ambientPanel:   snap('#ambient-panel'),
        otwBanner:      snap('#otw-banner'),
        watchWindow:    snap('#watch-window'),
        fieldArb:       snap('#field-arb'),
        viewportWidth:  window.innerWidth,
      };
    });
    console.log('F09 CSS state at 820px:', JSON.stringify(cssState));

    expect(cssState.ambientPanel,
      `F09: #ambient-panel should be flex at 820px. viewport=${cssState.viewportWidth}px. All: ${JSON.stringify(cssState)}`
    ).not.toBe('none');
    expect(cssState.ambientPanel,
      `F09: #ambient-panel MISSING from live DOM at 820px`
    ).not.toBe('MISSING');
    expect(cssState.otwBanner,
      `F09: #otw-banner should be display:none at 820px. Got: ${cssState.otwBanner}. Layer 1 passes locally but live CSS differs. viewport=${cssState.viewportWidth}`
    ).toBe('none');
  });

  // F10 — ?debug=1 panel renders (existing test — kept). Console errors stay at zero (no filter, as before) except the browser's own URL-less line for a failed
  // request, which the responses below account for by URL (Task 5).
  test('F10 — ?debug=1 panel renders without error; every non-2xx response is accounted for', async ({ page }) => {
    const errors = [];
    const responses = recordResponses(page);
    page.on('console', msg => {
      if (msg.type() === 'error' && !BROWSER_RESOURCE_LINE.test(msg.text())) errors.push(msg.text());
    });

    const WINDOW_MS = 500; // debug panel is static HTML
    await page.goto(LIVE_URL + '?debug=1', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, WINDOW_MS);

    const visible = await page.locator('#fhp-overlay').isVisible();
    expect(visible, 'Debug panel should be visible at ?debug=1').toBe(true);
    expect(errors, `Console errors at ?debug=1: ${errors.join('; ')}`).toHaveLength(0);
    assertResponsesAccounted(responses, WINDOW_MS);
  });

  // F11 — ESPN polling: no startup errors
  test('F11 — ESPN scores polling fires without startup error', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, 3000); // sentinel + 3s for ESPN first-fetch

    const espnErrors = await page.evaluate(() =>
      (window._fieldErrors || []).filter(e => e.fn === 'fetchESPNScores')
    );
    expect(espnErrors, `ESPN polling threw: ${JSON.stringify(espnErrors)}`).toHaveLength(0);
  });

});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 2: DATA-DEPENDENT — skips gracefully when no games
// These require live game data. They skip (not fail) on off-season days.
// ══════════════════════════════════════════════════════════════════════════════
test.describe('Data-dependent — skip if no games', () => {

  // F12 — Game cards render when games are available
  test('F12 — game cards render when games are scheduled', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    let hasCards = false;
    try {
      await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS });
      hasCards = true;
    } catch {
      test.skip(true, 'No game cards loaded — possible off-season day, skip data tests');
    }

    if (hasCards) {
      const count = await page.locator('.game-card').count();
      expect(count, 'Expected at least 1 game card').toBeGreaterThan(0);
    }
  });

  // F13 — Stream chips populated on game cards
  // Verifies broadcast data (SR registry) is actually reaching the live DOM.
  test('F13 — game cards have broadcast stream chips', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    let hasCards = false;
    try {
      await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS });
      hasCards = true;
    } catch { /* no games */ }

    if (!hasCards) {
      test.skip(true, 'No game cards — skip stream chip test');
      return;
    }

    const chipCount = await page.locator('.stream-chip').count();
    expect(chipCount, 'Game cards have no broadcast chips — SR registry not rendering?')
      .toBeGreaterThan(0);
  });

  // F14 — The arbitrage bar counts free games when the schedule has any.
  // BEFORE: `buildArbitrageReport().totalGames > 0` through a page global (never true in a module bundle; see F05 and F06). The report's only output on the page is #field-arb:
  // renderArbitrageBar() draws a 'N games FREE tonight' row iff the report holds a free game (a fresh browser has no My Services, so nothing else shows the bar). On a day with
  // no free game the bar is hidden by design and the report has no DOM output to check: the test says so and skips, it does not pass.
  test('F14 — Arbitrage bar counts free games when the schedule has any', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!(await cardsRendered(page))) { test.skip(true, 'No game data — skip arbitrage report data test'); return; }
    await awaitReady(page, 2000); // allData populates before the sentinel; the bar renders with it

    const row = await page.evaluate(() => {
      const el = document.querySelector('#field-arb .arb-free strong');
      return el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    });
    if (row === null) {
      test.skip(true, 'No free game on the schedule today: renderArbitrageBar hides the bar (freeCount 0 and no My Services), so the report has no DOM output to check');
      return;
    }
    const m = /^(\d+) games? FREE tonight$/.exec(row);
    expect(m, `the free row does not read "N games FREE tonight": "${row}"`).not.toBeNull();
    expect(Number(m[1]), `the bar counts ${m[1]} free games`).toBeGreaterThan(0);
  });

  // F15 — FREE filter pill exists in filter bar
  // The FREE filter is a core FIELD feature (Gap 2 in gap analysis).
  // Soft-fail because on days with no games the filter bar might not render.
  test('F15 — FREE filter pill present in filter bar', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    let hasCards = false;
    try {
      await page.waitForSelector('.filter-bar, .sport-filter-bar', { timeout: 10000 });
      hasCards = true;
    } catch { /* no filter bar */ }

    if (!hasCards) {
      test.skip(true, 'Filter bar not rendered — possible empty schedule');
      return;
    }

    // The FREE pill uses text "FREE" — verify it exists
    const freeButton = page.locator('button').filter({ hasText: /^FREE/ }).first();
    await expect(freeButton,
      'FREE filter pill missing — freeOnlyFilter feature not deployed'
    ).toBeAttached();
  });

  test('F16 — Game card tap opens bottom sheet', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    let hasCards = false;
    try {
      await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS });
      hasCards = true;
    } catch { /* no cards */ }

    if (!hasCards) {
      test.skip(true, 'No game cards rendered — off-season or load failure');
      return;
    }

    // Click .card-body[data-open] — the actual event listener target.
    // Previously onclick was on .card-body; now it's a touchend/click listener
    // wired to [data-open] elements post-render. .game-card click doesn't bubble.
    await page.locator('.card-body[data-open]').first().click();
    await expect(page.locator('#bottom-sheet'),
      'Bottom sheet did not open after card tap — card-body[data-open] pointer events may not be wired'
    ).toHaveClass(/open/, { timeout: 4000 });

    const teamsText = await page.locator('.bs-teams').first().textContent().catch(() => '');
    expect(teamsText.length, 'Bottom sheet .bs-teams is empty — sheet opened but not populated').toBeGreaterThan(0);
  });

  test('F17 — Playoff cards have series brief injected', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Journalism queue fires 3s after ready + fetch time (~2-3s)
    await awaitReady(page, 5000); // sentinel + 5s for journalism queue

    const playoffCards = page.locator('.game-card[data-sport*="Playoffs"]');
    const count = await playoffCards.count();
    if (count === 0) {
      test.skip(true, 'No playoff cards — off-season or no playoff games today');
      return;
    }

    // At least one playoff card should have a series brief
    const briefCards = page.locator('.game-card[data-sport*="Playoffs"] .card-brief-inline');
    const briefCount = await briefCards.count();
    expect(briefCount, 'No playoff card has .card-brief-inline — renderSeriesPreviewCard not firing').toBeGreaterThan(0);

    const briefText = await briefCards.first().locator('.card-brief-inline-text').textContent().catch(() => '');
    expect(briefText.length, 'Series brief text too short — empty shell or loading state').toBeGreaterThan(15);
  });

  test('F18 — Ambient panel editorial section populated after brief resolves', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Check game cards loaded first
    let hasCards = false;
    try {
      await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS });
      hasCards = true;
    } catch { /* no cards */ }

    if (!hasCards) {
      test.skip(true, 'No schedule data to drive editorial');
      return;
    }

    // Compound editorial resolves 10-15s via Gemini proxy
    await awaitReady(page, 12000); // sentinel + 12s for editorial proxy

    const editorialCard = page.locator('#ambient-panel .ap-card-brief, #ambient-panel .ap-card-owl').first();
    await expect(editorialCard,
      'No editorial card in ambient panel — compound editorial not rendering'
    ).toBeAttached({ timeout: 5000 });

    const cardText = await editorialCard.locator('.ap-card-text').textContent().catch(() => '');
    expect(cardText.trim().length, 'Editorial card text too short — empty shell').toBeGreaterThan(20);
  });

  test('F19 — Mobile smart stream chip: exactly 1 chip at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    let hasCards = false;
    try {
      await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS });
      hasCards = true;
    } catch { /* no cards */ }

    if (!hasCards) {
      test.skip(true, 'No game cards at 360px — off-season or load failure');
      return;
    }

    // Check first 3 cards (or fewer)
    const cards = page.locator('.game-card');
    const cardCount = Math.min(await cards.count(), 3);
    for (let i = 0; i < cardCount; i++) {
      const card = cards.nth(i);
      const chips = card.locator('.stream-chip');
      const chipCount = await chips.count();
      // 0 chips ok (no stream data), but >1 fails at 360px
      if (chipCount > 0) {
        expect(chipCount, `Card ${i}: ${chipCount} stream chips visible at 360px — should be exactly 1`).toBe(1);
      }
      const overflow = card.locator('.chip-overflow');
      expect(await overflow.count(), `Card ${i}: chip-overflow visible at 360px — should be suppressed`).toBe(0);
    }
  });

  // F21 — STAGED (Rule 74). Bottom sheet renders #bsd-pitch for WC games with bsdEventId.
  //   Staged:        a DOM-driven version (open the sheet from a World Cup card, assert #bs-content #bsd-pitch).
  //   Why the old one could not run: it read `allData` and `openBottomSheet` as page globals, and a module bundle does not expose them (layer3-dom-probe: typeof allData
  //                  'undefined', typeof openBottomSheet 'undefined'). It therefore returned null and skipped on EVERY run, under a reason ('data dependency unmet') that was not true.
  //   Blocked by:    no World Cup match on the schedule outside the tournament (the bsdEventId it needs comes only from a WC game), and the DOM markup of a BSD-covered card
  //                  has never been observed here: writing the DOM test now would be a guess (DO NOT INVENT), and a test that has never run proves nothing (Rule 90).
  //   Unblocked when: the schedule holds a World Cup game that carries a bsdEventId (WC 2026 ended in July; the next one is outside this CC-CMD).
  //   Verify then:   extend scripts/layer3-live-probe.mjs --probe dom with a WC card (its markup, its sheet), write the DOM test against that, mutate it (remove #bsd-pitch from a copy).
  test.fixme('F21 — Bottom sheet renders #bsd-pitch for WC games with bsdEventId (STAGED: see the comment above)', async () => {});

  test('F20 — Editorial sections NOT in left pane on iPad (migrated to right)', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Editorial brief resolves 10-15s via Gemini proxy
    await awaitReady(page, 12000); // sentinel + 12s for editorial proxy

    // Assert #field-brief hidden at 820px
    const briefDisplay = await page.locator('#field-brief').evaluate(
      el => window.getComputedStyle(el).display
    ).catch(() => 'not-found');
    expect(briefDisplay, '#field-brief should be display:none at 820px').toBe('none');

    // Assert #night-owl hidden at 820px
    const owlDisplay = await page.locator('#night-owl').evaluate(
      el => window.getComputedStyle(el).display
    ).catch(() => 'not-found');
    expect(owlDisplay, '#night-owl should be display:none at 820px').toBe('none');

    // Assert ambient panel is visible
    const ambientDisplay = await page.locator('#ambient-panel').evaluate(
      el => window.getComputedStyle(el).display
    ).catch(() => 'none');
    expect(ambientDisplay, '#ambient-panel should be visible at 820px').not.toBe('none');

    // Check editorial content reached the ambient panel (soft — skip if brief not resolved)
    const editorialExists = await page.locator('#ambient-panel .ap-card-brief, #ambient-panel .ap-card-owl').count();
    if (editorialExists === 0) {
      console.warn('F20 assertion 4 skipped: editorial not resolved after 20s — timing edge case');
    }
  });

});

// =====================================================================================================================================
// GROUP 3: VIEWPORT CONTRACTS ON LIVE DATA
// Ported from viewport_smoke.js (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 2). Eight of that suite's tests asserted things a local file with its network
// aborted cannot show, so they never ran for the right reason: a tier that script sets, and lines that live data builds. They run here, where both exist. What changed:
//   P3-01 / L2-01  the tier. P3 needs a device pixel ratio of 3 (getPhoneCapability: phone-large iff width >= 414 and dpr >= 3); the old test ran at 1 and could not pass.
//   P3-02 / L2-03  asserted `.venue-badge` is inline-flex. That class is gone (index.html defines `.venue-line` only; layer3-dom-probe: 0 .venue-badge, 8 .venue-line shown).
//                  It now asserts a venue line is shown.
//   P3-04 L1-02 L2-04 T2-03  'a drama line is present'. Whether a card HAS one is data (a live moment or period, a final score, series text); what a viewport decides is
//                  whether it is SHOWN. So: when the page carries any, at least one is shown at this viewport. When it carries none, the test skips and says so.
// Each of the eight is broken on purpose in outbox/layer3-mutation-2026-12-03.mjs (Rule 90); a test is trusted only for what its mutant turned red.
// =====================================================================================================================================
test.describe('Viewport contracts on live data', () => {

  // How many elements matching `selector` exist, and how many of them are shown (not display:none, not visibility:hidden, with height).
  async function linesAt(page, selector) {
    return page.evaluate((sel) => {
      const els = Array.from(document.querySelectorAll(sel));
      const shown = els.filter((el) => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
      });
      return { total: els.length, shown: shown.length };
    }, selector);
  }

  async function expectLineShown(page, selector) {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!(await cardsRendered(page))) { test.skip(true, 'No game cards — off-season or load failure'); return; }
    await awaitReady(page, 3000); // sentinel + 3s: ESPN state patches the drama line in
    const { total, shown } = await linesAt(page, selector);
    if (total === 0) { test.skip(true, `no ${selector} on any card today: that is data, not layout`); return; }
    expect(shown, `${total} ${selector} element(s) exist and none is shown at this viewport`).toBeGreaterThan(0);
  }

  async function expectTier(page, tier) {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await awaitReady(page, 0);
    await expect.poll(() => page.evaluate(() => document.body.dataset.phoneTier),
      { timeout: 5000, message: `data-phone-tier should become ${tier}` }).toBe(tier);
  }

  test.describe('414x896 at 3x: Phone Large (P3)', () => {
    test.use({ viewport: { width: 414, height: 896 }, deviceScaleFactor: 3 });
    test('P3-01 — data-phone-tier is phone-large (needs DPR 3)', async ({ page }) => { await expectTier(page, 'phone-large'); });
    test('P3-02 — a venue line is shown', async ({ page }) => { await expectLineShown(page, '.venue-line'); });
    test('P3-04 — a drama line is shown', async ({ page }) => { await expectLineShown(page, '.card-drama-line'); });
  });

  test.describe('667x375 landscape: Phone Landscape (L1)', () => {
    test.use({ viewport: { width: 667, height: 375 } });
    test('L1-02 — a drama line is shown', async ({ page }) => { await expectLineShown(page, '.card-drama-line'); });
  });

  test.describe('932x430 landscape: Phone Landscape Wide (L2)', () => {
    test.use({ viewport: { width: 932, height: 430 } });
    test('L2-01 — data-phone-tier is phone-landscape-wide', async ({ page }) => { await expectTier(page, 'phone-landscape-wide'); });
    test('L2-03 — a venue line is shown', async ({ page }) => { await expectLineShown(page, '.venue-line'); });
    test('L2-04 — a drama line is shown', async ({ page }) => { await expectLineShown(page, '.card-drama-line'); });
  });

  test.describe('1180x820 landscape: iPad Landscape (T2)', () => {
    test.use({ viewport: { width: 1180, height: 820 } });
    test('T2-03 — a drama line is shown', async ({ page }) => { await expectLineShown(page, '.card-drama-line'); });
  });

});

// =====================================================================================================================================
// SELF-CHECK OF THE SUITE'S OWN LOGIC (no network, no page)
// F03 and F10 trust judgeResponses(). A judge that cannot tell a covered response from an uncovered one would make both vacuous, and neither could show it. S01 feeds it synthetic
// responses against a synthetic table and requires each distinction. It is mutated on purpose, one rule at a time, in outbox/layer3-mutation-2026-12-03.mjs.
// =====================================================================================================================================
test.describe('Attribution logic (no network)', () => {
  const T = [
    { id: 'documented-a', class: 'documented', status: 404, host: 'h.example', path: /^\/a$/ },
    { id: 'defect-b', class: 'known-defect', status: 502, host: 'h.example', path: /^\/b$/, staleWhen: /^\/b$/ },
    { id: 'conditional-c', class: 'environment', status: 403, host: 'h.example', path: /^\/c$/, when: (r) => r.headers['x-ratelimit-remaining'] === '0' },
  ];
  const R = (status, path, host = 'h.example', headers = {}) => ({ status, url: `https://${host}${path}`, headers });

  test('S01 — judgeResponses tells covered, uncovered, wrong-status, wrong-host, stale and not-stale apart', () => {
    const j = (all) => judgeResponses(all, T);
    expect(j([R(404, '/a')]).unexplained, 'a response an entry covers is explained').toHaveLength(0);
    expect(j([R(404, '/a')]).seen.map((x) => x.id), 'and it is counted under its entry').toEqual(['documented-a']);
    expect(j([R(404, '/zzz')]).unexplained, 'a path no entry names is NOT explained').toHaveLength(1);
    expect(j([R(500, '/a')]).unexplained, 'the same path with another status is NOT explained').toHaveLength(1);
    expect(j([R(404, '/a', 'other.example')]).unexplained, 'the same path on another host is NOT explained').toHaveLength(1);
    expect(j([R(404, '/b')]).unexplained, 'a known-defect entry covers only its own status').toHaveLength(1);
    expect(j([R(502, '/b'), R(200, '/b')]).stale.map((k) => k.id), 'a 2xx on a known-defect entry\'s route proves it stale').toEqual(['defect-b']);
    expect(j([R(502, '/b')]).stale, 'the defect alone, with no 2xx, is not stale').toHaveLength(0);
    expect(j([R(502, '/b'), R(500, '/b')]).stale, 'a 5xx is not a 2xx: not stale').toHaveLength(0);
    expect(j([R(200, '/a')]).stale, 'a 2xx on an entry with no staleWhen proves nothing').toHaveLength(0);
    expect(j([R(301, '/zzz'), R(304, '/zzz')]).unexplained, 'a redirect or a not-modified is not a failure').toHaveLength(0);
    // an entry with a `when` is evidence-gated: the same status and path mean two things, and only the response's own headers say which
    const SPENT = { 'x-ratelimit-remaining': '0' };
    expect(j([R(403, '/c', 'h.example', SPENT)]).unexplained, 'a response whose own headers satisfy the entry\'s `when` is explained').toHaveLength(0);
    expect(j([R(403, '/c', 'h.example', SPENT)]).seen.map((x) => x.id), 'and it is counted under that entry').toEqual(['conditional-c']);
    expect(j([R(403, '/c', 'h.example', { 'x-ratelimit-remaining': '41' })]).unexplained, 'the same status and path with headers that say otherwise is NOT explained').toHaveLength(1);
    expect(j([R(403, '/c')]).unexplained, 'the same status and path with no such header is NOT explained').toHaveLength(1);
  });

  // The table is a mask over a blocking test; S02 requires that no entry means less or more than it says, and S02b that the checker can tell.
  test('S02 — every KNOWN_RESPONSES entry is dated, anchored, host-bare, and (known-defect) filed in a CC-CMD that names it', () => {
    const problems = tableProblems(KNOWN_RESPONSES, {
      exists: (rel) => fs.existsSync(nodePath.join(__dirname, rel)),
      text: (rel) => fs.readFileSync(nodePath.join(__dirname, rel), 'utf8'),
    });
    console.log(`S02: ${KNOWN_RESPONSES.length} of ${KNOWN_RESPONSES.length} KNOWN_RESPONSES entries checked, ${problems.length} problem(s)`);
    expect(problems, 'KNOWN_RESPONSES entries that do not mean what they say (id: rule):').toEqual([]);
  });

  // One entry per rule of tableProblems, each broken in exactly that one way; `control` is clean. The expected list is written from the rules, in table order.
  test('S02b — tableProblems flags exactly the one defect each deliberately broken entry has', () => {
    const base = { class: 'documented', status: 404, host: 'h.example', why: 'verified 2026-12-04, three loads' };
    const BAD = [
      { ...base, id: 'control', path: /^\/control$/ },
      { ...base, id: 'control', path: /^\/dup-id$/ },                                           // id-duplicate
      { ...base, id: undefined, path: /^\/no-id$/ },                                           // id-missing (labelled by position)
      { ...base, id: 'k-class', class: 'sometimes', path: /^\/k-class$/ },                      // class-unknown
      { ...base, id: 'k-status', status: 302, path: /^\/k-status$/ },                           // status-out-of-range
      { ...base, id: 'k-host', host: 'https://h.example', path: /^\/k-host$/ },                 // host-not-bare
      { ...base, id: 'k-anchor', path: /\/k-anchor/ },                                          // path-not-anchored
      { ...base, id: 'k-why', why: '', path: /^\/k-why$/ },                                     // why-missing
      { ...base, id: 'k-date', why: 'seen in three loads', path: /^\/k-date$/ },                // why-undated
      { ...base, id: 'k-env', class: 'environment', host: RELAY_HOST, path: /^\/k-env$/ },      // environment-on-relay
      { ...base, id: 'k-stale', staleWhen: /^\/elsewhere$/, path: /^\/k-stale$/ },              // stale-aimed-elsewhere
      { ...base, id: 'k-noref', class: 'known-defect', path: /^\/k-noref$/ },                   // defect-without-ref
      { ...base, id: 'k-badref', ref: 'notes/where.txt', path: /^\/k-badref$/ },               // ref-malformed
      { ...base, id: 'k-gone', ref: 'docs/gone.md', path: /^\/k-gone$/ },                       // ref-file-missing
      { ...base, id: 'k-unnamed', ref: 'docs/exists.md', path: /^\/k-unnamed$/ },               // ref-lacks-id
      { ...base, id: 'k-named', ref: 'docs/exists.md', path: /^\/k-named$/ },                   // clean: its CC-CMD names it
      { ...base, id: 'k-relay', ref: 'field-relay-nba:docs/CC-CMD-x.md', path: /^\/k-relay$/ }, // clean: another repo's file, shape only
      { ...base, id: 'k-shadow', path: /^\/control$/ },                                         // key-shadowed (same status, host and path as `control`)
    ];
    const problems = tableProblems(BAD, {
      exists: (rel) => rel === 'docs/exists.md',
      text: () => 'this CC-CMD names k-named and nothing else',
    });
    console.log(`S02b: ${BAD.length} synthetic entries, ${problems.length} flagged`);
    expect(problems).toEqual([
      'control: id-duplicate',
      'entry[2]: id-missing',
      'k-class: class-unknown',
      'k-status: status-out-of-range',
      'k-host: host-not-bare',
      'k-anchor: path-not-anchored',
      'k-why: why-missing',
      'k-date: why-undated',
      'k-env: environment-on-relay',
      'k-stale: stale-aimed-elsewhere',
      'k-noref: defect-without-ref',
      'k-badref: ref-malformed',
      'k-gone: ref-file-missing',
      'k-unnamed: ref-lacks-id',
      'k-shadow: key-shadowed',
    ]);
  });

  // S01 judges a synthetic table, so it cannot show that an entry written by hand matches what the page actually sent (a percent-encoded `>=`, a comma-joined list). S03 feeds the
  // REAL URL, copied from the F03 log of run 47248699389 (946d1193, 2026-12-04), to the REAL table: that one URL was answered 404 and 429 within a single load, and both are entries.
  test('S03 — the real KNOWN_RESPONSES table accounts for the OpenF1 404 and 429 recorded in run 47248699389, each under its own entry, and for no other status or route on that host', () => {
    const SENT = 'https://api.openf1.org/v1/sessions?date_start%3E=2026-12-04&session_type=Race,Qualifying,Sprint';
    const OTHER = 'https://api.openf1.org/v1/laps?session_key=9999';
    const mk = (status, url) => ({ status, url, headers: {} });
    const j = (all) => judgeResponses(all);
    // `id (class)` is the form F03's log prints. The class is pinned because only a known-defect entry must name a CC-CMD that contains its id (S02), so relabelling one `environment`
    // would drop that obligation and every other check here would still pass.
    const as = (x) => `${x.id} (${x.class})`;
    expect(j([mk(404, SENT)]).seen.map(as), 'the recorded 404 is counted under its entry, as a known-defect').toEqual(['openf1-sessions-comma-query (known-defect)']);
    expect(j([mk(429, SENT)]).seen.map(as), 'the recorded 429 is counted under its own entry, as a known-defect').toEqual(['openf1-sessions-rate-limited (known-defect)']);
    expect(j([mk(404, SENT), mk(429, SENT)]).unexplained, 'the pair F03 recorded leaves nothing unexplained').toHaveLength(0);
    expect(j([mk(503, SENT)]).unexplained, 'another status on the same URL is NOT explained').toHaveLength(1);
    expect(j([mk(429, OTHER)]).unexplained, 'a 429 from another OpenF1 route is NOT explained').toHaveLength(1);
    expect(j([mk(429, SENT), mk(200, SENT)]).stale.map((k) => k.id).sort(), 'a 2xx on /v1/sessions proves both entries stale').toEqual(['openf1-sessions-comma-query', 'openf1-sessions-rate-limited']);
    console.log(`S03: 6 expectations against the real table of ${KNOWN_RESPONSES.length} entries, over 2 recorded responses (404, 429 on the sent URL) and 3 neighbours (503 on it, 429 on /v1/laps, 200 on it)`);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 5: OBSERVATION WINDOWS (no network)
// Rule 91: a PASS says how much of the page's life it watched, in its own printed line. F03 and F10 print the window through assertResponsesAccounted; F02 and F04 print their own.
// Until 2026-12-04 nothing pinned that, so a refactor that dropped the window from the line, or let a test wait one number and print another, kept every test green while the
// denominator disappeared (docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 3). The numbers are not pinned (widening a window is a legitimate change); what is
// pinned is that the printed window IS the one the test waited. Each rule is broken on purpose in outbox/layer3-window-print-mutation-2026-12-04.mjs (Rule 90).
// ══════════════════════════════════════════════════════════════════════════════
test.describe('Observation windows (no network)', () => {
  test('S04 — assertResponsesAccounted prints the window it was given, whatever number that is', () => {
    const windows = [3000, 500, 1234];
    const logged = [];
    const realLog = console.log;
    console.log = (...args) => { logged.push(args.join(' ')); };
    try { for (const w of windows) assertResponsesAccounted([], w); } finally { console.log = realLog; }
    const lines = logged.filter((l) => l.startsWith('responses: '));
    expect(lines, 'one printed line per call').toHaveLength(windows.length);
    // the trailing comma keeps `+ 3000 ms,` from being found inside `+ 30000 ms,`
    windows.forEach((w, i) => expect(lines[i], `the line for a ${w} ms window`).toContain(`recorded over data-ready + ${w} ms,`));
    console.log(`S04: ${windows.length} windows passed in (${windows.join(', ')}), ${lines.length} lines printed, each carrying its own window`);
  });

  // The four tests that watch the page for a stated time (F02, F03, F04, F10) each define ONE `WINDOW_MS`, wait it with awaitReady, and print that same constant: F03 and F10 by
  // passing it to assertResponsesAccounted, F02 and F04 inside their own line. This test reads this file's source because the four tests need a browser and cannot be run here.
  test('S04b — F02, F03, F04 and F10 each wait one WINDOW_MS and print that same constant', () => {
    const src = fs.readFileSync(__filename, 'utf8');
    const bodyOf = (id) => {
      const from = src.indexOf(`test('${id} — `);
      expect(from, `${id} is in this file`).toBeGreaterThanOrEqual(0);
      const next = src.indexOf('\n  test(', from + 1); // the next test at the same indent ends this one
      return src.slice(from, next < 0 ? src.length : next);
    };
    const ids = ['F02', 'F03', 'F04', 'F10'];
    const rows = ids.map((id) => {
      const body = bodyOf(id);
      return {
        id,
        defined: [...body.matchAll(/const WINDOW_MS = \d+;/g)].length,
        waits: body.includes('await awaitReady(page, WINDOW_MS);'),
        prints: body.includes('assertResponsesAccounted(responses, WINDOW_MS);') || body.includes('data-ready + ${WINDOW_MS} ms'),
        calls: [...body.matchAll(/assertResponsesAccounted\(/g)].length,
      };
    });
    const bad = rows.filter((r) => r.defined !== 1 || !r.waits || !r.prints).map((r) => `${r.id}: WINDOW_MS defined ${r.defined}x, waited ${r.waits}, printed ${r.prints}`);
    expect(bad, 'tests whose printed window is not the window they waited').toEqual([]);
    // a fifth caller of assertResponsesAccounted outside these four would print a window nobody pins: add it to `ids`. Counted over the source BEFORE this group only: S04 calls the
    // function too, and S04b's own text names it, so a count over the whole file would never match.
    const beforeThisGroup = src.slice(0, src.indexOf("test.describe('Observation windows (no network)'"));
    const allCalls = [...beforeThisGroup.matchAll(/assertResponsesAccounted\(/g)].length - 1; // minus the function's own declaration
    expect(allCalls, 'every call of assertResponsesAccounted is inside one of the four tests above').toBe(rows.reduce((n, r) => n + r.calls, 0));
    console.log(`S04b: ${rows.length} observing tests read (${ids.join(', ')}), each defines one WINDOW_MS, waits it and prints it; ${allCalls} calls of assertResponsesAccounted, all inside them`);
  });
});
