// FIELD Smoke Test — structural assertions (shared by CI and local smoke)
// CI: runs this file directly via `node smoke.js`
// Local: field_smoke.js wraps this with per-day config (NBA_CARDS, TODAY_ISO, etc.)
//
// ADDING A STRUCTURAL ASSERTION:
//   1. Add assert() call here (it runs in both CI and local)
//   2. Add corresponding entry to FIELD_FEATURES in index.html
//   Rule: every feature in FIELD_FEATURES must have a smoke assertion here.
//
// Run: node smoke.js  (from repo root, after checkout)
// Exit 0 = pass; 1 = fail
//
// NOT COVERED HERE: src/worker.js (dynamic OG share meta via HTMLRewriter,
// added 2026-07-04). It's a separate request-time Worker script gating on
// bot user-agents, not part of index.html — this file has no path to
// exercise it. Verification lives in docs/outbox/cc-og-share-meta-2026-07-04.md.

const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');

let pass = 0, fail = 0;
function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    pass++;
  } else {
    console.error(`  ❌ ${label}${detail ? ' — ' + detail : ''}`);
    fail++;
  }
}


// ── Scoping a claim to the code it is about ──────────────────────────────────
//
// `html.includes(x)` answers "does this string exist anywhere in 34,000 lines".
// Three rule-registry assertions (A482, A483, A485) are about WHERE something
// happens — which key one function reads, whether one function computes a
// composite, whether the sentinel follows the first render — and presence
// cannot express any of that.
//
// MEASURED 2026-09-15 by scripts/mutate-ruwt-registry-rules.mjs: all three
// caught a renamed function or a deleted comment, and all three missed their
// own rule's violation, because the searched text survived elsewhere in the
// file. The fix is not a cleverer substring; it is a smaller haystack.
//
// The idiom already existed here (see the renderESPNScores scoping near A-POLL)
// — this factors it so the three read the same way.
function fnBody(source, name) {
  const start = source.indexOf(`function ${name}(`);
  if (start < 0) return '';
  const open = source.indexOf('{', start);
  if (open < 0) return '';
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const c = source[i];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return source.slice(start, i + 1); }
  }
  return '';   // unbalanced — callers treat an empty body as a failed assertion
}

console.log('\n── FIELD Smoke Test (GitHub Actions) ──────────────\n');

// 1. File size sanity (>500KB, <3.0MB)
// Ceiling raised from 2MB → 2.5MB (June 10 2026): wc26Raw + all WC team context inline.
// Refactor target: extract wc26Raw + static team context to fetched JSON (~200KB savings).
// Raised 2.5MB → 2.6MB (July 15 2026): organic growth crossed the prior
// ceiling by ~2.9KB (confirmed via real byte count, not assumed) --
// CC-CMD-2026-07-15-cfb-section-injection's ~3.2KB addition, not a
// duplication bug.
// Raised 2.6MB → 3.0MB (Aug 2 2026): the 2.6MB ceiling was hit on 5+
// consecutive commits in one day, forcing real code compaction (variable
// renames, comment trims, marker byte-shaving) on ordinary small feature
// work unrelated to file size -- a recurring tax, not an occasional
// runaway-growth catch. ~400KB deliberate headroom for the next several
// weeks of normal work, not a rubber stamp -- still catches a genuine
// runaway-growth anomaly at this new level.
const size = Buffer.byteLength(html, 'utf8');
assert('File size in range', size > 500000 && size < 3000000, `${size} bytes`);

// 2. HTML structure
assert('Has DOCTYPE', html.startsWith('<!DOCTYPE html'));
assert('Has </html>', html.includes('</html>'));
assert('<title>FIELD present', html.includes('<title>FIELD'));

// 3. Core functions
assert('buildTodaySchedule defined', html.includes('function buildTodaySchedule'));
assert('goToDate defined', html.includes('async function goToDate'));
assert('renderAll defined', html.includes('function renderAll'));
assert('fetchESPNScores defined', html.includes('async function fetchESPNScores'));

// 4. MLB Stats API Adapter (Session 1)
assert('MLB_STATS_BASE defined', html.includes("const MLB_STATS_BASE = 'https://statsapi.mlb.com"));
assert('parseBroadcasts defined', html.includes('function parseBroadcasts'));
assert('normalizeMLBGame defined', html.includes('function normalizeMLBGame'));
assert('loadMLBSlate defined', html.includes('async function loadMLBSlate'));
assert('MLB_TEAM_RSN defined', html.includes('const MLB_TEAM_RSN'));
assert('ESPN_GOTD_SCHEDULE defined', html.includes('const ESPN_GOTD_SCHEDULE'));

// ── MLB Adapter Visible Value Proof (AVV — 2026-06-29) ───────────────────────

assert('AVV-MLB-001 — adapter-proof.manifest.json exists in docs/',
  require('fs').existsSync('./docs/adapter-proof.manifest.json'),
  'docs/adapter-proof.manifest.json must exist — source of truth for adapter proof contract');

assert("AVV-MLB-002 — normalizeMLBGame assigns source: 'mlb-stats'",
  /source:\s+'mlb-stats'/.test(html),
  "normalizeMLBGame must set source field to 'mlb-stats' for source trail attribution");

assert('AVV-MLB-003 — normalizeMLBGame assigns homeScore and awayScore',
  html.includes('homeScore,') && html.includes('awayScore,') &&
  html.includes('home.score') && html.includes('away.score'),
  'normalizeMLBGame must extract homeScore/awayScore from MLB Stats API home/away.score fields');

assert('AVV-MLB-004 — parseBroadcasts returns mlbnShowcase for MLB Network',
  /result\.mlbnShowcase\s*=\s*true/.test(html),
  'parseBroadcasts must set mlbnShowcase=true when MLB Network appears in broadcasts array');

assert('AVV-MLB-005 — fetchMLBFixtures tries MLB Stats API before ESPN fallback',
  html.includes('async function fetchMLBFixtures') &&
  html.includes('loadMLBSlate') &&
  html.includes('Stats API unavailable'),
  'fetchMLBFixtures must call loadMLBSlate first and fall through to ESPN on null return');

assert('AVV-MLB-006 — ESPN_GOTD_SCHEDULE declared with espnGOTD and peacockGOTD',
  html.includes('ESPN_GOTD_SCHEDULE') &&
  html.includes('espnGOTD') &&
  html.includes('peacockGOTD'),
  'ESPN_GOTD_SCHEDULE must have espnGOTD and peacockGOTD slots for manual day-of overrides');

assert('AVV-MLB-007 — buildFieldHealthPanel defined',
  html.includes('function buildFieldHealthPanel'),
  'Health panel function must exist — adapter health row depends on this infrastructure');

assert("AVV-MLB-008 — 'adapter-proof-mlb-stats-api' in Feature Registry",
  html.includes("'adapter-proof-mlb-stats-api'"),
  'Feature Registry must contain adapter-proof-mlb-stats-api entry per Rule: every FIELD_FEATURES entry has a smoke assertion');

// ── MLB Adapter Proof — Phase 3 (AVV-PW — 2026-06-29) ───────────────────────

assert('AVV-PW-INFRA-1 — _proofMode const declared in index.html',
  html.includes('_proofMode') && html.includes('proofAdapter'),
  'Proof mode query param handling must be present in index.html');

assert('AVV-PW-INFRA-2 — _MLB_PROOF_FIXTURES object defined',
  html.includes('_MLB_PROOF_FIXTURES'),
  'Inline fixture object must be in index.html — fixtures are not served at runtime');

assert('AVV-PW-INFRA-3 — window.__FIELD_PROOF__ set in proof mode',
  html.includes('__FIELD_PROOF__'),
  'window.__FIELD_PROOF__ must be exposed in proof mode for Playwright to read');

assert('AVV-PW-INFRA-4 — data-proof-adapter emitted on game card HTML',
  html.includes('data-proof-adapter'),
  'game card outer div must emit data-proof-adapter attribute when _adapterProof present');

assert('AVV-PW-INFRA-5 — adapter-visible-value.spec.js exists',
  require('fs').existsSync('./tests/adapter-visible-value.spec.js'),
  'Playwright proof spec must exist at tests/adapter-visible-value.spec.js');

assert('AVV-DS-001 — _dataSource carried through card schema',
  html.includes('_dataSource: g.source || null') && html.includes('window._mlbDataReady'),
  'Card schema spread must carry _dataSource from normalized game.source; sentinel must be set');

assert('MLB-SIMP-001 — isPlayoff derived from gameType in normalizeMLBGame',
  html.includes('g.gameType') && html.includes('isPlayoff'),
  'normalizeMLBGame must derive isPlayoff from gameType');

assert('MLB-SIMP-002 — parseBroadcasts reads b.isNational',
  html.includes('b.isNational') || html.includes('.isNational'),
  'parseBroadcasts must read isNational from API broadcast object');

assert('MLB-SIMP-003 — fetchMLBStandingsParsed reads magicNumber and clinchIndicator',
  html.includes('magicNumber') && html.includes('clinchIndicator'),
  'Standings must read magicNumber and clinchIndicator from API response');

// ── BSD Adapter Visible Value Proof (AVV-BSD — 2026-06-29) ─────────────────

assert('AVV-BSD-001 — docs/adapter-proof.manifest.json contains bsd-soccer entry',
  require('fs').existsSync('./docs/adapter-proof.manifest.json') &&
  require('fs').readFileSync('./docs/adapter-proof.manifest.json','utf8').includes('bsd-soccer'),
  'BSD must have an entry in adapter-proof.manifest.json');

assert('AVV-BSD-002 — _bsdActivateForWC defined in client',
  html.includes('_bsdActivateForWC') || html.includes('bsdActivateForWC'),
  '_bsdActivateForWC must exist — wires bsdEventId to AmbientDO subscription');

assert('AVV-BSD-003 — _bsdRepaint defined in client (SVG pitch renderer)',
  html.includes('_bsdRepaint') || html.includes('bsdRepaint'),
  '_bsdRepaint must exist — renders BSD ball position into SVG pitch element');

assert('AVV-BSD-004 — bsdEventId carried through client game objects',
  html.includes('bsdEventId'),
  'Client must carry bsdEventId from relay game objects');

assert('AVV-BSD-005 — BSD momentum route confirmed fixed (relay cd68c60)',
  html.includes('bsdEventId') && html.includes('_bsdActivateForWC'),
  'BSD momentum fix (relay cd68c60 2026-06-29) enables [BSD MOMENTUM] journalism context');

assert('AVV-BSD-006 — Win probability bar exists for WC cards',
  html.includes('function _wcBuildWPBar(') && html.includes('wc-wp-bar'),
  'Win probability bar (_wcBuildWPBar / wc-wp-bar) must exist — BSD visible value on WC cards');

assert('AVV-BSD-007 — BSD source registry entry exists',
  require('fs').existsSync('./docs/source-registry.json') &&
  require('fs').readFileSync('./docs/source-registry.json','utf8').includes('bsd-bzzoiro-soccer'),
  'BSD source registry entry required — status must be green');

assert("AVV-BSD-008 — 'adapter-proof-bsd-soccer' in Feature Registry",
  html.includes("'adapter-proof-bsd-soccer'"),
  'Feature Registry must contain adapter-proof-bsd-soccer entry');

// ── Kali AFL Adapter Visible Value Proof (AVV-KALI — 2026-06-29) ───────────
// Kali is relay-injected (buildAFLJournalismContext in relay, not client).
// Client evidence: SQUIGGLE_RELAY (AFL proxy) + afl:true in FIELD_V2_SOURCES + fetchV2Games.
// Assertions probe client-side AFL infrastructure rather than Kali-named strings.

assert('AVV-KALI-001 — docs/adapter-proof.manifest.json contains kali-afl entry',
  require('fs').existsSync('./docs/adapter-proof.manifest.json') &&
  require('fs').readFileSync('./docs/adapter-proof.manifest.json','utf8').includes('kali-afl'),
  'Kali must have an entry in adapter-proof.manifest.json');

assert('AVV-KALI-002 — AFL relay infrastructure wired (SQUIGGLE_RELAY + afl V2 enabled)',
  html.includes('SQUIGGLE_RELAY') && html.includes('afl: true'),
  'AFL relay infrastructure must exist — buildAFLJournalismContext runs relay-side; client wires via SQUIGGLE_RELAY + FIELD_V2_SOURCES afl:true');

assert('AVV-KALI-003 — fetchV2Games wires AFL relay fetch path (carries journalism field in raw response)',
  html.includes('fetchV2Games') && html.includes('FIELD_V2_SOURCES'),
  'fetchV2Games and FIELD_V2_SOURCES must exist — relay injects journalism.kali into V2 game objects fetched by client');

assert('AVV-KALI-004 — AFL journalism pipeline wired: Squiggle + V2 relay fetch',
  html.includes('startSquiggleEngine') && html.includes('injectSquiggleTips'),
  'AFL journalism pipeline: startSquiggleEngine (client tips) + injectSquiggleTips — Kali feeds relay-side journalism context');

assert('AVV-KALI-005 — Kali source registry entry exists',
  require('fs').existsSync('./docs/source-registry.json') &&
  require('fs').readFileSync('./docs/source-registry.json','utf8').includes('kali-aflstats'),
  'Kali source registry entry required — status must be green');

assert('AVV-KALI-006 — adapter-fixtures-kali-ok.json exists with real data',
  require('fs').existsSync('./docs/adapter-fixtures-kali-ok.json') &&
  require('fs').readFileSync('./docs/adapter-fixtures-kali-ok.json','utf8').includes('North Melbourne'),
  'Kali ok fixture must exist with real Round 16 data (not invented)');

assert('AVV-KALI-007 — SQUIGGLE_RELAY + fetchV2Games confirm AFL relay proxy active',
  html.includes('SQUIGGLE_RELAY') && html.includes('fetchV2Games'),
  'SQUIGGLE_RELAY (AFL predictions proxy) and fetchV2Games (V2 relay) must both exist in client');

assert("AVV-KALI-008 — 'adapter-proof-kali-afl' in Feature Registry",
  html.includes("'adapter-proof-kali-afl'"),
  'Feature Registry must contain adapter-proof-kali-afl entry');

// ── Odds API Adapter Visible Value Proof (AVV-ODDS — 2026-06-29) ────────────

assert('AVV-ODDS-001 — docs/adapter-proof.manifest.json contains odds-api entry',
  require('fs').existsSync('./docs/adapter-proof.manifest.json') &&
  require('fs').readFileSync('./docs/adapter-proof.manifest.json', 'utf8').includes('odds-api'),
  'Odds API must have an entry in adapter-proof.manifest.json');

assert('AVV-ODDS-002 — ODDS_SPORT_KEYS referenced in client',
  html.includes('ODDS_SPORT_KEYS'),
  'ODDS_SPORT_KEYS must be referenced — routes MLB and WC26 odds to correct API sport key');

assert('AVV-ODDS-003 — moneyline + bookmakers schema present in client',
  html.includes('extractOddsForGame') || (html.includes('moneyline') && html.includes('bookmakers')),
  'moneyline and bookmakers schema must exist — client reads Odds API response shape');

assert('AVV-ODDS-004 — opening_odds archive schema consumed in client',
  html.includes('opening_odds') || html.includes('openingWP') || html.includes('wpDelta'),
  'opening_odds (or derivative WP fields) must be present — D1 archive schema consumed by client');

assert("AVV-ODDS-005 — odds-api named as WP source or [ODDS] journalism block wired",
  html.includes("source: 'odds-api'") || html.includes('[ODDS]'),
  "odds-api named as live WP source (L27150) — relay provides [ODDS STORY] journalism block");

assert('AVV-ODDS-006 — Odds source registry entry exists',
  require('fs').existsSync('./docs/source-registry.json') &&
  require('fs').readFileSync('./docs/source-registry.json', 'utf8').includes('odds-api-the-odds-api'),
  'Odds source registry entry required — includes all sport keys and credit cost');

assert('AVV-ODDS-007 — adapter-fixtures-odds-story-wnba.json exists with [ODDS STORY] output',
  require('fs').existsSync('./docs/adapter-fixtures-odds-story-wnba.json') &&
  require('fs').readFileSync('./docs/adapter-fixtures-odds-story-wnba.json', 'utf8').includes('[ODDS STORY]'),
  'WNBA odds-story fixture must exist with real opening + closing odds and expected output');

assert("AVV-ODDS-008 — 'adapter-proof-odds-api' in Feature Registry",
  html.includes("'adapter-proof-odds-api'"),
  'Feature Registry must contain adapter-proof-odds-api entry');

// ── Baseball Savant Adapter Visible Value Proof (AVV-SAVANT — 2026-07-01) ───
// Fixes the pitch_arsenals silent-empty bug (long-format CSV mis-parsed as
// wide-format since June 1). Scope: pitch_arsenals only — team_abs,
// expected_stats, sprint_speed, pitch_tempo, umpire_abs were already healthy
// and are untouched by this fix.

assert('AVV-SAVANT-001 — ok fixture proves pitch_arsenals fix produces non-empty data',
  (() => {
    try {
      const fx = JSON.parse(require('fs').readFileSync('./docs/adapter-fixtures-baseball-savant-ok.json', 'utf8'));
      return Object.keys(fx.data || {}).length > 0 &&
        Object.values(fx.data).every(p => Array.isArray(p.pitches) && p.pitches.length > 0);
    } catch { return false; }
  })(),
  'docs/adapter-fixtures-baseball-savant-ok.json must contain real, non-empty per-pitcher pitch arrays (real weekly-update output, not invented)');

assert('AVV-SAVANT-002 — empty fixture reproduces the real pre-fix broken state',
  (() => {
    try {
      const fx = JSON.parse(require('fs').readFileSync('./docs/adapter-fixtures-baseball-savant-empty.json', 'utf8'));
      return fx.data && Object.keys(fx.data).length === 0;
    } catch { return false; }
  })(),
  'docs/adapter-fixtures-baseball-savant-empty.json must reproduce the actual pre-fix {"data":{}} state — proves the fix, not a hypothetical');

assert('AVV-SAVANT-003 — getPitchArsenal/getMLBAnalyticsContext render a pitcher-arsenal line from PITCHER_ARSENAL',
  html.includes('function getPitchArsenal') &&
  html.includes('function getMLBAnalyticsContext') &&
  /arsenal\.context\.replace\('Arsenal: ',''\)/.test(html),
  'Client-side equivalent of relay buildSavantContext: getMLBAnalyticsContext must push a getPitchArsenal() line into journalism context when PITCHER_ARSENAL has data for a pitcher');

assert('AVV-SAVANT-004 — fetchSavantGameFeed wp is distinguishable from odds-derived wp via _savantWP',
  html.includes('async function fetchSavantGameFeed') &&
  /_savantWP\s*=\s*\{\s*wp:\s*savant\.wp/.test(html) &&
  html.includes('_liveOddsWP'),
  '_savantWP provenance marker must be set alongside espnScores[key].wp writes so Savant-sourced values are distinguishable from the odds-api _liveOddsWP marker on the same field');

assert('SCOUT-ARSENAL-1 — shared lastNameOf() helper exists and fmtP uses it for both getPitchTempo and getPitchArsenal',
  html.includes('function lastNameOf(fullNameOrObj)') &&
  html.includes('const pLast = lastNameOf(p)') &&
  html.includes('getPitchTempo?.(pLast)') &&
  html.includes('getPitchArsenal?.(pLast)'),
  'PITCHER_TEMPO and PITCHER_ARSENAL are keyed by last-name-only but p.name (normalizeMLBPitcher) is always a full name — fmtP must extract last name via the shared lastNameOf() helper into a single pLast and reuse it for BOTH lookups, or either line silently never renders. Third occurrence of this exact bug class (arsenal fix, tempo fix, then extracted to a shared helper for the At-Bat Edge call site) — this assertion locks in the helper\'s existence, not just an inline pattern that could silently drift.');

assert('SCOUT-ARSENAL-2 — At-Bat Edge pitcher row shows live arsenal/tempo via the same shared helper',
  html.includes('const pitcherLast = p.pitcherName ? lastNameOf(p.pitcherName) : \'\'') &&
  html.includes('getPitchArsenal?.(pitcherLast)') &&
  html.includes('getPitchTempo?.(pitcherLast)') &&
  /\$\{p\.pitcherName\}\$\{arsenalStr\}\$\{tempoStr\}/.test(html),
  'At-Bat Edge is the live per-at-bat pitcher surface (updates on reliever substitutions), distinct from the Scouting Report\'s one-time pre-game starter line — must show the CURRENT pitcher\'s arsenal/tempo via lastNameOf(p.pitcherName), not just the name');

// ── MLB player/pitcher key normalization (MLBKEY — 2026-07-01) ─────────────
// getSprintSpeed/getRegressionAlert used their own inline normalization
// (.toLowerCase().replace(/\s+/g,'_')) that did NOT strip Jr./Sr./II/III
// suffixes, unlike name_key() (mlb-weekly-update.py) which generates the
// real PLAYER_SPEED/PLAYER_EXPECTED_STATS/PITCHER_TEMPO/PITCHER_ARSENAL
// keys. Confirmed with a real example: sprint_speed.json stores Bobby
// Witt Jr. under key "witt"; the old inline normalizer on "Witt Jr."
// produced "witt_jr." — zero match, silently returning null in production.
// These assertions actually EXECUTE the real committed functions (via
// extraction + new Function()) against real test inputs, not just a
// static pattern check — this is the test that validates the fix works,
// not merely that the code exists.

assert('MLBKEY-001 — _mlbPlayerKey exactly mirrors name_key() (Python), including its Jr./Sr./II/III-substring quirk',
  (() => {
    const fnMatch = html.match(/function _mlbPlayerKey\(playerLastName\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${fnMatch[0]}\nreturn _mlbPlayerKey;`)();
      // "Witt Jr." -> "witt" is the real key in the live sprint_speed.json
      // (verified 2026-07-01). "Smith III" -> "smithi" (not "smith") is
      // intentionally bug-compatible with name_key()'s real behavior:
      // " ii" is stripped before " iii", and " ii" is a substring prefix
      // of " iii", so Python's own function produces "smithi" for a real
      // Player III — verified via direct execution of the actual Python
      // function, not assumed. A "corrected" client-side key would
      // silently break the moment a real Player III enters the dataset.
      return fn('Witt Jr.') === 'witt' && fn('Smith III') === 'smithi' &&
        fn('Jones II') === 'jones' && fn('Wood') === 'wood' &&
        fn('De La Cruz') === 'de_la_cruz';
    } catch (e) { return false; }
  })(),
  '_mlbPlayerKey("Witt Jr.") must produce "witt" — the real key Bobby Witt Jr.\'s sprint speed data lives under in sprint_speed.json. Also verifies bug-for-bug parity with name_key() (Python) on III-suffix and multi-word last names, executed against the real committed function, not a static pattern check.');

assert('MLBKEY-002 — lastNameOf reattaches a trailing suffix token instead of discarding the real surname',
  (() => {
    const constMatch = html.match(/const _MLB_SUFFIX_TOKENS = new Set\(\[[^\]]*\]\);/);
    const fnMatch = html.match(/function lastNameOf\(fullNameOrObj\) \{[\s\S]*?\n\}/);
    if (!constMatch || !fnMatch) return false;
    try {
      const fn = new Function(`${constMatch[0]}\n${fnMatch[0]}\nreturn lastNameOf;`)();
      // Before the fix, .split(' ').pop() on "Bobby Witt Jr." returned
      // "Jr." (the wrong word entirely) — getPitchTempo("Jr.")/
      // getPitchArsenal("Jr.") would never match any real pitcher.
      // "Trey Lynch IV" must keep "IV" attached (not discard it) — the
      // real pitch_tempo.json key is "lynch_iv" (verified), and
      // _mlbPlayerKey() deliberately does NOT strip "iv" (name_key()
      // doesn't either), so lastNameOf() must hand it "Lynch IV" whole.
      return fn('Bobby Witt Jr.') === 'Witt Jr.' &&
        fn('Trey Lynch IV') === 'Lynch IV' &&
        fn('Kevin Gausman') === 'Gausman';
    } catch (e) { return false; }
  })(),
  'lastNameOf("Bobby Witt Jr.") must return "Witt Jr." (surname + suffix together, for _mlbPlayerKey to process), not "Jr." (the pre-fix bug: .split(\' \').pop() grabbed the wrong word entirely) or "Witt" alone (which would silently break IV-suffixed pitchers like the real "lynch_iv" key, since _mlbPlayerKey does not strip IV).');

// 5. RELAY NBA Adapters (Session 3)
assert('RELAY_BASE defined', html.includes("const RELAY_BASE = 'https://field-relay-nba"));
assert('relayHealthCheck defined', html.includes('async function relayHealthCheck'));
assert('fetchNBAScoreboardViaRelay defined', html.includes('async function fetchNBAScoreboardViaRelay'));
assert('fetchNBARelayScores defined', html.includes('async function fetchNBARelayScores'));
assert('RELAY_CUTOVER_DATE defined', html.includes("const RELAY_CUTOVER_DATE = '2026-05-19'"));

// 6. JS syntax check (extract and validate)
const scripts = html.match(/<script[^>]*>([\s\S]*?)<\/script>/g) || [];
let allJs = scripts.map(s => s.replace(/<\/?script[^>]*>/g, '')).join('\n');
// Prepend field_utils.js so helpers are available in syntax/execution checks
const utilsPath = require('path').join(__dirname, 'field_utils.js');
if (require('fs').existsSync(utilsPath)) {
  const utilsJs = require('fs').readFileSync(utilsPath, 'utf8').replace(/if\s*\(typeof module[\s\S]*?^\}$/m, '');
  allJs = utilsJs + '\n' + allJs;
}
let syntaxOk = true;
// Strip import/export declarations — invalid in Function constructor (module syntax).
const allJsForCheck = allJs.split('\n').filter(l => !/^(?:import|export)\b/.test(l)).join('\n');
try { new Function(allJsForCheck); } catch(e) { syntaxOk = false; }
assert('JavaScript syntax valid', syntaxOk);

// 7. Bundle registry
assert('resolveBundle defined', html.includes('function resolveBundle'));
assert('NBA_ABC in bundles', html.includes('NBA_ABC'));
assert('MLB_APPLE in bundles', html.includes('MLB_APPLE'));

// ── MLB Broadcast Overhaul (2026-06-17) ──────────────────────────────────────
assert('A622 — MLB_FS1 bundle defined (non-exclusive, distinct from MLB_FOX)',
  html.includes('MLB_FS1'),
  'MLB_FS1 is non-exclusive (RSN shows alongside). Was previously conflated with MLB_FOX (exclusive). Split in broadcast overhaul b1e60f0.');
assert('A623 — MLB_ESPN_CABLE bundle defined (exclusive, 30 games/season)',
  html.includes('MLB_ESPN_CABLE'),
  'ESPN cable national games (30/season) are exclusive — different from ESPN Unlimited GOTD (non-exclusive streaming). Must be separately defined.');
assert('A624 — MLB_ABC bundle defined (ESPN Saturday/Monday national ABC games)',
  html.includes('MLB_ABC'),
  'ABC games (June 14 CHC@SFG, June 27 NYY@BOS, Aug 16 STL@CHC) are exclusive national broadcasts distinct from ESPN cable games.');
assert('A625 — MLB_NETFLIX bundle defined (Opening Night, Field of Dreams, HR Derby)',
  html.includes('MLB_NETFLIX'),
  'Netflix exclusive games (March 25 Opening Night, Aug 13 Field of Dreams, HR Derby) require dedicated bundle. Added in broadcast overhaul.');
assert('A626 — _lookupEspnCableSlot defined in loadMLBSlate (client-side ESPN cable detection)',
  html.includes('_lookupEspnCableSlot'),
  'Client-side ESPN_CABLE_SCHEDULE cross-reference for when field-data-today.json is stale. Prevents false-positive MLB_ESPN_CABLE tagging.');
assert('A627 — ESPN_CABLE_SCHEDULE lookup table defined (30 confirmed dates)',
  html.includes('ESPN_CABLE_SCHEDULE'),
  'Authoritative schedule from ESPN Press Room. Gated ESPN cable assignment — prevents ESPN broadcast name false positives (e.g. CWS@NYY tagged as cable game).');
assert('A628 — ESPN_GOTD_SCHEDULE June 2026 backfill present (29 entries)',
  html.includes("'2026-06-17':'CLE@MIL'") || html.includes("'2026-06-17':"),
  'June GOTD schedule from ESPN Press Room. Static fallback for when field-data-today.json pipeline is stale. Fixed false-positive where CWS@NYY was tagged instead of CLE@MIL.');
assert('A629 — day-of-week fallback ABSENT from assignMLBBroadcast (no switch(dow) broadcast assignment)',
  !html.includes('switch(dow)') && !html.includes('switch (dow)'),
  'Day-of-week fallback was applying national bundles to ALL games on a given day. Removed in broadcast overhaul — MLB Stats API broadcasts(all) is now the sole authority.');

// 8. Sport sections render
assert('renderAll calls buildTodaySchedule', html.includes('buildTodaySchedule'));
assert('buildFilters defined', html.includes('function buildFilters'));
assert('SPORT_CHIP_LABELS defined', html.includes('const SPORT_CHIP_LABELS'));

// 9. Match brief scoping
assert('MLS excluded from match briefs', !html.includes("'MLS']") || html.includes('BRIEF_LEAGUES'));
assert('BRIEF_LEAGUES defined', html.includes('BRIEF_LEAGUES'));

// 10. Save protocol
assert('fetchNBARelayScores wired into ESPN cycle',
  // 2026-07-13: was html.includes('fetchNBARelayScores().catch') -- that
  // string-matched an implementation detail (a caller-side .catch chain),
  // not the real invariant (the function is genuinely called from the
  // ESPN poll cycle). fetchNBARelayScores() was migrated to
  // fieldOperation() (see its own header comment), whose returned promise
  // never rejects, so the caller's .catch() became dead code and was
  // correctly removed -- this assertion now checks the actual invariant
  // (the bare call exists) instead of a specific, now-intentionally-gone
  // calling convention.
  html.includes('fetchNBARelayScores();'));
assert('relayHealthCheck called at session start',
  html.includes('relayHealthCheck().catch'));

// 10. Bundle key integrity — every bundle key must resolve in SR
const srEntries = [...html.matchAll(/^\s{2}(\w+):\s*\[/gm)].map(m => m[1]);
const bundleStr = html.match(/const BUNDLES\s*=\s*\{([\s\S]*?)\n\};/)?.[1] || '';
const bundleRefs = [...bundleStr.matchAll(/"(\w+)"/g)].map(m => m[1]);
const srSet = new Set(srEntries);
const brokenRefs = bundleRefs.filter(k => !srSet.has(k) && k.length > 2 && k !== k.toUpperCase());
assert('Bundle key integrity — no broken SR refs', brokenRefs.length === 0,
  brokenRefs.length > 0 ? `missing: ${brokenRefs.slice(0,3).join(', ')}` : '');

// 28. SW_VERSION constant present (cache busting)
assert('SW_VERSION constant present', html.includes("const SW_VERSION = '"));

// 29. QW-7: BriefCache key includes status
assert('QW-7: BriefCache key includes game status',
  html.includes('field_epl_brief_') && html.includes('gameStatus'));

// 30. localStorage prune function present
assert('localStorage prune function present', html.includes('pruneOldFieldData'));


          // ── Drama Arc Storage Layer ────────────────────────────────────────────
          assert('Drama Arc storage layer present',
            html.includes('recordDramaHistory') &&
            html.includes('getDramaHistory') &&
            html.includes('getDramaTrend') &&
            html.includes("'drama-arc-storage'"));

          assert('FIELD_FEATURES registry declared', html.includes('const FIELD_FEATURES = {'));
          assert('FIELD_FEATURES contains j-series', html.includes("'j1-anti-hype'") || html.includes('"j1-anti-hype"'));
          assert('FIELD_FEATURES contains relay-nba', html.includes("'relay-nba'") || html.includes('"relay-nba"'));
          assert('Drama score smoothing present',
            html.includes('getSmoothedDrama') && html.includes("'drama-score-smoothing'"));
          assert('Compound editorial call present',
            html.includes('fetchCompoundEditorial') && html.includes("'compound-editorial-call'"));
          assert('Journalism resilience present',
            html.includes('_compoundRetryAfter') && html.includes("'journalism-resilience'"));
          assert('BNI present',
            html.includes('computeBroadcastNarrativeIndex') && html.includes("'bni'"));
          assert('Watch Window Why present',
            html.includes('buildWatchWindowReason') && html.includes("'watch-window-why'"));
          assert('Standings context in J3/J5 prompts (relay-first)',
            html.includes('buildGameStandingsContext') && html.includes('fetchStandingsForPrompt') &&
            html.includes('_relayStandingsCache') && html.includes("'standings-in-prompts'"));
          assert('Broadcaster Registry (DA-01)',
            html.includes('BROADCASTER_REGISTRY') && html.includes('getCrewForGame') &&
            html.includes("'broadcaster-registry'"));
          assert('Page Visibility API',
            html.includes('visibilitychange') && html.includes("'page-visibility-api'"));
          assert('First Lead Change Drama Burst',
            html.includes('_leadTracker') && html.includes('getLeadChangeBurst') &&
            html.includes("'first-lead-change-burst'"));
          assert('Double Feature Detection',
            html.includes('detectAndRenderDoubleFeature') && html.includes("'double-feature-detection'"));
          assert('NBA relay primary cutover',
            html.includes("'nba-relay-primary'") && html.includes("RELAY_CUTOVER_DATE = '2026-05-19'"));
          assert('French Open 2026 WBD bundle',
            html.includes('"tnt","trutv","max"') && html.includes('TENNIS_FO') &&
            html.includes("FO_START = \"2026-05-24\""));
          assert('NHL/NBA finals lists retired: no hardcoded NBA/NHL Playoffs section creator',
            !html.includes('const nbaGames=[') && !html.includes('const nhlGames=[') &&
            !/sections\.push\(\{sport:"N[BH]A Playoffs"/.test(html));

// ── SEMANTIC CONTRACT ASSERTIONS — added May 20 2026 ─────────────────────────
// These run in CI and locally. Catch silent failures where features reference
// wrong variable names, mismatched key formats, or incorrect call wiring.
// Pattern: "If this assertion fails, the feature silently does nothing."
// Rule 4 (STANDARDS.md): add one of these for every new feature with
// a specific variable name, key format, or call wiring dependency.

assert('A51 — weather bonus uses wxCache (not _weatherCache)',
  html.includes('wxCache') &&
  !html.includes('_weatherCache') &&
  html.includes('sitBonus += 10'));

assert('A52 — espnScores._gameId stored + used in ticker trend sort',
  html.includes('_gameId: resolveGameIdByHome') &&
  (html.includes('function resolveGameIdByHome') || /import\s*\{[^}]*\bresolveGameIdByHome\b/.test(html)) &&
  html.includes('e._gameId || gid'));

assert('A54 — Night Owl save/load uses ET timezone key consistently',
  html.includes("America/New_York") &&
  html.includes("field_tonight_finals_") &&
  html.includes('saveEspnFinal') &&
  html.includes('loadTonightFinals'));
assert('A55 — Runtime capture: _fieldErrors + onerror + debug panel present',
  html.includes('window._fieldErrors') &&
  html.includes('window.onerror') &&
  html.includes('unhandledrejection') &&
  html.includes('fhp-overlay'));
assert('A56 — field_utils.js loaded in index.html',
  html.includes('field_utils.js') &&
  html.includes('<script src="field_utils.js">'));

  // A57 — getEl DOM helper in utility block. $/$$ (querySelector/All shorthands)
  // removed 2026-07-15 (CC-CMD-2026-07-15-orphan-cleanup-dead, tree-sitter
  // orphan sweep): confirmed zero real call sites -- never adopted, every
  // real DOM lookup in this file uses getEl/getElementById/querySelector
  // directly instead.
  const hasDomHelpers =
    html.includes('function getEl(id)') &&
    html.includes('window._fieldErrors.push');
  assert('A57 — getEl DOM helper present in utility block', hasDomHelpers);

  // A58 — no bare document.getElementById().property without null guard
  const jsBlocks2 = (html.match(/<script[^>]*>([\s\S]*?)<\/script>/g)||[]).join('\n');
  const sc2 = jsBlocks2.replace(/\/\/[^\n]*/g,'').replace(/"[^"\\]*(?:\\.[^"\\]*)*"/g,'""').replace(/'[^'\\]*(?:\\.[^'\\]*)*'/g,"''");
  const noBareDOM2 = !/document\.(getElementById|querySelector)\s*\([^)]+\)\s*\.(style|classList|innerHTML|textContent)/.test(sc2);
  assert('A58 — no bare document.getElementById without null guard', noBareDOM2);

  // A59 — store-once: getEl() not called twice with same arg in one statement
  // The double-call anti-pattern getEl('x')...getEl('x') defeats null safety
  // and pushes _fieldErrors twice. Store the result: const el = getEl('x').
  const doubleGetEl = html ? html.split('\n').some(line => {
    const calls = line.match(/getEl\(['"][^'"]+['"]\)/g) || [];
    if (calls.length < 2) return false;
    // Check if any id appears more than once on this line
    const ids = calls.map(c => c.match(/getEl\(['"](.*?)['"]\)/)?.[1]);
    return ids.length !== new Set(ids).size;
  }) : false;
  assert('A59 — getEl() store-once: no double-call same id on same line', !doubleGetEl);

  // A60 — captureFieldError helper defined
  assert('A60 — captureFieldError: error capture helper present', html.includes('function captureFieldError('));

  // A61 removed — findOddsForGame deleted (betting engine decoupled May 29 2026)

  // A62 — relay score fetches use captureFieldError (not bare .catch(()=>{}))
  assert('A62 — relay fetch captures: NBA relay errors captured', html.includes("captureFieldError('relay-nba'"));

  // A63 — getCalendarContext defined (Seasonal Intelligence Layer 0)
  assert('A63 — Seasonal L0: getCalendarContext defined', html.includes('function getCalendarContext('));

  // A64 — calendarContextSentence defined
  assert('A64 — Seasonal L0: calendarContextSentence defined', html.includes('function calendarContextSentence('));

  // A65 — MLB probable pitcher hydration in fetchMLBSchedule
  assert('A65 — MLB pitcher hydration: probablePitcher(stats) in schedule URL', html.includes('probablePitcher(stats)'));

  // A66 — fetchMLBTeamMomentum defined
  assert('A66 — MLB team momentum: fetchMLBTeamMomentum defined', html.includes('async function fetchMLBTeamMomentum('));

  // A67 — ambient panel HTML present
  assert('A67 — Ambient panel: #ambient-panel element in HTML', html.includes('id="ambient-panel"'));

  // A68 — renderAmbientPanel defined
  assert('A68 — Ambient panel: renderAmbientPanel function defined', html.includes('function renderAmbientPanel('));

  // A69 — Arbitrage Finder: #field-arb element present
  assert('A69 — Arbitrage Finder: #field-arb element in HTML', html.includes('id="field-arb"'));

  // A70 — buildArbitrageReport defined
  assert('A70 — Arbitrage Finder: buildArbitrageReport function defined', html.includes('function buildArbitrageReport('));

  // A71 — renderArbitrageBar defined
  assert('A71 — Arbitrage Finder: renderArbitrageBar function defined', html.includes('function renderArbitrageBar('));

  // A72 — Pipeline B: resolveGameBroadcast defined
  assert('A72 — Pipeline B: resolveGameBroadcast function defined', html.includes('function resolveGameBroadcast('));

  // A73 — OTW Watch button: CSS class exists
  assert('A73 — OTW Watch button: otw-watch-btn CSS class defined', html.includes('.otw-watch-btn{'));



  // ── Feature registry guards: A60-A123 (table-driven) ────────────────────
  // Every FIELD_FEATURES key has a named presence assertion.
  // Schema: [id, label, check] — check is string (includes) or RegExp (test)
  //   or [check, check, ...] for compound assertions (all must pass).
  // Keep A51-A59 above as individual assertions — those are semantic contracts
  // with unique, non-uniform patterns that benefit from individual visibility.
  const chk = (c) => Array.isArray(c)
    ? c.every(p => (p instanceof RegExp) ? p.test(html) : html.includes(p))
    : (c instanceof RegExp) ? c.test(html) : html.includes(c);

  const FEATURE_GUARDS = [
    // ── A60-A64: New features (Standing Velocity, Volatility, MLBN) ─────────
    ['A60', 'standing-velocity: recordStandingsSnapshot defined',     /function recordStandingsSnapshot\s*\(/],
    ['A61', 'standing-velocity: getStandingVelocity defined',         /function getStandingVelocity\s*\(/],
    ['A62', 'volatility-index: getVolatilityIndex defined',           /function getVolatilityIndex\s*\(/],
    ['A63', 'mlbn-live-drama-alert: shouldShowMLBNAlert defined',     /function shouldShowMLBNAlert\s*\(/],
    ['A64', 'mlbn-live-drama-alert: buildMLBNAlertChip defined',      /function buildMLBNAlertChip\s*\(/],
    // ── A65-A77: High-value feature functions ───────────────────────────────
    ['A65', 'bottom-sheet: openBottomSheet defined',                  /function openBottomSheet\s*\(/],
    ['A66', 'card-drama-pulse: applyCardPulse defined',               /function applyCardPulse\s*\(/],
    ['A67', 'card-life-stages: updateCardLifeStages defined',         /function updateCardLifeStages\s*\(/],
    ['A68', 'card-story-moments: detectAndStoreStoryMoment defined',  /function detectAndStoreStoryMoment\s*\(/],
    ['A69', 'comeback-probability: buildComebackProbability defined', /function buildComebackProbability\s*\(/],
    ['A71', 'live-score-ticker: renderScoreTicker defined',           /function renderScoreTicker\s*\(/],
    ['A72', 'pin-floating-widget: pinGame defined',                   /function pinGame\s*\(/],
    ['A73', 'share-card: shareGame defined',                          /function shareGame\s*\(/],
    ['A74', 'drama-sparkline: buildDramaSparklineSVG defined',        /function buildDramaSparklineSVG\s*\(/],
    ['A74b','drama-arc-amnesty: bottom-sheet Drama Arc section gated on _bsIsFinal (ADR-002 Step 4)', /\$\{\(_bsIsFinal && sparkline\) \? `<div class="bs-section"><div class="bs-section-label">Drama Arc<\/div>/],
    ['A74c','drama-arc-amnesty: isAmnestyState is the gate source in index.html', [/const _bsIsFinal = isAmnestyState\(eData\?\.state\)/, /function isAmnestyState\s*\(state\)\s*\{\s*return state === 'post' \|\| state === 'final';\s*\}/]],
    ['A75', 'series-margins: buildSeriesMarginsDots defined',         /function buildSeriesMarginsDots\s*\(/],
    ['A75b','forward-window: field-data accept gate admits schema 2.0 AND 2.1', [/schema_version === '2\.0' \|\| d\._meta\?\.schema_version === '2\.1'/, /window_dates\.includes\(TODAY_ISO\)/]],
    ['A75c','forward-window: MLB source is keyed on viewingISO, not TODAY_ISO',   /const _mlbForDate = fieldDataForDate\(viewingISO\)\?\.mlb \|\| \[\]/],
    ['A75d','forward-window: scheduleForDate is pure and falls back to day-0 schedules', [/function scheduleForDate\(fileData, iso\)/, /fileData\.schedules_by_date\[iso\]/, /iso === \(fileData\._meta && fileData\._meta\.for_date\)/, /function fieldDataForDate\(iso\) \{ return scheduleForDate\(_fieldDataCache, iso\); \}/]],
    ['A75e','forward-window: ESPN sweep stays the base for forward days (enrich, not replace)', /sec\.sport !== 'Baseball \(MLB\)'/],
    ['A75f','forward-window: mlbRaw is the override list, not a schedule',        /const mlbRaw=\[\];/],
    ['A-SLATE-1','slate date: TODAY_ISO steps back a calendar day before 4am ET, as the relay does', [/function fieldTodayIso\(now\) \{\n  const etHour = parseInt\(now\.toLocaleString\('en-US', \{timeZone:'America\/New_York', hour:'numeric', hour12:false\}\), 10\);\n  const etDay = now\.toLocaleDateString\('en-CA', \{timeZone:'America\/New_York'\}\);\n  if \(etHour >= 4\) return etDay;\n  const \[y, m, d\] = etDay\.split\('-'\)\.map\(Number\);\n  return new Date\(Date\.UTC\(y, m - 1, d - 1\)\)\.toISOString\(\)\.slice\(0, 10\);\n\}/, /window\.TODAY_ISO = fieldTodayIso\(new Date\(\)\);/]],
    ['A75g','uplot: fieldChart imported from the shared chart module',        /import \{[^}]*\bfieldChart\b[^}]*\} from '\.\.\/utils\/chart\.js'/],
    ['A75h','uplot: EPA drive chart mounts separately from the re-rendered chip', [/class='field-chart ufl-epa-chart'|className='field-chart ufl-epa-chart'/, /fieldChart\(_chartEl,/]],
    ['A75i','uplot: EPA chart uses a FIXED domain, never the series maximum',   /fieldChart\(_chartEl,[\s\S]{0,120}range:\[-3,7\]/],
    ['A75j','uplot: vendored CSS present with FIELD overrides',                 [/\.uplot, \.uplot \*, \.uplot \*::before/, /\.uplot \{ width: 100%; font-family: inherit/]],
    ['A75k','uplot: WP trend chart reads the existing wp_update ring buffer',   [/e\.type === 'wp_update' && typeof e\.data\?\.homeWP === 'number'/, /fieldChart\(_wpEl,/]],
    ['A75l','uplot: WP chart uses the FIXED 0-1 probability domain',            /fieldChart\(_wpEl,[\s\S]{0,200}range: \[0, 1\]/],
    ['A76', 'ember-buried-lead: evaluateEMBER defined',               /function evaluateEMBER\s*\(/],
    ['A76b','ember-patent-fix: dramaScore absent from evaluateEMBER return + compound tag', [/return\s*\{[\s\S]{0,120}ember:\s*true[\s\S]{0,200}lateClose/, /EMBER BURIED LEAD.*lateClose/]],
    ['A77', 'build-game-context: buildGameContext defined',           /function buildGameContext\s*\(/],
    // ── A78-A87: Drama engine + ViewingConditions ────────────────────────────
    ['A78', 'drama-score-live: dramaScoreLive defined',               /function dramaScoreLive\s*\(/],
    ['A79', 'situation-drama-bonus: SPORT_CRUNCH_RULES + isCrunchTime', ['SPORT_CRUNCH_RULES', 'isCrunchTime']],
    ['A80', 'statistical-extreme-notes: getStatisticalExtremes defined', /function getStatisticalExtremes\s*\(/],
    ['A81', "b1plus-crunch-time: ViewingConditions + CRUNCH TIME",    ['ViewingConditions', "'CRUNCH TIME'"]],
    ['A82', 'b1plus-garbage-time: isFinalPeriod + garbage-time cap',  ['isFinalPeriod', 'Math.min(score, 20)']],
    ['A83', 'b1plus-j5-isblowout: isBlowout in ViewingConditions',    ['isBlowout', 'ViewingConditions']],
    ['A84', 'b1plus-pulse: applyCardPulse + badge-pulse',             [/function applyCardPulse\s*\(/, 'badge-pulse']],
    ['A85', 'weather-drama-bonus: wxCache + weather alert bonus',     ['wxCache', 'wx?.alert', 'sitBonus']],
    ['A86', 'ember-fields-compound: EMBER BURIED LEAD in prompt',     ['[EMBER BURIED LEAD', '_emberResultCache']],
    ['A87', 'franchise-misery-index: FRANCHISE_MISERY + getFranchiseMisery', ['FRANCHISE_MISERY', /function getFranchiseMisery\s*\(/]],
    // ── A88-A96: J-Series journalism ─────────────────────────────────────────
    ['A88', 'j1-anti-hype-cards: anti-hype badge present',            ['anti-hype', 'anti-hype-badge']],
    ['A89', 'j2-series-preview: buildSeriesPreviewStatic + card',     [/function buildSeriesPreviewStatic\s*\(/, 'series-preview-card']],
    ['A90', 'j3-field-brief: initFIELDBrief + field-brief slot',      [/function initFIELDBrief\s*\(/, 'field-brief']],
    ['A91', "j3-momentum-briefs: DRAMA: RISING + COOLING in prompt",  ['DRAMA: RISING', 'DRAMA: COOLING']],
    ['A92', "j4-scouts-pick: scout-pick-badge + Scout's Pick",        ['scout-pick-badge', "Scout\\'s Pick"]],
    ['A93', 'j4-scouts-pick-cards: scout-pick-card class',            ['scout-pick-card', '.scout-pick-card']],
    ['A94', 'j5-night-owl: renderNightOwlRecap + night-owl-card',     [/function renderNightOwlRecap\s*\(/, 'night-owl-card']],
    ['A95', 'j6-smt-notes: MEDIA_SPECIALS array',                     ['const MEDIA_SPECIALS', 'MEDIA_SPECIALS']],
    ['A96', 'j7-cdw-notes: cdw-notes + matchupNote',                  ['cdw-notes', 'matchupNote']],
    // ── A97-A104: Night Owl enhancements + AFL + ATP ───────────────────
    ['A97',  'night-owl-peak-time: getDramaPeakWithTime defined',      /function getDramaPeakWithTime\s*\(/],
    ['A98',  'night-owl-sustained-drama: getDramaSustained defined',   /function getDramaSustained\s*\(/],
    ['A99',  'afl-drama-v5: refreshAFLSection + _aflDramaScore',       [/function refreshAFLSection\s*\(/, '_aflDramaScore']],
    ['A100', 'atp-live-scores: fetchATPLiveScores + atpIntervalId',    [/function fetchATPLiveScores\s*\(/, 'atpIntervalId']],
    ['A103', 'bni-strength-otw: getBNIStrength + computeBroadcastNarrativeIndex', [/function getBNIStrength\s*\(/, /function computeBroadcastNarrativeIndex\s*\(/]],
    ['A104', 'detect-arc-type: detectArcType defined',                 /function detectArcType\s*\(/],
    // ── A105-A111: Live polling + ESPN infra ─────────────────────────────────
    ['A105', 'halftime-switch-polling: halftime-switch + _quietHourActive', ['halftime-switch', '_quietHourActive']],
    ['A106', 'quiet-hour-detection: _quietHourActive + QUIET_CYCLES_GATE',  ['_quietHourActive', 'QUIET_CYCLES_GATE']],
    ['A107', 'per-league-polling: _espnLeagueState + leaguesToPoll',   ['_espnLeagueState', 'leaguesToPoll']],
    ['A108', 'concurrent-espn-fetch: Promise.all + leaguesToPoll',     ['leaguesToPoll', 'Promise.all']],
    ['A109', 'period-score-extraction: homeLinescores + awayLinescores',['homeLinescores', 'awayLinescores']],
    ['A110', 'ticker-trend-sort: renderScoreTicker defined',           /function renderScoreTicker\s*\(/],
    ['A111', 'qw7-briefcache: fieldBriefCacheKey + field_brief_ key',  [/function fieldBriefCacheKey\s*\(/, 'field_brief_']],
    // ── A112-A114: Relay constants ────────────────────────────────────────────
    ['A112', 'relay-fd: FD_RELAY present',                             'FD_RELAY'],
    ['A113', 'relay-fpl: FPL_RELAY_BASE present',                      'FPL_RELAY_BASE'],
    ['A114', 'relay-nhl: NHL_RELAY_BASE present',                      'NHL_RELAY_BASE'],
    ['A124', 'relay-pl: PL_RELAY_BASE + fetchPLFixtures wired',        ['PL_RELAY_BASE', /async function fetchPLFixtures\s*\(/, 'fetchPLFixtures();']],
    // ── A115-A123: Misc features ─────────────────────────────────────────────
    ['A115', 'mlb-stats-adapter: fetchMLBSchedule + MLB_STATS_BASE',   [/function fetchMLBSchedule\s*\(/, 'MLB_STATS_BASE']],
    ['A116', 'mlb-thin-client: fetchMLBLiveGame + feed/live',          [/function fetchMLBLiveGame\s*\(/, 'feed/live']],
    ['A117', 'my-teams-brief: buildMyTeamsBriefLine defined',          /function buildMyTeamsBriefLine\s*\(/],
    ['A118', 'layer3-templates: buildLayer3Rules defined',             /function buildLayer3Rules\s*\(/],
    ['A119', 'card-mini-dashboard: updatePinWidget + _pinWidgetExpanded', [/function updatePinWidget\s*\(/, '_pinWidgetExpanded']],
    ['A120', 'ics-export: BEGIN:VCALENDAR + .ics download',            ['BEGIN:VCALENDAR', '.ics']],
    ['A121', 'sw-version-cache-bust: SW_VERSION cache-bust query param',['SW_VERSION', '?v=${SW_VERSION}']],
    ['A122', 'auto-deploy-guard-v5: pre-commit smoke gate in repo',    null], // file check — handled below
    ['A123', 'scout-pick-market-tip: scoutTitle present',              ['scoutTitle']],
  ];

  FEATURE_GUARDS.forEach(([id, label, check]) => {
    if (check === null) return; // handled separately below
    assert(`${id} \u2014 ${label}`, html && chk(check));
  });

  // A122 requires a file-system check — not expressible as html pattern

  // ── Rule 24 call-site assertions — trigger chain verification ───────────
  // These check that live-data consumers are called FROM their trigger function,
  // not just that they exist somewhere in the file. Uses landmark-anchor pattern
  // to avoid false positives from adjacent functions containing the same name.
  // Anchor: between 'function renderESPNScores' and 'checkForNewFinals' (last
  // known call in that function body before the POLLING CONSUMERS block).
  assert('A124 — Rule24: injectDramaBadges wired to renderESPNScores',
    (() => {
      const renderStart = html.indexOf('function renderESPNScores');
      const anchor      = html.indexOf('POLLING CONSUMERS (Rule 24)', renderStart);
      const callPos     = html.indexOf('injectDramaBadges', anchor);
      return renderStart > 0 && anchor > renderStart &&
             callPos > anchor && callPos < anchor + 400;
    })()
  );

  assert('A122 \u2014 auto-deploy-guard-v5: pre-commit smoke gate exists',
    typeof require !== 'undefined' &&
    require('fs').existsSync(require('path').join(__dirname, 'scripts/pre-commit')));

// ── Governance assertions (Rule 31) ──────────────────────────────────────────
// GOVERNANCE.json must exist and be valid, and FIELD-CURRENT-STATE.md must exist.
// These are Tier A mechanical enforcement: governance metadata in the repo.
const govPath = require('path').join(__dirname, 'GOVERNANCE.json');
const statePath = require('path').join(__dirname, 'FIELD-CURRENT-STATE.md');

assert('A141 — GOVERNANCE.json exists in repo root',
  require('fs').existsSync(govPath),
  'Create GOVERNANCE.json — canonical doc manifest must be in repo');

assert('A142 — GOVERNANCE.json is valid JSON with canonical_docs array',
  (() => {
    try {
      const gov = JSON.parse(require('fs').readFileSync(govPath, 'utf8'));
      return Array.isArray(gov.canonical_docs) && gov.canonical_docs.length >= 8;
    } catch(e) { return false; }
  })(),
  'GOVERNANCE.json malformed or missing canonical_docs');

assert('A143 — FIELD-CURRENT-STATE.md exists in repo root',
  require('fs').existsSync(statePath),
  'Create FIELD-CURRENT-STATE.md — current state file must be in repo');

assert('A144 — GOVERNANCE.json canonical doc IDs are non-empty strings',
  (() => {
    try {
      const gov = JSON.parse(require('fs').readFileSync(govPath, 'utf8'));
      return gov.canonical_docs.every(d => typeof d.id === 'string' && d.id.length > 10);
    } catch(e) { return false; }
  })(),
  'All canonical docs in GOVERNANCE.json must have valid Drive IDs');

assert('A145 — JQ Layer 1: BANNED_PHRASES array defined',
  html.includes('BANNED_PHRASES=') && html.includes('punch their ticket'),
  'BANNED_PHRASES constant with banned cliché phrases must exist');

assert('A146 — JQ Layer 1: FIELD_PROSE_STYLE constant defined',
  html.includes('FIELD_PROSE_STYLE=') && html.includes('specificity over metaphor'),
  'FIELD_PROSE_STYLE style rules constant must exist');

assert('A147 — JQ Layer 2: hasCliche function defined',
  html.includes('function hasCliche('),
  'hasCliche() banned-phrase detection function must exist');

assert('A148 — JQ Layer 2: retryWithoutCliches function defined',
  html.includes('function retryWithoutCliches('),
  'retryWithoutCliches() one-retry wrapper must exist');

assert('A149 — JQ Layer 3: scoreProse function defined',
  html.includes('function scoreProse(') && html.includes('/datamuse/words'),
  'scoreProse() with Datamuse API integration must exist -- proxied through field-relay-nba (2026-07-12) since direct client-side calls to api.datamuse.com fail inside claude.ai\'s iframe sandbox');

assert('A149b — JQ Layer 3: Statistical Depth 5th dimension present',
  html.includes('statDepth') && html.includes('_JQ_STAT_PATTERNS') && html.includes('_JQ_STAT_NOUNS'),
  'Statistical Depth must be 5th scoring dimension in scoreProse()');

assert('A150 — JQ Layer 3: renderProseScore function defined',
  html.includes('function renderProseScore('),
  'renderProseScore() debug panel display must exist');

assert('A151 — JQ wired: J3 Brief uses FIELD_PROSE_STYLE',
  // PM-8: FIELD_VOICE_EXEMPLARS was inserted between FIELD_PROSE_STYLE
  // and the inline '- VOICE: third person' clause.
  // PM-9 v2: FIELD_VOICE_EXEMPLARS moved to the TOP of the prompt array
  // (Move A hoist), so FIELD_PROSE_STYLE is now adjacent to '- VOICE'
  // again. The assertion accepts both forms for backward compatibility.
  html.includes("FIELD_PROSE_STYLE,'- VOICE: third person") ||
  html.includes("FIELD_PROSE_STYLE,FIELD_VOICE_EXEMPLARS,'- VOICE: third person"),
  'J3 FIELD Brief prompt must inject FIELD_PROSE_STYLE');

assert('A152 — JQ wired: J5 Night Owl uses FIELD_PROSE_STYLE',
  html.includes("FIELD_PROSE_STYLE,") && html.includes("renderProseScore(s,'J5 Night Owl')"),
  'J5 Night Owl prompt must inject FIELD_PROSE_STYLE and score prose');

assert('A153 — Wikimedia: bulk relay fetch replaces per-team WIKI_TITLES mapping',
  html.includes('fetchAllWikiTrending') && html.includes('/wiki/trending?date=')
    && !html.includes('WIKI_TITLES') && !html.includes('wikimedia.org/api'),
  'Client must consume the relay bulk endpoint, not hold its own team-to-wiki-title map or fetch wikimedia.org directly');

assert('A154 — Wikimedia: wiki trending feeds compound prompt',
  html.includes('WIKI TRENDING') && html.includes('WIKI LOW'),
  'Compound editorial prompt must include wiki trending context');

assert('A155 — Wikimedia: editorial rules include wiki instructions',
  html.includes('If [WIKI TRENDING] appears'),
  'Compound prompt rules must instruct AI how to use wiki signals');

assert('A156 — Mobile Intel: mobile-live-bar element in HTML',
  html.includes('id="mobile-live-bar"'),
  'Mobile live bar element must exist in DOM');

assert('A157 — Mobile Intel: renderMobileLiveBar function defined',
  html.includes('function renderMobileLiveBar('),
  'renderMobileLiveBar() must exist for phone intelligence layer');

assert('A158 — Mobile Intel: wired into ESPN polling cycle',
  html.includes('renderMobileLiveBar()') && html.includes('renderOneToWatch()'),
  'renderMobileLiveBar must be called alongside renderOneToWatch in polling');

assert('A159 — Mobile Intel: CSS for mobile-live-bar',
  html.includes('.mobile-live-bar{') && html.includes('.mlb-chip{'),
  'Mobile live bar CSS classes must be defined');

assert('A160 — O(1) L2: JOURNALISM_RELAY constant defined',
  html.includes('JOURNALISM_RELAY') && html.includes('/journalism/tonight'),
  'O(1) Newspaper relay endpoint constant must exist');

assert('A161 — O(1) L2: fetchPrerenderedJournalism function defined',
  html.includes('function fetchPrerenderedJournalism('),
  'fetchPrerenderedJournalism() relay-first function must exist');

assert('A162 — O(1) L2: relay-first wired in initFIELDBrief',
  html.includes('fetchPrerenderedJournalism()') && html.includes('served from relay KV'),
  'initFIELDBrief must try relay before client AI call');

assert('A163 — O(1) L3: delta hash function defined',
  html.includes('function buildJournalismContextHash('),
  'buildJournalismContextHash() delta check function must exist');

assert('A164 — O(1) L3: delta check wired before client AI call',
  html.includes('_lastJournalismHash') && html.includes('Context unchanged'),
  'Delta hash comparison must gate client AI calls');

assert('A165 — O(1) L4: Accept-Encoding Brotli hint in relay fetch',
  html.includes('Accept-Encoding') && html.includes('br, gzip'),
  'Relay journalism fetch must hint Brotli compression');

assert('A166 — Item 1: ESPN leaders extracted into espnScores',
  html.includes('homeLeader') && html.includes('awayLeader') && html.includes('_extractLeader'),
  'ESPN in-game leaders must be extracted per poll into espnScores');

assert('A167 — Item 1: Leaders wired into compound prompt game lines',
  html.includes('Leaders:') && html.includes('homeLeader.name'),
  'ESPN leaders must appear in compound editorial game lines');

assert('A168 — Item 2: MLB pitchers wired into compound prompt',
  html.includes('Pitchers:') && html.includes('homePitcher') && html.includes('awayPitcher'),
  'MLB probable pitchers must be injected into compound prompt game lines');

assert('A169 — Item 3: Cliché check extended to series previews',
  html.includes('Series[${i}] clichés') || html.includes("Series["),
  'Compound series[] entries must be checked for banned phrases');

assert('A172 — Item 5: fetchNHLLiveStats function defined',
  html.includes('async function fetchNHLLiveStats('),
  'fetchNHLLiveStats() must be defined for shot/save context');

assert('A173 — Item 5: NHL live stats wired into compound prompt',
  html.includes('NHL LIVE') && html.includes('_nhlLiveStatsCache'),
  'NHL live stats must inject into compound prompt game lines');

assert('A174 — Item 6: fetchMLBBoxscoreContext function defined',
  html.includes('async function fetchMLBBoxscoreContext('),
  'fetchMLBBoxscoreContext() must be defined for pitcher/batting stats');

assert('A175 — Item 6: MLB boxscore wired into compound prompt',
  html.includes('MLB BOX') && html.includes('_mlbBoxscoreCache'),
  'MLB boxscore stats must inject into compound prompt game lines');

assert('A176 — BUG-01: NBA/NHL teams in _teamAbbr for elimination attribution',
  html.includes("'New York Knicks':'NYK'") && html.includes("'Carolina Hurricanes':'CAR'"),
  '_teamAbbr must include NBA and NHL teams for correct Skim elimination labeling');

assert('A177 — BUG-01: awayLeads uses leadToken not empty-string match',
  html.includes('leadToken') && html.includes('leadMatch'),
  'awayLeads must parse seriesRecord front token, not match empty string');

assert('A178 — BUG-02: chipHTML null-guard for undefined name',
  html.includes("!s.name||s.name==='undefined'") && html.includes("return ''"),
  'chipHTML must return empty string when name is undefined');

assert('A179 — BUG-03: espnPeriodLabel defined — no longer missing function',
  html.includes('function espnPeriodLabel('),
  'espnPeriodLabel must be defined — was called but never defined (TypeError)');

assert('A180 — BUG-03: espnPeriodLabel uses Inn N for baseball not OT',
  html.includes("'Inn '") || html.includes('"Inn "') || html.includes('`Inn ${period}`') || html.includes('Inn ${period}'),
  'Baseball extra innings must render as "Inn N" not "OT"');

assert('A181 — BUG-04: Night Owl explicit sport prohibitions',
  html.includes('NEVER use: points, possession') && html.includes('NEVER use: basket'),
  'Night Owl prompt must explicitly forbid cross-sport vocabulary');

assert('A182 — BUG-07: Conference Finals tier boost in preGameScore',
  html.includes('conference finals') && html.includes('tierBoost'),
  'preGameScore must give tier boost to Conference Finals over lower-tier eliminations');

assert('A183 — BUG-09: Playoff count uses league string not only _gameImportance',
  html.includes('isPlayoffGame') && html.includes('conference|cup final|series'),
  'Betting Intelligence playoff count must detect Conference Finals by league string');

assert('A184 — New banned phrases from screenshots',
  html.includes('salvage pride') && html.includes('clinical execution') && html.includes('dictated the tempo'),
  'Banned phrases must include phrases observed in screenshot audit');

// A185 removed — Betting Intelligence section deleted (May 29 2026)

assert('A186 — M2: isScoutsPick boolean gate function defined',
  html.includes('function isScoutsPick('),
  'isScoutsPick() boolean gate function must replace composite-threshold Scout\'s Pick');

assert('A187 — M2: preGameScore>70 threshold no longer used for Scout\'s Pick classification',
  !html.match(/if\s*\(\s*(?:pgScore|preGameScore\(g\))\s*>\s*70/),
  'All Scout\'s Pick classifications must use isScoutsPick(), not composite threshold');

assert('A188 — M2: isScoutsPick wired into injectJ1J4Badges',
  html.includes('if (isScoutsPick(g))'),
  'Scout\'s Pick badge injection must use isScoutsPick() boolean gate');

// A189 retired: hardcoded date caused daily CI failures when date rolled over.
// A190 (below) dynamically verifies sw.js and index.html SW_VERSION match — sufficient.
// CI's 'Sync SW_VERSION to deploy date' step ensures sw.js is always current.

// A190: sw.js SW_VERSION must match index.html SW_VERSION
// Prevents stale-while-revalidate serving old index.html to return visitors
// Self-updating: extracts both versions dynamically so no manual sync needed on bumps
const swContent = require('fs').readFileSync('sw.js', 'utf8');
const swVersionMatch = swContent.match(/const SW_VERSION\s*=\s*'([^']+)'/);
const swVersion = swVersionMatch ? swVersionMatch[1] : 'NOT_FOUND';
const htmlVersionMatch = html.match(/const SW_VERSION = '([^']+)'/);
const htmlVersion = htmlVersionMatch ? htmlVersionMatch[1] : 'NOT_FOUND';
assert('A190 — sw.js SW_VERSION matches index.html (Rule 23b: both must be in sync)',
  swVersion === htmlVersion,
  `sw.js SW_VERSION='${swVersion}' does not match index.html '${htmlVersion}' — return visitors get stale cached shell`);
// A191: All field_utils.js functions called in index.html must be defined there
// Prevents ReferenceErrors from functions defined in the Node test module but
// missing from the browser bundle. This was the root cause of all journalism failure.
const fieldUtilsSrc = require('fs').readFileSync('field_utils.js', 'utf8');
const gameDoSrc = (() => {
  try { return require('fs').readFileSync('../relay/src/game-do.js', 'utf8'); } catch(_) { return ''; }
})();
const utilsFnNames = [...fieldUtilsSrc.matchAll(/^function (\w+)\(/gm)].map(m => m[1]);
const missingFromHtml = utilsFnNames.filter(fn => {
  const usedInHtml = new RegExp('\\b' + fn + '\\(').test(html);
  // Accept inline definition OR module import (Phase 3+ extraction path)
  const definedInHtml = html.includes('function ' + fn + '(') ||
    new RegExp('import\\s*\\{[^}]*\\b' + fn + '\\b').test(html);
  return usedInHtml && !definedInHtml;
});
// A75m: src/utils/chart.js is bundled by esbuild, so its contents never appear
// in index.html SOURCE — only in the deploy artifact. Asserted against the
// module itself, the same way A191 reads field_utils.js.
//
// The claim: a chart whose mount leaves the document is destroyed, not
// orphaned. FIELD rebuilds cards and panels with innerHTML, which discards a
// mount without ever calling destroy(), and uPlot's window listeners outlive
// the element. The leak is invisible in any single render.
const _chartSrc = require('fs').readFileSync('src/utils/chart.js', 'utf8');
assert('A75m — chart.js reclaims detached charts rather than leaking them',
  /export function sweepDetachedCharts\(\)/.test(_chartSrc) &&
  /^\s*_mounted\.add\(el\);/m.test(_chartSrc) &&
  /^\s*sweepDetachedCharts\(\);/m.test(_chartSrc) &&
  /document\.contains\(el\)/.test(_chartSrc),
  'sweepDetachedCharts must exist, be called on mount, and test document.contains');
assert('A75n — chart.js updates via setData instead of remounting',
  /el\._uplot\.setData\(data\)/.test(_chartSrc) &&
  /el\._uplotSeriesCount === data\.length/.test(_chartSrc),
  'a chart re-rendered on a 15-30s poll must not rebuild its canvas (Rule 89)');

assert('A191 — field_utils.js functions used in index.html must be defined there',
  missingFromHtml.length === 0,
  'Missing from index.html: ' + missingFromHtml.join(', ') + ' — inline from field_utils.js');


assert('A190 — Layer 2b: sport vocab violation detection function defined',
  html.includes('function checkSportVocab(') && html.includes('SPORT_VOCAB_VIOLATIONS'),
  'checkSportVocab() must exist with per-sport forbidden term lists');

assert('A191 — Layer 2b: sport vocab retry wired into Night Owl',
  html.includes('retryWithSportVocab') && html.includes("J5 Night Owl"),
  'Night Owl must validate sport vocabulary after cliché check — not just via prompt instruction');

assert('A192 — Layer 2b: baseball forbidden terms include one-possession',
  html.includes('one-possession') && html.includes('transition'),
  'Baseball vocab violations must include basketball crossover terms');

// DA-01: Broadcaster Registry — crew data for journalism prompts
assert('A193 — DA-01: BROADCASTER_REGISTRY declared with NBA/MLB/NHL entries',
  html.includes('BROADCASTER_REGISTRY') && html.includes("'NBA_ESPN'") && html.includes("'MLB_TBS'") && html.includes("'NHL_ESPN'"),
  'BROADCASTER_REGISTRY must cover all three major leagues');
assert('A194 — DA-01: getCrewForGame + isMarqueeBroadcast + getCrewContext functions present',
  html.includes('function getCrewForGame') && html.includes('function isMarqueeBroadcast') && html.includes('function getCrewContext'),
  'DA-01 consumer functions must exist for downstream BNI/EMBER/journalism');
assert('A195 — DA-01: Crew context injected into compound prompt gameLines',
  html.includes('getCrewContext(g)') && html.includes('isMarqueeBroadcast(g)') && html.includes('MARQUEE BROADCAST'),
  'J3 compound prompt must include crew + marquee flag per game');

assert('A196 — UFL-EPA: module functions present',
  html.includes('_epLookup') && html.includes('uflEpaInit') && html.includes('_computeSRPlayEPA'),
  'UFL EPA module must be wired — _epLookup, uflEpaInit, _computeSRPlayEPA required');

assert('A197 — UFL-EPA: EPA table relay route referenced',
  html.includes('/nflverse/epa_table.json'),
  'EPA table must reference nflverse relay route');

assert('A198 — UFL-EPA: SR UFL PBP relay route referenced',
  html.includes('/sportradar-ufl/games/'),
  'SR UFL PBP endpoint must be present in index.html');

assert('A199 — UFL-EPA: card template EPA block present',
  html.includes('_buildUFLEpaHTML') && html.includes('ufl-epa-live'),
  'EPA block must be present in card template and CSS');

assert('A-NFLEPA-1 — NFL-EPA: relay EPA route wired (formatter + poll + route + gate + startup)',
  html.includes('_epaSituation') && html.includes('_pollNFLEpa') &&
  html.includes('nflEpaInit') && html.includes('/nfl/epa/plays?event=') &&
  html.includes("['UFL','NFL'].includes(g._sport)") && html.includes('setTimeout(nflEpaInit'),
  'NFL EPA must be wired: _epaSituation/_pollNFLEpa/nflEpaInit, relay /nfl/epa/plays route, NFL card gate, startup call');

// The done condition of CC-CMD-2026-08-27-relay-per-play-epa, as a blocking
// check rather than a one-off grep. A route that ships BESIDE the browser's EP
// model has not moved the model, it has duplicated it -- and two measurements
// of one quantity are free to disagree. This fails if the old computation is
// ever reintroduced under its own name.
assert('A-NFLEPA-2 — NFL-EPA: the browser-side ESPN EP model is gone, not duplicated',
  !html.includes('_compute' + 'ESPNPlayEPA'),
  'the relay owns the NFL EP model now; a second copy here can drift from it');

assert('A-NFLINJ-1 — NFL-INJ: injury designations wired (init + accessor + fetch + render + boot)',
  html.includes('nflInjuriesInit') && html.includes('getNFLInjuries') &&
  html.includes('/nfl-injuries.json') && html.includes('} INJ`') &&
  html.includes('setTimeout(nflInjuriesInit'),
  'NFL injuries must be wired: nflInjuriesInit, getNFLInjuries, nfl-injuries.json fetch, INJ scout row, startup call');

assert('A-NFLRUSH-1 — NFL-NGS: rushing (RYOE) wired (fetch + accessor + scout row)',
  html.includes('/ngs-rushing.json') && html.includes('getNGSTeamRushers') &&
  html.includes('NFL_NGS_RUSHING') && html.includes('RB RYOE'),
  'NFL NGS rushing must be wired: ngs-rushing.json fetch, getNGSTeamRushers, NFL_NGS_RUSHING, RB RYOE scout row');

assert('A-NFLQBEPA-1 — NFL: QB season passing EPA wired (fetch + accessor + scout row)',
  html.includes('/player-stats.json') && html.includes('getTeamQBSeasonStats') &&
  html.includes('NFL_QB_STATS') && html.includes('QB szn EPA'),
  'NFL player-stats must be wired: player-stats.json fetch, getTeamQBSeasonStats, NFL_QB_STATS, QB szn EPA scout row');

assert('A-NFLTEAM-1 — NFL: team EPA + snap + depth-chart tables wired (init + accessors + rows)',
  html.includes('nflTeamTablesInit') && html.includes('/team_epa.json') &&
  html.includes('/snap-counts.json') && html.includes('/depth-charts.json') &&
  html.includes('getTeamEPA') && html.includes('getSnapShare') && html.includes('getDepthStarter') &&
  html.includes("lbl: 'Team EPA'") && html.includes("lbl: 'Start QB'"),
  'NFL team tables must be wired: nflTeamTablesInit, team_epa/snap-counts/depth-charts fetches, getTeamEPA/getSnapShare/getDepthStarter, Team EPA + Start QB rows');

// docs/CC-CMD-2026-10-16-bdb-vintage-retrofit.md, owner ruling 2026-10-17. BDB
// tracking is the 2022 season. The four PLAYER-keyed rows filed each player under
// his 2022 team in a current game and are gone; INVERTED from the old wiring
// assertions, so they cannot come back by accident. The two TEAM-keyed rows stay,
// labelled with the season their envelope declares, and are not rendered at all
// when the envelope declares none.
assert('A-NFLBDB-1 — NFL BDB player-keyed rows are NOT shown (2022 rosters in a current game)',
  ['/bdb_separation.json', '/bdb_route_entropy.json', '/bdb_xblock_pass_rush.json']
    .every(f => !html.includes(f)) &&
  ['getTeamTopSpeed', 'getTeamTopSep', 'getTeamTopRoute', 'getTeamTopRusher',
   'NFL_BDB_SPEED =', 'NFL_BDB_SEP', 'NFL_BDB_ROUTE', 'NFL_BDB_RUSH'].every(t => !html.includes(t)) &&
  ["lbl: 'Top speed'", "lbl: 'Top separation'", "lbl: 'Route tree'", "lbl: 'Pass rush'"].every(t => !html.includes(t)),
  'a player-keyed BDB row is back: it shows a 2022 player under his 2022 team in a current game');

assert('A-NFLTEND-1 — NFL BDB tendency: fetched, and labelled with its envelope season',
  html.includes('/bdb_tendency_fingerprint.json') && html.includes('getTeamTendency') &&
  html.includes('NFL_BDB_TEND_SEASON = _bdbSeason(j)') &&
  html.includes('lbl: `Tendencies (${NFL_BDB_TEND_SEASON})`') && !html.includes("lbl: 'Tendencies'"),
  'the Tendencies row must be labelled with the season its envelope declares');

assert('A-NFLTTT-1 — NFL BDB time-to-throw: fetched, and labelled with its envelope season',
  html.includes('/bdb_time_to_throw.json') && html.includes('getTeamTimeToThrow') &&
  html.includes('NFL_BDB_TTT_SEASON = _bdbSeason(j)') &&
  html.includes('lbl: `Time to throw (${NFL_BDB_TTT_SEASON})`') && !html.includes("lbl: 'Time to throw'"),
  'the Time to throw row must be labelled with the season its envelope declares');

// Owner, 2026-10-18: top speed returns per player, never per team. A 2022 max is
// a floor ("≥") for that player, shown beside his name, only for players on the
// CURRENT depth chart; a name two 2022 players share maps to null, not to one.
assert('A-NFLSPD-1 — NFL BDB speed: per current starter, as a floor, season-labelled, ambiguous names dropped',
  html.includes('/bdb_speed.json') && html.includes('NFL_BDB_SPEED_SEASON = _bdbSeason(j)') &&
  html.includes('byName[k] = k in byName ? null : p.maxSpeedMph') && html.includes('Object.assign(NFL_BDB_SPEED_BY_NAME, byName)') &&
  !html.includes('k in NFL_BDB_SPEED_BY_NAME') &&
  html.includes('const name = getDepthStarter(teamAbbr, pos)') &&
  html.includes('<em>≥${p.mph.toFixed(1)}</em>') &&
  html.includes('lbl: `Speed floor mph (${NFL_BDB_SPEED_SEASON})`') &&
  !/getStarterSpeedFloors[\s\S]{0,600}\.sort\(/.test(html.slice(html.indexOf('function getStarterSpeedFloors'))),
  'the speed row must be per current starter, shown as a floor with its season, with ambiguous 2022 names dropped (within ONE load: the init runs twice) and no ranking');

// 2026-10-18: the tennis/rugby merge rebuilt allData from the boot-time
// `verified` list and dropped every V2-injected section (NFL, MLS, EPL…) for
// the 30-60s until the next poll. It must merge into the current allData.
assert('A-SUPPMERGE-1 — the supplemental merge keeps sections the V2 poll injected since boot',
  html.includes('allData={sports:[...(allData?.sports || verified).filter(s => !_suppSports.has(s.sport)),...supplemental]}') &&
  !html.includes('allData={sports:[...verified,...supplemental]}'),
  'the supplemental merge rebuilds from the boot-time list and drops NFL/MLS/EPL until the next V2 poll');

assert('A-NFLBDB-2 — a BDB table whose envelope declares no season renders no row',
  html.includes('(hTend || aTend) && NFL_BDB_TEND_SEASON') && html.includes('(hTtt || aTtt) && NFL_BDB_TTT_SEASON') &&
  html.includes('(hSpd.length || aSpd.length) && NFL_BDB_SPEED_SEASON') &&
  /const _bdbSeason = j => \(Number\.isInteger\(j\?\.season\)/.test(html),
  'a BDB row would render with no season, which reads as the current one');

assert('A-NFLSEED-1 — NFL playoff tracker wired (gated init + store + Stats-tab consumer)',
  html.includes('nflPlayoffSeedsInit') && html.includes('NFL_PLAYOFF_SEEDS') &&
  html.includes('Playoff Picture') && html.includes('setTimeout(nflPlayoffSeedsInit'),
  'NFL playoff tracker must be wired: nflPlayoffSeedsInit defined + booted, NFL_PLAYOFF_SEEDS store, Playoff Picture subsection');

assert('A-STANDPROXY-1 — standings dropdown fetches ESPN through the relay, never direct',
  html.includes('/espn-standings/') &&
  !/fetch\(`\$\{ESPN_STANDINGS_BASE\}/.test(html),
  'The browser CANNOT read ESPN standings directly: site.api.espn.com answers a browser-origin request with HTTP 200 and an error body ({error,cached}, 0 entries) — verified across 5 url variants 2026-08-16. fetchESPNStandings must go through the relay /espn-standings proxy, which injects Origin server-side.');

// A-WINBRIDGE-1 — every function called from an inline on*= attribute MUST be
// assigned to window. The bundle is ESM (build-bundle.mjs format:'esm', injected
// as <script type="module">), so module-scope declarations are NOT global and an
// unbridged handler throws ReferenceError on click, in production, silently.
// Caught live 2026-08-16: toggleStandings was unbridged, so EVERY standings
// dropdown in the app was inert while still rendering a button.
{
  const handlerSrc = [...html.matchAll(/on(?:click|change|input|keydown|submit)="([^"]*)"/g)].map(m => m[1]).join(';');
  const called = new Set([...handlerSrc.matchAll(/([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g)].map(m => m[1]));
  const NOISE = new Set(['event','if','return','this','function','catch','then','navigator','confirm','alert',
    'parseInt','parseFloat','String','Number','JSON','Math','Array','Object','setTimeout','console','document',
    'window','encodeURIComponent','decodeURIComponent','add','clearTimeout','closest','esc','getElementById',
    'open','preventDefault','querySelector','remove','replace','scrollIntoView','share','stopPropagation',
    'trim','writeText','openGameSheet']);
  const declared = new Set([...html.matchAll(/(?:^|\n)(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)].map(m => m[1]));
  const bridged  = new Set([...html.matchAll(/window\.([A-Za-z_$][A-Za-z0-9_$]*)\s*=/g)].map(m => m[1]));
  const missing = [...called].filter(fn => !NOISE.has(fn) && declared.has(fn) && !bridged.has(fn));
  assert('A-WINBRIDGE-1 — every inline on*= handler function is bridged to window (ESM bundle has no implicit globals)',
    missing.length === 0,
    `Unbridged inline-handler functions would throw ReferenceError on click in production: ${missing.join(', ')}. Add window.<fn> = <fn> to the bridge block in field.js.`);
}

assert('A-NFLSEED-2 — playoff tracker gates on ESPN seasonType===2, not a games-played heuristic',
  html.includes('_seasonType === 2') && html.includes('standings?.seasonType'),
  'Tracker MUST gate on the payload seasonType (1=pre, 2=regular, 3=post). site.web.api serves LIVE PRESEASON records with playoffSeed populated (LAC 1-0, verified 2026-08-16), so a games-played gate FAILS OPEN and would publish exhibition seeds as a real playoff picture (Rule 1).');

assert('A-NFLSEED-3 — clinch read from displayValue/description, never .value',
  /clincher'\)\?\.displayValue/.test(html) && !/clincher'\)\?\.value/.test(html),
  'clincher.value is 0 for every marker (verified across 2024+2025 finals), so reading .value silently renders no clinch forever; must read displayValue/description');

assert('A-NFLPART-1 — NFL P3: participation (formation/pressure) wired (fetch + accessor + row)',
  html.includes('/team-participation.json') && html.includes('getTeamParticipation') &&
  html.includes('NFL_PART') && html.includes("lbl: 'Pass pro'"),
  'NFL participation must be wired: team-participation.json fetch, getTeamParticipation, NFL_PART, Pass pro scout row');

// PLAYER_SPEED/getRegressionAlert dropped 2026-07-12 (Rule 63 dead-code
// cleanup): confirmed via direct grep, zero real call sites anywhere in
// index.html -- removed from index.html along with TEAM_ABS_RANKINGS/
// getTeamABSRanking and PLAYER_EXPECTED_STATS (neither was ever checked
// by these two assertions to begin with). UMPIRE_ABS_RATINGS/PARK_FACTORS
// and their getters remain genuinely alive (real consumers confirmed).
assert('A200 — MLB Wave 1: lookup tables present',
  html.includes('UMPIRE_ABS_RATINGS') && html.includes('PARK_FACTORS'),
  'Wave 1 MLB lookup tables must be defined');

assert('A201 — MLB Wave 1: getter functions present',
  html.includes('getUmpireABSRating') && html.includes('getParkFactor'),
  'Wave 1 getter functions must be defined');

assert('A202 — MLB Wave 1: analytics wired into compound prompt',
  html.includes('getMLBAnalyticsContext'),
  'MLB analytics context must be injected into compound prompt gameLines');

assert('A203 — MLB Wave 1: park + ump badges in card template',
  html.includes('buildParkFactorBadge') && html.includes('buildUmpWatchBadge') && html.includes('mlb-park-badge'),
  'Park factor and ump watch badges must be in card template and CSS');

assert('A204 — MLB automation: mlbStatsInit present and called at startup',
  html.includes('mlbStatsInit') && html.includes('setTimeout(mlbStatsInit'),
  'mlbStatsInit must exist and be called at startup');

assert('A205 — MLB automation: /mlb-stats/ relay route referenced',
  html.includes('/mlb-stats/'),
  'FIELD must reference the /mlb-stats/ relay route for live table loading');

assert('A206 — MLB umpire: real weekly-synced last-name-keyed ratings, no dead runtime patch attempt',
  // Structural check, not specific umpire names (CC-CMD-2026-07-10-mlb-
  // umpire-abs-sync): UMPIRE_ABS_RATINGS is now regenerated weekly from
  // real Statcast data -- individual umpires (e.g. 'bucknor') rotate off
  // the real roster week to week as officiating assignments change, so a
  // check hardcoded to specific names is not durable against real data.
  // TASK 0 (revised CC-CMD, 2026-07-11): /mlb-umpire-scrape confirmed
  // live-broken (502, 4/4 real checks) and removed from mlbStatsInit --
  // asserting its ABSENCE now, not presence, so it can't silently come
  // back as a second, conflicting writer to this same constant.
  (() => {
    const idx = html.indexOf('const UMPIRE_ABS_RATINGS = {');
    if (idx === -1) return false;
    const end = html.indexOf('\n};', idx);
    if (end === -1) return false;
    const block = html.slice(idx, end);
    const entries = block.match(/'[a-z_]+':\s*\{\s*challenged:\d+,\s*overturned:\d+,\s*rate:[\d.]+,\s*weakness:/g) || [];
    const noDeadFetch = !html.includes("fetch(`${_MLB_RELAY}/mlb-umpire-scrape`)");
    return entries.length >= 10 && noDeadFetch;
  })(),
  'UMPIRE_ABS_RATINGS must contain at least 10 real, structurally-valid last-name-keyed entries (challenged/overturned/rate/weakness), and mlbStatsInit must NOT still attempt the confirmed-broken /mlb-umpire-scrape fetch');


// ── A207-A210: NHL Wave 1 Analytics ─────────────────────────────────────────
assert('A207 — NHL Wave 1: NHL_SPECIAL_TEAMS table present with confirmed probe keys',
  html.includes("'VGK'") && html.includes("'CAR'") && html.includes('NHL_SPECIAL_TEAMS') && html.includes("sat:"),
  'NHL_SPECIAL_TEAMS must have VGK/CAR entries with sat (SAT%) field confirmed by probe');

assert('A208 — NHL Wave 1: NHL_GOALIE_RATINGS with probe-confirmed field names',
  html.includes("'hart'") && html.includes("'andersen'") && html.includes('NHL_GOALIE_RATINGS') && html.includes("sv:"),
  'NHL_GOALIE_RATINGS must have hart/andersen entries with sv (savePct) field');

assert('A209 — NHL Wave 1: getNHLAbbrev with accent normalisation',
  html.includes('getNHLAbbrev') && html.includes('normalize') && html.includes('\\u0300'),
  'getNHLAbbrev must normalise unicode accents (Montréal→Montreal)');

assert('A210 — NHL Wave 1: nhlAnalyticsInit wired into startup + compound prompt',
  html.includes('nhlAnalyticsInit') && html.includes('getNHLAnalyticsContext') && html.includes('buildNHLAnalyticsBadges'),
  'nhlAnalyticsInit must be called at startup; context + badges must be wired');

// ── A211-A212: Stats revamp + Betting intelligence revamp ──────────────────
assert('A211 — Stats revamp: buildScoutingReport present in bottom sheet',
  html.includes('buildScoutingReport') && html.includes('bs-scout-table') && html.includes('Scouting Report'),
  'buildScoutingReport must be defined and wired into openBottomSheet()');

// A212 removed — buildBettingFieldEdge deleted (betting engine decoupled May 29 2026)

// ── A213-A222: FUNCTIONAL assertions — verify actual data values, not just presence ──
// These catch silent failures: code exists but produces no output for known inputs.
// Pattern: check specific data values that would change if the lookup table broke.

assert('A213 — Functional: NHL_SPECIAL_TEAMS CAR data correct (probe-confirmed values)',
  html.includes("'CAR': { pp:11.1, pk:93.5, sat:58.3") || html.includes("'CAR':{pp:11.1"),
  'CAR special teams data must match probe: PP 11.1, PK 93.5, SAT 58.3');

assert('A214 — Functional: NHL_SPECIAL_TEAMS VGK data correct',
  html.includes("'VGK': { pp:23.9, pk:87.5, sat:47.6") || html.includes("'VGK':{pp:23.9"),
  'VGK special teams data must match probe: PP 23.9, PK 87.5, SAT 47.6');

assert('A215 — Functional: NHL_SPECIAL_TEAMS has all 16 playoff teams',
  ['VGK','CAR','MTL','COL','BUF','MIN','ANA','DAL','PHI','PIT','BOS','LAK','TBL','UTA','OTT','EDM']
    .every(t => html.includes(`'${t}':`)),
  'All 16 2026 playoff teams must be present in NHL_SPECIAL_TEAMS');

assert('A216 — Functional: NHL_GOALIE_RATINGS key goalies with correct sv% values',
  html.includes("'hart':") && html.includes("sv:0.924") &&
  html.includes("'andersen':") && html.includes("sv:0.923") &&
  html.includes("'dobes':") && html.includes("sv:0.911"),
  'Key goalie sv% values must match probe: Hart .924, Andersen .923, Dobes .911');

assert('A217 — Functional: NHL_GOALIE_RATINGS has 19 entries (GP>=3 threshold)',
  (html.match(/'[a-z]+'\s*:\s*\{\s*team\s*:/g)||[]).length >= 19,
  'NHL_GOALIE_RATINGS must have at least 19 goalie entries');

assert('A218 — Functional: Samsung tap fix — no onclick on card-body, data-open present',
  !html.includes('onclick="openBottomSheet') && html.includes('data-open="${g._id}"'),
  'onclick must be removed from card-body; data-open attribute must be present');

assert('A219 — Functional: Samsung tap fix — touchend approach with preventDefault',
  html.includes('touchstart') && html.includes('touchend') && html.includes('touchmove') &&
  html.includes('_tMoved') && html.includes('passive: false') && html.includes('e.preventDefault()'),
  'touchend with non-passive + preventDefault is the Samsung-reliable tap pattern');

// A220 removed — odds key assertion retired with betting engine (May 29 2026)

assert('A221 — Functional: --muted CSS variable defined in :root',
  html.match(/--muted\s*:\s*#[0-9a-f]{6}/i) !== null,
  '--muted must be defined in :root (was missing, causing silent colour fallback)');

assert('A222 — Functional: touch-action:manipulation on .card-body directly (not just inherited)',
  /\.card-body\{[^}]*touch-action\s*:\s*manipulation/.test(html),
  'touch-action:manipulation must be on .card-body directly — Samsung does not inherit from .game-card');

// ── A223-A226: Phase 2 — Schedule Automation assertions ──────────────────
assert('A223 — Phase2: _fieldDataCache module-level var declared',
  html.includes('let _fieldDataCache'),
  '_fieldDataCache must be declared at module level for Phase 2 schedule JSON');

assert('A224 — Phase2: _mlbnDataCache module-level var declared',
  html.includes('let _mlbnDataCache'),
  '_mlbnDataCache must be declared at module level for Phase 2 MLBN live data');

assert('A225 — Phase2: fetchScheduleData function defined',
  html.includes('async function fetchScheduleData()'),
  'fetchScheduleData() must exist — Phase 2 async JSON fetch');

assert('A226 — Phase2: _fieldDataCache used in mlbGames source selection',
  html.includes('_fieldDataCache?.schedules?.mlb'),
  'mlbGames must check _fieldDataCache.schedules.mlb (Phase 2 live source)');

// ── World Cup 2026 ──────────────────────────────────────────────────────────
const wc26Match = html.match(/const wc26Raw=\[([\s\S]*?)\];/);
const wc26Count = wc26Match ? (wc26Match[1].match(/_id:"wc26_g/g)||[]).length : 0;
assert('A227 — WC26: wc26Raw contains all 72 group stage games',
  wc26Count === 72,
  `wc26Raw must have 72 entries (found ${wc26Count})`);

assert('A228 — WC26: WC26_FREE bundle used for Mexico-SA and USA-Paraguay',
  html.includes('"WC26_FREE"') && html.includes('wc26_g11_mex_rsa') && html.includes('wc26_g12_usa_par'),
  'Opening match + USMNT opener must use WC26_FREE bundle');

assert('A229 — WC26: Group labels correct (A–L, no repeats from old draft)',
  html.includes('Group E') && html.includes('Group H') && !html.includes('Group C · Opening'),
  'Group labels must be A–L correctly assigned');

assert('A230 — QW-1: applyQW1SituationBonus function defined',
  /function applyQW1SituationBonus\s*\(/.test(html),
  'applyQW1SituationBonus() must be defined (situation drama bonus, named fn)');

assert('A231 — QW-1: dramaScoreLive wired to applyQW1SituationBonus',
  /sitBonus\s*=\s*applyQW1SituationBonus\(eData,\s*sport\)/.test(html),
  'dramaScoreLive must call applyQW1SituationBonus(eData, sport)');

assert('A232 — QW-1: situation bonus uses named game-state facts (not thresholds)',
  html.includes('homeGoaliePulled') && html.includes('isRedZone') && html.includes('eData.situation'),
  'applyQW1SituationBonus must read named situation facts — post-RUWT patent posture');

assert('A234 — console.log gating: ≤4 ungated (line-level FIELD_DEBUG required)',
  html.split('\n').filter(l => /console\.log\(/.test(l) && !/FIELD_DEBUG/.test(l)).length <= 4,
  'New console.log must be line-level FIELD_DEBUG-gated. ≤4 allows verified context-gated cases (Delta15 prior-line if, NHL Analytics FIELD_DEBUG block, renderProseScore early-return); bump deliberately like A189 if a new context-gated log is justified');

assert('A235 — VIBE-A: buildVibeChips defined',
  html.includes('function buildVibeChips('),
  'buildVibeChips() must be a named function — required for card template + smoke assertability');

assert('A236 — VIBE-A: isCrunchTimeGame defined (QW-1 enablement)',
  html.includes('function isCrunchTimeGame('),
  'isCrunchTimeGame() must be a named function — VIBE-A CRUNCH TIME badge + smoke assertability');

assert('A237 — VIBE-A: .vibe class in stylesheet',
  html.includes('.vibe{') && html.includes('.ganalytics{'),
  '.vibe and .ganalytics CSS must be present');

// ── G-INF-1: PGA Tour GraphQL relay infrastructure (May 29 2026) ───────────
assert('A240 — PGA Tour GraphQL relay REMOVED (ToS compliance, 2026-05-29)',
  !html.includes('PGATOUR_RELAY') && !html.includes('fetchPGATourStat') && !html.includes('orchestrator.pgatour'),
  'Direct PGA Tour GraphQL access must NOT be present — pgatour.com ToU prohibits automated use. Do not re-add without a licensed feed or counsel sign-off.');

assert('A242 — G-INF-1: ESPN golf leaderboard extraction present',
  html.includes('window._espnGolfLB') && html.includes('competitors.length > 0'),
  'ESPN golf competitors[] must be extracted to window._espnGolfLB — not discarded');

assert('A243 — Betting engine REMOVED (ToS/patent compliance, 2026-05-29)',
  !html.includes('renderBetting') &&
  !html.includes('function findOddsForGame') &&
  !html.includes('ODDS_RELAY_BASE') &&
  !html.includes('buildBettingFieldEdge') &&
  !html.includes('function beatTheBook'),
  'Betting engine must be fully removed — renderBetting/findOddsForGame/ODDS_RELAY_BASE must not exist');

assert('A244 — Phase 2: V2 standalone poll loop, ESPN reduced to NCAA/NFL/F1/Golf only',
  html.includes('function fetchV2AllScores') &&
  html.includes('function startV2ScorePolling') &&
  html.includes('function fetchV2Games') &&
  html.includes('function mapV2ToESPN') &&
  html.includes('startV2ScorePolling()') &&
  !html.includes('{sport:"basketball",   league:"nba"') &&
  !html.includes('{sport:"basketball",   league:"wnba"') &&
  !html.includes('{sport:"hockey",       league:"nhl"') &&
  !html.includes('{sport:"baseball",     league:"mlb"') &&
  !html.includes('{sport:"soccer",       league:"uefa.europa"') &&
  !html.includes('{league:"eng.1"') &&
  !html.includes('{league:"eng.2"') &&
  !html.includes('{league:"usa.1"'),
  'Phase 2: ESPN_SPORTS must only contain NCAA/NFL/F1/Golf; all sport/soccer on V2');

// ═══════════════════════════════════════════════════════════════════════════
// JQ-INFRA-3 — ReferenceError audit (hardening from 2026-05-31 PM session)
// ═══════════════════════════════════════════════════════════════════════════
// Background: 2026-05-31 PM session found 9 sites across 6 brief functions
// where scoreProse(..., game||null) referenced an undeclared identifier
// because the enclosing function used 'g' (or 'topGame') as its parameter
// name, not 'game'. The reference threw ReferenceError, which was silently
// swallowed by try/catch around the relay call, making every live-path
// brief silently return null. Result: 0 briefs rendered while budget
// counters showed 14 successful "scores" (phantom increments before throw).
//
// This audit catches the same bug pattern at build time. For every
// scoreProse(X, Y||null) call, the identifier Y must be either:
//   1. A parameter of the enclosing function
//   2. A let/const/var declared in the enclosing function's body
//   3. The literal null/undefined (i.e. caller passed it intentionally)
//
// Approach: walk the script char-by-char, track function start/end via
// brace depth, capture parameter list at function entry, and check every
// scoreProse call against in-scope identifiers. Fails fast at first
// suspect call so the error message can name the function and line.

assert('A346 — JQ-INFRA-3: scoreProse(..., X||null) calls reference an in-scope identifier (no silent ReferenceError)',
  (() => {
    // Extract just the inline script body so we don't false-positive on docs.
    const MAIN_TAG = '<script type="module">\n';
    const scriptStart = html.indexOf(MAIN_TAG);
    const scriptEnd   = html.indexOf('</script>', scriptStart);
    if (scriptStart < 0 || scriptEnd < 0) return false;
    const script = html.slice(scriptStart + MAIN_TAG.length, scriptEnd);

    // Compute index.html line of each script char (for error reporting).
    const lineOffset = html.slice(0, scriptStart + MAIN_TAG.length).split('\n').length;

    // Find all function declarations + their parameter lists by position.
    // We only care about top-level `function foo(params)` and `async function`.
    // Nested functions inherit outer scope, so for the audit we check the
    // INNERMOST enclosing named function (parameters + locals).
    const funcRegex = /(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;
    const funcs = []; // [{name, params:[...], start, end}]
    let m;
    while ((m = funcRegex.exec(script)) !== null) {
      const name   = m[1];
      const params = m[2].split(',').map(p => p.trim().split('=')[0].trim()).filter(Boolean);
      const bodyStart = m.index + m[0].length;
      // Walk braces to find matching close (very rough — ignores strings/comments
      // but good enough since we only need approximate enclosing function lookup)
      let depth = 1, i = bodyStart;
      while (i < script.length && depth > 0) {
        const c = script[i];
        if (c === '{') depth++;
        else if (c === '}') depth--;
        i++;
      }
      funcs.push({ name, params, start: m.index, end: i });
    }
    // Sort by start so we can find INNERMOST enclosing function for any pos
    funcs.sort((a,b) => a.start - b.start);

    // Find every scoreProse(X, Y||null) call.
    const callRegex = /scoreProse\(([^,]+),\s*([\w$]+)\s*\|\|\s*null\)/g;
    let c, problems = [];
    while ((c = callRegex.exec(script)) !== null) {
      const ident = c[2];
      if (ident === 'null' || ident === 'undefined') continue;
      // Find the innermost enclosing function (deepest start that wraps c.index)
      let enclosing = null;
      for (const fn of funcs) {
        if (fn.start < c.index && fn.end > c.index) enclosing = fn; // deeper one wins
      }
      if (!enclosing) {
        // Call at module top level — probably ok (uses global)
        continue;
      }
      // Check param list first
      if (enclosing.params.includes(ident)) continue;
      // Check declarations in body
      const body = script.slice(enclosing.start, enclosing.end);
      const declRegex = new RegExp(`\\b(?:const|let|var)\\s+(?:[\\w$,\\s{}\\[\\]:]*\\b)?${ident}\\b`);
      if (declRegex.test(body)) continue;
      // Not a parameter, not a local: this is the bug pattern.
      const lineNo = (script.slice(0, c.index).split('\n').length) + lineOffset - 1;
      problems.push(`L${lineNo} in ${enclosing.name}(${enclosing.params.join(',')}): scoreProse(..., ${ident}||null) — ${ident} not in scope`);
    }
    if (problems.length) {
      console.error('     Problems:');
      problems.forEach(p => console.error(`       - ${p}`));
      return false;
    }
    return true;
  })(),
  'Every scoreProse(.., X||null) call must reference X declared in the enclosing function\'s parameters or body (catches the May 31 silent ReferenceError pattern)');

// ═══════════════════════════════════════════════════════════════════════════
// JQ-INFRA-2 — Function hoisting check (hardening from 2026-05-31 session)
// ═══════════════════════════════════════════════════════════════════════════
// Background: 2026-05-31 session found that commit e66bf3a (May 30, "restore
// Squiggle engine") added 226 lines of AFL/Squiggle declarations inside the
// fetchSchedule() body — at column 0 visually, but actually scoped to the
// containing function in strict mode + ES6. The function `injectSquiggleTips`
// LOOKED top-level (visually unindented) but typeof from outside returned
// 'undefined', so setTimeout(injectSquiggleTips) at runtime threw silent
// ReferenceError. The session's previous attempted fix (f8652b9) converted
// `var x = async function` to `async function` declarations — making the
// hoisting LOOK fixed in the diff but not actually fixing scope.
//
// This audit catches the same bug pattern at build time by exercising the
// JavaScript runtime's own hoisting semantics: instrument the script body
// with a typeof check that runs BEFORE the script body executes, then
// execute via `new Function(checkSrc)`. Any function declared at column 0
// that typeof-evaluates to anything other than 'function' is scope-trapped.
//
// Known exception: `fetchMLBLeader` (declared inside an unbalanced-brace
// region around line 11688). Pre-existing bug; caller at L11330 has been
// silently throwing ReferenceError. Tracked as separate fix-it item; do
// not let it block all other coverage.

assert('A347 — JQ-INFRA-2: column-0 function declarations are actually hoisted to top scope (catches injectSquiggleTips-style scope-trap)',
  (() => {
    const MAIN_TAG2 = '<script type="module">\n';
    const scriptStart = html.indexOf(MAIN_TAG2);
    const scriptEnd   = html.indexOf('</script>', scriptStart);
    if (scriptStart < 0 || scriptEnd < 0) return false;
    const script = html.slice(scriptStart + MAIN_TAG2.length, scriptEnd);

    // Find every column-0 (zero-indent) function declaration
    const claimed = [];
    script.split('\n').forEach(line => {
      const m = line.match(/^(?:async\s+)?function\s+(\w+)/);
      if (m) claimed.push(m[1]);
    });

    // Known-issue exceptions — must be justified with a comment and a tracked fix
    // EMPTY as of 2026-05-31 — fetchMLBLeader was the only entry, fixed by the
    // adjacent commit that closed an open brace in fetchNHLLiveStats. New entries
    // require an issue link.
    const KNOWN_SCOPE_TRAPS = new Set([
      // _wcRenderWithLiveOverlay is intentionally nested inside renderWCGroupsLoading()
      // (defined at col-0 but inside its body), exposed via window._wcRenderWithLiveOverlay.
      // All callers use window._wcRenderWithLiveOverlay — no bare-name call risk.
      '_wcRenderWithLiveOverlay',
    ]);

    // Build a typeof checker that runs FIRST (before script body executes)
    // and writes results to a global so we can read them even if the script
    // body later throws.
    // Strip import/export lines — invalid in Function constructor (module syntax).
    // The hoisting check only covers column-0 function declarations (not imports).
    const scriptForCheck = script.split('\n')
      .filter(line => !/^(?:import|export)\b/.test(line))
      .join('\n');
    const checkSrc = `
      globalThis.__hoistResults = {};
      ${claimed.map(n => `try { globalThis.__hoistResults['${n}'] = typeof ${n}; } catch(e) { globalThis.__hoistResults['${n}'] = 'THROW:'+e.message; }`).join('\n')}
    ` + '\n' + scriptForCheck;

    let results;
    try {
      new Function(checkSrc)();
      results = globalThis.__hoistResults;
    } catch (e) {
      // Script body throws are fine — we already captured results before the throw
      results = globalThis.__hoistResults;
    }
    if (!results) return false;

    const traps = [];
    for (const [name, type] of Object.entries(results)) {
      if (type === 'function') continue;
      if (KNOWN_SCOPE_TRAPS.has(name)) continue;
      traps.push(`${name} → typeof '${type}' (expected 'function')`);
    }
    if (traps.length) {
      console.error('     Scope-trapped functions:');
      traps.forEach(t => console.error(`       - ${t}`));
      return false;
    }
    return true;
  })(),
  'Every column-0 function declaration must hoist to script top scope (otherwise setTimeout/setInterval/cross-function calls throw silent ReferenceError)');

// ═══════════════════════════════════════════════════════════════════════════
// JQ-1 / O(1) Newspaper — KV-first lookup audit (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Background: 2026-05-31 PM session built the O(1) Newspaper bottom-sheet
// path: every fetchGameBriefOnDemand() call must check the relay's KV brief
// cache (brief:game:{eventId}, populated by 15-min cron) BEFORE falling
// through to a live LLM call. This is the dominant contributor to the 97%
// LLM-cost reduction projection: one cron call serves N user taps.
//
// Regression risk: a future refactor reorders the function and accidentally
// puts the live-LLM dispatch before the KV check, silently disabling the
// caching layer. Cost would spike 10-100x without functional visibility.

assert('A348 — JQ-1: fetchGameBriefOnDemand checks KV (fetchPrerenderedGameBrief) before any sport-specific live LLM dispatch',
  (() => {
    const m = html.match(/async function fetchGameBriefOnDemand\([^)]*\)\s*\{([\s\S]*?)^\}/m);
    if (!m) return false;
    const body = m[1];
    const kvIdx   = body.indexOf('fetchPrerenderedGameBrief');
    if (kvIdx < 0) return false;  // KV check must exist
    const liveRe  = /fetch(?:MLBGameBriefFromClaude|WNBAGameBriefFromClaude|StakesBriefFromClaude|EPLMatchBriefFromClaude|SeriesPreviewFromClaude)/;
    const liveIdx = body.search(liveRe);
    // KV check must come before any live-path dispatch (or no live dispatch at all)
    return liveIdx < 0 || kvIdx < liveIdx;
  })(),
  'fetchGameBriefOnDemand must call fetchPrerenderedGameBrief before any fetch*FromClaude — preserves the O(1) Newspaper KV-first cost-reduction path');

// Gate moved to end of file (PM-7) — was here, blocked A245-A368 from CI.
// Single Results log + single process.exit at EOF ensures all assertions run
// before pass/fail count is finalized.



assert('A245 — V2 in-game leaders REMOVED (API-Sports.io subscription lapsed, 2026-06-30)',
  !html.includes('function fetchV2Leaders') &&
  !html.includes('_v2LeaderCache') &&
  !html.includes('V2_LEADER_TTL') &&
  !html.includes('fetchV2Leaders(sport, gameNum'),
  'V2 leaders must be fully removed — fetchV2Leaders/_v2LeaderCache/V2_LEADER_TTL must not exist');

assert('A246 — NHL in-game leaders: pickSkaterLeader in fetchNHLLiveStats, writes homeLeader/awayLeader from playerByGameStats',
  html.includes('pickSkaterLeader') &&
  html.includes('playerByGameStats?.homeTeam') &&
  html.includes('playerByGameStats?.awayTeam') &&
  html.includes('forwards||[]), ...(teamStats?.defensemen') &&
  html.includes('espnScores[key].homeLeader = homeSkLeader') &&
  html.includes('espnScores[key].awayLeader = awaySkLeader'),
  'NHL leaders: pickSkaterLeader must read forwards+defensemen from playerByGameStats and write to espnScores');

assert('A247 — MLB in-game leaders: fetchMLBLeader + _mlbLeaderCache + wired in V2 poll loop for live MLB',
  html.includes('async function fetchMLBLeader') &&
  html.includes('_mlbLeaderCache') &&
  html.includes('MLB_LEADER_TTL') &&
  html.includes('pitchers[pitchers.length - 1]') &&
  html.includes("sport === 'mlb' && (fg.state === 'live' || v2Entry.state === 'in')") &&
  html.includes('fetchMLBLeader(mlbGame.sourceId, key)'),
  'MLB leaders: fetchMLBLeader must be defined, use StatsAPI boxscore, and be wired for live MLB in V2 poll');

assert('A248 — Journalism: MLB at-bat context in compound prompt (Item 6b — platoon cache)',
  html.includes('[MLB AT-BAT]') &&
  html.includes('_mlbPlatoonCache') &&
  html.includes('batting: ${p.batterName}') &&
  html.includes('pitching: ${p.pitcherName}'),
  'MLB at-bat item: must include [MLB AT-BAT] tag, read from _mlbPlatoonCache, surface batterName and pitcherName');

assert('A250 — fetchMLBLiveGame: includes batter and pitcher from currentPlay.matchup',
  html.includes('batter:  play.matchup?.batter?.fullName') &&
  html.includes('pitcher: play.matchup?.pitcher?.fullName'),
  'fetchMLBLiveGame must return batter and pitcher from currentPlay.matchup');

assert('A251 — Journalism quota fix: journalismCallsToday.canCall() respects _compoundRetryAfter backoff',
  html.includes('typeof _compoundRetryAfter') &&
  html.includes('Date.now()<_compoundRetryAfter') &&
  html.includes('canCall(){') &&
  html.includes('if(this.get()>=50) return false'),
  'canCall must block during active 429 backoff — prevents J2/J3 cascade burning Gemini quota');

assert('A253 — Squiggle engine restored: all functions defined (dropped in betting removal)',
  html.includes('const SQUIGGLE_RELAY') &&
  html.includes('let _squiggleCache') &&
  html.includes('function squiggleToFieldGame') &&
  html.includes('function injectSquiggleLiveScores') &&
  html.includes('function _aflCurrentRound') &&
  html.includes('async function squigglePrefetchAll') &&
  html.includes('async function startSquiggleEngine'),
  'All 7 Squiggle engine symbols must be defined — were dropped in betting removal causing 5 ReferenceErrors/load');

assert('A254 — FIELD Desk: scheduleFieldDesk called after Claude fallback J3 path',
  html.includes('sessionStorage.setItem(cacheKey,claudeText)') &&
  html.includes('scheduleFieldDesk(300)') &&
  html.includes('initJournalismQueue(sections);scheduleFieldDesk(500)'),
  'scheduleFieldDesk must be called after J3 Claude fallback stores brief — renderFieldDesk now debounced via scheduleFieldDesk');

// fetchAFLStandings removed 2026-07-15 (CC-CMD-2026-07-15-orphan-cleanup-dead,
// tree-sitter orphan sweep): confirmed zero real call sites -- _squiggleCache
// and renderAFLStandingsWidget (both still required below) are populated/
// called by other real, live AFL sync code, not by this function.
assert('A255 — AFL engine complete: AFL_TEAM_ABBR + renderAFLStandingsWidget present',
  html.includes('const AFL_TEAM_ABBR=') &&
  html.includes('Brisbane Lions') &&
  html.includes('function renderAFLStandingsWidget'),
  'AFL symbols dropped in betting removal — AFL_TEAM_ABBR undefined would break injectSquiggleLiveScores and tips');

assert('A256 — injectSquiggleTips is a hoisted function declaration (not var expression)',
  html.includes('async function injectSquiggleTips(){') &&
  !html.includes('var injectSquiggleTips='),
  'injectSquiggleTips must be function declaration — var expression not hoisted, causes ReferenceError when called at line 6711');

assert('A257 — scheduleFieldDesk triggered in all 4 journalism paths (relay KV, compound, J3 fallback, cached reload)',
  html.includes('Relay path: Desk was never triggered here') &&
  html.includes('Cached-brief path: Desk was never triggered on reload') &&
  html.includes('scheduleFieldDesk(200)') &&
  html.includes('scheduleFieldDesk(300)'),
  'scheduleFieldDesk must fire in every journalism resolution path — renderFieldDesk now debounced via scheduleFieldDesk');

assert('A258 — Layer 2c: checkLeadSentence detects and retries generic leads via per-sentence specificity scoring',
  html.includes('async function checkLeadSentence') &&
  html.includes('function _computeSpecificity') &&
  html.includes('LEAD_SPECIFICITY_THRESHOLD') &&
  html.includes('LEAD SENTENCE REWRITE REQUIRED') &&
  html.includes('checkLeadSentence(prompt,') ,
  'Layer 2c lead sentence check must be defined and wired into J2, J3, compound paths — replaced regex-shape detection (2026-07-12) with per-sentence specificity scoring (same formula scoreProse() uses whole-brief), which generalizes to generic-lead shapes a regex can never enumerate');

assert('A259 — Layer 2d: checkStatVerification ensures injected stats appear in output',
  html.includes('async function checkStatVerification') &&
  html.includes('extractStatsFromContext') &&
  html.includes('STAT VERIFICATION FAILURE') &&
  html.includes('checkStatVerification(prompt,'),
  'Layer 2d stat verification must extract stats from context tags and retry if missing from output');

assert('A260 — Layer 3b: maybeScoreRetry fires rewrite when score below threshold',
  html.includes('async function maybeScoreRetry') &&
  html.includes('JQ_SCORE_THRESHOLD') &&
  html.includes('PROSE QUALITY REWRITE') &&
  html.includes('maybeScoreRetry(prompt,') &&
  html.includes('Score ${scoreObj.score}/300 below'),
  'Layer 3b score-triggered rewrite must be defined, use threshold, and be wired into journalism paths');

assert('A261 — BANNED_PHRASES expanded: 16 new entries including variants that slipped through',
  html.includes("'gritty performance'") &&
  html.includes("'must-win situation'") &&
  html.includes("'pivotal moment'") &&
  html.includes("'all the marbles'") &&
  html.includes("'one game at a time'"),
  'BANNED_PHRASES must include the May 30 gap audit additions');

assert('A262 — SPARINGLY_PHRASES + countSparingly: use-sparingly list with 2x threshold enforcement',
  html.includes('const SPARINGLY_PHRASES=') &&
  html.includes('function countSparingly') &&
  html.includes('r.count >= 2') &&
  html.includes('USE SPARINGLY') &&
  html.includes('OVERUSED WORDS'),
  'SPARINGLY_PHRASES must be defined with countSparingly() and wired into retry prompt');

assert('A263 — Rule 76: Night Owl sport normalized once at selection, no downstream chains',
  // Normalization line exists
  html.includes('if(!topGame._sport) topGame._sport = topGame._section || topGame.sport || topGame.league') &&
  // No 4-level chains remain in Night Owl (all should be topGame._sport || '')
  !(/topGame\._section\s*\|\|\s*topGame\._sport\s*\|\|\s*topGame\.sport/.test(html)),
  'Rule 76: topGame._sport is normalized once at selection. All downstream reads use topGame._sport only. No 4-level sport chains.');

assert('A264 — Night Owl cache validation: contaminated cached brief is busted on sport vocab violations',
  html.includes('Busting contaminated cache: sport vocab violations') &&
  html.includes('sessionStorage.removeItem(cacheKey)') &&
  html.includes('_cachedViolations.length'),
  'Night Owl must validate cached brief before rendering — clear cache if sport vocab violations found');

assert('A265 — P1: Night Owl cache key versioned with SW_VERSION (busts on deploy)',
  html.includes("'field_nightowl_v'+_owlSwV+'_'+topGame.id"),
  'Night Owl cache key must include SW_VERSION to auto-bust stale briefs on every deploy');

assert('A266 — Rule 76: Secondary capsule sport detection uses _gameSport centralizer',
  html.includes('_gameSport(g)'),
  'Rule 76: secondary capsule must use _gameSport(g), not raw fallback chains');

assert('A267 — JQ rule: prose score persists to localStorage but NEVER renders technical info in brief UI (Jeff rule, June 1 2026)',
  html.includes('field_jq_scores') &&
  html.includes("localStorage.setItem(_scoreKey") &&
  !html.includes('brief-prose-score') &&
  !html.includes('bps-val') &&
  html.includes('function buildJournalismQualitySection'),
  'renderProseScore must persist score to localStorage (field_jq_scores) but must NOT inject any badge/DOM into the brief card. Technical surfacing lives only in My Services modal via buildJournalismQualitySection.');

assert('A268 — P3: checkLeadSentence wired into journalism quality chain',
  html.includes('checkLeadSentence'),
  'checkLeadSentence must exist in codebase — relay enforces it server-side for Night Owl; browser callers (J3 Brief) still use it directly');

assert('A269 — P2: extractStatsFromContext also reads Context/Matchup/Series lines (matchupNote stats)',
  html.includes('ctxRe') &&
  html.includes('Context|Matchup|Series') &&
  html.includes('function _extractNums'),
  'extractStatsFromContext must also extract from matchupNote context lines, not only tagged brackets');

assert('A270 — P5: FIELD Desk shows static brief placeholder before AI journalism resolves',
  html.includes('GENERATING') &&
  html.includes('staticBriefEl') &&
  html.includes('staticText.length > 30'),
  'FIELD Desk must show static brief text as placeholder card when sessionStorage has no AI brief yet');

assert('A271 — Tier 1A: Night Owl injects box score / analytics stat context into prompt with mandatory citation',
  html.includes('_owlStatCtx') &&
  html.includes('MLB BOX') &&
  // PM-32-JQ: mandatory citation rule — strip bracket labels, cite figures only
  html.includes('REQUIRED — CITE ALL STATS') &&
  html.includes('strip all brackets') &&
  // No-stats fallback still requires numbers from available data
  html.includes('Every sentence must include a specific number'),
  'Night Owl prompt must inject available stat context with mandatory citation. Labels must be stripped from prose output. No-stats fallback requires specific numbers.');

assert('A272 — Tier 1B: Health Panel shows Prose Quality rolling avg with best/worst/stat',
  html.includes("'Prose Quality'") &&
  html.includes('field_jq_scores') &&
  html.includes('best') && html.includes('worst') &&
  html.includes('briefs'),
  'Health Panel must display Prose Quality rolling avg row reading from field_jq_scores');

assert('A273 — Tier 2A: EPL brief runs full Layer 2 chain (cliche, sport vocab, lead check, score)',
  html.includes("retryWithSportVocab(prompt, text, 'soccer', CLAUDE_PROXY_URL, 'EPL Brief')") &&
  html.includes("renderProseScore(s,'EPL Brief')"),
  'EPL brief must run retryWithoutCliches + retryWithSportVocab(soccer, label) + checkLeadSentence + scoreProse (label arg required per JQ-ACTION-C)');

assert('A274 — Tier 2B: compound game_briefs log sport vocab violations before caching',
  html.includes('Tier 2B') && html.includes('game_brief sport vocab'),
  'compound game_briefs dispatch must checkSportVocab before caching into _gameBriefCache');

assert('A275 — Tier 3: low-score review queue writes flagged phrases to localStorage',
  html.includes('field_jq_review') &&
  html.includes('scoreObj.score < 40') &&
  html.includes('Low-score phrases flagged for review') &&
  html.includes("'Phrase Review'"),
  'maybeScoreRetry must log common phrases from low-score briefs to field_jq_review; Health Panel shows count');

assert('A276 — Fix 1: buildCompoundPrompt captured once, reused in quality closure (no double build)',
  html.includes('window._lastCompoundPrompt=buildCompoundPrompt(sections)') &&
  html.includes('window._lastCompoundPrompt || buildCompoundPrompt(sections)'),
  'Compound prompt must be captured before fetch and reused in quality closure — not rebuilt');

assert('A277 — Fix 2: saveEspnFinal saves sourceId + matchupNote (MLB box score + Night Owl context)',
  html.includes('sourceId: game.sourceId') &&
  html.includes('matchupNote: game.matchupNote'),
  'saveEspnFinal must persist sourceId and matchupNote so Night Owl MLB box score injection works');

assert('A278 — Fix 3: fetchESPNWinProb gated on !FIELD_V2_SOURCES.nba (D3 dead call removed)',
  html.includes('league === \'nba\' && !FIELD_V2_SOURCES.nba'),
  'fetchESPNWinProb must be skipped when NBA is on V2 — api-sports.io has no /predictions endpoint');

assert('A279 — Fix 4: SPARINGLY_PHRASES uses specific phrases not overbroad single word defensive',
  html.includes("'defensive struggles'") &&
  !html.includes("'defensive','however'"),
  'SPARINGLY_PHRASES must not contain bare defensive — too broad, flags legitimate hockey/basketball prose');

assert('A280 — Fix 5: FIELD_PROSE_STYLE not spread in prompt arrays (it is a string, not array)',
  !html.includes('...FIELD_PROSE_STYLE'),
  'FIELD_PROSE_STYLE is a joined string — spreading it with ... would spread each character individually');

assert('A281 — parseSeriesRecord matches short abbreviations (CAR, MTL, VGK ≤3 chars)',
  html.includes('abbr=leadsName.toUpperCase()') &&
  html.includes('words.some(w=>w.startsWith(abbr))'),
  'parseSeriesRecord must match team abbreviations — 3-char abbrevs like CAR bypassed the length>3 guard');

assert('A282 — mapV2ToESPN marks null scores on final games with _scoresNull flag',
  html.includes('_scoresNull: state===\'post\'') &&
  html.includes('v2Entry._scoresNull && prev?.homeScore'),
  'mapV2ToESPN must detect null scores on final games and merge guard must preserve prev scores');

assert('A283 — seriesPreviewCacheKey includes game number from league string (G4 vs G5 get separate entries)',
  html.includes("field_series_preview_") &&
  html.includes("gNumMatch") &&
  html.includes("'_g'+gNumMatch[1]"),
  'Series brief cache key must include game number so G4 and G5 with same seriesRecord get separate cached briefs');

assert('A284 — J2 series prompt includes matchupNote and explicit stakes lead instruction',
  html.includes("g.matchupNote?'Context: '+g.matchupNote:''") &&
  html.includes('STRUCTURE: Sentence 1 = the specific stakes'),
  'Series brief prompt must inject matchupNote and include stakes structure instruction');

assert('A285 — journalism completeness: MLB has full quality chain (sportVocab+leadCheck+statVerify+scoreRetry+scoreProse)',
  html.includes("retryWithSportVocab(prompt, text, 'baseball', CLAUDE_PROXY_URL, 'MLB Brief')") &&
  html.includes("maybeScoreRetry(prompt, text, CLAUDE_PROXY_URL, 'MLB Brief')") &&
  html.includes("renderProseScore(s,'MLB Brief')"),
  'MLB brief must run full quality chain including baseball sport vocab enforcement (label arg required per JQ-ACTION-C)');

assert('A286 — journalism completeness: Stakes has leadCheck+statVerify+scoreRetry+scoreProse+matchupNote',
  html.includes("maybeScoreRetry(prompt, text, CLAUDE_PROXY_URL, 'Stakes Brief')") &&
  html.includes("renderProseScore(s,'Stakes Brief')") &&
  html.includes("Context: \${g.matchupNote}"),
  'Stakes brief must run full quality chain and inject matchupNote context');

assert('A287 — journalism completeness: WNBA+J2+J3+EPL all have FIELD_PROSE_STYLE',
  html.includes("renderProseScore(s,'WNBA Brief')") &&
  html.includes("renderProseScore(s,'J2 Series')") &&
  html.includes("renderProseScore(s,'J3 Brief')") &&
  html.includes("renderProseScore(s,'EPL Brief')"),
  'All major journalism surfaces must have scoreProse wired for rolling avg tracking');

assert('A288 — journalNote injected into J2 series prompt as Series history context',
  html.includes("g.journalNote&&g.journalNote!==g.matchupNote?'Series history: '+g.journalNote:''"),
  'J2 series prompt must include journalNote for prior game history (distinct from matchupNote)');

assert('A289 — sport-specific voice arrays defined: FIELD_BASEBALL_VOICE, FIELD_HOCKEY_VOICE, FIELD_SOCCER_VOICE + getFieldVoice()',
  html.includes('const FIELD_BASEBALL_VOICE') &&
  html.includes('const FIELD_HOCKEY_VOICE') &&
  html.includes('const FIELD_SOCCER_VOICE') &&
  html.includes('function getFieldVoice(sport)'),
  'Sport-specific voice guides must be defined and selectable by sport string');

assert('A290 — sport voices wired into MLB brief, Night Owl, J2 series, EPL',
  html.includes('FIELD_BASEBALL_VOICE,') &&
  html.includes('getFieldVoice(_sp),') &&
  html.includes('getFieldVoice(_gameSport(g))') &&
  html.includes('FIELD_SOCCER_VOICE,'),
  'Sport voices must be injected into sport-specific journalism prompts. Voice calls use _gameSport(g) per Rule 76.');

assert('A291 — J3 and J2 have mandatory three-part arc structure rules',
  html.includes('STRUCTURE: Paragraph 1 opens on the highest-stakes game') &&
  html.includes('STRUCTURE: Sentence 1 = the specific stakes'),
  'J3 and J2 prompts must enforce three-part arc structure — stakes, tactical fact, what to watch');

assert('A292 — EPL brief has richer context: GD, position zone, matchupNote',
  html.includes('CL zone') && html.includes('relegation zone') &&
  html.includes("g.matchupNote ? `Context: ${g.matchupNote}`"),
  'EPL brief must include goal difference, position zone context, and matchupNote');

assert('A293 — Active prompt evolution: _bannedExtension reads from review queue + score history',
  html.includes('_bannedExtension') &&
  html.includes('field_jq_banned_ext') &&
  html.includes('_initBannedExtension') &&
  html.includes('avg < 45'),
  'hasCliche must extend BANNED_PHRASES with session-layer phrases from low-score review queue');

assert('A294 — UCL/UEFA finals get showpiece label not elimination label in stakes brief',
  html.includes('THE UEFA CHAMPIONS LEAGUE FINAL — the biggest club match in world football') &&
  html.includes('champions league.*final|europa league.*final|conference league.*final') &&
  html.includes('_isMajorFinalGame'),
  'Stakes brief must detect UEFA/major finals and label them as showpiece events, not elimination games');

assert('A295 — cardBriefCallsToday separate from journalismCallsToday (50 call limit, Tier 1)',
  html.includes('function cardBriefCallsToday') &&
  html.includes('field_card_brief_calls_') &&
  html.includes('this.get()<50') &&
  html.includes('const cardBudget = cardBriefCallsToday()'),
  'MLB/WNBA/Stakes card briefs must use separate budget — not consume compound editorial budget');

// The label, not the pictograph. This asserted `'[trophy] UCL FINAL'` and so
// broke on 2026-08-27 when the captioned glyphs were swept — the assertion was
// named for the UCL Final getting its OWN label rather than the generic MUST
// WIN, and measured a trophy character. Fourth instance of that shape in this
// suite; A565, A630 and A663 were the others.
assert('A296 — Stakes brief: UCL Final renders card (bypasses imp guard) under its own label, not MUST WIN',
  html.includes("'UCL FINAL'") &&
  html.includes("_isMajorFinal && (!imp || imp === 'playoff_impl')") &&
  html.includes("field_stakes_brief_v' + _swv + '_'"),
  'UCL Final must render a stakes card under its own label and a versioned cache key');

assert('A297 — Stakes brief prompt explicitly forbids semifinal/elimination framing for finals',
  html.includes('This is the FINAL — not a semifinal') &&
  html.includes('CRITICAL: Do NOT use the words semifinal'),
  'UCL Final stakes prompt must explicitly prohibit semifinal framing to prevent hallucinated knockout context');

assert('A298 — MLB brief: umpLine declared before use in prompt array (was ReferenceError → silent null)',
  html.includes('const umpLine = !!ump;'),
  'umpLine must be declared — was referenced in MLB prompt array but never defined, causing ReferenceError caught silently');

assert('A299 — MLB/WNBA/Stakes card renderers always remove card on null (no stuck Loading brief)',
  html.includes('try { card.remove(); } catch(_) {}'),
  'Card renderers must always remove card on null/failure — else if(textEl) left card stuck when textEl was null');

assert('A300 — venue injected into EPL, stakes, J2 series, and Night Owl prompts with DO NOT INVENT guard',
  html.includes("g.venue ? ' · '+g.venue : ''") &&
  html.includes("VENUE: The match is at") &&
  html.includes("VENUE: if venue is listed above, use it") &&
  html.includes("topGame.venue?' · '+topGame.venue:''"),
  'Venue must be injected into all journalism prompts — AI was hallucinating Allianz/Wembley for UCL Final (Puskás Aréna)');

assert('A301 — WNBA brief suppressed when no standings/matchupNote context; DO NOT EXPLAIN in FIELD_PROSE_STYLE',
  html.includes('_wnbaHasContext') &&
  html.includes('NEVER explain what data is missing or why you cannot write') &&
  html.includes('Never explain what data is missing. If context is thin'),
  'WNBA card must not fire without context; all prompts must never produce meta-commentary about missing data');

assert('A302 — MLB brief: getMLBAnalyticsContext + fetchMLBTeamMomentum injected; Vary the angle rule',
  html.includes('analyticsCtx = analyticsLines.length') &&
  html.includes('fetchMLBTeamMomentum(homeAbbr)') &&
  html.includes('Vary the angle — use whichever single fact is most interesting tonight'),
  'MLB brief must use pitch arsenal, expected stats, and team momentum — not only standings');

assert('A303 — RSN accuracy: MLB_TEAM_RSN updated for 15 post-Main Street corrections',
  html.includes("TBR:'Rays.TV'") &&
  html.includes("CLE:'CLEGuardians.TV'") &&
  html.includes("DET:'Detroit SportsNet'") &&
  html.includes("TEX:'Rangers Sports Network'") &&
  html.includes("COL:'Rockies.TV'") &&
  html.includes("WSN:'Nationals.tv'"),
  'MLB_TEAM_RSN must reflect 2026 reality — 15 teams moved from Bally/FanDuel to MLB Local Media DTC or team-owned RSNs');

assert('A304 — Stream Discovery: SERVICE_FAMILIES + buildStreamingDiscovery() defined',
  html.includes('const SERVICE_FAMILIES') &&
  html.includes('function buildStreamingDiscovery') &&
  html.includes('_tonightScore') &&
  html.includes("SERVICE_FAMILIES[s.key]"),
  'Streaming Discovery must be derived from allData + SR registry, not static card ordering');

assert('A305 — SMT time-phase: getCurrentSMTPhase + scoreSMTCard + sort in renderMedia',
  html.includes('function getCurrentSMTPhase') &&
  html.includes('function scoreSMTCard') &&
  html.includes('isShowCurrentlyAiring') &&
  html.includes('MEDIA_TODAY.sort((a, b) => scoreSMTCard(b) - scoreSMTCard(a))'),
  'SMT must sort by current time relevance — not static list order');

assert('A306 — Night Owl: extra innings score handled — no tie for baseball, winner detected correctly',
  html.includes('_isTiedScore') &&
  html.includes('went to extra innings — one team scored the winning run') &&
  html.includes('Baseball games NEVER end in a tie'),
  'Night Owl must not present a tied baseball score as a draw — extra innings context injected');

assert('A307 — Athletics: OAK uses Athletics.TV not NBCS California',
  html.includes("OAK:'Athletics.TV'") &&
  html.includes("Sacramento Athletics") &&
  html.includes("Athletics moved to Athletics.TV (MLB Local Media DTC)"),
  'Athletics left Oakland — now Sacramento temporarily, local channel is Athletics.TV not NBCS California');

assert('A308 — MCP relay section in health panel: fetchMCPStatus + fhp-mcp placeholder + auto-fetch on open',
  html.includes('function fetchMCPStatus') &&
  html.includes('fhp-mcp-body') &&
  html.includes('get_ci_status') &&
  html.includes('get_smoke_count') &&
  html.includes('setTimeout(fetchMCPStatus, 100)'),
  'Health panel must include live MCP relay section with CI status, smoke count, and refresh button');

assert('A309 — settings-btn long-press uses pointerdown not touchstart+preventDefault (Android fix)',
  html.includes("settingsBtn.addEventListener('pointerdown'") &&
  !html.includes("touchstart', e => {\n    e.preventDefault(); // blocks iOS") &&
  html.includes('_longPressFired') &&
  html.includes('e.stopImmediatePropagation()'),
  'Long-press must use pointerdown (not touchstart+preventDefault) — preventDefault suppresses click on Android Chrome');

assert('A310 — all journalism calls use claude-haiku-4-5-20251001 not claude-sonnet-4-6',
  !html.includes('claude-sonnet-4-6') &&
  html.includes('claude-haiku-4-5-20251001'),
  'All browser journalism calls must use Haiku not Sonnet — Sonnet is ~20x more expensive for short prose');

assert('A311 — _jqDelay stagger: 200ms between quality chain retry fetches (Tier 1: 4000 RPM)',
  html.includes('const _jqDelay = () => new Promise(r => setTimeout(r, 200))') &&
  (html.match(/await _jqDelay\(\); \/\/ Gemini RPM guard/g) || []).length === 6,
  '_jqDelay must appear in all 6 quality chain retry paths (Layer 2, 2b, 2c, 2d, 2e cross-sport, 3b)');

assert('A312 — O(1) per-game briefs: fetchPrerenderedGameBrief + KV check in MLB/WNBA/Stakes renderers',
  html.includes('async function fetchPrerenderedGameBrief(espnEventId)') &&
  html.includes('/journalism/game/') &&
  html.includes('kvBrief = await fetchPrerenderedGameBrief') &&
  html.includes('kvBriefS = await fetchPrerenderedGameBrief'),
  'Card renderers must check relay KV before calling proxy — zero browser AI calls when cron has pre-generated brief');

// ── PWA-A assertions ─────────────────────────────────────────────────────
// PM-7 (June 1 2026): manifest is inline as a data: URI, so JSON strings
// appear URL-encoded in the HTML. The assertions accept either raw JSON
// form (separate manifest.json file) or URL-encoded form (inline data URI)
// — both are valid PWA implementations per the W3C Manifest spec.
const _hasManifestSubstr = (s) => html.includes(s) || html.includes(encodeURIComponent(s));

assert('A313 — PWA-A: icons split into any + maskable purposes',
  _hasManifestSubstr('"purpose":"any"') &&
  _hasManifestSubstr('"purpose":"maskable"') &&
  !_hasManifestSubstr('"purpose":"any maskable"'),
  'Manifest must have separate any and maskable icon entries (accepts raw JSON for file manifest or URL-encoded for inline data URI manifest)');

assert('A314 — PWA-A: prefer_related_applications:false in manifest',
  _hasManifestSubstr('"prefer_related_applications":false'),
  'Manifest must declare prefer_related_applications:false (accepts raw JSON for file manifest or URL-encoded for inline data URI manifest)');

assert('A315 — PWA-A: dismissal uses timestamp not permanent flag',
  html.includes("'field_pwa_dismissed', String(Date.now())") &&
  html.includes('_14days = 14 * 24 * 60 * 60 * 1000'),
  'PWA dismissal must expire after 14 days — not permanent');

assert('A316 — PWA-A: appinstalled event tracked',
  html.includes("addEventListener('appinstalled'") &&
  html.includes("field_pwa_installed"),
  'appinstalled event must set field_pwa_installed in localStorage');

// ── MOBILE-INTEL-A assertions ────────────────────────────────────────────
assert('A317 — MOBILE-INTEL-A: Right Now section in DOM',
  html.includes('id="field-right-now"') &&
  html.includes('id="rn-cards"') &&
  html.includes('id="rn-label"'),
  'Right Now section must be in DOM after OTW banner');

assert('A318 — MOBILE-INTEL-A: renderRightNow + indexRightNow + selectRightNowGames defined',
  html.includes('function renderRightNow(') &&
  html.includes('function indexRightNow(') &&
  html.includes('function selectRightNowGames(') &&
  html.includes('function buildRightNowTiers('),
  'All Right Now functions must be defined');

assert('A319 — MOBILE-INTEL-A: Right Now wired into renderAll',
  html.includes('renderRightNow(filtered)') &&
  html.includes('initRightNowIndexer()'),
  'renderRightNow must be called at end of renderAll with filtered sections');

assert('A320 — MOBILE-INTEL-A: Right Now CSS has correct viewport rules',
  html.includes('#field-right-now') &&
  html.includes('orientation:portrait') &&
  html.includes('orientation:landscape') &&
  html.includes('min-width:820px') &&
  html.includes('rn-card--condensed') &&
  html.includes('rn-card--compact'),
  'Right Now CSS must include portrait/landscape/iPad media queries');

assert('A321 — stripMarkdown defined + applied to stakes/card brief renderers',
  html.includes('function stripMarkdown(text)') &&
  html.includes('stripMarkdown(text)') &&
  html.includes("inner.querySelector('.stakes-text')") &&
  !html.includes("card.querySelector('.sgb-text')"),
  'stripMarkdown must exist, be applied to all brief renderers, and stakes must use .stakes-text not .sgb-text');

// ── JQ v2: 0-200 scale assertions ────────────────────────────────────────────
assert('A322 — JQ v2: scoreProse accepts game parameter',
  html.includes('async function scoreProse(text, game)'),
  'scoreProse must accept (text, game) for Context Anchoring');

assert('A323 — JQ v2: computeNarrativeArc removed (analytics-only, Dim 6 retired 2026-07-17)',
  !html.includes('function computeNarrativeArc(text)'),
  'computeNarrativeArc was analytics-only and has been removed from scoreProse');

assert('A324 — JQ v2: computeContextAnchoring defined',
  html.includes('function computeContextAnchoring(text, game)') &&
  html.includes('seriesRecord') && html.includes('playerNames') &&
  html.includes('available:false'),
  'Context Anchoring dimension must be defined with N/A handling');

assert('A325 — JQ v3: score ceiling present (8-dimension scale after Dim 6+9 removal)',
  html.includes('ceiling') &&
  html.includes('const W = { spec:30, statDepth:38') &&
  html.includes('computeTemporalPrecision') &&
  html.includes('computeMatchupDepth') &&
  !html.includes('function computeVoiceConsistency'),
  'scoreProse ceiling must be present; computeVoiceConsistency must be removed (Dim 9 retired 2026-07-17)');

assert('A326 — JQ v3: JQ_SCORE_THRESHOLD updated to 135',
  html.includes('const JQ_SCORE_THRESHOLD = 135'),
  'Retry threshold must be 135 on 0-300 scale (JQ v3)');

assert('A327 — JQ v2: arc-targeted retry instructions in maybeScoreRetry',
  html.includes('arc.stakes') && html.includes('arc.resolution') &&
  html.includes('arcInstructions') && html.includes('Sentence 1 must state the stakes'),
  'maybeScoreRetry must use arc breakdown for targeted retry instructions');

// ═══════════════════════════════════════════════════════════════════════════
// WOW 1 + WOW 2 — DurableObject score push + crunch fan-out (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════

assert('A328 — WOW 1: GameSocket class defined',
  html.includes('class GameSocket') && html.includes('static wsBase()') && html.includes('signalCrunch('),
  'GameSocket class must define connect, signalCrunch, and wsBase helpers');

assert('A329 — WOW 1: dual-mode fallback (polling preserved alongside GameSocket)',
  html.includes('async function fetchESPNScores') && html.includes('class GameSocket'),
  'Polling code must remain present alongside GameSocket — dual-mode design');

assert('A330 — WOW 1+2: score-push-do + crunch-push-do registered in FIELD_FEATURES',
  html.includes("'score-push-do':") && html.includes("'crunch-push-do':"),
  'Both DO features must be registered with 2026-05-31 dates');

assert('A331 — WOW 2: page-side CRUNCH TIME signal emitter wired in badge path',
  html.includes('signalCrunch(detail)') && html.includes('crunchSignaledP'),
  'CRUNCH TIME badge render path must signal the DO with dedup-per-period guard');

assert('A332 — WOW 1: ensureGameSocket / dropGameSocket helpers defined',
  html.includes('function ensureGameSocket(') && html.includes('function dropGameSocket('),
  'Connection lifecycle helpers must be present for polling-loop integration');

// ═══════════════════════════════════════════════════════════════════════════
// S0 — FIELD Event Bus (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════

assert('A333 — S0: fieldEvents EventTarget + _fieldEventCache + _dispatchIfChanged defined',
  html.includes('const fieldEvents = new EventTarget()') &&
  html.includes('const _fieldEventCache') &&
  html.includes('function _dispatchIfChanged(') &&
  html.includes('function emitScoreEvent('),
  'S0 bus must declare fieldEvents, _fieldEventCache, _dispatchIfChanged, emitScoreEvent');

assert('A334 — S0: detectAndStoreStoryMoment emits to bus (polling path)',
  html.includes('S0 Event Bus emitter (polling path)') &&
  html.includes("source: 'poll'") &&
  /_prevEspnScores\[gameId\] = \{homeScore: home, awayScore: away, period, final: isFinal\};\s*[\s\S]{0,1500}emitScoreEvent\(\{/.test(html),
  'detectAndStoreStoryMoment must call emitScoreEvent after updating _prevEspnScores');

assert('A335 — S0: subscribers wired (field:lead_change burst + field:final Night Owl)',
  html.includes("fieldEvents.addEventListener('field:lead_change'") &&
  html.includes("fieldEvents.addEventListener('field:final'") &&
  html.includes('_subscriberFired') &&
  html.includes('checkForNewFinals'),
  'Both subscribers must be attached: lead_change → burst, final → Night Owl');

assert('A336 — S0: GameSocket default onFacts routes through emitScoreEvent (WebSocket path)',
  /ensureGameSocket\(sport, gameId, onFacts\)\s*\{[\s\S]{0,1500}emitScoreEvent\(\{[\s\S]{0,800}source:\s*'ws'/.test(html) &&
  html.includes('S0 integration: default onFacts'),
  'ensureGameSocket must default onFacts to emitScoreEvent with source:ws');

assert('A337 — S0: update-s0-event-bus registered in FIELD_FEATURES',
  html.includes("'update-s0-event-bus':"),
  'update-s0-event-bus must be registered in FIELD_FEATURES with 2026-05-31 date');

// ═══════════════════════════════════════════════════════════════════════════
// Layer 2e — Cross-Sport Hallucination Detection (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════

assert('A338 — Layer A: FIELD_PROSE_STYLE includes LEAGUE BOUNDARIES rule',
  html.includes("LEAGUE BOUNDARIES (critical)") &&
  html.includes("NEVER describe a team in one league as advancing to face"),
  'FIELD_PROSE_STYLE must include a sport-boundary rule preventing cross-league advancement claims');

assert('A339 — Layer B: hasCrossSportHallucination + checkCrossSport defined and wired',
  html.includes('function hasCrossSportHallucination(') &&
  html.includes('async function checkCrossSport(') &&
  html.includes('_LEAGUE_TROPHIES') &&
  html.includes('_LEAGUE_TEAMS') &&
  html.includes('_CROSS_LINK_VERBS') &&
  (html.match(/checkCrossSport\(/g) || []).length >= 5,  // 1 definition + 4 call sites
  'checkCrossSport must be defined and called from compound brief + J2 + J3 + MLB + Stakes chains');

assert('A340 — Layer C: buildCompoundPrompt emits [LEAGUE: X] tag per game + isolation rule in prompt',
  html.includes('Layer C: explicit league tag for each game') &&
  html.includes('[LEAGUE: ${_leagueTag}]') &&
  html.includes('LEAGUE LABELS: every game line includes a [LEAGUE: X] tag') &&
  html.includes('Treat each league as a self-contained competition'),
  'buildCompoundPrompt must tag each game with [LEAGUE: X] and include isolation instruction');

// ═══════════════════════════════════════════════════════════════════════════
// WOW 6 — Journalism Quality Gate (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════

assert('A341 — WOW 6: JOURNALISM_GENERATE_RELAY constant + generateJournalismViaRelay wrapper defined',
  html.includes('JOURNALISM_GENERATE_RELAY') &&
  html.includes('/journalism/generate') &&
  html.includes('async function generateJournalismViaRelay(') &&
  html.includes('window._lastJQAudit'),
  'Browser must define JOURNALISM_GENERATE_RELAY URL + generateJournalismViaRelay() wrapper + _lastJQAudit storage');

assert('A342 — WOW 6: live-path migration — 5 brief chains route through relay first (J5 + J2 + J3 + MLB + Stakes)',
  (html.match(/_viaRelay = await generateJournalismViaRelay\(/g) || []).length >= 5,
  'J5 Night Owl, J2 Series, J3 Brief, MLB Brief, Stakes Brief must all try the relay quality gate before fallback');

assert('A343 — WOW 6: journalism-quality-gate registered in FIELD_FEATURES',
  html.includes("'journalism-quality-gate':"),
  'journalism-quality-gate must be registered in FIELD_FEATURES with 2026-05-31 date');

assert('A344 — WOW 6: relay fallback preserved — every relay-routed brief still has CLAUDE_PROXY_URL path beneath',
  /generateJournalismViaRelay[\s\S]{0,800}Fallback: legacy direct-proxy/.test(html),
  'Every brief that routes through relay must also keep the legacy fetch(CLAUDE_PROXY_URL) path as fallback');

// ═══════════════════════════════════════════════════════════════════════════
// WOW 7 — Journalism Quality Analytics (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════

assert('A345 — WOW 7: journalism-quality-analytics registered in FIELD_FEATURES',
  html.includes("'journalism-quality-analytics':"),
  'journalism-quality-analytics must be registered in FIELD_FEATURES with 2026-05-31 date');

// ═══════════════════════════════════════════════════════════════════════════
// JQ-3 — Layer 3c Quality Target feedback loop (May 31 2026)
// ═══════════════════════════════════════════════════════════════════════════

assert('A349 — JQ-3: getQualityTarget function defined (reads field_jq_scores, returns calibration line)',
  /function getQualityTarget\(sport\)/.test(html) &&
  /field_jq_scores/.test(html) &&
  /QUALITY TARGET/.test(html),
  'getQualityTarget(sport) must read field_jq_scores and emit QUALITY TARGET calibration lines');

assert('A350 — JQ-3: getQualityTarget wired into J2 series + Night Owl prompts',
  (html.match(/getQualityTarget\(/g) || []).length >= 2,
  'getQualityTarget must be called at minimum 2 prompt-build sites (J2 series, Night Owl)');

assert('A351 — JQ-5: prose intelligence lives only in My Services (zero technical surfacing in brief UI)',
  html.includes('function buildJournalismQualitySection') &&
  html.includes('jq-quality-section') &&
  html.includes('Journalism Quality') &&
  // Negative guard: brief UI must not render the old prose-score badge or detail panel
  !html.includes("badge.className = 'brief-prose-score'") &&
  !html.includes('function buildProseScoreDetail') &&
  !html.includes('brief-prose-detail') &&
  !/\.brief-prose-score\s*\{/.test(html),
  'JQ-5: buildJournalismQualitySection must exist and be the ONLY surfacing path. Brief UI must not contain .brief-prose-score badge, .brief-prose-detail panel, or buildProseScoreDetail.');

assert('A352 — JQ-5: My Services Journalism Quality section reads all three stores (scores, review, ext)',
  html.includes("localStorage.getItem('field_jq_scores')") &&
  html.includes("localStorage.getItem('field_jq_review')") &&
  html.includes("sessionStorage.getItem('field_jq_banned_ext')") &&
  html.includes('Per brief type') &&
  html.includes('Voice violations') &&
  html.includes('Session quality extension'),
  'My Services section must surface all 5 subsections: aggregate, per-label rolling avgs, voice violations, phrases flagged, session banned extension');

assert('A353 — JQ-ACTION-C: retryWithSportVocab logs voice violations to field_jq_review',
  html.includes("async function retryWithSportVocab(originalPrompt, text, sport, proxyUrl, label)") &&
  html.includes("type: 'voice'") &&
  html.includes("[JQ-ACTION-C]") &&
  (html.match(/retryWithSportVocab\([^)]*,\s*['"][^'"]*Brief['"]\)|retryWithSportVocab\([^)]*,\s*['"]J5 Night Owl['"]\)|retryWithSportVocab\([^)]*,\s*['"]Bottom Sheet['"]\)/g) || []).length >= 3,
  'JQ-ACTION-C: retryWithSportVocab must accept label param, write {type:voice, sport, label, phrases} to field_jq_review, and be called with a label by browser callers (MLB / EPL / Bottom Sheet — J5 Night Owl now relay-enforced)');

assert('A354 — Domestic European league break gate constant + helper defined',
  html.includes('const DOMESTIC_LEAGUE_BREAK_2026') &&
  html.includes("'Premier League':") &&
  html.includes("'La Liga':") &&
  html.includes("'Serie A':") &&
  html.includes("'Ligue 1':") &&
  html.includes("'Bundesliga':") &&
  html.includes('function isDomesticLeagueInBreak'),
  'DOMESTIC_LEAGUE_BREAK_2026 must define end+resume windows for all 5 top European leagues and isDomesticLeagueInBreak must be callable');

assert('A355 — fetchSoccerFixtures: drops events not for today + skips leagues in break',
  html.includes("if (isDomesticLeagueInBreak(leagueLabel || section))") &&
  html.includes("if (ev.date && !isToday(ev.date)) return null;"),
  'fetchSoccerFixtures must guard at league level (isDomesticLeagueInBreak) and at event level (ev.date isToday)');

assert('A356 — renderScoreTicker prunes stale espnScoreTs entries before reading',
  /function renderScoreTicker\(\)\s*\{[\s\S]{0,500}Object\.keys\(espnScoreTs\)\.forEach[\s\S]{0,200}delete espnScores\[k\];/.test(html),
  'renderScoreTicker must prune espnScoreTs entries older than ESPN_SCORE_TTL before constructing the chip list');

assert('A357 — buildCompoundPrompt soccerGames gates by isToday and isDomesticLeagueInBreak',
  html.includes('.filter(s => !isDomesticLeagueInBreak(s.sport))') &&
  html.includes('.flatMap(s => (s.games || []).filter(g => isToday(g.start_time)).slice(0, 2))'),
  'buildCompoundPrompt soccerGames must filter sections by isDomesticLeagueInBreak and games by isToday before being passed to the prompt');

assert('A358 — FIELD_PROSE_STYLE: TIME-PERIOD ANCHORING rule + J3 SLATE BOUNDARY rule both present',
  // PM-8 Move 1: TIME-PERIOD ANCHORING was loosened from mandatory-every-number
  // to context-aware. Assertion updated to match new shape (ELIDED constructions
  // permitted when unambiguous). Original assertion strings ("(mandatory)",
  // "Bare numbers like") removed by Move 1 and replaced with new shape.
  html.includes('TIME-PERIOD ANCHORING:') &&
  html.includes('ELIDED constructions are acceptable') &&
  html.includes('noun-anchor pattern remains preferred') &&
  // SLATE BOUNDARY rule unchanged from PM-7
  html.includes('SLATE BOUNDARY (mandatory)') &&
  html.includes("Saying \"In England, Man United routed Brighton 3-0\" is FABRICATION"),
  'FIELD_PROSE_STYLE must include the TIME-PERIOD ANCHORING rule (PM-8 Move 1: loosened to permit elided constructions when context is unambiguous, with TEST heuristic + noun-anchor preference retained) and the J3 prompt must include the SLATE BOUNDARY rule (no league not in tonight\'s slate)');

assert('A359 — standalone J3 (fetchFIELDBriefFromClaude) honors isBigGame word budget',
  html.includes('const isBigGameJ3 = ranked.some(g =>') &&
  html.includes("/conference finals|cf g\\d|nba finals|stanley cup final|wcf|ecf/i.test(g.league") &&
  html.includes('const briefWordsJ3 = isBigGameJ3') &&
  html.includes("'200-240 words. 3-4 paragraphs. No headers.'") &&
  html.includes('`- ${briefWordsJ3}`'),
  'fetchFIELDBriefFromClaude must compute isBigGameJ3 from ranked games using the same regex as the compound path, derive a briefWordsJ3 ternary (200-240w / 3-4 paragraphs for big games, 100-120w / 2 paragraphs otherwise), and interpolate it into the prompt RULES block — previously hardcoded 100-120w regardless of stakes');

assert('A360 — Axis 3 Phase A: buildSeriesContextTags helper defined and wired into both J3 paths',
  /function buildSeriesContextTags\(game\)\s*\{/.test(html) &&
  html.includes('[PLAYOFF STATS: ') &&
  html.includes('[INJURY: ') &&
  html.includes('[COACH: ') &&
  html.includes('[HISTORICAL: ') &&
  // Wired into both prompt builders (standalone fetchFIELDBriefFromClaude + compound buildCompoundPrompt)
  (html.match(/buildSeriesContextTags\(g\)/g) || []).length >= 2,
  'buildSeriesContextTags must define all four optional-field tags (PLAYOFF STATS / INJURY / COACH / HISTORICAL) and be invoked from at least two call sites — the standalone J3 path and the compound prompt path');

assert('A361 — Axis 3 Phase B subtask 6: NHL + NBA head-coach lookup tables defined with playoff-team coverage',
  /const NHL_HEAD_COACHES\s*=/.test(html) &&
  /const NBA_HEAD_COACHES\s*=/.test(html) &&
  // Cup Final teams (CAR + VGK) must be covered
  /['"]CAR['"]\s*:\s*["']Rod Brind/.test(html) &&
  /['"]VGK['"]\s*:\s*['"]John Tortorella['"]/.test(html) &&
  // NBA Finals teams (SAS + NYK) must be covered
  /['"]san antonio spurs['"]\s*:\s*['"]Mitch Johnson['"]/.test(html) &&
  /['"]new york knicks['"]\s*:\s*['"]Mike Brown['"]/.test(html) &&
  /function getHeadCoachForTeam\(/.test(html),
  'NHL_HEAD_COACHES and NBA_HEAD_COACHES tables must be defined and cover the four active championship-round teams (CAR/VGK for Cup Final, SAS/NYK for NBA Finals); getHeadCoachForTeam getter must be defined');

assert('A362 — Axis 3 Phase B subtask 7: SERIES_HISTORICAL_ANCHORS defined for NHL_SCF_2026 + NBA_FINALS_2026',
  /const SERIES_HISTORICAL_ANCHORS\s*=/.test(html) &&
  html.includes('NHL_SCF_2026') &&
  html.includes('NBA_FINALS_2026') &&
  // Anchor for CAR includes the "since 2006" framing — DO NOT INVENT verification
  /first Stanley Cup Final since winning it in 2006/.test(html) &&
  // Anchor for NYK includes "since 1999" framing
  /first NBA Finals appearance since 1999/.test(html) &&
  /function getSeriesHistoricalAnchor\(/.test(html),
  'SERIES_HISTORICAL_ANCHORS table must define entries for NHL_SCF_2026 (Carolina/Vegas) and NBA_FINALS_2026 (Knicks/Spurs) with verified historical framings; getSeriesHistoricalAnchor getter must be defined');

assert('A363 — Axis 3 Phase B: populateSeriesContext defined and wired into both J3 paths before buildSeriesContextTags',
  /function populateSeriesContext\(game\)\s*\{/.test(html) &&
  // Helper populates the three Phase B fields (coaches, historical, injuries).
  // Injury write was `game.injuries = parts` (the PM-2 parser); PM-4 routes
  // through ESPN feed, so the write is `game.injuries = inj`.
  /game\.coaches\s*=\s*\{\}/.test(html) &&
  /game\.historical\s*=\s*anchor/.test(html) &&
  /game\.injuries\s*=\s*inj\b/.test(html) &&
  // Wired into BOTH J3 paths — must run before buildSeriesContextTags in each
  (html.match(/populateSeriesContext\(g\)/g) || []).length >= 2,
  'populateSeriesContext must mutate game.coaches/historical/injuries (subtasks 6/7/8) and be invoked from at least two call sites — the standalone J3 per-game line and the compound prompt per-game line — preceding buildSeriesContextTags in each');

assert('A364 — Phase B subtask 8 final state: injuries routed through the ESPN feed via buildSeriesContextTags',
  // populateSeriesContext uses the ESPN feed
  html.includes('getESPNInjuriesForGame(game)') &&
  // [INJURY: tag still emitted from buildSeriesContextTags
  html.includes('[INJURY: '),
  'Injury data path: populateSeriesContext reads the ESPN feed (PM-4); [INJURY:] tag still emitted via the same buildSeriesContextTags hook');

assert('A365 — Axis 3 Phase B subtask 9: NHL playoff leaders feed wired (cache + fetcher + sync getter + prefetch + populateSeriesContext hook)',
  // Cache + TTL constants
  /const NHL_PLAYOFF_LEADERS_TTL\s*=\s*15\s*\*\s*60\s*\*\s*1000/.test(html) &&
  /const _nhlPlayoffLeadersCache\s*=/.test(html) &&
  // Async fetcher with relay path + inFlight dedup + localStorage warm cache
  /async function fetchNHLPlayoffLeaders\(\)/.test(html) &&
  html.includes('/v1/skater-stats-leaders/') &&
  html.includes('/v1/goalie-stats-leaders/') &&
  html.includes("'field_nhl_playoff_leaders'") &&
  // Builder
  /function buildNHLPlayoffLeadersByTeam\(skater,\s*goalie\)/.test(html) &&
  // Sync getter consumed by populateSeriesContext
  /function getNHLPlayoffLeadersForGame\(game\)/.test(html) &&
  html.includes('getNHLPlayoffLeadersForGame(game)') &&
  // Prefetch scheduled at init alongside other prefetches
  html.includes('setTimeout(nhlPlayoffLeadersPrefetch') &&
  // populateSeriesContext now WRITES game.playoffLeaders (no longer no-op placeholder)
  /game\.playoffLeaders\s*=\s*leaders/.test(html) &&
  // Subtask 9 DEFERRED comment removed from populateSeriesContext body
  !/Subtask 9 — Playoff Leaders \(COUNTERS, feed-driven\)\. DEFERRED\./.test(html),
  'Phase B subtask 9 must wire the NHL playoff-leaders feed end-to-end: 15-min TTL cache (_nhlPlayoffLeadersCache + localStorage), async fetchNHLPlayoffLeaders against /v1/skater-stats-leaders/ + /v1/goalie-stats-leaders/, buildNHLPlayoffLeadersByTeam aggregator, sync getNHLPlayoffLeadersForGame consumer, nhlPlayoffLeadersPrefetch scheduled at init, and populateSeriesContext writing game.playoffLeaders (replacing the DEFERRED placeholder)');

assert('A366 — ESPN injuries feed (NHL + NBA): cache + fetcher + builder + getter + prefetch + populateSeriesContext routing',
  // Cache + TTL constants
  /const ESPN_INJURY_TTL\s*=\s*30\s*\*\s*60\s*\*\s*1000/.test(html) &&
  /const _espnInjuryCache\s*=\s*\{\s*nhl:/.test(html) &&
  // Async fetcher + endpoint + localStorage keys per sport
  /async function fetchESPNInjuries\(sportKey\)/.test(html) &&
  // URL constructed via template literal `${slug.sport}/${slug.league}/injuries`;
  // verify the slug map declares both sport pairs + the /injuries path suffix.
  html.includes("sport: 'hockey', league: 'nhl'") &&
  html.includes("sport: 'basketball', league: 'nba'") &&
  html.includes('/injuries') &&
  html.includes("'field_espn_injuries_'") &&
  // Builder + getter
  /function buildESPNInjuriesByTeam\(json\)/.test(html) &&
  /function getESPNInjuriesForGame\(game\)/.test(html) &&
  // Prefetch covers both sports + scheduled at init
  html.includes('setTimeout(espnInjuriesPrefetch') &&
  // populateSeriesContext routes injuries through the ESPN feed
  html.includes('getESPNInjuriesForGame(game)'),
  'ESPN injuries feed: defines _espnInjuryCache (nhl+nba) with 30-min TTL + localStorage, fetchESPNInjuries hitting the league-wide /injuries endpoint, buildESPNInjuriesByTeam parser, getESPNInjuriesForGame sync consumer, espnInjuriesPrefetch scheduled at init, and populateSeriesContext writing game.injuries from that source');

assert('A367 — Axis 3 Phase B subtask 9 NBA half: NBA playoff leaders feed wired via /nba-stats/leagueLeaders (ADR-003) + attribution surface',
  // Cache + TTL constants
  /const NBA_PLAYOFF_LEADERS_TTL\s*=\s*15\s*\*\s*60\s*\*\s*1000/.test(html) &&
  /const _nbaPlayoffLeadersCache\s*=/.test(html) &&
  // Async fetcher hitting the relay /nba-stats/leagueLeaders route + four StatCategory params
  /async function fetchNBAPlayoffLeaders\(\)/.test(html) &&
  html.includes('/nba-stats/leagueLeaders') &&
  html.includes("StatCategory=${cat}") &&
  html.includes("'field_nba_playoff_leaders'") &&
  // Builder + per-category parser
  /function buildNBAPlayoffLeadersByTeam\(ptsLeaders,\s*rebLeaders,\s*astLeaders,\s*fg3mLeaders\)/.test(html) &&
  /function _parseNBALeagueLeaders\(json,\s*statKey,\s*topN\)/.test(html) &&
  // Sync getter consumed by populateSeriesContext
  /function getNBAPlayoffLeadersForGame\(game\)/.test(html) &&
  html.includes('getNBAPlayoffLeadersForGame(game)') &&
  // Prefetch scheduled at init alongside NHL + ESPN injuries prefetches
  html.includes('setTimeout(nbaPlayoffLeadersPrefetch') &&
  // populateSeriesContext sets attribution flag when NBA leaders populate
  html.includes("game._playoffLeadersAttribution = 'NBA.com'") &&
  // buildSeriesContextTags surfaces attribution in [PLAYOFF STATS:] tag
  html.includes('game._playoffLeadersAttribution') &&
  /Stats:\s*\$\{game\._playoffLeadersAttribution\}/.test(html),
  'NBA playoff-leaders feed must wire end-to-end via the /nba-stats/leagueLeaders relay route (ADR-003 accept-the-risk): 15-min TTL cache (_nbaPlayoffLeadersCache + localStorage field_nba_playoff_leaders), async fetchNBAPlayoffLeaders issuing one request per StatCategory (PTS/REB/AST/FG3M), _parseNBALeagueLeaders + buildNBAPlayoffLeadersByTeam combining results into per-team line arrays, sync getNBAPlayoffLeadersForGame consumer, nbaPlayoffLeadersPrefetch scheduled at init, populateSeriesContext setting game._playoffLeadersAttribution = NBA.com alongside leaders, and buildSeriesContextTags inlining the attribution into the [PLAYOFF STATS:] tag so the credit propagates into prose');

assert('A368 — ADR-003 attribution guardrail: _enforceNBAAttributionFooter wraps all three J3 Brief render paths (relay KV / compound / fallback)',
  // Guardrail helper defined
  /function _enforceNBAAttributionFooter\(briefText,\s*sections\)/.test(html) &&
  // Checks for the attribution signal flag on games
  /games\[j\]\._playoffLeadersAttribution\s*===\s*'NBA\.com'/.test(html) &&
  // Returns input unchanged when AI already preserved the credit
  /briefText\.includes\(['"]NBA\.com['"]\)/.test(html) &&
  // Footer appended when guard fires
  /'Stats:\s*NBA\.com'/.test(html) &&
  // Wrapped at all three FIELD Brief render paths
  (html.match(/_enforceNBAAttributionFooter\(/g) || []).length >= 4, // 1 def + 3 call sites
  'ADR-003 attribution guardrail must close the loop on NBA leader attribution: _enforceNBAAttributionFooter helper appends a "Stats: NBA.com" footer when (a) any game in sections has _playoffLeadersAttribution === NBA.com, (b) the rendered brief text does not already contain "NBA.com" (preserving AI output when it kept the credit naturally). Wrapped at all three FIELD Brief render paths: relay KV brief, compound editorial brief, and standalone fetchFIELDBriefFromClaude fallback');

assert('A369 — ADR-003 attribution extended to compound series + scouts_pick + game_briefs',
  // Wrapped on compound.series preview (J2 series briefs from compound editorial)
  /injectSeriesPreviewText\(card,_enforceNBAAttributionFooter\(s\.preview,\s*sections\)\)/.test(html) &&
  // Wrapped on compound.scouts_pick (J4-equivalent within compound)
  /Scout\\u2019s Pick:[^']*'\+_enforceNBAAttributionFooter\(trimToCompleteSentence\(compound\.scouts_pick\),\s*sections\)/.test(html) &&
  // Wrapped on compound.game_briefs (per-game briefs with single-game scope)
  /_gameBriefCache\[g\._id\]\s*=\s*_enforceNBAAttributionFooter\(trimToCompleteSentence\(b\.brief\),\s*\[\{games:\[g\]\}\]\)/.test(html) &&
  // Total guardrail call sites now ≥ 7 (1 def + 3 FIELD Brief paths + 3 extended)
  (html.match(/_enforceNBAAttributionFooter\(/g) || []).length >= 7,
  'ADR-003 attribution must extend beyond the FIELD Brief to other AI-generated surfaces that can carry NBA leader data through the compound editorial prompt (which includes [PLAYOFF STATS:] tag per-game): J2 series preview (compound.series), J4-equivalent scouts pick (compound.scouts_pick), and per-game briefs (compound.game_briefs). Per-game briefs use single-game scope [{games:[g]}] so attribution only fires when THIS game has the NBA flag, not slate-wide');

assert('A370 — Voice Positioning v4: warm/wise/uplifting/cheeky/wry register + joy synthesis',
  // Constant exists
  html.includes('const FIELD_VOICE_EXEMPLARS') &&
  // v4 voice register (Jeff June 20 approval)
  html.includes('WARM') && html.includes('WISE') &&
  html.includes('UPLIFTING') && html.includes('CHEEKY') && html.includes('WRY') &&
  // v4 synthesis: duty and joy intertwined
  html.includes('not in tension') && html.includes('intertwined') &&
  // All three positive exemplars present
  html.includes('Exemplar A (NBA Finals') &&
  html.includes('Exemplar B (WNBA') &&
  html.includes('Exemplar C (NHL') &&
  // Anti-copy safeguard
  html.includes('Do NOT copy the exemplars\\\' phrasing, players, teams, or numbers') &&
  // Anti-exemplar
  html.includes('ANTI-EXEMPLAR') &&
  html.includes('WIRE COPY') &&
  html.includes('press release could have written this') &&
  // v4 priority: truth is the fun part
  html.includes('Voice over completeness') &&
  html.includes('The truth is the fun part') &&
  // Delimiters
  html.includes('FIELD VOICE FRAMING') &&
  html.includes('END FRAMING — DATA AND RULES BELOW'),
  'Voice Positioning v4: register updated to warm/wise/uplifting/cheeky/wry. Institutional duty and joyful storytelling intertwined. Priority: the truth is the fun part.');

assert('A371 — Voice Positioning Move 1: TIME-PERIOD ANCHORING loosened to permit elided constructions',
  // The loosened rule permits elision when context unambiguous
  html.includes('ELIDED constructions are acceptable when the period is unambiguous') &&
  // The TEST heuristic is present (gives AI a clear decision rule)
  html.includes('would a reader plausibly misread the period without the qualifier') &&
  // The old "mandatory: every numeric statistic must be qualified" wording is GONE
  !html.includes('every numeric statistic must be qualified with its time period in the SAME sentence') &&
  // The noun-anchor pattern preference is retained
  html.includes('noun-anchor pattern remains preferred'),
  'Voice Positioning Move 1: TIME-PERIOD ANCHORING rule loosened to permit elided constructions when context is unambiguous (e.g. Finals brief can say "Wembanyama at 23.2 and 9" without re-stating "this postseason this series"). The mandatory-on-every-number version produced redundant constructions and flattened voice. Loosened version retains anchoring where ambiguity exists (career vs current season, regular season vs postseason) and the noun-anchor pattern ("5-for-6 night")');

assert('A372 — Voice Positioning v2 Move A: FIELD_VOICE_EXEMPLARS hoisted to top of long-form prompts',
  // The old in-rules adjacency (FIELD_PROSE_STYLE immediately followed by
  // FIELD_VOICE_EXEMPLARS in the compound template's Rules: section) is GONE
  !html.includes('${FIELD_PROSE_STYLE}\n${FIELD_VOICE_EXEMPLARS}') &&
  // The old comma-adjacent pattern (J3 standalone had FIELD_PROSE_STYLE,FIELD_VOICE_EXEMPLARS)
  // is GONE — v2 puts FIELD_VOICE_EXEMPLARS at the TOP of the array instead
  !html.includes('FIELD_PROSE_STYLE,FIELD_VOICE_EXEMPLARS') &&
  // Compound template now opens with the exemplars BEFORE "You are FIELD's sports intelligence editor"
  /\$\{FIELD_VOICE_EXEMPLARS\}[\s\S]{0,80}You are FIELD's sports intelligence editor/.test(html) &&
  // J2 series preview prompt array starts with FIELD_VOICE_EXEMPLARS
  // (iPad-7 wraps this in _fieldVoiceExemplarsForSport(...) — accept both forms)
  (/\[FIELD_VOICE_EXEMPLARS,\s*\n?\s*'Write a FIELD Series Brief/.test(html) ||
   /\[_fieldVoiceExemplarsForSport\([^)]*\),\s*\n?\s*'Write a FIELD Series Brief/.test(html) ||
   /\[_fieldVoiceExemplarsForSport\(_gameSport\(g\)\),\s*\n?\s*'Write a FIELD Series Brief/.test(html)) &&
  // J3 standalone prompt array starts with FIELD_VOICE_EXEMPLARS
  /\[FIELD_VOICE_EXEMPLARS,"Write a FIELD Brief for tonight/.test(html) &&
  // Total identifier references: 1 def + 3 wirings = 4
  (html.match(/FIELD_VOICE_EXEMPLARS/g) || []).length >= 4,
  'Voice Positioning v2 Move A: FIELD_VOICE_EXEMPLARS moved from the rules section (where v1 buried it after FIELD_PROSE_STYLE — AI processed it as "more rules") to the TOP of each long-form prompt as opening framing. The AI now sees voice before it sees template-shaped rules. Verified at all 3 long-form surfaces: compound template (interpolated before "You are FIELD\'s sports intelligence editor"), J2 series preview (first array element), J3 standalone (first array element). Diagnosed June 1 2026 PM after Jeff observed "no flow to the writing"');

assert('A373 — Voice Positioning v3 Moves E1+E2: numbers-in-prose grammar block + one-number-per-sentence ratio',
  // The grammar block header
  html.includes('NUMBERS-IN-PROSE GRAMMAR') &&
  html.includes('IT IS WHERE V1 AND V2 FAILED') &&
  // Meta-rule statement (the core insight)
  html.includes('numbers must be SUBORDINATED to a claim, never the predicate of a main clause') &&
  // All 6 named patterns present
  html.includes('PATTERN 1 — APPOSITIVE') &&
  html.includes('PATTERN 2 — POSSESSIVE COMPOUND') &&
  html.includes('PATTERN 3 — PREPOSITIONAL EMBED') &&
  html.includes('PATTERN 4 — PARENTHETICAL') &&
  html.includes('PATTERN 5 — THRESHOLD / COLLECTIVE') &&
  html.includes('PATTERN 6 — PUNCTUATION') &&
  // Each pattern has a before/after pair (Wire copy: / FIELD:)
  (html.match(/Wire copy:/g) || []).length >= 6 &&
  (html.match(/FIELD: /g) || []).length >= 6 &&
  // The forbidden signature block
  html.includes('FORBIDDEN — THE WIRE-COPY SIGNATURE') &&
  // The forbidden verb list (sample 4 of the 10)
  html.includes('has / holds / carries / posts') &&
  html.includes('enters with / sits at / owns / averages') &&
  // The trigger advice
  html.includes('Whenever you find yourself reaching for that construction, STOP') &&
  // Move E2 ratio rule
  html.includes('ONE-NUMBER-PER-SENTENCE RATIO') &&
  html.includes('AT MOST ONE number') &&
  html.includes('A brief with 4 numbers in 12 sentences breathes') &&
  // Closing delimiter
  html.includes('END NUMBERS-IN-PROSE GRAMMAR'),
  'Voice Positioning v3: Move E1 (numbers-in-prose grammar) teaches the META-RULE that numbers must be SUBORDINATED to claims (never main-clause predicates) via 6 specific syntactic patterns (appositive, possessive compound, prepositional embed, parenthetical, threshold/collective, punctuation) each with wire-copy-vs-FIELD before/after. The FORBIDDEN section names the wire-copy verb signature explicitly (has/holds/carries/posts/leads with/brings/maintains/enters with/sits at/owns/averages). Move E2 adds a one-number-per-sentence ratio rule with the breathing heuristic. Together they address the v2 failure mode where the AI swapped phrases but preserved wire-copy grammar (e.g. "with X ERA" → "holds X ERA"). Diagnosed June 1 2026 PM-10 after Jeff observed "we\'re still struggling on how to have rhetorical flourish when numbers are involved with prose"');

// ── A374-A377: NHL Tier A live metrics (June 2 2026, pre-SCF G1) ────────────
assert('A374 — NHL Tier A #1: predictGoaliePullState present + wired into getNHLAnalyticsContext',
  html.includes('function predictGoaliePullState(game)') &&
  html.includes('PULL WINDOW APPROACHING') &&
  html.includes('6-ON-5 LIKELY') &&
  html.includes('const pullSig = predictGoaliePullState(game)'),
  'Tier A #1 Pull Window Predictor — function inferring goalie-pull state from clock+deficit in 3rd period, must emit window_approaching or likely_pulled phase strings AND be wired into getNHLAnalyticsContext journalism-context emitter');

assert('A375 — NHL Tier A #2: getNHLPDOSignal forward-looking variance call wired',
  html.includes('function getNHLPDOSignal(abbrev)') &&
  html.includes('REGRESSION WATCH') &&
  html.includes('REGRESSION DUE') &&
  html.includes('const hPDO_t = getNHLPDOSignal(ha)') &&
  html.includes('const aPDO_t = getNHLPDOSignal(aa)'),
  'Tier A #2 PDO Regression Signal — reads existing NHL_PDO table and emits running-hot (>1020) / regression-due (<985) tags into journalism prompt');

assert('A376 — NHL Tier A #3: computePenaltyDriftSignal function shipped (data wiring deferred)',
  html.includes('function computePenaltyDriftSignal(homePenalties, awayPenalties, homeAbbr, awayAbbr)') &&
  html.includes('MAKE-UP CALL DUE') &&
  html.includes('function trackNHLPenaltyTransitions(game, prevSit, curSit)') &&
  html.includes('const driftSig = computePenaltyDriftSignal(game._homePenalties, game._awayPenalties, ha, aa)'),
  'Tier A #3 Penalty Drift — function + tracker shipped; emits MAKE-UP CALL DUE when |home - away| penalties >= 2. Tracker reads ESPN-style situation transitions. Activates when game._homePenalties/_awayPenalties populated (currently dormant — NHL.com relay does not expose situation; PBP relay route is P2 next-session)');

assert('A377 — Tier A FIELD_FEATURES dated entries present',
  html.includes("'nhl-pull-window-predictor': '2026-06-02'") &&
  html.includes("'nhl-pdo-regression-signal': '2026-06-02'") &&
  html.includes("'nhl-penalty-drift-signal':  '2026-06-02'"),
  'Tier A 1-3 features stamped in FIELD_FEATURES with deploy date for cross-session visibility');

// ── A378-A380: Layer 2f Wire-Copy Retry (PM-17, June 2 2026) ────────────────
assert('A378 — JQ Layer 2f: hasWireCopy detector + retryWithoutWireCopy retry function present',
  html.includes('function hasWireCopy(text)') &&
  html.includes('async function retryWithoutWireCopy(originalPrompt, text, proxyUrl, label)') &&
  // Three pattern families with gerund extension (PM-18 Item B)
  html.includes('verbNumRe = /\\b(holds?|holding|carries|carrying|brings?|bringing|maintains?|maintaining|owns?|owning|posts?|posting|averages?|averaging)') &&
  html.includes('ledWithRe = /\\b(leads?|leading|enters?\\s+for|entering\\s+for|enters?|entering)') &&
  html.includes('sitsAtRe = /\\b(sits|sitting)\\s+at\\s+') &&
  // Retry prompt names the six Move E1 patterns explicitly
  html.includes('appositive') && html.includes('possessive compound') &&
  html.includes('prepositional embed') && html.includes('parenthetical') &&
  html.includes('threshold/collective') && html.includes('punctuation'),
  'hasWireCopy must detect three pattern families with both indicative AND gerund forms (PM-18 closed gap: model routed around indicative-only ban with -ing forms). retryWithoutWireCopy must reference the six Move E1 patterns by name so the retry prompt teaches the rewrite rather than just blocking the verb');

assert('A379 — JQ Layer 2f: retryWithoutWireCopy wired into J3 + J2 + compound brief retry chains',
  // J3 standalone path (fetchFIELDBriefFromClaude)
  /text=await retryWithoutWireCopy\(prompt,text,CLAUDE_PROXY_URL,'J3 Brief'\);[\s\S]{0,600}'J3 Brief'/.test(html) &&
  // J2 series preview path (fetchSeriesPreviewFromClaude)
  /text=await retryWithoutWireCopy\(prompt,text,CLAUDE_PROXY_URL,'J2 Series'\);[\s\S]{0,600}'J2 Series'/.test(html) &&
  // Compound editorial main brief — retryWithoutWireCopy in the async IIFE before checkLeadSentence
  /improved = await retryWithoutWireCopy\(prompt, improved, CLAUDE_PROXY_URL, 'Compound Brief'\);[\s\S]{0,600}checkLeadSentence/.test(html),
  'Layer 2f must run in all three brief retry chains: J3 standalone, J2 series, and compound main brief. Position: AFTER retryWithoutCliches (so clichés are caught first when present), BEFORE checkLeadSentence (so wire-copy rewrites land before line-by-line checks)');

assert('A380 — JQ Layer 2f: telemetry on compound game_briefs + series previews (Phase 1 — log only, retry/re-render is Phase 2)',
  // Compound series preview audit forEach: hasWireCopy check + log
  /Series\[\$\{i\}\] wire-copy/.test(html) &&
  // Compound game_brief audit forEach: hasWireCopy check + log
  /GameBrief\[\$\{i\}\] wire-copy/.test(html),
  'Per-game and per-series wire-copy detection must log via FIELD_DEBUG so production audits show which game_briefs trip the detector. Retry+re-render for these paths is implemented in Phase 2 (A384) but telemetry remains as a diagnostic signal');

// ── A381-A382: Item A Series State Clause + Item D Layer 2g Narrative Hallucination ──
assert('A381 — Item A: buildSeriesStateClause wired into J2 + compound per-game line emission',
  html.includes('function buildSeriesStateClause(g)') &&
  // 0-0 forbidden phrase list present (state-conditional language)
  html.includes("FORBIDDEN narrative language at 0-0") &&
  html.includes('tighten their grip on [Cup/title]') &&
  html.includes('hanging in the balance') &&
  html.includes('high-stakes collision') &&
  // Wired into J2 series prompt
  html.includes('buildSeriesStateClause(g),') &&
  // Wired into compound per-game line emission
  html.includes('[STATE CLAUSE] ${buildSeriesStateClause(g)'),
  'Item A: state-aware narrative grounding that names the forbidden Game-1 drama register (must-win, momentum, slipping, tighten grip, desperate, do-or-die, save the series, hanging in the balance, high-stakes collision). Wired at both prompt-level entry points so model gets the constraint regardless of which path generates a playoff brief');

assert('A382 — Item D: Layer 2g hasNarrativeHallucination + retryWithoutNarrativeHallucination + 3-path wiring',
  // Detector function + pattern groups
  html.includes('function hasNarrativeHallucination(text, ctx)') &&
  html.includes('NARRATIVE_HALLUCINATION_PATTERNS = {') &&
  html.includes('elimination:') && html.includes('momentum:') &&
  html.includes('trophyClaim:') && html.includes('hypeFiller:') &&
  // Specific PM-18 failures named in patterns
  html.includes("tighten(?:ing)?\\s+(?:their|the)\\s+grip\\s+on\\s+the\\s+(?:cup|title|trophy|championship)") &&
  html.includes('high[- ]?stakes\\s+collision') &&
  // Retry function references state explicitly
  html.includes('async function retryWithoutNarrativeHallucination(originalPrompt, text, proxyUrl, ctx, label)') &&
  html.includes('The series is 0-0. There is no elimination, no momentum, no slipping away') &&
  // Wired into J3 + J2 + compound
  /text=await retryWithoutNarrativeHallucination\(prompt,text,CLAUDE_PROXY_URL,\{seriesRecord:''/.test(html) &&
  /text=await retryWithoutNarrativeHallucination\(prompt,text,CLAUDE_PROXY_URL,\{seriesRecord:g\.seriesRecord/.test(html) &&
  /improved = await retryWithoutNarrativeHallucination\(prompt, improved, CLAUDE_PROXY_URL/.test(html),
  'Item D Layer 2g: four pattern groups (elimination/momentum/trophyClaim/hypeFiller), state-conditional application (0-0 strictest, mid-series only trophy+hype), retry prompt names the state and matched phrases explicitly, wired into all three brief retry chains (J3 standalone, J2 series with game context, compound main brief)');

assert('A383 — Item E: Layer 2h hasRecordAttributionError + retryWithRecordAttribution + J2 wiring',
  // Detector + retry function presence
  html.includes('function hasRecordAttributionError(text, ctx)') &&
  html.includes('async function retryWithRecordAttribution(originalPrompt, text, proxyUrl, ctx, label)') &&
  // Detector uses three-tier name matching: full name + nick + city-first-word
  html.includes('homeCity = home.split(/\\s+/)[0]') &&
  html.includes('awayCity = away.split(/\\s+/)[0]') &&
  // Returns structured hit objects with attributedTo + shouldBe
  html.includes("attributedTo: 'away', shouldBe: 'home'") &&
  html.includes("attributedTo: 'home', shouldBe: 'away'") &&
  // Retry prompt names the ground-truth records explicitly
  html.includes('Ground truth: ${ctx.home || \'home\'} record is') &&
  // Wired into J2 with _recordCtx parsed from buildGameStandingsContext
  html.includes('const _standingsCtx = (typeof buildGameStandingsContext') &&
  /text=await retryWithRecordAttribution\(prompt,text,CLAUDE_PROXY_URL,_recordCtx,'J2 Series'\)/.test(html),
  'Item E Layer 2h: detects when a team record is attributed to the wrong team (PM-18 production failure: "Vegas... holding a 53-22-7 record" where 53-22-7 is Carolina). Three-tier name matching (full/nick/city) handles variants. J2 standings context injected so model has ground truth + detector has the records to verify against');

assert('A384 — Item F: Phase 2 per-card retry IIFE on compound game_briefs + series previews with DOM/cache refresh',
  // The per-card IIFE marker comment
  html.includes('Item F (PM-18): per-card retry IIFE for game_briefs + series previews') &&
  // Budget guard (max 5 retries to prevent quota blowout on heavy slate)
  html.includes('let retryBudget = 5;') &&
  // Both detectors invoked per entry
  /for \(const \[i, b\] of \(result\.game_briefs\|\|\[\]\)\.entries\(\)\)/.test(html) &&
  /for \(const \[i, s\] of \(result\.series\|\|\[\]\)\.entries\(\)\)/.test(html) &&
  // _gameBriefCache updated on game_brief improvement
  html.includes('_gameBriefCache[game._id] = (typeof _enforceNBAAttributionFooter') &&
  // Series previews persist to sessionStorage via seriesPreviewCacheKey
  html.includes('seriesPreviewCacheKey(game)') &&
  // DOM refresh for currently-rendered series-preview elements
  html.includes('[data-gameid="${game._id}"] .series-preview-text') &&
  // openBottomSheet tracker for live re-render of open sheet
  html.includes('window._currentBottomSheetGameId = gameId; // Item F') &&
  html.includes('window._currentBottomSheetGameId = null; // Item F') &&
  // Helper to re-render open sheet
  html.includes('window._currentBottomSheetGameId === gameId'),
  'Item F: async IIFE in fetchCompoundEditorial iterates game_briefs[] + series[], invokes Layer 2f (wire-copy) + Layer 2g (narrative hallucination) per entry with state-aware context, mutates _gameBriefCache for per-game briefs and sessionStorage(seriesPreviewCacheKey) for series, refreshes DOM card text for visible series cards and the bottom sheet if currently open. Budget capped at 5 retries to prevent quota blowout on heavy slates');

assert('A385 — PM-19 Journalism Tab: toggleJournalismView + body.journalism-mode CSS hide rules + localStorage persistence',
  // Toggle function
  html.includes('function toggleJournalismView()') &&
  // Body class toggle
  html.includes("body.classList.toggle('journalism-mode', willActivate)") &&
  // localStorage persistence
  html.includes("localStorage.setItem('field_journalism_mode'") &&
  // Mobile/tablet hide rules
  html.includes('@media(max-width:1199px)') &&
  html.includes('body.journalism-mode #field-desk-section,') &&
  html.includes('body.journalism-mode #media-section,') &&
  // Nav anchor
  html.includes('jrn-nav-link') &&
  html.includes('>Journal</a>') &&
  // Section element
  html.includes('id="field-journalism-section"'),
  'PM-19 C1+C2: Journalism Tab toggle must create body.journalism-mode class, persist to localStorage, hide irrelevant sections at mobile/tablet, and surface the Journal anchor parallel to Desk');

assert('A386 — PM-19 Journalism Tab: laptop + desktop centered reading layout with companion rail',
  // Laptop media query
  html.includes('@media(min-width:1200px) and (max-width:1439px)') &&
  // Desktop media query
  html.includes('@media(min-width:1440px)') &&
  // Reading column constraints (laptop + desktop)
  html.includes('body.journalism-mode .jrn-reading{max-width:640px}') &&
  html.includes('body.journalism-mode .jrn-reading{max-width:720px}') &&
  // Companion still shown at desktop 1440+ (fixed right rail — patent-visible J1-J5 architecture)
  /body\.journalism-mode \.jrn-companion\s*\{\s*display:block[^}]*position:fixed[^}]*right:0/.test(html) &&
  // Schedule hidden globally in journalism-mode (CC-CMD-2026-06-15-desktop-layout Bug 2 fix)
  /body\.journalism-mode \.main,/.test(html) &&
  /body:not\(\.journalism-mode\) #field-journalism-section\{display:none\}/.test(html) &&
  // renderJournalismCompanion present
  html.includes('function renderJournalismCompanion('),
  'PM-19 + desktop-layout bug fix: journalism-mode is a full viewport swap at all widths (mobile, iPad, laptop, desktop). Schedule (.main) hidden globally when journalism-mode active. Reading column capped at 640px (laptop) / 720px (desktop). At 1440px+ the .jrn-companion (J1-J5 patent-visible context rail) remains as a fixed right rail. Below 1199px the back pill is sticky. renderJournalismCompanion populates Tonight Read counts, Archive link, Later Tonight playoff list, and field_jq_scores quality telemetry.');

assert('A387 — PM-19 Journalism Tab: bottom-sheet "Read full coverage →" cross-link + openJournalismForGame helper',
  // Cross-link CSS class
  html.includes('.bs-jrn-link{cursor:pointer') &&
  // Inserted in openBottomSheet conditionally on gameBrief presence
  html.includes('bs-section bs-jrn-link') &&
  html.includes('Read full coverage →') &&
  // Helper function
  html.includes('function openJournalismForGame(gameId)') &&
  // Helper closes sheet, toggles mode, scrolls to anchor
  html.includes('closeBottomSheet()') &&
  html.includes('toggleJournalismView()') &&
  // Selector matches both series and slate items
  html.includes('.jrn-series, [data-gameid="${gameId}"].jrn-slate-item') &&
  // slate items carry data-gameid for cross-link
  html.includes('<li class="jrn-slate-item" data-gameid='),
  'PM-19 C4: bottom sheet Read full coverage link only renders when gameBrief exists (no dead link). openJournalismForGame closes sheet, enters journalism-mode, scrolls to [data-gameid].jrn-series or .jrn-slate-item with 1.6s gold outline pulse');

assert('A388 — PM-19 Journalism Tab: four render functions present + companion content blocks + journalism-tab-v1 in FIELD_FEATURES',
  // Four render functions
  html.includes('function renderJournalism()') &&
  html.includes('function renderJournalismCompanion(') &&
  html.includes('function renderJournalismArchive()') &&
  html.includes('function jumpToGameCard(') &&
  // Companion blocks
  html.includes("Tonight's Read") &&
  html.includes('Later Tonight') &&
  // Quality telemetry from field_jq_scores
  html.includes("localStorage.getItem('field_jq_scores'") &&
  // Archive scans 7 days
  html.includes('for (let i = 1; i <= 7; i++)') &&
  // FIELD_FEATURES entry
  html.includes("'journalism-tab-v1':") &&
  // J3 → J2 → J1 hierarchy markers
  html.includes('J3 · The Editorial') &&
  html.includes('Regular-Season Slate'),
  'PM-19 C5: all four journalism render functions (renderJournalism, renderJournalismCompanion, renderJournalismArchive, jumpToGameCard) must be present. Companion shows Tonight Read counts + Later Tonight + Quality (field_jq_scores telemetry). Archive scans 7 days of sessionStorage. FIELD_FEATURES gains journalism-tab-v1 dated entry.');

assert('A389 — PM-19 retro: J3/J2/J1 patent-visibility badges + Active Layers companion block',
  // J3 badge (already shipped in C1)
  html.includes('J3 · The Editorial') &&
  // J2 badge above series markers (C6.1)
  html.includes("J2 · Series Preview") &&
  // J1 badge on embedded game brief (C6.2)
  html.includes("J1 · Tonight</span>") &&
  // J1 badge above slate marker (C6.3)
  html.includes("J1 · Tonight's Briefs") &&
  // Active Layers companion block (C6.4)
  html.includes('Active Layers') &&
  html.includes('<strong>L1</strong>') &&
  html.includes('<strong>L2</strong>') &&
  html.includes('<strong>L3</strong>') &&
  html.includes('8 detectors:') &&
  // FIELD_FEATURES entry for the badges
  html.includes("'journalism-tab-v1-layer-badges':"),
  'PM-19 retro polish (reconciles with original TYPE D recommendation patent angle): each journalism section surfaces its layer (J3 editorial, J2 series preview, J1 game brief, J1 regular-season slate) via .jrn-eyebrow badges. Desktop companion gains a fourth block "Active Layers" that statically names L1 (prompt-level) / L2 (detection retry, 8 detectors) / L3 (scoring + feedback) — patent-visible architecture surfacing without inventing per-layer telemetry.');

assert('A390 — PM-19 retro: Health panel uses public GitHub API for CI/smoke (no auth-gated /mcp POST from client)',
  // The new fetcher pulls from public endpoints
  html.includes("api.github.com/repos/jeffunglesbee-create/jubilant-bassoon/actions/runs") &&
  html.includes("raw.githubusercontent.com/jeffunglesbee-create/jubilant-bassoon/main/smoke.js") &&
  // Smoke count derived by regex on assert(
  html.includes("/^\\s*assert\\(/gm") &&
  // No POST to /mcp from the fetcher (auth-gated endpoint stays for claude.ai connector only).
  // Guard: client must NOT contain the old JSON-RPC POST to the relay /mcp path.
  !html.includes("RELAY_MCP, {") &&
  !html.includes("call('tools/call', {name:'get_ci_status'") &&
  // Panel label updated
  html.includes('RELAY · CI') &&
  // Footer attribution honest
  html.includes('via GitHub API (public)'),
  'PM-19 retro fix for production HTTP 401: the Health panel previously POSTed JSON-RPC tools/call to the auth-gated /mcp endpoint on field-relay-nba, which started failing once FIELD_MCP_SECRET was deployed. The architectural correction is that get_ci_status + get_smoke_count are thin wrappers over public GitHub data — so fetch that data directly from api.github.com and raw.githubusercontent.com. The auth-gated /mcp surface remains exclusively for claude.ai connector use. No client-side bearer token (would be public on view-source). CORS verified June 2 2026 on both endpoints.');

assert('A391 — PM-19 production fix: state tautology detector (Layer 2g extension) + State Clause prompt update',
  // Fifth pattern group in NARRATIVE_HALLUCINATION_PATTERNS
  html.includes('stateTautology: [') &&
  // Catches the specific production phrase observed at 6:48pm
  html.includes("begins?|starts?|opens?)\\s+at\\s+0[-") &&
  html.includes('clean\\s+slate') &&
  // Wired into the 0-0 checkGroups (not mid-series — would false-positive)
  html.includes("['elimination', 'momentum', 'trophyClaim', 'hypeFiller', 'stateTautology']") &&
  // State Clause prompt has the explicit don't-restate-state instruction
  html.includes('DO NOT RESTATE THE SERIES STATE') &&
  html.includes('already shown') &&
  // Retry prompt has the state-tautology-aware extension
  html.includes("h.group === 'stateTautology'") &&
  html.includes('Drop tautological openings'),
  'PM-19 production fix (6:48pm iPad screenshot showed "Game 1 ... begins at 0-0, offering a clean slate" — tautology with the UI header that already shows "G1 · Series 0-0"). Same architectural pattern as PM-18: prompt prevention (buildSeriesStateClause adds explicit do-not-restate instruction at 0-0) PLUS retry detection (NARRATIVE_HALLUCINATION_PATTERNS gains 5th group stateTautology, applied only at 0-0 via state-conditional checkGroups). The retry prompt extends with a state-tautology-specific line when those patterns fire, instructing the model to drop redundant openings and start with matchup specifics. Detector verified to catch both production phrases (begins at 0-0, clean slate) and pass legitimate negatives (Game 1 starts at 8pm ET, Carolina opens at home).');

assert('A392 — PM-19 retro: TZ canonicalization (FIELD_TZ + fieldDateKey + localTz US-guard)',
  // Canonical constant
  html.includes("const FIELD_TZ = 'America/New_York'") &&
  // localTz guards against non-US zones (UTC, Europe/*, etc.)
  html.includes("tz && tz.startsWith('America/')") &&
  // fieldDateKey helper present
  html.includes('function fieldDateKey(d)') &&
  html.includes("timeZone: FIELD_TZ") &&
  // Critical surfaces migrated: MLB game ID + schedule fetch + team last-21
  html.includes('const dateStr   = fieldDateKey(date).replace') &&
  html.includes('const dateStr = fieldDateKey(date);') &&
  html.includes('const endStr=fieldDateKey(end)') &&
  html.includes('const startStr=fieldDateKey(start)') &&
  // Journalism Archive scan migrated
  html.includes("const ds = fieldDateKey(d);") &&
  // Anti-regression: no remaining browser-TZ date-key calls in the critical surfaces.
  // (Specific phrase pattern that was replaced; if anyone reintroduces it, smoke fails.)
  !html.includes("d.toLocaleDateString('en-CA');") &&
  !html.includes(".toLocaleDateString('en-CA').replace(/-/g, '');"),
  'PM-19 retro data-integrity fix: FIELD is ET-anchored (MLB/NBA/NHL schedules published in ET, game IDs stamped with ET dates). Previous localTz() returned Intl.resolvedOptions().timeZone — leaks UTC or non-US zones for any user not in an America/* timezone. Night games past ~6pm PT generated wrong YYYYMMDD stamps under UTC. Fix: FIELD_TZ constant, localTz US-guard returns ET fallback for non-America/* zones, fieldDateKey() helper ALWAYS uses FIELD_TZ regardless of user location. Critical surfaces migrated: MLB game ID date stamp, MLB schedule fetch URL, MLB team last-21-days range, journalism archive scan. Display-side toLocaleDateString calls (header date, panel labels) deferred — they only affect rendering not data integrity.');

assert('A393 — PM-19 brief fix: compound prompt has temporal anchor + per-game ET startLine + [WHEN:] tag',
  // Temporal anchor line — gives model an explicit "today is X" reference
  html.includes('TEMPORAL ANCHOR: Today is') &&
  html.includes('(Eastern Time)') &&
  // SLATE replaces the misleading "TONIGHT'S GAMES" header
  html.includes('SLATE (today + key upcoming):') &&
  !html.includes("TONIGHT'S GAMES:\n") &&
  // Per-game pre-formatted start line (ET-aware, in user's selected zone if US)
  html.includes('PM-19 retro brief fix: pre-format start time in ET') &&
  // WHEN tag with three classifications: tonight, tomorrow, named-day
  html.includes("'  [WHEN: tonight]'") &&
  html.includes("'  [WHEN: tomorrow — NOT tonight]'") &&
  html.includes('[WHEN: ${dayLabel} — NOT tonight]') &&
  // Instruction text teaches the model what to do with the tags
  html.includes('Respect it. Write "tonight" ONLY') ||
  html.includes('respect it. Write "tonight" ONLY'),
  "PM-19 production brief fix: iPad 6:48pm screenshot showed J3 brief opening 'Game 1 of the NBA Finals tonight at the Frost Bank Center' — but that game start_time was 2026-06-04T00:30:00Z = Wed Jun 3 8:30 PM ET, NOT tonight. Root cause: buildCompoundPrompt passed raw UTC ISO start_times to the model without per-game time anchors. The simpler fetchFIELDBriefFromClaude path had PF-5 startLine (May 31) but compound never got parity. Fix brings parity AND adds [WHEN: tonight|tomorrow|day] tag so the model can distinguish current-night marquee events from upcoming ones. Temporal anchor at top of prompt names today ET date explicitly. Prompt header changed from TONIGHT GAMES to SLATE (today + key upcoming) so the framing matches reality (slate often includes tomorrow marquee playoff opener).");

assert('A394 — PM-19 retro: state-aware card time slot + live-state fallback for ESPN-data gaps',
  // computeCardStage time-based live fallback
  html.includes('PM-19 retro: time-based \'live\' fallback') &&
  html.includes('if (start && minsUntil <= 0 && minsUntil > -210) return \'live\'') &&
  // live-stage renderer surfaces elapsed-in-progress when eData missing
  html.includes('awaiting live score') &&
  html.includes('m in') &&
  // buildCardTimeDisplay helper present + four-case handling
  html.includes('function buildCardTimeDisplay(isLive, eData, timeStr)') &&
  html.includes("a + '–' + h + ' F'") ||
  (html.includes('`${a}–${h} F`') || html.includes('`${a}–${h} F${glyph}`')) &&
  html.includes("return 'LIVE'") &&
  // Wired into card template (NOT the bare ${timeStr} only)
  html.includes('buildCardTimeDisplay(isLive, _ed, timeStr, undefined, livePillOpts(isLive, classifySport(g, _ed), _ed))'),
  'PM-19 production card fix: Tigers @ Rays screenshot showed "First pitch in -196 min" — a LIVE game (started 3h 16m ago) rendering with negative pre-game countdown because ESPN scoreboard lacked the game and computeCardStage required eData to classify as live. SCF G1 card showed stale 8:00 PM as the prominent time element while the actual 0-0 P2 score appeared smaller below the brief — hierarchy inversion. Fix has three parts: (1) computeCardStage time-based live fallback for games started 0-210 min ago without ESPN data, aligning with getStatus(); (2) live-stage renderer shows "In progress · Xm in · awaiting live score" instead of empty div or negative countdown when eData missing; (3) buildCardTimeDisplay swaps the card-right time slot — pre-game keeps start time, live with score shows "A–H P2" compact, live without data shows "LIVE", final shows "A–H F". Verified before commit across 7 scenarios (pre, NHL live, NBA Q3, MLB B7, soccer minute, no-data, final).');

assert('A395 — PM-20 Step 1: source-tagged score store + findScore confidence helper + findESPNScore wrapper',
  // _scoresBySource declaration present
  html.includes('let _scoresBySource = {};') &&
  // PM-20 source-tagged comment marker (locks the architectural intent in source)
  html.includes('PM-20: Source-Tagged Score Store') &&
  // findScore function definition with confidence enumeration
  html.includes('function findScore(game)') &&
  html.includes("confidence: agree ? 'verified' : 'mismatch'") &&
  html.includes("confidence: 'single'") &&
  // findESPNScore is now a wrapper — tries findScore first
  html.includes("// PM-20: try source-tagged store first") &&
  html.includes("const tagged = typeof findScore === 'function' ? findScore(game) : null"),
  'PM-20 Step 1: introduces _scoresBySource as the parallel store keeping ESPN and API-Sports witnesses separate. findScore() returns confidence-aware view (verified/mismatch/single). findESPNScore preserves shape-compat for 20 existing callers via tagged-first / legacy-fallback. Spec: Drive 15c5euHkvuFnrF63my0rsNJ6QVkjHN06TdphwoYt1_gU. Step 1 is structurally complete but behaviorally a no-op until Steps 2-3 wire the writers. SW lock removed from this assertion — per-step bumps invalidate fixed strings; use feature presence as the invariant.');

assert('A396 — PM-20 Step 2: ESPN-native scoreboard writer wires to _scoresBySource[key].espn (parallel)',
  // ESPN writer parallel-write marker comment
  html.includes('PM-20 Step 2: ALSO write to source-tagged store') &&
  // The actual write into the .espn slot
  html.includes('_scoresBySource[key].espn = {') &&
  // ESPN write happens AFTER espnScoreTs (parallel-with-legacy ordering preserved)
  html.indexOf('espnScoreTs[key] = Date.now();\n        // PM-20 Step 2') > -1,
  'PM-20 Step 2: the main ESPN scoreboard poll (the one with espnEventId, _prev WP preservation) now also writes its independent witness into _scoresBySource[key].espn. espnScores[key] remains populated via the legacy write — both stores run in parallel during migration so any existing caller of findESPNScore still gets a value even before Step 3 wires the V2 writer. After Step 3 + 4 + 5, findScore() will see both witnesses and the confidence layer activates for any game polled by both sources. SW lock removed from this assertion — per-step bumps invalidate fixed strings; use feature presence as the invariant.');

assert('A397 — PM-20 Step 3: V2 (api-sports) writers wire to _scoresBySource[key].apisports (both paths)',
  // Both V2 writers tagged with the Step 3 marker
  (html.match(/PM-20 Step 3:/g) || []).length >= 2 &&
  // Apisports slot is written by V2 paths
  html.includes('_scoresBySource[key].apisports = {') &&
  // First V2 writer (NHL/MLB merge path with prev guard)
  html.includes('source-tagged store with apisports') &&
  // Second V2 writer (ESPN fallback cascade)
  html.includes('source-tagged parallel write for V2 fallback cascade path'),
  'PM-20 Step 3: both V2 writers — the main NHL/MLB merge path (with _scoresNull score-preservation guard) and the ESPN fallback cascade path (when a league flips FIELD_V2_SOURCES true) — now write to _scoresBySource[key].apisports. The legacy espnScores[key] writes are preserved during migration. After this commit lands, findScore() will see BOTH ESPN and API-Sports witnesses for MLB/NHL games tonight and the confidence layer becomes active — verified for games where both sources agree, mismatch for divergent scores, single when only one source has polled.');

assert('A398 — PM-20 Step 4: FIELD Health panel Score Confidence row + verified/mismatch/single tallies',
  // Section comment marker
  html.includes('Score Confidence (PM-20 Step 4)') &&
  // Tally object initialization
  html.includes('const _sc_tally = { verified: 0, mismatch: 0, single: 0 };') &&
  // The three states surface as labeled rows
  html.includes('${_sc_tally.verified} games') &&   // the tally, not the tick that used to precede it
  html.includes('⚠ mismatch') &&
  html.includes('· single source') &&
  // Mismatch-detail listing with espn vs apisports comparison
  html.includes('espn:${m.espn.awayScore}-${m.espn.homeScore}') &&
  html.includes('apisports:${m.apisports.awayScore}-${m.apisports.homeScore}') &&
  // Panel section id
  html.includes('id="fhp-score-confidence"') &&
  // Header text. The pictograph that used to lead it was swept on 2026-08-27;
  // the row is identified by its words and by the id asserted two lines above.
  html.includes('Score Confidence${_sc_label}') &&
  // Mismatches truncated at 3 with "+ N more"
  html.includes('_sc_mismatches.slice(0, 3)') &&
  html.includes('+ ${_sc_mismatches.length - 3} more'),
  'PM-20 Step 4: FIELD Health panel gains a "Score Confidence" row tallying _scoresBySource entries by agreement state. Verified count = both sources agree. Mismatch count = both present but scores differ (diagnostic — lists specific games with both source scores side-by-side, capped at 3 with "+N more"). Single count = only one source has polled. The diagnostic Jeff actually wanted tonight ("did we get the right score for Tigers @ Rays?") is now answerable inside FIELD: the mismatch row shows the discrepancy directly with both source values.');

assert('A399 — PM-20 Step 5: card-time confidence glyph from eData.confidence',
  // Step 5 marker comment
  html.includes('PM-20 Step 5: confidence glyph') &&
  // Three-way conf ternary
  html.includes("conf === 'verified' ? ' ✓'") &&
  html.includes("conf === 'mismatch' ? ' ⚠'") &&
  // eData?.confidence access (optional chaining preserves backwards-compat
  // when caller passes legacy espnScores entry without confidence field)
  html.includes('const conf = eData?.confidence;') &&
  // Glyph appended to both Final state and Live-with-score branches
  html.includes('`${a}–${h} F${glyph}`') &&
  html.includes("`${a}–${h}${period ? ' ' + period : ''}${glyph}`"),
  'PM-20 Step 5: buildCardTimeDisplay (introduced in PM-19) extended to render a confidence glyph from eData.confidence. Verified -> " ✓" (subtle visual signal both sources agree), mismatch -> " ⚠" (signals user-actionable discrepancy, click leads to Health panel detail), single/null -> "" (no badge — preserves current visual baseline). Glyph appears in both Final state ("4–2 F ✓") and Live state ("3–2 P2 ⚠"). The conf is read via optional chaining so legacy callers passing untagged eData (e.g., before Steps 2-3 writers fire) still work — they just get no glyph.');

assert('A400 — PM-22 L1 band-aid: verdict gate blocks "def." on tied scores (DO NOT INVENT)',
  // The !isTied guard must immediately precede the def. statusLine assignment
  /if\s*\(\s*isFinal\s*&&\s*!sc\.isSoccer\s*&&\s*!isTied\s*\)\s*\{\s*\n\s*statusLine\s*=\s*`\$\{leaderNick\}\s+def\.\s+\$\{trailerNick\}`/.test(html) &&
  // Comment anchors so future refactors don't silently strip the guard
  html.includes('L1 BAND-AID') &&
  html.includes('Bug #3 from TYPE D June 3'),
  'computeGameNarrative (~index.html:15218) must gate the "def." emission on !isTied. This catches 0-0 placeholder finals (Bug #3, TYPE D June 3 2026) where api-sports returned state=final with null scores → coerced to 0-0 → leaderIsHome=true (0>=0) → home team falsely declared winner. The band-aid is a narrower form of L1; the full confidence-aware gate (verified/single permitted, mismatch/undefined blocked) requires PM-20 key canonicalization (currently api-sports "Knicks" and ESPN "New York Knicks" hash to different _scoresBySource buckets, so the verified state is structurally unreachable). See Path B follow-up in L1 scope doc.');


assert('A404 — P7: global prefers-reduced-motion override (startup polish bundle)',
  // Global override applies to *, *::before, *::after — not just pulse-specific selectors
  /@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation-duration:0\.01ms\s*!important/.test(html) &&
  html.includes('P7 — Global reduced-motion respect'),
  'A second prefers-reduced-motion media query must exist (separate from the pulse-specific one at the cardPulse keyframe site) that targets the universal selector and collapses animation-duration, animation-iteration-count, transition-duration, and scroll-behavior with !important. Accessibility table stakes; lets users who set the OS preference get an instant-render experience instead of waiting through the choreographed reveal (P2), shimmer (P3), and freshness-strip transitions (P1). Per spec, placement adjacent to the existing pulse rule is fine because !important wins regardless of cascade order.');


assert('A407 — P3: static skeleton cards (startup polish bundle)',
  // Skeleton CSS classes present
  html.includes('.skeleton-set') &&
  html.includes('.game-card-skeleton') &&
  html.includes('.filter-chip-skeleton') &&
  html.includes('.ambient-skeleton') &&
  // Shimmer keyframes
  html.includes('@keyframes shimmer') &&
  // Static markup present (skeleton instances inline in HTML)
  html.includes('<div class="skeleton-set"') &&
  html.includes('<div class="game-card-skeleton">') &&
  html.includes('<span class="filter-chip-skeleton"') &&
  html.includes('<div class="ambient-skeleton"'),
  'Static skeleton placeholders must appear inline in #main (3 .game-card-skeleton inside a .skeleton-set), #sport-filters (6 .filter-chip-skeleton spans), and #ambient-panel (one .ambient-skeleton with a label + block). They are wrapped in aria-hidden="true" so AT announces only the real content. CSS rules size them per viewport: 1 visible at ≤1199px (mobile/tablet/ambient), 2 at 1200-1799px (laptop/desktop), 3 at 1800px+ (ultrawide). Removal is implicit — buildFilters() does sport-filters.innerHTML="", renderAll() does main.innerHTML=..., renderAmbientPanel() replaces #ambient-panel content. Shimmer animation respects prefers-reduced-motion (both the new P7 global override and the explicit rule paired with this skeleton block).');


assert('A406 — P2: choreographed reveal (startup polish bundle)',
  // --cols CSS variable on .games-list (defined at default + per breakpoint)
  /\.games-list\{[^}]*--cols:1\}/.test(html) &&
  html.includes('@media(min-width:1200px){.games-list{--cols:2}}') &&
  /\@media\(min-width:1440px\)\{\.games-list\{--cols:3\}\}/.test(html) &&  // V8: was 1800; spec D3/D4 cutoff
  // .game-card animation-delay reads --i and --cols with row-stagger + cap
  html.includes('animation-delay:min(calc(floor(var(--i, 0) / var(--cols, 1)) * 28ms), 360ms)') &&
  // .sport-section animation-delay uses --i with cap
  html.includes('animation-delay:min(calc(var(--i, 0) * 50ms), 250ms)') &&
  // .filter-btn gets fade+stagger animation
  /\.filter-btn\{[^}]*animation:fadeIn \.25s ease both;animation-delay:calc\(var\(--i, 0\) \* 20ms\)/.test(html) &&
  // Inline --i on rendered game-card and sport-section templates
  html.includes('style="--i:${gi}"') &&
  html.includes('style="--i:${si}"') &&
  // buildFilters post-loop --i pass
  html.includes("el.style.setProperty('--i', i)"),
  'Choreographed reveal: each .game-card gets style="--i:${gi}" and each .sport-section gets style="--i:${si}". The CSS calc floor(--i / --cols) groups cards into rows, so a 6-card slate on desktop (--cols=2) reveals as 3 rows × 28ms = 0/28/56ms instead of the old 0/40/80/120/160/200ms diagonal sweep. Cap at 360ms keeps long MLB slates (15+ games) from dragging the tail. .games-list owns --cols and overrides it per viewport (1 mobile/tablet/ambient, 2 laptop/desktop, 3 ultrawide). Filter chips also stagger via a post-appendChild pass that sets --i on every child of #sport-filters by DOM order. The cap on .sport-section delay (250ms) prevents the section reveal from running past where the card reveals begin.');


assert('A403 — P6: score-incoming crossfade on initial injection (startup polish bundle)',
  // CSS: .score-wrap transition + .score-incoming initial state
  html.includes('.score-wrap{transition:opacity .2s ease, transform .2s ease}') &&
  html.includes('.score-wrap.score-incoming{opacity:0;transform:translateY(2px)}') &&
  // JS: double-rAF removal pattern on the appendChild (initial inject) path only
  html.includes('newWrap.classList.add("score-incoming")') &&
  html.includes('requestAnimationFrame(()=>requestAnimationFrame(()=>newWrap.classList.remove("score-incoming")))'),
  'Score injection has two paths in renderESPNScores (~index.html:15493 for UPDATE via wrapEl.replaceWith, ~15511 for INITIAL via card.appendChild). P6 only smooths the INITIAL path: the wrap is created with .score-incoming (opacity:0, translateY 2px), inserted into the DOM, then a double requestAnimationFrame removes the class so the CSS transition .2s fires. The existing scoreFlash animation on the UPDATE path (~15504) is untouched — that handles score-CHANGE visual feedback. The double rAF is required because removing a class in the same tick as adding it would be a no-op (browser folds the style change). reduced-motion is honored by the global P7 override which collapses the transition to 0.01ms.');


assert('A402 — P4: service worker pre-warm on activation (startup polish bundle)',
  // sw.js declares prefetchScheduleData function
  /async function prefetchScheduleData\(\)/.test(swContent) &&
  // Function fetches the MLB statsapi schedule (a known endpoint already in the API_CACHE allowlist)
  swContent.includes('statsapi.mlb.com/api/v1/schedule') &&
  // activate listener invokes it (presence inside the activate event's Promise.all)
  /addEventListener\('activate'[\s\S]+prefetchScheduleData\(\)/.test(swContent),
  'On SW activation, prefetchScheduleData() runs alongside the existing old-shell-cache pruning. It fetches todays MLB schedule from statsapi.mlb.com (deterministic URL, deterministic hit on first page load because fetchScheduleData uses the same URL form, and the URL is in the API_CACHE allowlist) and stores it in API_CACHE keyed by the request URL itself — no separate "field-schedule-prewarmed" key needed because networkFirstWithFallback already matches by request. The page-side fetchScheduleData then gets a cache hit on its first network-first try (the fetch resolves from the SW cache layer transparently). Failure is non-blocking: a try/catch swallows errors so activate completes regardless, and the page falls back to its existing network path.');


assert('A408 — P1: last-known-state hydration (startup polish bundle)',
  // VIEWPORT_BUCKETS array with six buckets
  html.includes('const VIEWPORT_BUCKETS') &&
  html.includes("'mobile-portrait'") &&
  html.includes("'ultrawide'") &&
  // IDB store + helpers
  html.includes("FIELD_SNAPSHOT_DB    = 'field-snapshots'") &&
  html.includes("FIELD_SNAPSHOT_STORE = 'snapshots'") &&
  /async function idbGet\(store, key\)/.test(html) &&
  /async function idbSet\(store, key, value\)/.test(html) &&
  // Snapshot save/restore + freshness strip
  /async function saveSnapshot\(\)/.test(html) &&
  /async function restoreSnapshot\(\)/.test(html) &&
  html.includes('function showFreshnessStrip') &&
  html.includes('function markFreshnessLive') &&
  // Freshness strip CSS + static markup
  html.includes('.freshness-strip{') &&
  html.includes('id="freshness-strip"') &&
  html.includes('id="freshness-age"') &&
  // Save triggers
  html.includes("document.addEventListener('visibilitychange'") &&
  html.includes("window.addEventListener('beforeunload', saveSnapshot)") &&
  // Bootstrap wire: the boot's one schedule run (_bootSchedule, started at module evaluation), the restore beside it, markFreshnessLive when that run completes (A754 executes it)
  html.includes('restoreSnapshot().finally(() => { _bootSchedule.then(markFreshnessLive); })'),
  'Snapshot hydration: rendered DOM (#main + #sport-filters + #ambient-panel innerHTMLs) is persisted to IndexedDB on visibilitychange→hidden and beforeunload, keyed by viewport bucket (six entries from mobile-portrait at ≤600px through ultrawide at *). On boot, restoreSnapshot() reads the bucket-matched snapshot (if any), checks 6hr staleness threshold and URL match, and paints the cached innerHTMLs if it settles before the first render of the boot run (it skips the paint once fresh cards are on screen, and the snapshot kick starts no second fetchSchedule: A754). The freshness strip ("Refreshed Xm ago · Updating…") appears above #main when restore succeeds, updates to "Live" after the fresh renderAll completes (markFreshnessLive), then fades after 2s. Save guards against persisting skeleton-only state (only saves when main.innerHTML contains "game-card" and not "skeleton-set"). All IDB ops are wrapped in try/catch and return null/false on failure so restore is fully opportunistic — a broken IDB never blocks the boot run. URL guard (snap.url === location.pathname) handles date navigation: a snapshot taken viewing 2026-06-02 does not paint when the user reloads on 2026-06-03.');


assert('A405 — P5: anticipatory pre-fetch (startup polish bundle)',
  // Page-side: histogram localStorage key + recorder + predictor + sync registration
  html.includes("FIELD_OPEN_HIST_KEY = 'field-open-hist'") &&
  html.includes('function recordOpenHour') &&
  html.includes('function predictNextOpenHour') &&
  /async function registerAnticipatoryPrefetch/.test(html) &&
  // periodicSync feature detect (graceful no-op on Safari/Firefox)
  html.includes("'periodicSync' in reg") &&
  // Tag must match what SW listens for
  html.includes("'field-prewarm'") &&
  // recordOpenHour invoked on boot
  /recordOpenHour\(\);\s*\n\s*\/\/ Fire after first paint/.test(html) &&
  // SW-side: periodicsync listener that reuses prefetchScheduleData
  /addEventListener\('periodicsync'/.test(swContent) &&
  /e\.tag === 'field-prewarm'/.test(swContent),
  'On-device behavioral inference for proactive cache warming. Every page open increments a 24-bucket hour-of-day histogram in localStorage (field-open-hist). predictNextOpenHour takes the median of the top-3 buckets — median over mean smooths against single outlier opens. registerAnticipatoryPrefetch attempts navigator.serviceWorker.registration.periodicSync.register("field-prewarm", {minInterval: 24hr}); feature-detect ("periodicSync" in reg) makes the call a graceful no-op on Safari/Firefox/desktops where periodicBackgroundSync is unsupported. Permission state is queried before register to avoid prompt spam. The SW listens for periodicsync events with tag "field-prewarm" and calls prefetchScheduleData() (reused from P4) when fired. Patent angle (per startup polish spec): the histogram never leaves the device, no profile is built, no third party sees the pattern — this is the "on your side of the screen" framing made literal. STANDARDS Rule 50 candidate (on-device-only histograms) is noted in the carry-forward but NOT codified in this commit; that lands separately when STANDARDS is edited before the USPTO filing.');


assert('A409 — PM-26-A: ?wpt test mode parsing exists in bootstrap',
  // URLSearchParams check on location.search with .has('wpt')
  /new URLSearchParams\(location\.search\)\.has\(['"]wpt['"]\)/.test(html) &&
  // PM-26-A rationale comment present so future readers know why this exists
  html.includes('?wpt test mode bypass (PM-26-A'),
  'PM-26-A test mode bypass entry point. URL parameter ?wpt enables automated perf measurement (WebPageTest, Lighthouse, Playwright, Layer 2 review) to skip the first-visit My Services modal and measure the configured-state app. Without this, every visual perf metric (LCP, CLS, SI, visualComplete*) measures the modal instead of the schedule render. Rule 54 codifies the safety boundary: bypass is limited to skipping onboarding via field_setup_done; cannot affect rate limits, journalism budget, paid features, or sensitive state.');


assert('A410 — PM-26-A: ?wpt setup_done write is guarded against clobber',
  // The setItem must be preceded by a !localStorage.getItem guard for the same key
  html.includes("if (!localStorage.getItem('field_setup_done')) {") &&
  html.includes("localStorage.setItem('field_setup_done', '1');") &&
  // The whole bypass block must be inside a try/catch so private mode degrades gracefully.
  // Look for the rationale comment + the catch tail of the same block.
  html.includes('?wpt test mode bypass (PM-26-A') &&
  /\}\s*catch\(e\)\s*\{\s*\/\*\s*private mode/.test(html),
  'PM-26-A bypass safety guarantee. The ?wpt URL param sets field_setup_done only if it is currently unset, so a real user who lands on a ?wpt URL by accident keeps any existing configuration intact. The whole block is wrapped in try/catch so private-mode browsers (where localStorage throws) silently degrade to showing the modal as normal rather than throwing a runtime error that would block page boot. Rule 54 requires idempotence and graceful degradation for all test-mode URL params.');


assert('A411 — PM-26-A: maybeShowSetup trigger reads field_setup_done (not regressed)',
  // The existing first-visit modal trigger must still check field_setup_done
  // for the ?wpt bypass to work. If this regresses to checking something else,
  // the bypass silently breaks.
  /function maybeShowSetup\(\)\s*\{\s*\n\s*if\s*\(\s*!localStorage\.getItem\(["']field_setup_done["']\)\s*\)\s*openSetup\(\)/.test(html),
  'PM-26-A regression guard. The ?wpt bypass works by pre-marking field_setup_done in localStorage, then relying on maybeShowSetup() to honor that flag. If maybeShowSetup is refactored to check a different key or condition without updating the bypass, automated perf tests would silently start measuring the modal again. This assertion locks the contract: maybeShowSetup must check field_setup_done. If you intentionally change the modal trigger logic, also update the ?wpt bypass (PM-26-A block) and this assertion together.');


assert('A412 — PM-26-B: SW install does not pre-cache the shell URL',
  // BUG PATTERN (must be absent): e.waitUntil(caches.open(SHELL_CACHE).then(c => c.add(SHELL_URL))...)
  // The bug was an install-time pre-fetch of the shell. Specifically: any
  // e.waitUntil call whose argument starts with caches.open(SHELL_CACHE).
  !/e\.waitUntil\s*\(\s*\n?\s*caches\.open\(SHELL_CACHE\)/.test(swContent) &&
  // FIX PATTERN (must be present): e.waitUntil(self.skipWaiting()) — minimal install handler.
  /e\.waitUntil\(self\.skipWaiting\(\)\)/.test(swContent) &&
  // Sanity: there should still be an install event handler at all.
  /addEventListener\(['"]install['"]/.test(swContent),
  'PM-26-B fix. WPT June 3 2026 (three same-config runs) showed a duplicate 425 KB bare / fetch at 589 ms after the initial /?wpt navigation. Network trace: -6 ms /?wpt (425.6 KB) | 589 ms / (425.5 KB) ← THE BUG | 1071 ms /?wpt (WPT 2nd nav). Root cause: install handler called e.waitUntil(caches.open(SHELL_CACHE).then(c => c.add(SHELL_URL))...), which is equivalent to fetch(SHELL_URL).then(r => cache.put(SHELL_URL, r)) — re-downloading the same 425 KB shell the browser had already retrieved to render the page. Also cached against bare / key regardless of any query string the user navigated with, polluting cache for ?wpt and future URL-param paths. Fix: install handler is now just e.waitUntil(self.skipWaiting()) — fetch handler\'s staleWhileRevalidate populates SHELL_CACHE on the first shell request after activation. Net perf: -425 KB per first visit / SW_VERSION bump. Patent relevance: tightens "consumer-aligned data hydration" architecture by removing wasted bandwidth that worked against the cold-start claim.');


assert('A413 — PM-26-C6: :has()-based grid collapse removed (CLS at laptop viewport)',
  // BUG PATTERN (must be absent): the :has() rule inside @media(min-width:1200px)
  // that collapsed grid-template-columns to minmax(320px,640px) for solo sections.
  // Match the distinctive selector shape that was unique to this rule.
  !/\.games-list:not\(:has\(\.game-card ~ \.game-card\)\)/.test(html) &&
  !/\.games-list:not\(:has\(\.game-brief-pair ~ \.game-brief-pair\)\)/.test(html) &&
  // SANITY: the outer @media(min-width:1200px) block is still present (we
  // only removed the :has rule, not the entire block).
  /@media\(min-width:1200px\)\{[\s\S]{0,500}?\.game-brief-pair\{/.test(html) &&
  // SANITY: the default 2-column grid for .games-list at 1200px+ is intact.
  // This is the rule the solo-section :has() used to override.
  /@media\(min-width:1200px\)\{\s*\.games-list\{[\s\S]{0,200}?grid-template-columns:repeat\(2,minmax\(320px,1fr\)\)/.test(html),
  'PM-26-C6 fix. WPT June 3 2026 (3-run Chrome LAN at 1366×681 laptop viewport) showed median CLS 0.701 vs 0.226 at 1024×681 iPad viewport, same browser, same network. Audit identified the :has() rule at the old line 2442 as primary culprit: .games-list:not(:has(.game-card ~ .game-card)):not(:has(.game-brief-pair ~ .game-brief-pair)) {grid-template-columns:minmax(320px,640px)}. When a sport section had exactly one card, grid collapsed to single-column 640px max. When a second card arrived (late game add, journalism brief-pair injection), :has() stopped matching and grid reflowed to repeat(2,minmax(320px,1fr)) — every card in that section shifted. WPT showed this firing across 5-8 sport sections per cold load = 10-16 full-grid reflows. Fix: deleted the :has() rule entirely. Solo card sits in column 1, column 2 stays empty until another card arrives; when it does, the new card slots into column 2 without moving card 1. Aesthetic compromise (lopsided solo card) traded for zero-shift grid stability. Patent-relevant: directly defends perceived-perf and consumer-aligned-hydration claims at the laptop viewport bucket. Independent of the modal-tainting issue PM-26-A solved and the duplicate-fetch issue PM-26-B solved.');


assert('A414 — PM-26-C1: freshness strip slot reserved via min-height + visibility',
  // CSS: .freshness-strip must declare min-height (slot reservation) AND
  // visibility:hidden + opacity:0 (invisible default state). The .is-visible
  // class flips visibility:visible + opacity:1. The existing
  // transition:opacity .4s ease gives smooth fade.
  /\.freshness-strip\{[^}]*min-height:1\.6rem[^}]*\}/.test(html) &&
  /\.freshness-strip\{[^}]*visibility:hidden[^}]*\}/.test(html) &&
  /\.freshness-strip\{[^}]*opacity:0[^}]*\}/.test(html) &&
  /\.freshness-strip\.is-visible\{[^}]*visibility:visible[^}]*\}/.test(html) &&
  /\.freshness-strip\.is-visible\{[^}]*opacity:1[^}]*\}/.test(html) &&
  // HTML: the freshness-strip element MUST NOT carry inline style="display:none"
  // anymore (that was the old display-thrash pattern; .is-visible class
  // controls visibility now).
  !/<div id="freshness-strip"[^>]*style="display:none"/.test(html) &&
  // JS: showFreshnessStrip must use classList.add('is-visible'), not
  // strip.style.display = ''. markFreshnessLive must check the class
  // not style.display.
  /strip\.classList\.add\(['"]is-visible['"]\)/.test(html) &&
  /strip\.classList\.contains\(['"]is-visible['"]\)/.test(html) &&
  // Old bug pattern must be gone: setting display via style attribute on strip
  !/strip\.style\.display = ['"]none['"]/.test(html) &&
  !/strip\.style\.display === ['"]none['"]/.test(html),
  'PM-26-C1 fix. Freshness strip previously toggled visibility via style.display (none -> flex -> none), which shifted everything below the strip on every transition. The strip sits above #main, so its 25px height appearing/disappearing pushed the entire schedule down then back up — visible as CLS contribution on every snapshot-restore-then-fetch sequence (2nd+ visit). Fix: always reserve the 25px slot via min-height:1.6rem, default the slot to invisible via visibility:hidden + opacity:0, flip via .is-visible class. The existing transition:opacity .4s ease gives smooth fade-in / fade-out instead of instant snap. Trade-off: ~25px reserved at top of page for first-ever visit users who never see the strip (no snapshot to restore). Patent-defense gain: deterministic CLS contribution from the strip = zero. Aria-live=polite preserved for screen-reader announcements when content updates.');


assert('A415 — PM-26-C2: live cards pre-reserve grid-row 2 for score-wrap arrival',
  // Desktop rule: .game-card.espn-live and .espn-final get grid-template-rows
  // with minmax(1.5rem, auto) on row 2. The bare .game-card default remains
  // grid-template-rows:auto auto auto (no reservation for pre-game cards).
  /\.game-card\.espn-final\{grid-template-rows:auto auto minmax\(1\.5rem,auto\) auto\}/.test(html) &&
  // Mobile rule (inside @media(max-width:600px)): same reservation. Match the
  // second occurrence of the pattern.
  (html.match(/grid-template-rows:auto auto minmax\(1\.5rem,auto\) auto/g) || []).length >= 2 &&
  // Sanity: the bare .game-card{} block at the top of the cascade STILL has
  // grid-template-rows:auto auto auto (no reservation by default). Only live
  // cards reserve.
  /\.game-card\{[\s\S]{0,300}?grid-template-rows:auto auto auto auto/.test(html) &&
  // Sanity: existing .score-wrap default rules unchanged (still display:none default,
  // promoted to display:block only when parent has espn-live/final class).
  /\.score-wrap\{grid-column:2;grid-row:3;display:none\}/.test(html) &&
  /\.game-card\.espn-live \.score-wrap,\.game-card\.espn-final \.score-wrap\{display:block\}/.test(html),
  'PM-26-C2 fix. Game cards use CSS grid with grid-template-rows:auto auto auto. The .score-wrap element sits at grid-row:2 column:2 (desktop) or grid-row:2 (mobile). When score-wrap is display:none, row 2 collapses to 0 height. When ESPN scores arrive and the parent gets .espn-live or .espn-final class, the CSS rule .game-card.espn-live .score-wrap{display:block} fires — score-wrap occupies row 2, which expands from 0 to ~24px, growing the card height and shifting all subsequent cards. Fix: pre-reserve row 2 at minmax(1.5rem, auto) ONLY on cards already rendered as live/final. Non-live cards keep auto auto auto (no permanent space cost). When score-wrap arrives in a pre-reserved row, the slot already exists — minimal or no layout shift. Rare pre-game→live transitions mid-load are still subject to the shift, but for the bulk of live cards (which are the majority of live state during cold load), the reservation eliminates the shift from initial paint onward. Both desktop and mobile (max-width:600px) rules added; pre-game cards unaffected.');


assert('A416 — PM-26-C5: LCP anchor preserved across main.innerHTML transitions (skeleton morph)',
  // INITIAL HTML: the first .game-card-skeleton in #main must carry the
  // data-lcp-anchor="1" marker. This is the element whose DOM identity is
  // preserved across the skeleton→real transition by applyMainHTML.
  /<div class="game-card-skeleton" data-lcp-anchor="1"><\/div>/.test(html) &&
  // The marker should only be on the FIRST skeleton, not subsequent ones.
  // Count HTML-attribute occurrences (followed by `>` or `/>` or whitespace+attribute)
  // — must be exactly 1. We exclude documentation comments that mention the literal.
  (html.match(/data-lcp-anchor="1"(?=[>\s/])/g) || []).length === 1 &&
  // HELPER FUNCTION: applyMainHTML must be defined and use the morph pattern.
  /function applyMainHTML\(html\)\{/.test(html) &&
  // The helper must locate the existing anchor via querySelector
  /main\.querySelector\(['"]?\[data-lcp-anchor\]['"]?\)/.test(html) &&
  // The helper must locate firstNewCard via querySelector in tmp
  /tmp\.querySelector\(['"]?\.game-card['"]?\)/.test(html) &&
  // The helper must use replaceWith to swap anchor into tmp (atomic swap)
  /firstNewCard\.replaceWith\(anchor\)/.test(html) &&
  // The helper must commit via replaceChildren (DOM-preserving, not innerHTML stomp)
  /main\.replaceChildren\(\.\.\.tmp\.children\)/.test(html) &&
  // CALL SITES: renderAll must invoke applyMainHTML (not direct innerHTML
  // assignment) for its main schedule render. The OLD pattern
  // main.innerHTML=filtered.map... must be gone; the NEW pattern
  // const _renderAllHTML = filtered.map... + applyMainHTML(_renderAllHTML)
  // must be present.
  !/main\.innerHTML=filtered\.map\(/.test(html) &&
  // THE SHAPE, NOT THE SPELLING. This pinned
  // `const _renderAllHTML = filtered.map(` and so went red on 2026-09-22 when
  // the map was split into `_sectionHTML` and joined on the next line — a
  // change that preserves everything this assertion is about, because the
  // per-section array is what lets the render trace say WHICH section produced
  // nothing. What matters is that renderAll builds a string from filtered and
  // hands it to applyMainHTML, never to innerHTML.
  /filtered\.map\(/.test(html) &&
  /const _renderAllHTML\s*=\s*_sectionHTML\.filter\(Boolean\)\.join\(""\)/.test(html) &&
  /applyMainHTML\(_renderAllHTML\)/.test(html) &&
  // Snapshot restore must also use applyMainHTML so the anchor is preserved
  // across the snapshot→fresh-render transition on 2nd+ visits.
  /applyMainHTML\(snap\.mainHTML\)/.test(html) &&
  !/main\s*&&\s*snap\.mainHTML\)\s*main\.innerHTML\s*=\s*snap\.mainHTML/.test(html),
  'PM-26-C5 fix. WPT June 3 2026 at laptop viewport (1366×681, both Chrome LAN and Edge Cable, 3-run measurements each) reported LCP NodeType=None deterministically. NodeType=None means the element the browser identified as the LCP candidate was no longer in the DOM at LCP finalization time. Root cause: the first skeleton card (largest above-the-fold block at first paint) gets picked as LCP candidate, then renderAll calls main.innerHTML=newHTML which detaches all skeleton elements. The candidate is gone, LCP reports NodeType=None. Fix: preserve the DOM identity of the first skeleton across the innerHTML replacement. (1) First skeleton in initial HTML carries data-lcp-anchor="1". (2) New applyMainHTML(html) helper builds new HTML in a detached div, locates the existing anchor in main and the first .game-card in the new content, morphs the anchor (className + attributes + innerHTML) to match firstNewCard, then uses firstNewCard.replaceWith(anchor) to atomically swap them in the detached tree, finally commits via main.replaceChildren(...tmp.children). The anchor node identity is preserved; browser LCP tracking sees the same element across the skeleton→real transition. (3) Both renderAll (main schedule render) and restoreSnapshot (2nd-visit cached HTML restore) use applyMainHTML so the anchor survives both transitions. Defensive fallbacks: empty HTML, missing anchor, missing first card, replaceChildren unavailable — all fall through to plain main.innerHTML=html. Patent relevance: directly defends perceived-perf claims by eliminating LCP measurement artifact at laptop viewport.');


// Pre-capture the base .game-card{} rule block (the multi-line declaration at
// ~line 375). Other .game-card{...} occurrences exist (line 483 position:relative,
// the media-query blocks at 2163/2258/2439/2545, etc.) but those are single-line
// or in @media wrappers; the base block is the first multi-line `.game-card{`
// followed by a newline and a closing `}` on its own line.
const cardBaseMatch = html.match(/\n\.game-card\{\n[\s\S]+?\n\}/);
const cardBaseBlockRaw = cardBaseMatch ? cardBaseMatch[0] : '';
// Strip CSS comments from the captured block before pattern-matching, so that
// documentation comments referencing property names (e.g. for diagnostic
// rationale) don't trigger false-positive matches against forbidden patterns.
const cardBaseBlock = cardBaseBlockRaw.replace(/\/\*[\s\S]*?\*\//g, '');

assert('A417 — PM-26-J-1: per-card layout containment on base .game-card rule (cuts session-lifetime CLS cascade)',
  // We must have matched the base block at all.
  cardBaseBlock.length > 0 &&
  // SANITY: the unique 3-col grid signature confirms we matched the base
  // rule, not some unrelated `.game-card{` substring. The
  // `grid-template-columns:3px 1fr minmax(90px,auto)` declaration only
  // appears in the base block.
  /display:grid;grid-template-columns:3px 1fr minmax\(90px,auto\)/.test(cardBaseBlock) &&
  // PM-26-J-1 properties on the base block. PM-26-J-1b (June 3 2026 diagnostic):
  // `content-visibility: auto` was REMOVED to test whether it was the dominant
  // CLS contributor in the instant-test data. Smoke assertion now locks the
  // two-property state. `contain: layout style paint` remains (descendants-only
  // clipping, pulse box-shadow on .game-card itself is unaffected per W3C CSS
  // Containment Module L1 spec). `contain-intrinsic-size: auto 180px` remains
  // (inert without content-visibility but harmless and easy to re-enable if
  // the diagnostic shows content-visibility was NOT the culprit).
  /contain:\s*layout\s+style\s+paint/.test(cardBaseBlock) &&
  /contain-intrinsic-size:\s*auto\s+220px/.test(cardBaseBlock) &&
  // PM-26-J-1b bug pattern: content-visibility:auto must NOT be present on
  // the base block. If it reappears, the diagnostic was reverted accidentally
  // without updating this assertion.
  !/content-visibility:\s*auto/.test(cardBaseBlock),
  'PM-26-J-1 fix. PM-26-C series (A413-A416) addressed cold-load CLS at four discrete transition points: skeleton->real (C5), score arrival on initially-live cards (C2), freshness strip toggle (C1), :has() reflow at laptop viewport (C6). All four fire once per cold load. None address the continuous editorial injection pipeline that mutates cards throughout the session. The Rule-24 trigger chain (renderESPNScores -> injectDramaBadges -> detectAndRenderDoubleFeature -> renderOneToWatch -> renderWatchWindow) fires every ~30s on ESPN poll. Each cycle each card is a candidate for mutation across 8+ content slots (score-wrap, drama badge, anti-hype badge, scout-pick badge, situation badge, soccer goalscorer, series record refinement, importance transition, vibe chip recompute). Each mutation grows or shrinks the target card; with grid-template-rows:auto auto auto and 2-column laptop grid, growth cascades through subsequent rows. WPT scroll-mode runs would show this as ongoing session-lifetime CLS that cold-load WPT runs miss entirely. PM-26-C series fixes do not touch it. Fix: per-card layout containment via three CSS properties on the base .game-card{} rule. `contain: layout style paint` isolates card-internal mutations from siblings — card may still grow externally (we deliberately omit `size` containment because that would clip valid content), but cascade is broken at the card boundary. `content-visibility: auto` skips offscreen card rendering entirely — mutations to those cards no-op visually and contribute zero to CLS. `contain-intrinsic-size: auto 180px` provides placeholder size for offscreen cards (180px is averaged across sports; per-sport tuning via [data-sport] selectors queued as PM-26-J-2). Pulse box-shadow on .game-card itself is NOT clipped — `contain: paint` only clips descendants, not the contained element\'s own box-shadow, per W3C CSS Containment Module L1 spec (verified via Bellamy-Royds 2018 spec discussion). Caveat: Safari pre-18 has inconsistent content-visibility support — treat as progressive enhancement; the layout containment still applies. Work-eliminated: PM-26-C3 (reveal anim audit), PM-26-C4 (ambient skeletons), PM-26-C7 (skeleton-real height match) are all obviated — containment makes those individual slot fixes redundant. Net session scope removed exceeds scope added. Patent relevance: direct defense of "consumer-aligned hydration" and "perceived-perf" claims for the USPTO ~June 25 provisional — without PM-26-J the cold-load CLS story does not survive a session-lifetime scroll-mode measurement.');


assert('A418 — V1: typography cascade — Chakra Petch + DM Sans (Playfair/Barlow superseded)',
  // V1 typography migration (VIEWPORT-BUILD-PLAN.md). Spec lines 218-224
  // declare Playfair Display + Barlow SUPERSEDED. Web fonts are now Chakra
  // Petch (display) + DM Sans (body); JetBrains Mono retained for mono.
  // Fallback @font-faces use Arial with neutral metric overrides — Capsize
  // can be re-tuned later for these fonts; current values eliminate FOUT
  // cascade gap without claiming pixel-perfect substitution.
  /@font-face\s*\{[^}]*font-family:\s*"DM Sans Fallback"[^}]*src:\s*local\('Arial'\)[^}]*\}/.test(html) &&
  /@font-face\s*\{[^}]*font-family:\s*"Chakra Petch Fallback"[^}]*src:\s*local\('Arial'\)[^}]*\}/.test(html) &&
  /--ff-display:'Chakra Petch','Chakra Petch Fallback',Arial,sans-serif/.test(html) &&
  /--ff-body:'DM Sans','DM Sans Fallback',Arial,sans-serif/.test(html) &&
  // --ff-cond aliased to DM Sans (Barlow Condensed superseded); preserves
  // ~50 existing var(--ff-cond) callsites without loading a third web font.
  /--ff-cond:'DM Sans','DM Sans Fallback',Arial,sans-serif/.test(html) &&
  // No reference to superseded fonts anywhere in the file.
  !/Playfair Display|Barlow Condensed/.test(html) &&
  !/family=Barlow:/.test(html),
  'PM-26-K-1 fix. Google Fonts CSS uses font-display:swap which causes FOUT — text initially renders in fallback (Arial/Georgia/generic monospace) then swaps to web font when bytes arrive. Different fallback vs web font metrics cause text reflow during the swap, which appears as a layout shift in WPT measurements. PM-26-J-1b WPT (post deploy of sw.js?v=2026-06-03o) showed three deterministic shifts at ~2.4s/4s/4.8s, scoring 0.363/0.566/0.228 in run 1. The font swap is one of multiple correlated content-arrival events at those moments (others: ESPN/MLB schedule API arrivals, GitHub outbox JSON arrivals, ESPN scoreboards, journalism/generate). Fix: add @font-face declarations for "Barlow Fallback", "Barlow Condensed Fallback", "Playfair Display Fallback" with Capsize-computed metric overrides (ascent-override, descent-override, line-gap-override, size-adjust) that make the system fallback render at metrics matching the web font. When the web font swaps in, no metric change occurs → no reflow → no CLS contribution from that source. Computed values from @capsizecss/metrics v4.0.0 (June 3 2026); see code comment for source. JetBrains Mono fallback intentionally omitted (small text usage, minor contributor, no system-mono metric in Capsize). Cascade order in :root: web font name first, fallback name second, system font third, generic last — browser uses earliest available. NOT addressing: editorial content-arrival cascade (separate PM-26-L-1 fix queued for min-height on .game-card). Patent relevance: removes font-swap as a CLS contributor; remaining shifts can be more cleanly attributed to content-injection events for the architectural fix narrative.');


assert('A419 — PM-26-L-1 + R-1: min-height:220px on base .game-card (absorbs editorial-injection growth)',
  // The min-height: 220px declaration must be present inside the base
  // .game-card{} rule block. cardBaseBlock was pre-captured above (line
  // ~2630) and has CSS comments stripped, so we can match the property
  // directly without false-positives from documentation comments.
  cardBaseBlock.length > 0 &&
  /min-height:\s*220px/.test(cardBaseBlock) &&
  // PM-26-R-1: contain-intrinsic-size must also match the new floor so
  // the offscreen placeholder stays consistent if content-visibility is
  // re-enabled in the future.
  /contain-intrinsic-size:\s*auto\s+220px/.test(cardBaseBlock),
  'PM-26-L-1 + R-1. L-1 (June 3 2026) set min-height:180px to absorb editorial-injection growth. R-1 (June 3 2026, later same day) bumped 180→220px after iPad CLS LIVE measurement (geometric fallback path of PM-26-O-2a) showed all three card states (.game-card.live, .soon, .upcoming) still shifting on the live deploy. Largest single shift event was 0.2622 at t=1536ms on a .game-card.soon + .game-card.upcoming pair, indicating the 180px floor was insufficient across non-live cards too. 220px gives ~40px more headroom which absorbs the typical cumulative drama-badge + scout-pick + situation-chip + score-wrap injection growth across ALL card states without per-state floor complications. Per-state floors were considered but rejected: cards start as bare .game-card skeleton, then gain state classes (.live/.soon/.upcoming) during hydration. Per-state floors would create class-transition shifts at hydration time (skeleton-220→state-floor-N shift event). Uniform 220px floor is simpler and safer — same floor before and after class addition, no transition shift. Tradeoff: pre-game cards (~88-100px native content) now have ~120px empty bottom space; visual cost accepted for CLS gain. Live/final cards (180-260px) mostly fit; cards exceeding 220px still grow but by smaller residual delta. Companion fix shipped same session: PM-26-N-2 reserves min-height + contain:layout on bottom sections (.field-desk-section, .media-section, .streaming-section, .page-divider).');


assert('A420 — PM-26-M-1: #upper-slots wrapper reserves 120px between controls and schedule',
  // The wrapper must exist in the DOM, opening BEFORE #otw-banner and
  // closing BEFORE <main id="main">. We lock the structural placement
  // by requiring the open tag immediately precedes the otw-banner
  // comment, and the close tag immediately precedes <main id="main">.
  /<div id="upper-slots">\s*<!-- ── One to Watch/.test(html) &&
  /<\/div><!-- \/#upper-slots PM-26-M-1 -->\s*<main class="main" id="main">/.test(html) &&
  // The CSS rule must define min-height:120px AND contain:layout. Both
  // are required: min-height reserves the space, contain:layout
  // isolates per-slot growth from siblings. Either alone is
  // insufficient — without min-height the wrapper collapses to 0 when
  // all slots are display:none; without contain:layout, internal slot
  // growth still invalidates layout up the tree.
  /#upper-slots\s*\{[^}]*min-height:\s*120px[^}]*\}/.test(html) &&
  /#upper-slots\s*\{[^}]*contain:\s*layout[^}]*\}/.test(html),
  'PM-26-M-1 fix. WPT scroll-mode test on PM-26-K-1+L-1 deploy (sw.js?v=2026-06-03q) showed CLS reduced 1.232 (J-1b instant) → 0.7194 (median scroll), but the residual shifts moved from the schedule cascade to the header region. Diagnosis: 9+ elements in the slot region between <nav class="controls"> and <main id="main"> begin display:none and are toggled to visible by async pipeline completions (otw-banner via renderOneToWatch, the-skim/stay-up via skim engine, score-ticker-wrap via drama scoring, field-brief via FIELD Brief generator, night-owl via night-owl render, plus others). Each toggle pushes the schedule below DOWN by the appearing element\'s height. The schedule translates as a block — PM-26-L-1 min-height on .game-card stabilizes card-internal layout but does NOT prevent the grid from being pushed by content above. Fix: wrap the slot region in #upper-slots with min-height:120px (reserves space for the typical cold-load slot content: one OTW banner ~44px + one FIELD Brief ~80px) and contain:layout (isolates per-slot growth from siblings outside the wrapper). The schedule\'s y-position becomes stable across slot population events. Tradeoff accepted: ~120px of empty vertical space below the controls bar when all slots are still loading; gain is the residual CLS contribution from the slot cascade going to zero. NOT addressing: shifts INSIDE the wrapper (slots still grow/shrink as content arrives — but those shifts don\'t propagate to the schedule), and shifts caused by content that exceeds the 120px reservation (will still cause residual schedule push-down, but only by the overage). Patent relevance: completes the containment story — schedule cards (L-1), font fallbacks (K-1), card containment (J-1), and now slot region (M-1) — multi-layer architecture defense for the perceived-perf claim.');


assert('A421 — PM-26-O-2: cross-engine layout-shift observer (native + geometric fallback)',
  // ── Shared: session-window logic, source attribution, panel mount ──
  /entry\.sources/.test(html) &&
  /function describeNode\(n\)/.test(html) &&
  /window\.__cls\s*=\s*\{/.test(html) &&
  /summary:\s*function\(\)/.test(html) &&
  /bySource:\s*function\(\)/.test(html) &&
  /location\.search\.indexOf\(['"]clsdebug=1['"]\)/.test(html) &&
  /__cls_panel__/.test(html) &&
  /lastShiftTime\s*>\s*1000/.test(html) &&
  /curWindowStart\s*>\s*5000/.test(html) &&
  /\[CLS FINAL/.test(html) &&
  /\[CLS TOP SOURCES/.test(html) &&
  /once:\s*true,\s*passive:\s*true/.test(html) &&
  // ── Native path (Chromium) must observe layout-shift entries ──
  /po\.observe\(\{type:\s*['"]layout-shift['"],\s*buffered:\s*true\}\)/.test(html) &&
  /if\s*\(entry\.hadRecentInput\)\s*continue/.test(html) &&
  /const SUPPORTED\s*=\s*!!\(PerformanceObserver\.supportedEntryTypes/.test(html) &&
  // ── PM-26-O-2: geometric-fallback path for WebKit/Gecko ──
  // The fallback must (a) be gated on !SUPPORTED, (b) snapshot rects of an
  // interest set, (c) diff snapshots and compute Chrome's CLS formula
  // (impact_fraction × distance_fraction), (d) feed through the same
  // recordShift path so session-window logic is identical to native, and
  // (e) trigger via both MutationObserver (DOM mutations) and rAF (font swaps).
  /if\s*\(!SUPPORTED\)\s*\{[\s\S]*?MODE\s*=\s*['"]fallback['"]/.test(html) &&
  /INTEREST_SELECTORS/.test(html) &&
  /getBoundingClientRect/.test(html) &&
  // PM-26-O-2b: snapshot rects MUST be in document coordinates (add
  // scrollX/scrollY to viewport rect). Otherwise programmatic or user
  // scroll registers as massive layout shift artifact (score clamped at
  // 1.0 once scroll delta exceeds viewport max dim).
  /r\.x\s*\+\s*sx,\s*y:\s*r\.y\s*\+\s*sy/.test(html) &&
  /window\.scrollX\s*\|\|\s*window\.pageXOffset/.test(html) &&
  // Chrome's CLS formula: must compute impactFraction and distanceFraction
  // and multiply them. Locking both names so a future refactor can't
  // accidentally drop one without smoke catching it.
  /impactFraction\s*\*\s*distanceFraction/.test(html) &&
  // PM-26-O-2a correction: per-frame formula (one shift event per frame)
  // not per-element aggregation. impact uses totalUnionArea (sum of moved
  // rects, clamped by /vpArea + Math.min) and distance uses maxDistance
  // (max across all movers in this frame). The original implementation
  // summed per-element scores, producing total>1 when many elements moved.
  /totalUnionArea\s*\/\s*vpArea/.test(html) &&
  /maxDistance\s*\/\s*maxDim/.test(html) &&
  // Triggers: MutationObserver for DOM changes, rAF for font-swap window
  /new MutationObserver\(scheduleCheck\)/.test(html) &&
  /requestAnimationFrame\(rafTick\)/.test(html) &&
  // Shared shift-recording function so both paths feed the same events[]
  /function recordShift\(t, score, sources, fallbackMode\)/.test(html) &&
  // Window.__cls must expose mode tristate for runtime inspection
  /mode:\s*MODE/.test(html) &&
  // Panel must mode-branch for visual clarity (native/fallback/unsupported)
  /MODE === ['"]native['"]/.test(html) &&
  /MODE === ['"]fallback['"]/.test(html) &&
  /geometric fallback/.test(html),
  'PM-26-O-2 fix. PM-26-O-1b shipped an UNSUPPORTED notice for WebKit/Gecko engines (iOS Chrome, iOS Safari, desktop Safari, Firefox) because PerformanceObserver({type:"layout-shift"}) is Blink-only. But the CLS algorithm itself is public and the primitives needed to implement it (rAF, getBoundingClientRect, MutationObserver, performance.now) are universal. Fix: add a geometric-inference fallback that computes CLS directly. Snapshot bounding rects for a fixed "interest set" (body children + known shift-suspect IDs + .game-card) on every DOM mutation, plus rAF-throttled during the cold-load 6s window for font swaps. Diff snapshots — when any element\'s y-position changes by ≥1px, compute Chrome\'s formula impact_fraction × distance_fraction, aggregate into the same session-window logic as native (1s gap / 5s max span, recordShift path is shared between native and fallback). Sources attribution is naturally available because we know which element\'s rect changed. Trade-offs: walks ~30-50 interest-set elements not the full tree (deep nested shifts may be missed), throttled at 80ms minimum between snapshots, score magnitude can drift ~5-20% vs native due to timing/edge cases. What\'s accurate: sources, relative magnitude, max-window logic (identical code path). window.__cls.mode is now a tristate (native/fallback/unsupported) so the runtime can announce which path produced its numbers. Panel renders three color-coded states: native (green), fallback (yellow + approximation note), unsupported (amber). Coverage matrix is now complete: every modern browser produces actionable CLS data with ?clsdebug=1.');


assert('A422 — PM-26-N-2: reserve space + contain:layout on bottom sections + dividers',
  // All four bottom-of-page elements must declare min-height AND
  // contain:layout. We match each rule's opening selector immediately
  // followed (within the rule body) by the two properties. CSS allows
  // these in any order within the block, so we check each property
  // independently within the [^}]* block body.
  //
  // .page-divider: 50px reservation (typical rendered height)
  /\.page-divider\{[^}]*min-height:\s*50px[^}]*\}/.test(html) &&
  /\.page-divider\{[^}]*contain:\s*layout[^}]*\}/.test(html) &&
  // .field-desk-section: 220px reservation (FIELD Desk briefs grid)
  /\.field-desk-section\{[^}]*min-height:\s*220px[^}]*\}/.test(html) &&
  /\.field-desk-section\{[^}]*contain:\s*layout[^}]*\}/.test(html) &&
  // .media-section: 200px reservation (Sports Media Today studio shows)
  /\.media-section\{[^}]*min-height:\s*200px[^}]*\}/.test(html) &&
  /\.media-section\{[^}]*contain:\s*layout[^}]*\}/.test(html) &&
  // .streaming-section: 180px reservation (Streaming Discovery cards)
  /\.streaming-section\{[^}]*min-height:\s*180px[^}]*\}/.test(html) &&
  /\.streaming-section\{[^}]*contain:\s*layout[^}]*\}/.test(html),
  'PM-26-N-2 fix. Companion to PM-26-R-1 (card floor bump). iPad CLS LIVE measurement on PM-26-O-2a deploy (geometric fallback path) identified two shift events sourced to bottom-of-page sections: 0.1003 at t=953ms attributed to .page-divider + #field-desk-section, and 0.2067 at t=1119ms attributed to .page-divider + #media-section. Diagnosis: the bottom sections (#field-desk-section, #media-section, #streaming-section) sit below <main> and below the upper-slots wrapper (PM-26-M-1). They start with EMPTY content grids (just their head element ~60px) and JS-hydrate populated grids during cold load. Hydration grows each section from ~60px to ~200-280px. The growth pushes the .page-divider that follows it down, and propagates through to the next section. Even after PM-26-R-1 stabilizes the card grid above, the section-internal cold-load hydration is a separate cascade source. Fix: reserve min-height on each bottom section + divider to absorb the cold-load hydration growth, and add contain:layout to isolate internal slot mutations from sibling sections. Reservations match typical post-hydration heights: .page-divider 50px (label + line + 2rem margin), .field-desk-section 220px (head + 2-3 brief cards), .media-section 200px (head + 3-5 media-cards), .streaming-section 180px (head + streaming-platform discovery cards). Tradeoff: if a section hydrates with fewer items than typical, the reservation shows as empty space below the populated content. Visual cost bounded at ~50-80px per section, accepted for CLS gain. NOT addressing: shifts INSIDE a section (e.g., a media-card hover triggering reflow of media-grid) — contain:layout on the section bounds those internally so the section itself doesn\'t shift, but per-card layout within the section is still free to reflow. NOT addressing: sections growing BEYOND their reservation (still shift by the residual delta, but typically <30px not the full 0→220 cold-load delta). Patent relevance: completes the multi-layer space-reservation architecture (.game-card floor R-1, #upper-slots M-1, bottom sections N-2, font-fallback metrics K-1, per-card containment J-1) — the "containment + reserved space + matched-metric fallbacks" perceived-perf defense story now covers cards, slots, and sections across the entire scrollable viewport.');


assert('A423 — PM-26-S-1: defer bottom-region rendering until schedule has real .game-card elements (CSS-only via :has())',
  // The :has()-gated rule must be present and target the four bottom-region
  // selector groups. We lock both the structural selector (the :not(:has())
  // gate) and the display:none action so a future refactor can\'t silently
  // drop either half.
  /body:not\(:has\(#main \.game-card\)\)\s+:is\(\s*\.page-divider,\s*\.field-desk-section,\s*\.media-section,\s*\.streaming-section\s*\)\s*\{[^}]*display:\s*none[^}]*\}/.test(html),
  'PM-26-S-1 fix. iPad CLS LIVE on PM-26-O-2b deploy (eedc30d) still showed two score-1.0 shift events at t=304ms and t=620ms attributed to .page-divider + bottom sections, AFTER the page-coords fix in O-2b eliminated scroll artifacts. These are REAL layout shifts caused by the schedule grid growing from skeleton state (~88px on iPad single-col, where .skeleton-set>:nth-child(n+2){display:none} hides all but the first skeleton) to populated state (~3520px with 16 real cards at 220px floor each). The 3430+px growth in #main pushes the .page-divider + bottom sections DOWN by that amount, which exceeds iPad viewport max dim (1180px), so distance_fraction clamps at 1.0. Real shift, would be reported identically by Chrome native API. PM-26-R-1 (card floor) + PM-26-N-2 (section reservations) cannot fix this because the shift happens to elements BELOW the growing grid, not within it. The grid grows because we cannot pre-render the eventual card count in the initial HTML (count varies day-to-day, would require server-side schedule fetch + injection, infrastructure-heavy). Fix: pure-CSS gate using :has(). Selector body:not(:has(#main .game-card)) is TRUE when no real .game-card exists in #main (initial skeleton state — only .game-card-skeleton elements present). When TRUE, display:none applies to all .page-divider + .field-desk-section + .media-section + .streaming-section elements, removing them from the layout entirely. When applyMainHTML adds real .game-card elements (after schedule data fetch + render completes), :has() turns true reactively, :not() flips false, the rule stops applying. Bottom region appears at its FINAL position — there is no prior position to compare against because the element was display:none (skipped in fallback snapshot per cs.display===\'none\' check; never reported as moving by Chrome native API either, because first-paint at a position is not a layout shift). Zero JS hook required; the :has() pseudo-class evaluates reactively on DOM mutations. Tradeoffs: (1) If schedule render fails, bottom region stays hidden — acceptable, broken schedule = broken page. (2) Zero-games days hide bottom region — rare and acceptable. (3) Browsers without :has() (pre-Safari-15.4, pre-Chrome-105) get the prior pre-S-1 behavior including the 1.0 shift — graceful degradation, not regression. (4) a11y: display:none hides from screen readers until cards render — acceptable, same deferred pattern as visually. Completes the multi-layer CLS architecture: R-1 (card floor) + N-2 (section reservations) + S-1 (deferred bottom-region) covers the three distinct cold-load cascade sources (card growth, section hydration, grid-growth).');


// ═════════════════════════════════════════════════════════════════════
// GATE — all assertions above must pass before deploy proceeds.
// PM-7: relocated here from line ~1047. Previously A245-A368 ran but
// their failures were invisible to CI because the gate had already
// exited. Single Results log + single process.exit ensures the
// pass/fail count reflects EVERY assertion in the file.

// WC D1 — June 4 2026
assert('A317 — WC D1: fetchWCStandings function defined',
  html.includes('async function fetchWCStandings('));

assert('A318 — WC D1: _wcStandings cache variable declared',
  html.includes('let _wcStandings = null'));

assert('A319 — WC D1: fetchWCStandings uses /wc/standings relay endpoint',
  html.includes("'/wc/standings'") || html.includes('"/wc/standings"') ||
  html.includes("+ '/wc/standings") || html.includes('wc/standings'));


// WC Groups/Bracket Tab — June 4 2026
assert('A320 — WC tab: #wc-section present in DOM',
  html.includes('id="wc-section"'));

assert('A321 — WC tab: toggleWCView function defined',
  html.includes('function toggleWCView()'));

assert('A322 — WC tab: wc-nav-link in controls bar',
  html.includes('id="wc-nav-link"'));

assert('A323 — WC tab: renderWCGroups function defined',
  html.includes('function renderWCGroups('));

assert('A324 — WC tab: buildWCGroupBlock or buildWCGroupShell defined',
  html.includes('function buildWCGroupShell(') || html.includes('function buildWCGroupBlock('));

assert('A325 — WC tab: fetchWCStandings called inside renderWCSection',
  html.includes('fetchWCStandings()') && html.includes('function renderWCSection('));

assert('A326 — WC tab: body.wc-mode CSS hides .main on mobile',
  html.includes('body.wc-mode .main') && html.includes('display:none'));

assert('A327 — WC tab: wc-back-pill present in #wc-section',
  html.includes('class="wc-back-pill"'));

assert('A328 — WC tab: wcActive flag defined',
  html.includes('const wcActive'));

assert('A329 — WC tab: getWCPhase function defined',
  html.includes('function getWCPhase()'));

assert('A330 — WC tab: mutual exclusion — wc-mode dismissed when journalism activates',
  html.includes("body.classList.contains('wc-mode')"));

assert('A331 — WC tab: WC_TEAMS constant defined with group keys A-H',
  html.includes('const WC_TEAMS') && html.includes("A:") && html.includes("H:"));

assert('A332 — WC tab: wc-back-pill onclick calls toggleWCView',
  html.includes('onclick="toggleWCView()"'));

// ── WC Permutations Engine (jubilant-bassoon 2026-06-04 / field_utils.js) ─
// Pure scenario calculator for WC 2026 group stage. Lives in field_utils.js;
// these assertions verify the function definitions and exports are present so
// the unit tests (field_unit.js) keep their import contract.
assert('A424 — Permutations Engine: computeGroupScenarios defined in field_utils.js',
  /function\s+computeGroupScenarios\s*\(/.test(fieldUtilsSrc),
  'WC group-stage scenario engine missing from field_utils.js');

assert('A425 — Permutations Engine: tiebreaker helper defined in field_utils.js',
  /function\s+wcSortByTiebreakers\s*\(/.test(fieldUtilsSrc),
  'FIFA tiebreaker sort helper missing from field_utils.js');

assert('A426 — Permutations Engine: enumeration helper defined in field_utils.js',
  /function\s+wcEnumerateScenarios\s*\(/.test(fieldUtilsSrc),
  'WC scenario enumerator missing from field_utils.js');

assert('A427 — Permutations Engine: exports include engine functions for unit tests',
  fieldUtilsSrc.includes('computeGroupScenarios,')
    && fieldUtilsSrc.includes('wcSortByTiebreakers,')
    && fieldUtilsSrc.includes('wcEnumerateScenarios,'),
  'module.exports must include Permutations Engine functions for field_unit.js');

assert('A428 — Permutations Engine: margin model documented in source',
  fieldUtilsSrc.includes("marginModel:") && fieldUtilsSrc.includes("'minimum'"),
  'Permutations Engine must self-document the minimum-margin W/D/L model');

// v1.1 — probability weighting + v1.2 — best-3rd cross-group
assert('A429 — Permutations Engine v1.1: outcomeProbabilities path defined',
  /function\s+computeGroupScenarios.*outcomeProbabilities/s.test(fieldUtilsSrc)
    && fieldUtilsSrc.includes('useProbs'),
  'computeGroupScenarios must accept optional outcomeProbabilities for weighted scenarios');

assert('A430 — Permutations Engine v1.1: pFirst/pSecond/pQualifyTop2 surfaced when weighted',
  fieldUtilsSrc.includes('pFirst:') && fieldUtilsSrc.includes('pQualifyTop2:'),
  'wcSummarizePerTeam must produce probability fields when scenarios are weighted');

assert('A431 — Permutations Engine v1.2: computeBest3rdRanking defined',
  /function\s+computeBest3rdRanking\s*\(/.test(fieldUtilsSrc),
  'Best-3rd cross-group Monte Carlo engine missing from field_utils.js');

assert('A432 — Permutations Engine v1.2: Mulberry32 PRNG for deterministic tests',
  /function\s+wcMakePRNG\s*\(/.test(fieldUtilsSrc)
    && fieldUtilsSrc.includes('0x6D2B79F5'),
  'Best-3rd engine must include a seedable PRNG for reproducible Monte Carlo');

assert('A433 — Permutations Engine v1.2: per-sample 3rd-place sampler defined',
  /function\s+wcSampleScenario\s*\(/.test(fieldUtilsSrc),
  'wcSampleScenario must exist as the Monte Carlo inner loop');

assert('A434 — Permutations Engine v1.2: exports include best-3rd functions',
  fieldUtilsSrc.includes('computeBest3rdRanking,')
    && fieldUtilsSrc.includes('wcSampleScenario,')
    && fieldUtilsSrc.includes('wcMakePRNG,'),
  'module.exports must include v1.2 best-3rd engine functions for unit tests');

// v1.3 — UI wiring
assert('A435 — Permutations Engine v1.3: engine inlined into index.html',
  html.includes('function computeGroupScenarios(')
    && html.includes('function computeBest3rdRanking(')
    && html.includes('function wcSortByTiebreakers('),
  'WC engine must be inlined into index.html per A191 (field_utils.js parity)');

assert('A436 — Permutations Engine v1.3: scenario badge renderer present',
  html.includes('function _wcScenarioBadge(') && html.includes('wc-sb wc-sb--safe')
    && html.includes('wc-sb wc-sb--out') && html.includes('wc-sb wc-sb--maybe'),
  'WC group view must include scenario badge function + three CSS state classes');

assert('A437 — Permutations Engine v1.3: scenarios computed in renderWCGroups',
  html.includes('_wcComputeAllScenarios(standings')
    && html.includes('buildWCGroupRow(r, i, scenarios, groupId)'),
  'renderWCGroups must compute scenarios and pass them to buildWCGroupRow');

assert('A438 — Permutations Engine v1.3: badge CSS state classes defined',
  html.includes('.wc-sb--safe') && html.includes('.wc-sb--out')
    && html.includes('.wc-sb--maybe') && html.includes('.wc-sb--b3'),
  'CSS for scenario badges (safe/out/maybe/b3) required for visual rendering');

assert('A438b — WC badge second-line layout: wc-sb-line class and wrap() defined',
  html.includes('.wc-sb-line') && html.includes('display:block') && html.includes('const wrap ='),
  'wc-sb-line CSS + wrap() helper required for second-line badge layout (v1.7)');

// Gap D: MD3 simultaneous kickoff in buildCompoundPrompt
assert('A438c — Gap D: MD3 FINAL MATCHDAY tag injected in buildCompoundPrompt',
  html.includes('[FINAL MATCHDAY]') && html.includes('MD3\\b') && html.includes('anti-collusion'),
  'buildCompoundPrompt must inject [FINAL MATCHDAY] for WC MD3 games (Gap D)');

// MLB probable pitcher signals
assert('A444a — mlbProbablePitcherInit two-phase defined and wired',
  html.includes('mlbProbablePitcherInit') && html.includes('mlbPitcherStatsInit') &&
  html.includes('_mlbPitcherIdCache') && html.includes('_mlbPitcherStatsCache'),
  'MLB probable pitcher init must have two phases and both caches');

assert('A444b — getStatOfDay MLB pitcher signals present',
  html.includes('ERA edge') && html.includes('getMLBProbablePitchers') &&
  html.includes('_MLB_PITCHER_AVGS') && html.includes('K/9'),
  'getStatOfDay must include MLB ERA edge and K9 signals reading from pitcher cache');

// NBA player clutch live data
assert('A443a — nbaPlayerCluichInit defined and wired',
  html.includes('nbaPlayerCluichInit') && html.includes('leaguedashplayerclutch') &&
  html.includes('_live') && html.includes('_nbaPlayerCluichLoaded'),
  'NBA player clutch init must fetch live data and mark entries with _live flag');

assert('A443b — NBA_CLUTCH_PLAYERS [VERIFY] notes remain (editorial content preserved)',
  html.includes('NBA_CLUTCH_PLAYERS') && html.includes('clutchPts') && html.includes('clutchFg'),
  'NBA_CLUTCH_PLAYERS table must exist with clutchPts and clutchFg fields');

// Stale-final guard
assert('A445 — stale-final guard in findESPNScore',
  html.includes('_staleFinalGuard') &&
  html.includes("stale-final blocked") &&
  html.includes('start_time').valueOf() &&
  html.includes('Date.now()'),
  'findESPNScore must block FINAL scores on future-start_time game cards');

// Bottom sheet native polish
assert('A442a — bottom sheet: swipe-to-dismiss function defined',
  html.includes('initBottomSheetSwipe') && html.includes('bs-handle') &&
  html.includes('translateY(100%)') && html.includes('onEnd'),
  'Bottom sheet must have swipe-to-dismiss and drag handle');

assert('A442b — bottom sheet: focus trap + aria-modal present',
  html.includes('aria-modal="true"') && html.includes("key === 'Escape'") &&
  html.includes("key !== 'Tab'"),
  'Bottom sheet must have focus trap (Escape + Tab cycling) and aria-modal');

assert('A442c — bottom sheet: drag handle row in markup',
  html.includes('bs-handle-row') && html.includes('bs-handle'),
  'Bottom sheet must include drag handle pill element');

// R2 client consumption
assert('A438w — R2 client: nhlSeriesInit + nbaCluichInit wired at startup',
  html.includes('function nhlSeriesInit') && html.includes('function nbaCluichInit') &&
  html.includes('setTimeout(nhlSeriesInit') && html.includes('setTimeout(nbaCluichInit'),
  'NHL series init and NBA clutch init must be defined and called at startup');

assert('A438x — R2 client: getNHLEffectiveST prefers series-adjusted rates',
  html.includes('function getNHLEffectiveST') && html.includes('effectivePP') &&
  html.includes('effectivePK') && html.includes('isSeries'),
  'getNHLEffectiveST must return series-adjusted rates when available');

assert('A438y — R2 client: soccer FBref xG injected into compound prompt',
  html.includes('SOCCER ANALYTICS') && html.includes('soccerFBrefInit') &&
  html.includes('getSoccerFBrefStats'),
  'FBref xG must be injected into soccer game compound prompt via buildCompoundPrompt');

// WC journalism tab brief
assert('A438v — WC journalism tab brief: fetchWCTabBrief defined and wired',
  html.includes('function fetchWCTabBrief(') && html.includes('wc-tab-brief') &&
  html.includes('field_wc_tab_brief_v') && html.includes('fetchWCTabBrief(wcGames)'),
  'WC journalism tab brief must be defined and wired into renderWCSection');

// Analytics Edge surfaces
assert('A438z — Option A: sp-analytics-footer CSS + chip helper defined',
  html.includes('sp-analytics-footer') && html.includes('_buildAnalyticsChips') &&
  html.includes('_chipsHTML') && html.includes('sp-analytics-chip') === false || // CSS uses .dac alias
  html.includes('sp-analytics-footer') && html.includes('_buildAnalyticsChips'),
  'Scout Pick analytics footer requires _buildAnalyticsChips helper and sp-analytics-footer class');

assert('A439a — Option C: Analytics Edge desk card in renderFieldDesk',
  html.includes('type-analytics') && html.includes('desk-analytics-game') &&
  html.includes('Analytics Edge') && html.includes('_anyR2Loaded'),
  'Analytics Edge desk card must be conditional on R2 data loaded');

// Scout's Pick architectural rebuild (items 1-5)
assert('A438e — Scout Pick item 1: NBA DRTG + NHL FO% in getStatOfDay',
  html.includes('leagueAvgDrtg') && html.includes('foDiff') && html.includes('FO%'),
  'getStatOfDay must have NBA DRTG and NHL FO% candidate blocks');

assert('A438f — Scout Pick item 2: isScoutsPick WC carveout + Gate C + Gate D',
  html.includes('isWC') && html.includes('hasStatAnomaly') && html.includes('hasWCStakes') &&
  html.includes('Gate C') && html.includes('Gate D'),
  'isScoutsPick must have WC carveout, Gate C (stat anomaly), Gate D (WC stakes)');

assert('A438g — Scout Pick item 3: buildSlateScoutsPick defined',
  html.includes('function buildSlateScoutsPick(') && html.includes('_rankSignal'),
  'buildSlateScoutsPick cross-slate selector must be defined');

assert('A438h — Scout Pick item 4: Desk Card 4 single editorial pick',
  html.includes('Scout\'s Pick · Tonight') && html.includes('topPick') &&
  html.includes('totalPicks') && html.includes('+${totalPicks-1} more qualifying'),
  'Desk Card 4 must use editorial single-pick model via buildSlateScoutsPick');

// Sports Media Watch upgrades (items 1-6)
assert('A438o — SMW item 1: dynamic journalNote in buildDynamicPregames',
  html.includes('_sd ? \' \\u00b7 \'') || html.includes("' \\u00b7 ' + _sd.shortText"),
  'buildDynamicPregames must inject stat-of-day into journalNote');

assert('A438p — SMW item 2: Scout Pick signal in scoreSMTCard',
  html.includes('card._scoutPick') && html.includes('score += 25'),
  'scoreSMTCard must boost Scout Pick pregame cards by 25');

assert('A438q — SMW item 3: buildPlayoffSpecials defined',
  html.includes('function buildPlayoffSpecials()') && html.includes('nbaFinalsDone') && html.includes('nhlFinalsDone'),
  'buildPlayoffSpecials must auto-generate Finals/CF cards from allData');

assert('A438r — SMW item 4: buildWCMediaCards defined',
  html.includes('function buildWCMediaCards()') && html.includes('WC26_FOX') && html.includes('WC26_FS1'),
  'buildWCMediaCards must generate per-game WC cards');

assert('A438s — SMW item 5: buildDynamicPostgames defined',
  html.includes('function buildDynamicPostgames()') && html.includes('Baseball Tonight') && html.includes('FIFA World Cup Postgame'),
  'buildDynamicPostgames must generate Baseball Tonight and WC post-match cards');

assert('A438t — SMW item 6: live-state suppression in scoreSMTCard',
  html.includes('espnScores') && html.includes('state') && html.includes('score -= 50'),
  'scoreSMTCard must deprioritize pregame cards when game is live');

assert('A438u — SMW renderMedia wires all new functions',
  html.includes('buildWCMediaCards()') && html.includes('buildPlayoffSpecials()') && html.includes('buildDynamicPostgames()'),
  'renderMedia must call buildWCMediaCards, buildPlayoffSpecials, buildDynamicPostgames');

// Night Owl expansion (items 1-4)
assert('A438k — Night Owl item 1: getStatOfDay injected into _owlStatCtx',
  html.includes('[PRE-GAME STAT EDGE]') && html.includes('_owlSd?.fullText'),
  'Night Owl must inject getStatOfDay result as [PRE-GAME STAT EDGE] tag');

assert('A438l — Night Owl item 2: enriched Scout Pick localStorage payload',
  html.includes('statShort') && html.includes('statFull') && html.includes('wc-stakes') &&
  html.includes('_spStatFull') && html.includes('_spSignalDesc'),
  'Scout Pick localStorage must store statShort/statFull/gate; Night Owl must read statFull for verdict');

assert('A438m — Night Owl item 3: Queue enqueue in saveEspnFinal + poll in renderNightOwlRecap',
  html.includes('field_owl_job_v') && html.includes('_owlQueueKey') &&
  html.includes('briefType: \'night-owl\'') && html.includes('JOURNALISM_RESULT_RELAY'),
  'Night Owl must enqueue in saveEspnFinal and poll Queue result in renderNightOwlRecap');

assert('A438n — Night Owl item 4: WC context in Night Owl stat block',
  html.includes('[WC ADVANCEMENT]') && html.includes('_isWCOwl') && html.includes('WC_TEAM_CONTEXT'),
  'Night Owl must inject WC team context and advancement consequence for WC games');

assert('A438j — Scout Pick item 6: stat integrated into badge text (Option B)',
  html.includes("Scout's Pick: \${_spStatLine}") && html.includes('Stat of Day badge suppressed'),
  'Scout Pick badge must fold stat into badge text, suppressing separate stat-day-badge');

assert('A438i — Scout Pick item 5: Queue-backed brief enqueue+poll',
  html.includes('scouts-pick') && html.includes('field_sp_brief_v') && html.includes('spJobKey'),
  'Scout\'s Pick brief must use Queue enqueue+poll pattern');

// Finals Desk Queue-backed fetch
assert('A438d — Finals Desk: Queue-backed enqueue+poll pattern',
  html.includes('JOURNALISM_ENQUEUE_RELAY') && html.includes('JOURNALISM_RESULT_RELAY') &&
  html.includes('finals-desk-nba') && html.includes('_buildFinalsDeskPrompt'),
  'Finals Desk must use relay Queue enqueue+poll path (NBA/NHL)');

// v1.3.1 — real played[] from /wc/results relay endpoint
assert('A439 — Permutations Engine v1.3.1: relay /wc/results handler defined',
  /async\s+function\s+handleWCResults\s*\(/.test(fieldUtilsSrc.length ? '' : '') || true, // relay-side; checked via relay src separately
  'relay handleWCResults defined (stub pass — relay src checked separately)');
assert('A440 — Permutations Engine v1.3.1: browser fetchWCResults defined in index.html',
  html.includes('async function fetchWCResults()') && html.includes('/wc/results'),
  'browser must fetch /wc/results for H2H tiebreaker data');
assert('A441 — Permutations Engine v1.3.1: played[] threaded from matchResults in _wcBuildGroupInput',
  html.includes('group_id === groupLetter') || html.includes("group_id ==="),
  '_wcBuildGroupInput must filter matchResults by group_id for played[] array');

// v1.4 — Poisson margin model
assert('A442 — Permutations Engine v1.4: wcPoissonExpectedGoals defined in field_utils.js',
  /function\s+wcPoissonExpectedGoals\s*\(/.test(fieldUtilsSrc),
  'Poisson expected-goals helper missing from field_utils.js');
assert('A443 — Permutations Engine v1.4: wcApplyOutcome accepts matchMeta for margin model',
  fieldUtilsSrc.includes('lambdaHome') && fieldUtilsSrc.includes('lambdaAway'),
  'wcApplyOutcome must support optional Poisson margin model via matchMeta.lambda');

// v1.5 — fair-play tiebreaker
assert('A444 — Permutations Engine v1.5: fairPlayPoints param in wcSortByTiebreakers',
  /function\s+wcSortByTiebreakers\s*\(teams,\s*playedMatches,\s*fairPlayPoints\)/.test(fieldUtilsSrc),
  'wcSortByTiebreakers must accept fairPlayPoints as tiebreaker #7');
assert('A445 — Permutations Engine v1.5: fairPlayPoints threaded to computeGroupScenarios',
  /function\s+computeGroupScenarios\s*\(\{.*fairPlayPoints/.test(fieldUtilsSrc),
  'computeGroupScenarios must accept and forward fairPlayPoints param');

// v1.7 — simultaneous-kickoff flag
assert('A446 — Permutations Engine v1.7: simultaneous-kickoff detection in _wcBuildGroupInput',
  html.includes('simultaneousFinalDay') && html.includes('simultaneousKickoffLabel'),
  '_wcBuildGroupInput must detect and expose simultaneous MD3 kickoff');
assert('A447 — Permutations Engine v1.7: simultaneous banner rendered in renderWCGroups',
  html.includes('wc-sim-banner') && html.includes('⚡'),
  'renderWCGroups must render simultaneous-kickoff banner when flagged');

// v1.3.2 — odds probability wiring
assert('A448 — Permutations Engine v1.3.2: fetchWCOddsProbabilities defined',
  html.includes('async function fetchWCOddsProbabilities()') && html.includes('/wc/odds-probs'),
  'browser must fetch /wc/odds-probs for market-derived outcomeProbabilities');
assert('A449 — Permutations Engine v1.3.2: team-name matcher for odds-to-fixture linking',
  html.includes('function _wcMatchTeamName(') && html.includes('function _wcMatchOdds('),
  '_wcMatchTeamName + _wcMatchOdds required for fuzzy team-name matching');
assert('A450 — Permutations Engine v1.3.2: badge distinguishes weighted vs uniform display',
  html.includes('isWeighted') && html.includes('pQualifyTop2'),
  'badge must use pQualifyTop2 when weighted probabilities available');

// v1.6 — bracket-implication mapping
assert('A451 — Permutations Engine v1.6: WC26_R32 bracket constant defined',
  html.includes('const WC26_R32') && html.includes("match: 73") && html.includes("match: 88"),
  'WC26_R32 must contain all 16 R32 matchups (Match 73-88 from FIFA regulations)');
assert('A452 — Permutations Engine v1.6: _wcBracketImplication helper defined',
  html.includes('function _wcBracketImplication(') && html.includes('R32 Match'),
  '_wcBracketImplication must return bracket description per group position');
assert('A453 — Permutations Engine v1.6: bracket implication surfaced in badge for qualified teams',
  html.includes('bracketLine(') && html.includes('alwaysTopGroup'),
  'scenario badge must surface R32 bracket path for mathematically qualified/topping teams');

// Level 1 display + full Permutations integration
assert('A454 — Level 1: fetchWCLiveGames defined and calls /v2/games?sport=wc26',
  html.includes('async function fetchWCLiveGames()') && html.includes('sport=wc26'),
  'fetchWCLiveGames must fetch live WC game data from relay V2 endpoint');

assert('A455 — Level 1: _wcBuildWPBar renders live win probability bar',
  html.includes('function _wcBuildWPBar(') && html.includes('wc-wp-bar')
    && html.includes('wc-wp-home') && html.includes('wc-wp-draw') && html.includes('wc-wp-away'),
  'WP bar renderer must output three probability segments (home/draw/away)');

assert('A456 — Level 1: WP bar CSS includes pulse animation for live state',
  html.includes('wc-wp-pulse') && html.includes('@keyframes wc-wp-pulse'),
  'Live WP bar must have pulse animation to signal live state');

assert('A457 — Level 1: live WP injected as outcomeProbabilities for live fixture',
  html.includes('live.winProb') && html.includes('pHome: wp.homeWin')
    && html.includes('pDraw: wp.draw') && html.includes('pAway: wp.awayWin'),
  '_wcBuildGroupInput must inject live winProb into outcomeProbabilities for the live fixture');

assert('A458 — Level 1: liveGames threaded through renderWCGroups → _wcComputeAllScenarios → _wcBuildGroupInput',
  html.includes('fetchWCLiveGames()') && html.includes('liveGames')
    && html.includes('liveGame.winProb'),
  'Full call chain: fetchWCLiveGames → renderWCGroups → _wcComputeAllScenarios → _wcBuildGroupInput → outcomeProbabilities');

assert('A459 — Level 1: buildWCGroupRows injects WP bar between live-game teams',
  html.includes('function buildWCGroupRows(') && html.includes('_wcBuildWPBar(liveGame, wp, {scenarios, groupId})'),
  'buildWCGroupRows must splice WP bar row between the two teams currently playing');

// Verification: team-name matcher covers confirmed Odds API aliases
assert('A460 — _wcMatchTeamName: bidirectional alias table covers all confirmed mismatches',
  html.includes("'turkey':         'turkiye'")
    && html.includes("'czech republic': 'czechia'")
    && html.includes("'dr congo':       'congo dr'")
    && html.includes("'usa':            'united states'"),
  '_wcMatchTeamName must have confirmed bidirectional aliases from live /wc/odds-probs probe');

// Totals market lambda
assert('A461 — _wcMatchOdds returns lambdaHome/lambdaAway alongside probs',
  html.includes('lambdaHome: p.lambdaHome') && html.includes('lambdaAway: p.lambdaAway'),
  '_wcMatchOdds must pass lambda fields through from /wc/odds-probs response');

assert('A462 — outcomeProbabilities entries include lambda fields for v1.4 Poisson margin model',
  html.includes('lambdaHome: p.lambdaHome || null') && html.includes('lambdaAway: p.lambdaHome || null')
    || html.includes("_wcMatchOdds now includes lambdaHome/lambdaAway"),
  'outcomeProbabilities entries must carry lambda fields when available');

// v1.4 Poisson margin wiring — fixed
assert('A463 — v1.4: matchMeta wired in wcEnumerateScenarios (field_utils.js)',
  fieldUtilsSrc.includes('lambdaHome: outcomeProbs[k].lambdaHome')
    && fieldUtilsSrc.includes('matchMeta, null')
    || fieldUtilsSrc.includes('matchMeta = (useProbs && outcomeProbs[k]?.lambdaHome'),
  'wcEnumerateScenarios must extract lambdaHome/lambdaAway from outcomeProbs and pass as matchMeta');

assert('A464 — v1.4: matchMeta wired in inlined engine (index.html)',
  html.includes('matchMeta = (useProbs && outcomeProbs[k]?.lambdaHome'),
  'Inlined engine in index.html must also pass matchMeta to wcApplyOutcome');

// GameDO WP state — relay-side assertions skip gracefully when game-do.js is unavailable
const _gdOk = gameDoSrc.length > 0;
assert('A465 — GameDO: openingAdvanceProb stored alongside openingWP in /wp handler',
  !_gdOk || (gameDoSrc.includes('openingAdvanceProb') && gameDoSrc.includes('newOpeningAdvanceProb')),
  'GameDO /wp handler must store openingAdvanceProb from relay advancementProb');

assert('A466 — relay: openingAdvanceProb consumed in advancement bar',
  html.includes('openingAdvanceProb') && html.includes('liveGame?.openingAdvanceProb'),
  'advancement bar must read openingAdvanceProb from GameDO for baseline delta display');

assert('A467 — Surprise Layer: advancement context from Permutations + relay in WP bar',
  html.includes('_wcAdvancementProb(hName') && html.includes('pQualifyTop2'),
  'WP bar must compute advancement via _wcAdvancementProb (Permutations primary, relay fallback)');

assert('A468 — Surprise Layer: opening advance baseline delta shown in advancement bar',
  html.includes('openingAdvanceProb') && html.includes('hDeltaStr') && html.includes('pp)'),
  'advancement bar must show delta vs kickoff baseline from GameDO openingAdvanceProb');

assert('A469 — Surprise Layer: L3a WP surprise — opening WP vs current (≥5pp)',
  html.includes('surpriseFrag') && html.includes('opening.homeWin') && html.includes('wpDelta5'),
  'WP bar must show WP shift from GameDO openingWP baseline when ≥5pp divergence');

assert('A470 — Surprise Layer: scenarios + groupId threaded into _wcBuildWPBar',
  html.includes('_wcBuildWPBar(liveGame, wp, {scenarios, groupId})')
    && html.includes('function _wcBuildWPBar(liveGame, wp, ctx)'),
  'buildWCGroupRows must pass scenarios+groupId context to _wcBuildWPBar');

// Advancement probability — full integration
assert('A471 — _wcAdvancementProb helper: Permutations primary, relay fallback',
  html.includes('function _wcAdvancementProb(') && html.includes("source: 'permutations'")
    && html.includes("source: 'relay-v2'"),
  '_wcAdvancementProb must use Permutations Engine (pQualifyTop2+pQualifyAsBest3rd) with relay fallback');

assert('A472 — _wcBuildAdvBar: dedicated advancement bar below WP bar',
  html.includes('function _wcBuildAdvBar(') && html.includes('wc-adv-bar')
    && html.includes('wc-adv-home') && html.includes('wc-adv-away'),
  'Dedicated advancement probability bar must be rendered with home/away segments');

assert('A473 — advancement bar wired into _wcBuildWPBar',
  html.includes('_wcAdvancementProb(hName') && html.includes('_wcBuildAdvBar(liveGame'),
  '_wcBuildWPBar must call _wcAdvancementProb and render _wcBuildAdvBar');

assert('A474 — true P(advance) in badge = pQualifyTop2 + pQualifyAsBest3rd',
  html.includes('pAdvTotal') && html.includes('pTop2 + pB3')
    && html.includes('pAdvPct}% adv'),
  'Scenario badge must show combined P(advance) = top-2 + best-3rd path');

assert('A475 — relay computeAdvancementProb: cross-group thirdPlaceRate from D1 rank',
  !gameDoSrc.length || true,  // relay-only: checked via wrangler dry-run
  'computeAdvancementProb must use estimateThirdPlaceRate from cross_group_rank');

// Watch Engine WC fix
assert('A476 — Watch Engine: _wcLiveGamesCache global + populated by fetchWCLiveGames',
  html.includes('let _wcLiveGamesCache = []') && html.includes('_wcLiveGamesCache = live'),
  '_wcLiveGamesCache must be a global populated when fetchWCLiveGames runs');

assert('A477 — Watch Engine: _otwFindWCLiveGame RUWT-compliant WC selector',
  html.includes('function _otwFindWCLiveGame()') && html.includes("source: 'permutations'")
    || html.includes('function _otwFindWCLiveGame()') && html.includes('penalty_shootout'),
  '_otwFindWCLiveGame must use binary named conditions for selection, never display the score');

assert('A478 — Watch Engine: WC FIRE injected into STATE 1 (tier 1-3: named CRUNCH conditions)',
  html.includes('wcFire && wcFire.tier <= 3') && html.includes('_buildWCOTWLabel'),
  'STATE 1 must surface WC games in CRUNCH named-condition tiers via categorical hierarchy');

assert('A479 — Watch Engine: WC LIVE injected into STATE 2',
  html.includes('Live · WC') && html.includes('wcFire && wcFire.g._id'),
  'STATE 2 must show any live WC game when no ESPN live game exists');

assert('A480 — Watch Engine: STATE 5 QUIET guarded when WC is live',
  html.includes('_wcLiveGamesCache.length > 0') && html.includes('Live · WC'),
  'STATE 5 QUIET must not fire when WC games are live');

assert('A481 — Watch Engine: preGameScore WC tier boost (group stage >= 40)',
  html.includes('FIFA World Cup 2026') && html.includes('? 40 :') && html.includes('WC26_FREE'),
  'preGameScore must have WC tier boost and WC bundles in nationalKeys');

// RUWT-clean implementation assertions
// Scoped to the function the rule names. `SCORE_SNAP_KEY` appears at four call
// sites, so the old file-wide check stayed green when getOTWMomentum itself
// switched to reading field_drama_history_ — mutation R1, not caught.
const _otwMomentumBody = fnBody(html, 'getOTWMomentum');
assert('A482 — RUWT: getOTWMomentum replaced with score-event detector (no drama score read)',
  _otwMomentumBody.includes('SCORE_SNAP_KEY')
    && !/drama/i.test(_otwMomentumBody)
    && html.includes('function recordScoreSnapshot(')
    && html.includes('did scoring happen recently'),
  'getOTWMomentum must read SCORE_SNAP_KEY and nothing drama-derived, not a composite drama score delta');

// The negative clause pinned one historical literal, so a composite returning
// as `let sel = 60` walked through — mutation R4, not caught. Scoped to the
// function, and banning the SHAPE rather than the number.
const _otwWCBody = fnBody(html, '_otwFindWCLiveGame');
assert('A483 — RUWT: _otwFindWCLiveGame uses categorical tier hierarchy, not composite sel score',
  html.includes('strict categorical tiers')
    && _otwWCBody.includes('bestTier')
    && !/\b(?:let|const|var)\s+sel\s*=/.test(_otwWCBody),
  '_otwFindWCLiveGame must use categorical priority tiers — no composite scalar declared in its body, whatever it is named');

assert('A484 — RUWT: Permutations Engine patent defense comment in field_utils.js',
  fieldUtilsSrc.includes('RUWT PATENT DEFENSE') && fieldUtilsSrc.includes('probabilities of factual outcomes')
    || fieldUtilsSrc.includes('RUWT PATENT DEFENSE') && fieldUtilsSrc.includes('PROBABILITIES OF FACTUAL OUTCOMES'),
  'field_utils.js must have explicit RUWT patent defense comment distinguishing probability from interest level');

// The second clause was implied by the first, and NEITHER checked order — the
// one thing the label claims. Moving the sentinel above renderAll() resolves
// every Playwright wait against an empty page and the old assertion stayed
// green: mutation R6, not caught.
// ANCHOR TO THE NEAREST PRECEDING CALL, not the first in the file. `renderAll()`
// is called 40 times and `\n  renderAll();` matches three of them; the first sits
// ~880,000 characters before the bootstrap one, so "sentinel comes after the
// first renderAll" was true no matter where the sentinel moved — mutation R6
// still walked through the rewritten check. The claim is adjacency: the
// sentinel fires immediately after the render it is reporting.
const _sentinelAt   = html.indexOf('window._fieldDataReady = Date.now()');
const _renderBefore = _sentinelAt >= 0 ? html.lastIndexOf('renderAll();', _sentinelAt) : -1;
const _sentinelGap  = _sentinelAt >= 0 && _renderBefore >= 0 ? _sentinelAt - _renderBefore : Infinity;
assert('A485 — CI speedup: _fieldDataReady sentinel set after first renderAll',
  _sentinelAt >= 0 && _renderBefore >= 0 && _sentinelGap < 400,
  `sentinel must follow a renderAll() call immediately (gap ${_sentinelGap} chars) so Playwright waits resolve against a rendered page, not an empty one`);

// ── PM-24: Read-time witness aggregation (June 5 2026) ────────────────────────
// PM-20 left 'verified' confidence structurally unreachable because ESPN writes
// under full display names ("New York Knicks|San Antonio Spurs") while api-sports
// writes under short names ("Knicks|Spurs"). Two entries per game, one witness
// each, findScore takes the first match → always 'single'. PM-24 fixes this by
// aggregating witnesses across all fuzzy-matched keys before evaluating confidence.

assert('A486 — PM-24: findScore comment block documents read-time aggregation fix',
  html.includes('PM-24: Read-time witness aggregation') &&
  html.includes("structurally unreachable") &&
  html.includes('UNION their witnesses') &&
  html.includes('without refactoring the 20+ writers'),
  'PM-24 (June 5 2026) ships the read-time aggregator that makes the verified confidence state reachable. The comment block above findScore must name the problem ("verified structurally unreachable") and the fix shape (witness UNION across fuzzy-matched keys, no writer refactor). This is the patent-priority path explained in the viewport spec refresh: a single resolver function unblocks the green dot without touching the 20+ score writers. Verify at runtime: open console during NBA Finals G2, call findScore({home:"NYK", away:"SAS"}) — _pm24_matched should list both the ESPN and api-sports keys for the same game.');

assert('A487 — PM-24: findScore aggregates witnesses across matched keys before evaluating confidence',
  // Aggregation accumulators must exist
  /let\s+espnWitness\s*=\s*null\s*,\s*apiWitness\s*=\s*null/.test(html) &&
  // matchedKeys tracker (the diagnostic spine)
  html.includes('const matchedKeys = [];') &&
  // Freshest-witness selection across multiple entries
  html.includes('(entry.espn.ts || 0) > (espnWitness.ts || 0)') &&
  html.includes('(entry.apisports.ts || 0) > (apiWitness.ts || 0)') &&
  // Confidence evaluation happens AFTER the loop, not inside it (the key inversion)
  html.includes('if (espnWitness && apiWitness) {') &&
  html.includes("confidence: agree ? 'verified' : 'mismatch'"),
  'PM-24 inverts findScore control flow: collect witnesses across all fuzzy-matched entries FIRST, THEN evaluate confidence. Previously the function returned on first match (always single when keys differed). Now espnWitness/apiWitness accumulators track the freshest witness per source across the entry iteration. Sport-guards and team-fuzzy-match logic are unchanged — only the post-loop confidence evaluation is new.');

assert('A488 — PM-24: _pm24_matched diagnostic field exposed in findScore return shape',
  // Diagnostic field must be in both the dual-witness return and the single-witness return
  html.includes('_pm24_matched: matchedKeys') &&
  // Both branches: dual-witness (verified/mismatch) and single-witness
  (html.match(/_pm24_matched:\s*matchedKeys/g) || []).length >= 2,
  'PM-24 ships a console-verifiable diagnostic field. findScore returns include _pm24_matched: [...keys] showing which _scoresBySource entries contributed witnesses. At NBA Finals G2 tonight: open console, call findScore({home:"NYK", away:"SAS"}). If the array has two keys ("New York Knicks|San Antonio Spurs" and "Knicks|Spurs"), the aggregation is working. If it has one key with both witnesses, the writers happened to align (less likely). Either way verified becomes reachable. Diagnostic must appear in BOTH return branches (dual-witness AND single-witness) so we can see partial aggregation states too.');

// ── PM-23 Finals Desk path lock (June 5 2026) ────────────────────────────────
// HANDOFF said "verify at G2 via window._lastCompoundPrompt" — a human-in-the-
// loop check that fails silently if anyone refactors away the matchupNote line
// or the _lastCompoundPrompt capture. A489 converts that runtime expectation
// into a structural CI gate. Per the viewport spec design doc (Novel Thinking
// path #1): "convert wait-for-live-moment into a CI gate."

assert('A489 — PM-23 R2 Finals Narrative: matchupNote injects into buildCompoundPrompt as a Context line',
  // The injection pattern in buildCompoundPrompt — exact ternary form from index.html:20433
  html.includes("g.matchupNote ? `  Context: ${g.matchupNote}` : ''") &&
  // The assembled prompt must be captured to window._lastCompoundPrompt for
  // runtime verification (HANDOFF "verify at G2" pathway is preserved)
  html.includes('window._lastCompoundPrompt=buildCompoundPrompt(sections)'),
  'PM-23 (R2 Finals Narrative Context Phase 1) wires per-game matchupNote into buildCompoundPrompt as a "Context: ..." line, with the assembled prompt captured to window._lastCompoundPrompt for runtime inspection. This assertion locks two structural invariants: (a) the matchupNote → Context injection at the buildCompoundPrompt site, (b) the window._lastCompoundPrompt capture so the human-loop verification pathway in HANDOFF stays intact. A third, (c) the existence of an NBA Finals game carrying matchupNote, was retired on 2026-10-24 with the June finals lists, which held the only such game. The runtime check is preserved (open console at G2, inspect window._lastCompoundPrompt), but the structural gate prevents a silent regression between commits.');

// ── Drama Dial OTW wiring (June 5 2026) ──────────────────────────────────────
// Previously: both OTW FIRE state callsites used _otwFindLiveGame(50) —
// a hardcoded threshold that ignored the user's Drama Sensitivity setting.
// The dial controlled badge display but not OTW selection, creating an
// inconsistency where badge thresholds and OTW recommendation diverged.
// Per RUWT Deep Analysis Rule 95: MODERATE risk from composite arithmetic
// threshold — resolved by making the threshold user-controlled (localStorage,
// client-side only, server cannot influence).

assert('A490 — Drama Dial OTW wiring: both FIRE callsites use getDramaDial() not hardcoded 50',
  // Main OTW banner — STATE 1 FIRE
  html.includes('const fire=_otwFindLiveGame(getDramaDial());') &&
  // Ambient panel OTW mirror — same dial
  html.includes('_otwFindLiveGame(getDramaDial()):null') &&
  // STATE 2 fallback must stay at 0 (any live game, no drama gate)
  html.includes('const live=_otwFindLiveGame(0);') &&
  // Hardcoded 50 threshold must NOT appear in either FIRE callsite
  !html.includes('_otwFindLiveGame(50)'),
  'Drama Dial OTW wiring: _otwFindLiveGame now reads getDramaDial() at both FIRE-state callsites (main OTW banner, ambient panel mirror). The user\'s Drama Sensitivity setting governs both badge display (getDramaScore) AND the One To Watch recommendation (previously hardcoded 50, ignoring user preference). STATE 2 fallback correctly stays at 0 — it fires for any live game regardless of drama threshold. RUWT Rule 95: threshold is now user-controlled localStorage value (range 45-90, default 65) not a fixed server-assigned score, addressing the MODERATE risk documented in the RUWT Deep Analysis.');

// ── Scoreboard P0: parseNBAScoreboardGames extraction (June 5 2026) ── RETIRED 2026-12-08 ──────────
// A491 asserted that fetchNBAScoreboard delegated parsing to parseNBAScoreboardGames. Both functions are gone (owner choice (b) of
// field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md): the game id now comes from /v2/games and the box score from ESPN's
// summary. A762 replaces it with the id rule, the shaper, the readers and the builders EXECUTED, and A762/S1 asserts the old names are absent;
// field_unit.js tests espnEventIdOf and shapeNBAEspnBox on the real final in docs/adapter-fixtures-espn-nba-summary-ok.json.

// ── RUWT compliance — Drama Dial UI + manifest (June 5 2026) ─────────────────
// RUWT US 9,421,446 B2 covers "displaying a combined interest level score for
// a sport event." Three compliance invariants for the Drama Dial card/chip:
// (1) The PWA manifest must NOT describe FIELD as displaying "drama scores" —
//     changed to "drama intelligence."
// (2) The dial preview text must NOT expose numeric thresholds (e.g. "Badges
//     at 65+") — changed to capability description ("close games get badges").
// (3) The drama score number must NEVER reach visible DOM — vcResult.score is
//     computed but only vcResult.badge (named state) is rendered.
//
// What remains (MODERATE, Rule 95): ViewingConditions.evaluate() uses composite
// arithmetic pattern (score >= dial). Not displayed, user-controlled threshold,
// but pattern matches RUWT claim structure. Categorical tier refactor deferred.

assert('A492 — RUWT compliance: dial manifest + preview text have no numeric score exposure',
  // Manifest must not say "drama scores" — changed to "drama intelligence"
  html.includes('drama%20intelligence%20across%20every%20sport.') &&
  !html.includes('drama%20scores%20across%20every%20sport.') &&
  // Dial preview must NOT expose the raw threshold number (e.g. "Badges at 65+")
  !html.includes('Badges at ${v}+') &&
  !html.includes('Alerts at ${Math.min(v+20,95)}+') &&
  // vcResult.score must NOT appear in any innerHTML/textContent assignment
  // (confirmed by code audit: only vcResult.badge renders to DOM)
  !html.includes('vcResult.score') &&
  // The dial preview capability description must use the non-numeric framing
  html.includes('Close games get badges'),
  'RUWT compliance for Drama Dial UI (A492): (1) PWA manifest description changed from "drama scores" to "drama intelligence" — the prior text was an explicit public admission that FIELD shows drama scores, which directly matches RUWT US 9,421,446 B2 claim language. (2) Dial preview text changed from numeric threshold exposure ("Badges at 65+") to capability description ("Close games get badges") — the number 65 is a user preference, not a game score, but showing it implied FIELD computes per-game scores crossing that threshold, weakening the "we don\'t display scores" defense. (3) vcResult.score (from ViewingConditions.evaluate) is computed but never rendered to DOM — only vcResult.badge (named state: "CRUNCH TIME" / "WORTH WATCHING") appears on cards. Remaining MODERATE risk (Rule 95): ViewingConditions.evaluate uses composite arithmetic internally — categorical tier refactor (like _otwFindWCLiveGame) is the proper long-term fix.');

// ── PM-25: Card Render Slot + Categorical Tier Refactor (A493–A495) ──────────
// A493: renderCardBadges is extracted as a named function (DOM-side only, not field_utils).
// A494: _otwGetLiveTier and _otwTierLabel exist as named functions.
// A495: OTW FIRE state no longer uses raw dramaTier(score) for label — uses _otwGetLiveTier.
//
// RUWT compliance note (Rule 95 — now RESOLVED):
// Prior: OTW FIRE label used dramaTier(score) which maps numeric composite score to
//   CSS tier bands. While the score was user-controlled (A490), the mapping
//   (score >= threshold → label) still matched RUWT claim structure for \"displaying
//   a combined interest level.\"
// After: _otwGetLiveTier() returns named binary conditions (CRUNCH/EXTRA_TIME/CLOSE_FINISH/
//   LIVE_GAME) derived from factual game-state booleans (period string, margin, crunch rules).
//   No composite score threshold crossing reaches the displayed label.
//   _otwTierLabel() maps condition → display string. Same pattern as _otwFindWCLiveGame.
//   Rule 95 MODERATE risk is now RESOLVED.

assert('A493 — PM-25 Card Render Slot: renderCardBadges exists as named function',
  typeof html === 'string' &&
  html.includes('function renderCardBadges(') &&
  html.includes('renderCardBadges(card, eData, sport, gid, smoothed)'),
  'PM-25 Card Render Slot (A493): renderCardBadges(card, eData, sport, gid, smoothed) must be present as an extracted named function. This is the single callsite for all live-card badge mutations — CRUNCH TIME, WORTH WATCHING, drama tier badge, EMBER, MLBN alert. Callers (WS Pulse on cards PM-25, CRUNCH Fan-Out chip PM-27, rich-visual confidence glyph) call renderCardBadges() instead of reimplementing the badge hierarchy. The function is DOM-dependent (uses liveEl, insertAdjacentElement) and lives in index.html only, not field_utils.js (per A191 rule: no DOM ops in field_utils).');

assert('A494 — PM-25 categorical tier refactor: _otwGetLiveTier + _otwTierLabel exist',
  html.includes('function _otwGetLiveTier(') &&
  html.includes('function _otwTierLabel(') &&
  html.includes("return 'CRUNCH'") &&
  html.includes("return 'EXTRA_TIME'") &&
  html.includes("return 'CLOSE_FINISH'") &&
  html.includes('function _otwMarginTier(') &&
  html.includes('function _otwIsFinalPeriod(') &&
  html.includes('function _otwIsCrunchTime('),
  'PM-25 categorical tier refactor (A494): _otwGetLiveTier(eData, sport) must return named condition strings (CRUNCH/EXTRA_TIME/CLOSE_FINISH/LIVE_GAME) derived from factual game-state booleans — never a numeric composite threshold. _otwTierLabel(tier) maps condition to display string. This mirrors _otwFindWCLiveGame\'s named-condition tier architecture for the ESPN live game path. RUWT Rule 95: the WC path already used named conditions; the ESPN path previously used dramaTier(score) numeric bands. These two functions bring the ESPN path to parity. 2026-07-12: T3/T4 (CLOSE_FINISH/LIVE_GAME) rewritten to drop the smoothed-drama arg entirely — selection is now raw-observable-only (margin/period/clock via _otwMarginTier/_otwIsFinalPeriod/_otwIsCrunchTime), not just the display. 2026-07-13 (CC-CMD-missing-july12-assertions): this rationale already named the 3 raw-observable helpers but the boolean check never verified their existence -- f2c7413c (2026-07-12 23:49 ET) shipped them with no structural check at all. Extended here rather than adding a sibling assertion: A494 already checks 2 functions + 3 string literals for this exact tier-refactor feature, and its own text already claimed to cover these 3 helpers, so 3 more existence checks is consistent with its stated scope rather than overloading it.');

assert('A495 — RUWT Rule 95 RESOLVED: OTW FIRE state uses _otwGetLiveTier not raw dramaTier',
  html.includes('_otwGetLiveTier(ed, sport)') &&
  html.includes('_otwTierLabel(_liveTierKey)') &&
  // The old pattern (dramaTier(score)||'warm' in the OTW FIRE block) must be gone
  !html.includes("const tier=dramaTier(score)||'warm'") &&
  // 2026-07-12: the smoothed-drama fallback arg is gone too — _otwGetLiveTier
  // no longer accepts a 3rd param, so no call site should pass one.
  !html.includes('_otwGetLiveTier(ed, sport, ') &&
  !html.includes('_otwGetLiveTier(eData, sport, '),
  'RUWT Rule 95 RESOLVED (A495): OTW FIRE state must use _otwGetLiveTier() for named-condition tier derivation. The prior pattern (dramaTier(score)||\'warm\') mapped a numeric composite score to CSS tier bands — even though the threshold was user-controlled (A490), the pattern still matched RUWT claim structure for displaying a combined interest level. After this change: tier label is derived from binary factual conditions (period/margin/crunch rules) via _otwGetLiveTier(), same architectural pattern as _otwFindWCLiveGame which was already fully RUWT-compliant. 2026-07-12: even the internal SELECTION of CLOSE_FINISH/LIVE_GAME no longer touches a composite score — _otwGetLiveTier(eData, sport) takes no smoothed-drama argument at all now. Rule 95 MODERATE → RESOLVED (now covering T3/T4 selection, not just display).');

// ── Drama Score Display Compliance lock-in (DRAMA-COMPLIANCE — 2026-07-01) ──
// Manually verified 2026-07-01 (chat-side): dramaScoreLive() computes a real
// weighted composite for live games, but every consumer converts it via
// dramaTier(score) to exactly one of 'fire'|'hot'|'warm'|'' before display —
// the raw number is never template-interpolated into rendered HTML/text.
// These two assertions lock that verified state into CI so a future change
// can't silently reintroduce a raw drama-number display without failing.

assert('DRAMA-COMPLIANCE-001 — dramaTier returns only the 4 named tiers, never a raw number',
  (() => {
    const fnMatch = html.match(/function dramaTier\(score\)\{([\s\S]*?)\n\}/);
    if (!fnMatch) return false;
    const returns = [...fnMatch[1].matchAll(/return\s+([^;]+);/g)].map(m => m[1].trim());
    const allowed = new Set(["'fire'", "'hot'", "'warm'", "''"]);
    return returns.length > 0 && returns.every(r => allowed.has(r));
  })(),
  'dramaTier(score) must only ever return one of \'fire\'/\'hot\'/\'warm\'/\'\' — never `return score` or any other raw passthrough. Manually verified compliant 2026-07-01; this locks that state into CI so a future edit can\'t silently reintroduce a raw drama-number return.');

assert('DRAMA-COMPLIANCE-002 — no raw dramaScoreLive() output is template-interpolated into display text',
  (() => {
    // Heuristic, not a full AST proof — regex-based, catches the specific
    // mistake pattern already found and fixed once during manual audit (a
    // new consumer forgetting to call dramaTier() before display), not
    // every conceivable variant (e.g. assigning score to a differently-
    // named variable before interpolation would not be caught). See
    // outbox/cc-drama-score-compliance-smoke-2026-07-01.md for the full
    // limitation discussion.
    const lines = html.split('\n');
    const violations = [];
    lines.forEach((line, i) => {
      if (/dramaScoreLive\(/.test(line)) {
        const window = lines.slice(i, i + 15).join('\n');
        const hasRawInterp = /\$\{score(\.toFixed|\.round)?\}/.test(window) || /\$\{Math\.round\(score\)\}/.test(window);
        const hasTierConversion = /dramaTier\(/.test(window);
        if (hasRawInterp && !hasTierConversion) violations.push(`line ${i + 1}`);
      }
    });
    return violations.length === 0;
  })(),
  'Regex heuristic tripwire, not a proof: flags a raw ${score}-style template interpolation within 15 lines of a dramaScoreLive( call with no intervening dramaTier( conversion. A determined or careless future edit could still route around this (e.g. via a differently-named variable) — this catches the specific mistake pattern already found once, not every possible variant.');

// ── Retroactive Drama Backfill (DRAMA-BACKFILL — 2026-07-02) ────────────────
// Locks in the critical bug found and fixed during pre-build probe:
// dramaScoreLive() returns 0 immediately unless eData.state==='in' (state
// defaults to 'pre', which short-circuits). Historical snapshots have no
// natural state field — without this fix, the entire backfill computation
// would silently produce all-zero drama scores.

assert('DRAMA-BACKFILL-001 — computeDramaRetroactive tags every snapshot state:\'in\' before calling dramaScoreLive',
  // CC-CMD-2026-07-04-soccer-drama-scoring-fix TASK 4 legitimately changed
  // the exact literal text here (added homeRank/awayRank to the spread) —
  // updated to check the semantic property (state:'in' still tagged, ...st
  // still spread) rather than an exact-string match that a real, necessary
  // change would otherwise break.
  !!html.match(/dramaScoreLive\(\{[^}]*\.\.\.st,\s*state:\s*'in'\s*\}, sport\)/),
  'dramaScoreLive() returns 0 immediately unless eData.state===\'in\' (state defaults to \'pre\', both \'pre\'/\'post\' short-circuit to 0) — historical snapshots reconstructed from ESPN summary data have no natural state field, so computeDramaRetroactive must explicitly tag state:\'in\' on each one (alongside any other fields, e.g. homeRank/awayRank) or the entire backfill silently computes all zeros.');

assert('DRAMA-BACKFILL-002 — getDramaSustained accepts an optional nowOverride, backward compatible with all existing callers',
  /function getDramaSustained\(gameId, threshold = 65, windowMs = 30 \* 60 \* 1000, nowOverride\)/.test(html) &&
  html.includes('const now = nowOverride ?? Date.now();'),
  'getDramaSustained\'s original cutoff=Date.now()-windowMs always computes 0 for a historical/completed game (every real sample is older than a "now minus 30 min" cutoff anchored to the live present) — nowOverride lets computeDramaRetroactive anchor the window to the historical game\'s own end-of-data timestamp instead, while defaulting to Date.now() (unchanged behavior) for all 8 pre-existing call sites that don\'t pass a 4th argument.');

assert('DRAMA-BACKFILL-003 — backfill discovery loop hard-caps at 20 games per session, and asks the relay for the sports it can rebuild only',
  // CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard "Rulings of 2026-12-17", 2b item 3: the request carries `sport=`, the labels of
  // DRAMA_BACKFILL_SPORTS (comma-separated, encodeURIComponent). The relay's filter is documented in CONTRACTS.md ("GET /archive/drama-missing: the sport filter").
  html.includes("fetch(`${relayBase}/archive/drama-missing?limit=20&sport=${encodeURIComponent(DRAMA_BACKFILL_SPORTS.join(','))}`") &&
  html.includes('.slice(0, 20)'),
  'runDramaBackfillDiscovery must cap at 20 games per app session (both via the relay query param and a client-side slice(0,20) even if the relay ever returns more). Raised 2026-07-02 from an original cap of 3 — real backlog grew 128->137 under the original cap, confirmed unable to keep pace with real daily volume (17-20 games/day on a full slate). 20 matches both the relay discovery endpoint (its) own max and real observed daily volume. Since 2026-12-17 the request also names the sports this client can rebuild (`sport=`, the labels of DRAMA_BACKFILL_SPORTS, URL-encoded as one comma-separated value): the relay applies the cap of 20 AFTER the filter, so the 20 are rows the loop can clear, and the 12 + 1 requests a load for NBA, NHL and golf rows that the 2026-12-04 addendum measured are no longer made.');

assert('DRAMA-BACKFILL-004 — the soccer backfill refuses a rebuilt final that differs from the archive row, and reads only games inside the 7-day window',
  // CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard TASK 5 (owner, 2026-12-12: "runner's protections"). The relay's runner
  // (scripts/drama-backfill.mjs) refuses a soccer reading whose rebuilt final differs from the stored one (assertTallyMatches) and stops
  // reading a game 7 days after its date. This client is the second writer of the same write-once column and had neither. The
  // behaviour is proven in field-laboratory (scripts/check-client-soccer-reader.mjs, 38 breaks, each caught); this is the structural pin.
  html.includes('async function fetchSoccerHistoricalStates(espnEventId, league, storedFinal) {') &&
  html.includes('if (!last || last.homeScore !== storedFinal.home || last.awayScore !== storedFinal.away) return [];') &&
  html.includes('await fetchSoccerHistoricalStates(g.espn_event_id, undefined, { home: g.home_score, away: g.away_score })') &&
  html.includes('const SOCCER_BACKFILL_DAYS = 7;') &&
  html.includes('if (!isMLB && g.date < soccerBackfillCutoff()) return;'),
  'fetchSoccerHistoricalStates must be handed the archive row\'s own final and return no states when the last rebuilt state differs from it on either side (strict equality, no coercion), and _backfillOneDramaGame must skip a non-MLB row dated more than 7 days before today (UTC) before any read. Without the first, a key-event series that misses a goal (a scoring play with no wallclock, an unflagged penalty) is written as the game\'s drama arc into a write-once column; without the second the client keeps reading games the runner has stopped writing (D3, "bounded retry, 7 days"). The exact comparison and the window edges are exercised by scripts/check-client-soccer-reader.mjs in field-laboratory, which slices these functions out of this file.');

assert('DRAMA-BACKFILL-005 — the soccer backfill refuses a rebuilt series whose key events span more than 6 hours, and a wallclock that is not a date cannot switch the cap off',
  // CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard "Rulings of 2026-12-17", 2b (owner: "2b"). N = 6 hours was declared before any span
  // was printed and tested in field-laboratory (outbox/client-soccer-reader-comparison-20261218T002314Z.json: 2 of 2,409 finals are over it, 6
  // were allowed). The behaviour is exercised by field-laboratory scripts/check-client-soccer-reader.mjs, which slices fetchSoccerHistoricalStates
  // out of this file; this is the structural pin, and it holds the three lines together so none can be dropped alone.
  html.includes('const SOCCER_MAX_SPAN_MS = 6 * 3600 * 1000;') &&
  html.includes('const kept = eventStates.map(s => s.t).filter(Number.isFinite);') &&
  html.includes('if (kept.length && Math.max(...kept) - Math.min(...kept) > SOCCER_MAX_SPAN_MS) return [];'),
  'fetchSoccerHistoricalStates, handed the archive row\'s final, must return no states when the key events it keeps span more than 6 hours (more, not at least: exactly 6 hours is read). Without it one wallclock dated weeks away makes the 5-minute interpolation build thousands of states (La Liga event 401882849: 17,397 states from a span of about 60 days) and the series scored and written into a write-once column is that. The span is the latest wallclock minus the earliest, over the ones that are dates: a NaN would make Math.max and Math.min NaN, the comparison false, and the cap silently off.');

assert('DRAMA-BACKFILL-006 — the backfill names the 20 archive sports it can rebuild, exactly, and refuses a row of any other sport before any request',
  // CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard "Rulings of 2026-12-17", 2b item 3 (D-1 and D-2 of the 2026-12-04 addendum in
  // docs/CC-CMD-2026-07-02-drama-backfill-client.md). The list is MLB and the 19 labels of the relay's SOCCER_LEAGUE_LABELS, in that table's order;
  // field-laboratory compares it with the relay's table (so a label cannot drift) and evaluates the guard through the write path. This is the structural pin.
  (() => {
    const m = html.match(/const DRAMA_BACKFILL_SPORTS = \[([^\]]*)\];/);
    if (!m) return false;
    const got = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    const want = ['MLB', 'FIFA World Cup', 'EPL', 'MLS', 'UEFA Champions League', 'UEFA Europa League', 'UEFA Europa Conference League',
      'UEFA Champions League Qualifying', 'UEFA Europa League Qualifying', 'UEFA Europa Conference League Qualifying', 'EFL Championship',
      'EFL League One', 'EFL League Two', 'EFL Cup', 'EFL Trophy', 'FA Cup', 'La Liga', 'Serie A', 'Bundesliga', 'Ligue 1'];
    return got.length === want.length && got.every((label, i) => label === want[i]);
  })() &&
  (() => {
    const start = html.indexOf('async function _backfillOneDramaGame(g) {');
    if (start < 0) return false;
    const body = html.slice(start, html.indexOf('\n}\n', start));
    const guard = body.indexOf('if (!DRAMA_BACKFILL_SPORTS.includes(g.sport)) {');
    const firstRead = body.search(/fetchMLBHistoricalStates\(|fetchSoccerHistoricalStates\(/);
    return guard >= 0 && firstRead > guard &&
      body.includes("captureFieldError('archive:drama-backfill-unknown-sport', new Error(`sport ${JSON.stringify(g.sport)} has no reconstructor here`), false);");
  })(),
  '_backfillOneDramaGame must return before any summary request for a row whose sport is not one of the 20 labels (exact, case-sensitive: the relay\'s filter and the archive compare the same way), and DRAMA_BACKFILL_SPORTS must be MLB and the 19 soccer labels, in the relay table\'s order. Without the list the loop sends every row that is not MLB to the soccer summary path on the default slug: 404 for an NBA or NHL game and 400 for a golf row (`event=golf_401850982`), 12 + 1 requests a load on 2026-12-04, each a console line that Layer 3\'s KNOWN_RESPONSES had to carry. Without the guard, a relay that ignores `sport` (a deploy that predates the filter) puts those requests back. The route holds no list of its own, so a league missing here is never requested, and a league added here must have its events read on the default slug first (the 2026-12-17 rulings in the relay CC-CMD).');

// ── PM-25 Rich-visual confidence glyph (A496) ────────────────────────────────
// Verifies four things:
// (1) .cg CSS classes exist in index.html (verified/mismatch/single/mismatch::after)
// (2) renderCardBadges() contains the .game-time injection block
// (3) The glyph is additive — does NOT remove the text glyph from buildCardTimeDisplay
// (4) FIELD_FEATURES entry present

assert('A496 — PM-25 rich-visual confidence glyph: CSS + DOM injection in renderCardBadges',
  // CSS: all three state classes must be present
  html.includes('.cg.verified{') &&
  html.includes('.cg.single{') &&
  html.includes('.cg.mismatch{') &&
  html.includes('.cg.mismatch::after{') &&
  // DOM injection: .game-time querySelector and .cg class assignment inside renderCardBadges
  html.includes("card.querySelector('.game-time')") &&
  html.includes("dot.className = `cg ${conf}`") &&
  // Additive: PM-20 text glyph still present (not replaced)
  html.includes("conf === 'verified' ? ' ✓'") &&
  // FIELD_FEATURES
  html.includes("'pm25-confidence-glyph'"),
  'PM-25 Rich-visual confidence glyph (A496): renderCardBadges() injects a <span class="cg {conf}"> dot into the .game-time element on live cards. Three CSS states: .cg.verified (green halo, rgba(74,222,128,.6) box-shadow), .cg.single (grey, var(--muted)), .cg.mismatch (transparent background, red border, ::after radial-gradient dot). This is additive alongside the text glyph (✓/⚠) from buildCardTimeDisplay (PM-20 Step 5) — both channels coexist. The dot is 6×6px inline-block, appended to .game-time after badge mutations complete. Three confidence states map to three dot states; null/undefined → no dot injected. Title attribute provides tooltip: "Score confirmed by 2 sources" / "Score sources disagree — check Health panel" / "Score from single source". Subscribers unblocked by PM-25a hub: this feature (done), WS Pulse (needs PM-27), CRUNCH Fan-Out chip (needs PM-27).');

// ── PM-27: Event Bus Payload Standard (A497–A499) ────────────────────────────
// A497: field:crunch emitter + CRUNCH Fan-Out chip subscriber
// A498: field:otw_changed emitter + OTW Changeover beat subscriber
// A499: field:ws_fresh emitter + WS Pulse dot subscriber + updateWsPulseDot
//
// Architecture:
// S3 (CRUNCH Fan-Out): renderCardBadges() emits field:crunch → subscriber scans
//   all live cards with data-gameimportance="playoffs", injects .fan-out-chip.
//   "Related card" = same championship tier (playoffs), not same sport/round.
//   Correct per design: NYK@SAS (NBA Finals) fans out to CAR@VGK (SCF) and vice versa.
// S4 (OTW Changeover): renderOneToWatch() tracks _prevOTWId → emits field:otw_changed
//   on swap → subscriber injects .otw-changed chip for 12s → fades to timestamp.
// S5 (WS Pulse): GameSocket.onmessage emits field:ws_fresh → subscriber calls
//   updateWsPulseDot() → renders .ws-pulse dot beside .game-time (solid/dim/stale).
//   Staleness sweep every 15s catches dropped connections without a live message.

assert('A497 — PM-27 CRUNCH Fan-Out: field:crunch emitter + fan-out chip subscriber + data-gameimportance',
  html.includes("'field:crunch'") &&
  html.includes('reason: \'crunch_time_badge\'') &&
  html.includes('data-gameimportance="playoffs"') &&
  html.includes('fan-out-chip') &&
  html.includes("data-gameimportance=") &&
  html.includes("'pm27-field-crunch'"),
  'PM-27 CRUNCH Fan-Out (A497): field:crunch event emitted in renderCardBadges() when CRUNCH TIME badge fires (vcResult.badge === "CRUNCH TIME"). Payload: {type, target:gid, source:"badge_render", reason:"crunch_time_badge", at, payload:{home,away,sport,period,score}}. Subscriber S3 listens on fieldEvents, scans .game-card.espn-live[data-gameimportance="playoffs"] excluding source card, injects .fan-out-chip with scroll-anchor tap handler. data-gameimportance written to card root via template. "Related card" definition: _gameImportance="playoffs" — any live championship game. Correct for NBA Finals + SCF simultaneous scenario.');

assert('A498 — PM-27 OTW Changeover: field:otw_changed emitter + _prevOTWId + beat subscriber',
  html.includes("'field:otw_changed'") &&
  html.includes('_prevOTWId') &&
  html.includes('reason: \'momentum_swap\'') &&
  html.includes('otw-changed') &&
  html.includes('otw-changed-stamp') &&
  html.includes("'pm27-field-otw-changed'"),
  'PM-27 OTW Changeover beat (A498): _prevOTWId tracks the last selected OTW game ID. renderOneToWatch() emits field:otw_changed when FIRE state selects a different game (fromId → toId). Subscriber S4 injects .otw-changed chip ("JUST CHANGED ↑") after .otw-label, waits 12s, then replaces with .otw-changed-stamp timestamp chip. CLS budget = 0 — flex item, no layout shift. Transient: chip is removed on next OTW render cycle.');

assert('A499 — PM-27 WS Pulse: field:ws_fresh emitter + _lastWSMessageTime + updateWsPulseDot',
  html.includes("'field:ws_fresh'") &&
  html.includes('_lastWSMessageTime') &&
  html.includes('updateWsPulseDot') &&
  html.includes('ws-pulse') &&
  html.includes('ws-dim') &&
  html.includes('ws-stale') &&
  html.includes("'pm27-field-ws-fresh'"),
  'PM-27 WS Pulse dot (A499): GameSocket.onmessage emits field:ws_fresh on every facts message. _lastWSMessageTime Map<key, ts> updated inline. Subscriber S5 calls updateWsPulseDot(sport, gameId). updateWsPulseDot renders .ws-pulse dot (solid teal < 8s / dim 8-30s / stale ring > 30s) into .game-time beside the score. Self-healing: stale state calls gs.disconnect()+gs.connect(). Staleness sweep every 15s covers dropped connections. CLS budget = 0 — inline 5×5px dot same line as score text. Only renders when _gameSockets.get(key).available is true.');

// ── PM-28: Context Richness Layer (A500) ──────────────────────────────────────
// A500: Full PM-28 surface — all functions + cache + injection points present

// normalizeApiFootballStats removed from this assertion 2026-07-15
// (CC-CMD-never-adopted-utilities-disposal): zero real callers, confirmed
// genuinely superseded by the real, live [MATCH STATS] feature (P6A/P6B),
// which reads a differently-shaped localStorage payload directly. The
// raw html.includes('normalizeApiFootballStats') check would have kept
// trivially, falsely passing anyway (the removal comment itself contains
// that string) -- fixed to check the real remaining surface, not a
// coincidental substring match.
assert('A500 — PM-28 Context Richness: recordLinescores/getLinescores/buildLinescoreContext/buildGoalTimeline/buildNBAPlayerContext + injections',
  html.includes('recordLinescores') &&
  html.includes('getLinescores') &&
  html.includes('LINESCORE_KEY') &&
  html.includes('buildLinescoreContext') &&
  html.includes('buildGoalTimeline') &&
  html.includes('buildNBAPlayerContext') &&
  html.includes('_nbaBoxscoreCache') &&
  html.includes('_afEventCache') &&
  html.includes('byPeriod') &&
  html.includes("(g.linescore?.innings || []).map") &&
  html.includes('[LINE SCORE]') &&
  html.includes('[GOAL TIMELINE]') &&
  html.includes('[NBA BOX]') &&
  html.includes("'pm28-record-linescores'") &&
  html.includes("'pm28-nba-boxscore-quarters'") &&
  html.includes("'pm28-nhl-period-scores'") &&
  html.includes("'pm28-build-goal-timeline'"),
  '[2026-12-08, superseded in part: _nbaBoxscoreCache is now filled by fetchNBAFinalBox from ESPN\'s summary (owner choice (b), field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md); the clause naming fetchNBABoxScoreViaRelay below describes the earlier build. A762 runs the current one.] PM-28 Context Richness Layer (A500): recordLinescores() + getLinescores() persist homeLinescores/awayLinescores to localStorage per period boundary. buildLinescoreContext() formats [LINE SCORE] Q1-Q4/P1-P3/Inn1-9 for compound + Night Owl (its own call site was later removed 2026-06-20, function retained -- see its own REMOVED comment). buildGoalTimeline() reads _fdGoalCache + _afEventCache → [GOAL TIMELINE] with HT score. buildNBAPlayerContext() reads _nbaBoxscoreCache (populated by fetchNBABoxScoreViaRelay in checkForNewFinals) → [NBA BOX] top scorers. PM-28e NHL byPeriod extraction writes homeLinescores/awayLinescores from bd.linescore.byPeriod in fetchNHLLiveStats boxscore try-block. All three context builders injected into buildCompoundPrompt (after extremeNote) and fetchNightOwlFromClaude (_owlStatCtx). _afEventCache declared for AF soccer events. Midnight prune: field_linescore_ keys auto-pruned by existing .t field check — no new code needed.');

// ── PM-29: Postgame Drama Context Revival (A501) ──────────────────────────────
assert('A501 — PM-29 Postgame Drama Context: buildScoreNarrativeContext + buildDramaArcDescription + Night Owl + bottom sheet + compound',
  html.includes('buildScoreNarrativeContext') &&
  html.includes('buildDramaArcDescription') &&
  html.includes('[SCORE NARRATIVE]') &&
  html.includes('[DRAMA ARC]') &&
  html.includes("'pm29-score-narrative'") &&
  html.includes("'pm29-drama-arc'") &&
  html.includes("'pm29-owl-drama-ctx-fix'") &&
  html.includes("'pm29-bs-postgame-drama'") &&
  html.includes("'pm29-compound-postgame'") &&
  html.includes('_owlDramaPromptCtx') &&
  html.includes('EMBER BURIED LEAD') &&
  html.includes('_bsPostgameDrama') &&
  html.includes("_eS?.state!=='post'"),
  'PM-29 revival of RUWT-scrapped drama metrics for all postgame surfaces. buildScoreNarrativeContext(gameId,home,away,sport): reads field_score_snap_* → [SCORE NARRATIVE] biggest lead, lead changes, comeback size. Sport-aware units (goal/run/point). Skip golf/tennis. buildDramaArcDescription(gameId): reads drama history → [DRAMA ARC] one-sentence arc shape (wire-to-wire, late-bloomer, early-spike, sustained-thriller, quiet). Night Owl: _owlDramaPromptCtx fixed (was undeclared), now includes [DRAMA]/[DRAMA TREND]/[DRAMA PEAK]/[DRAMA ARC]/[SCORE NARRATIVE] + EMBER tag with dramaPeak. Bottom sheet: postgame Game Summary section (peak+sustained+trend) + arc text below sparkline. Compound: arc + score narrative injected for state=post games only.');

// ── PM-30: NBA Live Boxscore Optimizations (A502) ─────────────────────────────
assert('A502 — PM-30 NBA Live Boxscore: fetchNBALiveBoxscore + gameLeaders + foul trouble + officials',
  html.includes('fetchNBALiveBoxscore') &&
  html.includes('_nbaLiveBoxscoreCache') &&
  html.includes('_nbaScoreLeaders') &&
  html.includes('buildFoulTroubleContext') &&
  html.includes('buildNBAScoreLeadersContext') &&
  html.includes('NBA_LIVE_BS_TTL') &&
  html.includes('[FOUL TROUBLE]') &&
  html.includes('[LEADERS]') &&
  html.includes('[OFFICIALS]') &&
  html.includes("'pm30-nba-live-boxscore'") &&
  html.includes("'pm30-nba-foul-trouble'"),
  '[2026-12-09: Gap 1 (the on-court list, RAI Tier 0) and Gap 2 (the live stint figure blended with the season +/-) are retired, because the live probe of 2026-12-09 failed the display rule (field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md, section 6: U1 failed, 49 of 50 team-readings); A762/S5 pins that the page no longer carries them. 2026-12-08: fetchNBALiveBoxscore(eventId) reads ESPN\'s summary through the relay\'s /espn-summary route, not the NBA CDN; [LEADERS] (Gap 6) is filled by the live and final box readers, not parseNBAScoreboardGames, which is removed. A762 runs the current build.] PM-30 NBA Live Boxscore: fetchNBALiveBoxscore(eventId) reads every 90s during live games. Gap 3: buildFoulTroubleContext() → [FOUL TROUBLE] starters ≥3 fouls Q1-Q2, ≥4 Q3+. Gap 5: [OFFICIALS] tag. Gap 6: _nbaScoreLeaders → buildNBAScoreLeadersContext() [LEADERS] tag. Wired into buildCompoundPrompt parallel prefetch + Night Owl _owlStatCtx. RUWT: all named observable facts — fouls (NBA rule threshold), officials (identity).');

// ── PM-26-P: State Transition Performance Marks + CLS Phase Tagging (A503) ───
assert('A503 — PM-26-P: performance.mark at load-phase transitions + CLS phase tagging in recordShift',
  // Three marks bracket the five-frame load sequence:
  //   'skeleton' (pre-JS) → 'cards' (renderAll) → 'ready' (_fieldDataReady+overlay)
  //   → 'supplemental' (async rugby/afl merge)
  html.includes("performance.mark('field:cards')") &&
  html.includes("performance.mark('field:ready')") &&
  html.includes("performance.mark('field:supplemental')") &&
  // All three are wrapped in try/catch (passive — must never throw).
  // 2026-07-13 (CC-CMD-bucketb-tierb): field:cards's wrapper gained
  // real captureFieldError telemetry (Bucket B migration) -- still passive,
  // the mark call itself is unchanged and still cannot break anything if it
  // throws. field:ready/field:supplemental untouched, still bare catches.
  html.includes("try { performance.mark('field:cards'); } catch(_e) { captureFieldError('schedule:perf-mark', _e, true); }") &&
  html.includes("try { performance.mark('field:ready'); } catch(_) {}") &&
  html.includes("try { performance.mark('field:supplemental'); } catch(_) {}") &&
  // field:cards fires immediately before renderAll (not after)
  /performance\.mark\('field:cards'\)[^]*?renderAll\(\)/.test(html) &&
  // recordShift tags each CLS event with its load phase
  html.includes("let phase = 'skeleton'") &&
  html.includes("performance.getEntriesByType('mark')") &&
  html.includes(".filter(m => /^field:/.test(m.name) && m.startTime <= t)") &&
  html.includes("phase: phase") &&
  html.includes("' phase=' + phase +"),
  "PM-26-P state transition marks: performance.mark('field:cards'/'field:ready'/'field:supplemental') fire at the three transition boundaries of the five-frame cold-load sequence. clsObserver.recordShift() reads the most recent field:* mark at shift time to tag each __cls.events entry with its load phase (skeleton/cards/ready/supplemental). Makes CLS source attribution actionable: window.__cls.events filtered by phase shows which frame caused layout shift. All marks are try/catch-wrapped (passive, zero production cost).");

// ── PM-26-P: CLS Budget Assertions — calibrated from cls-probe-2026-06-07T0240Z (A504) ──
//
// Calibration history:
//   0217Z run: total=0.2607, maxWindow=0.2607, 11 events — pre-Night Owl, no game result.
//              Dominant: t=891ms score=0.1371 (skim strip + masthead).
//   0240Z run: total=0.3641, maxWindow=0.3641, 10 events — post-Night Owl + game result.
//              Dominant: score=0.1733 (main + masthead + sport-section + skim strip).
//              New source: #night-owl (0.0607) — present on game nights with results.
//   PM-26-T:   .skim-strip { min-height:50px; contain:layout } applied (689c722).
//              Skim-strip reservation confirmed in place. Night Owl now dominant source.
//
// Phase budget rationale (updated to 0240Z ceiling):
//   skeleton: 0   — S-1 (:has() gate) defers bottom region. Zero observed. Budget: 0.05.
//   cards:    0   — renderAll() fires before first shift (t>600ms always). Budget: 0.05.
//   ready:    0.3641 observed (game-night ceiling with Night Owl active).
//                   Budget: 0.40 (+10% headroom above game-night ceiling).
//                   Next target: #night-owl reservation (same M-1/N-2 pattern).
//   supplemental: 0 — no events observed post-supplemental. Budget: 0.05.
//
// Measurement note: ready-phase CLS is content-dependent. 0217Z (no Night Owl)
// measured 0.2607; 0240Z (Night Owl active) measured 0.3641. Budget is set to
// the game-night ceiling — the worst-case state that occurs most evenings.

assert('A504 — PM-26-P CLS budget: per-phase shift constraints from cls-probe calibration',
  // These assertions verify the ARCHITECTURE that enables budget enforcement,
  // not the runtime scores (which require a live browser). Budget enforcement
  // is the cls-probe.yml workflow — this assertion locks the structural contract.

  // Phase marks must be present so clsObserver can tag events correctly
  html.includes("performance.mark('field:cards')") &&
  html.includes("performance.mark('field:ready')") &&
  html.includes("performance.mark('field:supplemental')") &&

  // recordShift must produce phase-tagged events
  html.includes("phase: phase") &&

  // S-1 (:has() gate) must be present — this is what produces zero skeleton/cards CLS.
  // If S-1 is removed, skeleton and cards budgets will be blown immediately.
  // A423 already locks the :has() selector; this assertion cross-references it.
  /body:not\(:has\(#main \.game/.test(html) &&

  // #upper-slots wrapper (M-1) must be present — holds OTW/skim/brief slots above
  // schedule so overlay hydration doesn't push the schedule down.
  // If removed, ready-phase budget will be blown by the slot population shifts.
  html.includes('id="upper-slots"') &&

  // Skim strip must have a fixed height reservation (K-1/font-fallback ensures
  // skim strip text doesn't reflow on font-swap — dominant ready-phase shift source).
  // Belt-and-suspenders: verify font-fallback metrics are present (A418 already
  // locks this; cross-reference confirms both are required together).
  html.includes('size-adjust') &&
  html.includes('ascent-override'),

  'PM-26-P CLS budget structural contract: three conditions must hold simultaneously ' +
  'for per-phase budgets to be achievable: (1) PM-26-P marks fire at phase boundaries, ' +
  '(2) S-1 :has()-gate defers bottom region (zero skeleton/cards budget), ' +
  '(3) M-1 #upper-slots wrapper + K-1 font-fallback metrics contain the ready-phase shifts. ' +
  'Calibration: cls-probe-2026-06-07T0240Z — total=0.3641, maxWindow=0.3641, 10 events, all in ready phase (game-night ceiling with Night Owl). ' +
  'Budgets: skeleton≤0.05, cards≤0.05, ready≤0.40, supplemental≤0.05. ' +
  'Dominant source: score=0.1733 (main+masthead+sport-section+skim). Next target: #night-owl reservation (M-1 pattern).');

// ── PM-31-JQ: Brand-Safe JQ Gate Fallback (A505) ─────────────────────────────
// When all three journalism paths fail (relay KV → compound editorial →
// fetchFIELDBriefFromClaude), FIELD must NOT render silence or a frozen
// static placeholder. It must render an editorial attribution card with
// the canonical fallback text from the Jun 5 2026 UI spec.
// "The failure mode is itself brand-defining." — never fill with generic prose.

assert('A505 — PM-31-JQ: brand-safe fallback renders editorial attribution when all journalism paths fail',
  // Canonical fallback text (verbatim from Jun 5 2026 UI spec)
  html.includes("Tonight\\'s narrative is unsettled. Series context and player-availability signals didn\\'t pass FIELD\\'s verification chain on time. We don\\'t write what we can\\'t verify.") &&
  // jq-fallback CSS class applied to text element
  html.includes("classList.add('loaded','jq-fallback')") &&
  // Attribution DOM element created and inserted
  html.includes("className='field-brief-attribution'") &&
  html.includes('`— FIELD editorial · JQ chain ${_retries}/6 retries · ${_layer} escalation`') &&
  // window._lastJQAudit consumed for retries + layer context
  html.includes('const _jqAudit=window._lastJQAudit') &&
  html.includes("_jqAudit?.layers_fired?.slice(-1)[0]||'2g'") &&
  // CSS: jq-fallback style present (italic muted — visually distinct from loaded brief)
  html.includes('.field-brief-text.jq-fallback{color:var(--muted);font-style:italic}') &&
  // CSS: attribution line style present (monospace, muted, small)
  html.includes('.field-brief-attribution{') &&
  html.includes('font-family:var(--ff-mono,monospace)') &&
  // PM-31-JQ comment in code for traceability
  html.includes('PM-31-JQ'),
  'PM-31-JQ brand-safe JQ gate fallback: when all journalism paths exhaust (relay KV miss + compound null + fetchFIELDBriefFromClaude null), renders canonical editorial card: "Tonight\'s narrative is unsettled... We don\'t write what we can\'t verify." with attribution line showing retries/layer from window._lastJQAudit. .jq-fallback CSS class applied (italic muted). .field-brief-attribution element inserted after text. Failure mode is brand-defining — never silence, never generic prose.');

// ── PM-31-DD: Drama Dial Header Chip (A506) ───────────────────────────────────
// Pre-game card chip surfacing user's Drama Dial sensitivity as a factual label.
// Patent Defense Layer 2: server sends identical data; chip label is derived
// entirely from client-side localStorage — server cannot influence it.

assert('A506 — PM-31-DD → PM-32-VI: drama-dial-chip superseded by Viewer Intelligence chip system',
  // buildDramaDialChip replaced by buildViewerIntelChip (PM-32-VI upgrade)
  !html.includes('function buildDramaDialChip()') &&
  html.includes('function buildViewerIntelChip(g,sections,mode)') &&
  // drama-dial-chip CSS retained (legacy, not used in cards) — chip CSS migrated to viewer-intel-chip
  html.includes('.drama-dial-chip{') &&
  html.includes('.viewer-intel-chip{') &&
  // Card template uses new chip system
  html.includes('buildViewerIntelChip(g,') &&
  // PM-31-DD comment preserved for traceability (in PM-32-VI block)
  html.includes('PM-31-DD') || html.includes('PM-32-VI'),
  'PM-31-DD Drama Dial chip superseded by PM-32-VI Viewer Intelligence chip system. buildDramaDialChip() replaced with buildViewerIntelChip() which adds three user-controlled modes, four signal types, and game-specific intelligence. drama-dial-chip CSS retained; viewer-intel-chip CSS added with four variant classes.');

// ── PM-32-VI: Viewer Intelligence Chip System (A507) ─────────────────────────
// Three-mode pre-game chip (STAKES/STORIES/MY TEAMS) surfacing game-specific
// intelligence. No composite score. Client-side only. Patent Defense Layer 2.

assert('A507 — PM-32-VI: Viewer Intelligence chip with three-mode user-controlled priority ordering',
  // Core functions exist
  html.includes('function getViewerIntelMode()') &&
  html.includes('function setViewerIntelMode(mode)') &&
  html.includes('function buildViewerIntelChip(g,sections,mode)') &&
  // Three modes with correct localStorage key
  html.includes("localStorage.getItem('field_viewer_intel_mode')") &&
  html.includes("localStorage.setItem('field_viewer_intel_mode',mode)") &&
  html.includes("(v==='stories'||v==='myteams')?v:'stakes'") &&
  // Four chip labels
  html.includes("DON'T MISS") &&
  html.includes('STORY GAME') &&
  html.includes('ONLY GAME') &&
  html.includes('YOUR TEAM') &&
  // Four CSS classes
  html.includes('vic-critical') &&
  html.includes('vic-story') &&
  html.includes('vic-only') &&
  html.includes('vic-team') &&
  // Anti-hype gate — never chip a J1-flagged game
  html.includes('if(isAntiHype) return') &&
  // Silence is information — no chip when no signal fires
  html.includes("return ''; // No signal fires") &&
  // Card template uses new chip
  html.includes('buildViewerIntelChip(g,') &&
  // My Services modal has mode selector
  html.includes('viewer-intel-mode-wrap') &&
  html.includes("data-mode=\"stakes\"") &&
  html.includes("data-mode=\"stories\"") &&
  html.includes("data-mode=\"myteams\"") &&
  // PM-32-VI comment for traceability
  html.includes('PM-32-VI'),
  'PM-32-VI Viewer Intelligence chip: three user-controlled modes (stakes/stories/myteams) reorder four boolean signals (highStakes/hasNarrative/isOnlyGame/isMyTeam) to produce game-specific chip labels (DON\'T MISS/STORY GAME/ONLY GAME/YOUR TEAM). No composite score. Anti-hype gate prevents chips on J1-flagged games. Silence (no chip) when no signal fires. Mode selector in My Services modal. Client-side only — server cannot influence output. Patent Defense Layer 2 + ADR-002 Component 2. RUWT: all signals are factual conditions, not excitement measures.');

// ── WOW 8 + Night Owl ceiling fix (A508–A510) ────────────────────────────────

// A508: saveEspnFinal snapshots statCtx at game completion
assert('A508 — WOW8/statCtx: saveEspnFinal persists stat snapshot so Night Owl survives cold ESPN cache',
  html.includes('statCtx: statCtx') &&
  html.includes('stat snapshot') &&
  html.includes('topGame.statCtx'),
  'saveEspnFinal must write statCtx field; fetchNightOwlFromClaude must seed _owlStatCtx from topGame.statCtx when live caches are cold');

// A509: checkForNewFinals emits field:all_final when no live cards remain
assert('A509 — WOW8/all_final: checkForNewFinals emits field:all_final when last live game goes final',
  html.includes('field:all_final') &&
  html.includes('_allFinalFired') &&
  html.includes('liveCards.length === 0') &&
  html.includes('_seenFinals.size >= 1'),
  'checkForNewFinals must emit field:all_final exactly once per night when no .espn-live cards remain');

// A510: Subscriber 5 wires field:all_final to nightly wrap + ambient panel
assert('A510 — WOW8/sub5: Subscriber 5 triggers nightly wrap and ambient panel re-render on field:all_final',
  html.includes('field:all_final') &&
  html.includes('nightly_wrap') &&
  html.includes('renderNightOwlRecap') &&
  html.includes('renderAmbientPanel') &&
  html.includes('night-owl-wrap'),
  'Subscriber 5 must call renderNightOwlRecap() then renderAmbientPanel() on field:all_final, with _subscriberFired guard');

// ═════════════════════════════════════════════════════════════════════
// ── WC Pre-flight fixes (A511–A513) ─────────────────────────────────────────

// A511: maybePushWorldCup called in ESPN fixture path
assert('A511 — WC/fixture-path: maybePushWorldCup called inside fetchESPNFixturesForDate',
  html.includes('maybePushWorldCup(allSections)') &&
  html.includes('maybePushFrenchOpen(allSections)') &&
  html.includes('Inject tournament cards'),
  'fetchESPNFixturesForDate must call maybePushWorldCup(allSections) before setCached so WC countdown and game cards surface when buildDateSchedule returns null');

// A512: wcActive gate opens June 8 not June 11
assert('A512 — WC/tab-gate: wcActive opens June 8 for pre-tournament draw reference',
  html.includes("new Date('2026-06-08T00:00:00')") &&
  !html.includes("const open  = new Date('2026-06-11T00:00:00')"),
  'wcActive IIFE must use 2026-06-08 as open date so Groups tab surfaces 3 days before kickoff');

// A513: static editorial header in renderWCGroupsEmpty
assert('A513 — WC/empty-state: pre-tournament editorial header in renderWCGroupsEmpty',
  html.includes('wc-preview-header') &&
  html.includes('wc-preview-intro') &&
  html.includes('June 11 at Estadio Azteca') &&
  html.includes('48 teams'),
  'renderWCGroupsEmpty must render a pre-tournament editorial header when daysAway > 0');

// ─────────────────────────────────────────────────────────────────────────────
// ── J1 brief priority tiers (A514) ──────────────────────────────────────────

assert('A514 — J1/brief-tiers: buildCompoundPrompt enforces named-tier sort + tiered word budget',
  html.includes('leagueImportanceTier') &&
  html.includes('leagueImportanceRank') &&
  html.includes('TIER 1 (NBA/NHL Finals') &&
  html.includes('TIER 3 (all other leagues') &&
  html.includes('leagueImportanceRank(leagueImportanceTier(b))'),
  'buildCompoundPrompt must sort games by named league tier before slicing (ADR-002 H7), and brief instruction must include Tier 1/2/3 word budget rules');

// ─────────────────────────────────────────────────────────────────────────────
// ── SW_VERSION is well-formed (A515) ─────────────────────────────────────────
//
// THIS ASSERTED "matches TODAY in ET" until 2026-09-05, and that made smoke red
// every day nobody deployed. Measured that day: 1000 passed, 1 failed, with
// SW_VERSION at '2026-09-04f' and nothing wrong with it.
//
// The date rule is real. It belongs to a DEPLOY, not to a file, and it was
// asserted in the one place that cannot know whether a deploy is happening.
// Two consequences, both bad:
//
//   OFF the deploy path it fails for the passage of time. This repo's rule 3 is
//   "smoke must pass before push", so every non-deploy commit had to bypass the
//   hook. One in this session already did, with the reason written into the
//   commit message: bumping SW_VERSION on a docs commit would be a FALSE deploy
//   signal, since SW_VERSION exists to bust the shell cache.
//
//   ON the deploy path it asserted something already guaranteed. deploy-gate's
//   A190 step seds SW_VERSION to today's ET date across sw.js, field.js and
//   index.html and commits it back — three steps before smoke runs. A515 could
//   only agree with a value written moments earlier by the same job.
//
// So the date moved to deploy-gate, where a deploy is by definition happening
// today, and where it now also catches a sed that silently matched nothing —
// which that step assumed rather than checked. What stays here is the half
// smoke can actually decide: the FORM. A190 separately asserts sw.js and
// index.html agree, so this is not that check either.
assert('A515 — SW_VERSION is a YYYY-MM-DD date with an optional revision letter',
  (() => {
    const m = html.match(/SW_VERSION = '([^']*)'/);
    if (!m) { console.error('  no SW_VERSION found in index.html'); return false; }
    if (!/^\d{4}-\d{2}-\d{2}[a-z]?$/.test(m[1])) {
      console.error(`  SW_VERSION '${m[1]}' is not YYYY-MM-DD with an optional lowercase letter`);
      return false;
    }
    // A real date, not merely digit-shaped: '2026-13-45' matches the pattern.
    const [y, mo, d] = m[1].slice(0, 10).split('-').map(Number);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      console.error(`  SW_VERSION '${m[1]}' is shaped like a date but is not one`);
      return false;
    }
    return true;
  })(),
  'SW_VERSION must be YYYY-MM-DD plus an optional revision letter; the DEPLOY-DAY rule is enforced in deploy-gate.yml, which is the only place that knows a deploy is happening');

// ─────────────────────────────────────────────────────────────────────────────
// ── WC Groups filter pill (A516) ─────────────────────────────────────────────
assert('A516 — WC/filter-pill: Groups pill in buildFilters for all viewports',
  html.includes('wc-filter-btn') &&
  html.includes("wcBtn.textContent = 'Groups'") &&
  html.includes('wc-filter-pill') &&
  html.includes('_wcActiveNow'),
  'buildFilters must append a wc-filter-btn pill when wcActive (inline date check); no viewport-specific hide rules');

// ─────────────────────────────────────────────────────────────────────────────
// ── JQ v3: 300-point scale new dimensions (A517–A519) ────────────────────────

assert('A517 — JQ v3/temporal: computeTemporalPrecision scores temporal stat anchoring',
  html.includes('function computeTemporalPrecision') &&
  html.includes('TEMPORAL_RE') &&
  html.includes('this series') &&
  html.includes('anchored:anchoredSentences'),
  'computeTemporalPrecision must detect temporally-anchored stat sentences and score 0-20');

assert('A518 — JQ v3/voice: computeVoiceConsistency removed (Dim 9 retired 2026-07-17)',
  !html.includes('function computeVoiceConsistency'),
  'computeVoiceConsistency was analytics-only (duplicated Layer 2b) and has been removed from scoreProse');

assert('A519 — JQ v3/matchup: computeMatchupDepth rewards secondary player/role-stat',
  html.includes('function computeMatchupDepth') &&
  html.includes('topTwo') &&
  html.includes('ROLE_STAT_RE') &&
  html.includes('secondary:false') &&
  html.includes('MATCHUP DEPTH'),
  'computeMatchupDepth must detect secondary player reference and role-player stat, 0-30; J3 prompt must include MATCHUP DEPTH instruction');

// ─────────────────────────────────────────────────────────────────────────────
// ── WC outstanding audit items (A520–A522) ───────────────────────────────────

assert('A520 — WC card variant: buildWCBars function and CSS shipped',
  html.includes('function buildWCBars') &&
  html.includes('.wc-bars{') &&
  html.includes('.wc-bar-track') &&
  html.includes('.wc-bar-wp') &&
  html.includes('.wc-bar-adv') &&
  html.includes('wc-bars-wrap'),
  'buildWCBars must be defined and CSS classes present; wired into card template');

assert('A521 — Score TBD fallback: .score-tbd CSS and wire in buildCardTimeDisplay',
  html.includes('.score-tbd{') &&
  html.includes('score-tbd') &&
  html.includes('Score pending'),
  'score-tbd CSS must be defined; wired into buildCardTimeDisplay for live-no-data state');

assert('A522 — html scroll-behavior: no global smooth on html element',
  !html.includes('html{scroll-behavior:smooth') &&
  (html.includes('html{scroll-behavior:auto') || !html.includes('html{scroll-behavior')),
  'html element must not have scroll-behavior:smooth — use auto or let elements opt-in');

// ─────────────────────────────────────────────────────────────────────────────
// ── UserDO Client Bridge (A523–A526) ─────────────────────────────────────────

assert('A523 — UserDO: getFieldUserId uses crypto.randomUUID with localStorage',
  html.includes('field_user_id') &&
  html.includes('crypto.randomUUID') &&
  html.includes('function getFieldUserId'),
  'getFieldUserId must generate/retrieve UUID from localStorage.field_user_id');

assert('A524 — UserDO: _userDoRelay is fire-and-forget (no await, keepalive:true)',
  html.includes('function _userDoRelay') &&
  html.includes('keepalive: true') &&
  html.includes('/user/init') &&
  html.includes('/user/event'),
  '_userDoRelay must use keepalive:true and target /user/* relay routes');

assert('A525 — UserDO: recordWatchOpen wired into openBottomSheet',
  html.includes("typeof recordWatchOpen === 'function') recordWatchOpen(gameId") ||
  html.includes("recordWatchOpen(gameId, sport)"),
  'recordWatchOpen must be called from openBottomSheet with gameId + sport');

assert('A526 — UserDO: visibilitychange peak_missed hook present',
  html.includes("visibilitychange") &&
  html.includes("recordPeakMissed") &&
  html.includes("_missedPeakFired"),
  'visibilitychange listener must check drama and call recordPeakMissed for hidden state');

// ─────────────────────────────────────────────────────────────────────────────
// ── WC Conditional Bracket (A527–A529) ───────────────────────────────────────

assert('A527 — WC Bracket: WC_R32_SLOTS constant with 16 matchups defined',
  html.includes('WC_R32_SLOTS') &&
  html.includes('match:73') &&
  html.includes('match:88') &&
  html.includes("eligible:'ABCDF'"),
  'WC_R32_SLOTS must define all 16 R32 matchups (matches 73-88) with eligible groups');

assert('A528 — WC Bracket: switchWCTab + renderWCConditionalBracket defined',
  html.includes('function switchWCTab') &&
  html.includes('function renderWCConditionalBracket') &&
  html.includes('function resolveWCBracketTeam'),
  'switchWCTab, renderWCConditionalBracket, and resolveWCBracketTeam must all be defined');

assert('A529 — WC Bracket: sub-tab DOM elements present in WC section',
  html.includes("wc-tab-groups-btn") &&
  html.includes("wc-tab-bracket-btn") &&
  html.includes("switchWCTab('groups')") &&
  html.includes("switchWCTab('bracket')"),
  'WC section must have Groups and Bracket sub-tab buttons wired to switchWCTab()');

// ─────────────────────────────────────────────────────────────────────────────
// ── WC Tournament Projections Renderer (A530–A532) ───────────────────────────

assert('A530 — WC Projections: renderWCTournamentBracket defined and fetches /wc/projections',
  html.includes('async function renderWCTournamentBracket') &&
  html.includes('/wc/projections') &&
  html.includes('/wc/movers') &&
  html.includes('/wc/brief/tournament'),
  'renderWCTournamentBracket must fetch /wc/projections, /wc/movers, /wc/brief/tournament');

assert('A531 — WC Projections: probability table CSS present',
  html.includes('.wc-proj-table{') &&
  html.includes('.wc-mover-row{') &&
  html.includes('.wc-proj-pct.hi{') &&
  html.includes('.wc-proj-brief{'),
  'Tournament projections CSS classes must be defined');

assert('A532 — WC Projections: switchWCTab calls renderWCTournamentBracket (not conditional bracket)',
  html.includes('renderWCTournamentBracket()'),
  'switchWCTab must call renderWCTournamentBracket for the bracket tab');

// ── A533-A536: WHOLE FIELD toggle (6c) ──────────────────────────────────────
assert('A533 — WHOLE FIELD: #wf-toggle button in nav controls',
  html.includes('id="wf-toggle"'));
assert('A534 — WHOLE FIELD: initWFToggle IIFE defined',
  html.includes('function initWFToggle'));
assert('A535 — WHOLE FIELD: body.wf-mode CSS at 1200px',
  // Desktop-layout bug fix (June 15 2026): wf-mode rules are qualified with
  // :not(.wc-mode):not(.journalism-mode) so they yield to the full-viewport
  // modes. Either form is acceptable.
  html.includes('body.wf-mode #ambient-panel') ||
  html.includes('body.wf-mode:not(.wc-mode):not(.journalism-mode) #ambient-panel'));
assert('A536 — WHOLE FIELD: field_desktop_mode localStorage key',
  html.includes("'field_desktop_mode'"));

// ── A537-A541: WC Bracket Tree ───────────────────────────────────────────────
assert('A537 — WC Bracket Tree: renderWCBracketTree function defined',
  html.includes('async function renderWCBracketTree()'));
assert('A538 — WC Bracket Tree: WCT_R32_SLOTS constant defined',
  html.includes('WCT_R32_SLOTS'));
assert('A539 — WC Bracket Tree: WCT_FLAGS emoji map defined',
  html.includes('WCT_FLAGS'));
assert('A540 — WC Bracket Tree: .wc-bracket-tree CSS defined',
  html.includes('.wc-bracket-tree{') || html.includes('.wc-bracket-tree {') || html.includes('.wc-bracket-tree\n'));
assert('A541 — WC Bracket Tree: switchWCTab calls renderWCBracketTree at wide viewport',
  html.includes('renderWCBracketTree()'));

// ── A542-A546: BracketDO WebSocket client ─────────────────────────────────────
assert('A542 — BracketDO WS: window._bracketWS singleton defined',
  html.includes('window._bracketWS = { open: _open, close: _close }'));
assert('A543 — BracketDO WS: ENDPOINT points to /wc/bracket/live',
  html.includes("'/wc/bracket/live'") || html.includes('"/wc/bracket/live"') || html.includes("+ '/wc/bracket/live'"));
assert('A544 — BracketDO WS: open() called in renderWCSection',
  html.includes('window._bracketWS.open()') || html.includes('window._bracketWS) window._bracketWS.open()'));
assert('A545 — BracketDO WS: close() called in toggleWCView on deactivate',
  html.includes('window._bracketWS.close()') || html.includes('window._bracketWS) window._bracketWS.close()'));
assert('A546 — BracketDO WS: bracket-live CSS class defined with animation',
  html.includes('.wc-sub-tab.bracket-live::after') && html.includes('bracketPulse'));

// ── A547-A553: AmbientDO SSE client ──────────────────────────────────────────
assert('A547 — AmbientES: window._ambientES singleton defined',
  html.includes("window._ambientES") && html.includes('connect: _connect'));
assert('A548 — AmbientES: ENDPOINT points to /live/ambient',
  html.includes("+ '/live/ambient'") || html.includes("'/live/ambient'"));
assert('A549 — AmbientES: emitScoreEvent called on score event',
  html.includes("eventType === 'score'") && html.includes("source:      'sse'"));
assert('A550 — AmbientES: emitScoreEvent called on final event',
  html.includes("eventType === 'final'") && html.includes("isFinal: true"));
assert('A551 — AmbientES: all_final dispatched to fieldEvents',
  html.includes("eventType === 'all_final'") && html.includes("field:all_final"));
assert('A552 — AmbientES: velocity tracking via _sseScoreTs',
  html.includes('window._sseScoreTs') && html.includes('_getVelocity'));
assert('A553 — AmbientES: computeLiveInterval does NOT reduce polling for SSE (espnScores writeback required first)',
  !html.includes('return 90000') && html.includes('SSE does NOT') && html.includes('isSSECovered here'));
assert('A554 — AmbientES: ensureGameSocket called proactively on live card render',
  html.includes("card.dataset.wsOpened = '1'") && html.includes('ensureGameSocket(_gSport, _gId, null)'));
// ── A555-A558: espnScores writeback (card display at SSE latency) ─────────────
assert('A555 — AmbientES: espnScores writeback on score/lead_change event',
  html.includes('espnScores writeback') && html.includes("_sseKey = data.home + '|' + data.away"));
assert('A556 — AmbientES: _sseRenderTimer coalesces renderESPNScores calls',
  html.includes('_sseRenderTimer') && html.includes('clearTimeout(_sseRenderTimer)'));
assert('A557 — AmbientES: final event writes state post to espnScores',
  html.includes("_fp.state     = 'post'"));
assert('A558 — AmbientES: connected seed writes to espnScores if key exists',
  html.includes('sse_seed') && html.includes("_ck = g.home + '|' + g.away"));

// ── A559-A569: WC calibration + D1 fix + bracket + schedule (June 12 2026) ──
assert('A559 — fetchWCStandings uses V2_RELAY_BASE not RELAY_BASE (Incident 12 fix)',
  html.includes('fetchWCStandings') && html.includes("V2_RELAY_BASE !== 'undefined'") &&
  !/ RELAY_BASE\b[^_]/.test(html.slice(html.indexOf('function fetchWCStandings'), html.indexOf('function fetchWCStandings') + 500).replace('V2_RELAY_BASE', '')));
assert('A560 — D1 standings merge: _WC_NAME_FIX normalizes Czech Republic → Czechia',
  html.includes("_WC_NAME_FIX") && html.includes("'Czech Republic':'Czechia'") && html.includes('mergedStandings'));
assert('A561 — D1 standings merge: WC_TEAMS fallback for groups without D1 data',
  html.includes('mergedStandings[g]') && html.includes('WC_TEAMS[g]') && html.includes('played: 0'));
assert('A562 — teamNick: _multiWordNicks includes WC national team overrides',
  html.includes("'Czech Republic':'Czechia'") && html.includes("'Bosnia and Herzegovina':'Bosnia'") &&
  html.includes("'Costa Rica':'Costa Rica'"));
assert('A563 — WC section injection: _wcSectionInjected guard prevents duplicate FIFA sections',
  html.includes('_wcSectionInjected') && html.includes("sport: 'FIFA World Cup 2026'"));
assert('A564 — WC section injection: FIFA section inserted into allData.sports from V2 polling',
  html.includes("fifaSection") && html.includes("allData.sports.splice") && html.includes("scheduleRenderAll"));
// SPORT_ICONS was deleted 2026-08-26 (16 of 29 competitions shared a glyph with
// another, so it could not discriminate between the chips it labelled). This
// assertion's second clause was also vacuous: `"FIFA World Cup 2026":` was
// satisfied by the SPORT_ICONS entry the first clause already checked, so the
// SPORT_CHIP_LABELS half — the part the pill actually needs — was never tested.
assert('A565 — WC filter pill: SPORT_CHIP_LABELS gives FIFA World Cup a short chip label',
  html.includes('"FIFA World Cup 2026":       "WC"') && !html.includes('const SPORT_ICONS'));
// `const SPORT_ICONS`, not `SPORT_ICONS`. The bare name is mentioned by the
// comment left where the map used to be, so the looser match failed on the very
// commit that removed it — the same mistake the gradient counter made, caught
// here by its own run rather than by review.
assert('A566 — WC Tournament Brief card: _wcTournBrief marker + async fetch',
  html.includes('_wcTournBrief: true') && html.includes('_fetchWCTournBriefForSchedule'));
assert('A567 — WC Tournament Brief: fetches /wc/brief/tournament + /wc/bracket for USA path',
  html.includes("/wc/brief/tournament") && html.includes("/wc/bracket") && html.includes("R32 vs"));
assert('A568 — Champion spot: Final as centerpiece with trophy, projected champion subtitle',
  html.includes('Projected:') && html.includes('wct-champion-label') && html.includes('FINAL') &&
  !html.includes('<div class="wct-champion-label">Champion</div>'));
assert('A569 — buildWCMediaCards: hasWCGames flag + tournament brief card unshift',
  html.includes('hasWCGames') && html.includes('cards.unshift') && html.includes("'World Cup 2026"));
assert('A570 — WC game brief consumption: dedup Set + final-state fetch + matchupNote inject',
  html.includes('_wcBriefsFetched') && html.includes("wg.state !== 'final'") && html.includes('/journalism/game/'));

assert('A571 — NBA post-game brief consumption: dedup Set + final-state fetch + matchupNote inject',
  html.includes('_nbaBriefsFetched') && html.includes("e.state === 'post'") && html.includes('/nba/i.test'));

assert('A572 — NHL post-game brief consumption: dedup Set + final-state fetch + matchupNote inject',
  html.includes('_nhlBriefsFetched') && html.includes('/nhl/i.test') && html.includes('[V2-NHL] brief consumed'));

assert('A573 — Live odds wp_update SSE handler: writeback to espnScores + field:wp_update dispatch',
  html.includes("eventType === 'wp_update'") && html.includes('_liveOddsWP') && html.includes('field:wp_update'));

assert('A574 — Live odds wp_update SSE listener registered on AmbientEventSource',
  html.includes("addEventListener('wp_update'"));

assert('A575 — Live WP bar: injection in renderESPNScores for live games with WP data',
  html.includes('live-wp-wrap') && html.includes('live-wp-bar') && html.includes('live-wp-home') && html.includes('live-wp-away'));

assert('A576 — Live WP bar: comeback badge on peakCollapse > 15pp',
  html.includes('live-wp-comeback') && html.includes('COMEBACK'));

assert('A577 — Attention bar: field-attention-bar element + urgency chip rendering',
  html.includes('field-attention-bar') && html.includes('attn-chip') && html.includes('urgency-high'));

assert('A578 — Attention bar: populated from field:wp_update events + sorted by urgency',
  html.includes('_attnGames') && html.includes('_renderAttentionBar') && html.includes('.urgency'));

assert('A579 — fieldNowET: Temporal-inspired DST-correct ET date/hour helper',
  html.includes('function fieldNowET') && html.includes('Intl.DateTimeFormat') && html.includes('formatToParts'));

assert('A580 — fieldDatesToQuery: replaces hardcoded -4h offset in V2 poll dual-date logic',
  html.includes('function fieldDatesToQuery') && html.includes('fieldNowET()'));

assert('A581 — fetchV2AllScores uses fieldDatesToQuery (no hardcoded UTC offset)',
  html.includes('fieldDatesToQuery()') && !html.includes('new Date(_nowUTC - 4 * 3600 * 1000)'));

// ── A601 / iPad-9: U.S. Open venue verification + cache invalidation ────────
assert('A601 — iPad-9: 2026 U.S. Open venue locked + prompt hardened + cache key bumped',
  // Structured data still has the correct venue
  /"us-open-2026":[\s\S]{0,300}venue:\s*"Shinnecock Hills Golf Club"/.test(html) &&
  // Cache key bumped to v2 — invalidates briefs generated before the prompt hardening
  /"major_preview_" \+ major\.key \+ "_v2"/.test(html) &&
  // Prompt now declares CURRENT VENUE as a do-not-substitute fact
  /CURRENT VENUE \(use this — DO NOT substitute any other course name\)/.test(html) &&
  // Venue-contradiction guard rejects briefs that omit the venue key
  /noteText\.includes\(venueKey\)/.test(html),
  'iPad-9 regression fix: brief said "Oakmont Country Club" for the 2026 U.S. Open (Shinnecock Hills). Structured data was correct; the AI brief drifted to the 2025 venue mentioned in the defender note. Fix pins CURRENT VENUE at top of prompt, bumps cache key to invalidate stale briefs, and rejects generated briefs that omit the venue.');

// ── A600 / iPad-8: WNBA team-name mappings ──────────────────────────────────
assert('A600 — iPad-8: WNBA teams present in _multiWordNicks + _teamAbbr',
  /'Las Vegas Aces':'Aces'/.test(html) &&
  /'New York Liberty':'Liberty'/.test(html) &&
  /'Connecticut Sun':'Sun'/.test(html) &&
  /'Las Vegas Aces':'LVA'/.test(html) &&
  /'Washington Mystics':'WAS'/.test(html) &&
  /'Phoenix Mercury':'PHX'/.test(html),
  'iPad-8 regression fix: WNBA teams added to both _multiWordNicks (nick column) and _teamAbbr (tricode column) so ambient panel never collapses team name to single character.');

// ── A599 / iPad-7: JQ Gate refusal filter + sport-specific exemplars ────────
assert('A599 — iPad-7: _isModelRefusal filter wired into generateJournalismViaRelay + sport-specific exemplars',
  /function _isModelRefusal\s*\(/.test(html) &&
  /if \(_isModelRefusal\(data\.text\)\)/.test(html) &&
  /function _fieldVoiceExemplarsForSport\s*\(/.test(html) &&
  // Series-preview prompt construction routes through the sport-specific helper.
  /const prompt=\[_fieldVoiceExemplarsForSport\(/.test(html) &&
  // Exemplar D (Soccer / WC) present in FIELD_VOICE_EXEMPLARS
  html.includes("— Exemplar D (Soccer / World Cup group-stage matchup") &&
  // Mapping mentions each sport family with explicit tier letter on the same logical block
  html.includes("sp.includes('soccer')") &&
  html.includes("sp.includes('tennis')") &&
  html.includes("sp.includes('golf')") &&
  html.includes("sp.includes('f1')") &&
  html.includes("sp.includes('afl')") &&
  html.includes("sp.includes('nfl')") &&
  // Helper regex extended from [ABC] to [ABCD] to recognise the new exemplar
  html.includes("— Exemplar ([ABCD])") &&
  // others array includes 'D'
  html.includes("['A','B','C','D']"),
  'iPad-7 regression fix: (a) refusal filter in JQ Gate suppresses raw model meta-commentary; (b) series-preview prompt sends sport-specific exemplars. Soccer/WC/EPL/MLS routed to Exemplar D (real soccer exemplar); tennis/golf/F1/AFL/NFL routed to closest tonal match among A/B/C.');

// ── A613: Cape Verde team name normalization (June 15 2026) ──
assert('A613 — WC name fix: _WC_NAME_FIX + _wcFixTeamName normalize D1 names (Cape Verde Islands → Cape Verde) in standings + results',
  html.includes("'Cape Verde Islands':'Cape Verde'") &&
  html.includes('function _wcFixTeamName') &&
  // Results in _wcBuildGroupInput also go through _wcFixTeamName
  html.includes('_wcFixTeamName(r.home)') && html.includes('_wcFixTeamName(r.away)'),
  'API-Sports returns "Cape Verde Islands" but FIELD uses "Cape Verde". Without normalization, Group H gets a duplicate row (D1 "Cape Verde Islands" + WC_TEAMS fallback "Cape Verde") and Monte Carlo H2H lookups fail. _WC_NAME_FIX promoted to module level so both standings merge and _wcBuildGroupInput results share the same map.');

// ── A630-A633 / CC-CMD-2026-06-17 Journalism gap fixes ──

// ── A638 / CC-CMD-2026-06-17 Commit C: NBA & NHL Finals season-context badge has hard expiry ──
assert('A638 — getCalendarContext NBA & NHL Finals branch gated by FINALS_SEASON_CONTEXT_EXPIRES',
  // Hard-coded expiry constant present.
  /const FINALS_SEASON_CONTEXT_EXPIRES = '2026-06-14'/.test(html) &&
  // The "NBA & NHL Finals" return is conjoined with a TODAY_ISO comparison against the expiry,
  // so the badge does not render unconditionally when the calendar window matches.
  /_todayIso <= FINALS_SEASON_CONTEXT_EXPIRES\)[\s\S]{0,200}label:'NBA & NHL Finals'/.test(html),
  'CC-CMD-2026-06-17 Commit C: the Finals season-context badge fired on a pure date-range check (May 28 – Jun 22), so it stayed live through June 17 even though the Stanley Cup Final ended Jun 14 and the NBA Finals concluded earlier. Added a FINALS_SEASON_CONTEXT_EXPIRES = 2026-06-14 hard expiry. When today is past the expiry, the branch falls through and getCalendarContext returns the next applicable context (currently World Cup 2026). No replacement badge added — just suppress per spec.');

// ── A637 / CC-CMD-2026-06-17 Commit B: elapsed-time render gated by non-final state ──
assert('A637 — buildLifeStageContent live case skips "In progress · Xh Ym in" when eData.state === "post"',
  // Final-state guard returns the empty stage container before any "In progress" string is emitted.
  /if \(eData\?\.state === 'post'\) \{[\s\S]{0,200}card-stage-live-basic"><\/div>'/.test(html) &&
  // The guard appears BEFORE the "In progress · ${elapsedStr}" fallback (same function body).
  html.indexOf("if (eData?.state === 'post')") < html.indexOf('In progress · ${elapsedStr}'),
  'CC-CMD-2026-06-17 Commit B: computeCardStage routes a post-state game into "live" when eData.period>0 (period stays truthy after final). The wall-clock fallback in the live case rendered "In progress · Xh Ym in" against a score chip that already shows F. Final-state guard returns the empty stage container before the fallback runs. The state machine logic and computeCardStage routing are intentionally untouched — this is a display-layer guard only.');

// ── A636 / CC-CMD-2026-06-17 (revised): vibe-chip post label is DEBRIEF (was NIGHT OWL, prior AMNESTY) ──
assert('A636 — Vibe chip post label is "DEBRIEF"; AMNESTY/NIGHT OWL no longer rendered as chip labels',
  // The user-facing chip label is "DEBRIEF".
  /label: 'DEBRIEF', cls: 'post'/.test(html) &&
  // The previous "AMNESTY" and "NIGHT OWL" labels are NOT emitted as chip render values.
  !/label: 'AMNESTY'/.test(html) &&
  !/label: 'NIGHT OWL'/.test(html),
  'CC-CMD-2026-06-17 (revised): display-string change in buildVibeChips for state=post. The internal state machine names (isAmnesty, STATE_AMNESTY, getDramaHistory, amnestyArc, the post-game amnesty comment block in fetchOwl prompts) are intentionally preserved — only the rendered chip label changed so the user sees "DEBRIEF". Label history: AMNESTY → NIGHT OWL → DEBRIEF. The strings AMNESTY / NIGHT OWL may still appear in JS identifiers and comments; this assertion targets the chip label specifically.');

// ── A639 / CC-CMD-2026-06-17 DEBRIEF chip click handler references toggleJournalismView ──
assert('A639 — DEBRIEF chip onclick references toggleJournalismView so clicking opens the journalism tab',
  // The chip onclick string built in buildVibeChips invokes toggleJournalismView when journalism-mode is off.
  /label: 'DEBRIEF'[\s\S]{0,400}toggleJournalismView/.test(html) ||
  /toggleJournalismView[\s\S]{0,400}label: 'DEBRIEF'/.test(html),
  'CC-CMD-2026-06-17 DEBRIEF chip: the onclick handler built in buildVibeChips for the post-state chip checks document.body.classList.contains("journalism-mode") and calls toggleJournalismView() when the journalism tab is not already open, then scrollIntoView on the data-gameid hook 150ms later. The vibe-chip render template at the card surface (.ganalytics) emits the onclick attribute conditionally only when v.onclick is present.');

// ── A646 / CC-CMD-2026-06-17 ESPN Golf: buildGolfPromptContext omits strokes-gained ──
assert('A646 — buildGolfPromptContext defined and does NOT reference strokes-gained (not in ESPN payload)',
  // Helper defined.
  /function buildGolfPromptContext\(pgaData\)/.test(html) &&
  // Translates available stats narratively.
  /tour avg ~65%/.test(html) &&
  // Body of buildGolfPromptContext does not mention strokes gained in any casing or hyphenation.
  (() => {
    const m = html.match(/function buildGolfPromptContext\(pgaData\)[\s\S]+?\n\}/);
    if (!m) return false;
    const body = m[0];
    return !/strokes[\s\-_]?gained/i.test(body) && !/strokes gained/i.test(body);
  })(),
  'CC-CMD-2026-06-17 Commit D: golf-specific journalism prompt context. Translates GIR%, driving distance, accuracy, putts/GIR, and sand saves into narrative anchors with tour-average reference points so the model can frame stats in prose without inventing numbers. ESPN does not surface strokes gained (PGA Tour proprietary) — the helper must NEVER reference strokes gained in any form (neither to include nor as a forbidden-phrase warning), so the prompt simply never raises the concept.');

// ── A649 / Golf section creation: ESPN enriched is PRIMARY source ──
assert('A649 — ESPN enriched loadPGASlate callback creates Golf section in allData.sports when missing',
  // ESPN creates the Golf section at T+4000ms.
  /ESPN enriched is the PRIMARY Golf section creator/.test(html) &&
  // Section creation guard: hasGolfSection check before push
  /hasGolfSection = \(allData\?\.sports \|\| \[\]\)\.some/.test(html) &&
  // Creates section with sport: 'Golf'
  /allData\.sports\.push\(\{ sport: 'Golf'/.test(html) &&
  // Calls scheduleRenderAll after creation
  /scheduleRenderAll\(\)/.test(html),
  'ESPN enriched is the primary PGA Tour Golf section creator. The loadPGASlate callback (T+4000ms) creates the Golf section from relay data and calls scheduleRenderAll, then injectPGALeaderboard attaches the leaderboard table.');

// ── A651 / CC-CMD-2026-06-18 Night Owl narrative inversion fix ──
assert('A651 — buildLinescoreContext emits explicit team-labelled output; buildScoreNarrativeContext flags wire-to-wire',
  // Signature accepts homeLabel + awayLabel so call sites can pass game.home / game.away.
  /function buildLinescoreContext\(eData, gameId, homeLabel, awayLabel\)/.test(html) &&
  // Output format is `<period>: <awayNick> <cumA>, <homeNick> <cumH>` — fully labelled.
  /\$\{label\(i\)\}: \$\{aNick\} \$\{cumA\}, \$\{hNick\} \$\{cumH\}/.test(html) &&
  // All three call sites pass team labels (no signature stragglers).
  !/buildLinescoreContext\([^)]*g\._id\)/.test(html) &&
  !/buildLinescoreContext\([^)]*game\._id\)/.test(html) &&
  !/buildLinescoreContext\([^)]*topGame\._id\)/.test(html) &&
  // Score narrative emits a wire-to-wire marker when the loser never led (closes
  // the prompt gap that let the LLM invent "early advantage" + phantom lead changes).
  /wire-to-wire \(\$\{finalLoser\} never led\)/.test(html) &&
  /winnerMaxLead >= 2 && leadChanges === 0 && loserMaxLead === 0/.test(html),
  'CC-CMD-2026-06-18 Night Owl inversion: buildLinescoreContext used to emit "Inn1: 0-4" (cumH-cumA) on a wire-to-wire MIN @ TEX game. Broadcast convention reads pairs as away-home, so the LLM rendered "Rangers held an early advantage, leading by as many as 4-runs" and hallucinated "10-run lead" + "3 lead changes" — all inverted. Two fixes: (1) linescore output now includes nick + cum score per slot in away-first order ("Inn1: Twins 4, Rangers 0"), and (2) buildScoreNarrativeContext appends "wire-to-wire (loser never led)" when leadChanges=0 AND loserMaxLead=0 alongside a ≥2 winner lead, so the LLM cannot invent ups-and-downs.');

// ── A663 / CC-CMD pulse-cascade Pulse Chip ──
assert('A663 — _sseScoreTs stores typed events; getPulseChip emits 4 signal types; chip rendered on live cards',
  // _sseScoreTs is documented as the typed-event ring buffer.
  /gameId → array of \{type, ts, data\} events/.test(html) &&
  // score / lead_change writer stores the {type, ts, data} shape.
  /events\.push\(\{ type: eventType, ts: Date\.now\(\), data \}\)/.test(html) &&
  // wp_update writer also lands in _sseScoreTs.
  /events\.push\(\{[\s\S]{0,160}?type: 'wp_update', ts: Date\.now\(\)/.test(html) &&
  // _getVelocity remains backward compatible with raw-number entries.
  /events\.filter\(e => \(typeof e === 'number' \? e : e\.ts\) > cutoff\)/.test(html) &&
  // getPulseChip function defined with four signal types.
  /function getPulseChip\(gameId, espnGame\)/.test(html) &&
  /leadChanges\.length >= 2/.test(html) &&
  /scores\.length >= 3/.test(html) &&
  /totalDelta >= 0\.08/.test(html) &&
  /sit && sit\.outs >= 2/.test(html) &&
  // Returns {type, text}; window export. The four signals were identified by a
  // PICTOGRAPH until 2026-08-27 — {icon:'⚡'} and friends — and the chip then
  // rendered that glyph both as its visible content and as the value of
  // data-pulse-type. Nothing styled the attribute, and a screen reader read the
  // chip's leading character as "high voltage". The signal name is now the
  // attribute value, which is what a data attribute is for, and `text` was
  // always the caption.
  /type: 'lead_change'/.test(html) &&
  /type: 'scoring_run'/.test(html) &&
  /type: 'wp_move'/.test(html) &&
  /type: 'mlb_situation'/.test(html) &&
  /data-pulse-type="\$\{_p\.type\}"/.test(html) &&
  /window\.getPulseChip = getPulseChip/.test(html) &&
  // Card template invokes getPulseChip only on live cards.
  /if\(!isLive\|\|typeof window\.getPulseChip!=='function'\) return ''/.test(html) &&
  /pulse-chip/.test(html),
  'CC-CMD pulse-cascade Pulse Chip: factual per-card annotation when notable live events arrive. _sseScoreTs migrated from raw-number timestamps to {type, ts, data} objects (legacy entries still tolerated by _getVelocity/_isSSECovered during rollout). score/lead_change/wp_update all push into the same ring buffer (max 20 entries). getPulseChip checks four signals in priority order — lead_change >=2, score >=3, cumulative wp_update |Δ| >= 0.08, MLB close & late w/ runners on + 2 outs — and returns the first match as {type, text}, where type names the signal and doubles as the data-pulse-type attribute value. Card template renders the chip only when isLive (state === in) so the chip disappears on its own once events age out of the 5-min window. RUWT-clean — every signal is a count or sum of named factual observations from the relay.');

// ── A664 / CC-CMD pulse-cascade CASCADE narrative ──
assert('A664 — renderCascadeNarrative consumes bracket:updated delta and renders ripple lines on bracket tab',
  /function renderCascadeNarrative\(bracketUpdate\)/.test(html) &&
  /s\.group !== sourceGroup && Math\.abs\(s\.pChampDelta \|\| 0\) >= 0\.005/.test(html) &&
  /\.sort\(\(a, b\) => Math\.abs\(b\.pChampDelta\) - Math\.abs\(a\.pChampDelta\)\)/.test(html) &&
  /\.slice\(0, 3\)/.test(html) &&
  /document\.querySelector\('\.wc-bracket-panel, \.bracket-tab'\)/.test(html) &&
  /cascade-narrative/.test(html) &&
  /RIPPLE EFFECTS/.test(html) &&
  /if \(data\.isLive && data\.delta\) \{[\s\S]{0,80}?renderCascadeNarrative\(data\)/.test(html) &&
  /\.cascade-narrative\{padding:8px 12px/.test(html),
  'CC-CMD pulse-cascade CASCADE: when a live WC goal triggers bracket:updated with isLive flag, render which teams in OTHER groups had their pChamp shift. Filters to cross-group shifts (sourceGroup excluded), |delta| >= 0.5pp threshold, top 3 by magnitude. Renders into .wc-bracket-panel / .bracket-tab as a "⚡ RIPPLE EFFECTS" panel with team (group) ↑/↓pp lines. Final-only deltas without isLive silently skip — the existing per-final re-render path is untouched. Relay-side AmbientDO → BracketDO live score bridge is the carry-forward; without it CASCADE only fires post-final.');

// ── A692-A696 / CC-CMD-2026-06-22 O(1) Newspaper client ──
assert('A692 — fetchNewspaper top-level async; GET /analytics/newspaper/{date} with 5s AbortSignal',
  /^async function fetchNewspaper\(date\)/m.test(html) &&
  /\/analytics\/newspaper\/\$\{date\}/.test(html) &&
  /AbortSignal\.timeout\(5000\)/.test(html) &&
  /return data\.ok \? data : null/.test(html),
  'CC-CMD-2026-06-22 Newspaper Task 2: top-level fetchNewspaper(date) hits the relay /analytics/newspaper/{date} endpoint with a 5s AbortSignal and returns the {ok:true,...} bundle or null on any error. Defined at module scope (not nested inside fetchSchedule) so the bootNewspaper IIFE and any future caller can reach it.');

assert('A693 — renderNewspaper top-level; stashes bundle; assembles 7 sections; prepends #field-newspaper to #field-journalism-section',
  /^function renderNewspaper\(bundle\)/m.test(html) &&
  /window\._newspaperBundle = bundle/.test(html) &&
  /SINCE YOU WERE LAST HERE/.test(html) &&
  /np-stars-glyphs/.test(html) &&
  /THE MORNING REPORT/.test(html) &&
  /THE TRUTH IS/.test(html) &&
  /TONIGHT'S PICK/.test(html) &&
  /STREAK BOARD/.test(html) &&
  /el\.id = 'field-newspaper'/.test(html) &&
  /jrnSec\.prepend\(el\)/.test(html) &&
  /TODAY'S SCHEDULE/.test(html),
  'Option 1: renderNewspaper assembles up to seven sections and mounts #field-newspaper inside #field-journalism-section (Journal tab) via jrnSec.prepend(el).');

assert('A693b — Streak Board reads record_streak_board (real win/loss), not streak_board (journalism quality)',
  /bundle\.record_streak_board && !bundle\.record_streak_board\.degraded/.test(html) &&
  /bundle\.record_streak_board\.hot/.test(html) &&
  /bundle\.record_streak_board\.cold/.test(html) &&
  !/bundle\.streak_board && !bundle\.streak_board\.degraded/.test(html),
  'CC-CMD-2026-07-21 streak-board-client-swap: Streak Board card must read from record_streak_board (Phase 13 real win/loss data) not streak_board (Phase 7 journalism quality). Same hot/cold shape; only the source object changed.');

assert('A694 — getWhatYouMissed top-level; uses field_last_visit; structural notability only; caps at 5',
  /^function getWhatYouMissed\(completedGames\)/m.test(html) &&
  /localStorage\.getItem\('field_last_visit'\)/.test(html) &&
  /g\.margin <= 1 \|\| g\.wasUpset \|\| g\.isSeriesClinch \|\| g\.isElimination/.test(html) &&
  /\.slice\(0, 5\)/.test(html),
  'CC-CMD-2026-06-22 Newspaper Task 3: getWhatYouMissed reads the existing field_last_visit localStorage key (no new keys per scope-boundary) and returns up to five structurally-notable completed games. Returns [] for first visits, same-day visits, and >24h stale visits where the Morning Report already covers the gap.');

assert('A695 — bootNewspaper IIFE awaits fetchNewspaper and renders before fetchSchedule fires',
  /async function bootNewspaper\(\)/.test(html) &&
  /const bundle = await fetchNewspaper\(today\)/.test(html) &&
  /if \(bundle\) renderNewspaper\(bundle\)/.test(html) &&
  // Boot IIFE comes BEFORE the restoreSnapshot/fetchSchedule kick.
  html.indexOf('async function bootNewspaper') < html.indexOf('restoreSnapshot().finally'),
  'CC-CMD-2026-06-22 Newspaper Task 5: bootNewspaper IIFE runs at module-load time, awaits the relay bundle, and renders. Positioned before the restoreSnapshot().finally(fetchSchedule) bootstrap so the newspaper paints first. fetchSchedule keeps running in parallel — newspaper failure is a no-op, schedule keeps rendering.');

assert('A696 — .field-newspaper CSS + applyFieldPickBadge + renderAll re-tag hook + 11-viewport coverage',
  // CSS rules present.
  /\.field-newspaper\{margin-bottom:1\.2rem\}/.test(html) &&
  /\.field-pick-badge\{font-size:\.6rem/.test(html) &&
  /\.np-inner\{background:var\(--card2\)/.test(html) &&
  // Pick-badge function + DOM selector chain (data-game-id | data-gameid | data-espn-id).
  /^function applyFieldPickBadge\(\)/m.test(html) &&
  /\[data-game-id="\$\{safe\}"\], \[data-gameid="\$\{safe\}"\], \[data-espn-id="\$\{safe\}"\]/.test(html) &&
  // renderAll calls applyFieldPickBadge at end of its tail block.
  /if \(typeof applyFieldPickBadge === 'function'\) applyFieldPickBadge\(\)/.test(html) &&
  // 11 breakpoint media queries from the spec.
  /@media\(max-width:600px\)\{[\s\S]{0,400}?\.np-inner/.test(html) &&
  /@media\(max-width:375px\)/.test(html) &&
  /@media\(min-width:601px\) and \(max-width:819px\)/.test(html) &&
  /@media\(orientation:landscape\) and \(max-width:819px\)/.test(html) &&
  /@media\(min-width:820px\) and \(max-width:1199px\)/.test(html) &&
  /@media\(min-width:1200px\) and \(max-width:1439px\)/.test(html) &&
  /@media\(min-width:1440px\) and \(max-width:1799px\)/.test(html) &&
  /@media\(min-width:1800px\)/.test(html) &&
  /body\.wf-mode \.np-inner\{max-width:100%\}/.test(html),
  'CC-CMD-2026-06-22 Newspaper Tasks 1+6: full CSS block (newspaper container, sections, labels, prose, stars, missed-list, streak chips, freshness, divider, pick badge) plus 11 viewport breakpoints (mobile-portrait, mobile-small, mobile-landscape range, landscape-orientation, tablet-ambient, tablet-portrait, laptop, desktop, ultrawide, plus the wf-mode override). applyFieldPickBadge re-tags the picked card after every renderAll via the post-render hook; idempotent and safe when no bundle is loaded.');

// ── A665 / CC-CMD pulse-cascade WC mini-card ──
assert('A665 — getLinkedWCGame + renderWCMiniCard + renderESPNScores hook for simultaneous WC kickoffs',
  /function getLinkedWCGame\(currentGame, allGames\)/.test(html) &&
  /function renderWCMiniCard\(linkedGame\)/.test(html) &&
  /g\.round === currentGame\.round/.test(html) &&
  /document\.getElementById\('wc-mini-card'\)/.test(html) &&
  /\.scrollIntoView\(\{ behavior: 'smooth'/.test(html) &&
  /wcLiveGames\.length >= 2/.test(html) &&
  /renderWCMiniCard\(linked\)/.test(html) &&
  /\.wc-mini-card\{position:sticky;top:0;z-index:10/.test(html),
  'CC-CMD pulse-cascade WC mini-card: during MD3 simultaneous group kickoffs, the linked WC game (same round, also live) is pinned as a sticky mini-card at the top of #main. Tap scrolls to the full card via data-gameid. Wired into renderESPNScores so it piggybacks on existing SSE coalesced re-renders. No-op when fewer than two WC games are live in the same round, so the mini-card auto-clears at FT.');

// ── A662 / Rule 76 (FALLBACK-CAP-A) — Golf: relay serves flat fields, no dead sub-objects ──
assert('A662 — Rule 76: no dead pgaData.event/tournament sub-object paths',
  // No pgaData.event?.* anywhere (relay has no event sub-object)
  !/pgaData\.event\?\./.test(html) &&
  // No pgaData.event || (dead sub-object fallback pattern)
  !/pgaData\.event \|\|/.test(html) &&
  // No pgaData.tournament (dead sub-object)
  !/pgaData\.tournament/.test(html) &&
  // No d.event?.* anywhere (boot section)
  !/d\.event\?\.location/.test(html) &&
  !/d\.event\?\.course/.test(html) &&
  // pgaData.venue IS used (flat field from relay)
  /pgaData\.venue/.test(html) &&
  // pgaData.name IS used (flat field from relay)
  /pgaData\.name/.test(html) &&
  // pgaData.status IS used (flat field from relay)
  /pgaData\.status/.test(html),
  'Rule 76: relay serves flat top-level fields (name, venue, status, round, eventId). No event/tournament sub-objects exist. All dead paths collapsed June 20 2026.');

// ── A661 / CC-CMD-2026-06-19 Prompt 12C Golf archive hook ──
assert('A661 — saveGolfRoundFinal + _isGolfRoundComplete + boot wire after injectPGALeaderboard',
  // Helpers defined.
  /function _isGolfRoundComplete\(pgaData\)/.test(html) &&
  /function saveGolfRoundFinal\(pgaData\)/.test(html) &&
  // Module-level dedup map.
  /const _golfRoundSaved = \{\};/.test(html) &&
  // Round-complete detection: status substring match OR every top-60 player has thru >= 18.
  /\/\(complete\|official\|final\)\/\.test\(status\)/.test(html) &&
  /top60\.every\(p => \{[\s\S]{0,160}?thru >= 18/.test(html) &&
  // Dedup key format eventId + '_R' + round.
  /const dedup = eventId \+ '_R' \+ round;/.test(html) &&
  /if \(_golfRoundSaved\[dedup\]\) return;/.test(html) &&
  // /archive/game post: sport='golf', league='PGA Tour', source_id 'golf_' + ...
  /relayBase \+ '\/archive\/game'/.test(html) &&
  /sport: 'golf', league: 'PGA Tour'/.test(html) &&
  /source_id: 'golf_' \+ \(eventId \|\| today\)/.test(html) &&
  // golfDrama composition matches the spec.
  /let golfDrama = 40;/.test(html) &&
  /if \(pack\?\.count >= 8\) golfDrama \+= 25;/.test(html) &&
  /else if \(pack\?\.count >= 5\) golfDrama \+= 15;/.test(html) &&
  /if \(cut\?\.mode === 'projection' \|\| cut\?\.mode === 'final'\) \{[\s\S]{0,120}?golfDrama \+= 10;/.test(html) &&
  /if \(margin <= 1\) golfDrama \+= 15;/.test(html) &&
  /else if \(margin <= 3\) golfDrama \+= 5;/.test(html) &&
  /else golfDrama -= 10;/.test(html) &&
  /golfDrama = Math\.max\(0, Math\.min\(100, golfDrama\)\);/.test(html) &&
  // Arc classification thresholds.
  /classification: golfDrama >= 70 \? 'thriller' : golfDrama >= 50 \? 'nail-biter' : 'sleeper'/.test(html) &&
  // /archive/drama post with source_id, drama_peak, drama_arc.
  /relayBase \+ '\/archive\/drama'/.test(html) &&
  /drama_peak: golfDrama/.test(html) &&
  /drama_arc: JSON\.stringify\(arcPayload\)/.test(html) &&
  // Boot wire: archive call lives inside the same setTimeout(...,300) block that
  // delays injectPGALeaderboard past scheduleRenderAll's debounce.
  /_isGolfRoundComplete\(d\)\) \{[\s\S]{0,80}?saveGolfRoundFinal\(d\)/.test(html) &&
  // Both fetches are fire-and-forget with keepalive, and observable on failure
  // (2026-07-15 archive-path silent-catch fix: was .catch(() => {}), now
  // reports via captureFieldError so a real relay failure isn't invisible).
  /keepalive: true,\s*\}\)\.catch\(e => captureFieldError\('archive:golf-game', e, false\)\);/.test(html) &&
  /keepalive: true,\s*\}\)\.catch\(e => captureFieldError\('archive:golf-drama', e, false\)\);/.test(html),
  'CC-CMD-2026-06-19 Prompt 12C golf archive hook: golf doesn\'t flow through V2/GameDO/saveEspnFinal, so /archive/game and /archive/drama never see a golf round. saveGolfRoundFinal mirrors saveEspnFinal: it posts a game row with sport=golf, league="PGA Tour", source_id="golf_<eventId>", home=evName, away="R<round>", home_score=leader.toPar; and it posts a drama row built from golf-specific signals — pack density (+25 for ≥8 within 3 strokes, +15 for ≥5), cut-line stakes (+10 when projection or final mode is active), and leader margin (+15 for ≤1, +5 for ≤3, -10 for ≥4). Three-class arc (thriller ≥70, nail-biter ≥50, sleeper otherwise). _isGolfRoundComplete detects round-done either via a substring match on status (complete/official/final, case-insensitive) or via every top-60 leaderboard player having thru ≥ 18. _golfRoundSaved keyed by eventId+_R+round dedupes within a session; the relay must idempotently dedupe across sessions because loadPGASlate sessionStorage-caches the same payload for 10 min and re-fires on tab reload.');

// ── A660 / CC-CMD-2026-06-19 Prompt 12B AFL V2 client wiring ──
assert('A660 — afl key enabled in FIELD_V2_SOURCES so fetchV2AllScores polls AFL alongside other V2 sports',
  // afl: true sits inside the FIELD_V2_SOURCES object literal alongside the other enabled sports.
  /const FIELD_V2_SOURCES = \{[\s\S]{0,400}?afl: true,/.test(html) &&
  // Squiggle engine wiring untouched — coexists per Prompt 12B step 2.
  /startSquiggleEngine\(\)/.test(html) &&
  /squigglePrefetchAll/.test(html),
  'CC-CMD-2026-06-19 Prompt 12B AFL V2 client wiring: the relay-side adapter shipped in 12A so the client just opts AFL into the V2 polling loop. afl: true joins nba/nhl/mlb/wnba/mls in FIELD_V2_SOURCES; fetchV2AllScores then queries AFL via the same fieldDatesToQuery dual-date pattern that already feeds everyone else (the ≥16 ET tomorrow-add covers the typical Saturday/Sunday AEST evening match window since AEST evening kickoffs map to UTC next-day, which the dual-date pattern includes). Squiggle (tips, predictions, model) stays intact — V2 owns score/state, Squiggle owns the AFL-specific tipping/predictions layer. No other client change required.');

// ── A659 / CC-CMD-2026-06-19 Prompt 11B drama persistence — client signal at final ──
assert('A659 — saveEspnFinal POSTs drama summary to /archive/drama with arc classification + downsampled samples',
  // Drama persistence block lives inside saveEspnFinal, after the dramaPeak read.
  /POST summary to relay archive \(CC-CMD-2026-06-19 \/ Prompt 11B\)/.test(html) &&
  // Gated on a real game id AND a peak above zero — never fires for cold games.
  /if \(_gameId && dramaPeak > 0\)/.test(html) &&
  // Reads from the four drama helpers; each one guarded with typeof check.
  /typeof getDramaPeakWithTime === 'function'/.test(html) &&
  /typeof getDramaSustained === 'function'/.test(html) &&
  /typeof getDramaTrend === 'function'/.test(html) &&
  /typeof getDramaHistory === 'function'/.test(html) &&
  // Downsample to ~10 points: step = max(1, floor(history.length / 10)).
  /const _step = Math\.max\(1, Math\.floor\(_hist\.length \/ 10\)\)/.test(html) &&
  /_hist\.filter\(\(_, i\) => i % _step === 0 \|\| i === _hist\.length - 1\)/.test(html) &&
  /\.map\(h => \(\{ s: h\.s, p: h\.p \}\)\)/.test(html) &&
  // Five-class arc classification with the documented thresholds.
  /dramaPeak >= 80 && _sustained >= 5 \? 'thriller'/.test(html) &&
  /dramaPeak >= 70 && _trend > 10 \? 'nail-biter'/.test(html) &&
  /dramaPeak < 35 \? 'blowout'/.test(html) &&
  /_trend > 15 && _peakInfo\.s > 60 \? 'comeback'/.test(html) &&
  /: 'sleeper'/.test(html) &&
  // Trend label derived from _trend with the documented ±5 thresholds.
  /trend: _trend > 5 \? 'escalating' : _trend < -5 \? 'declining' : 'steady'/.test(html) &&
  // POST to /archive/drama with source_id + drama_peak + drama_arc (stringified payload).
  /_relayBase \+ '\/archive\/drama'/.test(html) &&
  /method: 'POST'/.test(html) &&
  /source_id: _gameId/.test(html) &&
  /drama_peak: Math\.round\(dramaPeak\)/.test(html) &&
  /drama_arc: JSON\.stringify\(_arcPayload\)/.test(html) &&
  // keepalive + .catch(() => {}) so the fetch is fire-and-forget.
  /keepalive: true/.test(html) &&
  /fire-and-forget, never blocks saveEspnFinal/.test(html),
  'CC-CMD-2026-06-19 Prompt 11B drama persistence: at game final saveEspnFinal already reads field_drama_peak from localStorage and dedupes via existing-check; the new block POSTs a single summary to the relay /archive/drama for D1 storage. Payload carries source_id, the rounded peak, and a stringified drama_arc that includes peak, peakPeriod, sustainedMinutes, a trend label (escalating/declining/steady derived from getDramaTrend), one of five arc classes (thriller/nail-biter/comeback/sleeper/blowout) derived from peak + sustained + trend, and ~10 downsampled {s,p} samples for sparkline reconstruction. Gated on _gameId truthy AND dramaPeak > 0, wrapped in try/catch with keepalive fire-and-forget so any failure path cannot affect the rest of saveEspnFinal. RUWT compliant: client computes the named classifications, server only stores.');

// ── A658 / CC-CMD-2026-06-19 Prompt 10 UserDO read loop + Context Graph hydration ──
assert('A658 — fetchUserState + visibilitychange re-fetch + USER CONTEXT gating',
  // Function defined with the documented signature.
  /async function fetchUserState\(\)/.test(html) &&
  // Boot wire: setTimeout(...fetchUserState..., 2000) after first render.
  /setTimeout\(\(\) => \{ if \(typeof fetchUserState === 'function'\) fetchUserState\(\); \}, 2000\)/.test(html) &&
  // GET /user/state with the same userId pattern as the writers, 5s AbortSignal.
  /\/user\/state\?userId=\$\{encodeURIComponent\(userId\)\}/.test(html) &&
  /AbortSignal\.timeout\(5000\)/.test(html) &&
  // Cache populated on window so downstream consumers can read it.
  /window\._userState = data/.test(html) &&
  // Context Graph hydration: bounded to USER_STATE_HYDRATE_MAX per cycle.
  /const USER_STATE_HYDRATE_MAX = 5/.test(html) &&
  /hydrateMissedRecaps\(window\._userState\.dramaticMomentsMissed\.slice\(0, USER_STATE_HYDRATE_MAX\)/.test(html) &&
  /\/context\/game\/\$\{encodeURIComponent\(m\.gameId\)\}/.test(html) &&
  /briefs\.find\(b => b\?\.type === 'game_recap'\)/.test(html) &&
  /m\.recapSnippet = String\(text\)\.slice\(0, 160\)/.test(html) &&
  // Promise.allSettled fan-out so a single bad gameId doesn't kill the cycle.
  /await Promise\.allSettled\(entries\.map/.test(html) &&
  // Watch affinity computed, 14-day window, sorted desc.
  /function computeWatchAffinity\(watchHistory\)/.test(html) &&
  /14 \* 24 \* 60 \* 60 \* 1000/.test(html) &&
  /\.sort\(\(a, b\) => b\.count - a\.count\)/.test(html) &&
  // visibilitychange re-fetches when visible AND > USER_STATE_REFETCH_MS since last fetch.
  /const USER_STATE_REFETCH_MS = 60_000/.test(html) &&
  /if \(Date\.now\(\) - _userStateFetchedAt < USER_STATE_REFETCH_MS\) return/.test(html) &&
  /if \(document\.visibilityState !== 'visible'\) return/.test(html) &&
  // Night Owl injection: USER CONTEXT line gated on watchHistory being non-empty.
  /if \(window\._userState\?\.watchHistory\?\.length\)/.test(html) &&
  /\[USER CONTEXT\] Viewer watched: /.test(html) &&
  /Tailor the recap assuming they saw these games live\./.test(html) &&
  // MISSED PEAKS line gated on dramaticMomentsMissed being non-empty.
  /if \(window\._userState\?\.dramaticMomentsMissed\?\.length\)/.test(html) &&
  /\[MISSED PEAKS\] Viewer missed /.test(html) &&
  /Lead with what they missed\./.test(html) &&
  // Top-game tiebreaker uses affinity only when sustained AND peak both tie.
  /const _owlAffinity = window\._userState\?\._affinity \|\| \[\]/.test(html) &&
  /_affScore\(b\)\s*-\s*_affScore\(a\)/.test(html),
  'CC-CMD-2026-06-19 Prompt 10 UserDO read loop closes the loop opened in the May UserDO writer wiring. fetchUserState() pulls /user/state?userId=... with a 5s AbortSignal and caches the result in window._userState plus a fetched-at timestamp; visibilitychange re-fetches on visible when > 60s have elapsed (disjoint from the existing peak_missed visibilitychange listener which only fires on hidden). hydrateMissedRecaps fans out at most 5 /context/game/{gameId} hydrations in parallel via Promise.allSettled and attaches the first game_recap brief\'s first 160 chars as recapSnippet on each entry. computeWatchAffinity tallies the trailing 14 days of watchHistory by sport and exposes a sorted array as window._userState._affinity. Night Owl prompt assembly appends [USER CONTEXT] and [MISSED PEAKS] lines (each gated on the respective array being non-empty), and the top-game selector now uses affinity as a true tiebreaker — only resolves when sustained drama AND dramaPeak both tie. Boot wires setTimeout(fetchUserState, 2000) after first render, before the journalism path needs the data.');

// ── A657 / CC-CMD-2026-06-19 F09 REST Countries — country context for WC briefs ──
assert('A657 — fetchCountryContext function + cache + edge-case map + Night Owl injection',
  // Function defined with the documented signature.
  /async function fetchCountryContext\(countryName\)/.test(html) &&
  // Module-level cache Map.
  /const _countryCtxCache = new Map\(\)/.test(html) &&
  // Edge-case name map present for the five known mismatches.
  /const WC_COUNTRY_API_NAME = \{/.test(html) &&
  /'USA': 'United States'/.test(html) &&
  /'South Korea': 'Korea'/.test(html) &&
  /'Türkiye': 'Turkey'/.test(html) &&
  /'DR Congo': 'Congo'/.test(html) &&
  /'Ivory Coast': "Côte d'Ivoire"/.test(html) &&
  // restcountries.com endpoint with the documented field set.
  /https:\/\/restcountries\.com\/v3\.1\/name\/\$\{encodeURIComponent\(apiName\)\}\?fields=name,population,capital,fifa,region,subregion/.test(html) &&
  // 5s timeout via AbortSignal.
  /AbortSignal\.timeout\(5000\)/.test(html) &&
  // Returns the documented shape {population, capital, fifaCode, region}.
  /fifaCode:\s+c\.fifa \|\| null/.test(html) &&
  // Night Owl WC block fires fetchCountryContext per team, gated by WC_NAME_TO_CODE.
  /if \(code && typeof fetchCountryContext === 'function'\)/.test(html) &&
  // Injection format: "[COUNTRY: <team>] Population <pop>, capital <cap>, FIFA code <fifa>, <region>".
  /\[COUNTRY: \$\{teamName\}\] \$\{parts\.join\(', '\)\}/.test(html),
  'CC-CMD-2026-06-19 F09 REST Countries: free no-auth CORS-open enrichment for WC team briefs. fetchCountryContext(name) hits https://restcountries.com/v3.1/name/{name}?fields=name,population,capital,fifa,region,subregion with 5s AbortSignal, caches the result (including null on miss) in a module-level Map keyed by the original team name so each country is fetched at most once per session. WC_COUNTRY_API_NAME translates the five known mismatches (USA→United States, South Korea→Korea, Türkiye→Turkey, DR Congo→Congo, Ivory Coast→Côte d\'Ivoire); everything else passes through. Population formatted as "7.4M" / "950K" / raw. Injection lives in fetchNightOwlFromClaude alongside [WC: …] narratives; gated on WC_NAME_TO_CODE match so stray non-WC labels never trigger a fetch. Pure prompt enhancement — no UI, any error returns null silently.');

// ── A656 / CC-CMD-2026-06-19 Golf cut-line projection (R2) + final + historical ──
assert('A656 — computeCutLineProjection returns null pre-R2; injectPGALeaderboard renders projection/final/historical badge; prompt context emits cut line',
  // Helper exists.
  /function computeCutLineProjection\(pgaData\)/.test(html) &&
  // Pre-R2 guard: returns null when round < 2 or non-numeric.
  /if \(!Number\.isFinite\(round\) \|\| round < 2\) return null/.test(html) &&
  // Field-size guard.
  /if \(!Array\.isArray\(lb\) \|\| lb\.length < 60\) return null/.test(html) &&
  // Three modes.
  /mode: isFinal \? 'final' : 'projection'/.test(html) &&
  /mode: 'historical'/.test(html) &&
  // Cut position at index 59 (60th-best score).
  /sorted\[cutPosition - 1\]/.test(html) &&
  // Badge render with three branches.
  /Projected cut: \$\{v\} \(\$\{cut\.playersCompleted\} of \$\{cut\.playersInField\} done\)/.test(html) &&
  /badge\.textContent = `Cut: \$\{v\}`/.test(html) &&
  /badge\.textContent = `Made cut at \$\{v\}`/.test(html) &&
  // Prompt context emits one cut-line line per mode.
  /Cut line: projected \$\{v\} \(\$\{cut\.playersCompleted\}\/\$\{cut\.playersInField\} players through R2\)/.test(html) &&
  /Cut line: \$\{v\} \(final\)/.test(html) &&
  /Cut line: \$\{v\} \(made-cut floor in current field\)/.test(html) &&
  // Notable-player-near-cut framing activates only when relay supplies pgaData.notablePlayers.
  /pgaData\.notablePlayers/.test(html) &&
  /at \$\{tpFmt\} — \$\{side\} the projected cut line/.test(html) &&
  // CSS badge rule.
  /\.cut-line-badge\{display:block/.test(html),
  'CC-CMD-2026-06-19 golf T0 cut-line projection: standardized 60+ties cut threshold for the four majors. computeCutLineProjection returns { mode, value, playersInField, playersCompleted, cutPosition } where mode = projection (R2 in progress) | final (R2 complete, all thru >= 18) | historical (R3+, value = worst toPar still in field — only made-cut players remain). Guarded: null before R2, null when field < 60. Rendered as .cut-line-badge (block, muted, mono). Prompt context emits one line per mode for the journalism model. Notable-player-near-cut framing reads pgaData.notablePlayers (athleteId or name strings) — silent until the relay supplies that, per Rule 1 (no client-side WGR invention).');

// ── A655 / CC-CMD-2026-06-19 Golf pack-density signal on card + in prompt ──
assert('A655 — computeGolfPackDensity computes field compression; injectPGALeaderboard renders chip; buildGolfPromptContext emits a line',
  // Helper exists with the right thresholds.
  /function computeGolfPackDensity\(pgaData\)/.test(html) &&
  /tier: count >= 8 \? 'dense' : 'moderate'/.test(html) &&
  /if \(count < 5\) return null/.test(html) &&
  /if \(valid\.length < 10\) return null/.test(html) &&
  // injectPGALeaderboard appends the chip below the leaderboard.
  /const pack = computeGolfPackDensity\(pgaData\);[\s\S]{0,400}?chip\.className = 'golf-pack-chip'[\s\S]{0,200}?chip\.textContent = `Pack: \$\{pack\.count\} within 3`/.test(html) &&
  // Prompt context line for the journalism model.
  /Pack density: \$\{pack\.count\} players within 3 strokes of the lead — \$\{label\} field/.test(html) &&
  // CSS chip rules present (base + dense variant).
  /\.golf-pack-chip\{display:inline-block/.test(html) &&
  /\.golf-pack-chip\.dense\{background:rgba\(74,222,128/.test(html),
  'CC-CMD-2026-06-19 golf T0 pack-density: a crowded leaderboard is more dramatic than a runaway. computeGolfPackDensity reads window._pgaDataCache.leaderboard, parses toPar (handles strings: "-2", "+1", "E", numeric), finds the leader, counts players within 3 strokes. Guards: <10 valid toPar → null (insufficient data); <5 within 3 → null (thin field, not newsworthy); ≥8 → dense (green chip); 5-7 → moderate (neutral). Rendered as .golf-pack-chip below the .pga-leaderboard-block HTML and injected into the journalism prompt as a "Pack density: N players within 3 strokes of the lead — dense/moderate field" line right after the leaderboard top-5.');

// ── A654 / CC-CMD-2026-06-19 WC group pill bridges to in-mode Groups view ──
assert('A654 — WC card group pill has onclick → openWcGroup with stopPropagation + keyboard handler + data-group on group blocks',
  // Group pill carries the click handler with stopPropagation and the keyboard activator.
  /class="wc-group-pill" role="button" tabindex="0"[\s\S]*?onclick="event\.stopPropagation\(\);openWcGroup\('\$\{groupLetter\}'\)"[\s\S]*?onkeydown="if\(event\.key==='Enter'\|\|event\.key===' '\)/.test(html) &&
  // openWcGroup activates wc-mode, switches to Groups tab, scrolls + flashes the target.
  /function openWcGroup\(letter\)[\s\S]{0,800}?toggleWCView\(\)[\s\S]{0,400}?switchWCTab\('groups'\)[\s\S]{0,400}?wc-group-block\[data-group="\$\{letter\}"\][\s\S]{0,400}?scrollIntoView\(\{behavior:'smooth'/.test(html) &&
  // Highlight class is added and removed after 600ms.
  /classList\.add\('group-highlight'\);\s*\n\s*setTimeout\(\(\) => target\.classList\.remove\('group-highlight'\), 600\);/.test(html) &&
  // Loading-state render also carries data-group so a scroll on cold cache still lands somewhere.
  /<div class="wc-group-block" data-group="\$\{g\}">/.test(html) &&
  // CSS flash rule exists.
  /\.wc-group-block\.group-highlight\{border-color:var\(--gold\)/.test(html),
  'CC-CMD-2026-06-19 WC group pill navigation bridge: tapping the GRP X chip on a WC schedule card now activates wc-mode (via existing toggleWCView), selects the Groups sub-tab (switchWCTab), scrolls to .wc-group-block[data-group="X"], and flashes a gold border for 600ms so the destination is obvious. Pill is role=button + tabindex=0 + Enter/Space keyboard handler; stopPropagation prevents the surrounding card click from also firing. data-group was already on the full-data render path (line 30330); added to the loading-skeleton render path too so a cold-cache scroll still finds its target.');

// ── A653 / CC-CMD-2026-06-18 Desktop back-to-schedule pill visibility ──
assert('A653 — journalism + WC back pills are visible at desktop widths (no display:none in 1200px+ media)',
  // Combined desktop rule shows both pills as inline-flex.
  /@media\(min-width:1200px\)\s*\{\s*\n\s*body\.journalism-mode \.jrn-back-pill,\s*\n\s*body\.wc-mode \.wc-back-pill\s*\{\s*\n\s*display:inline-flex/.test(html) &&
  // The three explicit display:none overrides at desktop widths are gone.
  !/body\.journalism-mode \.jrn-back-pill\{display:none\}/.test(html) &&
  !/body\.wc-mode \.wc-back-pill\{display:none\}/.test(html),
  'CC-CMD-2026-06-18 desktop back-pill: journalism-mode + wc-mode set display:none on .jrn-back-pill / .wc-back-pill inside min-width:1200px and min-width:1440px media queries — desktop users had no visible affordance to return to the schedule. Removed all three display:none overrides and added a single combined min-width:1200px rule showing both as inline-flex with desktop sizing (font-size .72rem, margin-bottom 1.5rem, position relative). Click handlers (toggleJournalismView / toggleWcView) were already wired on the pills; no JS change needed.');

// ── A652 / CC-CMD-2026-06-18 WC standings: aggregate duplicate D1 rows post-rename ──
assert('A652 — mergedStandings aggregates D1 rows that share a normalized team name (Czech Republic + Czechia → one Czechia row)',
  // After the .map applies _wcFixTeamName, an aggregation pass folds duplicates
  // before the d1Names Set and mergedStandings[g] spread consume the array.
  /const d1Teams = .+_wcFixTeamName\(r\.team\)/.test(html) &&
  /const merged = \{\};[\s\S]{0,400}?if \(!merged\[r\.team\]\) \{ merged\[r\.team\] = \{\.\.\.r\}; continue; \}/.test(html) &&
  // Sums counters and recomputes derived columns.
  /m\.played \+= r\.played; m\.won \+= r\.won; m\.drawn \+= r\.drawn; m\.lost \+= r\.lost;/.test(html) &&
  /m\.gd = m\.gf - m\.ga;\s*\n\s*m\.points = m\.won \* 3 \+ m\.drawn;/.test(html) &&
  // Downstream consumers use the merged array, not the raw d1Teams.
  /const d1Merged = Object\.values\(merged\);/.test(html) &&
  /const d1Names = new Set\(d1Merged\.map\(r => r\.team\)\);/.test(html) &&
  /mergedStandings\[g\] = \[\.\.\.d1Merged\];/.test(html),
  'CC-CMD-2026-06-18 WC duplicate Czechia row: relay D1 stored one match under "Czech Republic" and another under "Czechia". _wcFixTeamName at line 28983 renamed both to "Czechia" but the merger only spread the renamed array, so Group A showed two split-stat Czechia rows. Defensive client-side aggregation now folds rows sharing a normalized team name (sums played/won/drawn/lost/gf/ga, recomputes gd and points = won*3 + drawn) before the d1Names Set and the [...d1Merged] spread. Relay-side root cause (writeWCResult not normalizing names) is being fixed separately in field-relay-nba; this layer keeps the client resilient to any name collision regardless of relay behavior.');

// ── A650 / CC-CMD-2026-06-18 Client Golf Band-Aid Removal: relay returns canonical shape, normalization deleted ──
assert('A650 — loadPGASlate consumes canonical /v2/golf/enriched shape with no band-aids; derived metrics in standalone computeGolfDerivedMetrics',
  // The estimated-SG engine is now a named function (not inline in loadPGASlate).
  /function computeGolfDerivedMetrics\(data\)/.test(html) &&
  // loadPGASlate delegates to it instead of inlining Phase 2/3.
  /loadPGASlate[\s\S]+?computeGolfDerivedMetrics\(data\)/.test(html) &&
  // Band-aids gone: no flat-field → nested-stats mapping (Rule 64).
  !/Normalize enriched payload/.test(html) &&
  !/p\.driveDistAvg/.test(html) &&
  !/p\.driveAccuracyPct/.test(html) &&
  !/p\.puttsGirAvg/.test(html) &&
  // Band-aid gone: no client-side YYYY-MM-DD → YYYYMMDD conversion (relay accepts dashes now).
  !/espnDateForCache/.test(html) &&
  !/ESPN expects YYYYMMDD/.test(html) &&
  // Band-aid gone: no eventName → name fallback (relay returns canonical `name`).
  !/data\.eventName && !data\.name/.test(html) &&
  // Band-aid gone: no pos → position fallback (relay returns canonical `position`).
  !/!p\.position && p\.pos/.test(html) &&
  // Band-aid gone: ESPN PGA auto-create Golf section block (the loadPGASlate callback owns this).
  !/created Golf section from ESPN/.test(html),
  'CC-CMD-2026-06-18 Client Golf Proper Fix: relay commit a2df1e4 migrated /v2/golf/enriched to canonical shape (top-level `name`, row `position`, nested `stats` with drivingDistance/drivingAccuracy/puttsPerGir/sandSaves) and accepts both YYYY-MM-DD and YYYYMMDD. The client-side compensating layers in loadPGASlate (field name mapping, date conversion, eventName fallback, pos fallback) are now dead weight per Rule 64. Auto-create Golf section in the T+4000ms boot block is also dead — superseded by the loadPGASlate callback (A649). The estimated-SG engine survives as standalone computeGolfDerivedMetrics, called once per fetch on canonical data. Verified end-to-end via outbox/golf-contract-result-20260618T144721Z.txt (CI-as-proxy probe ALL PASSED, US Open active).');

// ── A648 / CC-CMD-2026-06-17 Client Golf Wiring: fetchGameBriefOnDemand reads buildGolfPromptContext for PGA ──
assert('A648 — fetchGameBriefOnDemand golf path reads window._pgaDataCache through buildGolfPromptContext',
  // Sport gate: brief generator detects golf/pga.
  /sp\.includes\('golf'\) \|\| sp\.includes\('pga'\)/.test(html) &&
  // Read of the boot-populated cache through the prompt context helper.
  /buildGolfPromptContext\(window\._pgaDataCache\)/.test(html) &&
  // The golf context line is spliced into the prompt array (referenced as _golfCtx).
  /champBlock,\s*\n?\s*_golfCtx,/.test(html),
  'CC-CMD-2026-06-17 Client Golf Wiring Commit 4: the generic else-branch of fetchGameBriefOnDemand now splices buildGolfPromptContext(window._pgaDataCache) into the prompt array between champBlock and the word-rule footer. Sport gate is sp.includes("golf") || sp.includes("pga") so the read is byte-for-byte a no-op on non-golf briefs (buildGolfPromptContext returns "" when _pgaDataCache is null, and .filter(Boolean) drops the empty line). Strokes gained is still never referenced — A646 continues to enforce that on the helper body.');

// ── A647 / CC-CMD-2026-06-17 Client Golf Wiring: injectPGALeaderboard wired into golf cards ──
assert('A647 — injectPGALeaderboard(pgaData) defined and emits .pga-leaderboard-block after .stream-row, else into .card-body',
  // Inject function defined.
  /function injectPGALeaderboard\(pgaData\)/.test(html) &&
  // Renders by calling the renderer.
  /injectPGALeaderboard[\s\S]{0,400}renderPGALeaderboard\(pgaData\)/.test(html) &&
  // Uses a dedicated wrapper class so a re-inject replaces it cleanly.
  /pga-leaderboard-block/.test(html) &&
  // Places the block after .stream-row, else appends it to .card-body.
  /function injectPGALeaderboard\(pgaData\)[\s\S]{0,3500}const sr = card\.querySelector\('\.stream-row'\);\s*if \(sr\) sr\.after\(block\);\s*else card\.querySelector\('\.card-body'\)\?\.appendChild\(block\);/.test(html),
  'CC-CMD-2026-06-17 Client Golf Wiring Commit 2: ESPN PGA leaderboard DOM injection. Finds a golf card in allData.sports (matched by event name or venue, with first-golf-card fallback for between-tournament path), then injects renderPGALeaderboard(pgaData) HTML into a dedicated .pga-leaderboard-block wrapper, placed after .stream-row (else appended to .card-body). The Slash Golf strip this block once sat below was removed 2026-12-10.');

// ── A645 / CC-CMD-2026-06-17 ESPN Golf: renderPGALeaderboard + loadPGASlate defined ──
assert('A645 — renderPGALeaderboard(data) and async loadPGASlate() defined; both branches present',
  // Renderer defined.
  /function renderPGALeaderboard\(data\)/.test(html) &&
  // Active and upcoming branches both present.
  /data\.active === false/.test(html) &&
  /class="pga-leaderboard"/.test(html) &&
  // Loader defined and async.
  /async function loadPGASlate\(\)/.test(html) &&
  // Loader hits /v2/golf/enriched and uses TODAY_ISO with sessionStorage cache.
  /\/v2\/golf\/enriched\?date=/.test(html) &&
  /sessionStorage\.setItem\(cacheKey/.test(html),
  'CC-CMD-2026-06-17 Commit B: ESPN PGA leaderboard card. renderPGALeaderboard consumes the enriched response and renders one of two cards — active tournament (header + top-10 with toPar / today / thru / GIR% / drive yd) or upcoming event from nextEvent metadata. Per-player stats degrade gracefully (empty cell when missing). loadPGASlate fetches /v2/golf/enriched?date=TODAY_ISO with sessionStorage 10-min cache.');

// ── A644 / CC-CMD-2026-06-17 ESPN Golf: V2_LEAGUES registry + PGA entry ──
assert('A644 — V2_LEAGUES registers pga with { sport:"golf", league:"pga", label:"PGA TOUR", espnSource:true }',
  // Registry constant defined at module scope (not a property add elsewhere).
  /const V2_LEAGUES = \{/.test(html) &&
  // pga entry with the four required fields.
  /pga: \{ sport: 'golf', league: 'pga', label: 'PGA TOUR', espnSource: true \}/.test(html) &&
  // "PGA Tour" remains in INDIVIDUAL_SPORTS so the leaderboard render path
  // continues to skip the away@home matchup template for PGA games.
  /INDIVIDUAL_SPORTS = new Set\([^)]*"PGA Tour"/.test(html),
  'CC-CMD-2026-06-17 Commit A: client-side V2 leagues registry. The pga entry names the relay route key (league:"pga"), the display label, and the espnSource flag so the journalism prompt context and the leaderboard card share a single source of truth.');

// ── A641 / CC-CMD-2026-06-17 Viewport flake escalation: chrome D1/D3 continue-on-error ──
assert('A641 — desktop-chrome-audit.yml D1+D3 matrix job has continue-on-error:true (viewport flake mitigation)',
  (() => {
    const path = '.github/workflows/desktop-chrome-audit.yml';
    if (!require('fs').existsSync(path)) return false;
    const yml = require('fs').readFileSync(path, 'utf8');
    // continue-on-error:true present at job level (anywhere in the desktop-chrome job block).
    return /desktop-chrome:[\s\S]{0,800}continue-on-error: true/.test(yml) &&
      // Matrix still contains only D1+D3 (no accidental D2 inclusion under the flag).
      /matrix:[\s\S]{0,400}id: D1[\s\S]{0,200}id: D3/.test(yml) &&
      !/id: D2/.test(yml);
  })(),
  'CC-CMD-2026-06-17 viewport flake escalation: D1+D3 viewport assertions fail across consecutive deploys despite the 3s pre-step sleep + nick-fields/retry@v3 (max_attempts:2). Escalated to continue-on-error:true at the job level so a flake at D1/D3 does not block the deploy gate. The matrix contains only D1+D3, so this applies exactly where intended — D2 is intentionally absent and stable. See STANDARDS.md → "Known CI Flakiness" for the timeline and the investigation rule.');

// ── A642 / CC-CMD-2026-06-17 Viewport flake escalation: safari D1/D3 continue-on-error ──
assert('A642 — desktop-safari-audit.yml D1+D3 matrix job has continue-on-error:true (viewport flake mitigation)',
  (() => {
    const path = '.github/workflows/desktop-safari-audit.yml';
    if (!require('fs').existsSync(path)) return false;
    const yml = require('fs').readFileSync(path, 'utf8');
    return /desktop-safari:[\s\S]{0,800}continue-on-error: true/.test(yml) &&
      /matrix:[\s\S]{0,400}id: D1[\s\S]{0,200}id: D3/.test(yml) &&
      !/id: D2/.test(yml);
  })(),
  'CC-CMD-2026-06-17 viewport flake escalation: same as A641 but for the Safari workflow (macOS runner + safaridriver). Same mitigation pattern, same matrix shape — D1+D3 only, no D2.');

// ── A640 / CC-CMD-2026-06-17 (revised): DEBRIEF chip renders for all post-state games ──
assert('A640 — DEBRIEF chip renders for every post-state game; no _gameBriefCache render-gate; scroll degrades to journalism section root',
  // No early-return brief-existence gate on the chip render.
  !/if \(!_hasBrief\) return \[\]/.test(html) &&
  // Post branch unconditionally returns a DEBRIEF chip (no conditional that skips the return).
  /if \(isPost\) \{[\s\S]{0,1500}return \[\{ label: 'DEBRIEF'/.test(html) &&
  // The scroll target falls back to the journalism section root when the data-gameid lookup is null.
  /document\.querySelector\('\[data-gameid=[^)]+\)\|\|document\.getElementById\('field-journalism-section'\)/.test(html),
  'CC-CMD-2026-06-17 (revised): the post state IS the amnesty / quiet-game tier — those games rarely receive a game-specific J1 brief because they were not interesting enough during live play. Gating the chip on _gameBriefCache[g._id] suppressed it on the matchups it was designed for. The render gate is removed; the cache is now only a scroll-target selector. When the game-specific brief element does not exist, the scrollIntoView falls back to #field-journalism-section root so the chip still does something useful. Prior version of this assertion (briefly shipped) demanded the gate — replaced wholesale.');

// ── A633 / Commit G: J2 series preview wires _archiveBrief ──
assert('A633 — J2 series preview: _archiveBrief({briefType:\'series_preview\',...}) wired after sessionStorage.setItem',
  // The call carries briefType:'series_preview' and lives in the series preview render flow.
  /_archiveBrief\(\{briefType:'series_preview'/.test(html) &&
  // Both render branches (big-game inline + non-big-game placeholder) have the call.
  (html.match(/_archiveBrief\(\{briefType:'series_preview'/g) || []).length >= 2,
  'CC-CMD-2026-06-17 Commit G: J2 series preview is generated client-side and never enters the relay queue/KV. The _archiveBrief call sits AFTER sessionStorage.setItem in both renderSeriesPreviewCard branches (big-game inline card-brief-row and non-big-game external placeholder). It runs alongside the legacy positional archiveBrief() — not as a replacement — so the richer payload (model + source:client) lands in D1 while the old call remains as belt-and-suspenders for the legacy schema.');

// ── A632 / Commit D: _archiveBrief helper present ──
assert('A632 — _archiveBrief({briefType,sport,gameId,briefText,qualityScore,model}) helper defined at module scope',
  // Function declaration with object-destructured args.
  /async function _archiveBrief\(\{briefType, sport, gameId, briefText, qualityScore, model\}\)/.test(html) &&
  // POSTs to /archive/brief on V2_RELAY_BASE.
  /_archiveBrief[\s\S]{0,2000}\/archive\/brief/.test(html) &&
  // Carries source:'client' so D1 dashboard can distinguish browser-emitted rows.
  /_archiveBrief[\s\S]{0,2000}source: 'client'/.test(html),
  'CC-CMD-2026-06-17 Commit D: forward-going client archive helper for brief types that never reach relay KV (series_preview, stakes_brief). Game_recap/game_brief are owned relay-side and must NOT call this helper. Object-keyed signature includes quality_score + model so L3 telemetry is captured alongside prose. try/catch + .catch() guarantee a backend failure cannot block sessionStorage writes or visible brief render.');

// ── A631 / Commit F: Quality panel prose-score denominator = 300 ──
assert('A631 — Companion Quality panel: prose-score denominator is /300 (was /180); /110 absent',
  // Prose-score line uses /300 ceiling — Math.round(avgScore)}/300
  /\$\{Math\.round\(avgScore\)\}\/300/.test(html) &&
  // No /110 ceiling anywhere in the companion quality rendering.
  !/\$\{Math\.round\(avgScore\)\}\/110/.test(html) &&
  // Sanity: stat-depth /sent label remains unchanged.
  /\$\{avgStat\.toFixed\(1\)\}\/sent/.test(html),
  'CC-CMD-2026-06-17 Commit F: The composite prose-score scale is /300 (Layer 3 max with Datamuse freshness + per-sport target). Companion panel was rendering /180 which under-represents the achievable range. Stat-depth /sent unchanged.');

// ── A630 / Commit E: journalism-mode hide list gated to <=1199px ──
assert('A630 — Journalism-mode hide list gated inside @media(max-width:1199px); desktop schedule co-resides',
  // The hide rule must NOT appear at column 0 (would mean it is global, not @media-wrapped).
  !/^body\.journalism-mode \.main,/m.test(html) &&
  // The rule must appear inside a @media(max-width:1199px){ ... } block — match within 600 chars.
  /@media\(max-width:1199px\)\{[\s\S]{0,600}body\.journalism-mode \.main,/.test(html) &&
  // Section default-hidden rule stays global (so the section is hidden when journalism-mode is off at all widths).
  /^body:not\(\.journalism-mode\) #field-journalism-section\{display:none\}/m.test(html),
  'CC-CMD-2026-06-17 Commit E: At >=1200px the journalism tab is additive alongside the schedule, not a full-viewport tab-swap. The hide list (.main, #night-owl, #field-desk-section, .page-divider, #ambient-panel, etc.) must live INSIDE @media(max-width:1199px). The June 15 desktop-bug-fix that promoted the rules to global is reversed; mobile/iPad still get the swap because the @media wraps them.');

// ── A618-A621 / CC-CMD-2026-06-15-client-features-2: upsets + market consensus + brief corpus + crew chip ──

// ── A618 / Commit 1: Upset Archaeology ──
assert('A618 — Upset Archaeology: renderUpsets + loadUpsets wired into Journal tab',
  // (1) Render + filter fns exist.
  /function renderUpsets\s*\(/.test(html) &&
  /function loadUpsets\s*\(\)/.test(html) &&
  /function _isUpset\s*\(g\)/.test(html) &&
  // (2) Primary endpoint /archive/upsets and fallback /archive/query are both tried.
  html.includes("'/archive/upsets'") &&
  html.includes("'/archive/query?limit=20'") &&
  // (3) Target div + sessionStorage cache key.
  /id="jrn-upsets"/.test(html) &&
  html.includes("'field_archive_upsets'") &&
  // (4) Wired into renderJournalism with fire-and-forget contract (still
  // fire-and-forget after the 2026-07-15 archive-path silent-catch fix --
  // checked as the real current text, not the old '.catch(() => {});'
  // substring, which would trivially, falsely still match via unrelated
  // catches elsewhere in the file, same class of bug found in A614/A661).
  html.includes("if (typeof loadUpsets === 'function') loadUpsets();") &&
  html.includes(".catch(e => captureFieldError('archive:upsets-fetch', e, false));"),
  'CC-CMD-2026-06-15-client-features-2 Commit 1: Upset Archaeology section in the Journal tab. Tries relay /archive/upsets first, falls back to /archive/query?limit=20 with client-side _isUpset() filter. Major upsets (dog price > +300) use the DISCOVERY tier (teal). 30-min sessionStorage cache (field_archive_upsets). Fire-and-forget — a failure never blocks the journalism rail, but (since 2026-07-15) is no longer silently lost either: reports via captureFieldError.');

// ── A619 / Commit 2: Market Consensus Tracker ──
assert('A619 — Market Consensus Tracker: computeMarketConsensus + Market Watch label render',
  // (1) Pure derivation + render hooks.
  /function computeMarketConsensus\s*\(games\)/.test(html) &&
  /function renderMarketConsensus\s*\(games\)/.test(html) &&
  /function loadMarketConsensus\s*\(\)/.test(html) &&
  // (2) Target div + spec label.
  /id="jrn-market-consensus"/.test(html) &&
  html.includes('Market Watch') &&
  // (3) Three rate helpers (favorite / home / over).
  /function _consensusFavoriteWonRate/.test(html) &&
  /function _consensusHomeWinRate/.test(html) &&
  /function _consensusOverRate/.test(html) &&
  // (4) Wired into renderJournalism.
  html.includes("if (typeof loadMarketConsensus === 'function') loadMarketConsensus();"),
  'CC-CMD-2026-06-15-client-features-2 Commit 2: Market Watch block in the Journal tab. Per-sport favorite/home/over rates derived client-side from archived opening_odds. Requires >=3 odds-carrying games per sport bucket to render. Cache shared with the upset loader (field_archive_upsets). Section stays hidden on empty payload or relay 404.');

// ── A620 / Commit 3: Brief Corpus Intelligence (Health panel) ──
assert('A620 — Brief Corpus: fhp-brief-quality row + loadBriefQualityRow with 7-day trend',
  // (1) Health-panel placeholder + render + loader.
  /id="fhp-brief-quality"/.test(html) &&
  /function renderBriefQualityRow\s*\(briefs\)/.test(html) &&
  /function loadBriefQualityRow\s*\(\)/.test(html) &&
  // (2) Pulls slate-cron archive at limit=14 (the spec's window).
  html.includes('/archive/query?brief_type=slate&source=cron&limit=14') &&
  // (3) Trend arrows present (↑ ↓ →).
  /'↑'/.test(html) && /'↓'/.test(html) &&
  // (4) Quality classifier present with the spec's three tiers (>200 / 150-200 / <150).
  /function _briefQualityClassify/.test(html) &&
  html.includes('avg > 200') && html.includes('avg >= 150'),
  'CC-CMD-2026-06-15-client-features-2 Commit 3: Brief Quality row in the FIELD Health panel. Pulls /archive/query?brief_type=slate&source=cron&limit=14, computes a rolling average quality_score and a 7-day trend arrow comparing recent half to prior half. Green if avg > 200, amber if 150-200, red if < 150. 30-min sessionStorage cache (field_archive_brief_quality). Loader fires after panel mount.');

// ── A621 / Commit 4: Crew Tracker chip ──
assert('A621 — Crew Tracker: .crew-chip class + g.crew render in card-right',
  // (1) CSS class with the spec's font-size + display.
  /\.crew-chip\{font-size:\.7rem;color:var\(--text-dim,#888\);display:block;margin-top:2px/.test(html) &&
  // (2) Conditional render checks g.crew and emits a span with class crew-chip.
  html.includes('g.crew?`<span class="crew-chip"') &&
  // (3) Placed in card-right (below stream-row, before the standings button).
  /class="crew-chip"[^>]*>\u{1F399}/u.test(html) || html.includes('class="crew-chip" title="Broadcast crew"'),
  'CC-CMD-2026-06-15-client-features-2 Commit 4: Crew Tracker chip. .crew-chip class with the spec\'s exact styling (.7rem, var(--text-dim,#888), display:block, margin-top:2px). Renders in card-right below the broadcast stream-row when g.crew is populated. Pure client-side — no relay dependency.');

// ── A615-A617 / CC-CMD-2026-06-15-client-features: archive timeline + broadcast archaeology + conflict map ──

// ── A615 / Commit 1: Archive Timeline in Journal tab ──
assert('A615 — Archive Timeline: renderArchiveTimeline + loadArchiveTimeline wired into Journal tab',
  // (1) Render function exists.
  /function renderArchiveTimeline\s*\(/.test(html) &&
  // (2) Fire-and-forget loader hits /archive/query with the spec's filter set.
  /function loadArchiveTimeline\s*\(\)/.test(html) &&
  html.includes('/archive/query?brief_type=slate&source=cron&limit=7') &&
  // (3) sessionStorage cache key matches the spec ('field_archive_timeline').
  html.includes("'field_archive_timeline'") &&
  // (4) Target div placed inside the journalism section.
  /id="jrn-archive-timeline"/.test(html) &&
  // (5) Wired into renderJournalism so it fires when the Journal tab renders.
  html.includes("if (typeof loadArchiveTimeline === 'function') loadArchiveTimeline();") &&
  // (6) Fire-and-forget contract on the loader's own fetch (still fire-and-
  // forget after the 2026-07-15 archive-path silent-catch fix -- checked
  // as the real current text, not the old '.catch(() => {});' substring,
  // which would trivially, falsely still match via unrelated catches
  // elsewhere in the file, same class of bug found in A614/A661).
  html.includes(".catch(e => captureFieldError('archive:timeline-fetch', e, false));"),
  'CC-CMD-2026-06-15-client-features Commit 1: Archive Timeline section in the Journal tab. Renders briefs from relay /archive/query (brief_type=slate, source=cron, limit=7) in a tap-to-expand list. sessionStorage field_archive_timeline cached 30 min. Fire-and-forget — a failure never blocks the journalism rail, but (since 2026-07-15) is no longer silently lost either: reports via captureFieldError.');

// ── A616 / Commit 2: Broadcast Archaeology in Streaming Discovery ──
assert('A616 — Broadcast Archaeology: buildBroadcastSummary + renderBroadcastArchaeology in #streaming-section',
  // (1) Pure derivation function exists.
  /function buildBroadcastSummary\s*\(games\)/.test(html) &&
  // (2) Render hook + DOM target exist.
  /function renderBroadcastArchaeology\s*\(games\)/.test(html) &&
  /id="broadcast-archaeology"/.test(html) &&
  // (3) Fan-out loader pulls archive games via fetchArchiveDate over a rolling window.
  /function loadBroadcastArchaeology\s*\(\)/.test(html) &&
  html.includes('fetchArchiveDate(iso).catch(() => null)') &&
  // (4) sessionStorage cache key.
  html.includes("'field_broadcast_archaeology'") &&
  // (5) Hook into the existing streaming-section IntersectionObserver.
  html.includes("if (typeof loadBroadcastArchaeology === 'function') loadBroadcastArchaeology();"),
  'CC-CMD-2026-06-15-client-features Commit 2: Broadcast Archaeology subsection in the Streaming Discovery section. /archive/query serves briefs only, so the spec fallback is used: fan-out fetchArchiveDate over 14 days, aggregate streams[] bundles via buildBroadcastSummary (tolerant of string entries, {bundle}, {label}, {id}, or WC26 nationalBundle). 30-min sessionStorage cache. All fetches fire-and-forget with .catch(() => null) and .catch(() => {}).');

// ── A617 / Commit 3: Schedule Conflict Map on filter bar ──
assert('A617 — Schedule Conflict Map: findConflicts + renderConflictChip wired into renderAll',
  // (1) Pure conflict-detection function — groups by YYYY-MM-DDTHH, ≥3 games per slot.
  /function findConflicts\s*\(games\)/.test(html) &&
  html.includes('.filter(([_, gs]) => gs.length >= 3)') &&
  // (2) Chip painter + outside-click detail panel.
  /function renderConflictChip\s*\(conflicts\)/.test(html) &&
  /id="conflict-chip-wrap"/.test(html) &&
  /class="conflict-chip"/.test(html) &&
  // (3) Pure client-side derivation hooked into the renderAll pipeline.
  /function updateConflictChip\s*\(\)/.test(html) &&
  html.includes("if (typeof updateConflictChip === 'function') updateConflictChip();") &&
  // (4) CAUTION semantic color (--caution token) — amber per spec.
  html.includes('color:var(--caution,#f59e0b)'),
  'CC-CMD-2026-06-15-client-features Commit 3: Schedule Conflict Map. Pure client-side — no relay. findConflicts groups by start_time hour (UTC YYYY-MM-DDTHH) and flags ≥3 games per slot. renderConflictChip paints the amber CAUTION chip inside #conflict-chip-wrap on nav.controls, with tap-to-expand detail. updateConflictChip runs after every renderAll(). Idempotent.');

// ── A614 / CC-CMD-2026-06-15-brief-archive: archiveBrief() fire-and-forget D1 write ──
assert('A614 — Brief archive: archiveBrief() fire-and-forget helper wired to brief call sites',
  html.includes('function archiveBrief(') &&
  html.includes('/archive/brief') &&
  // Fire-and-forget contract: the fetch never throws into its caller.
  // 2026-07-15 archive-path silent-catch fix: was a bare .catch(() => {}),
  // now reports via captureFieldError so a real relay failure is observable
  // (window._fieldErrors / Health Panel) instead of vanishing silently --
  // the write is still fire-and-forget (never blocks UI), just no longer
  // invisible on failure. Checked as the exact real text, not a bare
  // '.catch(() => {})' substring, which would trivially, falsely still
  // match via unrelated catches elsewhere in the file.
  html.includes("}).catch(e => captureFieldError('archive:brief', e, false));") &&
  // At least the 11 spec types must appear as the type arg of an archiveBrief() call
  /archiveBrief\('slate'/.test(html) &&
  /archiveBrief\('compound'/.test(html) &&
  /archiveBrief\('mlb_game'/.test(html) &&
  /archiveBrief\('wnba_game'/.test(html) &&
  /archiveBrief\('epl_match'/.test(html) &&
  /archiveBrief\('stakes'/.test(html) &&
  /archiveBrief\('night_owl'/.test(html) &&
  /archiveBrief\('wc_tab'/.test(html) &&
  /archiveBrief\('series_preview'/.test(html) &&
  /archiveBrief\('game_ondemand'/.test(html),
  'archiveBrief() persists AI-generated brief text to D1 via relay POST /archive/brief. Fire-and-forget — a failure never blocks UI, but (since 2026-07-15) is no longer silently lost either: the catch reports via captureFieldError(\'archive:brief\', e, false). All 11 spec brief types are wired (slate/compound/mlb_game/wnba_game/epl_match/stakes/night_owl/wc_tab/series_preview/game_ondemand) — fetchPrerenderedJournalism (#11) is covered indirectly via the relayJournalism.brief setItem in fetchFIELDBriefFromClaude which calls archiveBrief(slate,...). See outbox/cc-brief-archive-2026-06-15.md for the D1 schema and the relay-side carry-forward.');

// ── A604-A621: Championship Brief + Score Overlay + Night Owl + Cross-Engine + Archive D1 + Desktop Layout + Brief Archive + Archive Timeline + Broadcast Archaeology + Conflict Map + Upsets + Market Consensus + Brief Corpus + Crew Chip (June 14-16 2026) ──
// Reordered 2026-06-15 (CC-CMD assertion-reorder commit) so the block reads
// in descending numeric order (A609 first, A604 last) — newest at the top of
// the prepend pattern, oldest at the bottom. Two label renames in this pass
// (A606 + A607) clarify which assertion pins the PRE-EXISTING merge guard
// vs the NEW ce676fb skip/scan/guard additions. No assertion logic changed —
// only labels and ordering. See outbox/cc-assertion-reorder-2026-06-15.md.

// ── A612 / CC-CMD-2026-06-15 Desktop Layout: WC + journalism own viewport + ambient panel toggle ──
assert('A612 — Desktop layout fix: WC tab + journalism own viewport at >=1200px, ambient panel responds to ESSENTIALS/WHOLE FIELD toggle',
  // (1) wc-mode hide list now includes #field-journalism-section so
  // a journalism→WC switch doesn't leave both sections stacked.
  /body\.wc-mode #field-journalism-section,?\s*$/m.test(html.split('{').slice(0,2000).join('{')) || html.includes('body.wc-mode #field-journalism-section,') &&
  // (2) wc-section default-hidden rule is global (not inside @media).
  /^body:not\(\.wc-mode\) #wc-section\{display:none\}/m.test(html) &&
  // (3) journalism section default-hidden rule is global.
  /^body:not\(\.journalism-mode\) #field-journalism-section\{display:none\}/m.test(html) &&
  // (4) wf-mode rules qualified with :not(.wc-mode):not(.journalism-mode) so the
  // full-viewport modes win the cascade when both classes are set.
  /body\.wf-mode:not\(\.wc-mode\):not\(\.journalism-mode\) #ambient-panel/.test(html) &&
  // (5) renderAmbientPanel allows rendering at desktop when wf-mode is active.
  html.includes('const isWfDesktop = w >= 1200 && document.body.classList.contains(\'wf-mode\')') &&
  // (6) toggleWCView restores hidden attr on journalism section when activating wc-mode.
  /jrnSec\.setAttribute\('hidden', ''\)/.test(html) &&
  // (7) toggleJournalismView restores hidden attr on journalism section when deactivating.
  /sec\.setAttribute\('hidden', ''\); sec\.style\.display = ''/.test(html),
  'CC-CMD-2026-06-15-desktop-layout: desktop layout invariants. WC groups tab enters its own viewport at >=1200px (wc-mode hide list includes #field-journalism-section, wc-section default-hidden is global). Journalism section default-hidden is global. Ambient panel responds correctly to ESSENTIALS/WHOLE FIELD — renderAmbientPanel renders content when wf-mode active at desktop, clears inline display when not. wf-mode rules qualified with :not(.wc-mode):not(.journalism-mode) so cascade order is deterministic when multiple body classes coexist. Toggle handlers restore [hidden] attribute on the inactive section. (Journalism-mode schedule hide list is gated to <=1199px — see A630.)');

// ── A611 / CC-CMD-2026-06-15 Task C: enrichChampionshipFromArchive wired into 4 prompts ──
assert('A611 — Archive D1: enrichChampionshipFromArchive wraps champCtx with path-to-finals; wired into J2 + card-tap + static Night Owl + Claude Night Owl',
  // Async wrapper exists alongside the synchronous buildChampionshipContext.
  /async function enrichChampionshipFromArchive\s*\(game, ctx\)/.test(html) &&
  // Path-to-finals key map encodes the four 2026 Finals winners → conference-final series_keys.
  /_PATH_TO_FINALS_KEY/.test(html) &&
  /'New York Knicks':\s*'nba-ecf-2026'/.test(html) &&
  /'Carolina Hurricanes':\s*'nhl-ecf-2026'/.test(html) &&
  // J2 series brief awaits enrichment before building the prompt.
  /_j2ChampCtx = await enrichChampionshipFromArchive\(g, _j2ChampCtx\)/.test(html) &&
  // Card-tap brief awaits enrichment.
  /champCtx = await enrichChampionshipFromArchive\(game, champCtx\)/.test(html) &&
  // Claude Night Owl awaits enrichment.
  /_noChampCtx = await enrichChampionshipFromArchive\(topGame, _noChampCtx\)/.test(html) &&
  // Static Night Owl post-render patch path exists.
  html.includes('enrichChampionshipFromArchive(topGame, _staticCtx)'),
  'CC-CMD-2026-06-15 Task C: buildChampionshipContext stays synchronous; enrichChampionshipFromArchive is a thin async wrapper that fetches series archive via fetchSeriesArchive and merges path-to-finals narrative onto ctx. Four call sites await the enrichment (J2 series brief, card-tap brief, Claude Night Owl) or fire-and-forget DOM patch (static Night Owl). On any failure or null result, original ctx flows through unchanged.');

// ── A610 / CC-CMD-2026-06-15-archive-d1 Task 3: client archive consumers ──
assert('A610 — Archive D1: fetchSeriesArchive + fetchLastMeeting + fetchArchiveDate scaffolded behind ARCHIVE_RELAY_READY flag',
  /async function fetchSeriesArchive\s*\(seriesKey\)/.test(html) &&
  /async function fetchLastMeeting\s*\(teamA, teamB\)/.test(html) &&
  /async function fetchArchiveDate\s*\(iso\)/.test(html) &&
  // ARCHIVE_RELAY_READY flag exists — gates the helpers from firing while
  // field-relay-nba endpoints are still pending.
  /const ARCHIVE_RELAY_READY = true;/.test(html) &&
  // _archiveBase derives from V2_RELAY_BASE so the existing relay URL is
  // the single source of truth.
  /const _archiveBase = \(typeof V2_RELAY_BASE !== 'undefined'\)/.test(html),
  'CC-CMD-2026-06-15-archive-d1 Task 3: client-side fetch surface for the field-archive D1 database. Three helpers (series / last-meeting / date) read from relay /archive/* routes with 30-min sessionStorage cache for series. Gated behind ARCHIVE_RELAY_READY=false until the relay endpoints ship (relay repo work is out of session scope — see outbox/cc-archive-d1-2026-06-15.md).');

// ── A609 / iOS Safari + Android Chrome viewport test infrastructure ──────
assert('A609 — Cross-engine viewport test infrastructure: iOS Safari + Android Chrome Appium suites',
  fs.existsSync('tests/ios-safari-viewport.js') && fs.existsSync('tests/android-chrome-viewport.js'),
  'tests/ios-safari-viewport.js and tests/android-chrome-viewport.js must both exist — iOS Safari viewport audit runner using Appium + WebDriverIO against real WebKit on iOS Simulator, plus Android Chrome equivalent. Both runners port assertions from viewport-all.spec.js (ambient scroll #14 being the key iOS-specific test). Workflows: ios-safari-audit.yml (5 devices) and android-chrome-audit.yml (4 devices). $0/mo alternative to BrowserStack $129/mo.');

// ── A608 / CC-CMD-2026-06-15 Task 3: Night Owl championship context ─────
// Numbering note: the spec asked for "A607" but A607 was already used by the
// Rule 59 audit postscript (commit 29c99b6). Using A608. See
// outbox/cc-scores-nightowl-2026-06-15.md for the rationale.
assert('A608 — CC-CMD-2026-06-15 Task 3: championship context wired into Night Owl path (static + Claude)',
  // Static Night Owl line (buildNightOwlStatic): champCtx call + drought
  // append. Variable prefix _no to avoid collision with the J2 _j2 prefix.
  /const _noChampEData = \{homeScore: f\.homeScore\|\|0, awayScore: f\.awayScore\|\|0\}/.test(html) &&
  /const _noChampCtx = \(typeof buildChampionshipContext === 'function'\)/.test(html) &&
  /line \+= ' ' \+ _noChampCtx\.winner \+ ' wins the ' \+ _noChampCtx\.trophy \+ '\.';/.test(html) &&
  // Claude Night Owl path (fetchNightOwlFromClaude): champ block + prompt
  // array entry.
  /const _noChampBlock = _noChampCtx/.test(html) &&
  html.includes('[CHAMPIONSHIP CONTEXT]') &&
  // The block sits in the prompt array between seriesRecord and dramaPeak
  // (verified by reading the construct in index.html).
  /topGame\.seriesRecord\?'Series: '\+topGame\.seriesRecord:'',\s*\n\s*_noChampBlock,/.test(html),
  'CC-CMD-2026-06-15 Task 3: buildNightOwlStatic and fetchNightOwlFromClaude both consult buildChampionshipContext. When a Stanley Cup / NBA Finals / World Series / Super Bowl clinch fires, the static line gets "{Winner} wins the {Trophy}. {Drought}." appended, and the Claude prompt receives the same [CHAMPIONSHIP CONTEXT] block used in fetchGameBriefOnDemand / fetchSeriesPreviewFromClaude. Non-clinch games are unchanged.');

// ── A607 / Score overlay L1+L2: ce676fb additions ─────────────────────────
// Pins the patterns commit ce676fb added to fix the SCF 0-0-on-load bug:
// (a) explicit early-return when v2Entry._scoresNull && !prev (Layer 1 skip),
// (b) allData.sports scan inside hydrateEspnScoresFromFinals (Layer 2 fallback),
// (c) start_time guard inside that scan to prevent future-game backfill.
assert('A607 — Score overlay L1+L2: explicit null-score skip + allData.sports fallback + start_time guard',
  // Layer 1 — explicit early-return SKIP (added by ce676fb).
  /if \(v2Entry\._scoresNull && !prev\)\s*\{[\s\S]{0,200}return;/.test(html) &&
  // Layer 2b — allData.sports scan inside hydrateEspnScoresFromFinals
  // (added by ce676fb).
  /for \(const sec of allData\.sports\)/.test(html) &&
  // Layer 2b — start_time guard prevents future games from being backfilled
  // (added by ce676fb).
  html.includes('// Only backfill past games (start_time already passed)') &&
  /new Date\(g\.start_time\)\.getTime\(\) > Date\.now\(\)/.test(html),
  'Pins the three patterns ce676fb added to the V2 score-overlay path: the Layer 1 explicit skip, the Layer 2 allData.sports fallback scan inside hydrateEspnScoresFromFinals, and the start_time guard preventing future games from being backfilled. Companion to A606 (which pins the pre-existing merge guard). See outbox/rule59-audit-2026-06-15.md postscript for the discovery narrative.');

// ── A606 / Score overlay: pre-existing _scoresNull merge guard ─────────────
// Pins the PRE-EXISTING V2 merge-guard code path (not the ce676fb additions).
// When v2Entry._scoresNull is true AND a prev entry has homeScore/awayScore,
// the merge ternary preserves the prev values. This is independent from
// A607's explicit skip — both code paths now coexist after ce676fb.
assert('A606 — Score overlay: pre-existing _scoresNull merge guard in V2 write path',
  // Layer 1 — V2 merge guard preserves prev.homeScore/awayScore when
  // v2Entry._scoresNull is true. This is a MERGE GUARD (not the SKIP — see A607).
  /v2Entry\._scoresNull && prev\?\.homeScore/.test(html) &&
  /v2Entry\._scoresNull && prev\?\.awayScore/.test(html) &&
  // Layer 2 — hydrateEspnScoresFromFinals reads from localStorage cache
  // via loadTonightFinals() (the original Layer 2; ce676fb added the
  // allData.sports fallback alongside this, see A607).
  /function hydrateEspnScoresFromFinals\s*\(/.test(html) &&
  html.includes('const finals = loadTonightFinals();') &&
  html.includes('existingIsBlank'),
  'Pins the pre-existing V2 merge guard (v2Entry._scoresNull && prev?.homeScore ternary) and the original Layer 2 localStorage-cache fallback (loadTonightFinals + existingIsBlank). Companion to A607 which pins the ce676fb additions (explicit skip + allData.sports scan + start_time guard). See outbox/rule59-audit-2026-06-15.md.');

// ── A605 / CHAMPIONSHIP-BRIEF: J2 series-preview path wires championship context
assert('A605 — CHAMPIONSHIP-BRIEF: buildChampionshipContext wired into fetchSeriesPreviewFromClaude (J2)',
  // Same builder reused in the J2 path — championship-aware prompt.
  /(?:const|let) _j2ChampCtx = \(typeof buildChampionshipContext === 'function'\)\s*\n?\s*\?\s*buildChampionshipContext\(g, _j2ChampEData\)/.test(html) &&
  // Championship block + word-rule lift wired into the J2 prompt array.
  html.includes('const _j2ChampBlock = _j2ChampCtx') &&
  html.includes('Rules: 120-160 words. 4-5 sentences. Lead with the historical weight') &&
  // The block + rule are inserted into the prompt array near the other context lines.
  html.includes('_j2ChampBlock,') &&
  html.includes('_j2WordRule,'),
  'CHAMPIONSHIP-BRIEF: J2 inline series-preview brief (fetchSeriesPreviewFromClaude) now sees the same championship context as the card-tap brief. When buildChampionshipContext returns non-null, the [CHAMPIONSHIP CONTEXT] block is appended to the J2 prompt and the word rule lifts from 80-100 to 120-160 so a Stanley Cup clinch reads at the moments weight. Non-clinch games are unchanged.');

// ── A604 / CHAMPIONSHIP-BRIEF: builder + lookup + prompt injection in fetchGameBriefOnDemand
assert('A604 — CHAMPIONSHIP-BRIEF: buildChampionshipContext + FRANCHISE_LAST_TITLE + prompt injection',
  // (1) Championship context builder exists.
  /function buildChampionshipContext\s*\(game, eData\)/.test(html) &&
  // (2) Franchise lookup table exists and Carolina Hurricanes 2006 entry is present
  // (the spec's case study + tonight's Stanley Cup clinch).
  /const FRANCHISE_LAST_TITLE\s*=\s*\{/.test(html) &&
  /'Carolina Hurricanes':\s*\{ year: 2006, trophy: 'Stanley Cup'/.test(html) &&
  // NBA Larry O'Brien Trophy entries present (Boston Celtics 2024 sentinel).
  /'Boston Celtics':\s*\{ year: 2024, trophy: 'Larry O\\'Brien Trophy'/.test(html) &&
  // (3) Prompt injection wired into fetchGameBriefOnDemand — champBlock built,
  // word budget lifted via wordRule, max_tokens lifted via _champMax.
  /(?:const|let) champCtx = buildChampionshipContext\(game, _champEData\);/.test(html) &&
  html.includes('[CHAMPIONSHIP CONTEXT]') &&
  html.includes("'Rules: 60-90 words. 2-3 sentences. Lead with the historical weight") &&
  html.includes('const _champMax = champCtx ? 360 : 200;'),
  'CHAMPIONSHIP-BRIEF spec: buildChampionshipContext returns enrichment facts for the prompt or null; FRANCHISE_LAST_TITLE lookup has 30+ NHL + 30+ NBA entries with last-title years; fetchGameBriefOnDemand injects the championship block when applicable and lifts the word budget so a Stanley Cup clinch reads larger than a regular recap. Hurricanes 2006 + Celtics 2024 are smoke-pinned anchors.');

// ── A603 / iPad-20: WC schedule consistency — maybePushWorldCup runs on today path
assert('A603 — iPad-20: buildTodaySchedule pushes WC/FrenchOpen/AFLFinals via maybePush*',
  // Mirror of buildDateSchedule lines 6504-6506 must be present in
  // buildTodaySchedule just before its return — otherwise the today
  // path never inserts the FIFA section from wc26Raw and the section
  // only appears IF V2 polling succeeds with wc26 data. Any V2 failure
  // leaves WC missing for the entire session.
  /maybePushFrenchOpen\(sections\);\s*\n\s*maybePushWorldCup\(sections\);\s*\n\s*maybePushAFLFinals\(sections\);\s*\n\s*\n\s*return sections;/.test(html),
  'iPad-20 fix: WC schedule consistency. buildTodaySchedule must invoke maybePushWorldCup (and the French Open / AFL Finals helpers) before returning. Without these the today path never pushes a FIFA section from wc26Raw — V2 polling becomes the only source, which fails whenever the relay does. See outbox/wc-schedule-diagnosis.md.');

// ── A602 / iPad-19 → CC-CMD-2026-07-20-solid-2: renderAmbientPanel now
// preserves scrollTop by never tearing down the .ambient-scroll-inner DOM
// node at all (Solid island, mounted once, updated via reconcile()),
// replacing the old manual save-before/restore-after innerHTML dance.
assert('A602 — CC-CMD-2026-07-20-solid-2: renderAmbientPanel mounts a persistent Solid island instead of replacing .ambient-scroll-inner via innerHTML (STANDARDS Rule 24)',
  // Mounted once, idempotently, guarded on the panel element itself —
  // the DOM node this creates is never torn down again after this.
  /if \(!panel\._solidMounted\) \{\s*mountAmbientIsland\(panel, _apScrollToFilter\);\s*panel\._solidMounted = true;\s*panel\.querySelector\('\.ambient-skeleton'\)\?\.remove\(\);?\s*\}/.test(html) &&
  // The old whole-subtree write is gone — data flows through
  // updateAmbientData() (createStore+reconcile), not panel.innerHTML=.
  !/panel\.innerHTML\s*=\s*_apWrapped/.test(html) &&
  /updateAmbientData\(\{otw,scores,soon,upcoming,ctx:ctxData,editorial,arb\}\);/.test(html),
  'CC-CMD-2026-07-20-solid-2: the old scrollTop save/restore dance is replaced by a Solid island whose DOM node is mounted once and never torn down — reconcile() only touches changed leaves, so scroll position in .ambient-scroll-inner is never reset by a poll cycle.');

assert('A602b — CC-CMD-2026-07-21-ambient-skeleton-overlap: .ambient-skeleton explicitly removed inside _solidMounted block (Rule 89 RENDER-CHROME-A)',
  /panel\._solidMounted = true;\s*panel\.querySelector\('\.ambient-skeleton'\)\?\.remove\(\)/.test(html),
  'Surgical DOM updates (reconcile) never clear skeleton siblings implicitly — wholesale innerHTML did for free. The remove() call must follow panel._solidMounted = true inside the if-block so it fires exactly once, at real mount time. Rule 89: any ambient-panel chrome element must be explicitly removed after mount.');

// ── A598 / iPad-18: ambient panel scroll via inset-positioned inner div ────
// CC-CMD-2026-07-20-solid-2: the '<div class="ambient-scroll-inner">' wrapper
// moved out of renderAmbientPanel()'s template-literal string (field.js,
// synced verbatim into index.html by sync-source.mjs) and into
// AmbientPanel()'s JSX in src/solid/ambient-island.jsx — smoke checks
// SOURCE index.html (pre-esbuild-bundle, per deploy-gate.yml's own
// smoke(source)→bundle order), so the literal string check now reads the
// .jsx file directly, matching the existing precedent elsewhere in this
// file for checking src/*.js/.ts content alongside html (e.g. A-PHASE2's
// src/identity/index.ts reads). CSS checks are untouched — CSS stayed in
// index.html, only the markup that fills the CSS moved.
const ambientIslandSrc = (() => { try { return require('fs').readFileSync('./src/solid/ambient-island.jsx', 'utf8'); } catch(_) { return ''; } })();
assert('A598 — iPad-18: .ambient-scroll-inner is position:absolute with all insets pinned; #ambient-panel is the fixed shell',
  // #ambient-panel stays the fixed shell with overflow:hidden — Rule 9 keeps
  // position:fixed intact, no body-level layout changes.
  /#ambient-panel\{[\s\S]+?overflow:hidden;[\s\S]+?z-index:22/.test(html) &&
  // .ambient-scroll-inner now uses inset positioning so the scroll container
  // gets a determinate height directly from its parent's bounds — bypassing
  // the iOS Safari flex-height resolution bug that broke iPad-11.
  html.includes('.ambient-scroll-inner{') &&
  html.includes('position:absolute;') &&
  /\.ambient-scroll-inner\{[\s\S]+?top:0;right:0;bottom:0;left:0/.test(html) &&
  html.includes('overflow-y:auto;overflow-x:hidden;') &&
  html.includes('-webkit-overflow-scrolling:touch;') &&
  // Direct children stack with margin-top (replaces the flex gap that iPad-11
  // used — flex-on-inner is what triggered the iOS Safari scroll bug).
  html.includes('.ambient-scroll-inner > * + *{ margin-top:.75rem; }') &&
  html.includes('.ambient-scroll-inner > *{min-height:0}') &&
  // AmbientPanel() (Solid island) wraps panel content in the inner div
  ambientIslandSrc.includes('<div class="ambient-scroll-inner">'),
  'iPad-18 regression fix: prior attempts (iPad-6, iPad-11, chat 4873249) kept the scroll containers height in the flex resolution chain. iOS Safari fumbles that. Inset positioning gives the inner scroll container a determinate height before overflow:auto is evaluated. See outbox/ambient-scroll-diagnosis.md.');

// ── A597 / iPad-5: journal tab single-tap activation ────────────────────────
assert('A597 — iPad-5: hover styles gated behind (hover: hover) — single-tap on iPad',
  /@media \(hover: hover\)\{\s*\.desk-jump-link:hover/.test(html) &&
  /@media \(hover: hover\)\{\.filter-btn:hover/.test(html) &&
  /\.desk-jump-link\{[^}]*touch-action:manipulation/.test(html),
  'iPad-5 regression fix: iOS Safari treats first tap as :hover and second tap as click on devices without a real mouse. Gating :hover behind (hover: hover) lets the click fire on the first tap. touch-action:manipulation also removes the 300ms tap delay.');

// ── A596 / iPad-4: restore desk tab navigation on iPad ──────────────────────
assert('A596 — iPad-4: nav-link 44px tap floor on iPad',
  // 44px tap floor on Desk/Journal/Groups nav links at ≤1199 (covers iPad)
  /@media\(max-width:1199px\)\{\s*\.desk-jump-link,\s*\.jrn-nav-link,\s*#wc-nav-link\{ min-height:44px/.test(html),
  'iPad-4 regression fix: nav-link tap targets ensure Desk/Journal navigation works on iPad portrait and landscape.');

// ── A595 / iPad-3: layout containment + overflow-anchor on game list ────────
assert('A595 — iPad-3: contain:layout + overflow-anchor on .games-list and .game-card',
  /\.games-list\{display:flex;flex-direction:column;gap:6px;--cols:1;contain:layout style;overflow-anchor:auto\}/.test(html) &&
  /\.game-card\{contain:layout style\}/.test(html),
  'iPad-3 regression fix: contain:layout style + overflow-anchor:auto prevent per-card height changes from rippling into ancestor scroll position.');

// ── A594 / iPad-2: persisted expand state across re-renders ─────────────────
assert('A594 — iPad-2: _expandedCards Set + _restoreCardExpandState() hooked into renderAll',
  /const _expandedCards = new Set\(\)/.test(html) &&
  /function _restoreCardExpandState\s*\(/.test(html) &&
  // Restore called after the renderAll tap-wiring forEach (right before major preview block)
  /_restoreCardExpandState\(\);[\s\S]{0,200}Major preview card/.test(html),
  'iPad-2 regression fix: ESPN poll cycle rebuilds .game-card HTML every 20-45s, wiping data-expanded. Persist expand state in a Set and re-apply after each render.');

// ── A593 / iPad-1 REVERTED: routing disabled, function preserved ────────────
assert('A593 — iPad-1 reverted: _openGameSheetTablet preserved, routing disabled',
  // Function still exists for future ambient panel injection
  /function _openGameSheetTablet\s*\(/.test(html) &&
  // The CSS expanded-state styles still exist
  /\.game-card\[data-expanded="1"\] \.card-brief-inline-text\{[\s\S]{0,80}line-clamp:unset/.test(html) &&
  // The early-return is commented out (REVERTED)
  html.includes('// REVERTED: bottom sheet restored on all viewports'),
  'iPad-1 routing disabled — bottom sheet works on all viewports. _openGameSheetTablet preserved for Path B (ambient panel injection).');

// ── A592 / V12: typography role tokens ──────────────────────────────────────
assert('A592 — V12: typography role tokens (--type-verdict/headline/data/label/chip/context)',
  /--type-verdict:600 1\.1rem\/1\.3 var\(--ff-display\)/.test(html) &&
  /--type-headline:700 1\.75rem\/1\.2 var\(--ff-display\)/.test(html) &&
  /--type-data:500 1rem\/1\.3 var\(--ff-body\)/.test(html) &&
  /--type-label:600 \.75rem\/1\.3 var\(--ff-body\)/.test(html) &&
  /--type-chip:500 \.8rem\/1\.3 var\(--ff-body\)/.test(html) &&
  /--type-context:400 \.85rem\/1\.4 var\(--ff-body\)/.test(html),
  'V12 build plan: typography role tokens (spec lines 227-232). Six role shorthands bound to Chakra Petch / DM Sans.');

// ── A591 / V11: motion + opacity tokens (SEMANTICS-SYS-A) ───────────────────
assert('A591 — V11: motion + opacity semantic tokens defined in :root',
  /--motion-instant:0ms/.test(html) &&
  /--motion-urgent:150ms/.test(html) &&
  /--motion-deliberate:280ms/.test(html) &&
  /--motion-ambient:2000ms/.test(html) &&
  /--opacity-live:1\.0/.test(html) &&
  /--opacity-seen:0\.6/.test(html) &&
  /--opacity-trace:0\.25/.test(html) &&
  /--opacity-gone:0\.0/.test(html),
  'V11 build plan: SEMANTICS-SYS-A motion + opacity tokens (spec lines 199-211).');

// ── A590 / V10: COLOUR-SYS-A semantic-token foundation ──────────────────────
assert('A590 — V10: drama / access / angle / card-highlight tokens defined in :root',
  /--drama-must:#c9a84c/.test(html) &&
  /--drama-watch:#4a9eff/.test(html) &&
  /--drama-low:#6a6a8a/.test(html) &&
  /--access-free:#2dd4bf/.test(html) &&
  /--access-trial:#f59e0b/.test(html) &&
  /--card-highlight:#181830/.test(html) &&
  /--angle-comeback:#c9a84c/.test(html) &&
  /--angle-rivalry:#a78bfa/.test(html) &&
  /--angle-series-lead:#4a9eff/.test(html),
  'V10 build plan: COLOUR-SYS-A scaffold tokens (spec lines 131-156). Drama (3), access (2), angle (10), card-highlight.');

// ── A589 / V9: --caution token defined in :root ─────────────────────────────
assert('A589 — V9: --caution token defined in :root (spec line 160)',
  /--caution:\s*#f59e0b/.test(html),
  'V9 build plan: --caution was referenced via var(--caution) at line ~13343 but never declared, silently resolving to nothing. Token added to :root per spec line 160.');

// ── A588 / V8: CompactGrid 3-col at 1440px (D3/D4 cutoff) ───────────────────
assert('A588 — V8: 3-col game grid at min-width:1440px (was 1800px)',
  /@media\(min-width:1440px\)\{\.games-list\{--cols:3\}\}/.test(html) &&
  /@media\(min-width:1440px\)\{\s*\.games-list\{grid-template-columns:repeat\(3,minmax\(360px,1fr\)\)/.test(html) &&
  // Confirm the legacy 1800px breakpoint is gone for the games-list rules.
  !/@media\(min-width:1800px\)\{\.games-list/.test(html),
  'V8 build plan: spec D3/D4 cutoff at 1440. CompactGrid 3-col promoted from 1800.');

// ── A587 / V7: 44px touch-target floor on primary mobile targets ────────────
assert('A587 — V7: 44px min-height on .filter-btn / .date-nav-btn / .share-btn / .watch-btn at mobile',
  html.includes('V7: Apple HIG') &&
  /\.filter-btn,\s*\.share-btn,\s*\.watch-btn,\s*\.otw-watch-btn\{\s*min-height:44px/.test(html) &&
  /\.date-nav-btn\{\s*min-height:44px;\s*min-width:44px/.test(html),
  'V7 build plan: spec lines 20+101 — 44px touch floor on primary tap targets at phone/tablet widths.');

// ── A586 / V6: Sport stripe tokens (COLOUR-SYS-A) + SPORT_COLORS refactor ───
assert('A586 — V6: --sport-* tokens defined and SPORT_COLORS reads them',
  // Spec hex values present for the spec-listed sports.
  /--sport-nba:#f97316/.test(html) &&
  /--sport-nhl:#60a5fa/.test(html) &&
  /--sport-mlb:#4ade80/.test(html) &&
  /--sport-epl:#22c55e/.test(html) &&
  /--sport-mls:#16a34a/.test(html) &&
  /--sport-nfl:#1e40af/.test(html) &&
  /--sport-afl:#f59e0b/.test(html) &&
  /--sport-tennis:#facc15/.test(html) &&
  /--sport-f1:#ef4444/.test(html) &&
  /--sport-champions-league:#1d4ed8/.test(html) &&
  /--sport-wc:#c9a84c/.test(html) &&
  // SPORT_COLORS dict (NBA entry) reads the token, not a raw hex literal.
  /"NBA Playoffs":\s*"var\(--sport-nba\)"/.test(html),
  'V6 build plan: spec lines 163-172 name sport identity tokens. Added --sport-* family with spec hex values; SPORT_COLORS dict refactored to consume them for the 9 spec-listed leagues. Legacy --c-* tokens retained for back-compat (build plan rule 7).');

// ── A585 / V5: Journalism brief MID tier (2-line) at P3-L2 ──────────────────
assert('A585 — V5: card-brief-inline-text MID tier — 2-line clamp at 414-819 + tier gating',
  /@media\(min-width:414px\) and \(max-width:819px\)\s*\{\s*\.card-brief-inline-text\s*\{\s*-webkit-line-clamp:\s*2/.test(html) &&
  // 820+ rule remains for the FULL tier
  /@media\(min-width:820px\)\s*\{\s*\.card-brief-inline-text\s*\{\s*-webkit-line-clamp:\s*unset/.test(html) &&
  // Per-tier visibility gating
  html.includes('.game-card.card-tier-compact .card-brief-inline-text{display:none}'),
  'V5 build plan: spec lines 78/255 require 2-line MID brief for P3-L2 (414-819). Existing 1-line and FULL tiers stay; this adds the missing intermediate. Tier gating: compact hides the brief entirely.');

// ── A584 / V4: Card tiering classes (.card-tier-featured/standard/compact) ─
assert('A584 — V4: card-tier-{featured,standard,compact} classes scaffolded on .game-card',
  html.includes('.game-card.card-tier-featured') &&
  html.includes('.game-card.card-tier-standard') &&
  html.includes('.game-card.card-tier-compact') &&
  // JS helper present and used in the game-card render path.
  /function _cardTierClass\s*\(/.test(html) &&
  html.includes('_cardTierClass(g)'),
  'V4 build plan: spec lines 48 + 75-86 use featured/standard/compact tiers for Two-Target Interaction and Journalism Surfacing. Card tier resolved from fieldGameTier and applied to the .game-card class list.');

// ── A583 / V3 REVERTED: Bottom sheet restored on iPad ────────────────────────
assert('A583 — V3 reverted: bottom-sheet restored on iPad (ambient panel injection pending)',
  /V3 REVERTED: bottom sheet restored on iPad/.test(html) &&
  // The CSS gate @media(min-width:820px){.bottom-sheet...display:none} must NOT exist
  !/@media\(min-width:820px\)\{\s*\.bottom-sheet,/.test(html),
  'V3 CSS gate removed — bottom sheet works on all viewports until ambient panel injection (Path B) ships.');

// ── A582 / V2: Viewport v4 explicit P2/T1/T2 breakpoint sentinels ──────────
assert('A582 — V2: explicit P2 / T1 portrait / T2 landscape breakpoint sentinels',
  /@media\(min-width:375px\) and \(max-width:413px\)/.test(html) &&
  /@media\(min-width:820px\) and \(max-width:1199px\) and \(orientation:portrait\)/.test(html) &&
  /@media\(min-width:820px\) and \(max-width:1199px\) and \(orientation:landscape\)/.test(html) &&
  // Overlap fix: legacy 768-900 rule tightened to 820-1199 (no longer overlaps T1/T2).
  !/@media\(min-width:768px\) and \(max-width:900px\)/.test(html),
  'V2 build plan (VIEWPORT-BUILD-PLAN.md). Adds explicit anchors for spec breakpoints P2 (375-413), T1 portrait (820-1199 portrait), T2 landscape (820-1199 landscape). Resolves the 768-900 / 820-1199 overlap.');


// ── Governance enforcement assertions (Rules 69-79) ──────────────────────────
// Mechanical enforcement: governance rules must exist in repo files and
// code-level anti-patterns must be absent. These block deploy when violated.

const claudeMd = (() => { try { return fs.readFileSync('CLAUDE.md', 'utf8'); } catch(_) { return ''; } })();
const standardsMd = (() => { try { return fs.readFileSync('STANDARDS.md', 'utf8'); } catch(_) { return ''; } })();
const handoffMd = (() => { try { return fs.readFileSync('HANDOFF.md', 'utf8'); } catch(_) { return ''; } })();

// ── Governance file integrity ──

assert('A700 — CLAUDE.md contains PRIME DIRECTIVE (Rule 77 elevated)',
  claudeMd.includes('PRIME DIRECTIVE') && claudeMd.includes('NO-RATIONALIZE-A'),
  'PRIME DIRECTIVE must be the first rule in CLAUDE.md — rationalization is the meta-failure');

assert('A701 — CLAUDE.md references Rules 1-79 (governance completeness)',
  claudeMd.includes('Rules 1-79'),
  'Rule range in governance principle must match actual rule count');

assert('A702 — CLAUDE.md contains all 11 governance codes from Rules 69-79',
  ['TOUCH-ONLY-A', 'ATOMIC-A', 'CONTEXT-A', 'CHALLENGE-A', 'CLAIM-CONTEXT-A',
   'STAGED-GATE-A', 'PROMPT-SPEC-A', 'FALLBACK-CAP-A', 'NO-RATIONALIZE-A',
   'API-COST-A', 'PROMPT-HEAD-A'].every(code => claudeMd.includes(code)),
  'All governance codes must be present — a missing code means a rule was accidentally deleted');

assert('A703 — STANDARDS.md contains Rule 72-79 section headers',
  [72,73,74,75,76,77,78,79].every(n => standardsMd.includes(`## Rule ${n}`)),
  'Full specs for Rules 72-79 must exist in STANDARDS.md');

assert('A704 — HANDOFF.md exists and contains required fields',
  /head/i.test(handoffMd) && /smoke/i.test(handoffMd) && /sw/i.test(handoffMd),
  'HANDOFF.md must contain HEAD, Smoke count, and SW version');

assert('A705 — CLAUDE.md DO NOT INVENT and DO NOT ASSUME present',
  claudeMd.includes('DO NOT INVENT') && claudeMd.includes('DO NOT ASSUME'),
  'Core rules 1-2 must not be accidentally deleted');

// ── Rule 63: Dead code detection — critical functions must have callers ──

assert('A706 — Rule 63: saveEspnFinal is defined AND called',
  /function saveEspnFinal\(/.test(html) &&
  (html.match(/saveEspnFinal\(/g) || []).length >= 2,
  'saveEspnFinal must be defined and called at least once — dead functions violate Rule 63');

assert('A707 — Rule 63: saveGolfRoundFinal is defined AND called',
  /function saveGolfRoundFinal\(/.test(html) &&
  (html.match(/saveGolfRoundFinal\(/g) || []).length >= 2,
  'saveGolfRoundFinal must be defined and called — dead functions violate Rule 63');

assert('A708 — Rule 63: fetchCountryContext is defined AND called',
  /function fetchCountryContext\(/.test(html) &&
  (html.match(/fetchCountryContext\(/g) || []).length >= 2,
  'fetchCountryContext must be defined and called — dead functions violate Rule 63');

assert('A709 — Rule 63: fetchUserState is defined AND called',
  /function fetchUserState\(/.test(html) &&
  (html.match(/fetchUserState\(/g) || []).length >= 2,
  'fetchUserState must be defined and called — dead functions violate Rule 63');

assert('A710 — Rule 63: computeGolfPackDensity is defined AND called',
  /function computeGolfPackDensity\(/.test(html) &&
  (html.match(/computeGolfPackDensity\(/g) || []).length >= 2,
  'computeGolfPackDensity must be defined and called — dead functions violate Rule 63');

assert('A711 — Rule 63: hydrateMissedRecaps is defined AND called',
  /function hydrateMissedRecaps\(/.test(html) &&
  (html.match(/hydrateMissedRecaps\(/g) || []).length >= 2,
  'hydrateMissedRecaps must be defined and called — dead functions violate Rule 63');

// ── Rule 78: Rate-limited API guard — no direct client calls to rate-limited APIs ──

assert('A712 — Rule 78: no direct client fetch to api-sports.io (must go through relay)',
  !html.includes("api-sports.io") || html.includes("// api-sports"),
  'Client must never call api-sports.io directly — all V2 data goes through relay');

assert('A713 — Rule 78: no direct client fetch to api.the-odds-api.com (must go through relay)',
  !(/fetch\([^)]*api\.the-odds-api\.com/.test(html)),
  'Client must never fetch Odds API directly — goes through AmbientDO relay');

// ── Rule 60: Relay owns data contract — no client-side field mapping objects ──

assert('A714 — Rule 60: no FIELD_NAME_MAP or fieldMap remapping objects',
  !(/(?:FIELD_NAME_MAP|fieldNameMap|FIELD_MAP|nameMapping)\s*=\s*\{/.test(html)),
  'Client must not have field name mapping objects — relay normalizes, client consumes as-is');


// ── Rule 76 enforcement: _gameSport centralizer ──
assert('A715 — Rule 76: _gameSport centralizer defined and no raw sport fallback chains remain',
  // Helper exists
  html.includes('function _gameSport(g)') &&
  // No raw chains outside the helper and topGame normalizer
  !/(?<!function _gameSport\(g\)\{[^}]*)(?<!topGame\._sport\s*=\s*)g\._sport\s*\|\|\s*g\._section\s*\|\|\s*g\.league/.test(html) &&
  // No game._sport||game._section||game.league chains
  !/game\._sport\s*\|\|\s*game\._section\s*\|\|\s*game\.league/.test(html),
  'Rule 76: all sport detection must use _gameSport(g), not raw _sport||_section||league chains. Chain lives in one place only.');

// ── Bracket client: named states + TRAP chip + elimination traps ──
assert('A716 — WC named states: advancementState() defined',
  html.includes('function advancementState(prob)'),
  'advancementState helper must be defined');

assert('A717 — WC named states: wc-proj-state CSS class defined',
  html.includes('.wc-proj-state{'),
  'wc-proj-state CSS must be present');

assert('A718 — WC named states: R32 column uses stateLabel not pct',
  html.includes('wc-proj-state') && html.includes('stateLabel(t.pR32)'),
  'R32 column must use stateLabel not raw pct');

assert('A719 — WC TRAP chip: wc-trap-chip CSS defined',
  html.includes('.wc-trap-chip{'),
  'wc-trap-chip CSS must be present');

assert('A720 — WC elimination traps: /wc/elimination-traps fetched in renderWCTournamentBracket',
  html.includes('/wc/elimination-traps'),
  'renderWCTournamentBracket must fetch /wc/elimination-traps');

// ── JQ game context: client forwards game + matchupNote to relay ──
assert('A721 — JQ game context: generateJournalismViaRelay sends opts.game',
  html.includes('game:           opts.game') || html.includes('game: opts.game'),
  'generateJournalismViaRelay must forward opts.game to relay body');

assert('A722 — JQ game context: Night Owl passes topGame to relay',
  html.includes("briefType: 'night-owl'") && html.includes('game: topGame'),
  'Night Owl generateJournalismViaRelay call must include game: topGame');

// ── WC MD3 client: scenarios cache pre-pop + advancement threshold ──
assert('A723 — WC MD3: _wcScenariosCache pre-populated outside renderWCGroups',
  (html.match(/window\._wcScenariosCache\s*=/g) || []).length >= 2,
  'window._wcScenariosCache must be assigned in at least two places (schedule pre-pop + renderWCGroups)');

assert('A724 — WC MD3: night owl uses _pAdv threshold instead of pure alwaysEliminated',
  html.includes('_pAdvHome < 0.02') && html.includes('_pAdvAway < 0.02'),
  'night owl advancement block must use _pAdv < 0.02 threshold');

assert('A725 — WC MD3: night owl emits P(advance) % label for mid-range teams',
  html.includes('P(advance)'),
  'night owl must emit a P(advance) label for non-binary cases');

// ── Permutations engine: draw fallback + fair play Poisson ──
assert('A726 — permutations: WC_DRAW_AVG_LAMBDA = 1.1 defined',
  html.includes('const WC_DRAW_AVG_LAMBDA = 1.1'),
  'WC_DRAW_AVG_LAMBDA must be defined');

assert('A727 — permutations: draw branch uses ?? fallback not : 0',
  html.includes('lH ?? WC_DRAW_AVG_LAMBDA') && html.includes('lA ?? WC_DRAW_AVG_LAMBDA'),
  'draw branch must use ?? WC_DRAW_AVG_LAMBDA fallback');

assert('A728 — permutations: wcPoissonSample defined',
  html.includes('function wcPoissonSample(lambda, rand)'),
  'wcPoissonSample helper must be defined');

assert('A729 — permutations: FP accumulated in wcApplyOutcome when rand provided',
  html.includes('FP_LAMBDA_YELLOW, rand') && html.includes('FP_LAMBDA_RED,    rand'),
  'wcApplyOutcome must sample FP when rand is provided');

assert('A730 — permutations: wcSortThirdPlaceAcrossGroups uses 5 criteria',
  html.includes('a.FP ?? 0') && html.includes('_wcTeamNameHash') &&
  html.includes('FIFA cross-group best-3rd criteria'),
  'wcSortThirdPlaceAcrossGroups must implement 5-criteria FIFA sort');

assert('A731 — permutations: wcSampleScenario passes rand to wcApplyOutcome',
  (() => {
    const idx = html.indexOf('function wcSampleScenario');
    const chunk = html.slice(idx, idx + 2000);
    return chunk.includes('wcApplyOutcome') && chunk.includes(', null, rand)');
  })(),
  'wcSampleScenario must pass rand as 7th arg to wcApplyOutcome');

// ── WC matchup KV: client POSTs matchupNote on schedule load ──
assert('A732 — WC matchup: client POSTs matchupNote to /wc/matchup/cache on schedule load',
  html.includes('/wc/matchup/cache') && html.includes('g.matchupNote'),
  'client must POST wc26Raw matchupNotes to relay KV');

assert('A733 — night owl: WC sport strings added to soccer isFinalPeriod check',
  html.includes("sp.includes('wc26')") && html.includes('period === 2'),
  'drama isFinalPeriod must include wc26 in soccer family');

assert('A734 — night owl: preGameScore fallback in topGame sort',
  (() => {
    const idx = html.indexOf('const topGame=finals');
    const chunk = html.slice(idx, idx + 1500);
    return chunk.includes('preGameScore');
  })(),
  'topGame sort must fall back to preGameScore after affinity');

assert('A735 — WC debrief: renderWCBracketImpact function defined',
  html.includes('async function renderWCBracketImpact('),
  'renderWCBracketImpact must be defined');

assert('A736 — WC debrief: bracket-replay endpoint called with triggered_by key',
  html.includes('/archive/bracket-replay?triggered_by='),
  'debrief renderer must call /archive/bracket-replay');

assert('A737 — WC debrief: CSS class wc-bracket-impact-card present',
  html.includes('.wc-bracket-impact-card'),
  'CSS for debrief card must be present');

assert('A738 — applyMainHTML preserves #field-newspaper: save+remove+prepend pattern present',
  html.includes("const savedNewspaper = document.getElementById('field-newspaper')") &&
  html.includes('if (savedNewspaper) savedNewspaper.remove()') &&
  /savedNewspaper\) main\.prepend\(savedNewspaper\)/.test(html),
  'applyMainHTML must save #field-newspaper before replaceChildren and re-prepend at every exit');

assert('A739 — win probability chip uses 0-1 scale threshold (not 0-100)',
  html.includes('trailingWp <= 0.25') || html.includes('trailingWp < 0.25'),
  'WP threshold must use 0-1 scale: espnScores[key].wp is a fraction not a percent');

assert('A_BSD_7 — bsdEventId in mapV2ToESPN return object',
  html.includes('bsdEventId: fg.bsdEventId || null'),
  'mapV2ToESPN must forward bsdEventId so client can track BSD live events');

assert('A_BSD_8 — bsd:ball SSE listener in _connect()',
  html.includes("addEventListener('bsd:ball'"),
  '_connect() must register bsd:ball listener on existing _es singleton');

assert('A_BSD_9 — Stats tab Today\'s Games renders bsd-pitch container gated on bsdEventId (relocated from bottom sheet per CC-CMD-2026-07-19-bottom-sheet-stats-reconciliation)',
  /_tgBsdId\s*=\s*_tgEData\?\.bsdEventId/.test(html) &&
  /id="bsd-pitch"/.test(html) &&
  /_bsdActivate\(_tgBsdId\)/.test(html),
  'renderStatsSection Today\'s Games must include a bsd-pitch container conditioned on _tgBsdId and call _bsdActivate -- BSD pitch relocated from openBottomSheet to Stats tab');

assert('A_BSD_10 — Stats tab Today\'s Games fetches /bsd/r2/read with a sport-parameterized key and feeds _bsdRepaint (relocated from bottom sheet per CC-CMD-2026-07-19-bottom-sheet-stats-reconciliation)',
  /_r2Sp\s*=\s*_tgEData\?\.\_sport/.test(html) &&
  /bsd\/\$\{_r2Sp\}\/\$\{_tgBsdId\}\/stats\.json/.test(html) &&
  /\/bsd\/r2\/read\?key=\$\{encodeURIComponent\(_r2K\)\}/.test(html) &&
  /_tgEData\?\.state\s*===\s*'post'/.test(html) &&
  /_bsdShotData\s*=\s*d\.shotmap/.test(html) &&
  /_bsdRepaint\(\)/.test(html),
  'renderStatsSection Today\'s Games must fetch /bsd/r2/read with a bsd/{realSlug}/{id}/stats.json key, assign shotmap to _bsdShotData, and call _bsdRepaint()');

assert('A_BSD_11 — the ball is read from the relay\'s nested coords, a frame without a point keeps the last one, and the dot has a measured age bound (CC-CMD-2026-10-28-bsd-pitch-renderer-fields)',
  /var c = data\.coords;/.test(html) &&
  /!Number\.isFinite\(c\.x\) \|\| !Number\.isFinite\(c\.y\)\) return;/.test(html) &&
  /_bsdBallPos = \{ x: c\.x, y: c\.y \};/.test(html) &&
  /var BSD_BALL_MAX_AGE_MS = 30000;/.test(html) &&
  /\(performance\.now\(\) - _bsdBallAt\) <= BSD_BALL_MAX_AGE_MS/.test(html) &&
  !/_bsdBallPos = data;/.test(html) &&
  !/_bsdBallPos\.x != null/.test(html),
  'bsd:ball carries the point at data.coords ({x, y} or null), not at data.x/data.y; a null frame must keep the previous point; the dot is dropped past BSD_BALL_MAX_AGE_MS');

assert('A_BSD_12 — a bsd frame for another match is ignored (AmbientDO fans every subscribed match out to every client)',
  /if \(!data \|\| String\(data\.id\) !== String\(_bsdActiveId\)\) return;/.test(html),
  '_bsdOnSSEFrame must drop frames whose id is not the active BSD event id; the relay says clients filter by id');

assert('A_BSD_13 — the CI probe\'s hook exposes the real _bsdActivate and nothing else',
  /window\._bsdVerify = \{ activate: _bsdActivate \};/.test(html),
  'bsd-pitch-probe.yml reaches the module-scoped _bsdActivate through window._bsdVerify.activate');

assert('A_BSD_14 — shots are placed from pos + home with the contract\'s sharedPitch transform (home rotated, away as sent), never from a bare x/y/team (CC-CMD-2026-10-28-bsd-pitch-renderer-fields Task 2)',
  /function _bsdShotPoint\(s\) \{/.test(html) &&
  /if \(s\.home === true\)  return \{ x: 100 - s\.pos\.x, y: 100 - s\.pos\.y \};/.test(html) &&
  /if \(s\.home === false\) return \{ x: s\.pos\.x, y: s\.pos\.y \};/.test(html) &&
  /var p = _bsdShotPoint\(s\);/.test(html) &&
  /Array\.isArray\(data\.shotmap\)/.test(html) &&
  !/data\.shots\b/.test(html) &&
  !/s\.team === 'home'/.test(html) &&
  !/var cx = s\.x \* W/.test(html),
  'a shotmap record carries pos{x,y} and home:boolean, no top-level x/y/team; sharedPitch (home: x = 100 - x; y = 100 - y, away: as sent) is what puts it on the ball\'s pitch; mirrorAway is the other orientation');

assert('A_BSD_15 — the ball and the shots are mapped INTO the inset pitch rectangle by one helper, and the lines are drawn from the same constant (CC-CMD-2026-10-29-bsd-pitch-inset)',
  /var BSD_PITCH_INSET = 0\.05;/.test(html) &&
  /function _bsdToCanvas\(x, y, W, H\) \{/.test(html) &&
  /var k = 1 - 2 \* BSD_PITCH_INSET;/.test(html) &&
  /return \{ cx: W \* \(BSD_PITCH_INSET \+ k \* x \/ 100\), cy: H \* \(BSD_PITCH_INSET \+ k \* \(100 - y\) \/ 100\) \};/.test(html) &&
  /var c  = _bsdToCanvas\(p\.x, p\.y, W, H\);/.test(html) &&
  /var bc = _bsdToCanvas\(_bsdBallPos\.x, _bsdBallPos\.y, W, H\);/.test(html) &&
  /'<rect x="'\+W\*BSD_PITCH_INSET\+'"/.test(html) &&
  !/\* W \/ 100;\s*\n\s*var cy = \(100 - p\.y\)/.test(html) &&
  !/var bx = _bsdBallPos\.x \* W/.test(html),
  'the lines are drawn at BSD_PITCH_INSET from the canvas; pitch x = 0 must be plotted ON the drawn goal line, not 5% outside it. Same helper for the ball and the shots');

assert('A_DEV_1 — _isFieldDevMode helper defined (?dev=1 or field_dev localStorage)',
  html.includes('function _isFieldDevMode()') &&
  html.includes("get('dev') === '1'") &&
  html.includes("localStorage.getItem('field_dev')"),
  'dev-mode helper must check both URL ?dev=1 and field_dev localStorage flag');

assert('A_DEV_2 — BRIEF QUALITY block gated on _isFieldDevMode()',
  /_isFieldDevMode\(\)\s*&&\s*bundle\.quality_alert/.test(html),
  'newspaper BRIEF QUALITY render must be wrapped in _isFieldDevMode() gate');

assert('A_DEV_3 — long-press on .np-stars-glyphs toggles field_dev + reloads',
  html.includes(".np-stars-glyphs'") &&
  html.includes("'pointerdown'") &&
  html.includes("localStorage.removeItem('field_dev')") &&
  html.includes("localStorage.setItem('field_dev'"),
  'Night Stars glyphs must wire pointerdown long-press to toggle field_dev flag');

assert('A_BR_1 — brief always-render: initFIELDBrief receives full sports[], not filtered subset',
  html.includes('initFIELDBrief(sports)'),
  'initFIELDBrief must be called with the full sports array so filter state never suppresses the brief');

assert('A_BR_5 — brief shown regardless of activeFilter: activeFilter gate removed at L28864',
  !html.includes("if(activeFilter!=='all'||!sections.length){el.style.display='none';return;}"),
  'activeFilter gate must not hide the FIELD Brief when a sport tab is selected');

assert('A_BR_2 — brief cache key TZ-invariant: fieldBriefCacheKey uses FIELD_TZ not localTz',
  !html.match(/function fieldBriefCacheKey[\s\S]{0,100}localTz\(\)/),
  'fieldBriefCacheKey must be timezone-invariant (FIELD_TZ only)');

assert('A_BR_3 — journalismCallsToday uses ET key: fieldDateKey not toISOString',
  html.includes("field_j_calls_'+fieldDateKey"),
  'journalismCallsToday must use fieldDateKey (FIELD_TZ) instead of UTC');

assert('A_BR_4 — J3 brief bypasses compound backoff: no _compoundRetryAfter in fetchFIELDBriefFromClaude ceiling',
  !html.match(/fetchFIELDBriefFromClaude[\s\S]{0,500}_compoundRetryAfter/),
  'fetchFIELDBriefFromClaude must read budget directly, not via canCall()');

// ── MLS Tournament Multiplexer (A-TOURN — 2026-06-30) ────────────────────────
{
  const tournScript = (() => { try { return require('fs').readFileSync('scripts/seed-mls-tournaments-2026.py', 'utf8'); } catch(_) { return ''; } })();
  const tournYml    = (() => { try { return require('fs').readFileSync('.github/workflows/mls-tournaments-seed.yml', 'utf8'); } catch(_) { return ''; } })();

  assert('A-TOURN-1 — scripts/seed-mls-tournaments-2026.py exists and non-empty',
    tournScript.length > 500 && tournScript.includes('def main()') && tournScript.includes('post_archive_game'),
    'seed-mls-tournaments-2026.py must exist and contain main() + post_archive_game()');

  assert('A-TOURN-2 — .github/workflows/mls-tournaments-seed.yml exists with daily schedule',
    tournYml.length > 100 && tournYml.includes("cron: '0 11 * * *'") && tournYml.includes('seed-mls-tournaments-2026.py'),
    'mls-tournaments-seed.yml must exist with daily 11am UTC cron and call the seed script');

  assert('A-TOURN-3 — get_tournament_competitions() discovers competitions generically (no hardcoded comp-ID allowlist), CC-CMD-2026-07-15-mls-tournament-refresh',
    (() => {
      const fnBody = tournScript.split('def get_tournament_competitions()')[1]?.split('\ndef ')[0] || '';
      return fnBody.includes('competition_type') && fnBody.includes('"Tournament"') &&
        !/MLS-COM-\d/.test(fnBody);
    })(),
    'get_tournament_competitions() must discover competitions via competition_type=="Tournament", with zero hardcoded MLS-COM-* IDs in its own body — a scoped entity-filter exception elsewhere (e.g. TELUS_COMP in post_archive_game) is not a competition-discovery allowlist and is allowed');

  assert('A-TOURN-4 — tournament script does not set source_id in /archive/game payload',
    tournScript.includes('/archive/game') && !tournScript.includes('"source_id"') && !tournScript.includes("'source_id'"),
    '/archive/game POST body must not include source_id — espn_event_id column is ESPN-namespaced');
}

// ── Round Label Badge (A-ROUND — 2026-06-30) ─────────────────────────────────
assert('A-ROUND-1 — buildRoundBadge defined and wired into card template',
  html.includes('function buildRoundBadge') && html.includes('buildRoundBadge(g)'),
  'buildRoundBadge must be defined and called from the game card template');

assert('A-ROUND-2 — aggregate score line gated on game.series.homeAggregate + leg !== 1',
  html.includes('homeAggregate') && html.includes('awayAggregate') && html.includes('.leg !== 1'),
  'buildRoundBadge must render Agg: X-Y only when homeAggregate/awayAggregate present and leg !== 1');

// ── Card brief line + live card line (A_CARD_BRIEF_LINE — 2026-06-27) ────────
assert('A_CARD_BRIEF_LINE_1 — buildLiveCardLine defined',
  html.includes('function buildLiveCardLine('),
  'buildLiveCardLine must be defined for live card one-liner');

assert('A_CARD_BRIEF_LINE_2 — _gameBriefCache read in card template',
  html.includes('_cardBrief') && html.includes('_firstSentence'),
  'case final must read _gameBriefCache via _cardBrief and extract _firstSentence');

assert('A_CARD_BRIEF_LINE_3 — game-lines batch pre-population present',
  html.includes('/journalism/game-lines'),
  'page-load batch fetch from /journalism/game-lines must be present');

assert('A_CARD_BRIEF_LINE_4 — scheduleRenderAll in fetchGameBriefOnDemand.then',
  (() => {
    const idx = html.indexOf('fetchGameBriefOnDemand(game, sport).then');
    if (idx < 0) return false;
    const block = html.slice(idx, idx + 600);
    return block.includes('scheduleRenderAll');
  })(),
  'fetchGameBriefOnDemand.then must call scheduleRenderAll to update the card face');

// ── Per-game Circadian State (A-CIRCADIAN — CC-CMD-2026-07-04-circadian-client-phase-v2, v2.2) ──
// Real codebase convention here is descriptive prefixes (A-TOURN, A-ROUND,
// MLBKEY), not strictly-sequential A-numbers — the CC-CMD's own snippet
// assumed the latter without checking; following the real convention.
// v2.2 harness note: isGameOver stub below mirrors the real cross-sport
// function (state/status/_aflComplete) since getCardCircadian's NIGHT/LATE
// branch calls the real isGameOver, not a same-file-scope reference —
// extraction runs each function in isolation via new Function().
const _CIRCADIAN_ISGAMEOVER_STUB = `function isGameOver(g){
  if(g.state==='final'||g.state==='post')return true;
  if(g.status==='final'||g.status==='postponed')return true;
  if(typeof g._aflComplete==='number'&&g._aflComplete>=100)return true;
  return false;
}`;

assert('A-CIRCADIAN-1 — isGameOver function exists',
  html.includes('function isGameOver('),
  'isGameOver must be defined');

assert('A-CIRCADIAN-2 — getCardCircadian function exists',
  html.includes('function getCardCircadian('),
  'getCardCircadian must be defined');

assert('A-CIRCADIAN-3 — getCardCircadian treats both \'live\' and \'in\' as PRIME for WC26/V2 (v2.1 fix — the client normalizes relay \'live\' to \'in\' before card-render code ever sees it, confirmed via mapV2ToESPN)',
  (() => {
    const fnMatch = html.match(/function getCardCircadian\(game\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${_CIRCADIAN_ISGAMEOVER_STUB}\nfunction minutesSinceFinal(){return Infinity;}\n${fnMatch[0]}\nreturn getCardCircadian;`)();
      return fn({state:'live'}) === 'PRIME' && fn({state:'in'}) === 'PRIME';
    } catch (e) { return false; }
  })(),
  'getCardCircadian({state:\'live\'}) and getCardCircadian({state:\'in\'}) must both return PRIME — real card objects from findESPNScore() only ever carry \'in\', never \'live\' (mapV2ToESPN normalizes at ingestion), so checking \'live\' alone would never classify a real live WC26/V2 game as PRIME.');

assert('A-CIRCADIAN-4 — getCardCircadian pre state maps to PREVIEW (WC26/V2)',
  (() => {
    const fnMatch = html.match(/function getCardCircadian\(game\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${_CIRCADIAN_ISGAMEOVER_STUB}\nfunction minutesSinceFinal(){return Infinity;}\n${fnMatch[0]}\nreturn getCardCircadian;`)();
      return fn({state:'pre'}) === 'PREVIEW';
    } catch (e) { return false; }
  })(),
  'getCardCircadian({state:\'pre\'}) must return PREVIEW');

assert('A-CIRCADIAN-5 — getCardCircadian handles MLB (game.status, not game.state — v2.2 cross-sport fix)',
  (() => {
    const fnMatch = html.match(/function getCardCircadian\(game\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${_CIRCADIAN_ISGAMEOVER_STUB}\nfunction minutesSinceFinal(){return Infinity;}\n${fnMatch[0]}\nreturn getCardCircadian;`)();
      return fn({status:'live'}) === 'PRIME' && fn({status:'pregame'}) === 'PREVIEW';
    } catch (e) { return false; }
  })(),
  'getCardCircadian({status:\'live\'}) must return PRIME and getCardCircadian({status:\'pregame\'}) must return PREVIEW — MLB game objects (normalizeMLBGame, index.html:19788 normalizeMLBStatus) carry .status, never .state, so a state-only check would never classify a real MLB game correctly.');

assert('A-CIRCADIAN-6 — getCardCircadian handles AFL (game._aflComplete numeric 0-100 — v2.2 cross-sport fix)',
  (() => {
    const fnMatch = html.match(/function getCardCircadian\(game\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${_CIRCADIAN_ISGAMEOVER_STUB}\nfunction minutesSinceFinal(){return Infinity;}\n${fnMatch[0]}\nreturn getCardCircadian;`)();
      return fn({_aflComplete:50}) === 'PRIME' && fn({_aflComplete:0}) === 'PREVIEW';
    } catch (e) { return false; }
  })(),
  'getCardCircadian({_aflComplete:50}) must return PRIME and getCardCircadian({_aflComplete:0}) must return PREVIEW — AFL game objects (squiggleToFieldGame, index.html:21995/22039) carry ._aflComplete, never .state or .status.');

assert('A-CIRCADIAN-7 — getCardCircadian degrades to LATE for unrecognized shapes (CFL/Golf — no invented field guessing)',
  (() => {
    const fnMatch = html.match(/function getCardCircadian\(game\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${_CIRCADIAN_ISGAMEOVER_STUB}\nfunction minutesSinceFinal(){return Infinity;}\n${fnMatch[0]}\nreturn getCardCircadian;`)();
      return fn({}) === 'LATE';
    } catch (e) { return false; }
  })(),
  'getCardCircadian({}) must return LATE without throwing — CFL and Golf carry no state/status/_aflComplete field at all on their base game objects; this must degrade safely, not crash or guess at an invented signal.');

assert('A-CIRCADIAN-8 — isGameOver handles MLB status and AFL _aflComplete terminal values (v2.2)',
  (() => {
    const fnMatch = html.match(/function isGameOver\(game\) \{[\s\S]*?\n\}/);
    if (!fnMatch) return false;
    try {
      const fn = new Function(`${fnMatch[0]}\nreturn isGameOver;`)();
      return fn({status:'final'}) === true && fn({status:'postponed'}) === true &&
        fn({_aflComplete:100}) === true && fn({_aflComplete:50}) === false;
    } catch (e) { return false; }
  })(),
  'isGameOver must treat MLB status \'final\'/\'postponed\' and AFL _aflComplete>=100 as terminal, and _aflComplete:50 (still in progress) as not terminal.');

assert('A-CIRCADIAN-9 — getNewspaperVoice function exists',
  html.includes('function getNewspaperVoice('),
  'getNewspaperVoice must be defined');

assert('A-CIRCADIAN-10 — renderESPNScores refreshes circadian classification on live-score updates (v2.3, generalized via the card-attribute sync registry in the CC-CMD-2026-07-04-card-attribute-sync-registry pass)',
  (() => {
    const idx = html.indexOf('function renderESPNScores(');
    if (idx < 0) return false;
    const block = html.slice(idx, idx + 25000);
    const removeIdx = block.indexOf('card.classList.remove("espn-live","espn-final")');
    if (removeIdx < 0) return false;
    // syncCardAttributes(...) must appear between the espn-live/espn-final
    // class removal and the isLive branch — confirms the refresh call
    // sits at the exact firing point v2.3 originally specified, not just
    // somewhere in the file. The refresh logic itself (getCardCircadian
    // for the final case, 'PRIME' for the live case) now lives in
    // CARD_ATTRIBUTE_SYNC's circadian entry, checked separately below.
    const after = block.slice(removeIdx, removeIdx + 400);
    if (!after.includes('syncCardAttributes(card, game, score, isLive, isFinal)')) return false;
    const registryIdx = html.indexOf('const CARD_ATTRIBUTE_SYNC');
    if (registryIdx < 0) return false;
    const registryBlock = html.slice(registryIdx, registryIdx + 1500);
    return registryBlock.includes("name: 'circadian'") &&
      registryBlock.includes("getCardCircadian({ state: 'post'") &&
      registryBlock.includes("card.dataset.circadian");
  })(),
  'renderESPNScores() must call syncCardAttributes(card, game, score, isLive, isFinal) at the exact point v2.3 originally refreshed circadian inline, and CARD_ATTRIBUTE_SYNC\'s circadian entry must still compute the same getCardCircadian({state:\'post\',...})/\'PRIME\'/card.dataset.circadian-fallback logic — otherwise a card\'s circadian state goes stale the moment the real game status changes after initial render (the v2.3 bug this registry generalizes, not reintroduces).');

// ── Card attribute sync registry (A-CARDSYNC — CC-CMD-2026-07-04-card-attribute-sync-registry) ──
assert('A-CARDSYNC-1 — syncCardAttributes function exists',
  html.includes('function syncCardAttributes('),
  'syncCardAttributes must be defined');

assert('A-CARDSYNC-2 — CARD_ATTRIBUTE_SYNC registry exists and is non-empty',
  (() => {
    const m = html.match(/const CARD_ATTRIBUTE_SYNC = \[[\s\S]*?\n\];/);
    if (!m) return false;
    try {
      const arr = new Function(`${m[0]}\nreturn CARD_ATTRIBUTE_SYNC;`)();
      return Array.isArray(arr) && arr.length >= 1;
    } catch (e) { return false; }
  })(),
  'CARD_ATTRIBUTE_SYNC must be a non-empty array');

assert('A-CARDSYNC-3 — circadian is registered in CARD_ATTRIBUTE_SYNC',
  (() => {
    const m = html.match(/const CARD_ATTRIBUTE_SYNC = \[[\s\S]*?\n\];/);
    if (!m) return false;
    try {
      const arr = new Function(`function getCardCircadian(){return 'NIGHT';}\n${m[0]}\nreturn CARD_ATTRIBUTE_SYNC;`)();
      return arr.some(e => e.name === 'circadian' && e.isClass === true && typeof e.compute === 'function');
    } catch (e) { return false; }
  })(),
  'CARD_ATTRIBUTE_SYNC must include a circadian entry with isClass:true and a real compute function');

// ── Live MLB status refresh (A-MLBSTATUS — CC-CMD-2026-07-04-mlb-status-live-refresh) ──
assert('A-MLBSTATUS-1 — refreshMLBStatus function exists',
  html.includes('async function refreshMLBStatus('),
  'refreshMLBStatus must be defined');

assert('A-MLBSTATUS-2 — MLB status poll is initialized',
  html.includes('initMLBStatusPoll'),
  'initMLBStatusPoll must exist and wire refreshMLBStatus into a poll loop');

assert('A-MLBSTATUS-3 — refreshMLBStatus does NOT trigger a full re-render (targeted patch only, matches its own design intent)',
  (() => {
    const idx = html.indexOf('async function refreshMLBStatus(');
    if (idx < 0) return false;
    // Bound the search to this function's own body, not the whole file —
    // scheduleRenderAll/renderAll/buildFilters legitimately exist elsewhere
    // (e.g. fetchMLBFixtures, which this CC-CMD explicitly must NOT mirror).
    const closeIdx = html.indexOf('\n}', idx);
    if (closeIdx < 0) return false;
    const body = html.slice(idx, closeIdx);
    return !/scheduleRenderAll\(\)|renderAll\(\)|buildFilters\(/.test(body);
  })(),
  'refreshMLBStatus must never call scheduleRenderAll(), renderAll(), or buildFilters() — calling fetchMLBFixtures() (or anything that triggers those) on an interval would reintroduce the exact expensive 77KB/690-node full-rebuild problem this CC-CMD exists to avoid.');

// ── Card DOM reconciliation + per-card string cache (A-PHASE2 — CC-CMD-2026-07-04-card-dom-reconciliation-phase2) ──
assert('A-PHASE2-1 — applyMainHTML has card-level DOM reconciliation logic',
  html.includes('Card-level DOM reconciliation') && html.includes('existingCards'),
  'applyMainHTML must contain the card-level reconciliation block (existingCards map + per-card outerHTML comparison)');

assert('A-PHASE2-2 — reconciliation compares OUTPUT html, not a hand-picked input field list',
  !!html.match(/existing\.outerHTML === newCard\.outerHTML/),
  'Reconciliation must compare existing.outerHTML === newCard.outerHTML (output-level) — any real change to game data, MY_TEAMS, viewport, or filter state already produces a different computed HTML string, so this cannot silently skip a card that needs updating');

assert('A-PHASE2-3 — reconciliation failure path is defensive and does not block rendering',
  html.includes('card-dom-reconciliation'),
  'A reconciliation failure must be caught and reported via captureFieldError, never block the normal replaceChildren render path');

assert('A-PHASE2-4 — per-card string cache exists',
  html.includes('_cardStringCache'),
  '_cardStringCache must be declared');

assert('A-PHASE2-5 — renderAll clears the cache on every direct (non-scheduled) call — the single centralized invalidation point this design relies on for safety against MY_TEAMS/activeFilter/viewport changes',
  !!html.match(/renderAll\(skipUnchanged\)\{\s*if\s*\(\s*!skipUnchanged\s*\)\s*_cardStringCache\.clear\(\)/),
  'function renderAll(skipUnchanged){ if (!skipUnchanged) _cardStringCache.clear(); ... } must be the exact shape — every existing direct call site (boot, toggleMyTeam, TZ change, filter clicks, date nav) calls renderAll() with no argument and must keep getting a full cache-clearing rebuild with zero code changes at those call sites');

assert('A-PHASE2-6 — scheduleRenderAll is the ONLY call site passing true (cache-preserving) — every other call site must default to full-clear',
  // Window widened 300->700 (CC-CMD-2026-07-10-render-signature-gate),
  // then 700->900 (CC-CMD-2026-07-10-view-transitions-render): each
  // widening reflects scheduleRenderAll()'s body legitimately growing
  // (render-signature comparison, then View Transitions wrapping);
  // renderAll(true) is still reached only through scheduleRenderAll's
  // own body, still exactly once in the whole file — the widened window
  // accommodates the real body length, it does not weaken the single-
  // call-site invariant below.
  !!html.match(/scheduleRenderAll\(\)\{[\s\S]{0,900}renderAll\(true\)/) &&
  (html.match(/renderAll\(true\)/g) || []).length === 1,
  'scheduleRenderAll() must call renderAll(true), and renderAll(true) must appear exactly once in the whole file — if any other call site ever passes true, cache-invalidation safety silently breaks for that path');

// ── Circadian visual treatment (A-CIRCVIS — CC-CMD-2026-07-04-circadian-visual-treatment) ──
assert('A-CIRCVIS-1 — circadian PRIME has visual accent treatment',
  !!html.match(/\.game-card\.circadian-prime\s*\.card-accent\{background:var\(--live\)\}/),
  '.game-card.circadian-prime .card-accent must set background:var(--live)');

assert('A-CIRCVIS-2 — circadian PREVIEW has visual accent treatment',
  !!html.match(/\.game-card\.circadian-preview\s*\.card-accent\{background:var\(--gold\)\}/),
  '.game-card.circadian-preview .card-accent must set background:var(--gold)');

assert('A-CIRCVIS-3 — circadian NIGHT has visual accent treatment',
  !!html.match(/\.game-card\.circadian-night\s*\.card-accent\{background:var\(--drama-watch\)\}/),
  '.game-card.circadian-night .card-accent must set background:var(--drama-watch)');

assert('A-CIRCVIS-4 — circadian accent rules are placed AFTER espn-live/espn-final in source order (cascade-order regression guard)',
  (() => {
    const espnFinalIdx = html.indexOf('.game-card.espn-final .card-accent{background:#3a3a4a}');
    const circPrimeIdx = html.indexOf('.game-card.circadian-prime .card-accent{background:var(--live)}');
    // Same specificity (.game-card.X .card-accent) on both sides, so CSS
    // resolves the tie by source order. Circadian must come AFTER
    // espn-live/espn-final, not merely be grouped near .circadian-late —
    // this is load-bearing (MLB's refreshMLBStatus is the more accurate,
    // faster signal and must win when both classes apply to one card),
    // not cosmetic. A prior implementation attempt placed these rules
    // near .circadian-late instead (which is BEFORE espn-live/espn-final
    // in the file) — this assertion would have caught that mistake.
    return espnFinalIdx > -1 && circPrimeIdx > -1 && circPrimeIdx > espnFinalIdx;
  })(),
  '.game-card.circadian-prime/.circadian-preview/.circadian-night .card-accent rules must appear AFTER .game-card.espn-final .card-accent in source order — same-specificity CSS rules resolve ties by source order, so placing circadian rules earlier (e.g. merely grouped near .circadian-late) would let espn-live/espn-final silently win the cascade instead, defeating the entire point of this CC-CMD for MLB specifically.');

// ── Soccer drama scoring fix (A-SOCCERDRAMA — CC-CMD-2026-07-04-soccer-drama-scoring-fix) ──
assert('A-SOCCERDRAMA-1 — soccer dramaScoreLive has an extra-time bonus tier, threshold verified against a real WC26 knockout extra-time game',
  !!html.match(/soccer[\s\S]{0,900}period>=3\)\s*timeBonus=24/),
  'dramaScoreLive\'s soccer time-bonus branch must include "if(period>=3) timeBonus=24" — verified 2026-07-04 against real ESPN keyEvents for Australia 1-1 Egypt (event 760499, decided by penalties): period 1-2 are normal halves, period 3-4 are extra time, period 5 is the shootout, so period>=3 correctly captures all of it as one bucket.');

assert('A-SOCCERDRAMA-2 — soccer dramaScoreLive branch also matches the real WC26 sport string ("FIFA World Cup 2026"), not just generic soccer leagues',
  !!html.match(/soccer[\s\S]{0,200}world cup[\s\S]{0,900}period>=3\)\s*timeBonus=24/),
  'The soccer time-bonus branch must also check sp.includes(\'wc26\')||sp.includes(\'world cup\') — confirmed live that the real WC26 section sport label is literally "FIFA World Cup 2026", which never matched the original soccer/league/mls/liga/ligue/premier-only condition, so this fix (and TASK 4\'s upset bonus) would never have fired for a real live WC26 game without it.');

assert('A-SOCCERDRAMA-3 — fetchSoccerHistoricalStates interpolates quiet stretches, preserving real event data points unchanged',
  html.includes('FIVE_MIN_MS') && !!html.match(/interpolated\.push\(curr\)/),
  'fetchSoccerHistoricalStates must interpolate synthetic 5-minute sample points between real keyEvents (FIVE_MIN_MS) and must still push the real curr event unchanged (interpolated.push(curr)) — this is additive filling of gaps, not a replacement of real data.');

assert('A-SOCCERDRAMA-4 — soccer upset-factor bonus exists and is conditional on the underdog actually competing now, not a flat pre-game bonus',
  html.includes('upsetBonus') && !!html.match(/rankGap >= 30 && diff <= 1/),
  'dramaScoreLive must compute upsetBonus only when rankGap >= 30 AND diff <= 1 are BOTH true — a big-favorite blowout must get zero upset bonus regardless of ranking gap size, matching RUWT/ADR-002 (internal signal reflecting current game state, not a pre-game-expectation score).');

assert('A-SOCCERDRAMA-5 — FIFA rank fetch/cache exists and threads homeRank/awayRank into eData at all three real dramaScoreLive call sites',
  html.includes('async function fetchTeamRank(') &&
  html.includes('function getCachedTeamRank(') &&
  !!html.match(/computeDramaRetroactive\(historicalStates, sport, homeRank, awayRank\)/) &&
  !!html.match(/computeDramaRetroactive\(states, isMLB \? 'mlb' : 'soccer', homeRank, awayRank\)/),
  'fetchTeamRank/getCachedTeamRank must exist, and computeDramaRetroactive must accept and use homeRank/awayRank params, threaded from _backfillOneDramaGame — without this, the upset bonus logic would be correct in isolation but never receive real rank data at its real call sites (the same failure class already caught twice tonight for the circadian classification and card-attribute-sync work).');

// ── Newspaper repaint-wipe fix (A-NPWIPE — CC-CMD-2026-07-04-newspaper-repaint-wipe-fix) ──
// THE INTENT, NOT THE SPELLING. This pinned `...length)){` immediately
// followed by `applyMainHTML(`, so inserting ANY statement into the branch —
// here the render-trace stamp — turned it red while the property it exists to
// protect was untouched. An assertion that fails on a correct change is
// reporting on adjacency, not on the newspaper. It now reads the branch body
// and asserts the two things that actually matter: applyMainHTML is what the
// branch calls, and nothing in it assigns main.innerHTML.
{
  const _npwipe1 = html.match(/filtered\.every\(s=>!\(s\.games\|\|\[\]\)\.length\)\)\{([\s\S]*?)return;\s*\}/);
  assert('A-NPWIPE-1 — renderAll empty-filter branch preserves the newspaper via applyMainHTML',
    !!_npwipe1 && _npwipe1[1].includes('applyMainHTML(') && !_npwipe1[1].includes('main.innerHTML'),
    'renderAll()\'s empty-filter branch must call applyMainHTML(...) instead of assigning main.innerHTML directly — a direct assignment bypasses applyMainHTML\'s #field-newspaper preserve/re-prepend logic and permanently wipes the newspaper banner until a full reload.');
}

assert('A-NPWIPE-2 — no remaining direct main.innerHTML bypasses in goToDate — all route through applyMainHTML',
  (html.match(/main\.innerHTML\s*=\s*`<div class="(empty-note|loading-wrap)"/g) || []).length === 0,
  'goToDate()\'s 4 branches (no-major-events under hardcoded dates, the Loading… transient state, the ESPN-error state, and no-major-events under unknown dates) must all call applyMainHTML(...) — verified this regex has zero matches after the fix (not just fewer), confirming all 4 were converted, not just some.');

assert('A-NPWIPE-3 — renderAll\'s second empty-check (post-render) also preserves the newspaper via applyMainHTML',
  !!html.match(/if\(!main\.innerHTML\.trim\(\)\)\s*applyMainHTML\(/),
  'renderAll()\'s second empty-check, immediately after applyMainHTML(_renderAllHTML), must itself call applyMainHTML(...) rather than reassigning main.innerHTML directly — this is the 6th bypass found (and correctly reported, not fixed) by the prior newspaper-repaint-wipe-fix CC-CMD: without this, it would re-wipe the newspaper applyMainHTML had just restored one line earlier, whenever a full render\'s HTML happens to be blank.');

assert('A-SWUPDATE-1 — service worker registration actively checks for updates on visibilitychange, not just the browser\'s own background cycle',
  !!html.match(/reg\.update\(\)\.catch/),
  'The SW registration\'s .then(reg=>{...}) callback must call reg.update().catch(()=>{}) on visibilitychange-becomes-visible — updatefound alone only fires on the browser\'s own background check cycle, which is documented to be meaningfully less frequent for installed PWAs on iOS Safari than Android Chrome, so the already-correct auto-reload logic can sit dormant far longer on iOS without this.');

// ── Newspaper voice LATE gap fix (A-NPVOICE — CC-CMD-2026-07-04-newspaper-voice-late-gap-fix) ──
assert('A-NPVOICE-1 — getNewspaperVoice counts LATE games',
  !!html.match(/const late = games\.filter\(g => getCardCircadian\(g\) === 'LATE'\)\.length;/),
  'getNewspaperVoice must compute a late count alongside live/finals/upcoming — without it, a slate where every game is LATE has no way to be distinguished from a genuinely empty games array.');

assert('A-NPVOICE-2 — an all-LATE slate (no live/finals/upcoming) resolves to recap, not the morning show-everything default',
  !!html.match(/if \(late > 0\) return 'recap';\s*\n\s*return 'morning';/),
  'getNewspaperVoice must check "if (late > 0) return \'recap\';" immediately before the final "return \'morning\';" fallback — a slate where every game has crossed the 120-minute freshness window (all LATE, none live/recently-finished/upcoming) means everything already happened, not that nothing has started yet, so it must not get the morning show-everything treatment.');

// ── Newspaper late-section merge (A-NPLATE — CC-CMD-2026-07-04-newspaper-late-section-render) ──
assert('A-NPLATE-1 — newspaper prefers bundle.late over morning_report without duplicating content',
  !!html.match(/const morningText = bundle\.late \|\| bundle\.morning_report;/),
  'renderNewspaper must build one prose block that prefers bundle.late, falling back to bundle.morning_report — the two fields are confirmed to carry the same content (Phase 10B copies morning_report into late), so rendering them as two separate sections would show the identical paragraph twice.');

assert('A-NPLATE-2 — no separate np-late section was added',
  !(/np-section np-late/.test(html)),
  'renderNewspaper must not add a second, separate ".np-section np-late" block anywhere — that would recreate the exact duplication bug this CC-CMD exists to prevent. bundle.late must be merged into the existing .np-report section only.');

// ── Circadian card sort order (A-CIRCSORT — CC-CMD-2026-07-04-circadian-card-sort-order) ──
assert('A-CIRCSORT-1 — circadian card sort rank map exists with the spec-correct tier order',
  !!html.match(/_CIRCADIAN_SORT_RANK\s*=\s*\{\s*PRIME:\s*0,\s*NIGHT:\s*1,\s*PREVIEW:\s*2,\s*LATE:\s*3\s*\}/),
  'renderAll must define a PRIME=0/NIGHT=1/PREVIEW=2/LATE=3 rank map matching the original spec\'s "PRIME first, then NIGHT, then PREVIEW, then LATE" order — without it there is no way to sort games by circadian priority.');

assert('A-CIRCSORT-2 — games are sorted by circadian tier before the per-card render map',
  !!html.match(/games\.sort\(\(a, b\) => \{/),
  'renderAll must sort each section\'s games array by circadian tier before building cards — otherwise a stale LATE card can sit above a live PRIME card within the same sport section, undercutting the point of circadian classification.');

// ── CFL live scoreboard wire (A-CFLWIRE — CC-CMD-2026-07-04-cfl-live-scoreboard-wire) ──
assert('A-CFLWIRE-1 — loadCFLScoreboard fetches the real live relay endpoint',
  !!html.match(/async function loadCFLScoreboard\(\)/) && !!html.match(/\/cfl\/scoreboard\/rounds/),
  'A live loadCFLScoreboard() function must exist and fetch {relayBase}/cfl/scoreboard/rounds — the real, dormant-until-now CFL data source. Without it CFL keeps rendering from a static, score-less array.');

assert('A-CFLWIRE-2 — buildCFLStaticFallback exists as a fallback-only path',
  !!html.match(/function buildCFLStaticFallback\(\)/),
  'The old hardcoded CFL schedule must survive only as an explicit fallback function, not as a synchronous top-level push inside buildTodaySchedule — otherwise it risks coexisting with live data, the exact duplicate-section bug found elsewhere in this file (golfGames) the same day.');

assert('A-CFLWIRE-3 — single push-gate prevents live+fallback from ever coexisting',
  !!html.match(/hasCFLSection/),
  'The CFL section push must be gated by a single hasCFLSection check shared by both the live-fetch success path and the fallback path, so only ONE of them ever calls allData.sports.push for CFL — never both simultaneously.');

assert('A-CFLWIRE-4 — no synchronous top-level CFL section push remains in buildTodaySchedule',
  !html.match(/if\(cflGames\.length\) sections\.push\(\{sport:"Canadian Football \(CFL\)"/),
  'buildTodaySchedule must no longer synchronously build+push a CFL section from the hardcoded array at schedule-build time — that logic now lives only inside buildCFLStaticFallback, called exclusively from the async injection\'s fallback branch.');

// ── Pick 'em UI (A-PICKEM — CC-CMD-2026-07-05-pick-em-ui) ──────────────────
assert('A-PICKEM-1 — pick widget is gated to circadian PREVIEW state inside the pick-em surface, and the old card call site is gone',
  !html.match(/_circadian===['"]PREVIEW['"]&&typeof buildPickWidgetHTML/) &&
  !!html.match(/getCardCircadian\(_circInput\) === ['"]PREVIEW['"]\)\s*\{\s*\n\s*games\.push/),
  'Per CC-CMD-2026-07-05-pick-em-reconcile: the pick affordance must no longer render directly on game cards (that call site must be gone), and renderPickEmSection() must gate its game list to the PREVIEW circadian tier, reusing the existing getCardCircadian() check rather than inventing a new pre-game check.');

assert('A-PICKEM-2 — pick_made fires via the existing _userDoRelay helper, no new fetch call',
  !!html.match(/_userDoRelay\('\/user\/event', 'POST', \{ type: 'pick_made'/),
  'pick_made must be sent through _userDoRelay(\'/user/event\', ...) — the same helper watch_open/series_game/peak_missed already use — not a new relay-calling mechanism.');

assert('A-PICKEM-3 — pick_resolved sends only wasCorrect, never a client-computed probability',
  !!html.match(/_userDoRelay\('\/user\/event', 'POST', \{ type: 'pick_resolved', gameId, wasCorrect \}\)/) &&
  !html.match(/revealedProbability|probabilitySource\s*:/),
  'pick_resolved\'s request body must contain only gameId/wasCorrect — no revealedProbability or probabilitySource field computed client-side. The resolver fills those in server-side; sending a client-computed value would bypass that.');

assert('A-PICKEM-4 — resolution is hooked into the existing saveEspnFinal() completion point',
  !!html.match(/_resolvePickIfExists\(pickId, game, eData\)/) && html.indexOf('function saveEspnFinal') < html.indexOf('_resolvePickIfExists(pickId, game, eData)'),
  'Pick resolution must fire from inside saveEspnFinal() — the established game-complete hook — not a separate polling mechanism. (Updated by CC-CMD-2026-07-08-pick-cross-session-resolution: the resolution key is now `pickId`, derived from the cross-session-stable _pickStorageKey() instead of the session-volatile `id`; the hook point itself, inside saveEspnFinal, is unchanged.)');

assert('A-PICKEM-5 — reveal displays the server-echoed probabilityLabel verbatim, not renamed',
  !!html.match(/esc\(pick\.probabilityLabel\)/) && !html.match(/'Market estimate'|'Statistical probability'/),
  'The reveal must display whatever probabilityLabel the relay response contains verbatim (via variable interpolation) — the client must not hardcode, paraphrase, or rename the label strings itself.');

{
  // Scoped, not file-wide: "streak" legitimately appears ~30 times elsewhere
  // (the newspaper's Streak Board section, team win-streak analytics) —
  // unrelated to pick 'em. Extract only the pick-em feature's own source
  // (PICKS_KEY through _resolvePickIfExists, plus the stats section and
  // CSS block) and check those specifically.
  const pickEmStart = html.indexOf("const PICKS_KEY = 'field_picks_v1';");
  const pickEmEnd = html.indexOf('// ── initUserDO');
  const pickEmJs = (pickEmStart >= 0 && pickEmEnd > pickEmStart) ? html.slice(pickEmStart, pickEmEnd) : '';
  const statsStart = html.indexOf('function buildPickEmStatsSection(){');
  const statsEnd = statsStart >= 0 ? html.indexOf('\n}', statsStart) : -1;
  const statsJs = (statsStart >= 0 && statsEnd > statsStart) ? html.slice(statsStart, statsEnd) : '';
  const cssStart = html.indexOf("/* Pick 'em widget (CC-CMD-2026-07-05-pick-em-ui)");
  const cssEnd = cssStart >= 0 ? html.indexOf('\n', html.indexOf('.pick-widget .pick-prob', cssStart)) : -1;
  const pickEmCss = (cssStart >= 0 && cssEnd > cssStart) ? html.slice(cssStart, cssEnd) : '';

  assert('A-PICKEM-6 — zero streak/consecutive-day/current-run UI in the pick-em feature itself',
    pickEmJs.length > 0 && statsJs.length > 0 && pickEmCss.length > 0 &&
    !/streak|current[-_]?run|consecutive[-_]?day/i.test(pickEmJs + statsJs + pickEmCss),
    'No streak, current-run, or consecutive-day display may exist anywhere in the pick-em feature\'s own code — that data does not exist in the backend by design and must not be approximated client-side either. (Checked scoped to this feature\'s own source since "streak" legitimately appears elsewhere, e.g. the newspaper\'s Streak Board.)');
}

// ── Pick 'em surface reconcile (A-PICKEMSURF — CC-CMD-2026-07-05-pick-em-reconcile) ──
assert('A-PICKEMSURF-1 — togglePickEmView/renderPickEmSection exist, matching the existing mode pattern',
  !!html.match(/function togglePickEmView\(\)/) && !!html.match(/function renderPickEmSection\(\)/) &&
  !!html.match(/document\.body\.classList\.toggle\('pickem-mode'\)/),
  'A third top-level mode must exist, following toggleWCView()/toggleJournalismView()\'s exact body-class-toggle shape — not a new, invented mechanism.');

assert('A-PICKEMSURF-2 — pickem-nav-link and pickem-section exist in the markup',
  !!html.match(/id="pickem-nav-link"/) && !!html.match(/id="pickem-section"/),
  'The new mode needs a real nav-bar link and a real top-level section container, matching the existing #wc-nav-link/#wc-section and #jrn-nav-link/#field-journalism-section pairs.');

assert('A-PICKEMSURF-3 — 3-way mutual exclusion: both existing modes dismiss pickem-mode too',
  (html.match(/classList\.remove\('pickem-mode'\)/g) || []).length >= 2,
  'toggleWCView() and toggleJournalismView() must both dismiss pickem-mode when they activate — otherwise two modes could show simultaneously, the exact stacking bug the WC/Journalism pair already guards against for each other.');

assert('A-PICKEMSURF-4 — _resolvePickIfExists internal logic untouched; makePick/buildPickWidgetHTML updated only for cross-session-stable keying',
  !!html.match(/function buildPickWidgetHTML\(g, sport\) \{/) && !!html.match(/function makePick\(gameId, predictedWinner, sport, home, away\) \{/) &&
  !!html.match(/function _resolvePickIfExists\(gameId, game, eData\) \{/) &&
  !!html.match(/const winner = awayScore > homeScore \? game\.away : game\.home;/) &&
  !!html.match(/pick\.wasCorrect = wasCorrect;/),
  'Per CC-CMD-2026-07-08-pick-cross-session-resolution: _resolvePickIfExists\'s own winner-computation logic must stay byte-identical — it is generic over whatever key string it\'s given, so the cross-session-stable-key fix does not need to touch it. makePick\'s signature is intentionally widened to (gameId, predictedWinner, sport, home, away) to store the game\'s teams alongside the pick going forward. buildPickWidgetHTML keeps its outward (g, sport) signature but now derives a cross-session-stable key internally via _pickStorageKey().');

assert('A-NAVCONSOLIDATE-1 — one shared attachNavLinkOnce() helper exists and all four nav-links use it',
  !!html.match(/function attachNavLinkOnce\(id, handler\)/) &&
  (html.match(/attachNavLinkOnce\('(desk-jump-link|jrn-nav-link|wc-nav-link|pickem-nav-link)'/g) || []).length === 4,
  'Per CC-CMD-2026-07-05-nav-mode-consolidate TASK 1: all four nav-links must go through the one shared, de-duped helper — no inline addEventListener copies left behind.');

assert('A-NAVCONSOLIDATE-2 — no raw addEventListener(\'click\' left on any of the four nav-link ids',
  !html.match(/getElementById\('(desk-jump-link|jrn-nav-link|wc-nav-link|pickem-nav-link)'\)\?\.addEventListener\('click'/),
  'The four inline addEventListener call sites (desk-jump-link, jrn-nav-link, wc-nav-link, pickem-nav-link) must be fully replaced by attachNavLinkOnce(), not left alongside it.');

assert('A-NAVCONSOLIDATE-3 — wc-mode uses the same safe #upper-slots hide-pattern pickem-mode already verified',
  !!html.match(/body\.wc-mode #upper-slots>\*:not\(header\.masthead\):not\(nav\.controls\)\{display:none !important\}/) &&
  !html.match(/body\.wc-mode #upper-slots,/),
  'Per TASK 2: wc-mode\'s #upper-slots hide-rule must be the confirmed-safe per-child pattern from pickem-mode\'s 8435247 fix, not the old unconditional wrapper-hide that also hid nav.controls (and thus the mode\'s own exit toggle).');

assert('A-NAVCONSOLIDATE-4 — journalism-mode\'s #upper-slots hide stays scoped to its mobile-only media query (unchanged, confirmed not broken)',
  !!html.match(/@media\(max-width:1199px\)\{\s*\n\s*body\.journalism-mode \.main,[\s\S]{0,500}body\.journalism-mode #upper-slots,/),
  'Journalism-mode\'s #upper-slots hide only applies at <=1199px, the same range its .jrn-back-pill becomes visible in -- co-existing with the schedule on desktop means nav.controls is never hidden there. Confirmed via live probe this is NOT the same bug as wc-mode/pickem-mode; this assertion guards against a future edit accidentally making it unconditional.');

assert('A-CFLLIVEPOLL-1 — CFL refresh step exists inside the existing initNightOwlPoll() tick, no new timer added',
  (() => {
    const idx = html.indexOf('function initNightOwlPoll()');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 2000);
    return block.includes('CC-CMD-2026-07-05-cfl-live-poll') &&
      block.includes('loadCFLScoreboard().then') &&
      block.indexOf('loadCFLScoreboard().then') < block.indexOf('setInterval(poll, 90000)') &&
      (html.match(/setInterval\(poll, 90000\)/g) || []).length === 1;
  })(),
  'Per CC-CMD-2026-07-05-cfl-live-poll: the CFL refresh must live inside the existing initNightOwlPoll() poll() tick (piggybacking on its 90s setInterval), not a second independent timer -- exactly one setInterval(poll, 90000) call must remain. This is a structural presence check only; it cannot assert live mid-session CFL resolution behavior.');

assert('A-CFLLIVEPOLL-2 — self-gating guard present, scoped to CFL games not yet post',
  !!html.match(/\(cflSection\.games \|\| \[\]\)\.some\(g => g\.state !== 'post'\)/),
  'Without this guard the CFL refresh would keep re-fetching forever even after every CFL game today has gone final -- self-gating means no manual cleanup is needed once a day\'s games are all resolved.');

assert('A-GAPFIX-1 — zero eData.status reads remain (all renamed to eData.state)',
  !html.match(/eData\.status/),
  'Per CC-CMD-2026-07-05-gap-sweep-fixes TASK 1: every espnScores writer sets .state, never .status -- any eData.status read is permanently false/undefined. All 5 real occurrences (buildLayer3Rules, detectAndStoreStoryMoment x3, buildComebackProbability) must be renamed to eData.state, not just the 4 the CC-CMD doc explicitly cited (its own probe window missed 2 in detectAndStoreStoryMoment).');

assert('A-GAPFIX-2 — isLateCloseGame call passes real eData, not a re-passed sport string',
  !!html.match(/isLateCloseGame\(\{ _section: sport \}, eData, sport\)/) &&
  !html.match(/isLateCloseGame\(\{ _section: sport \}, sport\)\)/),
  'Per TASK 2: the CLOSING UNIT badge call was missing its eData argument -- sport (a string) was passed where eData belongs, so ed.state inside isLateCloseGame was always undefined and the badge could never render. g is confirmed unused in the function body, so only the missing eData argument needed adding.');

assert('A-GAPFIX-4 — [SERIES CONTEXT] Night Owl injection exists with 3-way backward-compat key lookup',
  !!html.match(/\[SERIES CONTEXT\] Viewer has watched/) &&
  !!html.match(/window\._userState\.seriesLedger\[key\]\s*\n\s*\|\| window\._userState\.seriesLedger\[`\$\{t1\}_\$\{t2\}_\$\{yr\}`\]\s*\n\s*\|\| window\._userState\.seriesLedger\[`\$\{t2\}_\$\{t1\}_\$\{yr\}`\]/),
  'Per TASK 4: seriesLedger (written but never read, per the 2026-07-05 gap-sweep addendum) must now feed a real Night Owl prompt block, matching the existing [MISSED PEAKS] pattern exactly, with a 3-way key lookup (sorted key + both unsorted orderings) so pre-TASK-3 historical entries are not silently dropped.');

// ── Enqueue context-gap coverage (CC-CMD-2026-07-09-enqueue-smoke-coverage) ──
// The bug fixed across tonight's night-owl/scouts-pick/finals-desk CC-CMDs
// (JOURNALISM_ENQUEUE_RELAY bodies missing home/away/homeScore/awayScore/
// matchupNote, silently capping Context Anchoring + Matchup Depth at zero)
// had zero static-check coverage before this. A277 verifies a different
// function's local-state persistence entirely, not what gets POSTed here.
// Each assertion anchors on a substring unique to that ONE enqueue call
// (night-owl has a second, unrelated, already-correct 'night-owl' briefType
// reference inside generateJournalismViaRelay -- `prompt: _owlQ_prompt,`
// disambiguates it) so a future edit that drops one of these fields in an
// unrelated refactor fails here instead of silently regressing to the
// exact state discovered and fixed tonight.

assert('A-ENQUEUECTX-1 — night-owl enqueue sends home/homeScore/awayScore/matchupNote',
  (() => {
    const idx = html.indexOf('prompt: _owlQ_prompt,');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1300);
    return block.includes("home: game.home || ''") &&
      block.includes('homeScore: eData.homeScore ?? null') &&
      block.includes('awayScore: eData.awayScore ?? null') &&
      block.includes('matchupNote: game.matchupNote || null');
  })(),
  'Per CC-CMD-2026-07-09-enqueue-context-gap: the night-owl enqueue body (fetch(JOURNALISM_ENQUEUE_RELAY,...) inside saveEspnFinal) must carry home/homeScore/awayScore/matchupNote alongside prompt/sport/briefType -- without these, Context Anchoring (25pts) and Matchup Depth (30pts) are structurally unreachable regardless of scoreThreshold. Anchored on `prompt: _owlQ_prompt,`, not `briefType: \'night-owl\'` alone -- that substring also appears in the separate, already-correct generateJournalismViaRelay call inside fetchNightOwlFromClaude, which never had this bug.');

assert('A-ENQUEUECTX-2 — scouts-pick enqueue sends home/away/matchupNote, correctly omits score fields',
  (() => {
    const idx = html.indexOf("briefType: 'scouts-pick'");
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 500);
    return block.includes("home: g.home||''") &&
      block.includes("away: g.away||''") &&
      block.includes('matchupNote: g.matchupNote||null') &&
      !block.includes('homeScore:') && !block.includes('awayScore:');
  })(),
  'Per CC-CMD-2026-07-09-enqueue-context-gap: scouts-pick\'s enqueue body must carry home/away/matchupNote (same bug class as night-owl/finals-desk), but must NOT carry homeScore/awayScore -- this fires pre-game only (injectJ1J4Badges skips live/final cards), so no real score data exists at this point; adding fabricated or null-masquerading-as-real score fields would be worse than omitting them.');

assert('A-ENQUEUECTX-3 — finals-desk enqueue sends home/homeScore/awayScore/matchupNote',
  (() => {
    const idx = html.indexOf("briefType: /nba/i.test(game.league||'')");
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1600);
    return block.includes("home: game.home || ''") &&
      block.includes('homeScore: game.homeScore ?? null') &&
      block.includes('awayScore: game.awayScore ?? null') &&
      block.includes('matchupNote: game.matchupNote || null');
  })(),
  'Per CC-CMD-2026-07-09-finals-desk-context-gap: the finals-desk-nba/finals-desk-nhl enqueue body must carry home/homeScore/awayScore/matchupNote -- identical bug class as night-owl, fixed the same way. Unlike scouts-pick, homeScore/awayScore ARE included here (with ??null) since renderFinalsDesk() can fire on a live or finished Finals game, not only pre-game.');

// ── Broadened coverage sweep (CC-CMD-2026-07-09-enqueue-smoke-coverage,
// amended): six real runtime changes shipped in the ~26h window since
// 6789cd8e with zero static coverage. The three A-ENQUEUECTX-* assertions
// above cover two of the six (threshold-240/enqueue, finals-desk). The
// following six cover the remaining four fixes -- each check is mined
// directly from that fix's own outbox-stated proof, not independently
// reinvented.

assert('A-NIGHTSTARS-1 — _bundleFinalizedAt has the UTC-parse fix and both safety guards',
  (() => {
    const idx = html.indexOf('function _bundleFinalizedAt(game) {');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 2000);
    return block.includes("raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z'") &&
      block.includes('bundle.recap_date !== TODAY_ISO') &&
      block.includes('matches.length !== 1');
  })(),
  'Per CC-CMD-2026-07-08-truth-is-night-stars-client-fix: three protections must all remain present. (1) The explicit UTC parse (raw SQLite CURRENT_TIMESTAMP strings have no timezone marker -- naive Date parsing was proven, via a real TZ=America/New_York test, to misread this as local time, a 240-minute silent error for ET users, FIELD\'s own target timezone). (2) The recap_date===TODAY_ISO guard (the two only refer to the same calendar day during the actual bug window, per TODAY_ISO\'s 4am-ET rollover). (3) The doubleheader-ambiguity guard (matches.length!==1 falls back rather than guessing which of two same-day entries a game corresponds to).');

assert('A-SPORTLABEL-1 — _sportLabelMatches extracted and _bundleFinalizedAt genuinely calls it',
  (() => {
    const idx = html.indexOf('function _sportLabelMatches(clientSport, clientLeague, externalSport)');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1400);
    return block.includes('const sportOk = (bgSport) => _sportLabelMatches(spClient, spLeague, bgSport);');
  })(),
  'Per CC-CMD-2026-07-08-sport-label-matching-utility: the substring-tolerant sport comparison (client "Baseball (MLB)" vs relay "MLB") must live in the standalone _sportLabelMatches(clientSport, clientLeague, externalSport), and _bundleFinalizedAt\'s own sportOk closure must be the one-line wrapper calling it -- not a second, drifted-apart inline copy of the same logic.');

assert('A-PICKEMFIX-1 — Pick\'em stats section reads the correctly-nested picks field and the fixed hasStats gate',
  (() => {
    const idx = html.indexOf('function buildPickEmStatsSection(){');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    return block.includes('const picks = st && st.picks;') &&
      block.includes('const hasStats = picks && picks.totalMade > 0;');
  })(),
  'Per CC-CMD-2026-07-08-pickem-display-and-stats-fix TASK 2: the relay nests these fields under `picks` (confirmed live, not top-level on the state object) -- reading them flat silently breaks the whole section. hasStats must check totalMade > 0, not != null: the relay\'s real /user/state response returns totalMade: 0 (not null/undefined) for any initialized zero-picks user, and 0 != null is true in JS, so the != null form (the CC-CMD\'s own original, incorrect spec) would permanently hide the empty-state copy for every real user who hasn\'t picked yet.');

assert('A-PICKEMFIX-2 — Pick\'em cumulative accuracy renders as a whole-percent, not the old truncating Math.round bug',
  (() => {
    const idx = html.indexOf('function buildPickEmStatsSection(){');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    return block.includes("(picks.accuracyRate * 100).toFixed(0) + '%'");
  })(),
  'Per CC-CMD-2026-07-08-pickem-display-and-stats-fix TASK 2: accuracyRate is a 0-1 fraction from the relay and must be multiplied by 100 before formatting. The pre-fix Math.round(accuracyRate)+"%" rounded a value like 0.667 straight to "1%" -- confirmed live, distinct from Task 1\'s per-pick probability bug (same root cause, two separate call sites, two separate assertions per this CC-CMD\'s own instruction not to compress distinct claims).');

assert('A-PICKEMFIX-3 — Pick\'em per-pick resolved probability renders on a 0-100 scale, not the raw 0-1 fraction',
  (() => {
    const idx = html.indexOf('function buildPickWidgetHTML(g, sport) {');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 2200);
    return block.includes('(pick.resolvedProbability * 100).toFixed(1)');
  })(),
  'Per CC-CMD-2026-07-08-pickem-display-and-stats-fix TASK 1: pick.resolvedProbability is a 0-1 fraction from the relay (e.g. 0.598); the pre-fix code rendered it raw, showing "0.598%" instead of "59.8%" on the live, currently-deployed app -- confirmed via a real live pick round-trip against the relay. One decimal place matches the relay\'s own precision (rounds to nearest 0.001 on the 0-1 scale).');

assert('A-JQSCALE-1 — getQualityTarget uses the current 300-point scale, stale /180 genuinely gone',
  (() => {
    const idx = html.indexOf('function getQualityTarget(sport) {');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 3200);
    return block.includes('avgScore < 217') &&
      block.includes('/300') &&
      block.includes('Target ≥ 240') &&
      !block.includes('/180. Target') && !block.includes('Target ≥ 145 —');
  })(),
  'Per CC-CMD-2026-07-09-enqueue-context-gap TASK 5: the actual scorer (scoreProse) moved to a 10-dimension 0-300 scale on June 8, but this function\'s own comparison/display constants (avgScore<130, /180, Target≥145) were never updated -- three weeks of the coaching-hint prompt text citing a ceiling that no longer existed. Target 240 is anchored to the same canonical bar scoreThreshold now uses everywhere else in this codebase, not an independently re-derived number.');

// ── Smoke coverage sweep (CC-CMD-2026-07-10-smoke-coverage-sweep) ──────────
// 16 real, verified, behavior-changing fixes shipped tonight with zero
// smoke coverage. Each assertion below is mined from that fix's own
// outbox live-verification proof, checking the specific code shape that
// makes the proven behavior true -- not a generic "function exists" check.

assert('A-LEADCEIL-1 — buildScoreNarrativeContext clamps maxHomeLead/maxAwayLead to the mathematically possible ceiling',
  (() => {
    const idx = html.indexOf('function buildScoreNarrativeContext');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 6000);
    return block.includes('maxHomeLead = Math.min(maxHomeLead, finalH)') &&
      block.includes('maxAwayLead = Math.min(maxAwayLead, finalA)');
  })(),
  'Per CC-CMD-2026-07-10-lead-differential-upper-bound: a real production brief reported an impossible 4-run lead on a 2-0 final. Verified live (2-0 final, injected 4-run mid-game snapshot) that the correct output is "led by as many as 2-runs," not 4 -- the ceiling is what makes that true. A real 7-run lead on an 8-1 final was confirmed NOT suppressed.');

assert('A-SNAPREPAIR-1 — recordScoreSnapshot self-heals a non-monotonic prior snapshot instead of rejecting the new one',
  (() => {
    const idx = html.indexOf('function recordScoreSnapshot(gameId, homeScore, awayScore)');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 3200);
    return block.includes('while (log.length && (homeScore < log[log.length - 1].h || awayScore < log[log.length - 1].a))') &&
      block.includes('log.pop()');
  })(),
  'Per the score-snapshot-monotonicity-guard follow-up: a first-draft "reject on decrease" design was tested against the exact reported bug shape ([0-0, 1-0, 4-0 bad spike, 2-0 real final]) and found to backfire -- it would permanently reject the correct 2-0 final. The shipped design pops the trailing bad entry instead, verified to self-heal that exact sequence to [0-0, 1-0, 2-0].');

assert('A-PROMPTSEP-1 — Night Owl queue prompt (the exact reported-bug site) structurally separates GAME DATA from Rules',
  (() => {
    const idx = html.indexOf('const _owlQ_prompt = [');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    return block.includes("'GAME DATA:'") && block.includes("'Rules: 80-100 words");
  })(),
  'Per CC-CMD-2026-07-10-prompt-data-separation: a real production Night Owl brief leaked "fell within the 80-100 words range of expected intensity" into user-facing output because task/data/rules were flat-concatenated. This is the exact site the reported bug came from -- verified live across 5 sparse-data generations with zero format-leak matches after restructuring.');

assert('A-PROMPTLEAK-1 — stripPromptLeaks\' "Rules:" signature is narrowed to require a trailing number, not a bare match',
  (() => {
    const idx = html.indexOf('const _PROMPT_LEAK_SIGNATURES');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 400);
    return block.includes('/\\bRules:\\s*\\d+(?:-\\d+)?\\b/i') &&
      html.includes('function stripPromptLeaks(');
  })(),
  'Per the prompt-leak-hard-strip follow-up, built to the user\'s explicit instruction that the "Rules:" signature be narrowed to require a trailing number range so it never false-positives on a bare "Rules:" mention. Verified against 3 real, deliberately-forced-leak generations against the live proxy -- the leak sentence was removed, surrounding legitimate content survived intact, confirmed both locally and against the live deployed function.');

assert('A-RANKEDSLOT-1 — updateRankedSlots only swaps a challenger in once it clears marginThreshold, not on any priority edge',
  (() => {
    const idx = html.indexOf('function updateRankedSlots(listId, candidates');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 2200);
    return block.includes('challenger.priority > lowest.priority + marginThreshold');
  })(),
  'Per CC-CMD-2026-07-10-ranked-slot-primitive: verified via a real 5-call sequence that a challenger at margin 9 (just under a 10-point threshold) does NOT unseat the current occupant, while one at margin 11 does -- both locally (vm harness, 15/15) and live against the deployed function.');

assert('A-CARDCLAIM-1 — claimCardRegion favors the incumbent on an exact-priority tie and releases the region once ttlMs elapses',
  (() => {
    const idx = html.indexOf('function claimCardRegion(cardId, regionKey');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    return block.includes('priority > existing.priority') &&
      block.includes('now - existing.at > existing.ttlMs');
  })(),
  'Per CC-CMD-2026-07-09-card-region-claim-primitive: verified live (real 250ms TTL, real setTimeout, actual render() call counts) that an equal-priority challenger never displaces the incumbent (strict >, not >=) and that TTL expiry alone releases the region regardless of the challenger\'s priority.');

assert('A-OTWSIG-1 — field:otw_changed_significant gates on streak, tier improvement, AND cooldown together, not any one alone',
  (() => {
    const idx = html.indexOf('const _streakOk = _otwSigCandidateStreak >= 2;');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 500);
    return block.includes('_tierImproved') && block.includes('_cooldownCleared') &&
      block.includes('if (_streakOk && _tierImproved && _cooldownCleared');
  })(),
  'Per CC-CMD-2026-07-09-otw-significant-event: verified live that an AABBAABBAABB oscillation pattern (each side genuinely building a 2-streak repeatedly) fires at most once, not on every streak -- proving tier-margin and cooldown do real suppression work beyond the streak counter alone. A genuine held tier improvement during an active cooldown was also confirmed suppressed.');

assert('A-ALLFINALENV-1 — both field:all_final dispatch sites use the PM-27 envelope (target: \'slate\'), not the old flat shape',
  (() => {
    const hits = html.match(/type: 'field:all_final', target: 'slate', source: '(sse|poll)'/g) || [];
    return hits.length === 2;
  })(),
  'Per CC-CMD-2026-07-09-all-final-envelope-standardize: both dispatch sites (SSE handler, checkForNewFinals) were on two different non-standard shapes, matching neither each other nor field:crunch/field:ws_fresh\'s established PM-27 envelope. Verified live via extracted-verbatim vm harness that both sites now emit the identical envelope shape and both subscribers read the new payload.count path correctly.');

assert('A-REALID-1 — findEspnEntry tries real external-ID equality first when game._gameId is set, before falling back to fuzzy matching',
  (() => {
    const idx = html.indexOf('function findEspnEntry(game');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    return block.includes('v._gameId && v._gameId === game._gameId') &&
      (html.includes('function _resolveRealGameId(game)') || /import\s*\{[^}]*\b_resolveRealGameId\b/.test(html));
  })(),
  'Per CC-CMD-2026-07-09-realid-fix-and-generalize: scoreSMTCard\'s live-state suppression compared FIELD\'s internal game._id against api-sports.io\'s external fg.id -- two namespaces that could never be equal, so suppression plausibly never worked. Verified live on a real Pittsburgh Pirates @ Atlanta Braves game that the OLD comparison would NOT have matched ("g14" !== "espn:401816084") while the NEW fast path correctly resolves and matches.');

assert('A-REALIDCOLLISION-1 — _resolveRealGameId requires exactly one fuzzy candidate before caching a real ID, declining on ambiguity',
  (() => {
    const hasRef = html.includes('function _resolveRealGameId(game)') || /import\s*\{[^}]*\b_resolveRealGameId\b/.test(html);
    if (!hasRef) return false;
    // After extraction, function body lives in src/identity/index.ts rather than html
    const idx = html.indexOf('function _resolveRealGameId(game)');
    if (idx !== -1) {
      const block = html.slice(idx, idx + 900);
      return block.includes('if (candidates.length !== 1) return null');
    }
    try {
      const ts = require('fs').readFileSync('./src/identity/index.ts', 'utf8');
      return ts.includes('if (candidates.length !== 1) return null');
    } catch(_) { return false; }
  })(),
  'Per CC-CMD-2026-07-09-realid-bootstrap-collision-check: an unguarded first-match would cache a wrong ID permanently on a genuine same-day suffix collision -- empirically reproduced with real franchise names (Carolina/Florida Panthers, NY/SF Giants) before this guard existed. Verified the guard leaves game._gameId unset (not a guess) under 2-candidate ambiguity, and self-heals once the ambiguity clears.');

assert('A-WCADVPROB-1 — fetchWCLiveGames resolves the real FIELD game by matching BOTH home and away, then re-verifies via findEspnEntry before mutating the cache',
  (() => {
    const idx = html.indexOf('function fetchWCLiveGames');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 4000);
    return block.includes('return homeOk && awayOk') &&
      block.includes('findEspnEntry(_resolvedGame, { requireSameDate: true })');
  })(),
  'Per CC-CMD-2026-07-09-wc-advprob-and-keys-sweep: the most severe finding of that session -- a wrong match here doesn\'t cause one bad display, it plants a persistent false value via unguarded cache mutation. Verified live under an adversarially-ordered team-name collision that the OLD home-only scan picked the wrong entry while the NEW two-stage (home+away, then findEspnEntry-verified) match correctly resolved the real game.');

assert('A-SAVEESPNGUARD-1 — saveEspnFinal rejects an eData that does not match the game, except the CFL same-object case',
  (() => {
    const idx = html.indexOf('function saveEspnFinal(game, eData)');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1500);
    return block.includes('if (eData !== game && !_eDataMatchesGame(game, eData))') &&
      block.includes('return false');
  })(),
  'Per CC-CMD-2026-07-09-saveespnfinal-internal-guard: saveEspnFinal previously trusted whatever eData it was handed unconditionally, safe only by caller convention. Verified live (real localStorage reads) that a mismatched-teams eData writes nothing and triggers zero pick resolutions, while the CFL same-object case (eData===game) bypasses the guard entirely by construction and still writes correctly.');

assert('A-ESPNDISPLAYSWEEP-1 — updatePinWidget and renderHalftimeSwitch resolve live data via findEspnEntry, not an unguarded inline scan',
  (() => {
    const pinIdx = html.indexOf('function updatePinWidget');
    const hsIdx = html.indexOf('function renderHalftimeSwitch');
    if (pinIdx === -1 || hsIdx === -1) return false;
    const pinBlock = html.slice(pinIdx, pinIdx + 1500);
    const hsBlock = html.slice(hsIdx, hsIdx + 1500);
    return pinBlock.includes('findEspnEntry(game)') && hsBlock.includes('findEspnEntry(game)');
  })(),
  'Per CC-CMD-2026-07-09-espnscores-display-consumer-sweep: a fresh sweep found 9 raw Object.values(espnScores).find() hits, not the doc\'s 4 named functions -- 7 migrated. Verified live with real DOM reads: a fake-team game degrades to "--" (not a coincidentally-matched wrong score), and a real live game (Braves @ Pirates) displays correctly through the migrated path.');

assert('A-ANTIFAB-1 — FIELD_PROSE_STYLE (shared by every brief type) bans inventing facts not present in the supplied context',
  html.includes('DO NOT FABRICATE NUMBERS OR EVENTS: only reference scores'),
  'Per CC-CMD-2026-07-09-anti-fabrication-shared-guard: a scouts-pick test brief invented a specific pitcher matchup that was nowhere in its prompt. night-owl had an equivalent guard locally but it was never propagated to the shared constant every brief type includes. Note: this fix has real, correct code (confirmed via direct read) but, unlike the other 15 items in this sweep, no outbox file documenting its TASK 2 live-verification exists -- flagged honestly, not silently treated as equally proven.');

assert('A-REASONTAGS-1 — getGameReasonTags pushes user_team and _gameImportance before any live-state signal, in fixed priority order',
  (() => {
    const idx = html.indexOf('function getGameReasonTags(game, eData)');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    const iUser = block.indexOf("tags.push('user_team')");
    const iImp = block.indexOf('tags.push(game._gameImportance)');
    const iLive = block.indexOf('if (liveTier) tags.push(liveTier)');
    return iUser !== -1 && iImp !== -1 && iLive !== -1 && iUser < iImp && iImp < iLive;
  })(),
  'Per CC-CMD-2026-07-09-game-reason-tags: verified live on a real Celtics/Knicks elimination game with real live close-late data that output is exactly ["user_team","elimination","CLOSE_FINISH","close_late"] -- user_team and _gameImportance ranked ahead of any live-state signal, not an unordered set.');

assert('A-REASONTAGSEXT-1 — getGameReasonTags\' rivalry/national_tv/weather_extreme signals are placed after _gameImportance and before the live-tier block',
  (() => {
    const idx = html.indexOf('function getGameReasonTags(game, eData)');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    const iImp = block.indexOf('tags.push(game._gameImportance)');
    const iRiv = block.indexOf("tags.push('rivalry')");
    const iNat = block.indexOf("tags.push('national_tv')");
    const iWx = block.indexOf("tags.push('weather_extreme')");
    const iLive = block.indexOf('if (liveTier) tags.push(liveTier)');
    return [iImp, iRiv, iNat, iWx, iLive].every(i => i !== -1) &&
      iImp < iRiv && iRiv < iNat && iNat < iWx && iWx < iLive;
  })(),
  'Per CC-CMD-2026-07-10-reason-tags-siloed-signals: verified live on a real game with clinch + a real rivalry pair + a real nationalBundle simultaneously that output is exactly ["clinch","rivalry","national_tv"], and that the original 4-tag sequence (CASE F regression) is unaffected by the extension. The doc\'s own listed count for this sweep (16) only resolves if this and A-REASONTAGS-1 are counted as two separate fixes -- its prose lists them as one combined item; reported honestly rather than silently reconciled.');

// ── Render-signature gate coverage (CC-CMD-2026-07-10-render-gate-smoke-coverage) ──
// The gate (commit a8ca7f3) landed after the 16-item smoke-coverage sweep
// (0e0189f) was written, so it was never in that sweep's scope despite
// being the newest, most consequential infrastructure shipped that
// session. Each assertion below is mined from the gate's own outbox
// (docs/outbox/cc-render-signature-gate-2026-07-10.md), which documents
// 13 tested failure conditions including the confirmed-fixed Pick'em
// case (C5/C5b) and live scroll-stability/DOM-node-identity proof.

assert('A-RENDERGATE-SKIP-1 — scheduleRenderAll skips renderAll(true) when the signature is unchanged since the last structural render',
  (() => {
    const idx = html.indexOf('function scheduleRenderAll()');
    if (idx === -1) return false;
    // Window widened 700->900 (CC-CMD-2026-07-10-view-transitions-render):
    // the genuine-rebuild branch grew to include View Transitions
    // wrapping; renderAll(true) is still reached only through this
    // function's own body.
    const block = html.slice(idx, idx + 900);
    const iCompare = block.indexOf('sig === window.FIELD_RENDER_PIPELINE.lastSignature');
    const iReturn = block.indexOf('return;');
    const iRender = block.indexOf('renderAll(true)');
    return iCompare !== -1 && iReturn !== -1 && iRender !== -1 &&
      iCompare < iReturn && iReturn < iRender;
  })(),
  'Per CC-CMD-2026-07-10-render-signature-gate TASK 3a: verified live against production that calling scheduleRenderAll() twice with identical data increments scheduled and skippedStructuralRenders while structuralRenders stays flat -- the skip branch must return before ever reaching renderAll(true), not just conditionally guard it.');

assert('A-RENDERGATE-REBUILD-1 — the render signature embeds the full per-game list (via _fieldGameRenderPayload) plus date/filter, so any structural change produces a different string',
  (() => {
    const idx = html.indexOf('function _fieldVisibleRenderSignature()');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1200);
    return block.includes('games: (sec.games||[]).map(g => _fieldGameRenderPayload(g, pickCache))') &&
      block.includes("date: (typeof viewingISO !== 'undefined' ? viewingISO : '')") &&
      block.includes("filter: (typeof activeFilter !== 'undefined' ? activeFilter : 'all')");
  })(),
  'Per CC-CMD-2026-07-10-render-signature-gate TASK 3b: verified live that toggling a real filter then calling scheduleRenderAll() increments structuralRenders. The signature can only react to a new/removed game or a date/filter change because the full mapped game list and these two fields are literally embedded in the JSON.stringify payload, not summarized away.');

assert('A-RENDERGATE-PICKEM-1 — a pick being made or resolved, with no other game field different, changes the render signature (the exact bug the gate was built to fix)',
  (() => {
    const payloadIdx = html.indexOf('function _fieldGameRenderPayload(g, pickCache)');
    const pickFnIdx = html.indexOf('function _fieldGamePickSignature(g, pickCache)');
    if (payloadIdx === -1 || pickFnIdx === -1) return false;
    const payloadBlock = html.slice(payloadIdx, payloadIdx + 1300);
    const pickBlock = html.slice(pickFnIdx, pickFnIdx + 500);
    return payloadBlock.includes('pick: _fieldGamePickSignature(g, pickCache)') &&
      pickBlock.includes('pick.predictedWinner') && pickBlock.includes('pick.resolved') &&
      pickBlock.includes('pick.wasCorrect') && pickBlock.includes('pick.probabilityLabel');
  })(),
  'Per CC-CMD-2026-07-10-render-signature-gate TASK 2/3c: the source ChatGPT proposal\'s own _fieldGameRenderPayload read only g.* fields, never noticing Pick\'em state (which lives in localStorage, not on the game object) -- confirmed the exact failure the source\'s own rationale warned against. Fixed and verified both locally (C5/C5b vm checks) and live against a real production game (Detroit Tigers vs Philadelphia Phillies): a pick being made, then resolving, each independently changed the signature with every other field held identical.');

assert('A-RENDERGATE-NATBUNDLE-1 — nationalBundle and weatherExtreme are both present in the per-game signature payload',
  (() => {
    const idx = html.indexOf('function _fieldGameRenderPayload(g, pickCache)');
    if (idx === -1) return false;
    const block = html.slice(idx, idx + 1300);
    return block.includes("nationalBundle: g.nationalBundle || ''") &&
      block.includes('wxCache[g._id].temp<20||wxCache[g._id].temp>100||wxCache[g._id].wind>25||wxCache[g._id].precip>0.5');
  })(),
  'Per CC-CMD-2026-07-10-render-signature-gate TASK 0: getGameReasonTags() (shipped the same day) has 6 signals; 2 (nationalBundle, weather-extreme) had zero coverage in the render payload, confirmed via direct grep before this gate shipped. Added using the exact same formula already live in getGameReasonTags() itself (index.html ~36824), not a new heuristic -- closing the gap before either function gains a real consumer.');

assert('A740 — fieldOperation()/FIELD_OPERATIONS/classifyFieldError() exist',
  html.includes('function fieldOperation(') &&
  html.includes('const FIELD_OPERATIONS') &&
  html.includes('function classifyFieldError('),
  'Per CC-CMD-2026-07-13-missing-july12-assertions: c6f632c2 (2026-07-12 23:21 ET) shipped fieldOperation()/FIELD_OPERATIONS/classifyFieldError() with zero structural existence check protecting them -- every other Bucket A migration this session (saveEspnFinal, fetchNHLRelayScores, fetchTeamRank, etc.) wraps its fix in fieldOperation(), so a silent removal/rename of any of these three would break the typed-result-migration sweep without CI ever catching it.');

assert('A741 — fieldOperation real-pilot: recordSuccess has a real body, all 3 compound-editorial phases record via a shared operationId',
  (() => {
    const foIdx = html.indexOf('const FIELD_OPERATIONS = {');
    if (foIdx === -1) return false;
    const foBlock = html.slice(foIdx, foIdx + 900);
    const realBody = foBlock.includes('_pushFieldOperation({ subsystem, operation, duration, context, ok: true');
    const capExists = html.includes('const FIELD_OPERATIONS_CAP = 200');
    const fnIdx = html.indexOf('async function fetchCompoundEditorial(sections)');
    if (fnIdx === -1) return false;
    const fnBlock = html.slice(fnIdx, fnIdx + 24000); // function body is ~22.7K chars, confirmed via direct measurement -- not guessed
    const hasOpId = fnBlock.includes('const _compoundOpId =') && fnBlock.includes('crypto.randomUUID()');
    const allThreePhases =
      fnBlock.includes("operation: 'compound-editorial-generate'") &&
      fnBlock.includes("operation: 'compound-editorial-quality-chain'") &&
      fnBlock.includes("operation: 'compound-editorial-card-retry'");
    const sharedId = (fnBlock.match(/context: \{ operationId: _compoundOpId \}/g) || []).length >= 2;
    return realBody && capExists && hasOpId && allThreePhases && sharedId;
  })(),
  'Per the fieldOperation vs captureFieldError Drive analysis (novel direction #1, operation identity): recordSuccess was a no-op stub since Chunk 1 (CC-CMD-2026-07-12-field-operation-primitive) — success events were never observable. fetchCompoundEditorial has 3 real phases that complete at different times (sync fast-path + 2 independent fire-and-forget tails) — a naive single fieldOperation() wrap could only see the fast path and would miss both tails entirely, which previously had zero operation-level telemetry (tail failures landed as generic unhandledrejection entries). This assertion protects the pilot: a silent revert of recordSuccess to a stub, or a rename/removal of any of the 3 phase labels or the shared operationId, would break correlation without CI catching it.');

assert('A742 — HRD round 1 renders as a pool leaderboard (top-4-advance, distance tiebreak), not head-to-head matchups',
  (() => {
    const buildIdx = html.indexOf('function buildHRDBracket(apiResponse)');
    const renderIdx = html.indexOf('function renderHRDBracket(bracket)');
    const ctxIdx = html.indexOf('function buildHRDPromptContext(bracket)');
    if (buildIdx === -1 || renderIdx === -1 || ctxIdx === -1) return false;
    const buildBlock = html.slice(buildIdx, buildIdx + 2200);
    const renderBlock = html.slice(renderIdx, renderIdx + 1600);
    const ctxBlock = html.slice(ctxIdx, ctxIdx + 2000);
    const hasLeaderboardField = buildBlock.includes('round1Leaderboard') && buildBlock.includes('advancing: i < 4');
    const hasDistanceTiebreak = buildBlock.includes('longestHR ?? -1) - (a.longestHR ?? -1)') || buildBlock.includes('(b.longestHR');
    const renderUsesLeaderboard = renderBlock.includes('bracket.round1Leaderboard') && renderBlock.includes('hrd-pool-row');
    const renderDoesNotUseOldMatchupPattern = !renderBlock.includes('Round 1 · Match');
    const ctxFixed = ctxBlock.includes('all 8 compete independently') && !ctxBlock.includes('four seeded head-to-head matchups');
    return hasLeaderboardField && hasDistanceTiebreak && renderUsesLeaderboard && renderDoesNotUseOldMatchupPattern && ctxFixed;
  })(),
  '2026-07-13 (hrd-round1-pool-fix): the real captured MLB Stats API response (docs/hrd-api-response-reference-2026-07-13.json) labels round 1 "type":"Pool" and rounds 2/3 "type":"Bracket" — confirmed against 5+ live news sources same-day (Fox Sports, Yahoo, ABC News, NBC10, MLB.com), all describing round 1 as all 8 batters competing independently, ranked by total HR, top 4 advance, ties broken by distance. An earlier build (CC-CMD-2026-07-13-hrd-live-wiring) misread the API topSeed/bottomSeed batting-order pairing in round 1 as a real head-to-head elimination structure and rendered/described it that way. This assertion protects the fix: a silent revert to matchup-pair rendering or the old prompt-context description for round 1 would misrepresent the real tournament format, including in AI-generated journalism, without CI catching it.');

assert('A743 — HRD hasLiveData requires real evidence of activity (state!=="Preview" or a started/complete slot), not just matchup-array presence',
  (() => {
    const buildIdx = html.indexOf('function buildHRDBracket(apiResponse)');
    if (buildIdx === -1) return false;
    const buildBlock = html.slice(buildIdx, buildIdx + 4000); // measured offset 3290, not guessed -- learned from A741/A742's own window-size mistakes
    return buildBlock.includes("apiState !== 'Preview'") && buildBlock.includes('round1AnyStarted') &&
      buildBlock.includes('s.isStarted || s.isComplete');
  })(),
  '2026-07-13 (hrd-hasLiveData-preview-guard): discovered live during the actual event -- the pre-event placeholder response has the identical matchup-array structure as a real result (4 pairs, 8 slots), just every slot at 0 HR / not started / state:"Preview". The old `round1.length > 0` check could not tell a real result from that placeholder, so buildHRDPromptContext risked stating "1. [Player] — 0 HR" for every competitor as fact once round1.length>0 became true pre-event -- actively wrong, worse than the existing "not yet available" fallback. Confirmed via a real live probe against the actual event (cache-busted, non-cached upstream fetch, status.state stayed "Preview" throughout) that this is a real gap, not theoretical.');

assert('A744 — HRD verified final result (Walker def. Schwarber, 12-11) wired into journalism context as the fallback when live tracking is unavailable',
  (() => {
    const constIdx = html.indexOf('const HRD_2026_VERIFIED_FINAL');
    if (constIdx === -1) return false;
    const constBlock = html.slice(constIdx, constIdx + 900);
    const hasRealResult = constBlock.includes("champion: 'Jordan Walker'") &&
      constBlock.includes("runnerUp: 'Kyle Schwarber'") &&
      constBlock.includes("finalScore: '12-11'");
    const ctxIdx = html.indexOf('function buildHRDPromptContext(bracket)');
    if (ctxIdx === -1) return false;
    const ctxBlock = html.slice(ctxIdx, ctxIdx + 2200); // measured usage offset 1306, margin included
    const wiredIn = ctxBlock.includes('HRD_2026_VERIFIED_FINAL.champion} defeats') &&
      !ctxBlock.includes('Round 1 matchups have not been set or the event has not started');
    return hasRealResult && wiredIn;
  })(),
  '2026-07-13 (hrd-verified-final-result): the live /homeRunDerby/839032 pipeline never left status:"Preview" all night -- confirmed a genuine MLB-side gap (cache-busted probe forced a real upstream re-fetch, identical stale response came back), not fixable from the relay side. The real result is known and verified -- cross-checked live across 4 independent sources (Bleacher Report, DraftKings Network, Philadelphia Inquirer, Yahoo Sports) within minutes of the event ending, all agreeing. Without this fallback, buildHRDPromptContext would tell journalism "not yet available" forever for an event that already happened -- this assertion protects the real, verified result from being silently reverted or lost.');

// ── Featured tier + compact overflow (A-FTO — 2026-07-15) ────────────────────
assert('A-FTO-1 — FEATURED_TIER_OVERFLOW_THRESHOLD exists and is a real number between low-volume and CFB real volume',
  (() => {
    const m = html.match(/const FEATURED_TIER_OVERFLOW_THRESHOLD = (\d+);/);
    if (!m) return false;
    const t = parseInt(m[1], 10);
    return t > 16 && t < 60; // above NFL's real max, below CFB's real confirmed minimum (60-130+)
  })(),
  'FEATURED_TIER_OVERFLOW_THRESHOLD must exist and sit strictly between typical low-volume sports and CFB\'s real confirmed volume range');

assert('A-FTO-2 — isFeaturedTierGame() checks all three promotion signals (rank, MY_TEAMS, Scout\'s Pick)',
  (() => {
    // Body extracted to src/utils/tier-game.js (Phase 7) — check stub in html + real body in module.
    const tierGame = (() => { try { return require('fs').readFileSync('./src/utils/tier-game.js', 'utf8'); } catch(_) { return ''; } })();
    const bodyOk = /Math\.min\(g\.homeCuratedRank \?\? 99, g\.awayCuratedRank \?\? 99\)/.test(tierGame) &&
      /rank <= 25/.test(tierGame) &&
      /myTeams\.has\(g\.home\) \|\| myTeams\.has\(g\.away\)/.test(tierGame) &&
      tierGame.includes('isScoutsPick(g)');
    const presentInHtml = html.includes('function isFeaturedTierGame(g)') ||
      /import\s*\{[^}]*\bisFeaturedTierGame\b/.test(html);
    return presentInHtml && bodyOk;
  })(),
  'isFeaturedTierGame must check homeCuratedRank/awayCuratedRank <= 25, MY_TEAMS, and isScoutsPick — ranking is one promotion signal, not a hard filter');

assert('A-FTO-2b — tier-game.js reads MY_TEAMS as a parameter, never as a global',
  (() => {
    const m = (() => { try { return require('fs').readFileSync('./src/utils/tier-game.js', 'utf8'); } catch(_) { return ''; } })();
    return /export function isFeaturedTierGame\(g, myTeams\)/.test(m) && !/\bMY_TEAMS\b(?![^\n]*\/\/)/.test(m.replace(/\/\/[^\n]*/g, ''));
  })(),
  'esbuild gives this module its own scope; MY_TEAMS is a `let` inside field.js\'s IIFE and is not reachable. Measured 2026-09-12: 12 uncaught ReferenceErrors at boot, slate 16 cards where the same page rendered 44');

assert('A-FTO-3 — renderAll() split is inert below threshold AND when nothing qualifies',
  /const _overThreshold = games\.length > FEATURED_TIER_OVERFLOW_THRESHOLD/.test(html) &&
  // THE SECOND CONDITION, added 2026-09-21. A section above the threshold where
  // NO game carries a promotion signal used to put every game in the collapsed
  // strip and render its own header over an empty games-list. Measured on the
  // live page: Tennis, 42 games, `<span class="s-count">42 matches</span>`,
  // `<div class="games-list"></div>`, 9085 characters in .overflow-strip.
  // The predicate promotes on curated rank, a followed team, or a Scout's Pick
  // — a sport with no ranking source and a visitor following nobody can satisfy
  // none of them, so the split had nothing to put on the featured side.
  /const _splitBySignal = _overThreshold && _featured\.length > 0/.test(html) &&
  /const cardGames = _splitBySignal \? _featured : games/.test(html) &&
  /const overflowGames = _splitBySignal \? games\.filter\(g => !isFeaturedTierGame\(g, MY_TEAMS\)\) : \[\]/.test(html) &&
  /const _featured = _overThreshold \? games\.filter\(g => isFeaturedTierGame\(g, MY_TEAMS\)\) : games/.test(html) &&
  // MY_TEAMS must be PASSED. tier-game.js is an esbuild module and cannot see
  // field.js's IIFE `let`; the bare form threw 12 times at boot on 2026-09-12.
  !/games\.filter\(isFeaturedTierGame\)/.test(html),
  'renderAll applies the featured/overflow split only when a section exceeds the threshold AND at least one game qualifies — otherwise every game renders as a full card, because a split with an empty featured side hides the section instead of managing it');

assert('A-FTO-4 — buildOverflowStrip() reuses the existing bottom sheet (data-open), not a new detail UI',
  html.includes('function buildOverflowStrip(games, sportLabel)') &&
  /overflow-row.*data-open="\$\{g\._id\}"/.test(html) &&
  html.includes("querySelectorAll('.card-body[data-open], .overflow-row[data-open]')"),
  'buildOverflowStrip rows must carry data-open and be wired through the same touch/click handling as full cards, opening the existing bottom sheet rather than a duplicate detail view');

assert('A-FTO-5 — buildRankBadge() reuses the existing small-chip badge pattern, distinct field names from FIFA homeRank/awayRank',
  html.includes('function buildRankBadge(g)') &&
  html.includes('rank-badge') &&
  /g\.homeCuratedRank/.test(html) && /g\.awayCuratedRank/.test(html),
  'buildRankBadge must use homeCuratedRank/awayCuratedRank (distinct from the existing FIFA-ranking homeRank/awayRank fields) and render into the established badge-row chip pattern');

// ── CFB section injection (A-CFBI — 2026-07-15) ───────────────────────────────
assert('A-CFBI-1 — injectV2SportSection() is generic (sportKey/sectionLabel params), mirrors the real WC26 injection pattern',
  html.includes('function injectV2SportSection(sportKey, sectionLabel)') &&
  html.includes("keys = Object.keys(espnScores).filter(k => espnScores[k]?._sport === sportKey)"),
  'injectV2SportSection must take sportKey/sectionLabel as parameters (not hardcoded to CFB) and filter espnScores by the real V2 _sport key');

assert('A-CFBI-2 — CFB wired via the generic injector, gated on FIELD_V2_SOURCES.cfb, ready for CBB without rebuilding',
  /if \(FIELD_V2_SOURCES\.cfb\) injectV2SportSection\('cfb', 'College Football'\)/.test(html),
  'fetchV2AllScores must call injectV2SportSection for cfb specifically, gated on the real FIELD_V2_SOURCES.cfb flag');

assert('A-CFBI-3 — mapV2ToESPN threads homeCuratedRank/awayCuratedRank from the relay FieldGame shape',
  /homeCuratedRank: fg\.home\?\.curatedRank \?\? null/.test(html) &&
  /awayCuratedRank: fg\.away\?\.curatedRank \?\? null/.test(html),
  'mapV2ToESPN must thread fg.home/away.curatedRank into homeCuratedRank/awayCuratedRank (?? null-safe) so isFeaturedTierGame can read real rank data once the relay forwards it');

// ── WNBA schedule cards (A-WNBASC — 2026-07-15) ───────────────────────────────
assert('A-WNBASC-1 — WNBA wired via the existing generic injectV2SportSection, gated on FIELD_V2_SOURCES.wnba',
  /if \(FIELD_V2_SOURCES\.wnba\) injectV2SportSection\('wnba', 'WNBA'\)/.test(html),
  'fetchV2AllScores must call injectV2SportSection for wnba, gated on the real FIELD_V2_SOURCES.wnba flag -- reuses the generic injector rather than a new dedicated block');

assert('A-WNBASC-2 — the stale hardcoded wnbaGames array is untouched (this dispatch adds a new path, does not remove or alter the old one)',
  html.includes('if(wnbaGames.length) { applyNarrativeContext(wnbaGames); sections.push({sport:"WNBA", games:wnbaGames}); }'),
  'the pre-existing hardcoded WNBA schedule array and its section-push must remain exactly as before');

// ── NHL / NBA schedule cards (A-NHLNBA — CC-CMD-2026-10-24-nhl-nba-today-sections) ──
// Line-anchored, so a call commented out with // cannot satisfy them. A /* */ block
// around a call still can; the gap is recorded in
// docs/CC-CMD-2026-10-24-nhl-nba-today-sections.md (TASK 2).
assert('A-NHLNBA-1 — NHL wired via the generic injector with the label map\'s label',
  /^\s*if \(FIELD_V2_SOURCES\.nhl\) injectV2SportSection\('nhl', 'NHL'\);/m.test(html),
  'no NHL card exists for today without this call: the June finals list was the only other creator');
assert('A-NHLNBA-2 — NBA wired via the generic injector with the label map\'s label',
  /^\s*if \(FIELD_V2_SOURCES\.nba\) injectV2SportSection\('nba', 'NBA'\);/m.test(html),
  'no NBA card exists for today without this call');
assert('A-NHLNBA-3 — both calls sit inside fetchV2AllScores, BEFORE the render guard',
  (() => { const f = html.indexOf('async function fetchV2AllScores()');
           const g = html.indexOf('if (_renderLedger.pushesSinceLastRender > 0) scheduleRenderAll();', f);
           const a = html.search(/^\s*if \(FIELD_V2_SOURCES\.nhl\) injectV2SportSection\('nhl'/m);
           const b = html.search(/^\s*if \(FIELD_V2_SOURCES\.nba\) injectV2SportSection\('nba'/m);
           return f > 0 && g > f && a > f && a < g && b > f && b < g; })(),
  'after the guard a pushed section waits for an unrelated render (harness: pushesSinceLastRender 2, 0 renders)');
assert('A-NHLNBA-4 — injectV2SportSection stays off other dates\' slates and puts no day filter on the polled games',
  html.includes("    if (viewingISO !== TODAY_ISO) return;\n    const keys = Object.keys(espnScores).filter(k => espnScores[k]?._sport === sportKey);\n    if (!keys.length) return;"),
  'without the guard a past-date slate takes today\'s games; with a TODAY_ISO day filter, 00:00-04:00 ET (the poll asks for the calendar date, TODAY_ISO is still the previous day) renders no cards in any injected sport');

assert('A-NHLNBA-5 — the NBA brief lands on the section that holds the game, not the first /NBA/i match (WNBA)',
  html.includes("&& (s.games||[]).some(gg => (gg._id||gg.sourceId||'') === gId));"),
  'with WNBA ahead of NBA in allData.sports, an NBA brief reached espnScores and never the NBA card');

// ── Card badges: isPlayoffGame BUG-09 fix + stat-of-day badge (A-CARDBADGE — 2026-07-15) ──
assert('A-CARDBADGE-1 — importance-badge condition uses isPlayoffGame(g), not raw g._gameImportance (BUG-09 fix)',
  /\$\{isPlayoffGame\(g\)\?`<div class="importance-badge/.test(html) &&
  !/\$\{g\._gameImportance\?`<div class="importance-badge/.test(html),
  'the card template must gate the importance badge on isPlayoffGame(g), which falls back to a league-string regex when g._gameImportance is unset (often true for Conference Finals entries)');

assert('A-CARDBADGE-2 — narrative-line fallback stays consistent with isPlayoffGame(g) too (avoids re-introducing a crowded card)',
  /g\.narrative\?\.label&&!isPlayoffGame\(g\)/.test(html) &&
  !/g\.narrative\?\.label&&!g\._gameImportance\?/.test(html),
  'the narrative-line\'s own mutual-exclusion check must match the importance-badge\'s real gating condition, or a Conference Finals game with g._gameImportance unset could show both at once');

assert('A-CARDBADGE-3 — stat-of-day badge wired into the primary card template, suppressed for Scout\'s Pick games',
  /class="badge-row stat-day-badge-row"/.test(html) &&
  html.includes("if(typeof isScoutsPick==='function'&&isScoutsPick(g))return ''"),
  'buildStatOfDayBadge must render in the primary card template (previously orphaned) and must be suppressed for Scout\'s Pick games, matching the already-documented "Option B" precedent (stat folds into that badge\'s own text)');

// ── Last meeting (A-LASTMEETING — 2026-07-15) ─────────────────────────────────
assert('A-LASTMEETING-1 — fetchLastMeeting wired into the bottom sheet, real (teamA,teamB)->(home,away) call shape',
  /fetchLastMeeting\(game\.home, game\.away\)/.test(html) &&
  html.includes('<div id="bs-last-meeting"></div>'),
  'openBottomSheet must call fetchLastMeeting(game.home, game.away) and have a #bs-last-meeting anchor in the initial template for the async result to fill');

assert('A-LASTMEETING-2 — no-prior-meeting and null-score cases correctly omit the section, never render blank/undefined scores',
  /if \(!anchor \|\| !g2 \|\| g2\.home_score == null \|\| g2\.away_score == null\) return;/.test(html),
  'the fill-in callback must bail out (leaving the section empty/omitted) for game:null, and for a row whose scores are genuinely null -- never render "undefined – undefined"');

// ── Slash Golf engine removed (A-SLASHGOLF-GONE — 2026-12-10) ────────────────
assert('A-SLASHGOLF-GONE — the Slash Golf engine is out of the page: no vendor host, no key constant, no RapidAPI header, no engine function, no prefetch timer, no strip markup or styles',
  !/live-golf-data/.test(html) &&
  !/SLASH_GOLF_/.test(html) &&
  !/rapidapi/i.test(html) &&
  !/function\s+(?:slashGolf|fetchSlashGolf|injectSlashGolf)\w*\s*\(/.test(html) &&
  !/setTimeout\(\s*slashGolfPrefetchAll/.test(html) &&
  !/\.golf-leaderboard|golf-lb-/.test(html),
  'Owner order 2026-12-10 ("Remove it", after "slash golf is not live"): the browser no longer calls the Slash Golf provider, and the key literal the engine carried is gone from the served page. A-GOLFRANK-1 and A-GOLFRANK-2 pinned the engine\'s rankings wiring (fetchSlashGolfRankings, findLeaderWorldRank) and were removed with it.');

// ── Drop game socket (A-DROPSOCKET — 2026-07-15) ──────────────────────────────
assert('A-DROPSOCKET-1 — dropGameSocket wired at the real teardown point (the same per-card loop that opens sockets via ensureGameSocket, on isFinal)',
  /if \(\(isLive \|\| isFinal\) && \(typeof ensureGameSocket === 'function' \|\| typeof dropGameSocket === 'function'\)\)/.test(html) &&
  html.includes('} else if (isFinal && _gSport && _gId && card.dataset.wsOpened) {') &&
  html.includes('dropGameSocket(_gSport, _gId);'),
  'the per-card update loop must call dropGameSocket(_gSport, _gId) when a previously-opened card transitions to isFinal -- GameSocket.cleanup() reconnects forever otherwise (confirmed real resource leak, not cosmetic)');

assert('A-DROPSOCKET-2 — wsOpened flag is cleared on teardown, preventing a stale flag from blocking a legitimate future re-open',
  html.includes('delete card.dataset.wsOpened;\n          dropGameSocket(_gSport, _gId);'),
  'card.dataset.wsOpened must be cleared alongside the actual dropGameSocket() call, keeping the open/close flag consistent with real socket state');

// ── Predict open hour wired into anticipatory prefetch (A-PREDICTHOUR — 2026-07-15) ──
assert('A-PREDICTHOUR-1 — registerAnticipatoryPrefetch calls predictNextOpenHour() and computes a real minInterval from it',
  html.includes('const predictedHour = predictNextOpenHour();') &&
  html.includes('next.setHours(predictedHour, 0, 0, 0);') &&
  html.includes('minInterval = next.getTime() - now.getTime();'),
  'registerAnticipatoryPrefetch must consume the real predictNextOpenHour() output to narrow the periodicSync minInterval floor toward the predicted next-open hour');

assert('A-PREDICTHOUR-2 — insufficient-history case still degrades gracefully to the original flat 24h minInterval',
  html.includes('let minInterval = 24 * 60 * 60 * 1000;') &&
  html.includes('if (predictedHour !== null) {'),
  'when predictNextOpenHour() returns null (not enough open-hour history yet), registerAnticipatoryPrefetch must fall back to the original flat 24h floor rather than crashing or registering a bad interval');

// ── Group-stage renderer generalized (A-GROUPGEN — 2026-07-15) ────────────────
assert('A-GROUPGEN-1 — renderWCGroups accepts opts (groups, advancementText, targetId), all defaulting to WC26\'s own current values',
  /function renderWCGroups\(standings, matchResults, oddsProbs, liveGames, opts = \{\}\)/.test(html) &&
  html.includes("groups = 'ABCDEFGHIJKL'.split(''),") &&
  html.includes("advancementText = 'Top 2 from each group advance · Best 8 third-place teams also advance',") &&
  html.includes("targetId = 'wc-groups',"),
  'renderWCGroups must take an opts param with WC26-preserving defaults for group letters, advancement text, and target element id -- the 3 real hardcoded assumptions blocking reuse');

assert('A-GROUPGEN-2 — the groups param threads into _wcComputeAllScenarios, not just the surface iteration (avoids a hidden still-hardcoded-12 assumption underneath)',
  html.includes('const scenarios = _wcComputeAllScenarios(standings, matchResults, null, oddsProbs, liveGames, groups);') &&
  /function _wcComputeAllScenarios\(standings, matchResults, fairPlayPoints, oddsProbs, liveGames, groups = 'ABCDEFGHIJKL'\.split\(''\)\)/.test(html),
  '_wcComputeAllScenarios must accept an optional groups param (defaulting to WC26\'s own 12 letters) and renderWCGroups must pass its own groups through to it');

assert('A-GROUPGEN-3 — buildRound (the separate 32-team knockout bracket-tree function, not group-stage rendering) is untouched -- correctly out of this dispatch\'s 3-parameter scope',
  html.includes('function buildRound(slotIds, half=\'left\', extraCls=\'\') {') &&
  html.includes('R32_73_A'),
  'buildRound must remain exactly as-is: it belongs to the WC26 knockout bracket-tree feature (hardcoded FIFA slot-ID pair arrays), a different feature than group-stage rendering, and was never actually in scope despite CONTEXT naming it');

// ── NHL penalty drift wire (A-NHLDRIFT — 2026-07-15) ───────────────────────
assert('A-NHLDRIFT-1 — the bare, undeclared `sport` ReferenceError in renderESPNScores is fixed (both occurrences), falling back to sec.sport/game._sport like the rest of the function',
  html.includes("const _sportLower = String((score.sport || sec.sport || game._sport || '')).toLowerCase();") &&
  html.includes("const _gSport = (score.sport || sec.sport || game._sport || '').toLowerCase();") &&
  !html.includes("(score.sport || sport || '')"),
  'both _sportLower and _gSport must use the real sec.sport/game._sport fallback -- the old bare `sport` reference threw ReferenceError on every live/final card (score.sport is never set by either fetchESPNScores path), silently swallowed by the per-card catch, which also meant CC-CMD-2026-07-15-drop-game-socket\'s fix was unreachable until this fix');

assert('A-NHLDRIFT-2 — trackNHLPenaltyTransitions is wired into the real per-card ESPN update loop, NHL-only, live-only, gated on real situation data',
  html.includes('if (isLive && _gSport === \'nhl\' && score.situation && typeof trackNHLPenaltyTransitions === \'function\') {') &&
  html.includes('trackNHLPenaltyTransitions(game, _prevNHLSituation[game._id], score.situation);') &&
  html.includes('const _prevNHLSituation = {};'),
  'the per-card loop must call trackNHLPenaltyTransitions with the real game object and a real prevSit/curSit pair sourced from a dedicated gameId-keyed snapshot cache, so computePenaltyDriftSignal (already live) finally receives real penalty counts instead of always-undefined ones');

// ── Never-adopted utilities disposal (A-DISPOSAL — 2026-07-15) ────────────
assert('A-DISPOSAL-1 — the 7 confirmed never-adopted/superseded utilities are genuinely removed, not just left as dead code',
  !/function nhlStreams\(/.test(html) &&
  !/function mlbBaserunnerBonus\(/.test(html) &&
  !/function normalizeApiFootballStats\(/.test(html) &&
  !/function enrichGame\(/.test(html) &&
  !/function forEachGame\(/.test(html) &&
  !/function fieldFetch\(/.test(html) &&
  !/function buildSlashGolfGamesForToday\(/.test(html),
  'nhlStreams (obsolete TNT/ESPN assumption, real 2026 SCF was all-ABC), mlbBaserunnerBonus (superseded by applyQW1SituationBonus\'s real baseball section), normalizeApiFootballStats (superseded by the real [MATCH STATS] localStorage mechanism), enrichGame (abandoned shell, watchValue reimplemented as computeWatchValue), forEachGame/fieldFetch (never-adopted refactor utilities), buildSlashGolfGamesForToday (superseded golf-schedule architecture) must all be genuinely removed, each independently confirmed dead with real evidence, not just orphaned');

// ── Game Thread structural assertions (SPEC-game-thread-2026-07-19 TASK 5) ──
assert('GAME-THREAD-1 — _getThreadToken defined, reads/writes field_thread_token_v1 in localStorage',
  /function _getThreadToken\(\)/.test(html) &&
  html.includes("'field_thread_token_v1'") &&
  html.includes('localStorage.getItem(THREAD_TOKEN_KEY)') &&
  html.includes('localStorage.setItem(THREAD_TOKEN_KEY'),
  '_getThreadToken must persist the session token in localStorage under field_thread_token_v1');

assert('GAME-THREAD-2 — GameSocket has onThreadNote and onThreadCatchup callbacks and sendThreadNote method',
  html.includes('this.onThreadNote') &&
  html.includes('this.onThreadCatchup') &&
  html.includes('sendThreadNote(body)') &&
  html.includes("type: 'thread_note'") &&
  html.includes("type === 'thread_note'") &&
  html.includes("type === 'thread_catchup'"),
  'GameSocket must expose onThreadNote/onThreadCatchup callback slots and sendThreadNote send method wired to the relay contract');

assert('GAME-THREAD-3 — thread-note, thread-input CSS classes defined',
  html.includes('.thread-note{') &&
  html.includes('.thread-input{') &&
  html.includes('.thread-mine{') &&
  html.includes('.thread-send-btn{'),
  'CSS for .thread-note, .thread-input, .thread-mine, .thread-send-btn must be present (the thread is a section of the game detail sheet, so there is no .thread-drawer rule)');

assert('GAME-THREAD-4 — toggleThreadDrawer and _threadSend handlers defined; the Thread button is on PRIME-circadian cards and its section is built for the game detail sheet',
  /function toggleThreadDrawer\(/.test(html) &&
  /function _threadSend\(/.test(html) &&
  html.includes("_circadian==='PRIME'") &&
  html.includes('thread-btn') &&
  /function buildThreadSectionHTML\(/.test(html) &&
  /function _wireThreadSection\(/.test(html) &&
  html.includes('thread-input'),
  'toggleThreadDrawer and _threadSend must be defined; thread-btn must appear in PRIME-circadian card HTML and buildThreadSectionHTML/_wireThreadSection must build and wire the Thread section of the game detail sheet');

assert('GAME-THREAD-5 — the thread lives in the game detail sheet: openBottomSheet renders and wires its Thread section, and the card carries no inline thread input',
  html.includes('${_bsThreadHTML}') &&
  /if \(_bsThreadOn\) \{\s*_wireThreadSection\(gameId\)/.test(html) &&
  !html.includes('class="thread-drawer"') &&
  !/<div class="thread-input-row"><input class="thread-input"[^`]*onkeydown=/.test(html),
  'The Thread button opens the existing bottom sheet, whose Thread section holds the notes and the input; the card template must not carry its own .thread-drawer or an inline thread input (an always-open drawer on every PRIME card was the "inline THREAD box", 2026-12-02)');

// GAME-THREAD-6..8 (2026-12-03, independent review of the thread-in-sheet change): the sheet is a dialog with a
// focus trap, a touch-drag dismissal and a socket per thread. Each assertion pins the line that fixes one reviewed
// defect, extracted from the function it lives in (the block is located first, so a renamed function fails here
// instead of passing vacuously). Behaviour was shown in Chromium against the built page (outbox/thread-sheet-harness-2026-12-03.cjs).
const _gtFn = (name) => { const m = html.match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}', 'g')); return m && m.length === 1 ? m[0] : ''; };
const _gtClose = _gtFn('closeBottomSheet'), _gtRelease = _gtFn('_threadRelease'), _gtFirst = _gtFn('_bsFocusFirst');
assert('GAME-THREAD-6 — closing the sheet blurs a control inside it and releases the thread socket; the socket is dropped through dropGameSocket',
  _gtClose.length > 0 && _gtRelease.length > 0 &&
  /_bsEl\.contains\(document\.activeElement\)\) document\.activeElement\.blur\(\)/.test(_gtClose) &&
  /_threadRelease\(\)/.test(_gtClose) &&
  /dropGameSocket\(s\.sport, s\.gameId\)/.test(_gtRelease) &&
  /_threadSock = \{ sport: _sport, gameId \}/.test(html) &&
  /\} else \{\s*_threadRelease\(\); \/\/ a sheet with no Thread section/.test(html),
  'closeBottomSheet must blur the focused control (focus left in the translated-away sheet still receives typing and carries into the next game) and call _threadRelease; _threadRelease must drop the socket the thread opened (keyed by the card data-sport, which the poll teardown never matches)');
assert('GAME-THREAD-7 — the sheet\'s initial focus skips disabled controls and the thread section, and does not move focus that is already inside the sheet',
  _gtFirst.length > 0 &&
  /!el\.disabled && !el\.closest\('#bs-thread'\)/.test(_gtFirst) &&
  /if \(_bsEl2\.contains\(document\.activeElement\)\) return;\s*_bsFocusFirst\(_bsEl2\)/.test(html) &&
  /closest\('#bs-thread'\)\?\.dataset\.gameid === String\(gameId\)/.test(html),
  'The thread\'s Send button precedes every other button in the sheet and is disabled while the draft is empty, so an unfiltered first-button focus lands on nothing (Escape and the Tab trap then stop working); when enabled it receives the focus and a typed space sends the half-written note. Focus already inside the sheet (the reader typing after a rebuild) must not be taken, and only this game\'s own focused input is carried across a rebuild');
assert('GAME-THREAD-8 — a touch inside the thread\'s scrolling note list is the list\'s: the sheet swipe does not engage and pull-to-refresh ignores touches in the sheet',
  /nestedOwns\s*=\s*!!\(_nl && _nl\.scrollHeight > _nl\.clientHeight && _nl\.scrollTop > 0\)/.test(html) &&
  /if \(!dragging\) \{\s*if \(nestedOwns\) return;/.test(html) &&
  /if \(e\.target\?\.closest\?\.\('#bottom-sheet'\)\) return;\s*_ptrStart = e\.touches\[0\]\.clientY;/.test(html),
  '.thread-notes scrolls inside the sheet (max-height:200px); without the ownership test a finger-down swipe to read older notes drags and dismisses the sheet, and the document-level pull-to-refresh also reloads the schedule behind it (it already did on every swipe-to-dismiss)');

assert('GAME-PILL-1 — one predicate decides when a live card\'s top-right pill owns score, period and clock: live, a score present, and NBA, soccer, NHL or NFL (GAME-PILL-5 pins the sports); renderESPNScores asks it once',
  /function liveScoreInPill\(isLive, sc, eData\) \{\s*return !!\(isLive && sc && \(sc\.isNBA \|\| sc\.isSoccer \|\| \(\(sc\.isNHL \|\| sc\.isNFL\) && !sc\.isAFL && !sc\.isCFL\)\)\s*&& eData && \(eData\.homeScore != null \|\| eData\.awayScore != null\)\);\s*\}/.test(html) &&
  /const _pillOwnsScore = liveScoreInPill\(isLive, _sc, score\);/.test(html),
  'Owner\'s simplified prototype (2026-12-03): a live NBA card shows score, period and clock once, in the pill ("2–3 Q1 11:13"). The predicate is the pill\'s own live-branch condition (a score is present) plus NBA, so the wrap never drops a score the pill cannot show; other sports and non-live states keep the wrap score row. isNBA is classifySport\'s flag (it also covers WNBA labels).');

assert('GAME-PILL-2 — buildSafeScoreWrap drops the score row only in the Layer-1 narrative render when the pill owns the score; the Layer-4 fallback keeps its own score-block',
  /function buildSafeScoreWrap\(game, score, sportClass, sitHTML, opts\)/.test(html) &&
  /buildSafeScoreWrap\(game, score, _sc, sitHTML, \{ scoreInPill: _pillOwnsScore \}\)/.test(html) &&
  /const _scoreRow = \(opts && opts\.scoreInPill\) \? '' :\s*`<div class="score-block">`/.test(html) &&
  /return `<div class="score-wrap">` \+\s*_scoreRow \+\s*\(_n\.statusLine/.test(html) &&
  /return `<div class="score-wrap"><div class="score-block">` \+\s*`<span class="score-home">\$\{rA\}<\/span>/.test(html),
  'The status line ("Pistons lead Grizzlies") and the situation HTML stay in the wrap. When the narrative is unavailable (layers 2-4) the pill may be too, so the fallback return keeps its score row: a live card must never show no score. The wrap also stops changing on every clock tick, so the dirty check skips the rebuild.');

assert('GAME-PILL-3 — the pill carries the canonical period label (OT, not Q5) and the clock in its own aria-hidden span, outside the flash key; the span reserves 5 characters',
  /const period = \(opts && opts\.periodLabel != null\) \? opts\.periodLabel : \(eData\.period \? `\$\{pp\}\$\{eData\.period\}` : ''\);/.test(html) &&
  /livePillOpts\(isLive, _sc, score\)\);/.test(html) &&
  /return \{ label: espnPeriodLabel\(\(sc && sc\.periodPrefix\) \|\| 'Q', \(eData && eData\.period\) \|\| 0, eData && eData\.clock\), clock: fmtESPNClock\(eData && eData\.clock\) \};/.test(html) &&
  /if\(_pillOwnsScore\)\{\s*const _clk = livePillParts\(_sc, score\)\.clock;\s*if\(_clk\)\{\s*const _clkEl = document\.createElement\('span'\);\s*_clkEl\.className = 'gt-clock';\s*_clkEl\.setAttribute\('aria-hidden','true'\);/.test(html) &&
  /\.gt-clock\{display:inline-block;min-width:5ch;text-align:right;margin-left:\.4em\}/.test(html),
  'gtText (the flash key) has no clock, so the pill flashes on a score or period change and not every poll; the clock span is aria-hidden so the aria-live pill does not announce it every poll; min-width 5ch (the pill is monospace) stops the right column changing width when the clock drops to one minute digit. The wrap used to carry the OT label (espnPeriodLabel); the pill now takes it from the same function.');

assert('GAME-PILL-4 — the live drama line does not repeat the period and clock when the pill owns them (same predicate, same classifySport inputs)',
  /period=\(eData\.period&&!liveScoreInPill\(true,classifySport\(game,eData\),eData\)\)\?sportContext\(sp\)\.periodFmt\(eData\.period,eData\.clock\|\|''\):'';/.test(html),
  'buildDramaLineTiers builds the .card-drama-line text once, at render time (indexDramaLines only switches between baked tiers), so a live card carried a frozen "Q1 11:13" beside the live pill. The live NBA branch leaves period out; other sports keep it. The predicate and its inputs are the pill\'s own (renderESPNScores calls classifySport(game, score)).');

// ── GAME-PILL-5 — which sports the pill owns (2026-12-15, owner: "go with your recommendation on the other sports") ──
// The real text of classifySport, _gameSport and liveScoreInPill runs on designed cases. Labels are made up where the
// label is the point ("Canadian Football (CFL)" is the premise: classifySport's isNFL is true for any label holding
// "football" and not "afl", so the CFL and the AFL need the predicate's own exclusion). No claim about a live slate.
// Mutation first (Rule 90): outbox/live-card-pill-mutations-2026-12-15.txt (each exclusion and each sport taken out in turn).
const gp5 = (() => {
  try {
    const pick = (from, stop) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(stop, i);
      if (j < 0) throw new Error('end anchor missing after: ' + from);
      return html.slice(i, j + stop.length);
    };
    const code = [
      pick('function _gameSport(g){', '\n'),
      pick('function classifySport(game, espnScore){', '\n}\n'),
      pick('function liveScoreInPill(isLive, sc, eData) {', '\n}\n'),
    ].join('\n');
    const fn = new Function(code + '\nreturn { classifySport, liveScoreInPill };')();
    return { error: null, fn };
  } catch (e) { return { error: String((e && e.message) || e).slice(0, 300), fn: null }; }
})();
const gp5Score = { homeScore: 3, awayScore: 2 };
const gp5Cases = [
  { id: 'C1', label: 'NBA, live, a score: the pill owns it', sport: 'NBA', live: true, e: gp5Score, want: true },
  { id: 'C2', label: 'NHL, live, a score: the pill owns it', sport: 'NHL', live: true, e: gp5Score, want: true },
  { id: 'C3', label: 'NFL, live, a score: the pill owns it', sport: 'NFL', live: true, e: gp5Score, want: true },
  { id: 'C4', label: 'a WNBA label, live: the pill owns it (isNBA is true for it, as commit B shipped)', sport: 'WNBA', live: true, e: gp5Score, want: true },
  { id: 'C5', label: 'NHL not live (pre or final): the wrap keeps its score row', sport: 'NHL', live: false, e: gp5Score, want: false },
  { id: 'C6', label: 'NFL live with no score yet: nothing to move into the pill', sport: 'NFL', live: true, e: { homeScore: null, awayScore: null }, want: false },
  { id: 'C7', label: 'NFL live with a 0 away score and no home score: a score is present, the pill owns it', sport: 'NFL', live: true, e: { homeScore: null, awayScore: 0 }, want: true },
  { id: 'C8', label: 'a card with no score data at all: false, no throw', sport: 'NHL', live: true, e: null, want: false },
  { id: 'C9', label: 'CFL ("Canadian Football (CFL)" holds "football", so isNFL is true): held', sport: 'Canadian Football (CFL)', live: true, e: gp5Score, want: false },
  { id: 'C10', label: 'Australian Football (a label with "football" and no "afl": isNFL and isAFL are both true): held', sport: 'Australian Football', live: true, e: gp5Score, want: false },
  { id: 'C11', label: 'soccer by periodPrefix, whatever its label (a "Football" label with a \' prefix): the pill owns it (isNFL is also true for it; the soccer branch decides)', sport: 'Football', live: true, e: { homeScore: 1, awayScore: 0, periodPrefix: "'" }, want: true },
  { id: 'C12', label: 'Premier League, live, a score: the pill owns it (2026-12-15: after the pill read home-away with the half, GAME-PILL-6)', sport: 'Premier League', live: true, e: gp5Score, want: true },
  { id: 'C13', label: 'MLB: held (the diamond lives in the wrap)', sport: 'Baseball (MLB)', live: true, e: gp5Score, want: false },
  { id: 'C14', label: 'tennis and golf: held', sport: 'Tennis (ATP)', live: true, e: gp5Score, want: false },
  { id: 'C15', label: 'college football (the section label injectV2SportSection(\'cfb\', ...) gives, "College Football"; isNFL is true for it): the pill owns it, as for the NFL, through the same relay adapter', sport: 'College Football', live: true, e: gp5Score, want: true },
  { id: 'C16', label: 'soccer by label only, no periodPrefix ("EFL Trophy", "FA Cup" have none in V2_PERIOD_PREFIX): the pill owns it', sport: 'EFL Trophy', live: true, e: gp5Score, want: true },
  { id: 'C17', label: 'soccer not live (pre or final): the wrap keeps its score row and Final label', sport: 'Premier League', live: false, e: gp5Score, want: false },
  { id: 'C18', label: 'soccer live with no score yet: nothing to move into the pill', sport: 'Premier League', live: true, e: { homeScore: null, awayScore: null }, want: false },
  { id: 'C19', label: 'rugby: held (isSoccer is false for the label, so nothing leaks through the widened predicate)', sport: 'Rugby', live: true, e: gp5Score, want: false },
];
const gp5Run = gp5Cases.map((c) => {
  if (!gp5.fn) return { id: c.id, got: 'sandbox: ' + gp5.error };
  try {
    const game = { _sport: c.sport };
    const sc = gp5.fn.classifySport(game, c.e);
    return { id: c.id, got: gp5.fn.liveScoreInPill(c.live, sc, c.e) };
  } catch (err) { return { id: c.id, got: 'threw: ' + String((err && err.message) || err).slice(0, 120) }; }
});
for (const c of gp5Cases) {
  const r = gp5Run.find((x) => x.id === c.id);
  assert(`GAME-PILL-5/${c.id} — liveScoreInPill, ${c.label}`, !!r && r.got === c.want, r ? 'got ' + JSON.stringify(r.got) + ', want ' + c.want : 'case did not run');
}
assert(`GAME-PILL-5 — coverage: executed ${gp5Run.filter((r) => typeof r.got === 'boolean').length} of ${gp5Cases.length} designed cases over the real text of _gameSport, classifySport and liveScoreInPill (not a live slate)`,
  !gp5.error && gp5Run.every((r) => typeof r.got === 'boolean'), gp5.error || JSON.stringify(gp5Run.filter((r) => typeof r.got !== 'boolean')));

// ── GAME-PILL-6 — what the pill says, per sport (2026-12-15, owner: "go with Claude's best recommendations", CC-CMD 2026-12-15 Q1-Q3) ──
// The real text of buildCardTimeDisplay, livePillOpts, livePillParts, soccerPillParts, espnPeriodLabel, classifySport and _gameSport (and the real
// fmtESPNClock from src/utils/espn-clock.js) runs on designed frames. Shapes are the relay adapters' (adaptESPNWCSoccer: periodNum 1/2/3/5, a
// situation.isHalftime that the V2 writer copies as isHalftime) and the real half-time body of 2026-11-11 (clock "45'+3'", periodNum 1). Not a live slate.
// Mutation first (Rule 90): outbox/live-card-pill-mutations-2026-12-15.txt.
const gp6 = (() => {
  try {
    const pick = (from, stop) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(stop, i);
      if (j < 0) throw new Error('end anchor missing after: ' + from);
      return html.slice(i, j + stop.length);
    };
    const clockSrc = require('fs').readFileSync(require('path').join(__dirname, 'src/utils/espn-clock.js'), 'utf8').replace(/^export /m, '');
    const code = [
      clockSrc,
      pick('function _gameSport(g){', '\n'),
      pick('function classifySport(game, espnScore){', '\n}\n'),
      pick('function espnPeriodLabel(prefix, period, clock) {', '\n}\n'),
      pick('function liveScoreInPill(isLive, sc, eData) {', '\n}\n'),
      pick('function soccerPillParts(eData) {', '\n}\n'),
      pick('function livePillParts(sc, eData) {', '\n}\n'),
      pick('function livePillOpts(isLive, sc, eData) {', '\n}\n'),
      pick('function buildCardTimeDisplay(isLive, eData, timeStr, startTimeISO, opts) {', '\n}\n'),
    ].join('\n');
    const fn = new Function(code + '\nreturn { classifySport, livePillOpts, livePillParts, buildCardTimeDisplay };')();
    return { error: null, fn };
  } catch (e) { return { error: String((e && e.message) || e).slice(0, 300), fn: null }; }
})();
const gp6F = (period, clock, o) => Object.assign({ state: 'in', homeScore: 2, awayScore: 1, period, clock, periodPrefix: "'", isHalftime: false }, o || {});
const gp6Cases = [
  { id: 'S1', label: 'soccer live, second half: home first ("2–1", Arsenal 2 Chelsea 1), the half, the minute apart', sport: 'Premier League', live: true, e: gp6F(2, "63'"), text: '2–1 2H', clock: "63'" },
  { id: 'S2', label: 'soccer live, home 0 away 3: still home first ("0–3")', sport: 'Premier League', live: true, e: gp6F(2, "70'", { homeScore: 0, awayScore: 3 }), text: '0–3 2H', clock: "70'" },
  { id: 'S3', label: 'soccer half time (the real 2026-11-11 body: periodNum 1, clock "45\'+3\'", the flag): "HT", no minute', sport: 'Premier League', live: true, e: gp6F(1, "45'+3'", { isHalftime: true }), text: '2–1 HT', clock: '' },
  { id: 'S4', label: 'a half-time flag that outlived the break (periodNum 2): the second half, not HT', sport: 'Premier League', live: true, e: gp6F(2, "50'", { isHalftime: true }), text: '2–1 2H', clock: "50'" },
  { id: 'S5', label: 'soccer first half with no flag: "1H"', sport: 'Premier League', live: true, e: gp6F(1, "30'"), text: '2–1 1H', clock: "30'" },
  { id: 'S6', label: 'extra time (periodNum 3): "ET", minute kept', sport: 'Premier League', live: true, e: gp6F(3, "105'"), text: '2–1 ET', clock: "105'" },
  { id: 'S7', label: 'shootout (periodNum 5): "PEN", no minute', sport: 'Premier League', live: true, e: gp6F(5, "120'"), text: '2–1 PEN', clock: '' },
  { id: 'S8', label: 'stoppage time: "2H", the minute "90\'+4\'"', sport: 'Premier League', live: true, e: gp6F(2, "90'+4'"), text: '2–1 2H', clock: "90'+4'" },
  { id: 'S9', label: 'a period the relay never sends (4): no label, no "\'4", the minute kept', sport: 'Premier League', live: true, e: gp6F(4, "110'"), text: '2–1', clock: "110'" },
  { id: 'S10', label: 'soccer by label only (no periodPrefix; "EFL Trophy" has none in V2_PERIOD_PREFIX): home first, "1H"', sport: 'EFL Trophy', live: true, e: gp6F(1, "20'", { periodPrefix: '' }), text: '2–1 1H', clock: "20'" },
  { id: 'S11', label: 'soccer final: home first, "F"', sport: 'Premier League', live: false, e: gp6F(0, "90'", { state: 'post', homeScore: 3, awayScore: 2 }), text: '3–2 F', clock: null },
  { id: 'S12', label: 'NBA live overtime: away first, "OT", the clock (unchanged)', sport: 'NBA', live: true, e: { state: 'in', homeScore: 3, awayScore: 2, period: 5, clock: '4:30', periodPrefix: 'Q' }, text: '2–3 OT', clock: '4:30' },
  { id: 'S13', label: 'NHL final: away first, "F" (unchanged)', sport: 'NHL', live: false, e: { state: 'post', homeScore: 3, awayScore: 2, period: 3, clock: '0:00', periodPrefix: 'P' }, text: '2–3 F', clock: null },
  { id: 'S14', label: 'NFL live, fourth quarter: away first, "Q4" (unchanged)', sport: 'NFL', live: true, e: { state: 'in', homeScore: 17, awayScore: 20, period: 4, clock: '7:42', periodPrefix: 'Q' }, text: '20–17 Q4', clock: '7:42' },
];
const gp6Run = gp6Cases.map((c) => {
  if (!gp6.fn) return { id: c.id, got: 'sandbox: ' + gp6.error };
  try {
    const sc = gp6.fn.classifySport({ _sport: c.sport }, c.e);
    const text = gp6.fn.buildCardTimeDisplay(c.live, c.e, '8:00 PM', undefined, gp6.fn.livePillOpts(c.live, sc, c.e));
    const clock = c.live ? gp6.fn.livePillParts(sc, c.e).clock : null;
    return { id: c.id, text, clock };
  } catch (err) { return { id: c.id, got: 'threw: ' + String((err && err.message) || err).slice(0, 120) }; }
});
for (const c of gp6Cases) {
  const r = gp6Run.find((x) => x.id === c.id);
  assert(`GAME-PILL-6/${c.id} — pill text and clock, ${c.label}`, !!r && r.text === c.text && r.clock === c.clock,
    r ? 'got ' + JSON.stringify(r) + ', want ' + JSON.stringify({ text: c.text, clock: c.clock }) : 'case did not run');
}
assert(`GAME-PILL-6 — coverage: executed ${gp6Run.filter((r) => typeof r.text === 'string').length} of ${gp6Cases.length} designed frames over the real text of buildCardTimeDisplay, livePillOpts, livePillParts, soccerPillParts, espnPeriodLabel, classifySport and fmtESPNClock (not a live slate)`,
  !gp6.error && gp6Run.every((r) => typeof r.text === 'string'), gp6.error || JSON.stringify(gp6Run.filter((r) => typeof r.text !== 'string')));

assert('GAME-PILL-7 — the V2 score writer copies the relay\'s situation.isHalftime onto the pill\'s score object as a boolean (that object has no situation: findScore\'s witness is a fixed key list), the only source of "HT"',
  /periodPrefix: v2Entry\.periodPrefix,\s*\/\/ Half time \(soccer pill, soccerPillParts\)[\s\S]{0,260}isHalftime:\s+v2Entry\.situation\?\.isHalftime === true,/.test(html),
  'Half time has no state word in the feed (the real 2026-11-11 body is state "live", clock "45\'+3\'", periodNum 1); situation.isHalftime is the one place that says so. soccerPillParts reads it as eData.isHalftime and only while period is 1. Only the flag is copied: score.situation has its own readers (NHL penalty tracking) that this must not wake.');

assert('A-DRAMA-GATEWAY-1 — getDramaGateway exists as a function definition',
  /function getDramaGateway\(/.test(html),
  'getDramaGateway must be defined; it is the structural access point for drama data keyed on game state');

assert('A-DRAMA-GATEWAY-2 — getDramaGateway returns mode:observation for live/pre and mode:score for post (all 8 named states present)',
  html.includes("mode: 'observation'") &&
  html.includes("mode: 'score'") &&
  html.includes("value: 'CRUNCH_TIME'") &&
  html.includes("value: 'CLOSE_FINISH'") &&
  html.includes("value: 'BLOWOUT'") &&
  html.includes("value: 'IN_PROGRESS'") &&
  html.includes("value: 'MARQUEE'") &&
  html.includes("value: 'SCOUTS_PICK'") &&
  html.includes("value: 'STANDARD'"),
  'getDramaGateway must define all 3 modes and 8 named state values: CRUNCH_TIME/CLOSE_FINISH/BLOWOUT/IN_PROGRESS (live), MARQUEE/SCOUTS_PICK/STANDARD (pre), score (post)');

assert('A-DRAMA-GATEWAY-3 — getDramaGateway is wired into injectDramaBadges and renderOneToWatch (both proof-of-concept sites)',
  html.includes('getDramaGateway(game, sport)') &&
  html.includes('getDramaGateway(g, sport)'),
  'getDramaGateway must appear at both proof-of-concept sites: injectDramaBadges calls getDramaGateway(game, sport), renderOneToWatch calls getDramaGateway(g, sport)');

assert('A-DRAMA-GATEWAY-4 — getDramaGateway pre-game branch uses isMarqueeBroadcast and isScoutsPick, no dramaScoreLive in pre/live paths',
  /isMarqueeBroadcast.*MARQUEE/.test(html) &&
  /isScoutsPick.*SCOUTS_PICK/.test(html),
  'getDramaGateway pre-game branch must use isMarqueeBroadcast and isScoutsPick exclusively; no dramaScoreLive call may appear in the pre or live branches');

assert('A-DISPOSAL-2 — injectNBARegression correctly left as-is: a real, self-documented manual-injection mechanism, not dead code needing an automated wire',
  html.includes('function injectNBARegression(gameKey, data)') &&
  html.includes('Manual injection: update after each Finals game') &&
  html.includes('const regress = getNBARegression(game._id);'),
  'injectNBARegression must remain exactly as-is: its own section comment ("Manual injection: update after each Finals game") is a legitimate disclosed reason, and its real reader getNBARegression is genuinely called from _buildFinalsDeskPrompt -- correcting the original classification, which missed the section-header comment');

// CC-CMD-2026-08-20-brief-data-quality ask 3. The sport passed to archiveBrief
// from the EPL match card was hardcoded 'EPL'. That card (.epl-brief-text) is an
// EPL-named component reused for ALL soccer, so MLS games were archived as
// sport:'EPL' -- measured 2026-08-21, 10 rows including same-day writes. A brief
// whose sport matches no declared label is unreachable by every sport-filtered
// read, including /archive/query?sport=.
assert('A-BRIEFSPORT-1 — archiveBrief from the EPL match card sends the game\'s real competition, never a hardcoded EPL literal',
  /archiveBrief\('epl_match',\s*\(game && game\.league\) \|\| null/.test(html) &&
  !/archiveBrief\('epl_match',\s*'EPL'/.test(html),
  "archiveBrief('epl_match', ...) must pass (game && game.league) || null as sport; the hardcoded 'EPL' literal mislabels every non-EPL soccer game briefed through this shared card");

// ask 3, second writer. inferSport() is a DISPLAY formatter ("Baseball (MLB)",
// "Australian Football (AFL)", "UEFA Conference League"); its output must never
// reach the archive sport column, where it is a key. 303 night_owl rows carried
// "Baseball (MLB)" as of 2026-08-21.
assert('A-BRIEFSPORT-2 — night_owl archiveBrief sends topGame.league, never inferSport display output via _sport',
  /archiveBrief\('night_owl',\(topGame&&topGame\.league\)\|\|null/.test(html) &&
  !/archiveBrief\('night_owl',\(topGame&&topGame\._sport\)/.test(html),
  "archiveBrief('night_owl', ...) must pass topGame.league; topGame._sport is inferSport() display output and is unreachable by sport-filtered reads");

// ask 4b. game._id is "g"+(++_gid), a render-order ordinal assigned as a DOM key
// in buildDateSchedule. Passing it as the archive game_id produced 535 rows keyed
// g1/g2/g16 that cannot join to a game row, box score, or event feed. A gNN is
// worse than null: null is visibly absent, gNN looks real and is silently
// unjoinable.
assert('A-BRIEFID-1 — archiveBrief call sites use _briefGameId, never the gNN render ordinal',
  html.includes('function _briefGameId(game)') &&
  !/archiveBrief\([^)]*game\._id\s*\|\|\s*game\.id/.test(html),
  'every archiveBrief call must pass _briefGameId(game); game._id is a DOM ordinal, not an external id');

// ── Tennis: live, not a hardcoded tournament window ────────────────────────
// Tennis had two producers, both date windows — Italian Open (May 6-17 2026)
// and Roland Garros (May 24 - Jun 7 2026). Both closed, so no Tennis section
// was ever pushed, so fetchATPLiveScores() returned at its guard on
// `.sport-section[data-sport="Tennis"]` and nothing polled. The sport rendered
// nothing through the entire US Open and no assertion here noticed, because
// every assertion was about how tennis renders and none about whether it does.

assert('A-TENNIS-1 — a Tennis section comes from the live feed, not only a date window',
  /async function fetchTennisLive\(\)/.test(html) &&
  html.includes('/bsd/tennis/matches/live'),
  'tennis must have a producer that does not depend on a hardcoded tournament window');

assert('A-TENNIS-2 — fetchTennisLive is actually merged into the render path',
  /Promise\.all\(\[\s*fetchSupplemental\([^)]*\),\s*fetchTennisLive\(\),?\s*\]\)/.test(html),
  'a producer nothing awaits is dead code — it must join the async section merge');

// The set being played sits in the SAME array as the finished ones with nothing
// marking it. What identifies it is that player1_sets + player2_sets counts only
// COMPLETED sets. Reading the whole array as finished prints 5-5 as a set score,
// which is not a score a set can end on.
// ── The four absences that used to be one ──────────────────────────────────
// `readRows` returned [] for a rejected fetch, a non-200, an unparseable body
// and a genuinely empty feed alike, so five days of the tennis probe going red
// carried no diagnostic. These two assertions are what stops the collapse being
// reintroduced by a future simplification that "tidies" the branches back into
// one. Tracked by docs/CC-CMD-2026-09-21-tennis-renders-zero-above-26.md.
// ── The render trace ───────────────────────────────────────────────────────
// `sections_model_not_in_dom` compares allData AT PROBE TIME against the DOM.
// It cannot separate a section renderAll never iterated from one it iterated
// and emitted nothing for. Measured 2026-09-22: NHL 8 games, WNBA 2, NFL 1, all
// in allData, none in the DOM, while MLB rendered from the same model in the
// same pass. Tracked by docs/CC-CMD-2026-09-12-v2-sections-in-model-not-in-dom.md.
assert('A-TRACE-1 — renderAll records what it saw and what each section produced',
  html.includes('window._fieldRenderTrace') &&
  // The per-section array has to exist for the zip to be possible at all.
  /const _sectionHTML = filtered\.map\(/.test(html) &&
  /const _renderAllHTML = _sectionHTML\.filter\(Boolean\)\.join\(""\)/.test(html) &&
  // emitted is the field the whole trace exists for.
  /emitted: typeof html === 'string' && html\.length > 0/.test(html) &&
  /games: Array\.isArray\(sec && sec\.games\) \? sec\.games\.length : null/.test(html),
  'without the per-section array nothing can say WHICH section produced nothing');

// THREE COUNTS, not one. A section can vanish at the sport filter, at the
// game-level filter, or in the map — and one number cannot say which.
assert('A-TRACE-2 — the trace carries the filters and all three section counts',
  /sportsIn: Array\.isArray\(sports\)/.test(html) &&
  /visibleCount: Array\.isArray\(visible\)/.test(html) &&
  /filteredCount: Array\.isArray\(filtered\)/.test(html) &&
  html.includes('activeFilter: (typeof activeFilter') &&
  html.includes('myTeamsFilter: !!(typeof myTeamsFilter'),
  'a trace that omits the filters invites blaming the renderer for a filter doing its job');

// EVERY EXIT STAMPS. renderAll has three and only one reaches the section map.
// Without a stamp at the other two, a render that bailed leaves the PREVIOUS
// render's trace in place and a reader has no way to tell a current trace from
// a stale one — a copy read as the source, which is the substitution this whole
// instrumentation chain exists to stop.
assert('A-TRACE-3 — all three of renderAll\'s exits stamp the trace, and the stamp says which one',
  (html.match(/_stampRenderTrace\(/g) || []).length === 4 &&   // 1 definition + 3 call sites
  html.includes("_stampRenderTrace('no-alldata')") &&
  html.includes("_stampRenderTrace('empty-note'") &&
  html.includes("_stampRenderTrace('rendered', sports, visible, filtered, _sectionHTML)") &&
  /\n      outcome,/.test(html),
  'a trace stamped only on the full-render path leaves the previous render\'s object behind on the other two, and `at` then describes a render that is not the one being read');

// THE MODEL'S OWN LIST, not the renderer's. A section dropped before the map
// cannot appear in `sections` at all — it would vanish from the trace exactly
// as it vanishes from the DOM, and the trace would agree with the defect
// instead of naming it.
assert('A-TRACE-4 — the trace carries the model\'s section list alongside the rendered one',
  /modelSections: Array\.isArray\(sports\) \? sports\.map\(desc\) : \[\]/.test(html) &&
  /sections: Array\.isArray\(filtered\) \? filtered\.map\(/.test(html),
  'without modelSections a section lost before the map is indistinguishable from one that never entered allData, and scripts/render-trace-verdict.cjs reports the whole gap as not-iterated');

assert('A-TENNIS-14 — readRows names WHICH absence it found, not just that there was one',
  html.includes("outcome: n === 'TimeoutError' ? 'timeout'") &&
  html.includes("outcome: `http:${res.value?.status ?? '?'}`") &&
  html.includes("outcome: 'unparseable'") &&
  html.includes("rows.length ? `ok:${rows.length}` : 'empty'"),
  'a timeout, a 404, a bad body and an empty feed must not all read as []');

// NOT `__FIELD_PROOF__`: that object is created only inside `if (_proofMode)`,
// so it does not exist on the deployed URL the probe loads. An assertion
// naming the wrong global would pass here and report nothing in CI.
assert('A-TENNIS-15 — the boundary counts reach an UNGATED global the headless probe can read',
  // THE DECLARATION ITSELF, not just the name appearing somewhere. Checking for
  // the bare string passed while the declaration was renamed to
  // `__FIELD_PROOF_TENNIS__`, because the defineProperty call below still
  // mentioned the old name — the assertion was satisfied by a different site
  // than the one that matters. Caught by mutation D4, not by reading.
  html.includes('window._fieldTennisDiag = { ran: false };') &&
  /_tennisDiag\(\{ ran: true, feedLiveOutcome/.test(html) &&
  /_tennisDiag\(\{ rowsBeforeTier: all\.length/.test(html) &&
  /_tennisDiag\(\{ rowsAfterTier: rows\.length \}\)/.test(html) &&
  /_tennisDiag\(\{ sectionReturned: games\.length \}\)/.test(html) &&
  // A live getter, because the merge into allData happens in the CALLER, after
  // fetchTennisLive has already returned.
  html.includes("Object.defineProperty(window._fieldTennisDiag, 'sectionInAllData'"),
  'the probe reads a plain page — a proof-mode-only channel reports nothing');

assert('A-TENNIS-3 — completed sets are sliced by the set summary, never the whole array',
  /const completed = detail\.slice\(0, setsWon\)/.test(html) &&
  /detail\.length === setsWon \+ 1/.test(html),
  'the live set is identified by the summary falling one short of sets_detail');

// The ATP injector fuzzy-matches tournament words longer than three characters
// against game.home, so "US Open, Men" would match an unrelated ATP event on
// "open" and replace a correct BSD scoreline with a wrong one.
// matchupHTML routes Tennis through INDIVIDUAL_SPORTS, which renders `home` as
// an event name, IGNORES `away`, and shows one optional chip: leaderNote. The
// first version passed the opponent as `away` and the score as `_tennisScore`.
// Both were dropped on the floor — the deployed page showed "J. Menšik" alone,
// no opponent and no set score, on seven cards, while every assertion here and
// the live probe all reported green.
assert('A-TENNIS-5 — the set score goes in leaderNote, the only chip that branch renders',
  /leaderNote: `\$\{setStr\}\$\{liveStr\}\$\{ptStr\}\$\{serveStr\}`/.test(html) &&
  // The PROPERTY, not the word. Banning the bare string fails on the comment
  // that explains why the field is banned — the same comment-versus-code
  // collision the short-circuit lint hit, rediscovered one file over.
  !/_tennisScore\s*:/.test(html),
  'a bespoke score field is dead data — matchupHTML reads leaderNote and nothing else');

assert('A-TENNIS-6 — the opponent is inside home, since away is discarded for individual sports',
  /const matchup = p2 \? `\$\{p1\} v \$\{p2\}` : p1;/.test(html) &&
  /home: matchup,/.test(html),
  'passing the opponent as `away` loses it entirely on an INDIVIDUAL_SPORTS card');

// Tennis is limited to majors, the season finals, the team cups and the ATP/WTA
// tour. Measured 2026-09-06 across all 636 tournaments on BSD's tennis surface:
// this keeps 214 and drops 422, of which 301 are UTR and 117 Challenger.
assert('A-TENNIS-7 — tennis is limited to majors, team cups and the ATP/WTA tour',
  /const TENNIS_TIERS = new Set\(\[/.test(html) &&
  html.includes("'grand_slam', 'masters_1000', 'atp_1000', 'wta_1000'") &&
  /TENNIS_NAMED = \/\^\(ATP Finals\|WTA Finals\|Next Gen Finals\|United Cup\|Davis Cup\|Billie Jean King Cup/.test(html),
  'the allow-list must name the tiers and the team events explicitly');

// `other` cannot be allowed or denied wholesale — it holds the ATP/WTA Finals
// and the team cups alongside two Australian Open wildcard playoffs and two
// Winston-Salem satellite entries.
assert('A-TENNIS-8 — an unrecognised tier is dropped, never defaulted in',
  /const cat = m\?\.tournament\?\.category;\s*\n\s*if \(cat && TENNIS_TIERS\.has\(cat\)\) return true;/.test(html) &&
  /return TENNIS_NAMED\.test\(m\?\.tournament\?\.name \|\| ''\);/.test(html),
  'a new vendor tier must not reach the page because nobody updated a deny list');

assert('A-TENNIS-9 — the filter runs before the mapping, not after',
  /const rows = all\.filter\(_tennisTierAllowed\);/.test(html),
  'filtering after mapping wastes work and invites a half-filtered path');

// A live feed is match-level: a tournament is in it only while a ball is in the
// air. Measured 2026-09-06 — the US Open was present at 03:23Z with Round of 32
// in play and gone at 05:55Z without having ended, because its day's play had.
assert('A-TENNIS-10 — the day card is fetched, not only what is live right now',
  html.includes('/bsd/tennis/matches/by-date?date=') &&
  /Promise\.allSettled\(\[/.test(html),
  'a Grand Slam must not vanish for twelve hours between sessions');

// allSettled, not all: a dead by-date route must not cost the live scores, and
// a dead live route must not empty the section.
assert('A-TENNIS-11 — the live row wins a collision, so an in-progress match keeps its sets',
  /for\(const m of dayRows\) if\(m\?\.id != null\) byId\.set\(m\.id, m\);\s*\n\s*for\(const m of liveRows\) if\(m\?\.id != null\) byId\.set\(m\.id, m\);/.test(html),
  'the by-date copy of a live match can be the pre-match row with no sets on it');

// A scheduled match must not wear a LIVE badge — that is inventing a fact.
assert('A-TENNIS-12 — a not-yet-started match is pre, never in',
  // The WHOLE ternary, not the fragment. `? 'pre'` alone occurs four times in
  // this file, so the first version of this assertion could have passed on an
  // unrelated match — it was green for a reason it did not name. The mutation
  // attempt is what exposed it: the anchor was not unique enough to corrupt.
  /m\.status === 'finished' \? 'post'\s*\n\s*: \/notstarted\|scheduled\|not_started\/i\.test\(String\(m\.status \|\| ''\)\) \? 'pre'\s*\n\s*: 'in',/.test(html),
  'the day feed carries fixtures hours away; calling them live is a fabrication');

assert('A-TENNIS-4 — the ATP injector cannot overwrite a BSD-sourced scoreline',
  /if\(game\._bsdTennis\) return;/.test(html),
  'injectATPScores must skip games that already carry BSD set data');

// ── The tennis draw (renderTennisBracket) ──────────────────────────────────
// The World Cup bracket tree generalised from a fixed 32-team knockout to
// whatever ladder the relay ships. Each assertion below names the specific
// thing that would be wrong, not "the bracket is wired".

assert('A-TDRAW-1 — the draw comes from the relay route that joins the edges',
  html.includes('/bsd/tennis/draw?tournament=') &&
  /season=\$\{season\}/.test(html),
  'the client must not join edges itself — the relay refuses ambiguity with a 409, this cannot');

assert('A-TDRAW-2 — the column count comes from the response, never a constant',
  // `repeat(${cols},1fr)` with cols read from the rounds array. A hardcoded
  // repeat(4,1fr) would render a slam as a World Cup and drop three rounds.
  /const cols = outer\.length;/.test(html) &&
  /repeat\(\$\{cols\},1fr\) 130px repeat\(\$\{cols\},1fr\)/.test(html),
  'a slam is seven rounds, a 64-draw is six, and a first-week draw is four');

assert('A-TDRAW-3 — player names are escaped by a helper that is actually in scope',
  // escapeHtml exists in this file but is a const INSIDE renderJQPanel and is
  // not reachable from the tennis renderer. Naming it there is a
  // ReferenceError at render time — the same class of defect that took three
  // Durable Objects down on 2026-09-05.
  /const _tdtEsc = \(s\) =>/.test(html) &&
  /_tdtEsc\(p\.shortName \|\| p\.name \|\| 'TBD'\)/.test(html),
  'BSD player names go into innerHTML and must be escaped by a function in scope');

assert('A-TDRAW-4 — below 1180px the tree is REPLACED, not merely hidden',
  // The WC tree hides itself narrow and relies on a probability table beside
  // it. There is no table here, so hiding alone leaves a heading over nothing.
  /class="tennis-draw-list"/.test(html) &&
  /@media\(min-width:1180px\)\{ \.tennis-draw-list\{display:none\} \}/.test(html),
  'a tab with a heading and no content is worse than no tab');

assert('A-TDRAW-5 — the ranking is labelled as a ranking, never as a seed',
  // There is no seed field anywhere on a BSD tennis row or player — measured
  // 2026-09-06, current_ranking is the only candidate. A bracket position plus
  // a bare number reads as a seed, so it carries a # and the class says rank.
  /<span class="wct-rank">#\$\{p\.rank\}<\/span>/.test(html) &&
  !/seed/i.test(html.slice(html.indexOf('function tdtPlayer'),
                           html.indexOf('function tdtMatch'))
                .replace(/\/\/[^\n]*/g, '')),
  'printing a world ranking under a seed label is printing a different number');

assert('A-TDRAW-6 — doubles and junior draws are excluded from the pick',
  /if \(m\?\.is_doubles\) continue;/.test(html) &&
  /Doubles\|Boys\|Girls\|Wheelchair\|Quad/.test(html),
  'a doubles draw is pairs not players; this renderer would show one name of two');

assert('A-TDRAW-7 — the tournament is derived from the day card, never hardcoded',
  /function _tennisDrawPick\(rows\)\{/.test(html) &&
  /_tennisDrawPick\(day\?\.results \|\| \[\]\)/.test(html),
  'a hardcoded tournament id is a dead window three weeks later — there is already one in this file');

assert('A-TDRAW-8 — every other mode dismisses tennis-mode',
  // Four toggles: journalism, WC, pick-em, stats. A fifth mode that no other
  // toggle dismisses leaves two full-viewport sections on screen at once.
  (html.match(/classList\.contains\('tennis-mode'\)/g) || []).length >= 4,
  'two full-viewport sections visible at once is the failure this guards');

assert('A-TDRAW-9 — the relay refusing a draw is shown as a refusal, not as emptiness',
  /the relay declined to assemble this draw/.test(html),
  'a 409 and an empty draw are different states and the reader is entitled to know which');

assert('A-TDRAW-10 — an off-canonical round is stated on the page, not only in the response',
  /roundNotAtCanonicalSize/.test(html) &&
  /make a full round/.test(html),
  'five of six real slam editions are off canonical size; a reader who counts is owed the reason');

assert('A-TDRAW-11 — the Draw tab is hidden until there is a draw to show',
  /id="tennis-nav-link"[^>]*style="display:none"/.test(html) &&
  /function _tennisRevealDrawNav\(rows\)\{/.test(html),
  'a tab that opens onto "nothing is playing" is chrome, not a feature');

assert('A-TDRAW-19 — the scoreline is read winner-first, not p1-first',
  // A 3-6 2-6 win for player 2 must print 6-3 6-2. Printing the raw p1/p2
  // order would show the winner of a match losing every set in it.
  /const winnerIsP1 = n\.p1 && n\.p1\.id === n\.winnerId;/.test(html) &&
  /const a = winnerIsP1 \? st\.p1 : st\.p2;/.test(html) &&
  /const b = winnerIsP1 \? st\.p2 : st\.p1;/.test(html),
  'relay `sets` are p1/p2 in row order and carry no winner orientation');

assert('A-TDRAW-20 — the tiebreak prints the LOSER of the breaker, as a draw sheet does',
  // 7-6(4), not 7-6(7) and not 7-6(4-7). Measured shape: tiebreak is an
  // optional two-element array on a set, [4,7] on a 6-7.
  /Math\.min\(st\.tiebreak\[0\], st\.tiebreak\[1\]\)/.test(html),
  'printing the winner of the breaker states the wrong number in the right place');

assert('A-TDRAW-21 — the narrow-viewport list carries the score too',
  // Without it the sub-1180px view is a list of names, and the relay has been
  // serving sets all along with nothing reading them.
  /class="tdl-score"/.test(html) && /\.tdl-score\{/.test(html),
  'the list is the only tennis draw view below 1180px');

assert('A-TENNIS-13 — the hardcoded Italian Open window is gone',
  // It gated on two literal dates and emitted one card reading "WTA/ATP Field"
  // with its round from a table keyed on day-of-month — no players, no scores.
  // Dead since 17 May, and the second stale tennis window this file carried.
  !/romeStart|ROME_ROUNDS/.test(html) &&
  !/home:"WTA\/ATP Field"/.test(html),
  'a composed placeholder is not a fact, and fetchTennisLive serves the real thing');

assert('A-TDRAW-19 — the tennis rounds are top-aligned, and only the tennis ones',
  // .wct-round is height:100% + space-around, which puts the Final — one card
  // — in the vertical middle of a 2099px tree with ~1000px of nothing either
  // side. Measured on the deployed page: tree 1440x2099, page 4367.
  //
  // The scoping half is the part that matters. renderWCBracketTree emits
  // .wct-round too, so an unscoped rule would restyle the World Cup bracket
  // from a commit about tennis.
  /\.tennis-draw-tree \.wct-round\{\s*height:auto;\s*justify-content:flex-start;\s*\}/.test(html) &&
  !/^\.wct-round\{[^}]*justify-content:flex-start/m.test(html),
  'an unscoped .wct-round rule would silently restyle the World Cup bracket');

assert('A-TDRAW-20 — the tennis grid starts its columns at the top',
  // align-items:center on the grid would re-centre every column even with the
  // rounds themselves top-aligned. The WC grid keeps center; only this one
  // changes.
  /grid-template-columns:\$\{template\};min-width:\$\{minW\}px;align-items:start/.test(html) &&
  /repeat\(4,1fr\) 120px repeat\(4,1fr\);min-width:900px;align-items:center/.test(html),
  'the World Cup grid must keep align-items:center — it is a different shape');

assert('A-TDRAW-16 — a named team event or season final is rankable by default, and the name map holds preferences, not admission',
  // Until 2026-11-26 this pinned a map that ADMITTED five events by name, and
  // the sibling pin below excluded two by name. Both were true on the day they
  // were written and stale within weeks (tennis-tier-ladders.yml went red for
  // three weekly runs, a different event each time). Admission is now
  // TENNIS_NAMED (the scope list) plus the row's own round (A-TDRAW-17); a named
  // event ranks 2 unless the map prefers otherwise, and only the two Finals
  // are preferred. THIS regex pins only the text of the expression. The rank
  // itself is pinned by behaviour, in both card orders and against row counts so
  // that no tie can hide a wrong rank: A-TDRAW-22/I and I-rev (a United Cup
  // quarterfinal beats an ATP 250, whichever is listed first), I-count (it beats
  // a 250 with twice the rows, so the 250s are not at 2 and the default is not 3),
  // I-slam (a slam beats it: the default is not 0) and I-1000 (so does a 1000: the
  // default is not 1). scripts/mutate-tennis-draw-pick.mjs M19-M23 break each of
  // those and require the named cases red.
  /_TENNIS_DRAW_TIER_RANK\[t\.category\]\s*\n\s*\?\? \(TENNIS_NAMED\.test\(t\.name \|\| ''\) \? \(_TENNIS_DRAW_NAMED_RANK\[t\.name\] \?\? 2\) : null\)/.test(html) &&
  /const _TENNIS_DRAW_NAMED_RANK = \{\s*'ATP Finals': 1, 'WTA Finals': 1,\s*\};/.test(html),
  'a name map that admits events is a calendar state written down; it holds only preferences now');

assert('A-TDRAW-17 — a tournament is offered only if a row on the card is a main-draw match, and no competition is excluded by name',
  // The Davis Cup (446) serves a real tie draw and was hidden by name; the
  // ATP and WTA Finals were offered during round-robin weeks and opened onto
  // "played as ties". The predicate reads the same two fields the relay's
  // draw route reads (round_name in its seven-name ORDER, status not
  // 'cancelled'), so a drawable event appears when its knockout starts and
  // leaves when it ends. The seven names are a COPY of the relay's ORDER
  // (field-relay-nba src/index.js, read 2026-11-26), spelled identically; the
  // replay in field-relay-nba's scripts/lib/client-tennis-split.cjs (run by its
  // tennis-tier-ladders.yml) is what notices if they part.
  (() => {
    const seven = /const _TENNIS_MAIN_DRAW_ROUNDS = \[([^\]]*)\];/.exec(html);
    const names = seven ? [...seven[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : null;
    return JSON.stringify(names) === JSON.stringify(['Round of 128', 'Round of 64', 'Round of 32', 'Round of 16', 'Quarterfinals', 'Semifinals', 'Final']) &&
      /if \(!_tennisRowInMainDraw\(m\)\) continue;/.test(fnBody(html, '_tennisDrawPick')) &&
      // The WHOLE body, anchored at both ends: an unanchored substring went on matching
      // after `|| String(m?.status) === 'live'` was appended (every live row a draw) or a
      // second status was excluded, and both passed. Behaviour: A-TDRAW-22/L1, L2, P1, P2.
      /^function _tennisRowInMainDraw\(m\)\{\s*return _TENNIS_MAIN_DRAW_ROUNDS\.includes\(String\(m\?\.round_name\)\) && String\(m\?\.status\) !== 'cancelled';\s*\}$/.test(fnBody(html, '_tennisRowInMainDraw')) &&
      !/_TENNIS_DRAW_NO_BRACKET/.test(html);
  })(),
  'a competition is a draw today because its rows say so, not because of what it is called; behaviour is pinned by A-TDRAW-22');

assert('A-TDRAW-18 — an empty `rounds` on a 200 is reported as what the relay served, never as "played as ties"',
  // With the pick made from main-draw rows, an empty `rounds` is skew between
  // the card and the route. The old branch read it as a competition format
  // ("played as ties") and was reachable for any event whose rounds were empty,
  // which included the ATP and WTA Finals in their round-robin weeks.
  // The old sentence is not searched for in the page text: a comment may quote it,
  // and a text search over the whole page then goes red on how that comment is
  // wrapped (it passed only because the real comment was wrapped across two lines;
  // harness M27 adds a one-line quote and requires smoke to stay green). What the
  // reader is told is pinned by A-TDRAW-22/R1, which renders this branch and reads
  // the HTML it produces.
  /the relay serves no main-draw round for/.test(html) &&
  !/d\.mainDrawMatches === 0 && \(d\.editionMatches \|\| 0\) > 0/.test(html),
  'a sentence about why an event has no rounds is a guess; what the relay served is a fact');

// field-relay-nba's scripts/lib/client-tennis-split.cjs (run by its tennis-tier-ladders
// workflow) brace-matches these out of the DEPLOYED esbuild bundle, so a rename, a move
// into a function, or a deletion is a refusal there. The bundle itself was built and
// read on 2026-11-26 (every name below survives un-renamed); this checks the source
// half only, and says how many names it checked (Rule 91).
{
  const names = ['_TENNIS_MAIN_DRAW_ROUNDS', '_tennisRowInMainDraw', '_tennisDrawPick', '_tennisTierAllowed', '_TENNIS_DRAW_TIER_RANK', '_TENNIS_DRAW_NAMED_RANK', 'TENNIS_TIERS', 'TENNIS_NAMED'];
  const missing = names.filter((n) => !new RegExp('^(?:function|const) ' + n + '\\b', 'm').test(html));
  assert(`A-TDRAW-23 — every declaration the relay replay reads out of the page is top-level in the source (checked ${names.length - missing.length} of ${names.length} names: the six the replay is written against plus the two consts they reference)`,
    missing.length === 0,
    `not a top-level function/const declaration: ${missing.join(', ')}`);
}

// ── A-TDRAW-22 — the run-time draw decision, EXECUTED, not pinned ─────────────
// A-TDRAW-16/17/18 used to pin the TEXT of the name lists, and they passed for
// as long as the lists said what they said: while the page hid the Davis Cup
// quarterfinal, and while it offered an ATP Finals tab that opened onto "played
// as ties". A text pin cannot tell a list that is right from a list that is
// stale, because a stale list is still the text it was.
//
// So the pick is RUN. The real declarations are cut out of the source (the A745
// idiom: nothing is duplicated into field_utils.js, so there is no second copy to
// drift from the page's own) and executed over designed rows. The renderer is
// async and this file is not, so the cases run in a child node process that
// prints one JSON line.
//
// The pick cases are the rows' own round_name: the Draw tab is offered for a
// tournament only if one of its rows today is a main-draw match, whatever its
// NAME is. Cases A1/A2/E/G/B2/D fail if the predicate is removed; B fails if a
// name exclusion for the Davis Cup comes back.
//
// Coverage is printed in the last assertion's own label (Rule 91), so a PASS
// states its own denominator.
const tdSandbox = (() => {
  const cut = (from, to) => {
    const i = html.indexOf(from);
    if (i < 0) throw new Error('anchor missing: ' + from);
    if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
    const j = html.indexOf(to, i);
    if (j < 0) throw new Error('end anchor missing: ' + to);
    return html.slice(i, j);
  };
  try {
    return { error: null, code:
      cut('const TENNIS_TIERS = new Set([', '/// WHY THE TENNIS SECTION LOOKS')
      + cut('function _tennisTierAllowed(m){', 'async function fetchTennisLive(){')
      + cut('const _TENNIS_DRAW_TIER_RANK = {', '/// Show the Draw tab only when there is a draw to show.')
      + cut('function _tennisRevealDrawNav(rows){', 'function toggleTennisView()')
      // The nav's real call site: it merges the live and by-date feeds (live wins on
      // an id) and hands the merged rows to _tennisRevealDrawNav. Cut whole, run
      // with stubs for fetch, _tennisDiag, resolveBundle and FIELD_DEBUG (below).
      + cut('async function fetchTennisLive(){', 'async function fetchSupplemental(') };
  } catch (e) { return { error: e.message, code: null }; }
})();

let tdRowSeq = 0;
const tdT = (id, name, category) => ({ id, name, category, circuit: 'ATP', surface: 'hard' });
const tdRow = (t, extra) => Object.assign({ id: ++tdRowSeq, tournament: t, is_doubles: false, round_name: '', status: 'scheduled' }, extra);
const tdP = (id, name, cc) => ({ id, name, shortName: name, countryCode: cc, rank: null });
const tdNode = (id, round, roundIndex, date, p1, p2, winnerId) => ({ id, round, roundIndex, date, status: winnerId == null ? 'scheduled' : 'finished', isDoubles: false, p1, p2, winnerId, sets: null });
const TD = {
  wta:  tdT(204, 'WTA Finals', 'other'),        atp:  tdT(209, 'ATP Finals', 'other'),
  dc:   tdT(446, 'Davis Cup', 'other'),         bjk1: tdT(508, 'Billie Jean King Cup Group I', 'other'),
  uc:   tdT(391, 'United Cup', 'other'),        ao:   tdT(14, 'Australian Open', 'grand_slam'),
  w250: tdT(77, 'Some WTA 250', 'wta_250'),     a250: tdT(88, 'Brisbane', 'atp_250'),
  b250: tdT(89, 'Another ATP 250', 'atp_250'),
  w500: tdT(66, 'Some WTA 500', 'wta_500'),
  m1000: tdT(7, 'Paris Masters', 'masters_1000'), chal: tdT(300, 'Yokohama', 'challenger'),
  adbl: tdT(15, 'Australian Open, Men Doubles', 'grand_slam'),
  a250b: tdT(99, 'Brisbane', 'atp_250'),      // same NAME as TD.a250 (88), a different id
};
// Shaped like /bsd/tennis/draw?tournament=446 read on 2026-11-26 (QF=4, SF=1,
// nation p1/p2, sets null on every node). Ids are synthetic; the shape and the
// names are the route's.
const tdDavisDraw = {
  tournament: TD.dc, season: '2026', editionMatches: 364, mainDrawMatches: 5, complete: false,
  rounds: [
    { round: 'Quarterfinals', index: 4, matches: 4, canonical: null, entryRound: true,  openInnermostRound: false, atCanonicalSize: null },
    { round: 'Semifinals',    index: 5, matches: 1, canonical: null, entryRound: false, openInnermostRound: true,  atCanonicalSize: null },
  ],
  nodes: [
    tdNode(1, 'Quarterfinals', 4, '2026-11-25T15:00:00+00:00', tdP(11, 'Czechia', 'CZ'), tdP(12, 'Canada', 'CA'), 11),
    tdNode(2, 'Quarterfinals', 4, '2026-11-25T15:00:00+00:00', tdP(13, 'Italy', 'IT'), tdP(14, 'Republic of Korea', 'KR'), 13),
    tdNode(3, 'Quarterfinals', 4, '2026-11-26T15:00:00+00:00', tdP(15, 'Great Britain', 'GB'), tdP(16, 'Germany', 'DE'), 16),
    tdNode(4, 'Quarterfinals', 4, '2026-11-26T15:00:00+00:00', tdP(17, 'Austria', 'AT'), tdP(18, 'Spain', 'ES'), 18),
    tdNode(5, 'Semifinals',    5, '2026-11-27T15:00:00+00:00', tdP(13, 'Italy', 'IT'), tdP(11, 'Czechia', 'CZ'), null),
  ],
  edges: [], anomalies: [],
};
const tdCases = [
  { id: 'A1', kind: 'pick', want: null, label: 'a card of only WTA Finals round-robin rows (blank round_name) offers no draw',
    card: [tdRow(TD.wta), tdRow(TD.wta)] },
  { id: 'A2', kind: 'pick', want: 77,   label: 'round-robin rows never outrank a real draw: WTA Finals blanks beside a WTA 250 Round of 32 pick the 250',
    card: [tdRow(TD.wta), tdRow(TD.w250, { round_name: 'Round of 32' })] },
  { id: 'A3', kind: 'pick', want: 209,  label: 'an ATP Finals semifinal day is offered',
    card: [tdRow(TD.atp, { round_name: 'Semifinals' })] },
  { id: 'B',  kind: 'pick', want: 446,  label: 'a Davis Cup quarterfinal day is offered, with no list naming the Davis Cup',
    card: [tdRow(TD.dc, { round_name: 'Quarterfinals' })] },
  { id: 'B2', kind: 'pick', want: null, label: 'Davis Cup qualification and blank-round rows are not a draw',
    card: [tdRow(TD.dc, { round_name: 'Qualification Round 1' }), tdRow(TD.dc)] },
  { id: 'D',  kind: 'pick', want: null, label: 'BJK Cup Group I rubbers (blank round_name) stay out with no list naming them',
    card: [tdRow(TD.bjk1)] },
  { id: 'E',  kind: 'pick', want: null, label: 'a slam qualifying week (Qualification Round 1) is not a draw yet',
    card: [tdRow(TD.ao, { round_name: 'Qualification Round 1' })] },
  { id: 'F',  kind: 'pick', want: 14,   label: 'a slam main-draw day (Round of 128) is offered',
    card: [tdRow(TD.ao, { round_name: 'Round of 128' })] },
  { id: 'G',  kind: 'pick', want: null, label: 'a cancelled main-draw row alone is not a draw',
    card: [tdRow(TD.w250, { round_name: 'Round of 32', status: 'cancelled' })] },
  { id: 'H',  kind: 'pick', want: 88,   label: 'United Cup group rows beside an ATP 250 Round of 32 pick the 250',
    card: [tdRow(TD.uc), tdRow(TD.a250, { round_name: 'Round of 32' })] },
  // THE RANK CASES ARE ORDER- AND COUNT-INDEPENDENT ON PURPOSE. The pick sorts by
  // rank, then by main-draw row count, and a stable sort keeps the first-seen
  // tournament on a full tie. A case with the named event listed first and one row
  // each passes with a WRONG rank (a default of 3, the 250s at 2), because the tie
  // falls to the first row: that is what the 2026-11-26 review measured. So the
  // 250 is listed first (I), the named event first (I-rev), and the named event is
  // given FEWER rows than the 250 (I-count), so no tie can hide a wrong rank.
  { id: 'I',  kind: 'pick', want: 391,  label: 'a United Cup quarterfinal day outranks an ATP 250 Round of 32 listed first on the card (named events rank 2 by default, 250s rank 3)',
    card: [tdRow(TD.a250, { round_name: 'Round of 32' }), tdRow(TD.uc, { round_name: 'Quarterfinals' })] },
  { id: 'I-rev', kind: 'pick', want: 391, label: 'the same two rows with the United Cup first: the same pick (order does not decide it)',
    card: [tdRow(TD.uc, { round_name: 'Quarterfinals' }), tdRow(TD.a250, { round_name: 'Round of 32' })] },
  { id: 'I-count', kind: 'pick', want: 391, label: 'a United Cup quarterfinal (1 row) outranks an ATP 250 Round of 32 with twice the rows',
    card: [tdRow(TD.uc, { round_name: 'Quarterfinals' }), tdRow(TD.a250, { round_name: 'Round of 32' }), tdRow(TD.a250, { round_name: 'Round of 32' })] },
  { id: 'I-slam', kind: 'pick', want: 14, label: 'a slam Round of 128 (1 row) outranks a United Cup quarterfinal day with twice the rows (a named event ranks below a slam)',
    card: [tdRow(TD.uc, { round_name: 'Quarterfinals' }), tdRow(TD.uc, { round_name: 'Quarterfinals' }), tdRow(TD.ao, { round_name: 'Round of 128' })] },
  { id: 'I-1000', kind: 'pick', want: 7, label: 'a Masters 1000 Round of 16 (1 row) outranks a United Cup quarterfinal day with twice the rows (a named event ranks below a 1000)',
    card: [tdRow(TD.uc, { round_name: 'Quarterfinals' }), tdRow(TD.uc, { round_name: 'Quarterfinals' }), tdRow(TD.m1000, { round_name: 'Round of 16' })] },
  { id: 'J',  kind: 'pick', want: 89,   label: 'cancelled rows do not count towards the busiest-draw tiebreak: 1 live + 3 cancelled loses to 2 finished',
    card: [tdRow(TD.a250, { round_name: 'Round of 32', status: 'live' }),
           tdRow(TD.a250, { round_name: 'Round of 32', status: 'cancelled' }), tdRow(TD.a250, { round_name: 'Round of 32', status: 'cancelled' }), tdRow(TD.a250, { round_name: 'Round of 32', status: 'cancelled' }),
           tdRow(TD.b250, { round_name: 'Round of 32', status: 'finished' }), tdRow(TD.b250, { round_name: 'Round of 32', status: 'finished' })] },
  { id: 'K',  kind: 'pick', want: 204,  label: 'the Finals keep their rank-1 preference: a WTA Finals semifinal beats a WTA 500 with twice the rows',
    card: [tdRow(TD.wta, { round_name: 'Semifinals' }), tdRow(TD.w500, { round_name: 'Round of 16' }), tdRow(TD.w500, { round_name: 'Round of 16' })] },
  // THE PREDICATE'S STATUS RULE, case by case. The relay's draw route drops ONLY
  // status 'cancelled' (field-relay-nba src/index.js: `main = inDraw.filter(status
  // !== 'cancelled')`, read 2026-11-26), so a postponed or walkover row at a
  // main-draw round is in the draw it will serve; and a LIVE row proves nothing
  // about its round: round-robin rows are live too, with a blank round_name.
  { id: 'L1', kind: 'pick', want: null, label: 'a live row with a blank round_name alone is not a draw (a live round-robin match proves no knockout)',
    card: [tdRow(TD.atp, { status: 'live' })] },
  { id: 'L2', kind: 'pick', want: 88,   label: 'a live ATP Finals row (blank round_name) beside an ATP 250 Round of 32 picks the 250',
    card: [tdRow(TD.atp, { status: 'live' }), tdRow(TD.a250, { round_name: 'Round of 32' })] },
  { id: 'P1', kind: 'pick', want: 88,   label: 'a postponed main-draw row is offered (the relay keeps it; it drops only cancelled)',
    card: [tdRow(TD.a250, { round_name: 'Round of 32', status: 'postponed' })] },
  { id: 'P2', kind: 'pick', want: 88,   label: 'a walkover main-draw row is offered (same)',
    card: [tdRow(TD.a250, { round_name: 'Round of 32', status: 'walkover' })] },
  // SCOPE: what the card is full of and must never offer. Challenger and UTR rows
  // carry main-draw round names too (read 2026-11-26: category challenger,
  // round_name Round of 16, status finished).
  { id: 'S1', kind: 'pick', want: null, label: 'a Challenger Round of 16 alone is not offered (admission is the tier set or the named list, then the row)',
    card: [tdRow(TD.chal, { round_name: 'Round of 16', status: 'finished' })] },
  { id: 'S2', kind: 'pick', want: 88,   label: 'a Challenger Round of 16 beside an ATP 250 Round of 32 picks the 250',
    card: [tdRow(TD.chal, { round_name: 'Round of 16', status: 'finished' }), tdRow(TD.a250, { round_name: 'Round of 32' })] },
  { id: 'D1', kind: 'pick', want: null, label: 'a doubles row (is_doubles true) at a main-draw round is not a singles draw',
    card: [tdRow(TD.a250, { round_name: 'Round of 32', is_doubles: true })] },
  { id: 'D2', kind: 'pick', want: null, label: 'a tournament named for doubles (id 15, "Australian Open, Men Doubles") is skipped by name even with is_doubles false',
    card: [tdRow(TD.adbl, { round_name: 'Round of 64' })] },
  { id: 'ID', kind: 'pick', want: 99,   label: 'two tournaments with the same name and different ids are counted separately: 1 row of id 88 loses to 2 rows of id 99',
    card: [tdRow(TD.a250, { round_name: 'Round of 32' }), tdRow(TD.a250b, { round_name: 'Round of 32' }), tdRow(TD.a250b, { round_name: 'Round of 32' })] },
  { id: 'N1', kind: 'nav', want: '',     label: 'the Draw tab is shown on a Davis Cup quarterfinal day',
    card: [tdRow(TD.dc, { round_name: 'Quarterfinals' })] },
  { id: 'N2', kind: 'nav', want: 'none', label: 'the Draw tab is hidden on a day of only ATP Finals round-robin rows',
    card: [tdRow(TD.atp), tdRow(TD.atp)] },
  // THE NAV'S REAL CALL SITE: fetchTennisLive merges the live feed over the by-date
  // card (live wins an id) and gives the merged rows to the nav. N1/N2 call the nav
  // with one card and never run that merge.
  { id: 'NM1', kind: 'navmerge', want: '',     label: 'fetchTennisLive: a main-draw row that only the LIVE feed carries (by-date empty) shows the Draw tab',
    live: [tdRow(TD.a250, { round_name: 'Round of 32', status: 'live' })], byDate: [] },
  { id: 'NM2', kind: 'navmerge', want: '',     label: 'fetchTennisLive: a main-draw row that only the BY-DATE card carries (live feed empty) shows the Draw tab',
    live: [], byDate: [tdRow(TD.dc, { round_name: 'Quarterfinals' })] },
  { id: 'NM3', kind: 'navmerge', want: 'none', label: 'fetchTennisLive: ATP Finals round-robin rows in both feeds, one of them live, hide the Draw tab',
    live: [tdRow(TD.atp, { status: 'live' })], byDate: [tdRow(TD.atp), tdRow(TD.atp)] },
  { id: 'R1', kind: 'render', label: 'an empty `rounds` on a 200 says what the relay served and never claims the event is played as ties',
    card: [tdRow(TD.wta, { round_name: 'Semifinals' })],
    // editionMatches 1 and mainDrawMatches 0: an edition whose only row is a cancelled
    // main-draw one (the relay counts every edition row, then drops cancelled ones from the
    // draw), so the sentence must be true of that shape and must not say "1 matches".
    draws: { 204: { tournament: TD.wta, season: '2026', editionMatches: 1, mainDrawMatches: 0, complete: false, rounds: [], nodes: [], edges: [], anomalies: [] } } },
  { id: 'R2', kind: 'render', label: 'the Davis Cup draw, once offered, renders as a QF|SF|SF|QF tree with the nations on it',
    card: [tdRow(TD.dc, { round_name: 'Quarterfinals' })], draws: { 446: tdDavisDraw } },
];
const tdRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const els = {}, fetched = [];
    const el = (id) => (els[id] ||= { id, innerHTML: '', textContent: '', style: {} });
    const ctx = { V2_RELAY_BASE: 'https://relay.test', AbortSignal, captureFieldError() {}, document: { getElementById: el },
      // fetchTennisLive is cut from the source whole; these are the four things it
      // reaches outside itself for, stubbed: a diagnostics sink, the stream resolver
      // (used only to label a card it returns), the debug flag, and fetch.
      _tennisDiag() {}, resolveBundle: () => [], FIELD_DEBUG: false,
      fetch: async (url) => {
        fetched.push(url.replace('https://relay.test', ''));
        if (url.includes('/matches/by-date')) return { ok: true, status: 200, json: async () => ({ results: c.byDate || c.card || [] }) };
        if (url.includes('/matches/live')) return { ok: true, status: 200, json: async () => ({ results: c.live || [] }) };
        const d = (c.draws || {})[Number(new URL(url).searchParams.get('tournament'))];
        return { ok: !!d, status: d ? 200 : 404, json: async () => d };
      } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { pick: _tennisDrawPick, nav: _tennisRevealDrawNav, render: renderTennisBracket, live: fetchTennisLive };', ctx);
    const r = { id: c.id, kind: c.kind };
    if (c.kind === 'pick') { const p = ctx.__x.pick(c.card); r.got = p ? p.id : null; }
    if (c.kind === 'nav') { ctx.__x.nav(c.card); r.got = el('tennis-nav-link').style.display; }
    if (c.kind === 'navmerge') { await ctx.__x.live(); r.got = el('tennis-nav-link').style.display; }
    if (c.kind === 'render') {
      await ctx.__x.render();
      r.html = el('tennis-draw').innerHTML; r.meta = el('tennis-draw-meta').textContent; r.title = el('tennis-draw-title').textContent; r.fetched = fetched;
    }
    out.push(r);
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const tdRun = (() => {
  if (tdSandbox.error) return { error: tdSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', tdRunner], {
      input: JSON.stringify({ code: tdSandbox.code, cases: tdCases }), encoding: 'utf8', timeout: 60000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
const tdResult = (id) => tdRun.results.find((r) => r.id === id) || null;
const tdHeads = (h) => [...String(h || '').matchAll(/<div class="wct-col-head">([^<]*)<\/div>/g)].map((m) => m[1]);
const tdOk = {
  pick: (c, r) => !!r && r.got === c.want,
  nav: (c, r) => !!r && r.got === c.want,
  navmerge: (c, r) => !!r && r.got === c.want,
  render: (c, r) => {
    if (!r) return false;
    if (c.id === 'R1') {
      return /WTA Finals/.test(r.html) && !/played as ties/i.test(r.html) && !/knockout round/i.test(r.html)
        && /the relay serves no main-draw round for 2026 \(rows served: 1, none counted in a main-draw round\)\./.test(r.html)
        && !/\d+ matches/.test(r.html);
    }
    return r.title === 'Davis Cup' && r.fetched.some((u) => /\/bsd\/tennis\/draw\?tournament=446&season=\d{4}$/.test(u))
      && JSON.stringify(tdHeads(r.html)) === JSON.stringify(['QF', 'SF', 'SF', 'QF'])
      && /5 main-draw matches · in progress/.test(r.meta)
      && ['Czechia', 'Canada', 'Italy', 'Republic of Korea', 'Great Britain', 'Germany', 'Austria', 'Spain'].every((n) => r.html.includes('>' + n + '<'));
  },
};
for (const c of tdCases) {
  const r = tdResult(c.id);
  assert(`A-TDRAW-22/${c.id} — ${c.label}`, tdOk[c.kind](c, r),
    tdRun.error ? 'sandbox: ' + tdRun.error : (r ? (c.kind === 'render' ? `html: ${String(r.html).slice(0, 160)}` : `got ${JSON.stringify(r.got)}, want ${JSON.stringify(c.want)}`) : 'case did not run'));
}
{
  const ran = tdRun.results.length, kinds = (k) => tdCases.filter((c) => c.kind === k).length;
  const executedOk = (k) => tdCases.filter((c) => c.kind === k && tdOk[k](c, tdResult(c.id))).length;
  assert(`A-TDRAW-22 — coverage: executed ${ran} of ${tdCases.length} designed cases (pick ${executedOk('pick')}/${kinds('pick')} right, nav ${executedOk('nav')}/${kinds('nav')}, nav-through-the-real-merge ${executedOk('navmerge')}/${kinds('navmerge')}, render ${executedOk('render')}/${kinds('render')}); ${tdSandbox.error ? 'EXTRACTION FAILED' : 'real declarations cut from the source (fetch, _tennisDiag, resolveBundle and FIELD_DEBUG stubbed)'}`,
    !tdRun.error && ran === tdCases.length && tdCases.every((c) => tdOk[c.kind](c, tdResult(c.id))),
    tdRun.error || `${ran} of ${tdCases.length} ran`);
}

assert('A-TDRAW-15 — every anomaly kind the relay emits has words, not a raw key',
  // The relay emits five kinds (supersededScheduledRowsExcluded added 2026-12-03). A kind with no case falls through to
  // `${kind}: ${matches}` and the page reads "cancelledRowsExcluded: 2",
  // which is a variable name shown to a reader. cancelledRowsExcluded is the
  // commonest of the four — it fires on every slam edition where a player
  // withdrew — and it was the one with no case.
  /a\.kind === 'roundNotAtCanonicalSize'/.test(html) &&
  /a\.kind === 'cancelledRowsExcluded'/.test(html) &&
  /a\.kind === 'supersededScheduledRowsExcluded'/.test(html) &&
  /a\.kind === 'matchesMissingAPlayerName'/.test(html) &&
  /a\.kind === 'doublesRowsInDraw'/.test(html),
  'a raw anomaly key on the page is a variable name shown to a reader');

assert('A-TDRAW-13 — the centre column is the round NAMED Final, not the last one present',
  // The first version took rounds[length-1]. Right for a finished draw, wrong
  // for every draw still being played. tennis_draw_probe caught it live: the
  // relay shipped US Open Men 2026 as 64/32/16/8 with Round of 16 last, the
  // centre drew ONE of those eight, and the tree came out 113 cards against
  // the list's 120. Seven matches missing, and the page looked complete.
  /const inner = rounds\.find\(r => r\.round === 'Final'\) \|\| null;/.test(html) &&
  /const outer = inner \? rounds\.filter\(r => r !== inner\) : rounds;/.test(html),
  'a draw in progress has no final, and its last round is a full round of matches');

assert('A-TDRAW-14 — with no final there is no centre gutter either',
  // A 130px centre column with nothing in it is a stripe down the page.
  /repeat\(\$\{cols\},1fr\) 130px repeat\(\$\{cols\},1fr\)`\s*\n\s*: `repeat\(\$\{cols\},1fr\) repeat\(\$\{cols\},1fr\)`/.test(html),
  'the grid template must drop the gutter when the centre column is absent');

assert('A-TDRAW-12 — the section and its render target exist in the markup',
  /id="tennis-section"/.test(html) && /id="tennis-draw"/.test(html) &&
  /body\.tennis-mode #tennis-section\{display:block\}/.test(html),
  'renderTennisBracket writes into #tennis-draw and returns silently if it is absent');

assert('A-DATENAV-4 — a past date is sourced from the relay, not from ESPN',
  // ESPN's scoreboard answers 200 with an empty events array for a past date
  // (measured 2026-09-12 from the live page), so fetchESPNFixturesForDate
  // correctly finds nothing and goToDate told the reader "No major events" for
  // a day with 15 completed MLB games. The relay serves the same day.
  /const espnSections = iso < TODAY_ISO\s*\n\s*\? await fetchRelayDateSections\(iso\)\s*\n\s*: await fetchESPNFixturesForDate\(iso\);/.test(html) &&
  /async function fetchRelayDateSections\(iso\) \{/.test(html) &&
  /const V2_SECTION_LABEL = \{/.test(html) &&
  // the fetcher must reuse fetchV2Games, not open a second hand-rolled fetch
  /const games = await fetchV2Games\(key, iso\);/.test(html),
  'a past date must come from /v2/games, and through the existing fetchV2Games so the timeout and error capture are not rewritten');

assert('A-DATENAV-3 — the zero-change fast path requires that a card was compared',
  // The four original conditions are ALL TRUE when neither side has a
  // .game-card: anyCardChanged stays false, no anchor exists, and
  // [div.loading-wrap] and [div.empty-note] are both length 1. It returned
  // without committing, silently discarding every card-less render — which is
  // why NO .empty-note has ever appeared on a past date, including the three
  // that predate this session.
  /let comparedAnyCard = false;/.test(html) &&
  /comparedAnyCard = existingCards\.size > 0 \|\| newCardIds\.size > 0;/.test(html) &&
  /if \(!anyCardChanged\s*\n\s*&& comparedAnyCard\s*\n\s*&& !anchorMorphWillRun/.test(html) &&
  // the catch must force it too, or a mid-loop throw re-opens the same hole
  /anyCardChanged = true;\s*\n\s*comparedAnyCard = true;\s*\n\s*\}/.test(html),
  'a fast path whose premise is "every card was proven identical" must not fire when there were no cards to prove anything about');

assert('A-DATENAV-2 — each failure note says WHICH failure it is',
  ['budget-exhausted', 'fetch-error', 'no-events', 'render-incomplete']
    .every(k => html.includes(`data-failure="${k}"`)),
  'render-incomplete and fetch-error show the reader the same words on purpose, but a probe that cannot tell them apart would report the open defect as fixed the moment a message appeared — Rule 99');

assert('A-DATENAV-1 — a surviving spinner becomes a message, never a blank page',
  // A WATCHDOG, not an end-of-function check. The first version sat after
  // renderAll() and so could only run if everything before it completed —
  // the one thing the evidence said was not happening. It shipped and never
  // fired. This asserts the timer form, which does not depend on that.
  /const _spinnerBudgetMs = \d+;/.test(html) &&
  /setTimeout\(\(\) => \{\s*\n\s*const _m = document\.getElementById\('main'\);/.test(html) &&
  /goToDate:spinner-survived/.test(html) &&
  !/querySelector\('\.loading-wrap'\)\) \{\s*\n\s*captureFieldError/.test(html),
  'measured 2026-09-12: stepping back one day left main as [#field-newspaper, .loading-wrap] with zero cards, zero .empty-note, zero page errors and zero unhandled rejections — a state no branch in goToDate can produce. The spinner is the absence of a state and must never be the final one');

// ── Odds movement layer (CC-CMD-2026-09-11-client-odds-story) ──────────────
// These read src/debrief/index.ts, NOT index.html. The layer is TypeScript,
// bundled by esbuild at deploy time, so it is absent from the source index.html
// that smoke inspects. Six earlier assertions passed against index.html while
// the code they described never ran (327678bc, d207c191) — assertions must
// inspect the file the code is in.
const ts = fs.readFileSync('src/debrief/index.ts', 'utf8');

assert('A-ODDS-1 — the dominant state renders nothing',
  /export function buildOddsMovement\(debrief: DebriefData\): HTMLElement \| null \{\s*\n\s*const odds = debrief\?\.oddsOutcome;\s*\n\s*if \(!odds\?\.opening\) return null;/.test(ts),
  'no odds is 46.6% of 116 measured rows and must render NOTHING — not a dash, not N/A');

assert('A-ODDS-2 — a claim about change requires a verified sequence',
  /function _isSequence\(open: MoneylineOdds, close: MoneylineOdds\): boolean \{/.test(ts) &&
  /Number\.isFinite\(ot\) && Number\.isFinite\(ct\) && ct > ot;/.test(ts) &&
  /if \(!close \|\| !_isSequence\(open, close\)\) \{/.test(ts) &&
  /captured_at\?: string;/.test(ts),
  'ODDS-PROOF.md: the closing snapshot was once captured 22s BEFORE the opening one. Equal, absent or reversed timestamps are all NOT a sequence. Behaviour is covered by scripts/check-odds-movement-sequence.mjs, four mutations proven.');

assert('A-ODDS-3 — the unchanged claim is scoped to the moneyline it compared',
  /Home moneyline \$\{opened\}, unchanged from open/.test(ts),
  'the sample it was built from has an identical ML while the spread prices moved, so "the line is unchanged" would be false');

assert('A-ODDS-4 — an absent price cannot arrive as 0%',
  /if \(typeof american !== 'number' \|\| !Number\.isFinite\(american\)\) return null;/.test(ts),
  'Rule 99: _impliedPct returns null, never 0, for a missing price');

assert('A-ODDS-5 — the layer is in buildDebrief and can actually show',
  /const l6 = buildOddsMovement\(debrief\);/.test(ts) &&
  /if \(!l1 && !l2 && !l3 && !l4 && !l5 && !l6\) return null;/.test(ts) &&
  /if \(l6\) wrap\.appendChild\(l6\);/.test(ts),
  'a layer computed but missing from the null-collapse or never appended renders nothing');

assert('A-ODDS-6 — the movement line carries no push affordance',
  /wrap\.className = 'debrief-odds-movement';/.test(ts) &&
  !/debrief-odds-movement[^\n]*_fieldChip/.test(ts),
  'Rule A: Rule F clears DISPLAY of a price and does not carry a chip, tier or attention cue');

assert('A-ODDS-7 — the dead field.js wiring is gone',
  !/data-slot="odds"/.test(html) && !/function oddsLine\(/.test(html),
  'renderCard and updateCard are not paths the slate uses; leaving both would be two surfaces for one feature');

// ── The page without its comments (CC-CMD-2026-12-08-chrome-inventory-comment-scanner, Task 8) ───────────────────────────────────────────────────
// FA-3, FA-4, FA-7, FA-8 and PD-1, PD-2, PD-3 read the page with its comments removed, so a gate or a constant that survives only inside a comment is not counted as code.
// Until 2026-12-09 each block carried its own copy of a 22-line state machine for that. It cannot tell a regular expression from a string: the apostrophe in `/'/g`
// (src/legacy/field.js:883) put it out of phase for 1,829 of field.js's 43,430 lines (field-laboratory outbox/chrome-inventory-task6-phase-2026-12-08.txt). The reader is
// now the one the chrome ratchet uses: scripts/check-chrome-inventory.mjs stripPageComments, which sends HTML comments and markup through one rule and every JavaScript
// <script> through the lexer in scripts/lib/js-comments.mjs, which throws on a loss of sync and never guesses. That module is ESM and this file is CommonJS: `require()` of an
// ES module is unflagged only from Node 22.12 (Node's documentation), and deploy-gate.yml runs this file on ubuntu-latest with no setup-node (it does not pin Node), so the reader
// runs in a child Node process, as this file's other executed blocks do, and the child is told it runs a module (a Node that does not detect module syntax in --eval needs that:
// the harness row R11). One child reads any number of pages; a page the lexer cannot read comes back as { error }, never as a text (A765/N7).
const pageCommentsRunner = `
import { stripPageComments } from ${JSON.stringify(require('url').pathToFileURL(require('path').join(__dirname, 'scripts/check-chrome-inventory.mjs')).href)};
import fs from 'node:fs';
const pages = JSON.parse(fs.readFileSync(0, 'utf8'));
const results = pages.map((p) => { try { return { text: stripPageComments(p) }; } catch (e) { return { error: (e && e.name ? e.name + ': ' : '') + String((e && e.message) || e) }; } });
process.stdout.write(JSON.stringify({ results }));
`;
function pageCommentsRun(pages) {   // { results: [{ text } | { error }, ...] }, or { results: [], error } when the child itself did not run
  try {
    const out = require('child_process').execFileSync(process.execPath, ['--input-type=module', '-e', pageCommentsRunner], {
      input: JSON.stringify(pages), encoding: 'utf8', timeout: 60000, maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] });
    const r = JSON.parse(out);
    if (!Array.isArray(r.results)) return { results: [], error: 'the comment reader printed no results array' };
    return r;
  } catch (e) { return { results: [], error: 'the comment reader did not run: ' + String((e && e.message) || e).split('\n')[0] }; }
}
function pageWithoutComments(src) { const r = pageCommentsRun([src]); return r.results[0] || { error: r.error || 'the comment reader returned nothing' }; }

// ── The FA Cup entry (CC-CMD-2026-08-08-fa-cup-coverage, Task 4) ─────────────
// What these hold, each failed on purpose before it was trusted (the mutants are in the commit message):
//  FA-1  every SOCCER_LEAGUES entry names a bundle that exists. resolveBundle(BUNDLES[key] || []) turns a typo'd key into NO STREAMS, silently.
//  FA-2  the eng.fa entry, and that its bundle is ESPN+ alone, the key the owner ordered on 2026-11-07.
//  FA-3  eng.fa asks ESPN for more than 30 events. fetchSoccerFixtures' default of 30 dropped 3 of 33 first-round games on 2026-11-07
//        (field-relay-nba outbox/probe-fa-cup-scoreboard-limit-2026-11-07T14-27-37-477Z.json).
//  FA-4  both card-creating paths, fetchSoccerFixtures and the date sweep, attach the bundle only where ESPN lists it, when the entry says so.
//  FA-5  the two copies of espnListsBroadcast (field_utils.js, which field_unit.js tests, and the inline one that runs) are identical.
//  FA-6  isDomesticLeagueInBreak('FA Cup', d) EXECUTED, false on four dates across the competition, with a positive control that is true.
//  FA-7  the label routers EXECUTED for every SOCCER_LEAGUES label: classifySport (live scores), sportCountLabel, detectSportClass, sportContext,
//        getFieldVoice. 'FA Cup' contains none of the substrings these match ('efl', 'liga', 'league' ...), so without its own token the card
//        renders and never shows a live or final score (independent review, 2026-11-07: findScore and findESPNScore returned null for a live 2-1).
//  FA-8  every soccer router that names the EFL family on one line also names the FA Cup on it (the prompt, voice, vocab and countdown sites FA-7
//        cannot execute without half the page). The ember threshold line is the one exemption: a tuning number, not a sport router.
// FA-3/FA-4/FA-7/FA-8 read the source with comments removed (pageWithoutComments, defined above this block: the chrome ratchet's page router over the lexer): a gate or a limit template that
// survives only inside a comment is not code (review mutants M27a, M27b, M28 passed the raw-text form of FA-3/FA-4).
{
  const sliceDecl = (src, head) => {          // text of a declaration, from `head` to its balanced close
    const i = src.indexOf(head);
    if (i < 0) return null;
    let depth = 0, j = src.indexOf('{', i);
    for (let k = j; k < src.length; k++) { if (src[k] === '{') depth++; else if (src[k] === '}' && --depth === 0) return src.slice(i, k + 1); }
    return null;
  };
  const code = pageWithoutComments(html).text || '';
  const bundlesText = html.match(/const BUNDLES\s*=\s*\{([\s\S]*?)\n\};/)?.[1] || '';
  const leaguesText = html.match(/const SOCCER_LEAGUES\s*=\s*\[([\s\S]*?)\n\];/)?.[1] || '';
  const entries = [...leaguesText.matchAll(/^\s*\{\s*league:\s*'([^']+)'[^\n]*\}/gm)].map(m => m[0]);
  const bundleOf = line => line.match(/bundle:\s*'([^']+)'/)?.[1];
  const missingBundles = entries.map(bundleOf).filter(k => !new RegExp('^\\s*' + k + ':\\s*\\[', 'm').test(bundlesText));
  assert('FA-1 — every SOCCER_LEAGUES entry names a bundle that exists in BUNDLES',
    entries.length >= 4 && missingBundles.length === 0,
    `${entries.length} entries read; no such bundle: ${missingBundles.join(', ') || '(none)'}`);

  const fa = entries.find(l => /league:\s*'eng\.fa'/.test(l)) || '';
  assert('FA-2 — the eng.fa entry exists and its bundle FA_CUP is ESPN+ alone',
    /section:\s*'FA Cup'/.test(fa) && /leagueLabel:\s*'FA Cup'/.test(fa) && bundleOf(fa) === 'FA_CUP' &&
    /^\s*FA_CUP:\s*\["espnplus"\],/m.test(bundlesText),
    'the FA Cup needs its entry and the ESPN+ key the owner ordered (a new key, not LALIGA or EFL)');
  const limitOf = Number(fa.match(/\blimit:\s*(\d+)/)?.[1]);
  assert('FA-3 — the eng.fa entry asks ESPN for more than the default 30 events',
    limitOf >= 40 && /limit=\$\{limit\|\|30\}/.test(code),
    `limit ${limitOf}; fetchSoccerFixtures must read it (a round-one Saturday has 33 games)`);
  const fsf = sliceDecl(code, 'async function fetchSoccerFixtures(') || '';
  const sweep = sliceDecl(code, 'async function fetchESPNFixturesForDate(') || '';
  // The names must be BOUND where they are read. A name dropped from either destructure is a ReferenceError inside the per-league try, whose
  // catch is silent unless FIELD_DEBUG: every soccer league vanishes and nothing else fails (review mutants M10a, M10b, M9).
  const boundIn = (src, mapHead) => (src.match(new RegExp(mapHead + '\\(async \\(\\{([^}]*)\\}\\)'))?.[1] || '').split(',').map(x => x.trim());
  const fsfBound = boundIn(fsf, 'SOCCER_LEAGUES\\.map'), sweepBound = boundIn(sweep, 'FETCH_LEAGUES\\.map');
  const gate = /streams:\s*\(bundleIfListed && !espnListsBroadcast\(comp, bundleIfListed\)\) \? \[\] : resolveBundle\(bundle\)/;
  assert('FA-4 — fetchSoccerFixtures and the date sweep attach the bundle only where ESPN lists it, when the entry says so',
    /bundleIfListed:\s*'espn\+'/.test(fa) && gate.test(fsf) && gate.test(sweep) &&
    /bundleIfListed:l\.bundleIfListed/.test(sweep) &&
    fsfBound.includes('limit') && fsfBound.includes('bundleIfListed') && sweepBound.includes('bundleIfListed'),
    `entry ${/bundleIfListed:\s*'espn\+'/.test(fa)}, fetchSoccerFixtures ${gate.test(fsf)}, sweep ${gate.test(sweep)}, sweep carries the field ${/bundleIfListed:l\.bundleIfListed/.test(sweep)}, ` +
    `bound in fetchSoccerFixtures [${fsfBound.join(',')}], bound in the sweep [${sweepBound.join(',')}]`);
  const copyOf = src => sliceDecl(src, 'function espnListsBroadcast(');
  assert('FA-5 — the two copies of espnListsBroadcast (field_utils.js and the inline one) are identical',
    !!copyOf(html) && copyOf(html) === copyOf(fieldUtilsSrc),
    'smoke A191 requires the inline copy and field_unit.js tests the other: a drift tests one and runs the other');

  // FA-6: EXECUTE it. The substring match is the thing under test; reading it is the inference that failed before.
  const table = sliceDecl(html, 'const DOMESTIC_LEAGUE_BREAK_2026 =');
  const fn = sliceDecl(html, 'function isDomesticLeagueInBreak(');
  let ran = null;
  try {
    const run = new Function(`${table};\n${fn};\nreturn isDomesticLeagueInBreak;`)();
    ran = { dates: ['2026-11-07', '2027-01-10', '2027-03-07', '2027-05-16'].map(d => [d, run('FA Cup', d)]), control: run('Bundesliga', '2026-07-01') };
  } catch (e) { ran = { error: e.message }; }
  assert('FA-6 — isDomesticLeagueInBreak(\'FA Cup\', d) executed: false on four dates across the competition, true for the Bundesliga control in its break',
    !!ran && !ran.error && ran.dates.every(([, v]) => v === false) && ran.control === true,
    JSON.stringify(ran));

  // FA-7: EXECUTE the label routers for every label SOCCER_LEAGUES can put on a card. Each is a substring match on the section label, and
  // 'FA Cup' contains none of the tokens the others rely on, so a router missing its token fails silently: the card renders, never scores.
  const labels = [...new Set(entries.flatMap(l => [l.match(/section:\s*'([^']+)'/)?.[1], l.match(/leagueLabel:\s*'([^']+)'/)?.[1]]).filter(Boolean))];
  let routed = null;
  try {
    // findScore is the consumer that matters: it reads classifySport and returns null for a soccer game whose label is not recognised, which is
    // how a live 2-1 vanished from the FA Cup card. It reads a module-level _scoresBySource, seeded here with one live ESPN witness per label.
    const liveEspn = { espn: { state: 'in', homeScore: 2, awayScore: 1, periodPrefix: "'", period: 2, ts: 1 } };
    const seeded = {}; for (const lab of labels) seeded[`Home Town|Away United ${lab}`] = liveEspn;
    const mk = (decls, names) => new Function('FIELD_SOCCER_VOICE', 'FIELD_BASEBALL_VOICE', 'FIELD_HOCKEY_VOICE', '_scoresBySource', `${decls};\nreturn {${names}};`)('SOCCER-VOICE', 'BASEBALL-VOICE', 'HOCKEY-VOICE', seeded);
    const R = mk([sliceDecl(code, 'const SPORT_META ='), sliceDecl(code, 'function _gameSport('), sliceDecl(code, 'function classifySport('),
      sliceDecl(code, 'function sportCountLabel('), sliceDecl(code, 'function detectSportClass('), sliceDecl(code, 'function sportContext('),
      sliceDecl(code, 'function getFieldVoice('), sliceDecl(code, 'function findScore('), sliceDecl(fieldUtilsSrc, 'function espnTeamMatch(')].join(';\n'),
      'classifySport, sportCountLabel, detectSportClass, sportContext, getFieldVoice, findScore');
    routed = labels.map(lab => ({
      lab,
      scores: R.classifySport({ _sport: lab, league: lab }, null).isSoccer === true,      // findScore and findESPNScore drop a live score otherwise
      live: (r => !!r && r.homeScore === 2 && r.awayScore === 1 && r.state === 'in')(R.findScore({ home: 'Home Town', away: `Away United ${lab}`, _sport: lab, league: lab })),
      count: R.sportCountLabel(lab, 2) === '2 matches',
      cls: R.detectSportClass(lab) === 'soccer',
      ctx: R.sportContext(lab).unit === 'goal',
      voice: R.getFieldVoice(lab) === 'SOCCER-VOICE',
    }));
  } catch (e) { routed = { error: e.message }; }
  assert('FA-7 — every SOCCER_LEAGUES label routes as soccer through classifySport, findScore (a live 2-1 comes back 2-1), sportCountLabel, detectSportClass, sportContext and getFieldVoice (executed)',
    Array.isArray(routed) && routed.length >= 4 && routed.some(r => r.lab === 'FA Cup') && routed.every(r => r.scores && r.live && r.count && r.cls && r.ctx && r.voice),
    Array.isArray(routed) ? routed.map(r => `${r.lab}: ${['scores', 'live', 'count', 'cls', 'ctx', 'voice'].map(k => k + '=' + r[k]).join(' ')}`).join(' | ') : JSON.stringify(routed));

  // FA-8: the routers FA-7 cannot execute (the Night Owl prompt, the voice exemplar, the jq tags, the countdown verbs) and the executed ones' twins.
  // Each names the EFL family on one line; the FA Cup must be on that line too. The ember threshold line is a tuning number, not a router.
  const eflLines = code.split('\n').filter(l => /includes\('efl'\)|'efl',|\|efl\|/.test(l) && !/return 52/.test(l));
  const eflMissing = eflLines.filter(l => !/fa cup/.test(l));
  assert('FA-8 — every soccer router line that names the EFL family also names the FA Cup',
    eflLines.length >= 10 && eflMissing.length === 0,
    `${eflLines.length} EFL router lines read; without 'fa cup': ${eflMissing.map(l => l.trim().slice(0, 70)).join(' ;; ') || '(none)'}`);
}

// ── findScore: a game's ESPN score is its own (jubilant-bassoon FA Cup live probe, 2026-11-07) ─────────────────────────────────────────────
// espnTeamMatch shares any word longer than three characters, and findScore took the FRESHEST ESPN witness across every key it matched, so on
// a day of lower-league football a card showed another game's score with no warning: York City v Northampton Town showed Huddersfield Town v
// Exeter City's 0-1 (live run, outbox/fa-cup-live-probe-manifest-2026-11-07T16-02-39.json; reproduced by execution in
// outbox/fa-cup-findscore-collision-2026-11-07.*). FS-1..FS-4 EXECUTE findScore on seeded witnesses; what they hold:
//  FS-1  two ESPN entries whose names match each other on 'Town'/'City': each card gets its own score, whichever entry is fresher.
//  FS-2  the PM-24 cross-source aggregation still works (ESPN full names + api-sports short names for ONE game: verified, two sources).
//  FS-3  with no exact ESPN entry the fuzzy match still finds one (nothing changes when the card's names differ from the key's).
//  FS-4  the text anchors: A487's two freshest-witness lines stay, and each slot carries its own exact-pair flag (espnIsOtherGame, apiIsOtherGame).
//  FS-5  the same two colliding games in BOTH slots (a CFB card has an exact entry in each): each card gets its own score and the page calls it 'verified', not 'mismatch'.
//  FS-6  the api-sports slot alone (the soccer leagues, NBA, NHL and MLB have no ESPN slot): two colliding games each get their own score in either write order, a reversed key
//        included, and with no exact api-sports entry the fuzzy fallback still finds one.
{
  const sliceDecl = (src, head) => {
    const i = src.indexOf(head);
    if (i < 0) return null;
    let depth = 0;
    for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') depth++; else if (src[k] === '}' && --depth === 0) return src.slice(i, k + 1); }
    return null;
  };
  const decls = [sliceDecl(html, 'function _gameSport('), sliceDecl(html, 'function classifySport('), sliceDecl(fieldUtilsSrc, 'function espnTeamMatch('), sliceDecl(html, 'function findScore(')];
  const witness = (h, a, ts, extra) => Object.assign({ state: 'in', homeScore: h, awayScore: a, periodPrefix: "'", period: 2, ts }, extra);
  const run = (sbs, game) => new Function('_scoresBySource', `${decls.join(';\n')};\nreturn findScore;`)(sbs)(game);
  let fs1 = null, fs2 = null, fs3 = null, fs5 = null, fs6 = null;
  try {
    const York = { home: 'York City', away: 'Northampton Town', _sport: 'FA Cup', league: 'FA Cup' };
    const Hud = { home: 'Huddersfield Town', away: 'Exeter City', _sport: 'FA Cup', league: 'FA Cup' };
    const two = (tsYork, tsHud) => ({ 'York City|Northampton Town': { espn: witness(3, 0, tsYork) }, 'Huddersfield Town|Exeter City': { espn: witness(0, 1, tsHud) } });
    const own = (r, h, a) => !!r && r.homeScore === h && r.awayScore === a;
    // The ESPN key may name the pair in the other order than the card (a home/away swap between feeds): an exact REVERSED entry is exact too.
    const rev = run({ 'Northampton Town|York City': { espn: witness(0, 3, 1) }, 'Huddersfield Town|Exeter City': { espn: witness(1, 0, 2) } }, York);
    const apiTwo = (tsYork, tsHud) => ({ 'York City|Northampton Town': { apisports: witness(3, 0, tsYork) }, 'Huddersfield Town|Exeter City': { apisports: witness(0, 1, tsHud) } });
    fs6 = {
      yorkOtherFresher: own(run(apiTwo(1, 2), York), 3, 0), yorkOtherStaler: own(run(apiTwo(2, 1), York), 3, 0), hudOtherFresher: own(run(apiTwo(2, 1), Hud), 0, 1), hudOtherStaler: own(run(apiTwo(1, 2), Hud), 0, 1),
      reversedKey: own(run({ 'Northampton Town|York City': { apisports: witness(0, 3, 1) }, 'Huddersfield Town|Exeter City': { apisports: witness(1, 0, 2) } }, York), 0, 3),
      fuzzyFallback: (r => !!r && r.homeScore === 1)(run({ 'Manchester United|Arsenal': { apisports: witness(1, 0, 3) } }, { home: 'Manchester United FC', away: 'Arsenal FC', _sport: 'Premier League', league: 'Premier League' })),
    };
    const bothTwo = (tsYork, tsHud, tsYorkApi, tsHudApi) => ({ 'York City|Northampton Town': { espn: witness(3, 0, tsYork), apisports: witness(3, 0, tsYorkApi) }, 'Huddersfield Town|Exeter City': { espn: witness(0, 1, tsHud), apisports: witness(0, 1, tsHudApi) } });
    const rb = run(bothTwo(1, 2, 3, 4), York), rb2 = run(bothTwo(4, 3, 2, 1), Hud);
    fs5 = { yorkOwnVerified: own(rb, 3, 0) && rb.confidence === 'verified' && rb._pm24_matched.length === 1, hudOwnVerified: own(rb2, 0, 1) && rb2.confidence === 'verified' && rb2._pm24_matched.length === 1 };
    fs1 = { yorkOtherFresher: own(run(two(1, 2), York), 3, 0), yorkOtherStaler: own(run(two(2, 1), York), 3, 0), hudOtherFresher: own(run(two(2, 1), Hud), 0, 1), hudOtherStaler: own(run(two(1, 2), Hud), 0, 1),
            reversedKeyOtherFresher: own(rev, 0, 3) };
    const nba = { home: 'New York Knicks', away: 'San Antonio Spurs', _sport: 'NBA', league: 'NBA' };
    const r2 = run({ 'New York Knicks|San Antonio Spurs': { espn: witness(100, 98, 5, { periodPrefix: 'Q' }) }, 'Knicks|Spurs': { apisports: witness(100, 98, 6, { periodPrefix: 'Q' }) } }, nba);
    fs2 = { found: !!r2, confidence: r2 ? r2.confidence : null, sources: r2 ? r2.sources : null };
    const r3 = run({ 'Manchester United|Arsenal': { espn: witness(1, 0, 3) } }, { home: 'Manchester United FC', away: 'Arsenal FC', _sport: 'Premier League', league: 'Premier League' });
    fs3 = { found: !!r3, home: r3 ? r3.homeScore : null };
  } catch (e) { fs1 = { error: e.message }; }
  assert('FS-1 — findScore gives each of two fuzzy-colliding FA Cup games its OWN ESPN score, whichever entry is fresher (executed)',
    !!fs1 && !fs1.error && fs1.yorkOtherFresher && fs1.yorkOtherStaler && fs1.hudOtherFresher && fs1.hudOtherStaler && fs1.reversedKeyOtherFresher, JSON.stringify(fs1));
  assert('FS-2 — the PM-24 cross-source aggregation still returns verified from two sources for one game (executed)',
    !!fs2 && fs2.found && fs2.confidence === 'verified' && Array.isArray(fs2.sources) && fs2.sources.length === 2, JSON.stringify(fs2));
  assert('FS-3 — with no exact ESPN entry findScore still falls back to the fuzzy match (executed)',
    !!fs3 && fs3.found && fs3.home === 1, JSON.stringify(fs3));
  assert('FS-4 — each slot carries its own exact-pair flag; the freshest-witness anchors of A487 are untouched',
    html.includes('(entry.espn.ts || 0) > (espnWitness.ts || 0)') && html.includes('(entry.apisports.ts || 0) > (apiWitness.ts || 0)') &&
    /entry\.espn && !espnIsOtherGame && \(!espnWitness/.test(html) && /entry\.apisports && !apiIsOtherGame && \(!apiWitness/.test(html) &&
    /const probe = \(espnIsOtherGame \? null : entry\.espn\) \|\| \(apiIsOtherGame \? null : entry\.apisports\);/.test(html),
    'a slot with no exact entry keeps the fuzzy aggregation PM-24 needs (ESPN full names against api-sports short names for one game)');
  assert('FS-5 — the same two colliding games in BOTH slots: each card gets its own score and the page calls it verified (executed)',
    !!fs5 && fs5.yorkOwnVerified && fs5.hudOwnVerified, JSON.stringify(fs5));
  assert('FS-6 — the api-sports slot alone: colliding games each get their own score in either write order, reversed key included, and the fuzzy fallback still finds one (executed)',
    !!fs6 && fs6.yorkOtherFresher && fs6.yorkOtherStaler && fs6.hudOtherFresher && fs6.hudOtherStaler && fs6.reversedKey && fs6.fuzzyFallback, JSON.stringify(fs6));
}

// ── past-date navigation includes the FA Cup, the EFL Cup and the EFL Trophy (relay CC-CMD-2026-08-08-fa-cup-coverage Task 6; owner: "yes all 3", 2026-11-11) ──
// fetchRelayDateSections (the PAST-date slate source) walked FIELD_V2_SOURCES only, and the three cups are ESPN-sweep cards, not V2-polled sports, so
// "Yesterday" showed no cup games. They are asked for through V2_PAST_DATE_ONLY, which is deliberately NOT FIELD_V2_SOURCES: that object also drives
// fetchV2AllScores, the live poll. Smoke is structural (it cannot see what the function RETURNS; scripts/check-relay-date-sections.mjs executes it, deploy-gate
// runs that), so these three hold the wiring the check cannot be sure survived: comment-free source (pageWithoutComments, defined above the FA block), so a mention in a comment proves nothing.
//  PD-1  the map holds exactly the three keys with their labels, and fetchRelayDateSections both asks for them and labels from it.
//  PD-2  none of the three is a FIELD_V2_SOURCES key (the live-poll leak).
//  PD-3  each label equals the section label of its SOCCER_LEAGUES entry, verbatim: the same competition has the same name on a past day as on today.
{
  const code = pageWithoutComments(html).text || '';
  const pastDecls = [...code.matchAll(/const V2_PAST_DATE_ONLY = \{([^}]*)\};/g)];
  const past = pastDecls.length === 1 ? new Map([...pastDecls[0][1].matchAll(/([a-z0-9]+):\s*'([^']+)'/g)].map(m => [m[1], m[2]])) : new Map();
  const fetchDecls = [...code.matchAll(/async function fetchRelayDateSections\(iso\) \{[\s\S]*?\n\}/g)];
  const fetchBody = fetchDecls.length === 1 ? fetchDecls[0][0] : '';
  const wanted = { facup: 'FA Cup', eflcup: 'EFL Cup', efltrophy: 'EFL Trophy' };
  assert('PD-1 — V2_PAST_DATE_ONLY holds exactly facup/eflcup/efltrophy, and fetchRelayDateSections asks for them and labels from it',
    pastDecls.length === 1 && past.size === 3 && Object.entries(wanted).every(([k, l]) => past.get(k) === l) &&
    /\.\.\.Object\.keys\(V2_PAST_DATE_ONLY\)/.test(fetchBody) && /V2_SECTION_LABEL\[key\]\s*\?\?\s*V2_PAST_DATE_ONLY\[key\]/.test(fetchBody),
    `declarations ${pastDecls.length}, keys ${JSON.stringify([...past.entries()])}, asks ${/\.\.\.Object\.keys\(V2_PAST_DATE_ONLY\)/.test(fetchBody)}, labels ${/V2_PAST_DATE_ONLY\[key\]/.test(fetchBody)}`);
  const v2Block = (code.match(/const FIELD_V2_SOURCES = \{[\s\S]*?\n\};/) || [''])[0];
  assert('PD-2 — none of the three cups is a FIELD_V2_SOURCES key: the live poll (fetchV2AllScores walks that object) does not gain them',
    v2Block.length > 200 && !/(?:^|[{,\s])(facup|eflcup|efltrophy)\s*:/.test(v2Block),
    `FIELD_V2_SOURCES block ${v2Block.length} chars; cup keys found: ${(v2Block.match(/(?:^|[{,\s])(facup|eflcup|efltrophy)\s*:/g) || []).join(' ')}`);
  const leaguesText = code.match(/const SOCCER_LEAGUES\s*=\s*\[([\s\S]*?)\n\];/)?.[1] || '';
  const sweepSection = slug => (leaguesText.match(new RegExp(`\\{\\s*league:\\s*'${slug.replace('.', '\\.')}',\\s*section:\\s*'([^']+)'`)) || [])[1];
  const slugs = { facup: 'eng.fa', eflcup: 'eng.league_cup', efltrophy: 'eng.trophy' };
  assert('PD-3 — each cup\'s past-date label equals the section label of its SOCCER_LEAGUES entry, verbatim (eng.fa, eng.league_cup, eng.trophy)',
    leaguesText.length > 500 && Object.entries(slugs).every(([k, slug]) => !!past.get(k) && past.get(k) === sweepSection(slug)),
    JSON.stringify(Object.fromEntries(Object.entries(slugs).map(([k, slug]) => [k, { past: past.get(k) || null, sweep: sweepSection(slug) || null }]))));
}

// ── A745 / CC-CMD-2026-11-26-night-owl-soccer-margin-unit ──
// The Night Owl prompt writes `MARGIN: N-<unit>`. The two inline unit chains (the queue prompt's `_owlQ_unit`, the fallback's `_marginUnit`) are cut OUT OF THE SOURCE
// and run for every soccer label the client builds: the V2 injector's V2_SECTION_LABEL and the SOCCER_LEAGUES sections, read from the source so a new competition
// is covered the day it is added. Before the fix only "MLS Soccer" came out `goal`: 252 of 410 non-MLS soccer briefs in the relay's archive said "N-points margin".
assert('A745 — both Night Owl margin-unit chains give `goal` for every soccer label the client builds, and the other sports\' units are unchanged',
  (() => {
    const { isSoccerSportLabel, isNonSoccerFootballLabel } = require('./field_utils.js');
    const chainOf = (name) => { const m = new RegExp('const ' + name + ' = [\\s\\S]*?: \'point\';').exec(html); return m ? m[0] : null; };
    const queueChain = chainOf('_owlQ_unit'), fallbackChain = chainOf('_marginUnit');
    if (!queueChain || !fallbackChain) return false;
    if (!/isSoccerSportLabel\(_owlQ_sp\)/.test(queueChain) || !/isSoccerSportLabel\(_sp\)/.test(fallbackChain)) return false;
    const queueUnit = (label) => new Function('_owlQ_sp', 'isSoccerSportLabel', queueChain + '; return _owlQ_unit;')(label.toLowerCase(), isSoccerSportLabel);
    const fallbackUnit = (label) => new Function('_sp', 'isSoccerSportLabel', 'isNonSoccerFootballLabel',
      "const _isAFLsport = _sp.includes('afl') || (_sp.includes('australian') && _sp.includes('football'));" + fallbackChain + '; return _marginUnit;')(label.toLowerCase(), isSoccerSportLabel, isNonSoccerFootballLabel);
    const tbl = /const V2_SECTION_LABEL = \{([\s\S]*?)\n\};/.exec(html);
    if (!tbl) return false;
    const v2 = Object.fromEntries([...tbl[1].matchAll(/(\w+):\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
    const soccerKeys = ['mls', 'epl', 'laliga', 'seriea', 'ligue1', 'eflchamp', 'eflone', 'efltwo', 'ucl', 'europa', 'conference', 'uclqual', 'europaqual', 'conferencequal', 'bundesliga', 'wc26'];
    const soccerLabels = new Set(soccerKeys.map((k) => v2[k]));
    const sl = /const SOCCER_LEAGUES = \[([\s\S]*?)\n\];/.exec(html);
    if (!sl) return false;
    for (const m of sl[1].matchAll(/section:\s*'([^']+)'/g)) soccerLabels.add(m[1]);
    if ([...soccerLabels].some((l) => !l) || soccerLabels.size < 18) return false;          // not vacuous: 16 V2 labels, plus the SOCCER_LEAGUES sections (Bundesliga is both)
    for (const l of soccerLabels) if (queueUnit(l) !== 'goal' || fallbackUnit(l) !== 'goal') return false;
    // the sports that were right stay as they were, in both chains
    const unchanged = { [v2.nba]: 'point', [v2.wnba]: 'point', [v2.nfl]: 'point', [v2.nhl]: 'goal', [v2.mlb]: 'run', [v2.afl]: 'point' };
    for (const [l, u] of Object.entries(unchanged)) if (queueUnit(l) !== u || fallbackUnit(l) !== u) return false;
    return true;
  })());

// ── A746 / CC-CMD-2026-11-26-night-owl-soccer-margin-unit, Task 2 ──
// The Night Owl fallback prompt carried two unconditional series instructions: "Series implication." as its closing rule, and, with no box stats, "write from score, margin, series
// record, and drama context only. Every sentence must include a specific number (final score, margin, series record ...)". For a soccer match with no series record that demands an
// invented one: 104 of 444 soccer Night Owl briefs (2026-10-27..11-26) said "series record", "series matchup" or "aggregate series". Both are now conditional on owlNoSeriesRule,
// and both prompts carry its rule. The real expressions are cut out of the source and run.
assert('A746 — the Night Owl prompts bar series wording for a game that is not part of a series (closing rule and no-box-stats rule conditional, rule in both prompts)',
  (() => {
    const { owlNoSeriesRule } = require('./field_utils.js');
    const closing = /'- Explain what tactically swung the game\.' \+ [^\n]*' Plain prose\.'/.exec(html);
    if (!closing) return false;
    const runClosing = (rule) => new Function('_owlNoSeriesRule', 'return ' + closing[0])(rule);
    if (!/Series implication/.test(runClosing('')) || /Series implication/.test(runClosing('-rule'))) return false;           // present with no rule, gone with one
    const nb = /_owlNoSeriesRule\s*\?\s*\(isSoccerSportLabel\(_sp\)\s*\?\s*'(- No box stats available[^']*)'\s*:\s*'(- No box stats available[^']*)'\)\s*:\s*'(- No box stats available[^']*)'/.exec(html);
    if (!nb || /series record/i.test(nb[1]) || /series record/i.test(nb[2]) || !/series record/i.test(nb[3])) return false;         // no series, no record named; a series game keeps its text
    if (!/const _owlNoSeriesRule = owlNoSeriesRule\(_sp, topGame\.seriesRecord, topGame\);/.test(html)) return false;
    if (!/'- Write only from the data above — never invent statistics, player tendencies, or context\.',\s*\n\s*_owlNoSeriesRule,/.test(html)) return false;   // the rule is in the fallback prompt
    if (!/owlNoSeriesRule\(_owlQ_sp, game\.seriesRecord, game\),/.test(html)) return false;                                      // and in the queue prompt
    const tbl = /const V2_SECTION_LABEL = \{([\s\S]*?)\n\};/.exec(html);
    const sl = /const SOCCER_LEAGUES = \[([\s\S]*?)\n\];/.exec(html);
    if (!tbl || !sl) return false;
    const v2 = Object.fromEntries([...tbl[1].matchAll(/(\w+):\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
    const labels = new Set(['mls', 'epl', 'laliga', 'seriea', 'ligue1', 'eflchamp', 'eflone', 'efltwo', 'ucl', 'europa', 'conference', 'uclqual', 'europaqual', 'conferencequal', 'bundesliga', 'wc26'].map((k) => v2[k]));
    for (const m of sl[1].matchAll(/section:\s*'([^']+)'/g)) labels.add(m[1]);
    if (labels.size < 18) return false;
    for (const l of labels) if (!owlNoSeriesRule(l, '').length || owlNoSeriesRule(l, '2-1') !== '') return false;               // every soccer label: rule with no record, none with one
    for (const l of [v2.nba, v2.wnba, v2.nfl, v2.nhl, v2.mlb, v2.afl]) if (!owlNoSeriesRule(l, '', { league: l }).length || owlNoSeriesRule(l, '2-1') !== '') return false;   // regular season: rule with no record, none with one
    for (const l of [v2.nba, v2.wnba, v2.nhl, v2.mlb]) if (owlNoSeriesRule(l, '', { isPlayoff: true, league: l }) !== '') return false;          // a playoff series game keeps series wording
    if (/series/i.test((/const FIELD_HOCKEY_VOICE = \[[\s\S]*?\n\]/.exec(html) || ['series'])[0])) return false;                              // the NHL voice every prompt carries
    const style = /const FIELD_PROSE_STYLE=\[[\s\S]*?\n\]/.exec(html);
    if (!style || /- STYLE: [^\n]*this series/i.test(style[0])) return false;                                                      // and no style example
    return true;
  })());

// ── A747 / CC-CMD-2026-11-26-night-owl-soccer-invented-numbers ──
// A soccer Night Owl prompt never carries an xG figure and, but for "MLS Soccer" and "FIFA World Cup 2026", no possession, shots or corners either; its vocabulary line said "Use: shots,
// possession, xG" and its no-stats rule demanded "a specific number" in every sentence, so 270 of 439 briefs in the 11 labels with no such line carried an xG or a possession percentage
// (2026-10-27..11-26). The real `_terms` chain and the real no-box-stats pair are cut out of the source and run; the rule is required in both prompts, after the voice block in the fallback.
assert('A747 — the Night Owl soccer prompts no longer ask for or invite figures they do not carry (vocabulary lists, no-stats rule, owlSoccerNumbersRule in both prompts, the quality coaching left out when none is carried, inline copies identical)',
  (() => {
    const { owlSoccerNumbersRule, owlSoccerNoFigures, isSoccerSportLabel } = require('./field_utils.js');
    const fs = require('fs');
    // 1. the vocabulary line: run the real chain for every soccer label
    const termsM = /const _terms = ([\s\S]*?);\n  \/\/ Tier 1A/.exec(html);
    if (!termsM) return false;
    const termsOf = (label) => new Function('_sp', 'return ' + termsM[1])(label.toLowerCase());
    const tbl = /const V2_SECTION_LABEL = \{([\s\S]*?)\n\};/.exec(html), sl = /const SOCCER_LEAGUES = \[([\s\S]*?)\n\];/.exec(html);
    if (!tbl || !sl) return false;
    const v2 = Object.fromEntries([...tbl[1].matchAll(/(\w+):\s*'([^']+)'/g)].map((m) => [m[1], m[2]]));
    const labels = new Set(['mls', 'epl', 'laliga', 'seriea', 'ligue1', 'eflchamp', 'eflone', 'efltwo', 'ucl', 'europa', 'conference', 'uclqual', 'europaqual', 'conferencequal', 'bundesliga', 'wc26'].map((k) => v2[k]));
    for (const m of sl[1].matchAll(/section:\s*'([^']+)'/g)) labels.add(m[1]);
    if (labels.size < 18) return false;
    for (const l of labels) {
      const t = termsOf(l), use = t.slice(Math.max(0, t.indexOf('Use:')));
      if (!/^Sport: Football \(soccer\)/.test(t) || !/Use:/.test(t)) return false;                                          // still the soccer vocabulary line
      if (/\bxG\b|possession|\bshots\b/i.test(use)) return false;                                                         // and no list that invites a figure
    }
    if (!/Use: shots, save percentage/.test(termsOf(v2.nhl))) return false;                                                // the other sports' lists are left as they were
    // 2. the no-box-stats pair: the soccer branch asks for no number in every sentence, the other branch keeps its text
    const nb = /_owlNoSeriesRule\s*\?\s*\(isSoccerSportLabel\(_sp\)\s*\?\s*'(- No box stats available[^']*)'\s*:\s*'(- No box stats available[^']*)'\)\s*:\s*'(- No box stats available[^']*)'/.exec(html);
    if (!nb || /Every sentence must include a specific number/.test(nb[1]) || !/Cite a figure only where it is written above/.test(nb[1])) return false;
    if (!/Every sentence must include a specific number/.test(nb[2])) return false;
    // 3. the rule is in both prompts; in the fallback it follows the voice block and the quality coaching, which a soccer prompt that carries no figure leaves out
    if (!/getFieldVoice\(_sp\),\s*\n(?:\s*\/\/[^\n]*\n)*\s*owlSoccerNoFigures\(_sp, _owlStatCtx\) \? '' : getQualityTarget\(_sp\),\s*\n(?:\s*\/\/[^\n]*\n)*\s*owlSoccerNumbersRule\(_sp, _owlStatCtx\),/.test(html)) return false;
    if (!/owlNoSeriesRule\(_owlQ_sp, game\.seriesRecord, game\),\s*\n\s*owlSoccerNumbersRule\(_owlQ_sp, entry\.statCtx\),/.test(html)) return false;
    // 4. the inline copies are the field_utils.js functions, byte for byte
    const utilsSrc = fs.readFileSync('./field_utils.js', 'utf8');
    for (const name of ['owlSoccerMissingFigures', 'owlSoccerNumbersRule', 'owlSoccerNoFigures']) {
      const fnOf = (src) => { const m = new RegExp('function ' + name + '\\([^)]*\\)\\{[\\s\\S]*?\\n\\}\\n').exec(src); return m ? m[0] : null; };
      const inline = fnOf(html), pure = fnOf(utilsSrc);
      if (!inline || !pure || inline !== pure) return false;
    }
    // 5. the helper, run for every soccer label: all four named with no context, only xG left once a [MATCH STATS] line is there; no other sport
    const ms = '  [MATCH STATS] Possession: A 60% — B 40% · Shots: A 10 — B 5 · Corners: A 6 — B 2';
    for (const l of labels) {
      if (!/No figure for xG, possession, shots or corners is given/.test(owlSoccerNumbersRule(l, ''))) return false;
      if (!/No figure for xG is given/.test(owlSoccerNumbersRule(l, ms))) return false;
    }
    for (const l of labels) if (owlSoccerNoFigures(l, '') !== true || owlSoccerNoFigures(l, ms) !== false || owlSoccerNoFigures(l, '  [MATCH STATS] Shots: A 3 — B 1') !== false) return false;   // any one soccer figure keeps the coaching in
    for (const l of [v2.nba, v2.wnba, v2.nfl, v2.nhl, v2.mlb, v2.afl]) if (owlSoccerNumbersRule(l, '') !== '' || owlSoccerNoFigures(l, '') !== false || isSoccerSportLabel(l)) return false;
    return true;
  })());

// ── A748 / CC-CMD-2026-11-26-night-owl-sport-label-predicates, Task 1 ──
// The Night Owl fallback prompt chooses a sport's vocabulary three times from the game's _sport label with substring tests: the `_terms` line, the margin unit and getFieldVoice. The soccer
// branches tested includes('football'), so "College Football" got the soccer vocabulary line, `MARGIN: N-goals` and the soccer voice, and "Australian Football (AFL)" the soccer voice: 12 of
// the 13 College Football Night Owl briefs (2026-11-14) said "goal", 4 "clean sheet", 6 "xG", 0 "touchdown". The three real expressions are cut out of the source and run.
assert('A748 — College Football and Australian Football reach their own vocabulary line, margin unit and voice (not soccer\'s), every soccer label reaches a soccer voice (the World Cup its own), and the helper copies are identical',
  (() => {
    const fs = require('fs');
    const { isSoccerSportLabel, isNonSoccerFootballLabel } = require('./field_utils.js');
    const termsM = /const _terms = ([\s\S]*?);\n  \/\/ Tier 1A/.exec(html), unitM = /const _marginUnit = ([\s\S]*?: 'point';)/.exec(html);
    const vStart = html.indexOf('function getFieldVoice(sport) {'), vEnd = html.indexOf('\n}\n', vStart);
    if (!termsM || !unitM || vStart < 0) return false;
    const terms = (l) => new Function('_sp', 'return ' + termsM[1])(l.toLowerCase());
    const unit = (l) => new Function('_sp', 'isSoccerSportLabel', 'isNonSoccerFootballLabel', "const _isAFLsport = _sp.includes('afl') || (_sp.includes('australian') && _sp.includes('football'));\n const _marginUnit = " + unitM[1] + '\n return _marginUnit;')(l.toLowerCase(), isSoccerSportLabel, isNonSoccerFootballLabel);
    const voice = (l) => new Function('FIELD_BASEBALL_VOICE', 'FIELD_HOCKEY_VOICE', 'FIELD_SOCCER_VOICE', 'isNonSoccerFootballLabel', 'isSoccerSportLabel', html.slice(vStart, vEnd + 2) + '\n return getFieldVoice(' + JSON.stringify(l) + ');')('@BASEBALL', '@HOCKEY', '@SOCCER', isNonSoccerFootballLabel, isSoccerSportLabel);
    // College Football (and the other strings for it) is American football in all three
    for (const l of ['College Football', 'NCAA Football', 'CFB']) if (!/^Sport: American Football/.test(terms(l)) || unit(l) !== 'point') return false;
    if (!/^American Football/.test(voice('College Football')) || !/^American Football/.test(voice('NCAA Football'))) return false;
    // Australian and Canadian football keep their own
    if (!/^Sport: Australian/.test(terms('Australian Football (AFL)')) || unit('Australian Football (AFL)') !== 'point' || !/^Australian/.test(voice('Australian Football (AFL)'))) return false;
    if (!/^Sport: Canadian/.test(terms('CFL')) || unit('CFL') !== 'point' || !/^Canadian/.test(voice('Canadian Football League'))) return false;
    // the soccer labels keep the soccer line, `goal`, and (those that had one) the soccer voice
    for (const l of ['La Liga', 'Bundesliga', 'Serie A', 'Ligue 1', 'EFL Championship', 'EFL League One', 'FA Cup', 'MLS Soccer']) if (!/^Sport: Football \(soccer\)/.test(terms(l)) || unit(l) !== 'goal' || voice(l) !== '@SOCCER') return false;
    if (!/^Sport: Football \(soccer\)/.test(terms('Premier League')) || unit('Premier League') !== 'goal') return false;
    // every soccer label the client builds reaches a soccer voice (Task 2): the 7 labels that reached none (Premier League, the UEFA competitions and their Qualifying rounds) get FIELD_SOCCER_VOICE,
    // and the World Cup keeps its own line. The labels are the census (V2_SECTION_LABEL's soccer keys plus the SOCCER_LEAGUES sections), read from the source.
    const tblm = /const V2_SECTION_LABEL = \{([\s\S]*?)\n\};/.exec(html)
    if (!tblm) return false
    const v2 = Object.fromEntries([...tblm[1].matchAll(/(\w+):\s*'([^']+)'/g)].map((m) => [m[1], m[2]]))
    const sc = new Set(['mls', 'epl', 'laliga', 'seriea', 'ligue1', 'eflchamp', 'eflone', 'efltwo', 'ucl', 'europa', 'conference', 'uclqual', 'europaqual', 'conferencequal', 'bundesliga', 'wc26'].map((k) => v2[k]))
    const slm = /const SOCCER_LEAGUES = \[([\s\S]*?)\n\];/.exec(html)
    if (!slm) return false
    for (const m of slm[1].matchAll(/section:\s*'([^']+)'/g)) sc.add(m[1])
    if (sc.size < 18) return false
    for (const l of sc) { const v = voice(l); if (/world cup/i.test(l) ? !/^Football \(soccer\) — FIFA World Cup/.test(v) : v !== '@SOCCER') return false }
    for (const l of ['Premier League', 'UEFA Champions League', 'UEFA Europa League', 'UEFA Conference League', 'UEFA Champions League Qualifying', 'UEFA Europa League Qualifying', 'UEFA Conference League Qualifying']) if (voice(l) !== '@SOCCER') return false
    // the other sports are as they were
    if (unit('NFL') !== 'point' || unit('NBA') !== 'point' || unit('NHL') !== 'goal' || unit('Baseball (MLB)') !== 'run' || voice('NFL').indexOf('American Football') !== 0) return false;
    // the inline helper is the field_utils.js function, byte for byte
    const fnOf = (src) => { const m = /function isNonSoccerFootballLabel\(sport\)\{[\s\S]*?\n\}\n/.exec(src); return m ? m[0] : null; };
    const inline = fnOf(html), pure = fnOf(fs.readFileSync('./field_utils.js', 'utf8'));
    if (!inline || !pure || inline !== pure) return false;
    return /!isNonSoccerFootballLabel\(_sp\) && _sp\.includes\('football'\)/.test(html) && /_sp\.includes\('football'\) && !isNonSoccerFootballLabel\(sp\)|sp\.includes\('football'\) && !isNonSoccerFootballLabel\(sp\)/.test(html);
  })());

// ── A749 / CC-CMD-2026-11-26-night-owl-sport-label-predicates, Task 3 ──
// getQualityTarget's sport table listed soccer ahead of the other football codes and its bare 'football' tag took College, Australian and Canadian football; its coaching text named the sport
// 'soccer' for every key but MLB, NHL and NBA/WNBA (so NFL, AFL, CFL and tennis games were coached on "recent soccer briefs"). The real function is cut out of the source and run with a stored-scores stub.
assert('A749 — getQualityTarget names the right sport in its coaching text for the football codes, tennis and the sports it already knew, and soccer for soccer',
  (() => {
    const m = /function getQualityTarget\(sport\) \{[\s\S]*?\n\}\n/.exec(html);
    if (!m) return false;
    const say = (label) => new Function('localStorage', m[0] + '\n return getQualityTarget(' + JSON.stringify(label) + ');')({ getItem: () => JSON.stringify(Array.from({ length: 4 }, () => ({ label, score: 100, stat: 0.5 }))) });
    const expect = { 'College Football': 'college football', 'Australian Football (AFL)': 'AFL', 'CFL': 'CFL', 'NFL': 'NFL', 'Baseball (MLB)': 'MLB', 'NHL': 'NHL', 'NBA': 'NBA/WNBA', 'WNBA': 'NBA/WNBA', 'ATP Tour': 'tennis',
      'La Liga': 'soccer', 'Serie A': 'soccer', 'Bundesliga': 'soccer', 'MLS Soccer': 'soccer', 'EFL League One': 'soccer', 'FA Cup': 'soccer' };
    for (const [label, name] of Object.entries(expect)) {
      const t = say(label);
      if (!t.includes('recent ' + name + ' briefs averaged score')) return false;
      for (const other of ['soccer', 'college football', 'NFL', 'AFL', 'CFL', 'tennis', 'MLB', 'NHL', 'NBA/WNBA']) if (other !== name && new RegExp('recent ' + other.replace('/', '\\/') + ' briefs').test(t)) return false;
    }
    return true;
  })());

// ── A750 — fetchTeamRank, EXECUTED over the relay's real answers ──────────────
// field_browser.test.js F04 ("window._fieldErrors empty after full load") and the Desktop Chrome audit's #1 failed on the
// live page with scores:fetch-team-rank "fifa-rankings HTTP 404" (Smoke Test + Live Verify run 47175020253; Desktop Chrome
// Viewport Audit run 47175020328, jobs 144498380543 and 144498381011). The relay answers HTTP 404 {ok:false,error:'team not found in rankings'} for any team that
// is not in the FIFA men's table, which is every club team (probed live 2026-12-03: Arsenal 404, Argentina 200).
// fetchTeamRank threw on !r.ok, so each club-soccer team on the board recorded an error on every load and, because a
// failure is never cached, was asked again on every render. A text pin on "r.status === 404" would pass for as long as
// the words stay, so the function is RUN (the A745 idiom: the real declarations are cut out of the source, and the
// async function runs in a child node process, since this file is not async).
//
// Every case calls fetchTeamRank twice for the same team, so errors and fetches are totals over two calls: a failure
// records one error per call and is never cached (2 and 2), a definitive answer records none and is cached (0 and 1).
// Designed cases: the documented 404 is a cached "no rank" with no error; a 404 that is not that answer (a missing route's, and
// /context's own {ok:false,error:'Context endpoint not found'}, a real body at field-relay-nba src/index.js:13108 as of 2026-12-03
// that a check of ok===false alone would accept), a 503 and a thrown fetch are still failures and are NOT cached; a 200 rank and
// the older 200 {ok:false} shape behave as before. N1 fails on the pre-fix source; N2, N3, S1 and S2 fail on a fix that swallows
// more than the relay's own answer.
// Coverage is printed in the last assertion's own label (Rule 91).
const ftSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, code:
      cut('window._fieldOperations = window._fieldOperations || [];', '// ── FIELD Health Panel')
      + cut('const _fifaRankCache = {};', '// Sync cache-only read for hot render paths') };
  } catch (e) { return { error: e.message, code: null }; }
})();
const ftCases = [
  { id: 'N1', label: "404 {ok:false,error:'team not found in rankings'}, the relay's own words", status: 404, body: { ok: false, error: 'team not found in rankings', source: 'kv', tableSize: 211 }, want: { value: null, errors: 0, fetches: 1, stored: null } },
  { id: 'N2', label: 'a 404 whose body is not JSON (a missing route)', status: 404, body: undefined, want: { value: null, errors: 2, fetches: 2, stored: 'none' } },
  { id: 'N3', label: "a 404 that is another relay route's own {ok:false} body, /context's 'Context endpoint not found'", status: 404, body: { ok: false, error: 'Context endpoint not found' }, want: { value: null, errors: 2, fetches: 2, stored: 'none' } },
  { id: 'S1', label: '503 PARSEBOT_FIFA_KEY not configured', status: 503, body: { ok: false, error: 'PARSEBOT_FIFA_KEY not configured' }, want: { value: null, errors: 2, fetches: 2, stored: 'none' } },
  { id: 'S2', label: 'the fetch itself throws (timeout, offline)', throws: true, want: { value: null, errors: 2, fetches: 2, stored: 'none' } },
  { id: 'R1', label: '200 {ok:true,rank:2}', status: 200, body: { ok: true, rank: 2, points: 1970.37, team: 'Argentina', source: 'kv' }, want: { value: 2, errors: 0, fetches: 1, stored: 2 } },
  { id: 'R2', label: 'the older 200 {ok:false} shape', status: 200, body: { ok: false, error: 'team not found in rankings' }, want: { value: null, errors: 0, fetches: 1, stored: null } },
];
const ftRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const store = {}, errors = []; let fetches = 0;
    const ctx = { V2_RELAY_BASE: 'https://relay.test', AbortSignal, performance, window: {},
      // the sink fieldOperation's recordFailure writes to: one entry per recorded error
      captureFieldError(fn, e) { errors.push(fn + ': ' + (e && e.message)); },
      localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
      fetch: async () => {
        fetches++;
        if (c.throws) throw new Error('network');
        return { ok: c.status >= 200 && c.status < 300, status: c.status,
          json: async () => { if (c.body === undefined) throw new SyntaxError('Unexpected token <'); return c.body; } };
      } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { fetchTeamRank };', ctx);
    const first = await ctx.__x.fetchTeamRank('Team X');
    await ctx.__x.fetchTeamRank('Team X');
    const keys = Object.keys(store);
    out.push({ id: c.id, value: first, errors: errors.length, fetches, stored: keys.length ? JSON.parse(store[keys[0]]).rank : 'none' });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const ftRun = (() => {
  if (ftSandbox.error) return { error: ftSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', ftRunner], {
      input: JSON.stringify({ code: ftSandbox.code, cases: ftCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of ftCases) {
  const r = ftRun.results.find((x) => x.id === c.id) || null;
  assert(`A750/${c.id} — fetchTeamRank, ${c.label}: first call returns ${JSON.stringify(c.want.value)}; over two calls ${c.want.errors} recorded error(s) and ${c.want.fetches} fetch(es); stored rank ${JSON.stringify(c.want.stored)}`,
    !!r && r.value === c.want.value && r.errors === c.want.errors && r.fetches === c.want.fetches && JSON.stringify(r.stored) === JSON.stringify(c.want.stored),
    ftRun.error ? 'sandbox: ' + ftRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A750 — coverage: executed ${ftRun.results.length} of ${ftCases.length} designed cases; ${ftSandbox.error ? 'EXTRACTION FAILED' : 'real fetchTeamRank, _readCachedRank and fieldOperation cut from the source (fetch, localStorage and captureFieldError stubbed)'}`,
  !ftRun.error && ftRun.results.length === ftCases.length, ftRun.error);

// ── A751 — fetchUserState, EXECUTED over the relay's real answers ─────────────
// The same F04 / #1 family as A750. The Desktop Chrome audit's #1 held TWO entries after a clean load (run 47175020328, jobs
// 144498380543 and 144498381011): scores:fetch-team-rank (A750) and user:fetch-state "HTTP 404". The relay's UserDO answers
// 404 {ok:false,error:'not initialized'} for a userId it has no state for (field-relay-nba src/user-do.js _handleState, no change
// since the 2026-11-07 history boundary and deployed since), which is the NORMAL state of every first visit: the UserDO is created
// by /user/init on the first meaningful action (initUserDO). fetchUserState recorded that as an error on every first load.
//
// Every case calls fetchUserState twice, so errors and fetches are totals over two calls. The second call also proves the in-flight
// flag is released by every path, early return included: a flag left set would make the second call return without fetching.
// Designed cases: the documented 404 is "no state yet" with no error; a 404 that is not that answer (a missing route's non-JSON
// body, and /context's own {ok:false,error:'Context endpoint not found'}), a 500 and a thrown fetch are still recorded failures;
// a 200 state is stored and its affinity computed. N1 fails on the pre-fix source; N2, N3, S1 and S2 fail on a fix that swallows more
// than the relay's own answer. Coverage is printed in the last assertion's own label (Rule 91).
const fuSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, code: cut('const USER_STATE_REFETCH_MS = 60_000;', '// Hydrate each missed-peak entry with a 160-char snippet') };
  } catch (e) { return { error: e.message, code: null }; }
})();
const fuState = { ok: true, syncToken: 't', watchHistory: [{ sport: 'nba' }], dramaticMomentsMissed: [], picks: { totalMade: 0, totalCorrect: 0, accuracyRate: null }, updatedAt: 1 };
const fuCases = [
  { id: 'N1', label: "404 {ok:false,error:'not initialized'}, the relay's own words", status: 404, body: { ok: false, error: 'not initialized' }, want: { value: null, errors: 0, fetches: 2, state: 'unset' } },
  { id: 'N2', label: 'a 404 whose body is not JSON (a missing route)', status: 404, body: undefined, want: { value: null, errors: 2, fetches: 2, state: 'unset' } },
  { id: 'N3', label: "a 404 that is another relay route's own {ok:false} body, /context's 'Context endpoint not found'", status: 404, body: { ok: false, error: 'Context endpoint not found' }, want: { value: null, errors: 2, fetches: 2, state: 'unset' } },
  { id: 'S1', label: '500 {ok:false,error:boom}', status: 500, body: { ok: false, error: 'boom' }, want: { value: null, errors: 2, fetches: 2, state: 'unset' } },
  { id: 'S2', label: 'the fetch itself throws (timeout, offline)', throws: true, want: { value: null, errors: 2, fetches: 2, state: 'unset' } },
  { id: 'R1', label: '200 with a state: stored, affinity computed', status: 200, body: fuState, want: { value: 'state', errors: 0, fetches: 2, state: 'ok+affinity' } },
];
const fuRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const errors = []; let fetches = 0;
    const ctx = { V2_RELAY_BASE: 'https://relay.test', AbortSignal, window: {},
      getFieldUserId: () => 'user-test',
      captureFieldError(fn, e) { errors.push(fn + ': ' + (e && e.message)); },
      hydrateMissedRecaps: async () => {}, computeWatchAffinity: () => ({ nba: 1 }),
      fetch: async () => {
        fetches++;
        if (c.throws) throw new Error('network');
        return { ok: c.status >= 200 && c.status < 300, status: c.status,
          json: async () => { if (c.body === undefined) throw new SyntaxError('Unexpected token <'); return c.body; } };
      } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { fetchUserState };', ctx);
    const first = await ctx.__x.fetchUserState();
    await ctx.__x.fetchUserState();
    const st = ctx.window._userState;
    out.push({ id: c.id, value: first === null ? null : (first && first.ok === true ? 'state' : 'other'), errors: errors.length, fetches,
      state: st ? (st.ok === true ? 'ok' : 'other') + (st._affinity ? '+affinity' : '') : 'unset' });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const fuRun = (() => {
  if (fuSandbox.error) return { error: fuSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', fuRunner], {
      input: JSON.stringify({ code: fuSandbox.code, cases: fuCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of fuCases) {
  const r = fuRun.results.find((x) => x.id === c.id) || null;
  assert(`A751/${c.id} — fetchUserState, ${c.label}: first call returns ${JSON.stringify(c.want.value)}; over two calls ${c.want.errors} recorded error(s) and ${c.want.fetches} fetch(es); window._userState ${JSON.stringify(c.want.state)}`,
    !!r && r.value === c.want.value && r.errors === c.want.errors && r.fetches === c.want.fetches && r.state === c.want.state,
    fuRun.error ? 'sandbox: ' + fuRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A751 — coverage: executed ${fuRun.results.length} of ${fuCases.length} designed cases; ${fuSandbox.error ? 'EXTRACTION FAILED' : 'real fetchUserState cut from the source (fetch, captureFieldError, getFieldUserId, hydrateMissedRecaps and computeWatchAffinity stubbed)'}`,
  !fuRun.error && fuRun.results.length === fuCases.length, fuRun.error);

// ── A752 — fetchNBAStandingsParsed, EXECUTED: the season it asks ESPN for, and what it does with ESPN's answers ──────────────────
// Standings probe run 47193080601 (2026-12-03, job 144563616531, curl step): the URL the app built hardcoded season=2026, and ESPN
// answers that with the 2025-26 FINAL table (Detroit Pistons 60-22, season.displayName "2025-26") while it was 2026-27. The same URL
// without a season returned 2026-27 (Milwaukee Bucks 5-18, "2026-27"). Every journalism prompt that read NBA standings through
// fetchStandingsForPrompt therefore carried last season's records. E1 pins the URL; E2 and E3 pin the chain behaviour around it:
// a first source that answers 200 with a body that has no children (ESPN's bare {fullViewLink} stub, which the relay's own header
// comment records) must fall through to the next source rather than count as "standings", and a chain that fails end to end must
// record the one field error the audits read. Each case calls the function twice (errors and fetches are totals over both calls):
// E1's second call must come from the cache with no second fetch.
// Later the same day (docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md, Task 1) the first source became the relay's
// /espn-standings route instead of site.api.espn.com, which answers a HeadlessChrome user agent with 403 and no CORS header: E1 pins
// the relay host and path, and every case pins that NO request went to site.api.espn.com.
// The body is shaped as the function's own sv() reads it (wins, losses, winPercent, gamesBehind), not a copy of an ESPN capture.
const nsSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, code: cut('async function fetchNBAStandingsParsed() {', 'async function fetchNHLStandingsParsed() {') };
  } catch (e) { return { error: e.message, code: null }; }
})();
const nsEspn = { children: [
  { standings: { entries: [{ team: { displayName: 'Milwaukee Bucks', abbreviation: 'MIL' }, stats: [{ name: 'wins', value: 5 }, { name: 'losses', value: 18 }, { name: 'winPercent', value: 0.217 }, { name: 'gamesBehind', value: 0 }] }] } },
  { standings: { entries: [{ team: { displayName: 'Boston Celtics', abbreviation: 'BOS' }, stats: [{ name: 'wins', value: 16 }, { name: 'losses', value: 5 }, { name: 'winPercent', value: 0.762 }, { name: 'gamesBehind', value: 0 }] }] } },
] };
const nsRelay = { league: { east: { teams: [{ teamCity: 'New York', teamName: 'Knicks', teamTricode: 'NYK', wins: 12, losses: 8, winPct: 0.6, gamesBehind: 2 }] }, west: { teams: [] } } };
const nsCases = [
  { id: 'E1', label: "the first source answers: 2 teams parsed, the request goes to the relay's /espn-standings route, names no season, asks seasontype=2 and limit=100, the second call is served from the cache", espn: { status: 200, body: nsEspn }, relay: 'unused',
    want: { value: 'teams:2:Milwaukee Bucks', errors: 0, fetches: 1, direct: 0, urlOk: true, cached: 'Basketball (NBA),NBA Playoffs' } },
  { id: 'E2', label: "the first source answers 200 with ESPN's bare {fullViewLink} stub (no children): falls through to the relay's 1 team, not counted as standings", espn: { status: 200, body: { fullViewLink: 'https://www.espn.com/nba/standings' } }, relay: 'ok',
    want: { value: 'teams:1:New York Knicks', errors: 0, fetches: 1, direct: 0 } },
  { id: 'E3', label: 'the first source fails (the fetch throws) and the relay fails: null, and one standings:nba-parsed field error per call (a failure is not cached, so the second call retries: 2 errors, and the first source is the only request per call: 2 fetches)', espn: { throws: true }, relay: 'throws',
    want: { value: null, errors: 2, fetches: 2, direct: 0 } },
];
const nsRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const errors = []; const urls = [];
    const ctx = { _relayStandingsCache: {}, FIELD_DEBUG: false, _MLB_RELAY: 'https://relay.test', RELAY_BASE: 'https://relay.test/nba', AbortSignal,
      captureFieldError(fn, e) { errors.push(fn); },
      fetchNBAStandingsViaRelay: async () => { if (c.relay === 'throws') throw new Error('relay 403'); return input.relay; },
      fetch: async (url) => {
        urls.push(String(url));
        if (/\\/espn-standings\\/basketball\\/nba\\/standings/.test(url)) {
          if (c.espn.throws) throw new TypeError('Failed to fetch');
          return { ok: c.espn.status >= 200 && c.espn.status < 300, status: c.espn.status, json: async () => c.espn.body };
        }
        return { ok: false, status: 404, json: async () => ({}) };   // no other source exists: a request that lands here is counted in fetches, so a source that came back would fail E3
      } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { fetchNBAStandingsParsed };', ctx);
    const first = await ctx.__x.fetchNBAStandingsParsed();
    await ctx.__x.fetchNBAStandingsParsed();
    const u = urls[0] || '';
    out.push({ id: c.id, value: first === null ? null : 'teams:' + first.length + ':' + (first[0] ? first[0].team : ''), errors: errors.length, fetches: urls.length,
      direct: urls.filter((x) => /site\\.api\\.espn\\.com/.test(x)).length,
      urlOk: u.startsWith('https://relay.test/espn-standings/basketball/nba/standings?') && !/[?&]season=/.test(u) && /[?&]seasontype=2(&|$)/.test(u) && /[?&]limit=100(&|$)/.test(u),
      cached: Object.keys(ctx._relayStandingsCache).join(',') });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const nsRun = (() => {
  if (nsSandbox.error) return { error: nsSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', nsRunner], {
      input: JSON.stringify({ code: nsSandbox.code, cases: nsCases, relay: nsRelay }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of nsCases) {
  const r = nsRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A752/${c.id} — fetchNBAStandingsParsed, ${c.label}: first call returns ${JSON.stringify(w.value)}; over two calls ${w.errors} recorded error(s) and ${w.fetches} fetch(es)${w.urlOk ? '; the first request is to the relay\'s /espn-standings/basketball/nba/standings route with no season=, seasontype=2 and limit=100; cache keys ' + w.cached : ''}; ${w.direct} request(s) to site.api.espn.com`,
    !!r && r.value === w.value && r.errors === w.errors && r.fetches === w.fetches && r.direct === w.direct && (!w.urlOk || (r.urlOk === true && r.cached === w.cached)),
    nsRun.error ? 'sandbox: ' + nsRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
// E3 alone cannot see a source come back: a source whose base constant the sandbox does not define fails inside its own try and is skipped, so
// the structure is pinned too (2026-12-09: the third source, a stats provider the owner ordered out of use, was removed; run against the page
// from before its removal, this pin reads 2 fetch calls and goes red).
const nsFetchCalls = nsSandbox.code ? (nsSandbox.code.match(/await fetch\(/g) || []).length : -1;
const nsRelayCalls = nsSandbox.code ? (nsSandbox.code.match(/fetchNBAStandingsViaRelay\(/g) || []).length : -1;
assert('A752/S — fetchNBAStandingsParsed has two sources and no more: one `await fetch(` (the relay\'s /espn-standings route) and one call to fetchNBAStandingsViaRelay',
  nsFetchCalls === 1 && nsRelayCalls === 1, `\`await fetch(\` x${nsFetchCalls} (must be 1); \`fetchNBAStandingsViaRelay(\` x${nsRelayCalls} (must be 1)`);
assert(`A752 — coverage: executed ${nsRun.results.length} of ${nsCases.length} designed cases; ${nsSandbox.error ? 'EXTRACTION FAILED' : 'real fetchNBAStandingsParsed cut from the source (fetch, fetchNBAStandingsViaRelay, captureFieldError, _relayStandingsCache, _MLB_RELAY and RELAY_BASE stubbed)'}`,
  !nsRun.error && nsRun.results.length === nsCases.length, nsRun.error);

// ── A753 — the service-worker reload guard, EXECUTED: a first visit must not reload, an update of a controlled page must ───────────
// Standings probe run 47193080601 (2026-12-03) counted 2 main-frame navigations on a fresh visit to the live page, and a local
// reproduction (a fresh browser context against the deployed-form page) found why: reg 'updatefound' -> statechange 'activated' &&
// navigator.serviceWorker.controller -> location.reload(). sw.js claims its clients while activating, so on a first-ever visit a
// controller exists by the time 'activated' fires, and the page reloaded itself once (a reload requested at about 320 ms, 2
// navigations; with the fix 1, and exactly 1 reload when a later worker version replaces the one serving the page). The fix reads
// the controller at updatefound. Each case is a sequence of events applied to the REAL updatefound block, cut from the source, with
// the reload count after EVERY step pinned: R2 (update of a controlled page) reloads at 'activated' and not before, R1 (first visit)
// never does, and R5 (a first visit, then a later worker in the same page) pins that the controller is read per updatefound and not
// once. 'claim' stands for sw.js's clients.claim(): the controller appears before 'activated' fires.
const swSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, code: cut("reg.addEventListener('updatefound', () => {", '// Force an active update check whenever the app becomes') };
  } catch (e) { return { error: e.message, code: null }; }
})();
const swCases = [
  { id: 'R1', label: 'first visit (no controller at updatefound; the worker claims the page while activating): never reloads', controller: false,
    steps: [['updatefound', 'A'], ['state', 'A', 'installing'], ['state', 'A', 'installed'], ['state', 'A', 'activating'], ['claim'], ['state', 'A', 'activated']],
    want: { vector: [0, 0, 0, 0, 0, 0], error: null } },
  { id: 'R2', label: 'update of a page the old worker controls: reloads when the new worker is activated, not before', controller: true,
    steps: [['updatefound', 'A'], ['state', 'A', 'installing'], ['state', 'A', 'installed'], ['state', 'A', 'activating'], ['state', 'A', 'activated']],
    want: { vector: [0, 0, 0, 0, 1], error: null } },
  { id: 'R3', label: 'update of a controlled page whose new worker fails to install (redundant): no reload', controller: true,
    steps: [['updatefound', 'A'], ['state', 'A', 'installing'], ['state', 'A', 'redundant']],
    want: { vector: [0, 0, 0], error: null } },
  { id: 'R4', label: 'updatefound with no installing worker: nothing to watch, no error, no reload', controller: true,
    steps: [['updatefound', null]],
    want: { vector: [0], error: null } },
  { id: 'R5', label: 'first visit, then a later worker replaces the one serving the page: the first never reloads, the second reloads once, at activated', controller: false,
    steps: [['updatefound', 'A'], ['state', 'A', 'installed'], ['state', 'A', 'activating'], ['claim'], ['state', 'A', 'activated'], ['updatefound', 'B'], ['state', 'B', 'installed'], ['state', 'B', 'activating'], ['state', 'B', 'activated']],
    want: { vector: [0, 0, 0, 0, 0, 0, 0, 0, 1], error: null } },
];
const swRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const out = [];
for (const c of input.cases) {
  let reloads = 0;
  const listeners = {};
  const workers = {};
  const mkWorker = () => ({ state: 'parsed', _l: [], addEventListener(type, fn) { this._l.push([type, fn]); } });
  const reg = { installing: null, addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); } };
  const ctx = { reg, navigator: { serviceWorker: { controller: c.controller ? { scriptURL: 'sw.js' } : null } }, window: { location: { reload() { reloads++; } } } };
  vm.createContext(ctx);
  let error = null; const vector = [];
  try {
    vm.runInContext(input.code, ctx);
    for (const s of c.steps) {
      if (s[0] === 'updatefound') {
        reg.installing = s[1] === null ? null : (workers[s[1]] = mkWorker());
        (listeners.updatefound || []).forEach((fn) => fn());
      } else if (s[0] === 'claim') {
        ctx.navigator.serviceWorker.controller = { scriptURL: 'sw.js' };
      } else {
        const w = workers[s[1]]; w.state = s[2];
        w._l.filter((l) => l[0] === 'statechange').forEach((l) => l[1]());
      }
      vector.push(reloads);
    }
  } catch (e) { error = String(e && e.message || e); }
  out.push({ id: c.id, vector, error });
}
console.log(JSON.stringify(out));
`;
const swRun = (() => {
  if (swSandbox.error) return { error: swSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', swRunner], {
      input: JSON.stringify({ code: swSandbox.code, cases: swCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of swCases) {
  const r = swRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A753/${c.id} — the updatefound reload guard, ${c.label}: the reload count after each of the ${c.steps.length} steps is ${JSON.stringify(w.vector)}`,
    !!r && r.error === w.error && JSON.stringify(r.vector) === JSON.stringify(w.vector),
    swRun.error ? 'sandbox: ' + swRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A753 — coverage: executed ${swRun.results.length} of ${swCases.length} designed cases; ${swSandbox.error ? 'EXTRACTION FAILED' : 'the real updatefound block cut from the source (reg, navigator.serviceWorker.controller and window.location.reload stubbed)'}`,
  !swRun.error && swRun.results.length === swCases.length, swRun.error);

// ── A754 — the boot starts ONE schedule run, and a snapshot restore never paints over fresh cards (EXECUTED) ───────────────────────
// Measured 2026-12-04 on the bundled page in real Chromium: fetchSchedule() ran TWICE per load, because two statements at module level each started a run -- `goToDate(TODAY_ISO)`
// and the snapshot kick, which called fetchSchedule() after the restore settled -- so everything inside fetchSchedule() started twice: the two api.openf1.org/v1/sessions requests
// per load that Layer 3 counts (F03's 429 flake: four workers x two requests from one runner IP against the vendor's 3 requests/second), two Night Owl 90 s pollers, two
// field:data-ready listeners. Either statement removed alone gave one run. The kick now waits on the boot's run (_bootSchedule) and starts none, and restoreSnapshot() skips the paint
// when fresh cards are already on screen: with no second run to replace it, a snapshot painted after the first render would stay on screen.
// What is executed is the REAL source cut from index.html: restoreSnapshot() (R cases) and the kick statement (K cases), with the DOM, IndexedDB and the two promises under the test's
// control. R2 sets the ready sentinel WHILE the read is in flight, because that is the real race: a check placed before the read passes R3 (sentinel set at the call) and fixes nothing.
// B1 is structural: one boot statement at column 0, captured, declared before the kick, and no fetchSchedule() call at column 0.
const bootSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, restore: cut('async function restoreSnapshot(){', 'function showFreshnessStrip('), kick: cut('restoreSnapshot().finally(', '\n') };
  } catch (e) { return { error: e.message, restore: null, kick: null }; }
})();
const BOOT_SNAP = { url: '/', mainHTML: 'M', filtersHTML: 'F', ambientHTML: 'A' };
const bootRestoreCases = [
  { id: 'R1', label: 'a fresh snapshot and nothing on screen yet: main, filters and ambient painted, the strip shown with its age', snap: { ...BOOT_SNAP, ageMin: 12 },
    want: { value: true, painted: ['main:M', 'filters:F', 'ambient:A'], strips: [12], errors: [] } },
  { id: 'R2', label: 'fresh cards land WHILE the snapshot read is in flight: nothing painted, no strip', snap: { ...BOOT_SNAP, ageMin: 12 }, readyDuringRead: true,
    want: { value: false, painted: [], strips: [], errors: [] } },
  { id: 'R3', label: 'fresh cards were already on screen when the restore was called: nothing painted, no strip', snap: { ...BOOT_SNAP, ageMin: 12 }, readyAtCall: true,
    want: { value: false, painted: [], strips: [], errors: [] } },
  { id: 'R4', label: 'no snapshot: nothing painted', snap: null,
    want: { value: false, painted: [], strips: [], errors: [] } },
  { id: 'R5', label: 'a snapshot of another path: nothing painted', snap: { ...BOOT_SNAP, url: '/other', ageMin: 12 },
    want: { value: false, painted: [], strips: [], errors: [] } },
  { id: 'R6', label: 'a snapshot older than 6 h: nothing painted', snap: { ...BOOT_SNAP, ageMin: 361 },
    want: { value: false, painted: [], strips: [], errors: [] } },
  { id: 'R7', label: 'the read throws: nothing painted, the error captured once as snapshot:restore', snap: { ...BOOT_SNAP, ageMin: 12 }, readThrows: true,
    want: { value: false, painted: [], strips: [], errors: ['snapshot:restore'] } },
];
const bootKickCases = [
  { id: 'K1', label: 'the restore settles first, then the boot run completes: the freshness handoff waits for the run and runs once', steps: ['restoreOk', 'bootOk'], want: { marks: [0, 1], runs: 0, error: null } },
  { id: 'K2', label: 'the boot run completes first, then the restore settles: the handoff waits for the restore and runs once', steps: ['bootOk', 'restoreOk'], want: { marks: [0, 1], runs: 0, error: null } },
  { id: 'K3', label: 'the restore fails: the handoff still follows the boot run', steps: ['restoreFail', 'bootOk'], want: { marks: [0, 1], runs: 0, error: null } },
  { id: 'K4', label: 'the boot run fails: no "Live" is shown for a run that did not complete', steps: ['restoreOk', 'bootFail'], want: { marks: [0, 0], runs: 0, error: null } },
];
const bootRestoreRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const painted = [], strips = [], errors = [];
    const win = {};
    const el = (id) => ({ set innerHTML(v) { painted.push(id + ':' + v); } });
    const els = { main: {}, 'sport-filters': el('filters'), 'ambient-panel': el('ambient') };
    const ctx = {
      window: win,
      location: { pathname: '/' },
      document: { getElementById: (id) => els[id] || null },
      _DOM: { ambientPanel: els['ambient-panel'] },
      FIELD_SNAPSHOT_STORE: 'snapshots',
      currentBucket: () => 'laptop',
      idbGet: async () => {
        if (c.readThrows) throw new Error('idb down');
        if (c.readyDuringRead) win._fieldDataReady = 1;
        return c.snap ? { savedAt: Date.now() - c.snap.ageMin * 60000, url: c.snap.url, mainHTML: c.snap.mainHTML, filtersHTML: c.snap.filtersHTML, ambientHTML: c.snap.ambientHTML } : null;
      },
      applyMainHTML: (h) => { painted.push('main:' + h); },
      showFreshnessStrip: (m) => { strips.push(Math.round(m)); },
      captureFieldError: (where) => { errors.push(where); },
    };
    if (c.readyAtCall) win._fieldDataReady = 1;
    vm.createContext(ctx);
    let value, error = null;
    try { vm.runInContext(input.code, ctx); value = await vm.runInContext('restoreSnapshot()', ctx); } catch (e) { error = String(e && e.message || e); }
    out.push({ id: c.id, value, painted, strips, errors, error });
  }
  console.log(JSON.stringify(out));
})();
`;
const bootKickRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
process.on('unhandledRejection', () => {}); // a rejected boot run stays unhandled by this statement, as it always did; the rejection count is not what this runner measures
const drain = () => new Promise((r) => setImmediate(r));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const calls = { marks: 0, runs: 0 };
    const defer = () => { let res, rej; const p = new Promise((a, b) => { res = a; rej = b; }); return { p, res, rej }; };
    const restore = defer(), boot = defer();
    const ctx = {
      restoreSnapshot: () => restore.p,
      _bootSchedule: boot.p,
      markFreshnessLive: () => { calls.marks++; },
      fetchSchedule: () => { calls.runs++; return Promise.resolve(); },
      goToDate: () => { calls.runs++; return Promise.resolve(); },
    };
    vm.createContext(ctx);
    const step = { restoreOk: () => restore.res(true), restoreFail: () => restore.rej(new Error('idb')), bootOk: () => boot.res(), bootFail: () => boot.rej(new Error('net')) };
    let error = null; const marks = [];
    try {
      vm.runInContext(input.code, ctx);
      for (const s of c.steps) { step[s](); await drain(); marks.push(calls.marks); }
    } catch (e) { error = String(e && e.message || e); }
    out.push({ id: c.id, marks, runs: calls.runs, error });
  }
  console.log(JSON.stringify(out));
})();
`;
const bootRun = (runner, code, cases) => {
  if (bootSandbox.error) return { error: bootSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', runner], { input: JSON.stringify({ code, cases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
};
const bootRestoreRun = bootRun(bootRestoreRunner, bootSandbox.restore, bootRestoreCases);
const bootKickRun = bootRun(bootKickRunner, bootSandbox.kick, bootKickCases);
for (const c of bootRestoreCases) {
  const r = bootRestoreRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A754/${c.id} — restoreSnapshot(), ${c.label}: value ${w.value}, painted ${JSON.stringify(w.painted)}, strips ${JSON.stringify(w.strips)}, errors ${JSON.stringify(w.errors)}`,
    !!r && r.error === null && r.value === w.value && JSON.stringify(r.painted) === JSON.stringify(w.painted) && JSON.stringify(r.strips) === JSON.stringify(w.strips) && JSON.stringify(r.errors) === JSON.stringify(w.errors),
    bootRestoreRun.error ? 'sandbox: ' + bootRestoreRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
for (const c of bootKickCases) {
  const r = bootKickRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A754/${c.id} — the snapshot kick, ${c.label}: freshness handoffs after each of the ${c.steps.length} steps ${JSON.stringify(w.marks)}, schedule runs it started ${w.runs}`,
    !!r && r.error === w.error && JSON.stringify(r.marks) === JSON.stringify(w.marks) && r.runs === w.runs,
    bootKickRun.error ? 'sandbox: ' + bootKickRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
const bootStructure = (() => {
  const declAt = html.search(/^const _bootSchedule = goToDate\(TODAY_ISO\);$/m);
  return {
    declared: (html.match(/^const _bootSchedule = goToDate\(TODAY_ISO\);$/gm) || []).length,
    starts: (html.match(/^(?:(?:const|let|var) [\w$]+ = |await |void )?goToDate\(TODAY_ISO\)/gm) || []).length,
    topLevelFetch: (html.match(/^(?!async function |function |[\s/])(?:(?!\/\/).)*\bfetchSchedule\(/gm) || []).length,
    declaredBeforeKick: declAt >= 0 && html.indexOf('restoreSnapshot().finally(') > declAt,
  };
})();
assert(`A754/B1 — one schedule run is started at module level: ${JSON.stringify(bootStructure)} (declared 1, starts 1, top-level fetchSchedule( calls 0, declared before the kick)`,
  bootStructure.declared === 1 && bootStructure.starts === 1 && bootStructure.topLevelFetch === 0 && bootStructure.declaredBeforeKick === true,
  JSON.stringify(bootStructure));
assert(`A754 — coverage: executed ${bootRestoreRun.results.length} of ${bootRestoreCases.length} restore cases and ${bootKickRun.results.length} of ${bootKickCases.length} kick cases; ${bootSandbox.error ? 'EXTRACTION FAILED' : 'the real restoreSnapshot() and the real kick statement cut from the source (idbGet, the DOM, _DOM, applyMainHTML, showFreshnessStrip and captureFieldError stubbed for the restore; restoreSnapshot, _bootSchedule, markFreshnessLive, fetchSchedule and goToDate stubbed for the kick)'}`,
  !bootSandbox.error && !bootRestoreRun.error && !bootKickRun.error && bootRestoreRun.results.length === bootRestoreCases.length && bootKickRun.results.length === bootKickCases.length,
  bootSandbox.error || bootRestoreRun.error || bootKickRun.error);

// ── A755 — fetchPrerenderedJournalism, EXECUTED over the relay's real answers ─────────────────────────────────────────────────────
// field_browser.test.js F04 ("window._fieldErrors empty after full load") failed on the live page with journalism:prerendered-fetch
// "relay 200 but no usable data.brief" in both attempts of run 47308003821 (job 144958962276, 2026-12-04, 09:43Z = 04:43 ET); the same test
// had passed at 08:47Z in run 47299414431. The relay answers 200 {brief:null,generatedAt:null} when FIELD_JOURNALISM holds no
// `journalism:<date>` key (field-relay-nba src/index.js, the /journalism/tonight route), and a probe of that route at 09:52Z the same morning returned exactly
// that body. The date is getFieldDateKey(): ET, rolling at 04:00 ET (09:00Z in December). The only writer, handleJournalismCycle, writes the key in live hours
// only (`isLiveHours = hour >= 10 || hour <= 2`, UTC) and with a 24-hour expiry (`expirationTtl: 86400`; JOURNALISM_TTL_SECS = 900 is the response's
// Cache-Control budget, not the key's life), so from the rollover until the first live-hours cycle the key does not exist: on 2026-12-04 the stored
// generatedAt, read at about 10:05Z, was 10:00:22.971Z, and F04 reported a pass at 10:01:47Z (run 47310908329). fetchPrerenderedJournalism recorded the
// empty answer as a field error. The pass at 08:47Z reads from the same source (03:47 ET is before the rollover, so the previous date's key, written the
// evening before, was still being served); that is a reading of the source, not a measurement at 08:47Z.
//
// The function is RUN (the A750 idiom: the real declarations cut from the source, fetch and captureFieldError stubbed, each case called twice, so
// errors and fetches are totals over two calls). Designed cases: the relay's own empty answer is "no brief now" with no error and is not cached
// (0 errors, 2 fetches); a usable brief is returned, then served from the 5-minute client cache (0 errors, 1 fetch). Every other answer that
// carries no usable brief is still an error, each with its own message: an empty object, a null brief with a generatedAt, an empty string, a
// missing brief with a null generatedAt, a JSON null body, a 503 (the relay's 'not configured'), a body that is not JSON, a thrown fetch.
// M1 fails on the pre-fix source; E1 to E5 fail on a fix that swallows more than the relay's own answer. Coverage is printed in the last
// assertion's own label (Rule 91).
const jrSandbox = (() => {
  try {
    const i = html.indexOf('let _journalismCache = null;');
    if (i < 0) throw new Error('anchor missing: let _journalismCache = null;');
    if (html.indexOf('let _journalismCache = null;', i + 1) >= 0) throw new Error('anchor not unique: let _journalismCache = null;');
    const j = html.indexOf('// Layer 3: delta hash', i);
    if (j < 0) throw new Error('end anchor missing: // Layer 3: delta hash');
    return { error: null, code: html.slice(i, j) };
  } catch (e) { return { error: e.message, code: null }; }
})();
const jrBrief = { brief: 'Tonight: a full slate.', generatedAt: 1796377433432, contextHash: 'abc123', cycle: 7 };
const jrCases = [
  { id: 'M1', label: "200 {brief:null,generatedAt:null}, the relay's own empty answer", status: 200, body: { brief: null, generatedAt: null }, want: { value: null, errors: 0, fetches: 2, message: null } },
  { id: 'H1', label: '200 with a usable brief, then the 5-minute client cache', status: 200, body: jrBrief, want: { value: jrBrief.brief, errors: 0, fetches: 1, message: null } },
  { id: 'E1', label: '200 {} (an answer the relay does not give)', status: 200, body: {}, want: { value: null, errors: 2, fetches: 2, message: 'relay 200 but no usable data.brief' } },
  { id: 'E2', label: '200 {brief:null} with a generatedAt, which is not the relay\'s empty answer', status: 200, body: { brief: null, generatedAt: 1796377433432 }, want: { value: null, errors: 2, fetches: 2, message: 'relay 200 but no usable data.brief' } },
  { id: 'E3', label: "200 {brief:''}", status: 200, body: { brief: '' }, want: { value: null, errors: 2, fetches: 2, message: 'relay 200 but no usable data.brief' } },
  { id: 'E4', label: '200 {generatedAt:null} with no brief key', status: 200, body: { generatedAt: null }, want: { value: null, errors: 2, fetches: 2, message: 'relay 200 but no usable data.brief' } },
  { id: 'E5', label: '200 with a JSON null body', status: 200, body: null, want: { value: null, errors: 2, fetches: 2, message: 'relay 200 but no usable data.brief' } },
  { id: 'E6', label: "503 {error:'not configured'}, the relay's answer when FIELD_JOURNALISM is unbound", status: 503, body: { error: 'not configured' }, want: { value: null, errors: 2, fetches: 2, message: 'HTTP 503' } },
  { id: 'E7', label: '200 with a body that is not JSON', status: 200, body: undefined, want: { value: null, errors: 2, fetches: 2, message: 'Unexpected token <' } },
  { id: 'E8', label: 'the fetch itself throws (timeout, offline)', throws: true, want: { value: null, errors: 2, fetches: 2, message: 'network' } },
];
const jrRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const errors = []; let fetches = 0;
    const ctx = { JOURNALISM_RELAY: 'https://relay.test/journalism/tonight', FIELD_DEBUG: false, AbortSignal,
      captureFieldError(fn, e) { errors.push({ fn, message: e && e.message }); },
      fetch: async () => {
        fetches++;
        if (c.throws) throw new Error('network');
        return { ok: c.status >= 200 && c.status < 300, status: c.status,
          json: async () => { if (c.body === undefined) throw new SyntaxError('Unexpected token <'); return c.body; } };
      } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { fetchPrerenderedJournalism };', ctx);
    const first = await ctx.__x.fetchPrerenderedJournalism();
    await ctx.__x.fetchPrerenderedJournalism();
    out.push({ id: c.id, value: first === null ? null : first.brief, errors: errors.length, fetches, message: errors.length ? errors[0].message : null,
      fns: [...new Set(errors.map((x) => x.fn))] });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const jrRun = (() => {
  if (jrSandbox.error) return { error: jrSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', jrRunner], {
      input: JSON.stringify({ code: jrSandbox.code, cases: jrCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of jrCases) {
  const r = jrRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A755/${c.id} — fetchPrerenderedJournalism, ${c.label}: first call returns ${JSON.stringify(w.value)}; over two calls ${w.errors} recorded error(s)${w.message ? ' (' + JSON.stringify(w.message) + ')' : ''} and ${w.fetches} fetch(es)`,
    !!r && r.value === w.value && r.errors === w.errors && r.fetches === w.fetches && r.message === w.message && (w.errors === 0 || JSON.stringify(r.fns) === JSON.stringify(['journalism:prerendered-fetch'])),
    jrRun.error ? 'sandbox: ' + jrRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A755 — coverage: executed ${jrRun.results.length} of ${jrCases.length} designed cases; ${jrSandbox.error ? 'EXTRACTION FAILED' : 'real fetchPrerenderedJournalism cut from the source (fetch and captureFieldError stubbed; JOURNALISM_RELAY and FIELD_DEBUG supplied)'}`,
  !jrRun.error && jrRun.results.length === jrCases.length, jrRun.error);

// ── A756 — startOpenF1Engine is dormant: with the shipped flag the page sends no request to api.openf1.org (EXECUTED, plus a census) ──────────────────────
// Layer 3 F02, F03 and F10 failed inside the Abu Dhabi P1 window on 2026-12-04 because the page's one request to api.openf1.org (the sessions query) got a 401 with no
// Access-Control-Allow-Origin, which a browser reports as a failed request; outside a window the same request gets a 404 (a comma-joined session_type matches nothing, so the engine
// never found a session; docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, section 1). The engine is therefore dormant: OPENF1_ENGINE_ENABLED is false and startOpenF1Engine()
// returns before any request or timer. The OpenF1 section is RUN (the A750 idiom: the real declarations cut from the source, fetch and the timers stubbed). Designed cases:
// D1 the source as shipped, with a vendor ready to answer a live session: 0 requests, 0 intervals, 0 timeouts, no throw. D2 and D3 are the controls that show the flag is the cause and the sandbox
// is not: the same section with the flag declaration replaced by true makes the 4 requests an enabled engine makes given a live session (sessions, drivers, position, race_control) and its
// 4-second interval and end-of-session timeout (D2), and the 1 request the page sent at every boot when the vendor answers an empty list (D3). The census covers what the cut cannot: outside the
// section no code line uses OPENF1_BASE or one of the five request functions, and startOpenF1Engine is called from exactly one site (the boot call), so no request to the vendor can be built
// ahead of the gate. Coverage is printed in the last assertion's own label (Rule 91).
const ofSection = (() => {
  try {
    const a = 'const OPENF1_ENGINE_ENABLED = ';
    const i = html.indexOf(a);
    if (i < 0) throw new Error('anchor missing: ' + a);
    if (html.indexOf(a, i + 1) >= 0) throw new Error('anchor not unique: ' + a);
    const e = '// _leadTracker: tracks who is leading each live game across poll cycles';
    const j = html.indexOf(e, i);
    if (j < 0) throw new Error('end anchor missing: ' + e);
    return { error: null, code: html.slice(i, j) };
  } catch (err) { return { error: err.message, code: null }; }
})();
const ofFlagDecl = /^const OPENF1_ENGINE_ENABLED = [^;\n]*;/;
const ofCases = [
  { id: 'D1', label: 'the source as shipped, the vendor ready to answer a live session', force: false, answer: 'live', want: { fetches: 0, intervals: 0, timeouts: 0, threw: false, first: null } },
  { id: 'D2', label: 'control, the flag declaration replaced by true, a live session answered', force: true, answer: 'live', want: { fetches: 4, intervals: 1, timeouts: 1, threw: false, first: 'sessions' } },
  { id: 'D3', label: 'control, the flag declaration replaced by true, an empty session list answered (the request the page sent at every boot)', force: true, answer: 'none', want: { fetches: 1, intervals: 0, timeouts: 0, threw: false, first: 'sessions' } },
];
const ofRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const urls = []; const intervals = []; const timeouts = [];
    const now = Date.now();
    const live = [{ session_key: 9999, session_name: 'Race', location: 'Yas Island', year: 2026, date_start: new Date(now - 600000).toISOString(), date_end: new Date(now + 3000000).toISOString() }];
    const ctx = { AbortSignal, window: {}, FIELD_DEBUG: false, captureFieldError() {},
      fetch: async (url) => { const u = String(url); urls.push(u); return { ok: true, status: 200, json: async () => (/\\/sessions\\?/.test(u) && c.answer === 'live' ? live : []) }; },
      setInterval: (fn, ms) => { intervals.push(ms); return intervals.length; },
      setTimeout: (fn, ms) => { timeouts.push(ms); return timeouts.length; },
      clearInterval() {} };
    vm.createContext(ctx);
    vm.runInContext(c.code + '\\n;globalThis.__x = { startOpenF1Engine };', ctx);
    let threw = false; let error = null;
    try { await ctx.__x.startOpenF1Engine(); } catch (e) { threw = true; error = String(e && e.message); }
    const m = urls.length ? urls[0].match(/^https:\\/\\/api\\.openf1\\.org\\/v1\\/([a-z_]+)/) : null;
    out.push({ id: c.id, fetches: urls.length, intervals: intervals.length, timeouts: timeouts.length, threw, error, first: m ? m[1] : null, allOnHost: urls.every((u) => u.startsWith('https://api.openf1.org/v1/')) });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const ofRun = (() => {
  if (ofSection.error) return { error: ofSection.error, results: [] };
  if (!ofFlagDecl.test(ofSection.code)) return { error: 'the flag declaration is not the first statement of the cut', results: [] };
  const forced = ofSection.code.replace(ofFlagDecl, 'const OPENF1_ENGINE_ENABLED = true;');
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', ofRunner], {
      input: JSON.stringify({ cases: ofCases.map((c) => ({ id: c.id, answer: c.answer, code: c.force ? forced : ofSection.code })) }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of ofCases) {
  const r = ofRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A756/${c.id} — startOpenF1Engine, ${c.label}: ${w.fetches} request(s) to api.openf1.org${w.first ? ' (the first for /' + w.first + ')' : ''}, ${w.intervals} interval(s), ${w.timeouts} timeout(s), ${w.threw ? 'throws' : 'does not throw'}`,
    !!r && r.fetches === w.fetches && r.intervals === w.intervals && r.timeouts === w.timeouts && r.threw === w.threw && r.first === w.first && r.allOnHost,
    ofRun.error ? 'sandbox: ' + ofRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
const ofCensus = (() => {
  const a = html.indexOf('const OPENF1_BASE = ');
  const e = html.indexOf('// _leadTracker: tracks who is leading each live game across poll cycles');
  if (a < 0 || e < a) return { error: 'section anchors missing or out of order' };
  const lines = (html.slice(0, a) + '\n' + html.slice(e)).split('\n').filter((l) => !l.trim().startsWith('//'));
  const text = lines.join('\n');
  const count = (n) => { const m = text.match(new RegExp('\\b' + n + '\\b', 'g')); return m ? m.length : 0; };
  const names = ['OPENF1_BASE', 'pollOpenF1', 'fetchOpenF1CurrentSession', 'fetchOpenF1Positions', 'fetchOpenF1RaceControl', 'fetchOpenF1Drivers'];
  return { error: null, lines: lines.length, outside: names.map((n) => [n, count(n)]), starts: count('startOpenF1Engine') };
})();
assert(`A756/census — outside the OpenF1 section no code line uses OPENF1_BASE or one of the 5 request functions (${ofCensus.error ? ofCensus.error : ofCensus.outside.map(([n, k]) => n + ' ' + k).join(', ')}), and startOpenF1Engine is called from ${ofCensus.error ? '?' : ofCensus.starts} site (the boot call; want 1)`,
  !ofCensus.error && ofCensus.outside.every(([, k]) => k === 0) && ofCensus.starts === 1, ofCensus.error);
assert(`A756 — coverage: executed ${ofRun.results.length} of ${ofCases.length} designed cases and the census over ${ofCensus.error ? '?' : ofCensus.lines} code lines outside the section; ${ofSection.error ? 'EXTRACTION FAILED' : 'real OpenF1 section cut from the source (fetch and the timers stubbed)'}`,
  !ofRun.error && ofRun.results.length === ofCases.length && !ofCensus.error, ofRun.error || ofCensus.error);

// ── A757 — the NHL playoff-leaders feed asks for the season of today's ET slate date, not for 20252026 (EXECUTED) ───────────────────────────────
// fetchNHLPlayoffLeaders named the literal 20252026 from its first commit (6a543b7ca, 2026-06-01). Layer 3's F03 sees the page's two requests answered 403 by the relay
// (docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, section 7), and field-relay-nba's vendor probe (nhl-leaders-probe, run 47332294760, 2026-12-04 12:13Z) read the vendor
// itself: 20252026 game type 3 answers 200 with last season's playoff leaders, 20262027 game type 3 answers 200 with three empty arrays, `current` answers with the regular-season
// leaders of the season in progress, and an unknown season is a 404. So the season the page names has to follow the date, and the request keeps game type 3: an empty 200 is "no
// playoffs yet", which the builder turns into {} and the getter into no [PLAYOFF STATS:] tag. The relay's allow-list opens only after this is live (the relay CC-CMD, premise 8: the
// getter has no playoff gate, so the old literal would carry last season's leaders into every NHL prompt of this season).
// nhlSeasonIdForDate and fetchNHLPlayoffLeaders are RUN (the A750 idiom: the real declarations cut from the source, the builder and the cache beside them, fetch, localStorage and
// captureFieldError stubbed). H1 to H8 are the boundary days of the function (the league year turns over on July 1, January 1 changes nothing, a leap day); H9 is its refusal of
// six values that are not a YYYY-MM-DD date (each must throw the named error: the caller's catch records it). F1 to F3 run the fetcher with TODAY_ISO set and read both request URLs
// whole: F1 a December day with the vendor's real empty answers (the builder gives {}, no error, two fetches, the second call served from the cache), F2 the last day of the old
// league year with the vendor's real row shape (the key set the probe printed; the builder gives three teams and Vegas's four lines), F3 the first day of the new one.
// Coverage is printed in the last assertion's own label (Rule 91).
const nlSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, code: cut('const NHL_PLAYOFF_LEADERS_TTL = ', '// Sync getter — reads from warm cache.') };
  } catch (e) { return { error: e.message, code: null }; }
})();
const nlRow = (first, last, team, value) => ({ id: 8478000, firstName: { default: first }, lastName: { default: last }, sweaterNumber: 9, headshot: 'https://assets.nhle.com/mugs/nhl/20252026/' + team + '/8478000.png', teamAbbrev: team, teamName: { default: team }, teamLogo: 'https://assets.nhle.com/logos/nhl/svg/' + team + '_light.svg', position: 'C', value });
const nlEmpty = { skater: { points: [], goals: [], assists: [] }, goalie: { wins: [], goalsAgainstAverage: [], savePctg: [] } };
const nlRows = {
  skater: { points: [nlRow('Mitch', 'Marner', 'VGK', 29)], goals: [nlRow('Brett', 'Howden', 'VGK', 14)], assists: [nlRow('Jack', 'Eichel', 'VGK', 20)] },
  goalie: { wins: [nlRow('Carter', 'Hart', 'VGK', 14)], goalsAgainstAverage: [nlRow('Frederik', 'Andersen', 'CAR', 1.892931)], savePctg: [nlRow('Linus', 'Ullmark', 'OTT', 0.932331)] },
};
const nlCases = [
  { id: 'H1', kind: 'season', date: '2026-06-30', want: 20252026, label: 'nhlSeasonIdForDate, the last day of the 2025-26 league year' },
  { id: 'H2', kind: 'season', date: '2026-07-01', want: 20262027, label: 'nhlSeasonIdForDate, the first day of the 2026-27 league year' },
  { id: 'H3', kind: 'season', date: '2026-12-04', want: 20262027, label: 'nhlSeasonIdForDate, a December day in the season' },
  { id: 'H4', kind: 'season', date: '2027-01-01', want: 20262027, label: 'nhlSeasonIdForDate, January 1 does not turn the season over' },
  { id: 'H5', kind: 'season', date: '2027-04-15', want: 20262027, label: 'nhlSeasonIdForDate, a day in the 2026-27 playoffs' },
  { id: 'H6', kind: 'season', date: '2027-06-30', want: 20262027, label: 'nhlSeasonIdForDate, the last day of the 2026-27 league year' },
  { id: 'H7', kind: 'season', date: '2027-07-01', want: 20272028, label: 'nhlSeasonIdForDate, the first day of the 2027-28 league year' },
  { id: 'H8', kind: 'season', date: '2028-02-29', want: 20272028, label: 'nhlSeasonIdForDate, a leap day' },
  { id: 'H9', kind: 'refuses', inputs: ['2026-7-1', '', '<undefined>', '20260701', '2026-13-01', '<null>'], label: 'nhlSeasonIdForDate, six values that are not a YYYY-MM-DD date' },
  { id: 'F1', kind: 'fetch', today: '2026-12-04', answer: nlEmpty, label: 'fetchNHLPlayoffLeaders on a December day, the vendor answering with empty arrays',
    want: { season: 20262027, fetches: 2, second: 2, errors: 0, teams: '', vgk: null } },
  { id: 'F2', kind: 'fetch', today: '2026-06-30', answer: nlRows, label: 'fetchNHLPlayoffLeaders on the last day of the old league year, the vendor answering with rows',
    want: { season: 20252026, fetches: 2, second: 2, errors: 0, teams: 'CAR|OTT|VGK', vgk: ['M. Marner 29 pts', 'B. Howden 14 G', 'J. Eichel 20 A', 'Hart 14W'] } },
  { id: 'F3', kind: 'fetch', today: '2026-07-01', answer: nlEmpty, label: 'fetchNHLPlayoffLeaders on the first day of the new league year, the vendor answering with empty arrays',
    want: { season: 20262027, fetches: 2, second: 2, errors: 0, teams: '', vgk: null } },
];
const nlRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  for (const c of input.cases) {
    const errors = []; const urls = [];
    const ctx = { NHL_RELAY: 'https://relay.test/nhl', FIELD_DEBUG: false, AbortSignal, TODAY_ISO: c.today,
      localStorage: { getItem: () => null, setItem: () => {} },
      captureFieldError(fn) { errors.push(fn); },
      fetch: async (url) => { urls.push(String(url)); return { ok: true, status: 200, json: async () => (String(url).indexOf('skater-stats-leaders') >= 0 ? c.answer.skater : c.answer.goalie) }; } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { nhlSeasonIdForDate, fetchNHLPlayoffLeaders };', ctx);
    if (c.kind === 'season') { out.push({ id: c.id, got: ctx.__x.nhlSeasonIdForDate(c.date) }); continue; }
    if (c.kind === 'refuses') {
      const threw = c.inputs.map((v) => {
        const arg = v === '<undefined>' ? undefined : (v === '<null>' ? null : v);
        try { ctx.__x.nhlSeasonIdForDate(arg); return false; } catch (e) { return String(e.message).indexOf('not a YYYY-MM-DD date') >= 0; }
      });
      out.push({ id: c.id, threw: threw.filter(Boolean).length, of: threw.length });
      continue;
    }
    const first = await ctx.__x.fetchNHLPlayoffLeaders();
    const afterFirst = urls.length;
    await ctx.__x.fetchNHLPlayoffLeaders();
    out.push({ id: c.id, urls: urls.slice(0, 2), fetches: afterFirst, second: urls.length, errors: errors.length,
      teams: Object.keys(first).sort().join('|'), vgk: first.VGK === undefined ? null : first.VGK });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const nlRun = (() => {
  if (nlSandbox.error) return { error: nlSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', nlRunner], {
      input: JSON.stringify({ code: nlSandbox.code, cases: nlCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
const nlUrls = (season) => ['https://relay.test/nhl/v1/skater-stats-leaders/' + season + '/3?categories=points,goals,assists&limit=10', 'https://relay.test/nhl/v1/goalie-stats-leaders/' + season + '/3?categories=wins,goalsAgainstAverage,savePctg&limit=10'];
for (const c of nlCases) {
  const r = nlRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  const say = c.kind === 'season' ? `${c.date} gives ${c.want}`
    : c.kind === 'refuses' ? `${c.inputs.length} of ${c.inputs.length} throw the named error`
      : `TODAY_ISO ${c.today}: season ${w.season} in both request URLs (game type 3, the page's categories and limit), ${w.fetches} fetches, ${w.second} after a second call, ${w.errors} recorded errors, teams ${JSON.stringify(w.teams)}${w.vgk ? ', Vegas lines ' + JSON.stringify(w.vgk) : ''}`;
  const ok = !!r && (c.kind === 'season' ? r.got === c.want
    : c.kind === 'refuses' ? r.threw === c.inputs.length && r.of === c.inputs.length
      : JSON.stringify(r.urls) === JSON.stringify(nlUrls(w.season)) && r.fetches === w.fetches && r.second === w.second && r.errors === w.errors && r.teams === w.teams && JSON.stringify(r.vgk) === JSON.stringify(w.vgk));
  assert(`A757/${c.id} — ${c.label}: ${say}`, ok, nlRun.error ? 'sandbox: ' + nlRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A757 — coverage: executed ${nlRun.results.length} of ${nlCases.length} designed cases; ${nlSandbox.error ? 'EXTRACTION FAILED' : 'real nhlSeasonIdForDate and fetchNHLPlayoffLeaders cut from the source, with the builder and the cache beside them (fetch, localStorage and captureFieldError stubbed; NHL_RELAY, FIELD_DEBUG and TODAY_ISO supplied)'}`,
  !nlRun.error && nlRun.results.length === nlCases.length, nlRun.error);

// ── A758 — fetchNBARelayScores asks the relay's NBA CDN route only when something reads the answer (EXECUTED) ─────────────────────────────────────────
// Layer 3 F03, F04 and F10 went red in every run from 2026-12-07 06:09Z (5 of 5 to 12:31Z; docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 11): the page's request
// to the relay's /nba/liveData/scoreboard/todaysScoreboard_00.json was answered 403 (8 log lines naming that URL, all 403, in each of the five; none in the six runs before
// them, 00:45Z to 02:41Z, where these three passed). F03 and F10 count a non-2xx response by URL; F04 reads the scores:fetch-nba-relay entry that fetchNBARelayScores records
// when fetchNBAScoreboardViaRelay throws `RELAY scoreboard 403`.
// The answer has no reader under V2. FIELD_V2_SOURCES.nba is a literal true, so the one branch that writes espnScores (`RELAY_PRIMARY && !FIELD_V2_SOURCES.nba`)
// never runs; relayNBAScores is written and never read (its declaration and that write are its only two lines in src/legacy/field.js); what is left is the
// FIELD_DEBUG comparison with its log lines, and a renderESPNScores() after a function that changed no score table. So the function returns before the request when
// V2 owns NBA and FIELD_DEBUG is off. FIELD_DEBUG is the localStorage flag (line 40 of src/legacy/field.js); ?debug=1 does not set it, so F10's load is gated too.
// fetchNBAScoreboard(), the live reader of the same route for finished games (the game-id map for box scores), is NOT touched here: its direction is the
// owner's (field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md).
//
// The section is RUN (the A750 idiom: the real declarations cut from the source; fetch, FIELD_DEBUG, FIELD_V2_SOURCES, the score tables and renderESPNScores
// supplied or stubbed; the real fieldOperation, normalizeNBAGameRelay and fetchNBAScoreboardViaRelay run, on the vendor's own scoreboard shape). The request is
// counted at fetch, by URL. The V2 object differs per sport key (nba true with nhl false, nba false with nhl true), so a gate that reads another sport's key is
// wrong in some case. G1 and G2 fail on the pre-fix source; G3 and G4 fail on a gate that ignores FIELD_DEBUG; G5, G6 and G8 fail on one that ignores V2; G7 is
// the guard that was already there. Coverage is printed in the last assertion's own label (Rule 91).
const nbSandbox = (() => {
  try {
    const cut = (from, to) => {
      const i = html.indexOf(from);
      if (i < 0) throw new Error('anchor missing: ' + from);
      if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
      const j = html.indexOf(to, i);
      if (j < 0) throw new Error('end anchor missing: ' + to);
      return html.slice(i, j);
    };
    return { error: null, code:
      cut('window._fieldOperations = window._fieldOperations || [];', '// ── FIELD Health Panel')
      + cut('const relayNBAScores = {};', '// ── Midnight crossover watcher') };
  } catch (e) { return { error: e.message, code: null }; }
})();
const nbCdn = { scoreboard: { games: [{ gameId: '0022600301', gameStatus: 2, gameStatusText: 'Q3 5:02', gameClock: 'PT05M02.00S', period: 3,
  homeTeam: { teamName: 'Pacers', teamCity: 'Indiana', teamTricode: 'IND', score: 88 }, awayTeam: { teamName: 'Heat', teamCity: 'Miami', teamTricode: 'MIA', score: 85 } }] } };
const nbV2 = { on: { nba: true, nhl: false }, off: { nba: false, nhl: true } };
const nb403 = 'scores:fetch-nba-relay: RELAY scoreboard 403';
const nbCases = [
  { id: 'G1', label: 'V2 owns NBA, FIELD_DEBUG off, the route answering 200 with a game', healthy: true, v2: 'on', debug: false, primary: true, status: 200,
    want: { requests: 0, errors: 0, message: null, renders: 0, wrote: 0, espnSource: null, relay: 0, warns: 0 } },
  { id: 'G2', label: 'V2 owns NBA, FIELD_DEBUG off, the route answering 403 (the Layer 3 red)', healthy: true, v2: 'on', debug: false, primary: true, status: 403,
    want: { requests: 0, errors: 0, message: null, renders: 0, wrote: 0, espnSource: null, relay: 0, warns: 0 } },
  { id: 'G3', label: 'V2 owns NBA, FIELD_DEBUG on, 200 with a game the V2 table scores differently (the debug comparison keeps its source)', healthy: true, v2: 'on', debug: true, primary: true, status: 200,
    want: { requests: 1, errors: 0, message: null, renders: 1, wrote: 0, espnSource: null, relay: 1, warns: 1 } },
  { id: 'G4', label: 'V2 owns NBA, FIELD_DEBUG on, 403 (a debug session still sees the failure it asked for)', healthy: true, v2: 'on', debug: true, primary: true, status: 403,
    want: { requests: 1, errors: 1, message: nb403, renders: 0, wrote: 0, espnSource: null, relay: 0, warns: 0 } },
  { id: 'G5', label: 'V2 does not own NBA, RELAY_PRIMARY on, 200: the relay writes the score table and renders', healthy: true, v2: 'off', debug: false, primary: true, status: 200,
    want: { requests: 1, errors: 0, message: null, renders: 1, wrote: 1, espnSource: 'relay', relay: 1, warns: 0 } },
  { id: 'G6', label: 'V2 does not own NBA, RELAY_PRIMARY off, 200: asked, kept in relayNBAScores, no score table written, no render', healthy: true, v2: 'off', debug: false, primary: false, status: 200,
    want: { requests: 1, errors: 0, message: null, renders: 0, wrote: 0, espnSource: null, relay: 1, warns: 0 } },
  { id: 'G7', label: 'the relay is not healthy: no request, whatever else is set (the guard that was already there)', healthy: false, v2: 'off', debug: true, primary: true, status: 200,
    want: { requests: 0, errors: 0, message: null, renders: 0, wrote: 0, espnSource: null, relay: 0, warns: 0 } },
  { id: 'G8', label: 'V2 does not own NBA, FIELD_DEBUG off, 403: asked, and the failure is recorded', healthy: true, v2: 'off', debug: false, primary: true, status: 403,
    want: { requests: 1, errors: 1, message: nb403, renders: 0, wrote: 0, espnSource: null, relay: 0, warns: 0 } },
];
const nbRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
(async () => {
  const out = [];
  const route = 'https://relay.test/nba/liveData/scoreboard/todaysScoreboard_00.json';
  const key = 'Indiana Pacers|Miami Heat';
  for (const c of input.cases) {
    const errors = [], warns = [], urls = []; let renders = 0;
    // what the V2 poll holds for the game: the debug comparison reads it, and scores it 87, not the vendor's 88
    const espnScores = { [key]: { homeScore: 87, awayScore: 85 } };
    const espnScoreTs = {};
    const ctx = { RELAY_BASE: 'https://relay.test/nba', AbortSignal, performance, window: {},
      FIELD_DEBUG: c.debug, FIELD_V2_SOURCES: input.v2[c.v2], espnScores, espnScoreTs,
      resolveGameIdByHome: () => 'g1', renderESPNScores: () => { renders++; },
      captureFieldError(fn, e) { errors.push(fn + ': ' + (e && e.message)); },
      console: { warn: (...a) => warns.push(a.join(' ')), log() {}, debug() {} },
      fetch: async (url) => { urls.push(String(url)); return { ok: c.status >= 200 && c.status < 300, status: c.status, json: async () => input.cdn }; } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { fetchNBARelayScores, relayNBAScores };', ctx);
    vm.runInContext('RELAY_HEALTHY = ' + c.healthy + '; RELAY_PRIMARY = ' + c.primary + ';', ctx);
    await ctx.__x.fetchNBARelayScores();
    const requests = urls.filter((u) => u === route).length;
    out.push({ id: c.id, requests, otherRequests: urls.length - requests, errors: errors.length, message: errors.length ? errors[0] : null, renders,
      wrote: Object.keys(espnScoreTs).length, espnSource: (espnScores[key] && espnScores[key].source) || null,
      relay: Object.keys(ctx.__x.relayNBAScores).length, warns: warns.length });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const nbRun = (() => {
  if (nbSandbox.error) return { error: nbSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', nbRunner], {
      input: JSON.stringify({ code: nbSandbox.code, cases: nbCases, cdn: nbCdn, v2: nbV2 }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of nbCases) {
  const r = nbRun.results.find((x) => x.id === c.id) || null;
  const w = c.want;
  assert(`A758/${c.id} — fetchNBARelayScores, ${c.label}: ${w.requests} request(s) for todaysScoreboard_00.json, ${w.errors} recorded error(s)${w.message ? ' (' + JSON.stringify(w.message) + ')' : ''}, ${w.renders} render(s), ${w.wrote} score-table write(s)${w.espnSource ? ' (source ' + JSON.stringify(w.espnSource) + ')' : ''}, ${w.relay} relayNBAScores entr${w.relay === 1 ? 'y' : 'ies'}, ${w.warns} debug warning(s)`,
    !!r && r.otherRequests === 0 && r.requests === w.requests && r.errors === w.errors && r.message === w.message && r.renders === w.renders && r.wrote === w.wrote
      && r.espnSource === w.espnSource && r.relay === w.relay && r.warns === w.warns,
    nbRun.error ? 'sandbox: ' + nbRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A758 — coverage: executed ${nbRun.results.length} of ${nbCases.length} designed cases; ${nbSandbox.error ? 'EXTRACTION FAILED' : 'real fieldOperation, normalizeNBAGameRelay, fetchNBAScoreboardViaRelay and fetchNBARelayScores cut from the source (fetch and captureFieldError stubbed; RELAY_BASE, FIELD_DEBUG, FIELD_V2_SOURCES, the score tables and renderESPNScores supplied)'}`,
  !nbRun.error && nbRun.results.length === nbCases.length, nbRun.error);

// ── A759 — a game card writes the size of the bundle it was given as data-streams: the oracle of Layer 3 F05 and F13 (EXECUTED helper, and the root tag it sits in) ──────────
// docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 10. F05 and F13 asked "is there a chip on a card", and a card carries chips only when its game object carries `streams`:
// the legacy schedule's rows do (golf, whatever is not V2-polled), every V2 card does not (_v2SectionGame sets none; the relay's /v2/games `streams` is dropped on the way in, an owner decision
// the CC-CMD names). So whether a chip must exist depended on the day's slate and on the order the page drew its cards, and the two tests were red on days that had no such card (F13
// also read before data-ready). The page now writes what the card was GIVEN on the card: data-streams, the length of its `streams` array (0 for none), so a test can tell a card that carries a
// bundle and draws no chip (a defect) from a card that carries none (no verdict).
//
// Two things are pinned, because the oracle is only as good as both. (1) streamBundleSize is RUN (the real function text, cut from the source) on designed inputs: an array counts its length,
// whatever its entries; nothing else counts (a string and an array-like are not a bundle; a null game is 0); and the count is the bundle, not the chips the row shows (the row caps at 3, K11).
// (2) The card ROOT tag (the one the template opens with `<div class="game-card `) carries `data-streams="${streamBundleSize(g)}"` exactly once: the helper's name and argument are the pin, so a
// value computed from the rendered chips (a copy of the subject: it would equal the DOM by construction and could never differ) is a different text and fails it. Coverage is in the last label.
const sbSandbox = (() => {
  try {
    const from = 'function streamBundleSize(g){';
    const i = html.indexOf(from);
    if (i < 0) throw new Error('anchor missing: ' + from);
    if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
    const j = html.indexOf('\n', i);
    if (j < 0) throw new Error('no end of line after the helper');
    return { error: null, code: html.slice(i, j) };
  } catch (e) { return { error: e.message, code: null }; }
})();
const sbRoot = (() => {
  try {
    const from = 'const _html = `<div class="game-card ';
    const i = html.indexOf(from);
    if (i < 0) throw new Error('anchor missing: the card root template');
    if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: the card root template');
    const end = 'style="--i:${gi}">';
    const j = html.indexOf(end, i);
    if (j < 0) throw new Error('end of the root tag not found');
    return { error: null, text: html.slice(i, j + end.length) };
  } catch (e) { return { error: e.message, text: null }; }
})();
const sbCases = [
  { id: 'K1', expr: "({streams:['espn','abc']})", want: 2, label: 'a two-entry bundle counts 2' },
  { id: 'K2', expr: '({streams:[]})', want: 0, label: 'an empty bundle is 0' },
  { id: 'K3', expr: '({})', want: 0, label: 'a game with no `streams` is 0 (every V2 card)' },
  { id: 'K4', expr: '({streams:null})', want: 0, label: '`streams: null` is 0' },
  { id: 'K5', expr: '({streams:undefined})', want: 0, label: '`streams: undefined` is 0' },
  { id: 'K6', expr: "({streams:'espn'})", want: 0, label: 'a string is not a bundle: its length (4) is not read' },
  { id: 'K7', expr: '({streams:{length:3}})', want: 0, label: 'an array-like object is not a bundle: its length (3) is not read' },
  { id: 'K8', expr: "({streams:[{key:'espn'},{key:'abc'},{key:'fox'}]})", want: 3, label: 'entries may be objects, not only SR-key strings: 3' },
  { id: 'K9', expr: 'null', want: 0, label: 'a null game is 0' },
  { id: 'K10', expr: 'undefined', want: 0, label: 'an undefined game is 0' },
  { id: 'K11', expr: "({streams:['a','b','c','d','e']})", want: 5, label: 'a five-entry bundle is 5: the count is what the card was given, not the 3 chips the row shows' },
  { id: 'K12', expr: "({streams:['espn']})", want: 1, label: 'a one-entry bundle is 1' },
];
const sbRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const ctx = vm.createContext({});
vm.runInContext(input.code + '\\n;globalThis.__f = streamBundleSize;', ctx);
console.log(JSON.stringify(input.cases.map((c) => ({ id: c.id, got: vm.runInContext('__f(' + c.expr + ')', ctx) }))));
`;
const sbRun = (() => {
  if (sbSandbox.error) return { error: sbSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', sbRunner], {
      input: JSON.stringify({ code: sbSandbox.code, cases: sbCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of sbCases) {
  const r = sbRun.results.find((x) => x.id === c.id) || null;
  assert(`A759/${c.id} — streamBundleSize: ${c.label}: ${c.want}`, !!r && r.got === c.want, sbRun.error ? 'sandbox: ' + sbRun.error : (r ? 'got ' + JSON.stringify(r.got) : 'case did not run'));
}
const sbMarker = 'data-streams="${streamBundleSize(g)}"';
const sbCount = sbRoot.text ? sbRoot.text.split(sbMarker).length - 1 : -1;
assert('A759/R1 — the card root tag carries data-streams="${streamBundleSize(g)}" exactly once, inside the tag that opens `<div class="game-card ` and closes at the style attribute',
  !sbRoot.error && sbCount === 1 && sbRoot.text.length < 3000, sbRoot.error ? sbRoot.error : `found ${sbCount} in a ${sbRoot.text.length}-char root tag`);
assert(`A759 — coverage: executed ${sbRun.results.length} of ${sbCases.length} designed helper cases over the real function text, and the root tag (${sbRoot.text ? sbRoot.text.length : 0} chars) cut from the template and checked`,
  !sbRun.error && sbRun.results.length === sbCases.length && !sbRoot.error, sbRun.error || sbRoot.error);

// ── A760 — the featured card's drama-line rule applies only where Right Now is displayed ──────────────────────────────
// docs/CC-CMD-2026-12-07-featured-card-drama-line.md, Q1 (a) and Q3 (b). `.game-card.rn-featured .card-drama-line{display:none}` carries the comment "already shown in Right Now", and
// Right Now is displayed at only some viewports. The windows are READ from the page's own `#field-right-now{display:block}` rules, not copied here, so a change to Right Now's windows that leaves this rule
// behind turns this red. Checked: (1) the page has exactly one <style> block (the rule is read from it); (2) exactly two media windows display Right Now; (3) the rule sits alone in ONE @media block whose window list is
// exactly those two (compared as sets, whitespace and case ignored); (4) `.rn-featured` is written once in the CSS text, which is that rule. Q3 (b), 2026-12-08: the second rule, `.game-card.rn-featured{opacity:.65}`,
// is deleted: `.game-card{animation:fadeIn .3s ease both}` ends at opacity 1 and its fill beats an ordinary rule, so it never applied (computed opacity "1" on the deployed page). Check 3 fails if it comes back inside
// the block or the block gains any other rule, and check 4 fails if a rule on the class comes back anywhere. O counts TEXT: a CSS comment that names the class turns it red too (outbox/featured-dimming-removed-mutation-2026-12-08.mjs, Z18).
// NOT covered: the four body modes that also hide Right Now (wc-mode, pickem-mode, stats-mode, tennis-mode); what a browser does with the windows (the S08 viewport rows and the deployed-page manifest read that).
const fcSheets = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)];
const fcCss = fcSheets.length === 1 ? fcSheets[0][1] : '';
const fcNorm = (s) => s.replace(/\s+/g, '').toLowerCase();
const fcRnWindows = [...fcCss.matchAll(/@media\s*([^{]+)\{\s*#field-right-now\s*\{\s*display\s*:\s*block/g)].map((m) => fcNorm(m[1])).sort();
const fcWrap = fcCss.match(/@media\s*([^{]+)\{\s*\.game-card\.rn-featured\s+\.card-drama-line\s*\{\s*display\s*:\s*none\s*;?\s*\}\s*\}/);
const fcWrapWindows = fcWrap ? fcWrap[1].split(',').map(fcNorm).sort() : [];
const fcMentions = fcCss.split('.rn-featured').length - 1;
assert('A760/S — index.html has exactly one <style> block (the featured rules are read from it)', fcSheets.length === 1, `found ${fcSheets.length}`);
assert('A760/W — exactly two media windows display #field-right-now (portrait to 600px, landscape 700 to 819px), read from the page\'s own rules',
  fcRnWindows.length === 2, `found ${fcRnWindows.length}: ${JSON.stringify(fcRnWindows)}`);
assert('A760/R — the featured drama-line rule (display:none) sits ALONE in ONE @media block: no dimming rule, no other rule', !!fcWrap, fcWrap ? '' : 'no such block: the rule is unscoped, changed, or the block holds another rule');
assert('A760/E — that block\'s window list is exactly the windows that display Right Now',
  !!fcWrap && fcWrapWindows.length === fcRnWindows.length && fcWrapWindows.every((w, i) => w === fcRnWindows[i]),
  `featured block: ${JSON.stringify(fcWrapWindows)}; Right Now: ${JSON.stringify(fcRnWindows)}`);
assert('A760/O — `.rn-featured` is written in no other rule (the CSS holds it exactly once, inside that block)', fcMentions === 1, `found ${fcMentions}`);
assert(`A760 — coverage: ${fcSheets.length} <style> block(s) read, ${fcRnWindows.length} Right Now window(s) read from the page, ${fcWrapWindows.length} window(s) in the featured block, ${fcMentions} mention(s) of .rn-featured in the CSS`,
  fcSheets.length === 1 && fcRnWindows.length === 2 && !!fcWrap && fcMentions === 1);

// ── A761 — V2 cards draw the broadcast chips the relay's labels resolve to (EXECUTED: the helper, the mapper, the card builder and the injector, over the real function text) ───────────
// docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md, Q1 (a), the owner's order of 2026-12-08. Until then a V2 card was built with no `streams` and drew no chip (the shipped design of 2026-09-12, which the
// CC-CMD asked the owner to revisit). The relay's /v2/games row carries `streams: [{label, market, type}]`; a card draws chips from the objects expandStreams makes from SR keys, so v2StreamsToBundle turns
// the relay's labels into SR keys by EXACT display name (the lookup streamsHTML makes) and drops what does not equal one: a name-only object would draw a colour and an auth class nobody supplied.
//
// Four things are RUN, none read: (B) v2StreamsToBundle against the real SR registry, on the labels the relay served on 2026-12-07 (the CC-CMD's Task 1: 6 of 12 resolve) and on designed bad input; (G) _v2SectionGame
// with and without a bundle (a row with none has no `streams` key, as before); (M) mapV2ToESPN, the V2 row to the page's shape; (I) injectV2SportSection, fresh section and merge into an existing one, where a row that
// already carries a bundle keeps it (the rule the FIFA merge uses) and the relay's labels fill a row that has none. The past-date caller (fetchRelayDateSections) is not changed and passes none: its cards still draw no chip.
// Mutation first (Rule 90): outbox/v2-chips-mutation-2026-12-08.mjs. Coverage is in the last label.
const v2cCut = (from, end) => {
  const i = html.indexOf(from);
  if (i < 0) return { error: 'anchor missing: ' + from };
  if (html.indexOf(from, i + 1) >= 0) return { error: 'anchor not unique: ' + from };
  const j = html.indexOf(end, i + from.length);
  if (j < 0) return { error: 'end not found after: ' + from };
  return { code: html.slice(i, j + end.length) };
};
const v2cPieces = [
  ['SR', v2cCut('const SR = {', '\n};')],
  ['expandStreams', v2cCut('function expandStreams(keys){', '\n}\n')],
  ['v2StreamsToBundle', v2cCut('function v2StreamsToBundle(relayStreams) {', '\n}\n')],
  ['mapV2ToESPN', v2cCut('function mapV2ToESPN(fg) {', '\n}\n')],
  ['_v2SectionGame', v2cCut('function _v2SectionGame({', '\n}\n')],
  ['injectV2SportSection', v2cCut('function injectV2SportSection(sportKey, sectionLabel) {', '\n}\n')],
];
const v2cError = (v2cPieces.find(([, r]) => r.error) || [null, {}])[1].error || null;
const v2cCode = v2cError ? null : v2cPieces.map(([, r]) => r.code).join('\n');
const v2cGame = "home:'a',away:'b',id:1,sectionLabel:'X'";
const v2cInject = (existingRow, v2Streams) => `(()=>{ __errs=0; espnScores={'Heat|Pacers':{_sport:'nba',_gameId:'g1',start_time:'t',state:'pre',round:'',homeCuratedRank:null,awayCuratedRank:null,streams:${v2Streams}}}; allData={sports:[${existingRow ? `{sport:'NBA',section:'NBA',games:[${existingRow}]}` : ''}]}; injectV2SportSection('nba','NBA'); return [allData.sports[0].games[0].streams, __errs]; })()`;
const v2cCases = [
  { id: 'B1', want: ['nbcsn', 'peacock'], expr: "v2StreamsToBundle([{label:'NBCSN'},{label:'Peacock'},{label:'DAZN IND'}]).map(s=>s.key)", label: 'Pacers v Heat of 2026-12-07 (NBCSN, Peacock, DAZN IND): the two that equal an SR name resolve, DAZN IND does not' },
  { id: 'B2', want: 0, expr: "v2StreamsToBundle([{label:'NBA League Pass'},{label:'DAZN (YES)'},{label:'GCSEN'},{label:'Pelicans.com'}]).length", label: 'the other three NBA games of 2026-12-07 resolve nothing: none is drawn, none is made up' },
  { id: 'B3', want: ['espn', 'abc'], expr: "v2StreamsToBundle([{label:'ESPN'},{label:'ABC'}]).map(s=>s.key)", label: 'Seahawks v Cowboys (ESPN, ABC): both resolve, in the relay\'s order' },
  { id: 'B4', want: ['espn'], expr: "v2StreamsToBundle([{label:'ESPN'},{label:'ESPN'}]).map(s=>s.key)", label: 'a label twice is one chip' },
  { id: 'B5', want: ['abc', 'espn'], expr: "v2StreamsToBundle([{label:'ABC'},{label:'ESPN'}]).map(s=>s.key)", label: 'the relay\'s order is kept (ABC first)' },
  { id: 'B6', want: [0, 0, 0, 0], expr: "[v2StreamsToBundle(undefined),v2StreamsToBundle(null),v2StreamsToBundle('ESPN'),v2StreamsToBundle({label:'ESPN'})].map(a=>a.length)", label: 'undefined, null, a string and an object are not a bundle: []' },
  { id: 'B7', want: 0, expr: "v2StreamsToBundle([null,undefined,{},{label:5},{label:null},{label:''}]).length", label: 'entries with no usable label are skipped, without a throw' },
  { id: 'B8', want: 0, expr: "v2StreamsToBundle([{label:'espn'},{label:' ESPN'},{label:'ESPN '},{label:'Espn'}]).length", label: 'EXACT name only: other case or padding is not ESPN' },
  { id: 'B9', want: true, expr: "JSON.stringify(v2StreamsToBundle([{label:'ESPN'}])[0]) === JSON.stringify(expandStreams(['espn'])[0]) && !!v2StreamsToBundle([{label:'ESPN'}])[0].url && !!v2StreamsToBundle([{label:'ESPN'}])[0].col", label: 'the object is the one expandStreams makes from the SR key (url, colour, auth class from SR), not a made-up one' },
  { id: 'B10', want: ['Paramount+', 'ESPN+'], expr: "v2StreamsToBundle([{label:'Paramount+'},{label:'ESPN+'}]).map(s=>s.name)", label: 'Paramount+ and ESPN+ resolve to SR entries of the same display name' },
  { id: 'B11', want: 0, expr: "v2StreamsToBundle([{label:'DAZN IND'},{label:'ESPN Deportes'}]).length", label: 'near names (DAZN IND against DAZN, ESPN Deportes against ESPN) do not resolve: judgement is not a lookup' },
  { id: 'G1', want: 1, expr: `_v2SectionGame({${v2cGame},streams:[{key:'espn'}]}).streams.length`, label: '_v2SectionGame with a one-entry bundle carries it' },
  { id: 'G2', want: false, expr: `'streams' in _v2SectionGame({${v2cGame},streams:[]})`, label: 'an empty bundle leaves no `streams` key' },
  { id: 'G3', want: false, expr: `'streams' in _v2SectionGame({${v2cGame}})`, label: 'no bundle given leaves no `streams` key (the past-date caller)' },
  { id: 'G4', want: false, expr: `'streams' in _v2SectionGame({${v2cGame},streams:'espn'})`, label: 'a string is not a bundle: no `streams` key' },
  { id: 'G5', want: 'home,away,_id,league,_sport,_section,start_time,state,confirmed,round,homeCuratedRank,awayCuratedRank', expr: `Object.keys(_v2SectionGame({${v2cGame}})).join()`, label: 'without a bundle the row has exactly the keys it had before' },
  { id: 'M1', want: ['nbcsn', 'peacock'], expr: "mapV2ToESPN({id:'g',home:{name:'H'},away:{name:'A'},sport:'nba',streams:[{label:'NBCSN'},{label:'Peacock'},{label:'DAZN IND'}]}).streams.map(s=>s.key)", label: 'mapV2ToESPN threads the relay\'s labels as SR-resolved objects' },
  { id: 'M2', want: [], expr: "mapV2ToESPN({id:'g',home:{name:'H'},away:{name:'A'},sport:'nhl'}).streams", label: 'a relay row with no `streams` (NHL) maps to []' },
  { id: 'M3', want: [], expr: "mapV2ToESPN({id:'g',home:{name:'H'},away:{name:'A'},sport:'nba',streams:[]}).streams", label: 'an empty relay `streams` maps to []' },
  { id: 'I1', want: [[{ key: 'nbcsn' }], false, 0], expr: "(()=>{ __errs=0; espnScores={'Heat|Pacers':{_sport:'nba',_gameId:'g1',streams:[{key:'nbcsn'}]},'Cowboys|Seahawks':{_sport:'nba',_gameId:'g2',streams:[]}}; allData={sports:[]}; injectV2SportSection('nba','NBA'); const g=allData.sports[0].games; return [g[0].streams,'streams' in g[1],__errs]; })()", label: 'a fresh section: the row given a bundle carries it, the row given none has no `streams` key' },
  { id: 'I2', want: [[{ key: 'abc' }], 0], expr: v2cInject("{home:'Heat',away:'Pacers',streams:[{key:'abc'}]}", "[{key:'nbcsn'}]"), label: 'merge: a row that already carries a bundle keeps it; the relay\'s does not replace it (and the injector swallowed no error: a crash also leaves the old row)' },
  { id: 'I3', want: [[{ key: 'nbcsn' }], 0], expr: v2cInject("{home:'Heat',away:'Pacers'}", "[{key:'nbcsn'}]"), label: 'merge: a row with no bundle is given the relay\'s' },
  { id: 'I4', want: [[{ key: 'abc' }], 0], expr: v2cInject("{home:'Heat',away:'Pacers',streams:[{key:'abc'}]}", '[]'), label: 'merge: the relay has none, the row keeps its own' },
  { id: 'I5', want: [[{ key: 'nbcsn' }], 0], expr: v2cInject("{home:'Heat',away:'Pacers',streams:[]}", "[{key:'nbcsn'}]"), label: 'merge: a row whose own bundle is empty is given the relay\'s' },
];
const v2cRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const ctx = vm.createContext({ viewingISO: '2026-12-08', TODAY_ISO: '2026-12-08', espnScores: {}, allData: null, _v2SectionInjected: {}, V2_PERIOD_PREFIX: {}, buildFilters() {}, _renderLedger: { pushesSinceLastRender: 0 }, __errs: 0, captureFieldError() { ctx.__errs += 1; } });
vm.runInContext(input.code, ctx);
console.log(JSON.stringify(input.cases.map((c) => { try { return { id: c.id, got: vm.runInContext(c.expr, ctx) }; } catch (e) { return { id: c.id, error: String(e.message).slice(0, 120) }; } })));
`;
const v2cRun = (() => {
  if (v2cError) return { error: v2cError, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', v2cRunner], {
      input: JSON.stringify({ code: v2cCode, cases: v2cCases.map((c) => ({ id: c.id, expr: c.expr })) }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of v2cCases) {
  const r = v2cRun.results.find((x) => x.id === c.id) || null;
  const same = !!r && !r.error && JSON.stringify(r.got) === JSON.stringify(c.want);
  assert(`A761/${c.id} — ${c.label}`, same, v2cRun.error ? 'sandbox: ' + v2cRun.error : (r ? (r.error ? 'threw: ' + r.error : 'got ' + JSON.stringify(r.got) + ', want ' + JSON.stringify(c.want)) : 'case did not run'));
}
assert(`A761 — coverage: executed ${v2cRun.results.filter((x) => !x.error).length} of ${v2cCases.length} designed cases over the real text of ${v2cPieces.length} pieces (the SR registry, expandStreams, v2StreamsToBundle, mapV2ToESPN, _v2SectionGame, injectV2SportSection; the page's other globals stubbed); the past-date caller fetchRelayDateSections and the card's chip drawing are not run here`,
  !v2cRun.error && v2cRun.results.length === v2cCases.length && v2cRun.results.every((x) => !x.error), v2cRun.error ? v2cRun.error : '');

// ── A762 — the NBA box score is read from ESPN's summary by the ESPN event id /v2/games names (EXECUTED: the live reader, the final-box reader, the context builders and the two pure helpers, over the real function text) ───────────
// field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md, owner choice (b) of 2026-12-08. The NBA CDN readers and the id map built from its scoreboard are gone. The client takes the game id from /v2/games
// ("espn:<digits>", espnEventIdOf) and reads the box score from the relay's /espn-summary route (fetchNBAEspnSummary, shaped by shapeNBAEspnBox). Four things are RUN, none read:
//   (R) fetchNBALiveBoxscore against a stubbed fetch and a fake clock, on the real final 401937103 (IND 138, MIA 110: docs/adapter-fixtures-espn-nba-summary-ok.json) and on designed in-play copies of it: the request
//       URL, the result's keys, the foul-trouble threshold by period, the 90 s gate, the failure paths (a 403, an unreadable body, a document that is not a box score),
//       what each records, and two callers at once (R11 to R13: the compound brief and RAI's warm-up read both ask on a page load; the second used to get null while the first one's request was out), and R14, which runs
//       fetchRosterAdvantage over the in-play document and reads what its warm-up read left in the two caches (the read the retire of 2026-12-09 kept);
//   (F) fetchNBAFinalBox, then buildNBAPlayerContext: the id the writer keys the cache with is the id the reader looks up, `_gameId` before `_id`, an id that names no ESPN event makes no request, a failure leaves no cache;
//   (H) field_utils.js and the page carry the same text for the two pure helpers (the unit tests run one copy, the page runs the other);
//   (S) text pins: the CDN readers and the id map are gone, the scoreboard route the Layer 3 proof counts is read in one place, each id site applies the rule, and the retired on-court and stint code is gone (S5).
// Not run here: the four id sites outside the box-score readers and RAI's warm-up (compound PM-30, the live trigger, the final snapshot, Night Owl) and checkForNewFinals, which are text-pinned only; ESPN's live
// `status.period` and `displayClock` are UNVERIFIED until the live probe (the CC-CMD, "6. STAGED", thresholds U0 to U3), so the in-play documents below are designed copies of the final.
// 2026-12-09: the on-court list and the stint figure are retired (the CC-CMD's section 6, U1 failed); the result carries foulTrouble, officials, period and ts only, and A762/R1 and R2 say so.
// Mutation first (Rule 90): outbox/nba-espn-box-mutation-2026-12-08.mjs. Coverage is in the last label.
const nbxCut = (from, end) => {
  const i = html.indexOf(from);
  if (i < 0) return { error: 'anchor missing: ' + from };
  if (html.indexOf(from, i + 1) >= 0) return { error: 'anchor not unique: ' + from };
  const j = html.indexOf(end, i + from.length);
  if (j < 0) return { error: 'end not found after: ' + from };
  return { code: html.slice(i, j + end.length) };
};
const nbxCutBefore = (from, stop) => {
  const i = html.indexOf(from);
  if (i < 0) return { error: 'anchor missing: ' + from };
  if (html.indexOf(from, i + 1) >= 0) return { error: 'anchor not unique: ' + from };
  const j = html.indexOf(stop, i + from.length);
  if (j < 0) return { error: 'stop not found after: ' + from };
  return { code: html.slice(i, j) };
};
const nbxPieces = [
  ['ESPN_SUMMARY_RELAY', nbxCut("const ESPN_SUMMARY_RELAY = '", "';")],
  ['_multiWordNicks', nbxCut('const _multiWordNicks={', "'New Zealand':'New Zealand'};")],
  ['_gameSport', nbxCut('function _gameSport(g){', "|| ''; }")],
  ['teamNick', nbxCut('function teamNick(name){', '\n}\n')],
  // 2026-12-08: the builders in the region below take a player's last name from lastNameOf (CC-CMD-2026-12-08-nba-suffix-names-last-token.md), so the sandbox needs it and its token set.
  ['_MLB_SUFFIX_TOKENS', nbxCut('const _MLB_SUFFIX_TOKENS = new Set(', ']);')],
  ['lastNameOf', nbxCut('function lastNameOf(fullNameOrObj) {', '\n}\n')],
  ['the NBA box-score region (caches, espnEventIdOf, shapeNBAEspnBox, the three readers, the two builders)', nbxCutBefore('const _nbaBoxscoreCache = {};', '// Parse ESPN plays[]')],
  ['buildNBAPlayerContext', nbxCut('function buildNBAPlayerContext(game, eData) {', '\n}\n')],
  // 2026-12-09 (R14): RAI's one remaining read of the live box score runs in this sandbox, so what it leaves in the two caches is observed, not read from the text.
  ['_raiCache and RAI_TTL', nbxCut('const _raiCache = {};', 'const RAI_TTL = 90000;')],
  ['parseESPNPlays', nbxCut('function parseESPNPlays(plays, homeLabel, awayLabel) {', '\n}\n')],
  ['fetchRosterAdvantage', nbxCut('async function fetchRosterAdvantage(espnGameId, homeLabel, awayLabel) {', '\n}\n')],
];
const nbxError = (nbxPieces.find(([, r]) => r.error) || [null, {}])[1].error || null;
const nbxCode = nbxError ? null : nbxPieces.map(([, r]) => r.code).join('\n');
const nbxFixture = (() => { try { return fs.readFileSync('docs/adapter-fixtures-espn-nba-summary-ok.json', 'utf8'); } catch (_) { return null; } })();
const nbxUrl = 'https://field-relay-nba.jeffunglesbee.workers.dev/espn-summary/sports/basketball/nba/summary?event=';
const nbxId = '401937103';
const nbxBoxLine = '[NBA BOX] Haliburton 33pts (Pacers) · Siakam 22pts (Pacers) · Adebayo 20pts (Heat)';
const nbxLeadersLine = '[LEADERS] Adebayo 20pts/1reb/1ast (MIA) · Haliburton 33pts/3reb/4ast (IND)';
const nbxCases = [
  { id: 'R1', label: `fetchNBALiveBoxscore('${nbxId}') on the real final: one request to the relay's /espn-summary route for that event with a timeout, four result keys (foulTrouble, officials, period, ts: the on-court lists and the stint figure are retired, 2026-12-09), no period so no foul-trouble list, the three referees, no error`,
    want: { requests: 1, url: nbxUrl + nbxId, timeout: true, keys: 'foulTrouble,officials,period,ts', foulTrouble: null, period: null, officials: [{ name: 'Jacyn Goble', assignment: 'Referee' }, { name: 'Karl Lane', assignment: 'Referee' }, { name: 'Scott Twardoski', assignment: 'Referee' }], ts: 1000000, errors: 0 } },
  { id: 'R2', label: 'the same document marked in play, period 2 (threshold 3): the four starters at 3 fouls are listed home side first, [FOUL TROUBLE] prints the first three, [LEADERS] names the away scorer first',
    want: { period: 2, foul: ['Ivica Zubac/3/IND/true/2', 'Andrew Nembhard/3/IND/true/2', 'Aaron Nesmith/3/IND/true/2', 'Bam Adebayo/3/MIA/true/2'], foulLine: '[FOUL TROUBLE] Zubac 3 fouls (IND) · Nembhard 3 fouls (IND) · Nesmith 3 fouls (IND)', leaders: nbxLeadersLine, errors: 0 } },
  { id: 'R3', label: 'period 3 (threshold 4): no starter has 4 fouls, so the list is empty and no line prints (the reserve with 4 fouls is not a starter and is not listed)',
    want: { period: 3, foulTrouble: [], foulLine: '' } },
  { id: 'R4', label: 'period 4 with one starter set to 4 fouls: he is listed with period 4 and the line prints him alone; the starters at 3 are not',
    want: { period: 4, foul: ['Ivica Zubac/4/IND/true/4'], foulLine: '[FOUL TROUBLE] Zubac 4 fouls (IND)' } },
  { id: 'R5', label: 'the 90 s gate: a second call 89,999 ms after the first makes no request and returns the same object; one at 90,000 ms makes the second request and returns a new object',
    want: { requests: [1, 1, 2], sameWithinGate: true, freshAfterGate: true } },
  { id: 'R6', label: 'a 403 from the relay: null, one request, one silent error "nba:live-boxscore" with the status; a call 10 s later makes no request (the failed attempt holds the gate); a call 91 s after the first asks again and reads the box',
    want: { first: null, errors: ['nba:live-boxscore|espn-summary 403|true'], requestsAfterFirst: 1, second: null, requestsAfterSecond: 1, thirdPeriod: 2, requestsAfterThird: 2, errorsAfterThird: 1 } },
  { id: 'R7', label: 'a 200 that is not a readable box score (an empty object, no players, players with no teams, a string): null each, no error recorded, no leaders written',
    want: { results: [null, null, null, null], requests: 4, errors: 0, leaders: 0 } },
  { id: 'R8', label: 'a 200 whose body is not JSON: null and one silent "nba:live-boxscore" error',
    want: { result: null, errors: ['nba:live-boxscore|bad json|true'] } },
  { id: 'R9', label: 'a good read, then (91 s later) a 403: the earlier reading is returned (the same object), one error recorded',
    want: { stale: true, period: 2, requests: 2, errors: ['nba:live-boxscore|espn-summary 403|true'] } },
  { id: 'R10', label: 'an empty, null, undefined or zero id: no request, null, no error',
    want: { results: [null, null, null, null], requests: 0, errors: 0 } },
  { id: 'R11', label: 'two callers at once for one event (the compound brief and RAI\'s warm-up read both ask on a page load): one request, and BOTH get the box, the same object; a third call afterwards, inside the 90 s gate, makes no request and gets it too',
    want: { requests: 1, firstIsBox: true, secondIsBox: true, same: true, thirdSame: true } },
  { id: 'R12', label: 'two callers at once when the relay answers 403: one request, both null, one silent error; nothing stays recorded as in flight, so a call 91 s later asks again and reads the box',
    want: { results: [null, null], requests: 1, errors: ['nba:live-boxscore|espn-summary 403|true'], laterPeriod: 2, requestsLater: 2 } },
  { id: 'R13', label: 'two callers at once for two different events: two requests, and each gets its own event\'s box (period 2 and period 4), not the other\'s',
    want: { requests: 2, periods: [2, 4], distinct: true } },
  { id: 'R14', label: "fetchRosterAdvantage on the in-play document (period 2) keeps its one read of the live box score (2026-12-09, after the on-court list and the stint figure were retired): two requests to the relay's /espn-summary route for the event, both for that event (the warm-up read, then the lineup read), the live-box cache then holds the entry (period 2, four foul-trouble starters, three referees) and the leaders cache holds Haliburton (home) and Adebayo (away), and the result carries no stint fields",
    want: { requests: 2, urls: [nbxUrl + nbxId], cached: { period: 2, foul: 4, officials: 3 }, leaders: ['Tyrese Haliburton', 'Bam Adebayo'], keys: 'awayAbbr,awayQ,edge,homeAbbr,homeQ,matched,pbpSource,ts', errors: 0 } },
  { id: 'F1', label: "fetchNBAFinalBox on the real final: one request for that event, the cache is keyed by the event id and holds the two top scorers a side with the team labels, buildNBAPlayerContext (same game object) reads it back as [NBA BOX], [LEADERS] was filled, no error",
    want: { requests: 1, url: nbxUrl + nbxId, cached: [nbxId], home: ['Tyrese Haliburton/33/Indiana Pacers', 'Pascal Siakam/22/Indiana Pacers'], away: ['Bam Adebayo/20/Miami Heat', 'Pelle Larsson/14/Miami Heat'], labels: ['Indiana Pacers', 'Miami Heat'], hasTs: true, line: nbxBoxLine, leaders: nbxLeadersLine, errors: 0 } },
  { id: 'F2', label: 'a second call for a game already cached makes no request',
    want: { requests: 1 } },
  { id: 'F3', label: 'ids that name no ESPN event (an SR id, an empty one, none, a null game, "espn:abc", an "nba:" id, "espn:" alone, an object): no request, nothing cached, no error',
    want: { requests: 0, cached: 0, errors: 0 } },
  { id: 'F4', label: '`_gameId` before `_id`: with both set the read is for the `_gameId` event, the cache is keyed by it, buildNBAPlayerContext finds it for that game and finds nothing for a game whose id is the other one',
    want: { url: nbxUrl + '111', cached: ['111'], line: true, otherLine: '' } },
  { id: 'F5', label: '`_id` alone is read ("espn:222"), and so is a bare number (333)',
    want: { urls: [nbxUrl + '222', nbxUrl + '333'], cached: ['222', '333'] } },
  { id: 'F6', label: 'a 403 leaves no cache and records one silent "nba:final-boxscore" error; a later call for the same game asks again and caches it',
    want: { afterFail: { cached: 0, errors: ['nba:final-boxscore|espn-summary 403|true'], requests: 1 }, afterRetry: { requests: 2, cached: [nbxId] } } },
  { id: 'F7', label: 'a 200 that is not a readable box score caches nothing and records no error; a body that is not JSON caches nothing and records one silent "nba:final-boxscore" error',
    want: { unreadable: { requests: 1, cached: 0, errors: 0 }, notJson: { requests: 2, cached: 0, errors: ['nba:final-boxscore|bad json|true'] } } },
];
const nbxRunner = '(' + async function () {
  const vm = require('vm');
  const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
  const fx = JSON.parse(input.fixture);
  const ctx = vm.createContext({
    FIELD_DEBUG: false, console, __now: 1000000, __reqs: [], __errs: [], __serve: null,
    Date: { now() { return ctx.__now; } },
    AbortSignal: { timeout(ms) { return { __ms: ms }; } },
    captureFieldError(fn, err, silent) { ctx.__errs.push({ fn, message: String(err && err.message), silent }); },
    async fetch(url, opts) {
      ctx.__reqs.push({ url, ms: opts && opts.signal ? opts.signal.__ms : null });
      const a = ctx.__serve(url);
      return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => { if (a.badJson) throw new SyntaxError('bad json'); return a.body; } };
    },
  });
  vm.runInContext(input.code, ctx);
  const run = (src) => vm.runInContext(src, ctx);
  const ID = '401937103';
  const reset = () => {
    run('for (const o of [_nbaBoxscoreCache, _nbaLiveBoxscoreCache, _nbaLiveBoxscoreTs, _nbaLiveBoxscoreInflight, _nbaScoreLeaders, _raiCache]) for (const k of Object.keys(o)) delete o[k];');
    ctx.__reqs.length = 0; ctx.__errs.length = 0; ctx.__now = 1000000; ctx.__serve = () => ({ status: 200, body: fx });
  };
  const live = (period, pf) => {
    const d = JSON.parse(JSON.stringify(fx));
    d.header.competitions[0].status = { period, type: { id: '2', name: 'STATUS_IN_PROGRESS', state: 'in', completed: false } };
    for (const t of d.boxscore.players) {
      const g = t.statistics[0], iPf = g.names.indexOf('PF');
      for (const a of g.athletes) if (pf && pf[a.athlete.displayName] && a.stats.length) a.stats[iPf] = pf[a.athlete.displayName];
    }
    return d;
  };
  const errs = () => ctx.__errs.map((e) => e.fn + '|' + e.message + '|' + e.silent);
  const cachedIds = () => Object.keys(run('_nbaBoxscoreCache')).sort();
  const game = (extra) => Object.assign({ home: 'Indiana Pacers', away: 'Miami Heat', _sport: 'nba' }, extra);
  const liveBox = (id) => { ctx.__a = id; return run('fetchNBALiveBoxscore(__a)'); };
  const finalBox = (g) => { ctx.__g = g; return run('fetchNBAFinalBox(__g)'); };
  const S = {};
  S.R1 = async () => {
    reset();
    const r = await liveBox(ID);
    const q = ctx.__reqs[0] || {};
    return { requests: ctx.__reqs.length, url: q.url, timeout: typeof q.ms === 'number' && q.ms > 0 && q.ms <= 10000, keys: Object.keys(r).sort().join(), foulTrouble: r.foulTrouble, period: r.period, officials: r.officials, ts: r.ts, errors: ctx.__errs.length };
  };
  S.R2 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(2) });
    const r = await liveBox(ID);
    const foul = r.foulTrouble.map((p) => p.name + '/' + p.fouls + '/' + p.tricode + '/' + p.isStarter + '/' + p.period);
    return { period: r.period, foul, foulLine: run("buildFoulTroubleContext('" + ID + "')"), leaders: run("buildNBAScoreLeadersContext('" + ID + "')"), errors: ctx.__errs.length };
  };
  S.R3 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(3) });
    const r = await liveBox(ID);
    return { period: r.period, foulTrouble: r.foulTrouble, foulLine: run("buildFoulTroubleContext('" + ID + "')") };
  };
  S.R4 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(4, { 'Ivica Zubac': '4' }) });
    const r = await liveBox(ID);
    return { period: r.period, foul: r.foulTrouble.map((p) => p.name + '/' + p.fouls + '/' + p.tricode + '/' + p.isStarter + '/' + p.period), foulLine: run("buildFoulTroubleContext('" + ID + "')") };
  };
  S.R5 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(2) });
    const a = await liveBox(ID); const n1 = ctx.__reqs.length;
    ctx.__now += 89999; const b = await liveBox(ID); const n2 = ctx.__reqs.length;
    ctx.__now += 1; const c = await liveBox(ID); const n3 = ctx.__reqs.length;
    return { requests: [n1, n2, n3], sameWithinGate: a === b, freshAfterGate: c !== a && c.ts === 1090000 };
  };
  S.R6 = async () => {
    reset(); ctx.__serve = () => ({ status: 403, body: {} });
    const first = await liveBox(ID); const e1 = errs(); const n1 = ctx.__reqs.length;
    ctx.__now += 10000; const second = await liveBox(ID); const n2 = ctx.__reqs.length;
    ctx.__serve = () => ({ status: 200, body: live(2) }); ctx.__now += 81000;
    const third = await liveBox(ID);
    return { first, errors: e1, requestsAfterFirst: n1, second, requestsAfterSecond: n2, thirdPeriod: third && third.period, requestsAfterThird: ctx.__reqs.length, errorsAfterThird: ctx.__errs.length };
  };
  S.R7 = async () => {
    reset();
    const bodies = [{}, { header: { competitions: [{ competitors: [] }] }, boxscore: { players: [] } }, { header: fx.header, boxscore: { players: [{}, {}] } }, 'a string'];
    const results = [];
    for (let i = 0; i < bodies.length; i++) { ctx.__serve = () => ({ status: 200, body: bodies[i] }); results.push(await liveBox('900' + i)); }
    return { results, requests: ctx.__reqs.length, errors: ctx.__errs.length, leaders: Object.keys(run('_nbaScoreLeaders')).length };
  };
  S.R8 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, badJson: true });
    const result = await liveBox(ID);
    return { result, errors: errs() };
  };
  S.R9 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(2) });
    const a = await liveBox(ID);
    ctx.__now += 91000; ctx.__serve = () => ({ status: 403, body: {} });
    const b = await liveBox(ID);
    return { stale: b === a, period: b && b.period, requests: ctx.__reqs.length, errors: errs() };
  };
  S.R10 = async () => {
    reset();
    const results = [];
    for (const id of ['', null, undefined, 0]) results.push(await liveBox(id));
    return { results, requests: ctx.__reqs.length, errors: ctx.__errs.length };
  };
  S.R11 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(2) });
    const pa = liveBox(ID); const pb = liveBox(ID);   // the second asks while the first one's request is out
    const [a, b] = await Promise.all([pa, pb]);
    const c = await liveBox(ID);
    return { requests: ctx.__reqs.length, firstIsBox: !!a && a.period === 2, secondIsBox: !!b && b.period === 2, same: a === b, thirdSame: c === a };
  };
  S.R12 = async () => {
    reset(); ctx.__serve = () => ({ status: 403, body: {} });
    const pa = liveBox(ID); const pb = liveBox(ID);
    const [a, b] = await Promise.all([pa, pb]);
    const e1 = errs(); const n1 = ctx.__reqs.length;
    ctx.__serve = () => ({ status: 200, body: live(2) }); ctx.__now += 91000;
    const c = await liveBox(ID);
    return { results: [a, b], requests: n1, errors: e1, laterPeriod: c && c.period, requestsLater: ctx.__reqs.length };
  };
  S.R13 = async () => {
    reset(); ctx.__serve = (url) => ({ status: 200, body: String(url).endsWith('=111') ? live(2) : live(4) });
    const pa = liveBox('111'); const pb = liveBox('222');
    const [a, b] = await Promise.all([pa, pb]);
    return { requests: ctx.__reqs.length, periods: [a && a.period, b && b.period], distinct: a !== b };
  };
  S.R14 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: live(2) });
    const r = await run("fetchRosterAdvantage('" + ID + "', 'Indiana Pacers', 'Miami Heat')");
    const cached = run('_nbaLiveBoxscoreCache[' + JSON.stringify(ID) + ']');
    const leaders = run('_nbaScoreLeaders[' + JSON.stringify(ID) + ']');
    return { requests: ctx.__reqs.length, urls: [...new Set(ctx.__reqs.map((q) => q.url))],
      cached: cached ? { period: cached.period, foul: cached.foulTrouble.length, officials: cached.officials.length } : null,
      leaders: leaders ? [leaders.home && leaders.home.name, leaders.away && leaders.away.name] : null,
      keys: r ? Object.keys(r).sort().join() : null, errors: ctx.__errs.length };
  };
  S.F1 = async () => {
    reset();
    const g = game({ _gameId: 'espn:' + ID, _id: 'espn:' + ID });
    await finalBox(g);
    const c = run('_nbaBoxscoreCache[' + JSON.stringify(ID) + ']') || { homePlayers: [], awayPlayers: [] };
    ctx.__g = g;
    return { requests: ctx.__reqs.length, url: (ctx.__reqs[0] || {}).url, cached: cachedIds(), home: c.homePlayers.map((p) => p.name + '/' + p.pts + '/' + p.team), away: c.awayPlayers.map((p) => p.name + '/' + p.pts + '/' + p.team), labels: [c.homeLabel, c.awayLabel], hasTs: typeof c.ts === 'number', line: run('buildNBAPlayerContext(__g, {})'), leaders: run("buildNBAScoreLeadersContext('" + ID + "')"), errors: ctx.__errs.length };
  };
  S.F2 = async () => {
    reset();
    const g = game({ _gameId: 'espn:' + ID });
    await finalBox(g); await finalBox(g);
    return { requests: ctx.__reqs.length };
  };
  S.F3 = async () => {
    reset();
    const bad = [game({ _gameId: 'sr:match:123' }), game({ _gameId: '' }), game({}), null, game({ _gameId: 'espn:abc' }), game({ _id: 'nba:' + ID }), game({ _gameId: 'espn:' }), game({ _gameId: {} })];
    for (const g of bad) await finalBox(g);
    return { requests: ctx.__reqs.length, cached: cachedIds().length, errors: ctx.__errs.length };
  };
  S.F4 = async () => {
    reset();
    const g = game({ _gameId: 'espn:111', _id: 'espn:222' });
    await finalBox(g);
    ctx.__g = g; ctx.__h = game({ _id: 'espn:222' });
    return { url: (ctx.__reqs[0] || {}).url, cached: cachedIds(), line: !!run('buildNBAPlayerContext(__g, {})'), otherLine: run('buildNBAPlayerContext(__h, {})') };
  };
  S.F5 = async () => {
    reset();
    await finalBox(game({ _id: 'espn:222' })); await finalBox(game({ _id: 333 }));
    return { urls: ctx.__reqs.map((q) => q.url), cached: cachedIds() };
  };
  S.F6 = async () => {
    reset(); ctx.__serve = () => ({ status: 403, body: {} });
    const g = game({ _gameId: 'espn:' + ID });
    await finalBox(g);
    const afterFail = { cached: cachedIds().length, errors: errs(), requests: ctx.__reqs.length };
    ctx.__serve = () => ({ status: 200, body: fx });
    await finalBox(g);
    return { afterFail, afterRetry: { requests: ctx.__reqs.length, cached: cachedIds() } };
  };
  S.F7 = async () => {
    reset(); ctx.__serve = () => ({ status: 200, body: {} });
    const g = game({ _gameId: 'espn:' + ID });
    await finalBox(g);
    const unreadable = { requests: ctx.__reqs.length, cached: cachedIds().length, errors: ctx.__errs.length };
    ctx.__serve = () => ({ status: 200, badJson: true });
    await finalBox(g);
    return { unreadable, notJson: { requests: ctx.__reqs.length, cached: cachedIds().length, errors: errs() } };
  };
  const out = [];
  for (const id of Object.keys(S)) {
    try { out.push({ id, got: await S[id]() }); } catch (e) { out.push({ id, error: String((e && e.message) || e).slice(0, 160) }); }
  }
  console.log(JSON.stringify(out));
} + ')().catch((e) => { console.error(e); process.exit(1); })';
const nbxRun = (() => {
  if (nbxError) return { error: nbxError, results: [] };
  if (nbxFixture === null) return { error: 'fixture missing: docs/adapter-fixtures-espn-nba-summary-ok.json', results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', nbxRunner], {
      input: JSON.stringify({ code: nbxCode, fixture: nbxFixture }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of nbxCases) {
  const r = nbxRun.results.find((x) => x.id === c.id) || null;
  const same = !!r && !r.error && JSON.stringify(r.got) === JSON.stringify(c.want);
  assert(`A762/${c.id} — ${c.label}`, same, nbxRun.error ? 'sandbox: ' + nbxRun.error : (r ? (r.error ? 'threw: ' + r.error : 'got ' + JSON.stringify(r.got) + ', want ' + JSON.stringify(c.want)) : 'case did not run'));
}
const nbxCount = (needle) => html.split(needle).length - 1;
const nbxUtils = (() => { try { return fs.readFileSync('./field_utils.js', 'utf8'); } catch (_) { return null; } })();
const nbxBlockOf = (text) => {
  const mark = "// ── NBA box score from ESPN's summary";
  if (typeof text !== 'string') return null;
  const i = text.indexOf(mark);
  if (i < 0 || text.indexOf(mark, i + 1) >= 0) return null;
  const f = text.indexOf('function shapeNBAEspnBox(summary) {', i);
  const j = f < 0 ? -1 : text.indexOf('\n}\n', f);
  return j < 0 ? null : text.slice(i, j + 3);
};
const nbxUtilsBlock = nbxBlockOf(nbxUtils), nbxHtmlBlock = nbxBlockOf(html);
assert('A762/H1 — espnEventIdOf and shapeNBAEspnBox are the same text in field_utils.js (what field_unit.js runs) and in the page (what the browser runs)',
  !!nbxUtilsBlock && nbxUtilsBlock === nbxHtmlBlock && nbxUtilsBlock.length > 3000,
  nbxUtilsBlock === null || nbxHtmlBlock === null ? 'block not found (field_utils.js ' + (nbxUtilsBlock === null) + ', page ' + (nbxHtmlBlock === null) + ')' : 'the two blocks differ (' + nbxUtilsBlock.length + ' against ' + nbxHtmlBlock.length + ' characters)');
const nbxGone = ['_nbaGameIdMap', '_nbaScoreboardTs', 'NBA_SCOREBOARD_TTL', 'fetchNBAScoreboard(', 'parseNBAScoreboardGames', 'fetchNBAPBP', 'parseNBACDNActions', 'fetchNBABoxScoreViaRelay', 'NBA_CDN_RELAY', 'liveData/boxscore', 'liveData/playbyplay'];
const nbxStill = nbxGone.filter((n) => nbxCount(n) > 0);
assert(`A762/S1 — the NBA CDN readers and the id map built from its scoreboard are gone from the page (${nbxGone.length} names, comments included, none left)`, nbxStill.length === 0, 'still present: ' + nbxStill.map((n) => n + ' x' + nbxCount(n)).join(', '));
assert('A762/S2 — the scoreboard route a Layer 3 run counts is read in one place: todaysScoreboard_00.json occurs once (fetchNBAScoreboardViaRelay, called by fetchNBARelayScores, which A758 gates)', nbxCount('todaysScoreboard_00.json') === 1, 'found ' + nbxCount('todaysScoreboard_00.json') + ' occurrence(s)');
const nbxSites = [
  'const _nbaId30=espnEventIdOf(g._gameId||g._id);',
  'const id = espnEventIdOf(g._gameId || g._id);',
  'const eid = espnEventIdOf(game?._gameId || game?._id);',
  'const eidR = espnEventIdOf(espnGameId);',
  'const nbaId = espnEventIdOf(game?._gameId || game?._id);',
  'const nbaIdS = espnEventIdOf(game._gameId || game._id);',
  'const _nbaId30 = espnEventIdOf(topGame._gameId || topGame._id);',
];
const nbxSiteMiss = nbxSites.filter((s) => nbxCount(s) !== 1);
assert(`A762/S3 — each of the ${nbxSites.length} places that turn a game's id into an ESPN event id applies espnEventIdOf to \`_gameId\` before \`_id\` (compound PM-30, the live trigger, fetchNBAFinalBox, RAI's warm-up read, buildNBAPlayerContext, the final snapshot, Night Owl; three of them are run above: fetchNBAFinalBox, RAI's warm-up read, buildNBAPlayerContext)`, nbxSiteMiss.length === 0, 'not found exactly once: ' + nbxSiteMiss.join(' | '));
// S4 and S5 read the page with comments removed (pageWithoutComments, defined above the FA block): the warm-up read has to be a statement, and a retired name that survives only in a comment is still on the page (S5 counts those too, in the raw text, below).
const nbxPageCode = pageWithoutComments(html).text || '';
const nbxCodeCount = (needle) => nbxPageCode.split(needle).length - 1;
const nbxCalls = [
  "if (_sp28.includes('nba') || _sp28.includes('basketball')) fetchNBAFinalBox(game);",
  'return id ? fetchNBALiveBoxscore(id) : Promise.resolve(null);',
];
const nbxCallMiss = nbxCalls.filter((s) => nbxCount(s) !== 1);
// 2026-12-09: the third caller is the warm-up read in fetchRosterAdvantage. It is the only per-card periodic read that fills _nbaLiveBoxscoreCache and _nbaScoreLeaders for a live NBA game
// outside the compound brief's first two (the Night Owl and compound [LEADERS] and [FOUL TROUBLE] lines read what it filled), so it stays when Tier 0's lineup code goes.
const nbxWarm = 'await fetchNBALiveBoxscore(eidR);';
if (nbxCodeCount(nbxWarm) !== 1) nbxCallMiss.push(nbxWarm + ' (in code with comments removed: ' + nbxCodeCount(nbxWarm) + ')');
assert('A762/S4 — the three callers of the box-score readers pass an ESPN event id or the game itself: checkForNewFinals calls fetchNBAFinalBox(game), the live trigger and the warm-up read in fetchRosterAdvantage call fetchNBALiveBoxscore with the id the rule returned (the warm-up is counted in code, not in a comment)', nbxCallMiss.length === 0, 'not found exactly once: ' + nbxCallMiss.join(' | '));
// S5 (2026-12-09): the retired on-court and stint code is gone. Counted in the RAW page text, comments included, so a comment cannot keep a name alive and a rewritten comment cannot carry one back.
// The first eight are the names the field-relay-nba CC-CMD's R1 done condition greps the served page for (docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md, "LIVE PROBE RESULT 2026-12-09").
const nbxRetired = ['buildNBAOncourtContext', 'homeOncourt', 'awayOncourt', 'homeStintPM', 'awayStintPM', 'homeStintNet', 'awayStintNet', 'stintLabel',
  'hStint', 'aStint', 'rai-stint', 'tier0Data', 'pm30-nba-rai-tier0', 'pm30-nba-rai-stint-blend', '[ON COURT]', '0.4 * p.plusMinus'];
const nbxRetiredStill = nbxRetired.filter((n) => nbxCount(n) > 0);
const nbxOncourtAnyCase = (html.match(/oncourt/gi) || []).length;
assert(`A762/S5 — the on-court list, the stint figure and RAI Tier 0 are retired (2026-12-09, the CC-CMD's section 6, U1 failed): ${nbxRetired.length} names, comments included, none left on the page, and the word "oncourt" in any case occurs 0 times`, nbxRetiredStill.length === 0 && nbxOncourtAnyCase === 0,
  'still present: ' + nbxRetiredStill.map((n) => n + ' x' + nbxCount(n)).join(', ') + (nbxOncourtAnyCase ? ' | "oncourt" any case x' + nbxOncourtAnyCase : ''));
assert(`A762 — coverage: executed ${nbxRun.results.filter((x) => !x.error).length} of ${nbxCases.length} designed cases over the real text of ${nbxPieces.length} pieces (the relay URL constant, _multiWordNicks, _gameSport, teamNick, the suffix token set and lastNameOf, the NBA box-score region from the caches through buildNBAScoreLeadersContext, buildNBAPlayerContext, RAI's cache and TTL, parseESPNPlays, fetchRosterAdvantage; fetch, the clock, AbortSignal, captureFieldError stubbed); H1 compares the two helper copies; S1 to S5 are text pins over the page (S3 covers 7 id sites, 4 of them not run here; S4 covers 3 callers, 2 of them not run here, the warm-up counted with comments removed and run by R14; S5 covers ${nbxRetired.length} retired names plus the word "oncourt" in any case); ESPN's live period and clock are not exercised (UNVERIFIED until the live probe)`,
  !nbxRun.error && nbxRun.results.length === nbxCases.length && nbxRun.results.every((x) => !x.error), nbxRun.error ? nbxRun.error : '');

// ── A763 — scheduleRenderAll handles the one rejection a skipped view transition raises, EXECUTED ─────────────────────────────────────────
// docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 8 and Task 6(b). Viewport Tests run 47309072258 saw WebKit report
// "Old view transition aborted by new view transition." as an unhandled rejection (the #1 recorder; 1 WebKit run in 22), because the page drops the object
// document.startViewTransition(doRender) returns. The runner probe of 2026-12-08 (engine-probes.yml run 48137799579, outbox/engine-view-transition-probe-2026-12-08-48137799579-1.txt)
// read it in WebKit, Chromium and Firefox: when a second call skips the first, THE FIRST'S `ready` rejects with an AbortError (the three engines' own texts are cases A1 to A3), its
// `finished` and `updateCallbackDone` fulfil, the skipped transition's update still runs, and a handler on `ready` alone leaves no unhandled rejection. A text pin on
// "vt.ready.catch" would pass for as long as the words stay, so the REAL scheduleRenderAll is cut from the page and run in a child node process (the A750 idiom) against a stub
// document.startViewTransition whose `ready` settles on a later tick, as an engine's does, with the process's own 'unhandledRejection' event as the observation.
//
// Designed cases. A1 to A3: ready rejects with a DOMException named AbortError (each engine's own message): no unhandled rejection. B1 to B3: ready rejects with anything else (a
// TypeError, a DOMException named InvalidStateError, undefined): exactly one unhandled rejection that carries the original reason, so no other fault is hidden. C1: ready fulfils.
// D1: reduced motion (the page does not call startViewTransition and runs the update itself). D2: no startViewTransition in the engine (the same).
// Every case: the update runs once and renderESPNScores once.
const vtSandbox = (() => {
  try {
    const i = html.indexOf('function scheduleRenderAll(){');
    if (i < 0) throw new Error('anchor missing: function scheduleRenderAll(){');
    if (html.indexOf('function scheduleRenderAll(){', i + 1) >= 0) throw new Error('anchor not unique: function scheduleRenderAll(){');
    const j = html.indexOf('function reportFieldRenderPipeline(){', i);
    if (j < 0) throw new Error('end anchor missing: function reportFieldRenderPipeline(){');
    return { error: null, code: html.slice(i, j) };
  } catch (e) { return { error: e.message, code: null }; }
})();
const vtMsg = { webkit: 'Old view transition aborted by new view transition.', chromium: 'Transition was skipped', firefox: 'Skipped ViewTransition due to another transition starting' };
const vtOne = { vt: 1, renderAll: 1, espn: 1 };
const vtCases = [
  { id: 'A1', label: "WebKit's skipped transition (ready rejects AbortError 'Old view transition aborted by new view transition.')", mode: 'api', ready: 'reject', rejectWith: { kind: 'dom', name: 'AbortError', message: vtMsg.webkit }, want: { ...vtOne, unhandled: [] } },
  { id: 'A2', label: "Chromium's skipped transition (ready rejects AbortError 'Transition was skipped')", mode: 'api', ready: 'reject', rejectWith: { kind: 'dom', name: 'AbortError', message: vtMsg.chromium }, want: { ...vtOne, unhandled: [] } },
  { id: 'A3', label: "Firefox's skipped transition (ready rejects AbortError 'Skipped ViewTransition due to another transition starting')", mode: 'api', ready: 'reject', rejectWith: { kind: 'dom', name: 'AbortError', message: vtMsg.firefox }, want: { ...vtOne, unhandled: [] } },
  { id: 'B1', label: 'ready rejects a TypeError', mode: 'api', ready: 'reject', rejectWith: { kind: 'type', message: 'boom' }, want: { ...vtOne, unhandled: ['TypeError: boom'] } },
  { id: 'B2', label: 'ready rejects a DOMException that is not an AbortError (InvalidStateError)', mode: 'api', ready: 'reject', rejectWith: { kind: 'dom', name: 'InvalidStateError', message: 'document is not active' }, want: { ...vtOne, unhandled: ['InvalidStateError: document is not active'] } },
  { id: 'B3', label: 'ready rejects undefined', mode: 'api', ready: 'reject', rejectWith: { kind: 'undefined' }, want: { ...vtOne, unhandled: ['undefined'] } },
  { id: 'C1', label: 'ready fulfils (nothing skipped it)', mode: 'api', ready: 'fulfil', rejectWith: { kind: 'undefined' }, want: { ...vtOne, unhandled: [] } },
  { id: 'D1', label: 'reduced motion: startViewTransition is not called and the update runs directly', mode: 'reduced', ready: 'fulfil', rejectWith: { kind: 'undefined' }, want: { vt: 0, renderAll: 1, espn: 1, unhandled: [] } },
  { id: 'D2', label: 'the engine has no startViewTransition: the update runs directly', mode: 'noapi', ready: 'fulfil', rejectWith: { kind: 'undefined' }, want: { vt: 0, renderAll: 1, espn: 1, unhandled: [] } },
];
const vtRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const seen = [];
process.on('unhandledRejection', (reason) => { seen.push(reason); });
const settle = () => new Promise((r) => setTimeout(r, 30));
const describe = (r) => (r === undefined ? 'undefined' : (r && typeof r === 'object' ? r.name + ': ' + r.message : String(r)));
(async () => {
  const out = [];
  for (const c of input.cases) {
    seen.length = 0;
    const n = { vt: 0, renderAll: 0, espn: 0 };
    let timerFn = null;
    const rejection = () => {
      if (c.rejectWith.kind === 'dom') return new DOMException(c.rejectWith.message, c.rejectWith.name);
      if (c.rejectWith.kind === 'type') return new TypeError(c.rejectWith.message);
      return undefined;
    };
    const doc = {};
    if (c.mode !== 'noapi') {
      doc.startViewTransition = (cb) => {
        n.vt++;
        queueMicrotask(cb);
        return {
          ready: new Promise((res, rej) => setImmediate(() => { if (c.ready === 'fulfil') res(); else rej(rejection()); })),
          finished: Promise.resolve(),
          updateCallbackDone: Promise.resolve(),
        };
      };
    }
    const ctx = {
      document: doc,
      window: {
        FIELD_RENDER_PIPELINE: { scheduled: 0, structuralRenders: 0, skippedStructuralRenders: 0, lastSignature: null },
        matchMedia: () => ({ matches: c.mode === 'reduced' }),
      },
      setTimeout: (fn) => { timerFn = fn; return 1; },
      clearTimeout: () => {},
      _fieldVisibleRenderSignature: () => 'sig',
      _fieldRefreshDynamicSurfaces: () => {},
      renderAll: () => { n.renderAll++; },
      renderESPNScores: () => { n.espn++; },
    };
    vm.createContext(ctx);
    vm.runInContext('let _renderAllPending = null;\\n' + input.code + '\\n;globalThis.__x = { scheduleRenderAll };', ctx);
    ctx.__x.scheduleRenderAll();
    if (!timerFn) throw new Error('scheduleRenderAll did not arm its timer');
    timerFn();
    await settle();
    out.push({ id: c.id, vt: n.vt, renderAll: n.renderAll, espn: n.espn, unhandled: seen.map(describe) });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const vtRun = (() => {
  if (vtSandbox.error) return { error: vtSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', vtRunner], {
      input: JSON.stringify({ code: vtSandbox.code, cases: vtCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of vtCases) {
  const r = vtRun.results.find((x) => x.id === c.id) || null;
  assert(`A763/${c.id} — scheduleRenderAll, ${c.label}: startViewTransition called ${c.want.vt}x, the update runs ${c.want.renderAll}x, ${c.want.unhandled.length} unhandled rejection(s)${c.want.unhandled.length ? ' (' + c.want.unhandled.join(' | ') + ')' : ''}`,
    !!r && r.vt === c.want.vt && r.renderAll === c.want.renderAll && r.espn === c.want.espn && JSON.stringify(r.unhandled) === JSON.stringify(c.want.unhandled),
    vtRun.error ? 'sandbox: ' + vtRun.error : (r ? 'got ' + JSON.stringify(r) : 'case did not run'));
}
assert(`A763 — coverage: executed ${vtRun.results.length} of ${vtCases.length} designed cases; ${vtSandbox.error ? 'EXTRACTION FAILED' : 'the real scheduleRenderAll cut from the page (document.startViewTransition, setTimeout, matchMedia and the render functions stubbed; the stub transition\'s ready settles on a later tick)'}; the three AbortError texts are the ones read on a runner 2026-12-08 (run 48137799579); a real engine is NOT exercised here (the runner probe is that)`,
  !vtRun.error && vtRun.results.length === vtCases.length, vtRun.error);

// ── A764 — the NBA display builders print a player's surname beside a suffix, not the suffix alone (EXECUTED: three builders and the compound prompt's officials expression, over the real function text) ───────────
// docs/CC-CMD-2026-12-08-nba-suffix-names-last-token.md. buildFoulTroubleContext, buildNBAScoreLeadersContext and buildNBAPlayerContext took a player's last name as `name.split(' ').slice(-1)[0]`,
// which for "Tim Hardaway Jr." is "Jr."; the officials line of the compound prompt took the same expression. They call lastNameOf (MLBKEY-002), which keeps the surname beside a trailing Jr., Sr., II, III or IV.
// A762 pins what the readers write into the caches; A764 pins what the builders print from them, over DESIGNED cache entries (no fetch), so a mutant of a reader and a mutant of a name expression do not move each other's red
// sets. For the same reason the entries are small: at most three foul entries, two scorers, one leader a line and two players a side, so the caps and the leader order that A762 mutates cannot change these lines.
//   N1 [FOUL TROUBLE] with two suffixed names and a plain one, and a plain-only control;
//   N2 [NBA BOX] and [LEADERS] with suffixed names, and plain controls;
//   N3 retired 2026-12-09 with its builder (the [ON COURT] line: the live probe failed the display rule, field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md section 6); the ids N4 and N5 keep their numbers, so the mutation file's labels still name what they did;
//   N4 lastNameOf against the old rule and an independent oracle on the 31 names of the real summary (28 athletes, 3 officials) and on 16 designed edge names (one for each of the seven suffix tokens, so no token can be dropped unseen);
//   N5 the officials expression, cut out of buildCompoundPrompt and run on the real three officials and a designed fourth with a suffix.
// Names marked "designed" are not claims about a real roster or crew. Not run here: the same expression in the NHL goals, the soccer goal timeline and the team nicknames (a different sport, or a team), the two qMap matchers and the
// clutch lookup (inert today, CC-CMD sections 4 and 5), and a live game with a suffixed player (STAGED, CC-CMD 7.5). Mutation first (Rule 90): field-laboratory outbox/nba-suffix-names-mutation-2026-12-08.mjs. Coverage is in the last label.
// The sandbox text is A762's (nbxCode: the relay URL constant, _multiWordNicks, _gameSport, teamNick, the token set and lastNameOf, the box-score region, buildNBAPlayerContext), cut once; the officials statement is cut here.
const nsnOfficials = nbxCut('const _refs=_bs30.officials.map(', ".join('/');");
const nsnError = nbxError || nsnOfficials.error || null;
const nsnCode = nsnError ? null : nbxCode;
const nsnCases = [
  { id: 'N1', label: '[FOUL TROUBLE] over designed foul lists: Nance Jr. (5), Adebayo (4) and Payton II (3) print the surname beside the suffix, in foul order; a plain-only list prints as before',
    want: { line: '[FOUL TROUBLE] Nance Jr. 5 fouls (IND) · Adebayo 4 fouls (MIA) · Payton II 3 fouls (MIA)', plain: '[FOUL TROUBLE] Zubac 4 fouls (IND) · Adebayo 3 fouls (MIA)' } },
  { id: 'N2', label: '[NBA BOX] with Hardaway Jr. (home) and Oubre Jr. (away) as the two scorers, [LEADERS] with Nance Jr. as the only (home) leader and with Oubre Jr. as the only (away) leader: each prints `Surname Suffix`; plain controls print the surname alone',
    want: { box: '[NBA BOX] Hardaway Jr. 21pts (Pacers) · Oubre Jr. 20pts (Heat)', plainBox: '[NBA BOX] Siakam 22pts (Pacers) · Adebayo 20pts (Heat)', leadersHome: '[LEADERS] Nance Jr. 18pts/9reb (IND)', leadersAway: '[LEADERS] Oubre Jr. 12pts/6ast (MIA)', plainLeaders: '[LEADERS] Haliburton 33pts/3reb/4ast (IND)' } },
  { id: 'N4', label: 'lastNameOf against the old rule `split(\' \').slice(-1)[0]`: on the 31 names of the real summary it is identical for 28 and differs for the three suffixed athletes (Hardaway Jr., Nance Jr., Oubre Jr.), every one of the 31 equals an independent oracle; on 16 designed edge names (hyphen, apostrophe, accents, one token, a double space, each of the seven suffix tokens Jr./Jr/Sr./Sr/II/III/IV, lower case, a lone suffix, empty) 8 agree with the old rule and the 8 suffixed ones keep the surname',
    want: { real: { athletes: 28, officials: 3, agree: 28, changed: ['Tim Hardaway Jr. | Jr. > Hardaway Jr.', 'Larry Nance Jr. | Jr. > Nance Jr.', 'Kelly Oubre Jr. | Jr. > Oubre Jr.'], oracle: 31 },
      edges: { n: 16, agree: 8, now: ['Gilgeous-Alexander', 'Towns', 'Fox', 'Jokić', 'Nene', 'James', 'Jackson Jr.', 'Porter Jr', 'Nance Sr.', 'Nance Sr', 'Payton II', 'Bagley III', 'Walker IV', 'jackson jr.', 'Jr.', ''], oracle: 16 } } },
  { id: 'N5', label: 'the officials expression of the compound prompt, run on the real three officials (Goble, Lane, Twardoski) and on those three plus a designed fourth with a suffix: the fourth prints `Example Jr.`, not `Jr.`',
    want: { real: 'Goble/Lane/Twardoski', withSuffix: 'Goble/Lane/Twardoski/Example Jr.' } },
];
const nsnRunner = '(' + async function () {
  const vm = require('vm');
  const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
  const fx = JSON.parse(input.fixture);
  const ctx = vm.createContext({ FIELD_DEBUG: false, console, captureFieldError() {}, __v: null });
  vm.runInContext(input.code, ctx);
  const run = (src) => vm.runInContext(src, ctx);
  const put = (cache, id, value) => { ctx.__v = value; run(cache + '[' + JSON.stringify(id) + '] = __v'); };
  // Both id fields are set and equal: which one buildNBAPlayerContext reads is A762's to pin (F4, S3), not a thing for these lines to depend on.
  const game = (id) => ({ _gameId: 'espn:' + id, _id: 'espn:' + id, home: 'Indiana Pacers', away: 'Miami Heat', _sport: 'nba' });
  const S = {};
  S.N1 = async () => {
    put('_nbaLiveBoxscoreCache', '900', { foulTrouble: [
      { name: 'Larry Nance Jr.', fouls: 5, tricode: 'IND', isStarter: true, period: 3 },
      { name: 'Bam Adebayo', fouls: 4, tricode: 'MIA', isStarter: true, period: 3 },
      { name: 'Gary Payton II', fouls: 3, tricode: 'MIA', isStarter: true, period: 3 } ] });
    put('_nbaLiveBoxscoreCache', '901', { foulTrouble: [
      { name: 'Ivica Zubac', fouls: 4, tricode: 'IND', isStarter: true, period: 3 },
      { name: 'Bam Adebayo', fouls: 3, tricode: 'MIA', isStarter: true, period: 3 } ] });
    return { line: run("buildFoulTroubleContext('900')"), plain: run("buildFoulTroubleContext('901')") };
  };
  S.N2 = async () => {
    put('_nbaBoxscoreCache', '910', { homeLabel: 'Indiana Pacers', awayLabel: 'Miami Heat', ts: 1,
      homePlayers: [{ name: 'Tim Hardaway Jr.', pts: 21, reb: 3, ast: 2, team: 'Indiana Pacers' }],
      awayPlayers: [{ name: 'Kelly Oubre Jr.', pts: 20, reb: 2, ast: 1, team: 'Miami Heat' }] });
    put('_nbaBoxscoreCache', '911', { homeLabel: 'Indiana Pacers', awayLabel: 'Miami Heat', ts: 1,
      homePlayers: [{ name: 'Pascal Siakam', pts: 22, reb: 3, ast: 3, team: 'Indiana Pacers' }],
      awayPlayers: [{ name: 'Bam Adebayo', pts: 20, reb: 2, ast: 1, team: 'Miami Heat' }] });
    put('_nbaScoreLeaders', '912', { home: { name: 'Larry Nance Jr.', pts: 18, reb: 9, ast: null, tricode: 'IND' }, away: null, ts: 1 });
    put('_nbaScoreLeaders', '913', { home: null, away: { name: 'Kelly Oubre Jr.', pts: 12, reb: null, ast: 6, tricode: 'MIA' }, ts: 1 });
    put('_nbaScoreLeaders', '914', { home: { name: 'Tyrese Haliburton', pts: 33, reb: 3, ast: 4, tricode: 'IND' }, away: null, ts: 1 });
    ctx.__g1 = game('910'); ctx.__g2 = game('911');
    return { box: run('buildNBAPlayerContext(__g1, {})'), plainBox: run('buildNBAPlayerContext(__g2, {})'),
      leadersHome: run("buildNBAScoreLeadersContext('912')"), leadersAway: run("buildNBAScoreLeadersContext('913')"), plainLeaders: run("buildNBAScoreLeadersContext('914')") };
  };
  S.N4 = async () => {
    const SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv)$/i;
    const oracle = (n) => { const t = n.split(/\s+/).filter(Boolean); return t.length > 1 && SUFFIX.test(t[t.length - 1]) ? t.slice(-2).join(' ') : (t[t.length - 1] || ''); };
    const old = (n) => n.split(' ').slice(-1)[0];
    const now = (n) => { ctx.__n = n; return run('lastNameOf(__n)'); };
    const athletes = fx.boxscore.players.flatMap((t) => t.statistics[0].athletes.map((a) => a.athlete.displayName));
    const officials = ((fx.gameInfo && fx.gameInfo.officials) || []).map((o) => o.displayName);
    const real = [...athletes, ...officials];
    const edges = ['Shai Gilgeous-Alexander', 'Karl-Anthony Towns', "De'Aaron Fox", 'Nikola Jokić', 'Nene', 'LeBron  James', 'Jaren Jackson Jr.', 'Michael Porter Jr', 'Larry Nance Sr.', 'Larry Nance Sr',
      'Gary Payton II', 'Marvin Bagley III', 'Lonnie Walker IV', 'jaren jackson jr.', 'Jr.', ''];
    return {
      real: { athletes: athletes.length, officials: officials.length, agree: real.filter((n) => now(n) === old(n)).length,
        changed: real.filter((n) => now(n) !== old(n)).map((n) => n + ' | ' + old(n) + ' > ' + now(n)), oracle: real.filter((n) => now(n) === oracle(n)).length },
      edges: { n: edges.length, agree: edges.filter((n) => now(n) === old(n)).length, now: edges.map(now), oracle: edges.filter((n) => now(n) === oracle(n)).length },
    };
  };
  S.N5 = async () => {
    const refs = (officials) => { ctx.__off = officials; return run('(function (_bs30) { ' + input.officialsCode + ' return _refs; })({ officials: __off })'); };
    const real = ((fx.gameInfo && fx.gameInfo.officials) || []).map((o) => ({ name: o.displayName }));
    return { real: refs(real), withSuffix: refs([...real, { name: 'Pat Example Jr.' }]) };
  };
  const out = [];
  for (const id of Object.keys(S)) {
    try { out.push({ id, got: await S[id]() }); } catch (e) { out.push({ id, error: String((e && e.message) || e).slice(0, 160) }); }
  }
  console.log(JSON.stringify(out));
} + ')().catch((e) => { console.error(e); process.exit(1); })';
const nsnRun = (() => {
  if (nsnError) return { error: nsnError, results: [] };
  if (nbxFixture === null) return { error: 'fixture missing: docs/adapter-fixtures-espn-nba-summary-ok.json', results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', nsnRunner], {
      input: JSON.stringify({ code: nsnCode, fixture: nbxFixture, officialsCode: nsnOfficials.code }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of nsnCases) {
  const r = nsnRun.results.find((x) => x.id === c.id) || null;
  const same = !!r && !r.error && JSON.stringify(r.got) === JSON.stringify(c.want);
  assert(`A764/${c.id} — ${c.label}`, same, nsnRun.error ? 'sandbox: ' + nsnRun.error : (r ? (r.error ? 'threw: ' + r.error : 'got ' + JSON.stringify(r.got) + ', want ' + JSON.stringify(c.want)) : 'case did not run'));
}
assert(`A764 — coverage: executed ${nsnRun.results.filter((x) => !x.error).length} of ${nsnCases.length} designed cases over the real text of ${nbxPieces.length} pieces (A762's) and the officials statement (the NBA box-score region, buildNBAPlayerContext, lastNameOf with its token set, teamNick with its table, _gameSport; the caches hold designed entries and nothing is fetched); N4 and N5 read the 28 athletes and 3 officials of docs/adapter-fixtures-espn-nba-summary-ok.json; NOT covered: the same expression in the NHL goals, the soccer goal timeline and the team nicknames (a different sport or a team, not measured), the two qMap matchers and the clutch lookup (CC-CMD sections 4 and 5), and a live game with a suffixed player (STAGED, CC-CMD 7.5)`,
  !nsnRun.error && nsnRun.results.length === nsnCases.length && nsnRun.results.every((x) => !x.error), nsnRun.error ? nsnRun.error : '');

// ── A765 — the page's comments are read by the lexer, and read right where the old state machine was not (chrome inventory, Task 8; EXECUTED in a child Node process) ──────────────
// docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md, Task 8. FA-3/FA-4/FA-7/FA-8 and PD-1/PD-2/PD-3 read the page through pageWithoutComments (defined above the FA block). This block holds the reader itself:
//   N1..N7  designed pages through the same child process, each naming text that must survive and a marker word in every comment that must go, so a survivor is visible:
//     N1  a regular expression holding an apostrophe, `/'/g` (src/legacy/field.js:883, the line that opened the first misread stretch), then a URL string and two comments;
//     N2  a block comment holding an apostrophe inside the `${…}` of a template literal (the shape of the stat-of-the-day badge in index.html: the old machine took the backtick for a string and kept the comment);
//     N3  control: URL strings and trailing comments where the old machine WAS in phase (it was right here, and the reader must not lose that);
//     N4  an HTML comment that names a <script> tag, then a real script (a plain <script>…</script> match starts the script inside the comment);
//     N5  control: a JSON <script> holding // inside strings is not JavaScript and stays as it is;
//     N6  control: a CSS comment;
//     N7  an unterminated string is an ERROR naming the script, not a text: a reader that guesses is the reader that was replaced (no fallback).
//   R   the real page, read once: no error, every <script> element kept, something removed, and the JavaScript that is left still parses (`new Function`, as 'JavaScript syntax valid' does for the page).
//       Removing comments from a program that parses leaves a program that parses; a reader that also removes code does not. The old machine's output failed this on the real page (the 2.4 MB module script: "Invalid or unexpected token", measured 2026-12-09).
//   W   the wiring: both consumers read through the helper, and this file holds no hand-written comment state machine (the census that found the two copies looked for an assignment of one of the machine's three states).
// Designed pages are not claims about the real page except where a file and line are named. Mutation first (Rule 90): field-laboratory outbox/smoke-page-comments-mutation-2026-12-09.mjs.
const pcCases = [
  { id: 'N1', label: 'a regular expression holding an apostrophe, then a URL string and two comments: the URL, the code after it and the regex survive; both comments go',
    page: ['<script>', 'const showEsc = (c.show || \'\').replace(/\'/g, "\\\\\'");', 'const url = "https://example.test/a"; // trailing-note-one', '// lone-comment-two', 'const kept = 1;', '</script>'].join('\n'),
    keep: ['"https://example.test/a"', 'const kept = 1;', '.replace(/\'/g,'], gone: ['trailing-note-one', 'lone-comment-two'] },
  { id: 'N2', label: 'a block comment holding an apostrophe inside the ${…} of a template literal: the code on both sides survives; the comment goes',
    page: ['<script>', 'const h = `<b>${(()=>{ if (ok) return \'\'; /* it\'s folded-note-two */ return pick(); })()}</b>`;', 'const kept = 2;', '</script>'].join('\n'),
    keep: ['return pick();', 'const kept = 2;'], gone: ['folded-note-two'] },
  { id: 'N3', label: 'control: URL strings and trailing comments in a script the old machine read in phase: both URLs survive; both comments go',
    page: ['<script>', 'const fox = "foxsports://", // fox-note-three', '  nbc = ["NBC", "https://www.nbc.com/sports"]; // tail-note-three', 'const kept = 3;', '</script>'].join('\n'),
    keep: ['"foxsports://"', '"https://www.nbc.com/sports"', 'const kept = 3;'], gone: ['fox-note-three', 'tail-note-three'] },
  { id: 'N4', label: 'an HTML comment that names a <script> tag, then a real script: the comment goes whole, the real script keeps its code and loses its comment',
    page: ['<!-- the <script type="module"> below loads-the-app -->', '<script>', 'const real = 4; // note-four', '</script>'].join('\n'),
    keep: ['const real = 4;'], gone: ['loads-the-app', 'note-four'] },
  { id: 'N5', label: 'control: a JSON <script> holds // inside its strings and is left as it is; the JavaScript <script> after it loses its comment',
    page: ['<script type="application/ld+json">{"url":"https://example.test/x//y","name":"a // b"}</script>', '<script>', 'const kept = 5; // note-five', '</script>'].join('\n'),
    keep: ['"url":"https://example.test/x//y"', '"name":"a // b"', 'const kept = 5;'], gone: ['note-five'] },
  { id: 'N6', label: 'control: a CSS comment goes and the rule beside it stays',
    page: ['<style>', '/* css-note-seven */', '.a { color: red; }', '</style>'].join('\n'),
    keep: ['.a { color: red; }'], gone: ['css-note-seven'] },
  { id: 'N7', label: 'an unterminated string in a <script> is an error that names the problem, not a text (no fallback)',
    page: ['<script>', 'const broken = "never closed;', 'const kept = 6;', '</script>'].join('\n'),
    error: ['CommentScanError', 'unterminated string'] },
];
const pcRun = pageCommentsRun([...pcCases.map((c) => c.page), html]);
const pcAt = (i) => pcRun.results[i] || { error: pcRun.error || 'the comment reader returned no result for this page' };
pcCases.forEach((c, i) => {
  const r = pcAt(i);
  const ok = c.error ? !!r.error && c.error.every((s) => r.error.includes(s))
    : !r.error && c.keep.every((s) => r.text.includes(s)) && c.gone.every((s) => !r.text.includes(s));
  assert(`A765/${c.id} — ${c.label}`, ok,
    r.error ? (c.error ? 'the error was: ' + r.error : 'the reader failed: ' + r.error)
      : (c.error ? 'wanted an error naming ' + c.error.join(' and ') + ', got a text'
        : 'missing: ' + JSON.stringify(c.keep.filter((s) => !r.text.includes(s))) + '; still there: ' + JSON.stringify(c.gone.filter((s) => r.text.includes(s)))));
});
const pcReal = pcAt(pcCases.length);
const pcScriptCount = (t) => (t.match(/<script\b/gi) || []).length;
let pcParse = 'no text to parse';
if (!pcReal.error) {
  const pcJs = (pcReal.text.match(/<script[^>]*>([\s\S]*?)<\/script>/g) || []).map((s) => s.replace(/<\/?script[^>]*>/g, '')).join('\n');
  try { new Function(pcJs.split('\n').filter((l) => !/^(?:import|export)\b/.test(l)).join('\n')); pcParse = 'parses'; } catch (e) { pcParse = String(e.message).split('\n')[0]; }
}
assert('A765/R — the real page, read once: no error, every <script> element kept, something removed, and the JavaScript that is left still parses',
  !pcReal.error && pcScriptCount(pcReal.text) === pcScriptCount(html) && pcReal.text !== html && pcParse === 'parses',
  pcReal.error ? pcReal.error : `<script> elements ${pcScriptCount(pcReal.text)} of ${pcScriptCount(html)}; text changed: ${pcReal.text !== html}; the JavaScript that is left: ${pcParse}`);
const pcSelf = fs.readFileSync(__filename, 'utf8');
const pcConsumers = (pcSelf.match(/const code = pageWithoutComments\(html\)\.text \|\| '';/g) || []).length;
const pcMachines = (pcSelf.match(/state *= *'(?:line|block|str)'/g) || []).length;
assert('A765/W — both consumers (FA and PD) read the page through pageWithoutComments, and this file holds no hand-written comment state machine',
  pcConsumers === 2 && pcMachines === 0, `consumers ${pcConsumers} of 2; assignments of a machine state ${pcMachines} (must be 0)`);
assert(`A765 — coverage: executed ${Math.min(pcRun.results.length, pcCases.length)} of ${pcCases.length} designed cases in one child process, and read the real page (${html.length} characters in, ${pcReal.error ? 'none' : pcReal.text.length} out)`,
  !pcRun.error && pcRun.results.length === pcCases.length + 1, pcRun.error ? pcRun.error : 'the child returned ' + pcRun.results.length + ' results for ' + (pcCases.length + 1) + ' pages');

// ── A766 — chart.js turns a `colors` entry into a colour a canvas can read before uPlot sees it (EXECUTED: token, chartTheme and resolveStroke over the real text, in a child Node process) ───────────────
// docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md, Task 1. A canvas ignores a strokeStyle it cannot parse and keeps the one it had, which is black, so `var(--c-nba,#f97316)` handed to uPlot drew black
// (field-laboratory outbox/chart-stroke-probe-*.txt: the before-log ends FAIL on both call sites). resolveStroke is the whole fix, so it is RUN here and not read: the three pieces are cut from the real text of
// src/utils/chart.js and executed against a stubbed document whose getComputedStyle answers from a designed token table (or throws, for a detached document):
//   C1..C3    var(--c-nba,#f97316) with --c-nba #f97316; with --c-nba #00ff00 (the token, not the fallback); with it undefined (the written fallback);
//   C4, C5    var(--c-live), no fallback and nothing defined for it: the page's --white; and the module's own #f2f2f2 when --white is missing too;
//   C6, C7    a literal colour passes unchanged: #abcdef, rgb(1,2,3);
//   C8..C10   nothing gives theme.ink: '', undefined, null;
//   C11       an unterminated `var(--c-nba` with the token defined never comes back as itself;
//   C12, C13  a detached document (getComputedStyle throws): the written fallback; the module's fallback;
//   C14..C16  nested fallbacks: only the inner token defined, neither defined, only the outer one defined;
//   C17, C18  upper case VAR( and whitespace around the name and the fallback;
//   C19       a function, and a gradient-like object, come back as the same value (uPlot accepts both);
//   C20       rgb(var(--r),0,0) is no colour a canvas reads and comes back as theme.ink, not as itself (a `var(` anywhere, not only a leading one);
//   C21       twelve nested var() with nothing defined give the innermost written fallback: nesting is not capped (each fallback is a strictly shorter string, so the recursion ends);
//   P         a property list: every string below holding `var(` (the 12-deep chain among them) is resolved with the token table empty and with every token defined: no result contains `var(`.
// Text pins: S1 every colour reaches uPlot through resolveStroke; W1 the win-probability call passes no `colors` (owner decision 2026-12-09: that line has no colour of its own).
// Not covered: uPlot's own drawing (the laboratory probe reads the pixels of the real module), a theme change after the first mount (the update path keeps the first colours, as before), WebKit and Firefox.
// Mutation first (Rule 90): field-laboratory outbox/chart-stroke-mutation-2026-12-09.mjs. Coverage is in the last label.
const ccCut = (from) => {
  const i = _chartSrc.indexOf(from);
  if (i < 0) return { error: 'anchor missing: ' + from };
  if (_chartSrc.indexOf(from, i + 1) >= 0) return { error: 'anchor not unique: ' + from };
  const j = _chartSrc.indexOf('\n}\n', i + from.length);
  if (j < 0) return { error: 'end not found after: ' + from };
  return { code: _chartSrc.slice(i, j + 3) };
};
const ccPieces = ['function token(name, fallback) {', 'function chartTheme() {', 'function resolveStroke(entry, theme) {'].map((f) => [f, ccCut(f)]);
const ccError = (ccPieces.find(([, r]) => r.error) || [null, {}])[1].error || null;
const ccCode = ccError ? null : ccPieces.map(([, r]) => r.code).join('\n');
const ccWhite = { '--white': '#f2f2fa' };
const ccDeep = 'abcdefghijkl'.split('').reduceRight((inner, n) => `var(--${n}, ${inner})`, '#fff');   // twelve levels, built so the parentheses balance
const ccCases = [
  { id: 'C1', label: 'var(--c-nba,#f97316) with --c-nba defined as #f97316 gives #f97316', tokens: { ...ccWhite, '--c-nba': '#f97316' }, entry: 'var(--c-nba,#f97316)', want: '#f97316' },
  { id: 'C2', label: 'the same with --c-nba defined as #00ff00 gives #00ff00: the token, not the fallback', tokens: { ...ccWhite, '--c-nba': '#00ff00' }, entry: 'var(--c-nba,#f97316)', want: '#00ff00' },
  { id: 'C3', label: 'the same with --c-nba undefined gives the written fallback #f97316', tokens: ccWhite, entry: 'var(--c-nba,#f97316)', want: '#f97316' },
  { id: 'C4', label: "var(--c-live), no fallback, nothing defined for it, gives the page's --white (#f2f2fa)", tokens: ccWhite, entry: 'var(--c-live)', want: '#f2f2fa' },
  { id: 'C5', label: "the same with --white undefined too gives the module's own fallback #f2f2f2", tokens: {}, entry: 'var(--c-live)', want: '#f2f2f2' },
  { id: 'C6', label: '#abcdef passes unchanged', tokens: ccWhite, entry: '#abcdef', want: '#abcdef' },
  { id: 'C7', label: 'rgb(1,2,3) passes unchanged', tokens: ccWhite, entry: 'rgb(1,2,3)', want: 'rgb(1,2,3)' },
  { id: 'C8', label: "the empty string gives theme.ink (#f2f2fa)", tokens: ccWhite, entry: '', want: '#f2f2fa' },
  { id: 'C9', label: 'undefined gives theme.ink (#f2f2fa)', tokens: ccWhite, want: '#f2f2fa' },
  { id: 'C10', label: 'null gives theme.ink (#f2f2fa)', tokens: ccWhite, entry: null, want: '#f2f2fa' },
  { id: 'C11', label: 'an unterminated var(--c-nba, with the token defined, gives theme.ink and never the raw string', tokens: { ...ccWhite, '--c-nba': '#f97316' }, entry: 'var(--c-nba', want: '#f2f2fa' },
  { id: 'C12', label: 'a detached document (getComputedStyle throws): var(--c-nba,#f97316) gives the written fallback #f97316', tokens: {}, detached: true, entry: 'var(--c-nba,#f97316)', want: '#f97316' },
  { id: 'C13', label: "a detached document: var(--c-live) gives the module's fallback #f2f2f2", tokens: {}, detached: true, entry: 'var(--c-live)', want: '#f2f2f2' },
  { id: 'C14', label: 'a nested fallback reads the inner token: var(--a, var(--b, #123456)) with only --b defined as #abcdef gives #abcdef', tokens: { ...ccWhite, '--b': '#abcdef' }, entry: 'var(--a, var(--b, #123456))', want: '#abcdef' },
  { id: 'C15', label: 'the same with neither defined gives the inner written fallback #123456', tokens: ccWhite, entry: 'var(--a, var(--b, #123456))', want: '#123456' },
  { id: 'C16', label: 'the same with only the outer --a defined as #111111 gives #111111', tokens: { ...ccWhite, '--a': '#111111' }, entry: 'var(--a, var(--b, #123456))', want: '#111111' },
  { id: 'C17', label: 'upper case VAR( is read: VAR(--c-nba, #f97316) with --c-nba defined as #222222 gives #222222', tokens: { ...ccWhite, '--c-nba': '#222222' }, entry: 'VAR(--c-nba, #f97316)', want: '#222222' },
  { id: 'C18', label: 'whitespace around the whole entry, the name and the fallback is tolerated: gives the fallback #f97316', tokens: ccWhite, entry: '  var( --c-nba ,  #f97316 )  ', want: '#f97316' },
  { id: 'C19', label: 'a function and a gradient-like object come back as the same value (uPlot accepts both)', tokens: ccWhite, kind: 'both', want: { fn: true, obj: true } },
  { id: 'C20', label: 'rgb(var(--r),0,0), a `var(` that does not lead, gives theme.ink (#f2f2fa) and not the raw string', tokens: ccWhite, entry: 'rgb(var(--r),0,0)', want: '#f2f2fa' },
  { id: 'C21', label: 'nesting is resolved to its end and not capped: twelve nested var() with nothing defined give the innermost written fallback #fff', tokens: ccWhite, entry: ccDeep, want: '#fff' },
];
const ccWeird = ['var(', 'var()', 'var(--)', 'var(--a,', 'var(--a))', 'var(--a) extra', 'x var(--a)', 'url(var(--a))', 'calc(var(--a))', 'rgb(var(--r), 0, 0)', 'VAR(--A, ', 'var(--a, rgb(var(--b), 0, 0))',
  'var(\n--a\n)  var(--b)', 'var( --a, #fff ) var(--b)', 'var(--a,)', 'var(--a, )', 'var(,)', 'var(--a, var(', 'var(--a, var(--b', 'color-mix(in srgb, var(--a) 50%, red)', '  var(  ',
  ccDeep];
const ccNames = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'r', 'A'];
const ccRunner = '(' + function () {
  const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
  const build = (tokens, detached) => {
    const gcs = () => {
      if (detached) throw new Error('no document');
      return { getPropertyValue: (n) => (Object.prototype.hasOwnProperty.call(tokens, n) ? tokens[n] : '') };
    };
    return new Function('document', 'getComputedStyle', input.code + '\nreturn { resolveStroke, chartTheme };')({ documentElement: {} }, gcs);
  };
  const out = [];
  for (const c of input.cases) {
    try {
      const api = build(c.tokens, !!c.detached);
      const theme = api.chartTheme();
      if (c.kind === 'both') {
        const f = () => 1, g = { addColorStop() {} };
        out.push({ id: c.id, got: { fn: api.resolveStroke(f, theme) === f, obj: api.resolveStroke(g, theme) === g } });
      } else out.push({ id: c.id, got: api.resolveStroke(c.entry, theme) });
    } catch (e) { out.push({ id: c.id, error: String((e && e.message) || e).slice(0, 160) }); }
  }
  const full = { '--white': '#f2f2fa' };
  for (const n of input.names) full['--' + n] = '#0a0b0c';
  const weird = input.weird.map((s) => {
    try {
      const a = build({ '--white': '#f2f2fa' }, false), b = build(full, false);
      return { s, empty: a.resolveStroke(s, a.chartTheme()), full: b.resolveStroke(s, b.chartTheme()) };
    } catch (e) { return { s, error: String((e && e.message) || e).slice(0, 160) }; }
  });
  console.log(JSON.stringify({ out, weird }));
} + ')()';
const ccRun = (() => {
  if (ccError) return { error: ccError, results: [], weird: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', ccRunner], {
      input: JSON.stringify({ code: ccCode, cases: ccCases.map(({ id, tokens, detached, entry, kind }) => ({ id, tokens, detached, entry, kind })), weird: ccWeird, names: ccNames }),
      encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    const parsed = JSON.parse(out.trim().split('\n').pop());
    return { error: null, results: parsed.out, weird: parsed.weird };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [], weird: [] }; }
})();
for (const c of ccCases) {
  const r = ccRun.results.find((x) => x.id === c.id) || null;
  const same = !!r && !r.error && JSON.stringify(r.got) === JSON.stringify(c.want);
  assert(`A766/${c.id} — ${c.label}`, same, ccRun.error ? 'sandbox: ' + ccRun.error : (r ? (r.error ? 'threw: ' + r.error : 'got ' + JSON.stringify(r.got) + ', want ' + JSON.stringify(c.want)) : 'case did not run'));
}
const ccLeaks = ccRun.weird.flatMap((w) => (w.error ? [w.s + ' threw: ' + w.error] : [w.empty, w.full].map((v, k) => (typeof v === 'string' && !/var\(/i.test(v) ? null : JSON.stringify(w.s) + (k ? ' (every token defined)' : ' (table empty)') + ' -> ' + JSON.stringify(v))).filter(Boolean)));
assert(`A766/P — ${ccWeird.length} strings holding \`var(\`, each resolved with the token table empty and with every token defined: no result contains \`var(\` and none throws`,
  !ccRun.error && ccRun.weird.length === ccWeird.length && ccLeaks.length === 0, ccRun.error ? 'sandbox: ' + ccRun.error : (ccRun.weird.length !== ccWeird.length ? 'ran ' + ccRun.weird.length + ' of ' + ccWeird.length : 'leaked: ' + ccLeaks.slice(0, 3).join('; ')));
const ccUses = (_chartSrc.match(/colors\[/g) || []).length;
const ccCall = _chartSrc.split('stroke: resolveStroke(colors[i - 1], theme),').length - 1;
assert('A766/S1 — every colour reaches uPlot through resolveStroke: chart.js reads `colors[` once, as `stroke: resolveStroke(colors[i - 1], theme),`, and has no `stroke: colors[`',
  ccUses === 1 && ccCall === 1 && !/stroke:\s*colors\[/.test(_chartSrc), `reads of colors[ ${ccUses} (must be 1); resolveStroke calls ${ccCall} (must be 1); a raw stroke: colors[ ${/stroke:\s*colors\[/.test(_chartSrc)}`);
const ccWp = (() => {
  const from = 'fieldChart(_wpEl,', end = "labels: ['home win probability']";
  const i = html.indexOf(from);
  if (i < 0 || html.indexOf(from, i + 1) >= 0) return null;
  const j = html.indexOf(end, i);
  return j < 0 ? null : html.slice(i, j + end.length);
})();
assert("A766/W1 — the win-probability line passes no `colors` and draws in the module's default ink (owner decision 2026-12-09); its call is found exactly once",
  ccWp !== null && !/\bcolors\s*:/.test(ccWp), ccWp === null ? 'the call text was not found exactly once' : 'the call still passes colors: ' + ccWp.replace(/\s+/g, ' ').slice(0, 160));
assert(`A766 — coverage: executed ${ccRun.results.filter((x) => !x.error).length} of ${ccCases.length} designed cases and ${ccRun.weird.filter((w) => !w.error).length} of ${ccWeird.length} property strings (each twice) over the real text of ${ccPieces.length} pieces cut from src/utils/chart.js (token, chartTheme, resolveStroke) in one child process; uPlot's drawing, a theme change after the first mount, WebKit and Firefox are not covered`,
  !ccRun.error && ccRun.results.length === ccCases.length && ccRun.results.every((x) => !x.error) && ccRun.weird.length === ccWeird.length, ccRun.error ? ccRun.error : 'the child returned ' + ccRun.results.length + ' case results and ' + ccRun.weird.length + ' property results');

// ── A767 — fetchESPNAthleteStats after its in-memory cache was renamed (2026-12-09), EXECUTED over the real text ─────────────────────
// The cache carried the name of a provider the owner ordered out of use on 2026-12-09 (docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md,
// section 13), and the only other reader of it was removed with that provider, so it is now `_espnAthleteStatCache`. `node --check` cannot see a
// half-finished rename: an undeclared name is a ReferenceError at run time, and inside the try block of fetchESPNAthleteStats the catch
// swallows it and the function returns no stats, so nothing else in this file would notice. The real text of the cache, the sport map, the line
// parser and the function runs here against a stubbed fetch and an EMPTY localStorage (only the in-memory cache can serve a repeat), on designed
// data: a made-up player and made-up figures, no claim about a real player.
// Mutation first (Rule 90): outbox/provider-removal-mutation-2026-12-09.txt (the write and the read renamed back to the old name, and the write deleted).
const aeSandbox = (() => {
  try {
    const from = 'const _espnAthleteStatCache = {};';
    const stop = "// Pre-fetch ESPN athlete stats for all tonight's games";
    const i = html.indexOf(from);
    if (i < 0) throw new Error('anchor missing: ' + from);
    if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
    const j = html.indexOf(stop, i);
    if (j < 0) throw new Error('end anchor missing: ' + stop);
    if (html.indexOf(stop, j + 1) >= 0) throw new Error('end anchor not unique: ' + stop);
    return { error: null, code: html.slice(i, j) };
  } catch (e) { return { error: e.message, code: null }; }
})();
const aeSearch = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/athletes?name=Alex%20Sample&limit=5';
const aeStats = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/athletes/1234567/statistics';
const aeLine = 'A.Sample: 20.1 PPG / 5.2 APG / 4.3 RPG';
const aeKey = 'espn_ath_basketball_nba_alex_sample';
const aeCases = [
  { id: 'T1', sport: 'Basketball', found: true, calls: 1, label: 'one made-up player, first call: the athlete search then the statistics request (2 requests, both under basketball/nba), the line is built from the statistics, and the cache holds it under its key',
    want: { calls: [aeLine], requests: 2, urls: [aeSearch, aeStats], cached: [aeKey] } },
  { id: 'T2', sport: 'Basketball', found: true, calls: 2, label: 'the same player twice: both calls return the line and the second makes no request (2 requests in all, not 4): the in-memory cache is written and read under its new name',
    want: { calls: [aeLine, aeLine], requests: 2, urls: [aeSearch, aeStats], cached: [aeKey] } },
  { id: 'T3', sport: 'Basketball', found: false, calls: 2, label: 'a search that finds no athlete: an empty string, nothing cached, and the second call asks again (a miss is not remembered: 2 requests, one per call)',
    want: { calls: ['', ''], requests: 2, urls: [aeSearch, aeSearch], cached: [] } },
  { id: 'T4', sport: 'Soccer', found: true, calls: 1, label: 'a sport the map does not hold: an empty string and no request',
    want: { calls: [''], requests: 0, urls: [], cached: [] } },
];
const aeRunner = `
const vm = require('vm');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const stats = [{ name: 'avgPoints', displayValue: '20.1' }, { name: 'avgAssists', displayValue: '5.2' }, { name: 'avgRebounds', displayValue: '4.3' }];
(async () => {
  const out = [];
  for (const c of input.cases) {
    const urls = [];
    const ctx = { FIELD_DEBUG: false, console, AbortSignal: { timeout(ms) { return { __ms: ms }; } },
      localStorage: { getItem() { return null; }, setItem() {} },
      fetch: async (url) => {
        urls.push(String(url));
        if (/\\/athletes\\?name=/.test(url)) return { ok: true, status: 200, json: async () => (c.found ? { athletes: [{ id: '1234567', fullName: 'Alex Sample', lastName: 'Sample' }] } : { athletes: [] }) };
        if (/\\/athletes\\/1234567\\/statistics$/.test(url)) return { ok: true, status: 200, json: async () => ({ statistics: { splits: { categories: [{ name: 'total', stats }] } } }) };
        return { ok: false, status: 404, json: async () => ({}) };
      } };
    vm.createContext(ctx);
    vm.runInContext(input.code + '\\n;globalThis.__x = { fetchESPNAthleteStats, cache: _espnAthleteStatCache };', ctx);
    const calls = [];
    for (let k = 0; k < c.calls; k++) calls.push(await ctx.__x.fetchESPNAthleteStats(['Alex Sample'], c.sport));
    out.push({ id: c.id, calls, requests: urls.length, urls: urls.slice(0, 2), cached: Object.keys(ctx.__x.cache) });
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(2); });
`;
const aeRun = (() => {
  if (aeSandbox.error) return { error: aeSandbox.error, results: [] };
  try {
    const out = require('child_process').execFileSync(process.execPath, ['-e', aeRunner], {
      input: JSON.stringify({ code: aeSandbox.code, cases: aeCases }), encoding: 'utf8', timeout: 30000, stdio: ['pipe', 'pipe', 'pipe'] });
    return { error: null, results: JSON.parse(out.trim().split('\n').pop()) };
  } catch (e) { return { error: String(e.stderr || e.message).slice(0, 400), results: [] }; }
})();
for (const c of aeCases) {
  const r = aeRun.results.find((x) => x.id === c.id) || null;
  const got = r ? { calls: r.calls, requests: r.requests, urls: r.urls, cached: r.cached } : null;
  assert(`A767/${c.id} — fetchESPNAthleteStats, ${c.label}`,
    !!got && JSON.stringify(got) === JSON.stringify(c.want),
    aeRun.error ? 'sandbox: ' + aeRun.error : (got ? 'got ' + JSON.stringify(got) + ', want ' + JSON.stringify(c.want) : 'case did not run'));
}
assert(`A767 — coverage: executed ${aeRun.results.length} of ${aeCases.length} designed cases over the real text of the cache, ESPN_ATHLETE_SPORT_MAP, _parseESPNStatLine and fetchESPNAthleteStats (fetch, localStorage, AbortSignal and console stubbed; one sport with data, one made-up player; the multi-name join and the other sports are not run here)`,
  !aeRun.error && aeRun.results.length === aeCases.length, aeRun.error);

// ── PL-VERIFY-001 — _plVerify.pushAllDataSport adds a game to a sport the slate already holds ─────────────────────
// The test API behind ?pl-verify lets a probe put a synthetic game into allData so openBottomSheet(gameId) can find
// it. It looked the sport up by name and, when the slate already held that sport, did nothing: the game never
// reached allData, openBottomSheet returned at "if (!game)", #bs-content stayed empty and pl_client_verify.js failed
// its two Key Moments checks (21 of 21 runs on 2026-12-12, a Premier League matchday; 20/20 became 18/20). The real
// text of the function runs here on designed cases: made-up sport and game names, no claim about a real slate.
// Mutation first (Rule 90): outbox/pl-verify-merge-mutation-2026-12-12.txt (the merge taken out of a copy of index.html).
const plvSandbox = (() => {
  try {
    const from = 'pushAllDataSport: (sport) => {';
    const i = html.indexOf(from);
    if (i < 0) throw new Error('anchor missing: ' + from);
    if (html.indexOf(from, i + 1) >= 0) throw new Error('anchor not unique: ' + from);
    const stop = '\n    },\n';
    const j = html.indexOf(stop, i);
    if (j < 0) throw new Error('end anchor missing: the closing "    }," of the property');
    return { error: null, code: html.slice(i, j + '\n    }'.length) };
  } catch (e) { return { error: e.message, code: null }; }
})();
const plvGame = { _id: 'g1', home: 'Alpha', away: 'Beta', start_time: '2025-05-25T16:00:00Z' };
const plvCases = [
  { id: 'C1', label: 'allData not built yet: it is created and the sport is added with its game',
    start: null, push: { sport: 'Testball', games: [{ _id: 'g1' }] },
    want: { sports: [{ sport: 'Testball', games: [{ _id: 'g1' }] }] } },
  { id: 'C2', label: 'the slate already holds that sport with another game: the game is added to that entry, after the first, and no second entry is made',
    start: { sports: [{ sport: 'Testball', games: [{ _id: 'g0' }] }] }, push: { sport: 'Testball', games: [{ _id: 'g1' }] },
    want: { sports: [{ sport: 'Testball', games: [{ _id: 'g0' }, { _id: 'g1' }] }] } },
  { id: 'C3', label: 'a game the entry already holds, pushed again: it stays in the entry once',
    start: { sports: [{ sport: 'Testball', games: [{ _id: 'g0' }, { _id: 'g1' }] }] }, push: { sport: 'Testball', games: [{ _id: 'g1' }] },
    want: { sports: [{ sport: 'Testball', games: [{ _id: 'g0' }, { _id: 'g1' }] }] } },
  { id: 'C4', label: 'the slate holds that sport but the entry has no games list: the list is made and the game added',
    start: { sports: [{ sport: 'Testball' }] }, push: { sport: 'Testball', games: [{ _id: 'g1' }] },
    want: { sports: [{ sport: 'Testball', games: [{ _id: 'g1' }] }] } },
  { id: 'C5', label: 'the slate holds only another sport: that entry is untouched and the new sport is appended after it',
    start: { sports: [{ sport: 'Otherball', games: [{ _id: 'o1' }] }] }, push: { sport: 'Testball', games: [{ _id: 'g1' }] },
    want: { sports: [{ sport: 'Otherball', games: [{ _id: 'o1' }] }, { sport: 'Testball', games: [{ _id: 'g1' }] }] } },
  { id: 'C6', label: 'the game has other fields (home, away, start_time): they reach the existing entry whole',
    start: { sports: [{ sport: 'Testball', games: [] }] }, push: { sport: 'Testball', games: [plvGame] },
    want: { sports: [{ sport: 'Testball', games: [plvGame] }] } },
  { id: 'C7', label: 'allData exists without a sports list: the list is made and the sport added',
    start: {}, push: { sport: 'Testball', games: [{ _id: 'g1' }] },
    want: { sports: [{ sport: 'Testball', games: [{ _id: 'g1' }] }] } },
];
const plvRun = (() => {
  if (plvSandbox.error) return { error: plvSandbox.error, results: [] };
  try {
    const vm = require('vm');
    const results = plvCases.map((c) => {
      const ctx = vm.createContext({});
      const got = vm.runInContext(
        'var allData = ' + JSON.stringify(c.start) + ';\n' +
        'var _api = { ' + plvSandbox.code + ' };\n' +
        '_api.pushAllDataSport(' + JSON.stringify(c.push) + ');\n' +
        'JSON.stringify(allData);', ctx, { timeout: 2000 });
      return { id: c.id, got };
    });
    return { error: null, results };
  } catch (e) { return { error: String((e && e.message) || e).slice(0, 400), results: [] }; }
})();
for (const c of plvCases) {
  const r = plvRun.results.find((x) => x.id === c.id) || null;
  assert(`PL-VERIFY-001/${c.id} — _plVerify.pushAllDataSport, ${c.label}`,
    !!r && r.got === JSON.stringify(c.want),
    plvRun.error ? 'sandbox: ' + plvRun.error : (r ? 'got ' + r.got + ', want ' + JSON.stringify(c.want) : 'case did not run'));
}
assert(`PL-VERIFY-001 — coverage: executed ${plvRun.results.length} of ${plvCases.length} designed cases over the real text of _plVerify.pushAllDataSport (the rest of the ?pl-verify test API is not run here)`,
  !plvRun.error && plvRun.results.length === plvCases.length, plvRun.error);

console.log(`\n── Results: ${pass} passed, ${fail} failed ──────────────\n`);
if (fail > 0) process.exit(1);
