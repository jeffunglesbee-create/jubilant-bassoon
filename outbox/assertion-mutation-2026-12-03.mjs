// Mutation proof for smoke A750 (fetchTeamRank), A751 (fetchUserState), A752 (fetchNBAStandingsParsed) and A753 (the service-worker reload guard): each assertion EXECUTES the real code.
// Rule 90 / MUTATE-FIRST-A: an assertion is not trusted until it has failed on purpose.
//
//   SPEC=A750 node outbox/assertion-mutation-2026-12-03.mjs      (run from the repo root; reads ./index.html, ./smoke.js)
//   SPEC=A751 node outbox/assertion-mutation-2026-12-03.mjs
//   SPEC=A752 node outbox/assertion-mutation-2026-12-03.mjs
//   SPEC=A753 node outbox/assertion-mutation-2026-12-03.mjs
//   OUT=<path.json> writes the rows; the exit code is 0 only if every mutation behaved exactly as declared.
//
// Every mutation is applied to a COPY of index.html in a temp directory; nothing in the repo is modified. The harness ABORTS
// (it does not report) unless the anchor occurs exactly once in the page AND the replacement changed the text: "NOT CAUGHT" with
// nothing applied is worse than no test. The set of assertions each mutation must fail is declared in this file, derived from
// the mechanism (see the comments on each spec), and compared EXACTLY: failing extra or fewer assertions is a MISMATCH to
// investigate, never a pass.
//
// Coverage is printed in the result's own last line (Rule 91): mutations run, anchors unique and applied, behaved as declared.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SPEC = process.env.SPEC;
const OUT = process.env.OUT || null;
const REPO = process.cwd();
const SRC = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

// ─────────────────────────────────────────────── A750: fetchTeamRank ──────────────────────────────────────────────────
// Failure-class cases: N2 (404, body not JSON), N3 (404, another relay body), S1 (503) and S2 (the fetch throws).
// N2, N3 and S1 reach the `!r.ok` throw; S2 throws earlier, in fetch(). So a mutation of the `!r.ok` branch fails N2, N3, S1; a
// mutation of failure caching fails all four. M3 and M5 were first declared, before N3 existed, as [N2, S1] and [N2, S1, S2];
// both were corrected to include N3 once its observed values matched this mechanism's prediction exactly.
const NF_LINE = "if (notFound && notFound.ok === false && notFound.error === 'team not found in rankings') return null;";
const T_FIX = "    if (r.status === 404) {\n      const notFound = await r.json().catch(() => null);\n      " + NF_LINE + "\n    }\n";
const T_HTTP_ERR = "const httpErr = new Error(`fifa-rankings HTTP ${r.status}`);\n      httpErr.status = r.status;\n      throw httpErr;";
const T_FETCH_END = "      { signal: AbortSignal.timeout(5000) });\n    // The relay's documented not-found answer IS an HTTP 404";
const T_NO_CACHE = "if (!result.ok) return null; // failure -- do not cache, see header comment";
const T_RETURN_D = "return d.ok ? d.rank : null;";
const T_CACHE_DECL = "const _fifaRankCache = {};";
const T_ALL = ['A750/N1', 'A750/N2', 'A750/N3', 'A750/S1', 'A750/S2', 'A750/R1', 'A750/R2', 'A750'];

// ─────────────────────────────────────────────── A751: fetchUserState ─────────────────────────────────────────────────
// Failure-class cases: N2 (404, body not JSON), N3 (404, another relay body), S1 (500) and S2 (the fetch throws).
// N2, N3 and S1 reach the `!r.ok` capture; S2 reaches the catch. Each case calls fetchUserState twice, so a flag left set by any
// path makes the second call return without fetching: fetches 1 instead of 2, in every case.
// A658 is an existing aggregate text pin; it fails when the line `window._userState = data` or the definition
// `const USER_STATE_REFETCH_MS = 60_000` is altered, so the mutations that alter those two lines declare A658 as well.
const NI_LINE = "if (notInitialized && notInitialized.ok === false && notInitialized.error === 'not initialized') return null;";
const U_FIX = "    if (r.status === 404) {\n      const notInitialized = await r.json().catch(() => null);\n      " + NI_LINE + "\n    }\n";
const U_NOT_OK = "      captureFieldError('user:fetch-state', new Error('HTTP ' + r.status), true);\n      return null;";
const U_CATCH = "    captureFieldError('user:fetch-state', _e, true);\n    return null;";
const U_FINALLY = "  } finally {\n    _userStateInFlight = false;\n  }";
const U_STORE = "window._userState = data || null;";
const U_CONST = "const USER_STATE_REFETCH_MS = 60_000;";
const U_ALL = ['A751/N1', 'A751/N2', 'A751/N3', 'A751/S1', 'A751/S2', 'A751/R1'];

// ─────────────────────────────────────────────── A752: fetchNBAStandingsParsed ───────────�
// Cases: E1 (the first source answers: URL, parse, cache, second call from the cache), E2 (a first source that answers 200 with no
// children falls through to the relay), E3 (every source fails: one field error per call, nothing cached). Totals are over two calls.
//  Re-derived 2026-12-03 for docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md Task 1: the first source is the relay's /espn-standings
//  route, not site.api.espn.com. S_URL is the new line; X1-X3 keep their defects on the new host. X9 points the URL back at
//  site.api.espn.com (the pre-change literal): E1 fails on the URL pin, and E2 and E3 fail ONLY on the new `direct` pin (the stub answers
//  the direct request from its BDL branch, so their values, errors and fetch counts are unchanged); without that pin X9 would be
//  caught by E1 alone. X10 builds the URL on RELAY_BASE (the /nba-prefixed base the sibling NBA readers use): the stub answers it by
//  pattern, so only E1's startsWith pin sees it.
//  S_URL is the line under test. A hardcoded season of ANY year (X1 2026, the original defect; X3 2027, next year's) and a dropped
//  seasontype (X2) are all URL defects, and only E1 reads the URL. X4 (the ESPN branch stops caching) fails E1 only: the second call
//  refetches (fetches 2) and the cache keys are empty. X5 (an empty parse counts as success) fails E2 only: the offline body parses
//  to 0 teams and would be returned and cached instead of falling through; E1 and E3 never produce an empty parse. X6 (the final
//  capture removed) fails E3 only: errors 0 instead of 2. X7 (the relay step is skipped) fails E2 (null instead of the relay's team)
//  and E3 (the chain stops after ESPN: 2 fetches and 0 errors in total instead of 4 and 2). X8 moves the extraction anchor: every
//  case and the coverage assertion fail.
//  E3's first declaration (errors 1, fetches 2) counted ONE call; the totals are over two calls and a failure is not cached, so the
//  mechanism gives 2 and 4, which the pre-fix run then showed. Corrected before this harness existed.
const S_URL = "`${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100&seasontype=2`,";
const S_DIRECT = "'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?limit=100&seasontype=2',";
const S_CACHE = "        _relayStandingsCache[key] = teams;\n        _relayStandingsCache['NBA Playoffs'] = teams;\n        if (FIELD_DEBUG) console.log(`[Standings] NBA: ${teams.length} teams from ESPN`);";
const S_GUARD = "      if (teams.length) {\n" + S_CACHE;
const S_CAPTURE = "captureFieldError('standings:nba-parsed', new Error('all 3 fallback sources failed (ESPN, NBA CDN relay, BDL)'), true);";
const S_RELAY = "const data = await fetchNBAStandingsViaRelay();";
const S_DECL = "async function fetchNBAStandingsParsed() {";
const S_ALL = ['A752/E1', 'A752/E2', 'A752/E3', 'A752'];

// ─────────────────────────────────────────────── A753: the updatefound reload guard ───────
// Cases: R1 (first visit: the controller appears at claim time, before 'activated'; never reloads), R2 (update of a controlled page:
// reloads at 'activated', not before), R3 (update whose worker goes redundant: no reload), R4 (updatefound with no installing worker:
// no error), R5 (a first visit, then a later worker in the same page: the first never reloads, the second reloads once, at activated).
// Each case pins the reload count after EVERY step, so the time of a reload is part of the claim.
//  Y1 (the original condition: the controller read when the worker activates) and Y2 (no guard at all) both reload at R1's 'activated'
//    and at R5's first 'activated': R1, R5. R2, R3, R4 hold: a controlled page reloads under both, and nothing activates in R3 or R4.
//  Y3 (the guard inverted) reloads on a first visit and stops reloading on an update: R1 (reloads), R2 (does not), R5 (A reloads).
//  Y4 (the controller read once and kept) agrees with the fix until a SECOND worker follows a first visit: R5 only (B never reloads).
//  Y5 (reload at 'installed', not 'activated') reloads early in the two cases where the guard is true: R2, R5. R1 and R3 never get a
//    true guard, R4 has no worker.
//  Y6 (the reload call removed): R2, R5, the two cases that must reload. Y7 (the installing-null check removed): R4 only, which throws.
//  Y8 moves the extraction anchor: every case and the coverage assertion fail.
const G_FROM = "reg.addEventListener('updatefound', () => {";
const G_NULL = "if(!newSW) return;";
const G_DECL = "const replacesController = !!navigator.serviceWorker.controller;";
const G_COND = "if(newSW.state === 'activated' && replacesController) {";
const G_RELOAD = "window.location.reload();";
const G_ALL = ['A753/R1', 'A753/R2', 'A753/R3', 'A753/R4', 'A753/R5', 'A753'];

const SPECS = {
  A750: [
    { id: 'M0', what: 'control: the source as committed, with the fix', find: null, expect: [] },
    { id: 'M1', what: 'the pre-fix source: the 404 branch removed', find: T_FIX, repl: '', expect: ['A750/N1'] },
    { id: 'M2', what: 'over-broad fix: any 404 is "not found", the body is never read', find: NF_LINE, repl: 'return null;', expect: ['A750/N2', 'A750/N3'] },
    { id: 'M3', what: 'over-broad fix: every non-OK status returns null instead of throwing', find: T_HTTP_ERR, repl: T_HTTP_ERR.replace('throw httpErr;', 'return null;'), expect: ['A750/N2', 'A750/N3', 'A750/S1'] },
    { id: 'M4', what: 'a thrown fetch is turned into a "200 not found" answer (a failure cached as a definitive no)', find: T_FETCH_END, repl: T_FETCH_END.replace('{ signal: AbortSignal.timeout(5000) });', '{ signal: AbortSignal.timeout(5000) }).catch(() => ({ ok: true, status: 200, json: async () => ({ ok: false }) }));'), expect: ['A750/S2'] },
    { id: 'M5', what: 'a failure is cached in memory (asked once, never retried)', find: T_NO_CACHE, repl: 'if (!result.ok) { _fifaRankCache[ck] = null; return null; }', expect: ['A750/N2', 'A750/N3', 'A750/S1', 'A750/S2'] },
    { id: 'M6', what: 'a 200 {ok:false} yields d.rank (undefined) instead of null', find: T_RETURN_D, repl: 'return d.rank;', expect: ['A750/R2'] },
    { id: 'M7', what: 'a 200 {ok:true,rank} is discarded (always null)', find: T_RETURN_D, repl: 'return null;', expect: ['A750/R1'] },
    { id: 'M8', what: 'the extraction anchor moves (the real function can no longer be cut out)', find: T_CACHE_DECL, repl: 'const _fifaRankCacheMOVED = {};', expect: T_ALL },
    { id: 'M9', what: 'the loose check: any {ok:false} 404 body counts, whatever its error (the first version of the fix)', find: NF_LINE, repl: 'if (notFound && notFound.ok === false) return null;', expect: ['A750/N3'] },
  ],
  A752: [
    { id: 'X0', what: 'control: the source as committed, with the fix', find: null, expect: [] },
    { id: 'X1', what: 'the pre-fix source: season=2026 hardcoded again', find: S_URL, repl: "`${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100&season=2026&seasontype=2`,", expect: ['A752/E1'] },
    { id: 'X2', what: 'seasontype dropped from the request', find: S_URL, repl: "`${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100`,", expect: ['A752/E1'] },
    { id: 'X3', what: "next year's version of the defect: season=2027 hardcoded", find: S_URL, repl: "`${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100&season=2027&seasontype=2`,", expect: ['A752/E1'] },
    { id: 'X4', what: 'the ESPN branch no longer caches what it parsed', find: S_CACHE, repl: "        if (FIELD_DEBUG) console.log(`[Standings] NBA: ${teams.length} teams from ESPN`);", expect: ['A752/E1'] },
    { id: 'X5', what: 'an empty parse counts as success (the offline body would be returned as standings)', find: S_GUARD, repl: "      if (true) {\n" + S_CACHE, expect: ['A752/E2'] },
    { id: 'X6', what: 'the final field error is no longer recorded', find: S_CAPTURE, repl: '', expect: ['A752/E3'] },
    { id: 'X7', what: 'the relay step is skipped (an empty answer instead of a request)', find: S_RELAY, repl: 'const data = {};', expect: ['A752/E2', 'A752/E3'] },
    { id: 'X8', what: 'the extraction anchor moves (the real function can no longer be cut out)', find: S_DECL, repl: 'async function fetchNBAStandingsParsedMOVED() {', expect: S_ALL },
    { id: 'X9', what: 'the first source points back at site.api.espn.com (the pre-change URL)', find: S_URL, repl: S_DIRECT, expect: ['A752/E1', 'A752/E2', 'A752/E3'] },
    { id: 'X10', what: 'the first source is built on RELAY_BASE (the /nba-prefixed base) instead of the relay origin', find: S_URL, repl: "`${RELAY_BASE}/espn-standings/basketball/nba/standings?limit=100&seasontype=2`,", expect: ['A752/E1'] },
  ],
  A753: [
    { id: 'Y0', what: 'control: the source as committed, with the fix', find: null, expect: [] },
    { id: 'Y1', what: 'the pre-fix source: the controller is read when the worker activates', find: G_COND, repl: "if(newSW.state === 'activated' && navigator.serviceWorker.controller) {", expect: ['A753/R1', 'A753/R5'] },
    { id: 'Y2', what: 'no guard: every activation reloads', find: G_COND, repl: "if(newSW.state === 'activated') {", expect: ['A753/R1', 'A753/R5'] },
    { id: 'Y3', what: 'the guard inverted: a first visit reloads, an update does not', find: G_COND, repl: "if(newSW.state === 'activated' && !replacesController) {", expect: ['A753/R1', 'A753/R2', 'A753/R5'] },
    { id: 'Y4', what: 'the controller is read once and kept (the second worker of a page that began uncontrolled never reloads it)', find: G_DECL, repl: 'const replacesController = (window.__rc = window.__rc ?? !!navigator.serviceWorker.controller);', expect: ['A753/R5'] },
    { id: 'Y5', what: "the reload fires at 'installed', before the new worker is active", find: G_COND, repl: "if(newSW.state === 'installed' && replacesController) {", expect: ['A753/R2', 'A753/R5'] },
    { id: 'Y6', what: 'the reload call is removed', find: G_RELOAD, repl: '', expect: ['A753/R2', 'A753/R5'] },
    { id: 'Y7', what: 'the check for no installing worker is removed (updatefound with reg.installing null throws)', find: G_NULL, repl: '', expect: ['A753/R4'] },
    { id: 'Y8', what: 'the extraction anchor moves (the real block can no longer be cut out)', find: G_FROM, repl: "reg.addEventListener('updatefoundMOVED', () => {", expect: G_ALL },
  ],
  A751: [
    { id: 'U0', what: 'control: the source as committed, with the fix', find: null, expect: [] },
    { id: 'U1', what: 'the pre-fix source: the 404 branch removed', find: U_FIX, repl: '', expect: ['A751/N1'] },
    { id: 'U2', what: 'over-broad fix: any 404 is "no state", the body is never read', find: NI_LINE, repl: 'return null;', expect: ['A751/N2', 'A751/N3'] },
    { id: 'U3', what: 'the loose check: any {ok:false} 404 body counts, whatever its error', find: NI_LINE, repl: 'if (notInitialized && notInitialized.ok === false) return null;', expect: ['A751/N3'] },
    { id: 'U4', what: 'a non-OK status is swallowed silently (the capture removed from the !r.ok branch)', find: U_NOT_OK, repl: '      return null;', expect: ['A751/N2', 'A751/N3', 'A751/S1'] },
    { id: 'U5', what: 'a thrown fetch is swallowed silently (the capture removed from the catch)', find: U_CATCH, repl: '    return null;', expect: ['A751/S2'] },
    { id: 'U6', what: 'the in-flight flag is never released (the second call returns without fetching)', find: U_FINALLY, repl: '  } finally {\n  }', expect: U_ALL },
    { id: 'U7', what: 'a 200 state is not stored on window._userState', find: U_STORE, repl: 'window._userState = null;', expect: ['A751/R1', 'A658'] },
    { id: 'U8', what: 'the extraction anchor moves (the real function can no longer be cut out)', find: U_CONST, repl: 'const USER_STATE_REFETCH_MSX = 60_000;', expect: [...U_ALL, 'A751', 'A658'] },
  ],
};

const MUT = SPECS[SPEC];
if (!MUT) { console.error(`SPEC must be one of ${Object.keys(SPECS).join(', ')}`); process.exit(2); }
const MUTDIR = fs.mkdtempSync(path.join(os.tmpdir(), `${SPEC}-mutants-`));

const rows = [];
let anchorsOk = 0, anchorsNeeded = 0;
for (const m of MUT) {
  let text = SRC;
  if (m.find !== null) {
    anchorsNeeded++;
    const n = SRC.split(m.find).length - 1;
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times (must be exactly 1): ${JSON.stringify(m.find.slice(0, 90))}`); process.exit(3); }
    text = SRC.replace(m.find, () => m.repl);
    if (text === SRC) { console.error(`ABORT ${m.id}: the replacement did not change the page`); process.exit(3); }
    anchorsOk++;
  }
  const file = path.join(MUTDIR, `${m.id}.html`);
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, ['smoke.js', file], { cwd: REPO, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const res = out.match(/── Results: (\d+) passed, (\d+) failed/);
  const failedIds = [...out.matchAll(/^\s*❌\s+(\S+)/gm)].map((x) => x[1]);
  const exp = [...m.expect].sort(), got = [...failedIds].sort();
  const same = JSON.stringify(exp) === JSON.stringify(got);
  const consistent = !!res && Number(res[2]) === failedIds.length;
  rows.push({ id: m.id, what: m.what, expected: exp, got, passed: res ? Number(res[1]) : null, failed: res ? Number(res[2]) : null, verdict: same && consistent ? 'AS-DECLARED' : 'MISMATCH' });
}
fs.rmSync(MUTDIR, { recursive: true, force: true });

console.log(`spec ${SPEC}`);
for (const r of rows) {
  console.log(`${r.id}  ${r.verdict.padEnd(11)} failed=${String(r.failed).padStart(2)}  ${r.what}`);
  console.log(`      declared: [${r.expected.join(', ')}]`);
  console.log(`      observed: [${r.got.join(', ')}]`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
console.log(`\ncoverage: ${rows.length} of ${MUT.length} mutations run; anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} (the control has none); ${rows.length - bad.length} of ${rows.length} behaved exactly as declared`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ spec: SPEC, rows, anchorsOk, anchorsNeeded }, null, 2));
process.exit(bad.length ? 1 : 0);
