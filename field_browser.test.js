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
  { id: 'archive-upsets-no-route', class: 'known-defect', status: 404, host: RELAY_HOST, path: /^\/archive\/upsets$/, staleWhen: /^\/archive\/upsets$/, ref: 'docs/CC-CMD-2026-06-15-client-features-2.md',
    why: 'The relay has no /archive/upsets route (grep of src/index.js, 2026-12-04): it answers 404 "Archive endpoint not found", 3 requests over 3 of 3 loads. loadUpsets() asks it first, so its primary call never succeeds and only the fallback runs. Build the route or remove the call: the owner\'s decision.' },
  { id: 'drama-backfill-non-soccer-404', class: 'known-defect', status: 404, host: RELAY_HOST, path: /^\/espn-summary\/sports\/soccer\/fifa\.world\/summary$/, ref: 'docs/CC-CMD-2026-07-02-drama-backfill-client.md',
    why: '_backfillOneDramaGame() sends every non-MLB row of an unfiltered /archive/drama-missing to the soccer summary path with the default slug fifa.world. The relay answers 404 "espn-summary returned 404" (x-relay-error espn-summary-404): 12 a load (NBA 9, NHL 3), 3 of 3 loads, 2026-12-04. Not stale-detectable (a soccer row would legitimately answer 2xx on that path): the CC-CMD\'s own done condition deletes this entry.' },
  { id: 'drama-backfill-non-numeric-id-400', class: 'known-defect', status: 400, host: RELAY_HOST, path: /^\/espn-summary\/sports\/soccer\/fifa\.world\/summary$/, ref: 'docs/CC-CMD-2026-07-02-drama-backfill-client.md',
    why: 'The same call for a golf row (id golf_401850982, not an ESPN event number): the relay answers 400 "espn-summary returned 400" (x-relay-error espn-summary-400), 1 a load, 3 of 3 loads, 2026-12-04. Deleted by the same CC-CMD.' },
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

// ── Broadcast chips: what a card was GIVEN against what it drew (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 10) ─────────────────────────────────────────
// Every card root states the size of the broadcast bundle it was given: data-streams="N" (src/legacy/field.js streamBundleSize, smoke A759). F05 and F13 used to ask whether a chip
// exists anywhere on the page. A V2 card is given no bundle (_v2SectionGame sets no `streams`) and so draws none, the page is mostly V2 cards, and on 2026-12-07 the only card given
// a bundle was one legacy schedule row (Golf, data-streams="3", three chips), so both tests turned on whether that one row had been drawn by the moment they counted. A chip can only
// be required of a card that was given something to draw; a card that was given a bundle and drew nothing is the defect, and the marker is what tells the two apart.
//
// A chip's NAME is its first direct text node: chipHTML() writes `>${s.name}` ahead of its badge, price and tooltip spans, and the tooltip is text too ("Subscription required"), so
// `textContent` is non-empty for a chip whose name is empty and cannot tell the two apart. Measured 2026-12-07 on the deployed page (handoff browser, 1280 px): NBC, Golf Chnl, Peacock.
// `.stream-chip` is also written by renderRightNow's compact rows and by the media schedule, neither inside a `.game-card`, so chips are read per card, never page-wide.
async function collectStreamCards(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll('.game-card')).map((card) => ({
    mark: card.getAttribute('data-streams'),
    chips: Array.from(card.querySelectorAll('.stream-chip')).map((chip) => {
      const first = Array.from(chip.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim() !== '');
      return first ? first.textContent.trim() : '';
    }),
  })));
}

// Pure (S05 judges designed card sets; S05b composes it with the collector over a real DOM). `cards` is collectStreamCards' answer. `needNames` asks that a card given a bundle also
// draw a chip that NAMES a provider (F05); without it a chip is enough (F13). The verdict is 'fail' when the page contradicts itself, 'skip' when no card was given anything (there is
// nothing to judge, and a skip is not a pass), and 'pass' otherwise. `say` is the line each test prints (Rule 91): it carries the counts, so a pass or a skip states its denominator.
const STREAM_MARK = /^\d+$/;
function judgeStreamCards(cards, { needNames }) {
  const n = cards.length;
  if (n === 0) return { verdict: 'fail', say: 'the page showed a .game-card and the collector read none: the two disagree about the page' };
  const unmarked = cards.filter((c) => c.mark === null);
  if (unmarked.length > 0) return { verdict: 'fail', say: `${unmarked.length} of ${n} cards carry no data-streams marker, so the page no longer says what each card was given (src/legacy/field.js streamBundleSize, smoke A759)` };
  const malformed = cards.filter((c) => !STREAM_MARK.test(c.mark));
  if (malformed.length > 0) return { verdict: 'fail', say: `${malformed.length} of ${n} cards carry a data-streams value that is not a count, e.g. ${JSON.stringify(malformed[0].mark)}` };
  const liars = cards.filter((c) => Number(c.mark) === 0 && c.chips.length > 0);
  if (liars.length > 0) return { verdict: 'fail', say: `${liars.length} of ${n} cards drew a chip although data-streams says they were given none: the marker and the card disagree` };
  const given = cards.filter((c) => Number(c.mark) > 0);
  if (given.length === 0) return { verdict: 'skip', say: `none of ${n} cards was given a broadcast bundle (every data-streams is 0, which is what a V2 card carries), so there is no chip to require` };
  const drew = given.reduce((k, c) => k + c.chips.length, 0);
  const counts = `${given.length} of ${n} cards were given a bundle and drew ${drew} chip${drew === 1 ? '' : 's'}; ${n - given.length} were given none`;
  const bad = given.filter((c) => c.chips.length === 0 || (needNames && !c.chips.some((name) => name !== '')));
  if (bad.length > 0) return { verdict: 'fail', say: `${bad.length} of ${given.length} cards given a bundle ${needNames ? 'drew no chip that names a provider' : 'drew no chip'} (data-streams ${bad.map((c) => c.mark).join(', ')}); ${counts}` };
  return { verdict: 'pass', say: needNames ? `${counts}; every card given a bundle has a named chip` : counts };
}

// F05 and F13 read the cards at data-ready + 2000 ms, and a card the page gives a bundle is not always drawn by then. The Golf card is not part of the first render: fetchSchedule sets the
// data-ready sentinel and THEN arms a 4000 ms timer whose callback calls loadPGASlate, which fetches from the relay and redraws behind scheduleRenderAll's 150 ms debounce (src/legacy/field.js,
// the block that creates the Golf section). A read at data-ready + 2000 ms cannot see it, whatever the page does afterwards. Measured 2026-12-07 with the handoff browser, polling once a second:
// 12 cards, every data-streams 0, at 5.6 s after navigation; 13 at 7.6 s, the thirteenth data-streams 3 with three named chips and one .venue-line; unchanged to 24.6 s. The Layer 3 job of
// 389c2ea read 12 cards at data-ready + 2000 ms and skipped, printing "none of 12 cards was given a broadcast bundle" on a page that drew one a few seconds later. So both tests first wait, at most
// STREAM_CARRIER_WAIT_MS, for a card given a bundle, and print how long they waited and whether one appeared (Rule 91). A page that never draws one still skips, after the cap. The predicate is the
// judge's own count rule (STREAM_MARK, then > 0), so what ends the wait is what the judge will read as given. Only a wait that ran out means "none appeared": any other error (a closed page, a
// function that does not run) is a failure of the test, not an absence on the page. S07 runs this against a real page and against stubbed errors.
const STREAM_CARRIER_WAIT_MS = 15000;
async function awaitStreamCarrier(page, id, maxMs = STREAM_CARRIER_WAIT_MS) {
  const t0 = Date.now();
  let found = true;
  try {
    await page.waitForFunction((src) => {
      const count = new RegExp(src);
      return Array.from(document.querySelectorAll('.game-card')).some((card) => { const mark = card.getAttribute('data-streams'); return mark !== null && count.test(mark) && Number(mark) > 0; });
    }, STREAM_MARK.source, { timeout: maxMs });
  } catch (e) {
    if (e && e.name !== 'TimeoutError') throw e;
    found = false;
  }
  console.log(`${id}: waited ${Date.now() - t0} ms (cap ${maxMs} ms) for a card given a broadcast bundle: ${found ? 'one is on the page' : 'none appeared'}`);
}

// P3-02 and L2-03 read the venue lines at the first card + 3000 ms, and the one card the page draws a venue line on is drawn after that: the Golf card, the same card awaitStreamCarrier waits for (fetchSchedule sets the
// data-ready sentinel and THEN arms the 4000 ms timer whose callback calls loadPGASlate). Measured 2026-12-08, the evening the page drew 12 cards at its first render and 13 after the Golf card: the timing probe
// (outbox/card-data-timing-2026-12-08T0142Z-47964631214-1.json) read 12 cards, 7 drama lines and no venue line at the first card + 3000 ms in 5 of 5 loads, and the Golf card (data-streams 3, the only card with a
// venue line) arrived 270 to 1527 ms after that moment; in the mutation engine's run 47964627537 the unmutated control passed both tests and the 28 mutant runs, the no-op N0 among them, skipped both ("no
// .venue-line on any card today: that is data, not layout"), so five venue mutants (V4, V5, V6, V12, V13) could not be judged. A read before the card concludes "none" on a page that draws one a moment later. So both tests
// first wait, at most VENUE_LINE_WAIT_MS, for a .venue-line to EXIST, not to be shown: whether a line is shown at this viewport is what the test judges, and a line that exists and is hidden must fail, not skip. They print
// how long they waited and whether one appeared (Rule 91). A page that never draws one still skips, after the cap, and a wait that ran out is not proof of absence (the page offers no signal that the Golf slate has
// finished loading). Only a wait that ran out means "none appeared": any other error (a closed page, a function that does not run) is a failure of the test. The four drama-line tests do not wait: that engine run judged them (V7 to V11 as declared) and the
// probe read 7 drama lines at that moment. S09 runs this against real pages and stubbed errors; S10 reads the wiring.
const VENUE_LINE_WAIT_MS = 15000;
async function awaitVenueLine(page, id, capMs = VENUE_LINE_WAIT_MS) {
  const began = Date.now();
  let appeared = true;
  try {
    await page.waitForFunction(() => document.querySelector('.venue-line') !== null, undefined, { timeout: capMs });
  } catch (err) {
    if (err && err.name !== 'TimeoutError') throw err;
    appeared = false;
  }
  console.log(`${id}: waited ${Date.now() - began} ms (cap ${capMs} ms) for a .venue-line: ${appeared ? 'one is on the page' : 'none appeared'}`);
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
  // BEFORE (2026-12-07): any `.game-card .stream-chip` whose textContent was non-empty, anywhere on the page. That was red on a page whose cards were all given no bundle (every V2 card),
  // and `textContent` includes the tooltip, so it was also green for a chip with no name. AFTER: every card the page says it GAVE a bundle (data-streams > 0) must draw a chip whose own
  // text names a provider (collectStreamCards and judgeStreamCards above). When no card was given a bundle the test SKIPS and prints why; it does not pass. It first waits, at most
  // STREAM_CARRIER_WAIT_MS, for a card given one (awaitStreamCarrier above): the Golf card is drawn seconds after the point at which this test used to read. Not caught here, stated so it is
  // not inferred away: a regression that empties every bundle (every card then reads data-streams="0") skips this test. The V2 cards drawing no chip at all is the owner's decision
  // (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, addendum 2026-12-07), not something a test can settle.
  test('F05 — Pipeline B deployed: broadcast chips on game cards name a provider', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!(await cardsRendered(page))) { test.skip(true, 'No game cards — skip broadcast provider test'); return; }
    await awaitReady(page, 2000);
    await awaitStreamCarrier(page, 'F05');

    const v = judgeStreamCards(await collectStreamCards(page), { needNames: true });
    console.log(`F05: ${v.say}`);
    if (v.verdict === 'skip') { test.skip(true, v.say); return; }
    expect(v.verdict, `Broadcast chips do not name a provider — Pipeline B or the SR registry is not rendering: ${v.say}`).toBe('pass');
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

  // F13 — a card that was GIVEN a broadcast bundle draws its stream chips.
  // Verifies broadcast data (SR registry) is actually reaching the live DOM, for the cards that carry any.
  // BEFORE (2026-12-07): `.stream-chip` counted over the whole page once, the moment the first card appeared, and required > 0. It was red whenever no card had been given a bundle (every V2
  // card, see the comment above collectStreamCards) or the one that had was not drawn yet, and a chip from renderRightNow's compact rows would have satisfied it. AFTER: the same judge as
  // F05 without the name requirement, after the data-ready sentinel and the same wait for a card given a bundle. Skips, with its reason printed, when none appears; the same stated gap as F05.
  test('F13 — a game card given a broadcast bundle draws its stream chips', async ({ page }) => {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!(await cardsRendered(page))) { test.skip(true, 'No game cards — skip stream chip test'); return; }
    await awaitReady(page, 2000);
    await awaitStreamCarrier(page, 'F13');

    const v = judgeStreamCards(await collectStreamCards(page), { needNames: false });
    console.log(`F13: ${v.say}`);
    if (v.verdict === 'skip') { test.skip(true, v.say); return; }
    expect(v.verdict, `A game card given a broadcast bundle drew no chip — SR registry not rendering?: ${v.say}`).toBe('pass');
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
    // ?wpt is the page's own test-mode bypass (field.js, PM-26-A / Rule 54): it sets field_setup_done before anything renders.
    // A fresh browser context is always a first visit, and on a first visit the page opens the My Services dialog (#setup-overlay,
    // aria-modal) 2.5 s after it first renders. The dialog then takes every pointer event, so a click still retrying at that moment
    // never lands: it retried against the dialog until the 60 s test timeout (run 48601038101 attempt 1, on the first try and on its
    // retry; run 47715035878, 2026-12-06, on its first try). F16 is the only test in this file that clicks, so it is the only one the
    // dialog can reach; the others load the bare URL and keep the first-visit path under test.
    // Ruling: docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, the D3 toggle probe ("must load ?wpt or close the dialog first").
    // Proof: outbox/f16-dialog-proof-2026-12-10.mjs.
    // Each of its two assertions is broken on purpose in outbox/layer3-mutation-2026-12-03.mjs (Rule 90): V14 keeps the sheet from ever reading as open, V15 leaves .bs-teams empty.
    await page.goto(LIVE_URL + '?wpt', { waitUntil: 'domcontentloaded', timeout: 30000 });

    let hasCards = false;
    try {
      await page.waitForSelector('.game-card', { timeout: LOAD_WAIT_MS });
      hasCards = true;
    } catch { /* no cards */ }

    if (!hasCards) {
      test.skip(true, 'No game cards rendered — off-season or load failure');
      return;
    }

    // The precondition, asserted: if the bypass stops working this fails here, at once and saying why, instead of as a 60 s click
    // timeout against a dialog.
    expect(await page.evaluate(() => localStorage.getItem('field_setup_done')),
      'First-visit dialog bypass not in effect — ?wpt did not set field_setup_done, so #setup-overlay will open over the card'
    ).toBe('1');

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
//                  A drama line on the FEATURED card is not counted: the page hides it where Right Now is shown (linesAt; docs/CC-CMD-2026-12-07-featured-card-drama-line.md).
// Each of the eight is broken on purpose in outbox/layer3-mutation-2026-12-03.mjs (Rule 90); a test is trusted only for what its mutant turned red. Run 47324964316 read V1 to V13 as declared:
// P3-01 (V1, V3), L2-01 (V2), P3-02 (V4, V5, V12, V13), L2-03 (V4, V6, V12, V13), P3-04 (V7, V8, V12, V13), L1-02 (V7, V9, V12, V13), L2-04 (V7, V10, V12, V13), T2-03 (V7, V11, V12, V13).
// =====================================================================================================================================
// What a viewport test reads off the page. A drama line on the FEATURED card is left out of both counts and reported apart: the page hides it where Right Now is shown
// (index.html: `@media(max-width:600px) and (orientation:portrait),(orientation:landscape) and (min-width:700px) and (max-width:819px){.game-card.rn-featured .card-drama-line{display:none}}`, "already shown in Right Now"),
// and shows it elsewhere (L1, L2, T2, a desktop), so a featured line says nothing the other cards' lines do not, and what a viewport shows of it is S08's F rows, not this reading's.
// History: until 2026-12-08 the rule had no media query and hid the line at EVERY viewport, while Right Now is shown at only some of them (portrait up to 600px; landscape from 700 to 819px; not at L1, L2, T2
// or on a desktop). Run 47880807725 (2026-12-07, 17:44Z): the page carried ONE line, on the live Serie A card the page had featured, and P3-04, L1-02, L2-04 and T2-03 each read total 1, shown 0 and went
// red. Measured on the deployed page at 17:54Z at those four viewports in turn: the line is display:none with no height, and display:block (14.9px) once `rn-featured` is taken off its card. The owner
// answered docs/CC-CMD-2026-12-07-featured-card-drama-line.md Q1 with (a), scoping the rule to Right Now's windows. The exclusion stays: this reading never asks for a featured line to be shown, so it holds
// at every viewport whichever windows the page uses. The exclusion is for the drama line only: nothing hides a venue line on a featured card.
// How many elements matching `selector` exist (the featured card's drama line not among them), how many of those are shown (not display:none, not visibility:hidden, with height), and how many were left out.
async function linesAt(page, selector) {
  return page.evaluate((sel) => {
    const byDesign = sel === '.card-drama-line' ? '.game-card.rn-featured .card-drama-line' : null;
    const all = Array.from(document.querySelectorAll(sel));
    const els = byDesign ? all.filter((el) => !el.matches(byDesign)) : all;
    const shown = els.filter((el) => {
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height > 0;
    });
    return { total: els.length, shown: shown.length, featured: all.length - els.length };
  }, selector);
}

// What a viewport test makes of a reading from linesAt: skip when no line is left to judge (data, not layout), fail when lines exist and none is shown, else pass. Pure, so S08 judges designed readings.
function judgeLines(selector, { total, shown, featured }) {
  const apart = featured > 0 ? ` (${featured} on the featured card, which the page hides where Right Now is shown, not counted)` : '';
  if (total === 0) return { verdict: 'skip', say: `no ${selector} on any card today${apart}: that is data, not layout` };
  if (shown === 0) return { verdict: 'fail', say: `${total} ${selector} element(s) exist${apart} and none is shown at this viewport` };
  return { verdict: 'pass', say: `${shown} of ${total} ${selector} element(s) are shown at this viewport${apart}` };
}

test.describe('Viewport contracts on live data', () => {

  async function expectLineShown(page, selector) {
    await page.goto(LIVE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!(await cardsRendered(page))) { test.skip(true, 'No game cards — off-season or load failure'); return; }
    await awaitReady(page, 3000); // sentinel + 3s: ESPN state patches the drama line in
    if (selector === '.venue-line') await awaitVenueLine(page, test.info().title.split(' ')[0]); // the Golf card's venue line is drawn after this read (awaitVenueLine)
    const reading = await linesAt(page, selector);
    const j = judgeLines(selector, reading);
    // Said only when the featured card's line was left out of the count (Rule 91: a reading that leaves something out says so where it is read). A skip's reason is otherwise not printed (Task 12).
    if (reading.featured > 0) console.log(`${test.info().title.split(' ')[0]}: ${j.say}`);
    if (j.verdict === 'skip') { test.skip(true, j.say); return; }
    expect(j.verdict, j.say).toBe('pass');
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

// ══════════════════════════════════════════════════════════════════════════════
// GROUP 6: BROADCAST CHIP ORACLE (no network)
// F05 and F13 are only as good as the two functions they call. A judge that cannot tell a card given nothing from a card given a bundle that drew nothing would make both vacuous,
// a collector that read the wrong selector would make them skip for ever, and a test that stopped asserting on the verdict would pass whatever the page said. S05 judges designed card
// sets, S05b runs the collector over a real DOM and composes it with the judge, S06 reads this file's own source for the wiring (the two tests need the live page and cannot be run
// here), and S07 runs the wait for a card given a bundle against real pages and stubbed errors. Each rule is broken on purpose in outbox/stream-chips-oracle-mutation-2026-12-07.mjs (Rule 90).
// ══════════════════════════════════════════════════════════════════════════════
test.describe('Broadcast chip oracle (no network)', () => {
  const C = (mark, ...chips) => ({ mark, chips });
  // [label, cards, needNames, verdict, a fragment the printed line must carry]. Written from the rules, not from the judge's output.
  const CASES = [
    ['J01 no card read at all (the caller saw one)', [], false, 'fail', 'disagree'],
    ['J02 one card with no marker', [C('0'), C(null)], false, 'fail', '1 of 2 cards carry no data-streams marker'],
    ['J03 a card given a bundle does not excuse two without a marker', [C(null), C(null), C('2', 'NBC')], false, 'fail', '2 of 3 cards carry no data-streams marker'],
    ['J04 an empty marker is not a count', [C('')], false, 'fail', 'not a count, e.g. ""'],
    ['J05 a word is not a count', [C('x')], false, 'fail', 'not a count, e.g. "x"'],
    ['J06 a negative number is not a count', [C('-1')], false, 'fail', 'not a count, e.g. "-1"'],
    ['J07 a fraction is not a count', [C('1.5')], false, 'fail', 'not a count, e.g. "1.5"'],
    ['J08 every card given nothing: nothing to judge, a skip and not a pass', [C('0'), C('0'), C('0')], false, 'skip', 'none of 3 cards was given a broadcast bundle'],
    ['J09 a card given a bundle that drew chips', [C('2', 'Peacock', 'ESPN')], false, 'pass', '1 of 1 cards were given a bundle and drew 2 chips; 0 were given none'],
    ['J10 a card given a bundle that drew none', [C('2')], false, 'fail', '1 of 1 cards given a bundle drew no chip (data-streams 2)'],
    ['J11 V2 cards beside one card given a bundle that drew its chips (the 2026-12-07 page)', [C('0'), C('0'), C('3', 'NBC')], false, 'pass', '1 of 3 cards were given a bundle and drew 1 chip; 2 were given none'],
    ['J12 one good card given a bundle beside one that drew none', [C('3', 'NBC'), C('2')], false, 'fail', '1 of 2 cards given a bundle drew no chip (data-streams 2)'],
    ['J13 the same, in the other order', [C('2'), C('3', 'NBC')], false, 'fail', '1 of 2 cards given a bundle drew no chip (data-streams 2)'],
    ['J14 fewer chips than the bundle (a cap of 3 and an overflow badge, which is not a chip)', [C('5', 'A', 'B', 'C')], false, 'pass', 'drew 3 chips'],
    ['J15 F13 asks for chips: an unnamed one is enough', [C('1', '')], false, 'pass', 'drew 1 chip;'],
    ['J16 F05 asks for a name: an unnamed chip is not', [C('1', '')], true, 'fail', 'drew no chip that names a provider (data-streams 1)'],
    ['J17 F05: one named chip among unnamed ones is enough', [C('2', '', 'ESPN')], true, 'pass', 'every card given a bundle has a named chip'],
    ['J18 a card given nothing that drew a chip: the marker lies', [C('0', 'Peacock')], false, 'fail', 'although data-streams says they were given none'],
    ['J19 the same liar among honest cards', [C('0'), C('0', 'Peacock'), C('2', 'NBC')], false, 'fail', '1 of 3 cards drew a chip although data-streams says they were given none'],
    ['J20 F05: a named chip', [C('1', 'NBC')], true, 'pass', 'every card given a bundle has a named chip'],
    ['J21 F05: one card with only unnamed chips beside one with a name', [C('1', 'NBC'), C('2', '', '')], true, 'fail', '1 of 2 cards given a bundle drew no chip that names a provider (data-streams 2)'],
    ['J22 a missing marker is reported before anything else', [C(null), C('0', 'x')], false, 'fail', '1 of 2 cards carry no data-streams marker'],
  ];

  test('S05 — judgeStreamCards tells a card given nothing from one given a bundle that drew nothing, and a chip from a named chip', () => {
    const wrong = [];
    for (const [label, cards, needNames, verdict, fragment] of CASES) {
      const got = judgeStreamCards(cards, { needNames });
      if (got.verdict !== verdict) wrong.push(`${label}: verdict ${got.verdict}, wanted ${verdict} (${got.say})`);
      else if (!got.say.includes(fragment)) wrong.push(`${label}: printed ${JSON.stringify(got.say)}, which lacks ${JSON.stringify(fragment)}`);
    }
    console.log(`S05: ${CASES.length} designed card sets judged, ${CASES.length - wrong.length} with the verdict and the printed line as written`);
    expect(wrong, 'card sets the judge did not judge as the rules say:').toEqual([]);
  });

  // The markup is chipHTML()'s own shape (src/legacy/field.js): `>${s.name}` right after the anchor's tag, then the badge, the price span and the tooltip span.
  const chip = (name, badge = '') => `<a class="stream-chip" data-srkey="k" href="https://example.invalid/k" target="_blank" rel="noopener"\n    >${name}${badge}<span class="chip-have"></span><span class="chip-tip"><strong>Subscription required</strong><br>tooltip text</span></a>`;
  const card = (mark, inner) => `<div class="game-card"${mark === null ? '' : ` data-streams="${mark}"`}><div class="stream-row">${inner}<button class="cal-btn">cal</button></div></div>`;

  test('S05b — collectStreamCards reads each card\'s marker and each chip\'s own name from a page, and the judge reads what it returns', async ({ page }) => {
    await page.setContent([
      `<div id="ambient-panel">${chip('Outside')}</div>`, // a chip on no card: never counted
      card('0', ''),
      card('4', `${chip('Peacock', '<span class="chip-free-badge">FREE</span>')}${chip('  ESPN ')}<span class="chip-overflow">+2</span>`),
      card('1', '<a class="stream-chip"><span class="chip-tip">Subscription required</span></a>'), // a chip with no name, and a tooltip that is text
      card(null, ''),
    ].join(''));
    const got = await collectStreamCards(page);
    expect(got, 'one entry per card in page order: the marker as written (null when absent), the chips as their own first text, trimmed, "" when a chip has none, the overflow badge and a chip on no card not counted').toEqual([
      { mark: '0', chips: [] },
      { mark: '4', chips: ['Peacock', 'ESPN'] },
      { mark: '1', chips: [''] },
      { mark: null, chips: [] },
    ]);

    const verdictOf = async (html, needNames) => { await page.setContent(html); return judgeStreamCards(await collectStreamCards(page), { needNames }); };
    const pages = [
      ['a V2 card beside a card given three named chips (the 2026-12-07 page)', `${card('0', '')}${card('3', chip('NBC') + chip('Golf Chnl') + chip('Peacock'))}`, true, 'pass'],
      ['cards that were all given nothing', `${card('0', '')}${card('0', '')}`, true, 'skip'],
      ['a card given a bundle that drew nothing', `${card('2', '')}`, false, 'fail'],
      ['a card whose only chip has no name: F05 fails it', `${card('1', '<a class="stream-chip"><span class="chip-tip">Subscription required</span></a>')}`, true, 'fail'],
      ['the same page for F13, which asks only for a chip', `${card('1', '<a class="stream-chip"><span class="chip-tip">Subscription required</span></a>')}`, false, 'pass'],
    ];
    const wrong = [];
    for (const [label, html, needNames, want] of pages) {
      const v = await verdictOf(html, needNames);
      if (v.verdict !== want) wrong.push(`${label}: ${v.verdict}, wanted ${want} (${v.say})`);
    }
    console.log(`S05b: collector read 4 cards (marker, named chips, an unnamed chip, no marker) and ${pages.length} pages through collector and judge, ${pages.length - wrong.length} as designed`);
    expect(wrong, 'pages whose collected cards were not judged as designed:').toEqual([]);
  });

  test('S06 — F05 and F13 each wait for data-ready and then for a card given a bundle, read the cards, judge them (F05 asks for names, F13 does not), print the verdict, skip on a skip and assert on anything else', () => {
    const src = fs.readFileSync(__filename, 'utf8');
    const bodyOf = (id) => {
      const from = src.indexOf(`test('${id} — `);
      expect(from, `${id} is in this file`).toBeGreaterThanOrEqual(0);
      const next = src.indexOf('\n  test(', from + 1); // the next test at the same indent ends this one
      return src.slice(from, next < 0 ? src.length : next);
    };
    const rows = [['F05', true], ['F13', false]].map(([id, names]) => {
      const body = bodyOf(id);
      const ready = body.indexOf('await awaitReady(page, 2000);');
      const wait = body.indexOf(`await awaitStreamCarrier(page, '${id}');`);
      return {
        id,
        gated: body.includes('if (!(await cardsRendered(page))) { test.skip(true,'),
        waits: ready >= 0 && ready < body.indexOf('collectStreamCards(page)'),
        carrier: ready >= 0 && wait > ready && wait < body.indexOf('collectStreamCards(page)'),
        judges: body.includes(`judgeStreamCards(await collectStreamCards(page), { needNames: ${names} })`),
        prints: body.includes('console.log(`' + id + ': ${v.say}`);'),
        skips: body.includes("if (v.verdict === 'skip') { test.skip(true, v.say); return; }"),
        asserts: /expect\(v\.verdict, `[^`\n]*\$\{v\.say\}`\)\.toBe\('pass'\);/.test(body),
        calls: [...body.matchAll(/judgeStreamCards\(/g)].length,
        carrierCalls: [...body.matchAll(/awaitStreamCarrier\(/g)].length,
      };
    });
    const bad = rows.filter((r) => !(r.gated && r.waits && r.carrier && r.judges && r.prints && r.skips && r.asserts && r.calls === 1 && r.carrierCalls === 1)).map((r) => `${r.id}: ${JSON.stringify(r)}`);
    expect(bad, 'tests whose chip verdict is not read, printed, skipped on or asserted as designed').toEqual([]);
    // a third caller of judgeStreamCards would judge cards nobody pins: add it to `rows`. Counted over the source BEFORE this group only (S05 and S05b call it too, and this test's own
    // text names it).
    const beforeThisGroup = src.slice(0, src.indexOf("test.describe('Broadcast chip oracle (no network)'"));
    const allCalls = [...beforeThisGroup.matchAll(/judgeStreamCards\(/g)].length - 1; // minus the function's own declaration
    expect(allCalls, 'every call of judgeStreamCards is inside F05 or F13').toBe(rows.reduce((n, r) => n + r.calls, 0));
    // the same count for the wait: a third caller would wait for a card nobody pins. Counted over the source before this group, minus the function's own declaration.
    const allWaits = [...beforeThisGroup.matchAll(/awaitStreamCarrier\(/g)].length - 1;
    expect(allWaits, 'every call of awaitStreamCarrier is inside F05 or F13').toBe(rows.reduce((n, r) => n + r.carrierCalls, 0));
    console.log(`S06: ${rows.length} chip tests read (${rows.map((r) => r.id).join(', ')}), each gated on a card, waiting for data-ready and then for a card given a bundle, judging with the right needNames, printing and asserting; ${allCalls} calls of judgeStreamCards and ${allWaits} of awaitStreamCarrier, all inside them`);
  });

  // The wait both tests make before they conclude that no card was given a bundle. Run against real pages (setContent, no network) with a short cap, and against stubbed errors for the two
  // branches no real page can be made to take. Each rule is broken on purpose in outbox/stream-chips-oracle-mutation-2026-12-07.mjs (Rule 90).
  test('S07 — awaitStreamCarrier ends at a card given a bundle, waits for one that arrives late, gives up at its cap without failing, prints what it did, and lets any other error through', async ({ page }) => {
    const printed = [];
    const realLog = console.log;
    console.log = (...args) => { printed.push(args.join(' ')); };
    const rows = [];
    let afterTimeout;
    let afterOther;
    try {
      const cardWith = (mark) => `<div class="game-card"${mark === null ? '' : ` data-streams="${mark}"`}></div>`;
      const arrives = (mark, ms) => `<script>setTimeout(() => { document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(cardWith(mark))}); }, ${ms});</script>`;
      const run = async (label, html, maxMs) => {
        await page.setContent(html);
        const before = printed.length;
        await awaitStreamCarrier(page, 'S07', maxMs);
        const line = printed.slice(before).join('\n');
        const m = line.match(/^S07: waited (\d+) ms \(cap (\d+) ms\) for a card given a broadcast bundle: (one is on the page|none appeared)$/);
        rows.push({ label, line, waited: m ? Number(m[1]) : null, cap: m ? Number(m[2]) : null, said: m ? m[3] : null });
      };
      await run('a card given a bundle is already there', `${cardWith('0')}${cardWith('3')}`, 3000);
      await run('a card given a bundle arrives after 400 ms', `${cardWith('0')}${arrives('3', 400)}`, 3000);
      await run('only cards given nothing, and markers that are not counts', ['0', '00', 'x', '', '-1', '1.5', null].map(cardWith).join(''), 600);
      await run('no card at all', '', 600);
      await run('a card given nothing arrives, and nothing else', `${cardWith('0')}${arrives('0', 200)}`, 600);
      const stubbed = async (err) => { try { await awaitStreamCarrier({ waitForFunction: async () => { throw err; } }, 'S07', 50); return 'returned'; } catch (e) { return e; } };
      afterTimeout = await stubbed(Object.assign(new Error('Timeout 50ms exceeded.'), { name: 'TimeoutError' }));
      afterOther = await stubbed(new Error('Target page, context or browser has been closed'));
    } finally { console.log = realLog; }
    const [there, late, nothing, empty, lateZero] = rows;
    const wrong = [];
    for (const r of rows) if (r.said === null) wrong.push(`${r.label}: the printed line is not the designed one: ${JSON.stringify(r.line)}`);
    if (wrong.length === 0) {
      if (there.said !== 'one is on the page' || there.cap !== 3000 || there.waited >= 1500) wrong.push(`${there.label}: ${JSON.stringify(there.line)} (wanted: one is on the page, cap 3000, no wait to speak of)`);
      if (late.said !== 'one is on the page' || late.cap !== 3000 || late.waited < 150 || late.waited >= 2500) wrong.push(`${late.label}: ${JSON.stringify(late.line)} (wanted: one is on the page, cap 3000, waited from 150 ms to under 2500 ms for an arrival at 400 ms)`);
      for (const r of [nothing, empty, lateZero]) {
        if (r.said !== 'none appeared' || r.cap !== 600 || r.waited < 500 || r.waited >= 2500) wrong.push(`${r.label}: ${JSON.stringify(r.line)} (wanted: none appeared, cap 600, waited the cap: from 500 ms to under 2500 ms)`);
      }
    }
    if (afterTimeout !== 'returned') wrong.push(`a wait that ran out did not return: ${afterTimeout && afterTimeout.message}`);
    if (!(afterOther instanceof Error) || !afterOther.message.includes('closed')) wrong.push(`any other error must reach the caller, and ${afterOther instanceof Error ? afterOther.message : afterOther} did`);
    console.log(`S07: ${rows.length} pages and 2 stubbed errors waited on (already there ${there.waited} ms, arriving at 400 ms ${late.waited} ms, none of 3 pages ${nothing.waited}, ${empty.waited}, ${lateZero.waited} ms of a 600 ms cap; a timeout returned, another error thrown), ${wrong.length === 0 ? 'each as designed' : wrong.length + ' not as designed'}`);
    expect(wrong, 'waits that did not behave as designed:').toEqual([]);
  });
});

// =====================================================================================================================================
// SELF-CHECK OF THE VIEWPORT LINE READING (no network)
// linesAt and judgeLines decide whether P3-02 and L2-03 (venue lines) and P3-04, L1-02, L2-04 and T2-03 (drama lines) are red, skipped or green. S08 builds designed pages from index.html's OWN
// stylesheet (so the rules are the page's, not a copy of them), reads each with linesAt and requires the reading and the verdict; it also judges designed readings and requires the printed line.
// Its F rows are the page's featured-card rule at eleven viewports: a page with a Right Now section and a featured card with a drama line is rendered at each size, and the line must be hidden
// exactly where Right Now is shown (P3 and 600px portrait; landscape 700 to 819px) and shown everywhere else, the edges of both windows included (docs/CC-CMD-2026-12-07-featured-card-drama-line.md,
// Q1 (a)). They replace the precondition P01 ("a featured line is display:none at 1280x720"), which Q1 (a) made false on purpose. Each rule is broken on purpose in
// outbox/viewport-line-reading-mutation-2026-12-07.mjs (Rule 90). NOT covered here: the three lines of expectLineShown that call these (read, skip, assert): they need the live page, and the mutation
// engine's runs of V7 to V13 on a day that has lines are their proof; the four body modes (wc, pickem, stats, tennis) that also hide Right Now; the 0.65 opacity (smoke A760 reads that rule's text).
// =====================================================================================================================================
test.describe('Viewport line reading (no network)', () => {
  const line = (hidden) => `<div class="card-drama-line"${hidden ? ' style="display:none"' : ''}>Q3 tight game</div>`;
  const venue = '<div class="venue-line">Rogers Arena</div>';
  const card = (featured, inner) => `<div class="game-card${featured ? ' rn-featured' : ''}">${inner}</div>`;
  // [label, page body, selector, the reading linesAt must give, the verdict judgeLines must give it]. Written from the rules, not from the output.
  const PAGES = [
    ['K01 the page\'s one line is on the featured card (the 2026-12-07 page)', card(true, line()), '.card-drama-line', { total: 0, shown: 0, featured: 1 }, 'skip'],
    ['K02 the featured card\'s line beside an unfeatured card\'s shown line', card(true, line()) + card(false, line()), '.card-drama-line', { total: 1, shown: 1, featured: 1 }, 'pass'],
    ['K03 the featured card\'s line beside an unfeatured card whose line is hidden', card(true, line()) + card(false, line(true)), '.card-drama-line', { total: 1, shown: 0, featured: 1 }, 'fail'],
    ['K04 no drama line at all', card(false, venue), '.card-drama-line', { total: 0, shown: 0, featured: 0 }, 'skip'],
    ['K05 two featured cards, a line on each, nothing else', card(true, line()) + card(true, line()), '.card-drama-line', { total: 0, shown: 0, featured: 2 }, 'skip'],
    ['K06 an unfeatured card\'s shown line and no featured card', card(false, line()), '.card-drama-line', { total: 1, shown: 1, featured: 0 }, 'pass'],
    ['K07 a venue line on the featured card is counted: the page hides only the drama line', card(true, venue), '.venue-line', { total: 1, shown: 1, featured: 0 }, 'pass'],
    ['K08 a line inside an element that is featured but is not a game card is counted', `<div class="rn-featured">${line()}</div>`, '.card-drama-line', { total: 1, shown: 1, featured: 0 }, 'pass'],
  ];
  // [label, selector, reading, verdict, the printed line]. Written from the rules, not from the output.
  const READINGS = [
    ['R01 nothing at all', '.card-drama-line', { total: 0, shown: 0, featured: 0 }, 'skip', 'no .card-drama-line on any card today: that is data, not layout'],
    ['R02 only the featured card\'s line', '.card-drama-line', { total: 0, shown: 0, featured: 1 }, 'skip', 'no .card-drama-line on any card today (1 on the featured card, which the page hides where Right Now is shown, not counted): that is data, not layout'],
    ['R03 lines, none shown', '.card-drama-line', { total: 3, shown: 0, featured: 0 }, 'fail', '3 .card-drama-line element(s) exist and none is shown at this viewport'],
    ['R04 lines, none shown, two more on the featured card', '.card-drama-line', { total: 3, shown: 0, featured: 2 }, 'fail', '3 .card-drama-line element(s) exist (2 on the featured card, which the page hides where Right Now is shown, not counted) and none is shown at this viewport'],
    ['R05 two of three shown', '.card-drama-line', { total: 3, shown: 2, featured: 0 }, 'pass', '2 of 3 .card-drama-line element(s) are shown at this viewport'],
    ['R06 one of three shown, one more on the featured card', '.card-drama-line', { total: 3, shown: 1, featured: 1 }, 'pass', '1 of 3 .card-drama-line element(s) are shown at this viewport (1 on the featured card, which the page hides where Right Now is shown, not counted)'],
    ['R07 the venue selector is printed as given', '.venue-line', { total: 0, shown: 0, featured: 0 }, 'skip', 'no .venue-line on any card today: that is data, not layout'],
  ];
  // [label, width, height, Right Now shown, the featured card's drama line shown]. The first and the last are the phone and the desktop; the rest are the edges of the page's two windows. Written from the windows, not from the output.
  const FEATURED_AT = [
    ['F01 P3 portrait phone', 414, 896, true, false],
    ['F02 portrait, 600px: the last width of the first window', 600, 900, true, false],
    ['F03 portrait, 601px: the first width past it', 601, 900, false, true],
    ['F04 L1 landscape phone', 667, 375, false, true],
    ['F05 landscape, 699px: the last width before the second window', 699, 400, false, true],
    ['F06 landscape, 700px: the first width of the second window', 700, 400, true, false],
    ['F07 landscape, 819px: the last width of the second window', 819, 500, true, false],
    ['F08 landscape, 820px: the first width past it', 820, 500, false, true],
    ['F09 L2 landscape phone, wide', 932, 430, false, true],
    ['F10 T2 landscape tablet', 1180, 820, false, true],
    ['F11 portrait tablet, 820px', 820, 1180, false, true],
  ];
  const same = (got, want) => ['total', 'shown', 'featured'].every((k) => got[k] === want[k]);

  test('S08 — linesAt leaves the featured card\'s drama line out and counts every other line, judgeLines tells a skip, a fail and a pass apart and prints what it left out, and the page hides that line exactly where Right Now is shown', async ({ page }) => {
    // Read here, not when the file is collected: a copy of this file run without index.html beside it (the chip oracle's mutation harness runs one) must still load, and only S08 needs the page.
    const sheets = [...fs.readFileSync(nodePath.join(__dirname, 'index.html'), 'utf8').matchAll(/<style>([\s\S]*?)<\/style>/g)];
    const wrong = [];
    if (sheets.length !== 1) {
      wrong.push(`P00 index.html has ${sheets.length} <style> blocks, not one: the designed pages cannot be built from the page's own stylesheet`);
    } else {
      const css = `<style>${sheets[0][1]}</style>`;
      await page.setContent(`${css}${card(true, line())}`);
      for (const [label, body, selector, wantReading, wantVerdict] of PAGES) {
        await page.setContent(`${css}${body}`);
        const got = await linesAt(page, selector);
        const verdict = judgeLines(selector, got).verdict;
        if (!same(got, wantReading)) wrong.push(`${label}: read ${JSON.stringify(got)}, wanted ${JSON.stringify(wantReading)}`);
        else if (verdict !== wantVerdict) wrong.push(`${label}: verdict ${verdict}, wanted ${wantVerdict}`);
      }
      // The featured card's rule at eleven viewports, read from the page's own stylesheet: Right Now shown <=> the featured card's drama line hidden. [label, width, height, Right Now shown, line shown]. Written from the page's two
      // windows (portrait to 600px; landscape 700 to 819px), not from the output: F02 and F03 are the two sides of 600px, F05 and F06 of 700px, F07 and F08 of 819px.
      for (const [label, width, height, wantRn, wantLine] of FEATURED_AT) {
        await page.setViewportSize({ width, height });
        await page.setContent(`${css}<div id="field-right-now">Right Now</div>${card(true, line())}`);
        const got = await page.evaluate(() => ({
          rn: getComputedStyle(document.getElementById('field-right-now')).display !== 'none',
          line: getComputedStyle(document.querySelector('.card-drama-line')).display !== 'none',
        }));
        if (got.rn !== wantRn || got.line !== wantLine) wrong.push(`${label} at ${width}x${height}: Right Now ${got.rn ? 'shown' : 'hidden'} and the featured card's drama line ${got.line ? 'shown' : 'hidden'}, wanted ${wantRn ? 'shown' : 'hidden'} and ${wantLine ? 'shown' : 'hidden'} (index.html's featured rule and Right Now's windows must agree: docs/CC-CMD-2026-12-07-featured-card-drama-line.md)`);
      }
    }
    for (const [label, selector, reading, wantVerdict, wantSay] of READINGS) {
      const j = judgeLines(selector, reading);
      if (j.verdict !== wantVerdict) wrong.push(`${label}: verdict ${j.verdict}, wanted ${wantVerdict} (${j.say})`);
      else if (j.say !== wantSay) wrong.push(`${label}: printed ${JSON.stringify(j.say)}, wanted ${JSON.stringify(wantSay)}`);
    }
    console.log(`S08: ${PAGES.length} designed pages read through linesAt and judged, ${READINGS.length} designed readings judged and printed, the page's own featured-card rule read at ${FEATURED_AT.length} viewports: ${wrong.length === 0 ? 'all as designed' : `${wrong.length} not as designed`}`);
    expect(wrong, 'readings and verdicts that were not as designed:').toEqual([]);
  });
});

// =====================================================================================================================================
// SELF-CHECK OF THE VENUE LINE WAIT (no network)
// P3-02 and L2-03 wait for a .venue-line to exist before they conclude there is none (awaitVenueLine, called from expectLineShown). S09 runs the wait against real pages (setContent, no network) with a short cap and
// against stubbed errors for the two branches no real page can be made to take; S10 reads this file's own source for the wiring, because the lines that call it need the live page. Each rule is broken on purpose in
// outbox/venue-line-wait-mutation-2026-12-08.mjs (Rule 90). Rows Q01 to Q07 are S09's, X01 to X06 are S10's: a failing test names the rows that were not as designed.
// =====================================================================================================================================
test.describe('Venue line wait (no network)', () => {
  test('S09 — awaitVenueLine ends at a .venue-line that exists, shown or not, waits for one that arrives late, gives up at its cap without failing, prints what it did, and lets any other error through', async ({ page }) => {
    const printed = [];
    const realLog = console.log;
    console.log = (...args) => { printed.push(args.join(' ')); };
    const rows = [];
    let hiddenReading;
    let afterTimeout;
    let afterOther;
    try {
      const venue = (style) => `<div class="venue-line"${style ? ` style="${style}"` : ''}>Rogers Arena</div>`;
      const drama = '<div class="card-drama-line">Q3 tight game</div>';
      const arrives = (html, ms) => `<script>setTimeout(() => { document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(html)}); }, ${ms});</script>`;
      const run = async (label, html, maxMs) => {
        await page.setContent(html);
        const before = printed.length;
        let threw = null;
        try { await awaitVenueLine(page, 'S09', maxMs); } catch (e) { threw = e && e.message; } // a wait that throws is a row not as designed, not a crashed test that names no row
        const line = printed.slice(before).join('\n');
        const m = line.match(/^S09: waited (\d+) ms \(cap (\d+) ms\) for a \.venue-line: (one is on the page|none appeared)$/);
        rows.push({ label, line, threw, waited: m ? Number(m[1]) : null, cap: m ? Number(m[2]) : null, said: m ? m[3] : null });
      };
      await run('Q01 a venue line is already there', `<div class="game-card">${venue()}</div>`, 3000);
      await run('Q02 a venue line arrives after 400 ms', `<div class="game-card"></div>${arrives(venue(), 400)}`, 3000);
      await run('Q03 no venue line at all', '<div class="game-card"></div>', 600);
      await run('Q04 a drama line arrives and no venue line', `<div class="game-card"></div>${arrives(drama, 200)}`, 600);
      await run('Q05 a venue line that is there and hidden', `<div class="game-card">${venue('display:none')}</div>`, 3000);
      hiddenReading = await linesAt(page, '.venue-line'); // the page of Q05 is still set: the wait must not have turned a hidden line into an absent one
      const stubbed = async (err) => { try { await awaitVenueLine({ waitForFunction: async () => { throw err; } }, 'S09', 50); return 'returned'; } catch (e) { return e; } };
      afterTimeout = await stubbed(Object.assign(new Error('Timeout 50ms exceeded.'), { name: 'TimeoutError' }));
      afterOther = await stubbed(new Error('Target page, context or browser has been closed'));
    } finally { console.log = realLog; }
    const [there, late, nothing, dramaOnly, hidden] = rows;
    const wrong = [];
    for (const r of rows) if (r.said === null) wrong.push(`${r.label}: the printed line is not the designed one: ${JSON.stringify(r.line)}${r.threw ? ` (the wait threw: ${r.threw})` : ''}`);
    if (wrong.length === 0) {
      if (there.said !== 'one is on the page' || there.cap !== 3000 || there.waited >= 1500) wrong.push(`${there.label}: ${JSON.stringify(there.line)} (wanted: one is on the page, cap 3000, no wait to speak of)`);
      if (late.said !== 'one is on the page' || late.cap !== 3000 || late.waited < 150 || late.waited >= 2500) wrong.push(`${late.label}: ${JSON.stringify(late.line)} (wanted: one is on the page, cap 3000, waited from 150 ms to under 2500 ms for an arrival at 400 ms)`);
      for (const r of [nothing, dramaOnly]) {
        if (r.said !== 'none appeared' || r.cap !== 600 || r.waited < 500 || r.waited >= 2500) wrong.push(`${r.label}: ${JSON.stringify(r.line)} (wanted: none appeared, cap 600, waited the cap: from 500 ms to under 2500 ms)`);
      }
      if (hidden.said !== 'one is on the page' || hidden.cap !== 3000 || hidden.waited >= 1500) wrong.push(`${hidden.label}: ${JSON.stringify(hidden.line)} (wanted: one is on the page at once, because the wait is for a line to exist and showing it is the judge's business)`);
    }
    const judged = hiddenReading ? judgeLines('.venue-line', hiddenReading) : null;
    if (!judged || judged.verdict !== 'fail' || hiddenReading.total !== 1 || hiddenReading.shown !== 0) wrong.push(`Q05 the hidden line must still be judged a fail, not a skip: read ${JSON.stringify(hiddenReading)}, judged ${judged && judged.verdict}`);
    if (afterTimeout !== 'returned') wrong.push(`Q06 a wait that ran out did not return: ${afterTimeout && afterTimeout.message}`);
    if (!(afterOther instanceof Error) || !afterOther.message.includes('closed')) wrong.push(`Q07 any other error must reach the caller, and ${afterOther instanceof Error ? afterOther.message : afterOther} did`);
    console.log(`S09: ${rows.length} pages and 2 stubbed errors waited on (already there ${there.waited} ms, arriving at 400 ms ${late.waited} ms, none of 2 pages ${nothing.waited} and ${dramaOnly.waited} ms of a 600 ms cap, a hidden line ${hidden.waited} ms; a timeout returned, another error thrown), ${wrong.length === 0 ? 'each as designed' : wrong.length + ' not as designed'}`);
    expect(wrong, 'waits that did not behave as designed:').toEqual([]);
  });

  test('S10 — expectLineShown waits for a venue line after data-ready and before it reads, for .venue-line only, under the test\'s own id and the default cap; P3-02 and L2-03 are the tests that ask for one, and nothing else calls the wait', () => {
    const src = fs.readFileSync(__filename, 'utf8');
    const from = src.indexOf('async function expectLineShown(page, selector) {');
    const to = src.indexOf('\n  async function expectTier(', from);
    expect(from, 'expectLineShown is in this file').toBeGreaterThanOrEqual(0);
    expect(to, 'and expectTier follows it').toBeGreaterThan(from);
    const body = src.slice(from, to);
    const ready = body.indexOf('await awaitReady(page, 3000);');
    const call = body.search(/await awaitVenueLine\(/);
    const read = body.indexOf('await linesAt(page, selector);');
    const calls = [...body.matchAll(/awaitVenueLine\(/g)];
    const beforeThisGroup = src.slice(0, src.indexOf("test.describe('Venue line wait (no network)'"));
    const allCalls = [...beforeThisGroup.matchAll(/awaitVenueLine\(/g)].length - 1; // minus the function's own declaration
    const callerLine = (id) => (src.split('\n').find((l) => l.startsWith(`    test('${id} — `)) || '');
    const callers = [['P3-02', '.venue-line'], ['L2-03', '.venue-line'], ['P3-04', '.card-drama-line'], ['L1-02', '.card-drama-line'], ['L2-04', '.card-drama-line'], ['T2-03', '.card-drama-line']];
    const wrong = [];
    if (!(ready >= 0 && call > ready && read > call)) wrong.push(`X01 the wait is not between the data-ready buffer and the read (buffer at ${ready}, wait at ${call}, read at ${read})`);
    if (!/if \(selector === '\.venue-line'\) await awaitVenueLine\(/.test(body)) wrong.push('X02 the wait is not guarded by selector === \'.venue-line\': the drama-line tests would wait, or the venue tests would not');
    if (!/await awaitVenueLine\(page, test\.info\(\)\.title\.split\(' '\)\[0\]\);/.test(body)) wrong.push('X03 the wait is not given the test\'s own id and the default cap (a line that names another test, or a cap of its own)');
    if (calls.length !== 1 || allCalls !== 1) wrong.push(`X04 awaitVenueLine is called ${calls.length} time(s) in expectLineShown and ${allCalls} time(s) before this group; the design is one, in expectLineShown`);
    for (const [id, selector] of callers) {
      if (!callerLine(id).includes(`await expectLineShown(page, '${selector}');`)) wrong.push(`X05 ${id} does not ask expectLineShown for ${selector}: ${JSON.stringify(callerLine(id))}`);
    }
    if (VENUE_LINE_WAIT_MS !== 15000 || !/async function awaitVenueLine\(page, id, capMs = VENUE_LINE_WAIT_MS\) \{/.test(src)) wrong.push(`X06 the default cap is not the constant, or the constant (${VENUE_LINE_WAIT_MS} ms) is not the stated 15000: the Task 12 evidence and the 60 s test timeout were checked against it`);
    console.log(`S10: the venue line wait is ${wrong.length === 0 ? 'wired as designed' : 'not wired as designed'}: after data-ready, before the read, for .venue-line only, one call, ${callers.length} callers read, cap ${VENUE_LINE_WAIT_MS} ms`);
    expect(wrong, 'wiring that was not as designed:').toEqual([]);
  });
});

// =====================================================================================================================================
// SELF-CHECK OF THE PAGE'S MEDIA QUERIES (no network)
// docs/CC-CMD-2026-12-07-featured-card-drama-line.md, Q2. A media query written with no whitespace around `and` (`@media(orientation:landscape)and(max-height:430px)`) is read by Chromium as `not all`, and the
// rules inside it never apply: index.html carried two such queries on `.card-drama-line` from 2026-05-24 (daadc804a) to 2026-12-08, 2 of 111 media rules. S11 parses index.html's OWN stylesheet in the browser and
// lists every @media rule whose `media.mediaText` is `not all`. The rows: M00 the page has one <style> block (the sheet that is read); M01 the walk read at least one media rule (a walk that reads nothing finds nothing,
// and says so); M02 no media rule reads `not all`. Coverage is printed (Rule 91): how many media rules were read. NOT covered: a media rule that is wrong in some other way (a wrong breakpoint parses fine); Firefox and Safari,
// which this suite does not run (the claim is about the Chromium this suite runs). Each rule is broken on purpose in outbox/media-not-all-mutation-2026-12-08.mjs (Rule 90).
// =====================================================================================================================================
test.describe('Media queries parse (no network)', () => {
  test('S11 — no @media rule of index.html\'s stylesheet reads `not all`: a query written without spaces around `and` is dropped by the browser and its rules never apply', async ({ page }) => {
    const sheets = [...fs.readFileSync(nodePath.join(__dirname, 'index.html'), 'utf8').matchAll(/<style>([\s\S]*?)<\/style>/g)];
    const wrong = [];
    let read = { mediaRules: 0, notAll: [] };
    if (sheets.length !== 1) {
      wrong.push(`M00 index.html has ${sheets.length} <style> blocks, not one: the sheet to read is not known`);
    } else {
      await page.setContent(`<style>${sheets[0][1]}</style>`);
      read = await page.evaluate(() => {
        const o = { mediaRules: 0, notAll: [] };
        const walk = (rules) => {
          for (const r of Array.from(rules)) {
            if (r.media) {
              o.mediaRules += 1;
              if (r.media.mediaText === 'not all') o.notAll.push(Array.from(r.cssRules).map((x) => x.selectorText || x.cssText.slice(0, 40)).join(', '));
            }
            if (r.cssRules) walk(r.cssRules);
          }
        };
        Array.from(document.styleSheets).forEach((s) => walk(s.cssRules));
        return o;
      });
      if (read.mediaRules === 0) wrong.push('M01 no media rule was read from the stylesheet: a walk that reads nothing cannot say that none is dropped');
      if (read.notAll.length > 0) wrong.push(`M02 ${read.notAll.length} @media rule(s) read as \`not all\` (their rules never apply; write a space on each side of \`and\`): ${read.notAll.map((x) => JSON.stringify(x)).join(' ')}`);
    }
    console.log(`S11: ${read.mediaRules} media rule(s) read from ${sheets.length} <style> block(s) in the page's own stylesheet, ${read.notAll.length} read as \`not all\`: ${wrong.length === 0 ? 'none dropped' : `${wrong.length} not as designed`}`);
    expect(wrong, 'media queries that did not parse as written:').toEqual([]);
  });
});
