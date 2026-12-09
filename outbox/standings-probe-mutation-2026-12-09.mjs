// Mutation proof for scripts/standings-source-probe.mjs. Rule 90 / MUTATE-FIRST-A: an observer is not trusted until it has been broken on purpose.
//
//   node outbox/standings-probe-mutation-2026-12-09.mjs      (from the repo root; needs the repo's node_modules and a browser)
//   PROBE_EXECUTABLE=/opt/pw-browsers/chromium ...           (a sandbox whose Playwright browser revision differs from the repo's)
//   OUT=<path.json> writes the rows. Exit 0 only if every mutant behaved exactly as declared.
//
// 2026-12-09: SUCCESSOR of outbox/standings-probe-mutation-2026-12-03.mjs, which stays as the record of that run against the probe as it was
// then. The probe's third source (a stats provider read through the relay) was removed on the owner's order, so this file drops the three rows
// that only that source exercised (M7, M15, N4) and keeps what the removal must not weaken. The one reader of recorded response headers was
// the removed source's tier-gated check, so M8 (no header recorded) would have had no check to catch it; C5 is now a header check of its
// own on load 1's espn answer (content-type and access-control-allow-origin, which the fixture really sends), M23 and M24 drop each of the
// two from the kept list, and each must fail C5 alone. Declared BEFORE the first run, from the mechanism: M8, M23, M24 fail C5 only; M13
// (the espn matcher matches nothing) now fails C5 as well, because C5 reads that source's request; every other row keeps its 2026-12-03 set.
// Each mutant is a COPY of the probe in a temp directory; nothing in the repo is modified. The harness ABORTS (it does not report)
// unless the anchor occurs exactly once in the probe AND the replacement changed the text AND the mutant still parses: "NOT CAUGHT"
// with nothing applied is worse than no test. The checks each mutant must break are declared HERE, derived from the mechanism before
// any run, and compared EXACTLY: failing more or fewer checks is a MISMATCH to investigate, never a pass.
//
// Five ways the probe is exercised:
//   selftest     `--self-test`: the observer against a local fixture whose sources misbehave on purpose (13 checks over 4 loads; load 4
//                is load 3's page with the service worker blocked, which is what PROBE_SW=block asks of the live page).
//   nodata       main() against a data: page that never asks for standings (1 load, 400 ms): the "saw nothing" exit guard, the
//                matcher check that ties the two regexes to the URLs src/legacy/field.js builds, and what a run with no PROBE_UA says
//                about the user agent (K6: the browser's own, not asserted).
//   nodata-ua    the same with PROBE_UA set: the user agent reaches the browser (the load line and the invariants line say so), and a
//                pass whose user agent did not apply aborts instead of printing a result.
//   nodata-ua-empty the same with PROBE_UA set to the empty string: refused before any browser starts (K7). An empty value is neither
//                "unset" nor a user agent, and read as unset it would print "applied in every load" over a load that applied nothing.
//   nodata-block the same with PROBE_SW=block: main() passes the mode through (that the browser then really blocks is the self-test's
//                load 4, because a data: page makes no requests for a worker to answer).
// A mutant takes one edit (find/repl) or several (edits: [[find, repl], ...]); EVERY anchor must be unique and applied.
// Since 2026-12-03g a mutant may instead (or also) break the APP SOURCE the probe's matcher check reads: app: [[find, repl], ...] is applied to
// a copy of src/legacy/field.js, handed to the probe as PROBE_APP_SOURCE, under the same rule (every anchor unique in field.js and applied,
// and the copy must still parse). The probe's header claims "a page that goes back to site.api.espn.com stops this probe before a browser
// opens"; only a mutation of the app can show that, because a mutation of the probe cannot make the app go back.
//
// NOT mutated, stated here so the gap is not inferred away: summarize()'s closing throw for a source it has no reader for (unreachable: the probe
// has two sources and both have one); and main()'s own call `checkInvariants(recs, { sw: swMode, ua })`. Its ua half is
// covered (N6, N7). Its sw half is not: the guarded condition (a worker answering a blocked pass) can only occur when the browser option is
// ignored, and a data: page makes no requests for a worker to answer. What IS proven for block mode is (a) the observer really blocks
// (C11, M16), (b) the invariant function flags a worker answer (C12, M17), (c) main() passes PROBE_SW on to the observer (K5, N9).
// Coverage is printed in the last line (Rule 91): mutants run, anchors unique and applied, behaved as declared.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const OUT = process.env.OUT || null;
const PROBE = path.join(REPO, 'scripts', 'standings-source-probe.mjs');
const SRC = fs.readFileSync(PROBE, 'utf8');

const C = {
  C1: 'load 1: exactly one request, to espn',
  C2: 'load 1: espn 200, 30 teams, 82 games played by the first team',
  C3: 'load 1: no field error recorded',
  C4: 'load 2: espn 500, relay failed with a failure text',
  C5: "load 1: the espn answer's response headers were recorded (access-control-allow-origin and content-type, which the fixture sends)",
  C6: "load 2: the chain's last line was read back from the page",
  C7: 'load 3: espn 200 with the offline body reads as 0 teams and its keys, relay 200 with 30 teams',
  C8: 'load 3: the espn answer is reported as from the service worker and the page as controlled; loads 1 and 2 as neither',
  C9: 'load 3: no field error recorded',
  C10: 'every load recorded its main-frame navigation',
  C11: 'load 4 (worker blocked): the espn answer came from the network, not a worker, and the page was not controlled',
  C12: 'the block invariant: clean for load 4, one violation for load 3 (a worker answered it)',
  C13: 'the UA invariant: a mismatch is reported once, and the page reports a user agent string',
};
const K = {
  K1: 'exit code is 1 when the first source (espn) was seen in no load',
  K2: 'the coverage line says espn was seen in 0 of 1 loads',
  K3: 'the matcher check printed one line per source, each matching the app URL',
  K4: 'PROBE_UA reached the browser: the load line shows it and the invariants line says it was applied',
  K5: 'PROBE_SW=block reached the observer: the load line says mode=block and the invariants line says no worker answered',
  K6: 'no PROBE_UA: the browser line says (browser default) and the invariants line says the user agent was not asserted',
  K7: 'PROBE_UA set but empty: refused before any browser starts (exit 2, the message, no load line)',
};
const KSET = { nodata: ['K1', 'K2', 'K3', 'K6'], 'nodata-ua': ['K1', 'K2', 'K3', 'K4'], 'nodata-ua-empty': ['K7'], 'nodata-block': ['K1', 'K2', 'K3', 'K5'] };
const KENV = { nodata: {}, 'nodata-ua': { PROBE_UA: 'ProbeUA/1.0' }, 'nodata-ua-empty': { PROBE_UA: '' }, 'nodata-block': { PROBE_SW: 'block' } };

// Production regex lines (as written in the probe; String.raw keeps the backslashes).
const ESPN_RE = String.raw`/^https:\/\/field-relay-nba\.jeffunglesbee\.workers\.dev\/espn-standings\/basketball\/nba\/standings\?/ },`;
const ESPN_RE_BAD = String.raw`/^https:\/\/field-relay-nba\.jeffunglesbee\.workers\.org\/espn-standings\/basketball\/nba\/standings\?/ },`;
// The matcher the probe carried until 2026-12-03g (ESPN direct), restored by N21.
const ESPN_RE_OLD = String.raw`/^https:\/\/site\.api\.espn\.com\/apis\/v2\/sports\/basketball\/nba\/standings\?/ },`;
const RELAY_RE = String.raw`standings\/standings_v2\.json/ },`;
const RELAY_RE_BAD = String.raw`standings\/standings_v3\.json/ },`;

// Declared sets, from the mechanism:
//  status/failure/outcome: only load 2 has a non-200 espn and a failed relay, so only C4 reads them.
//  espn teams / firstGp: only load 1 asserts 30 teams and 82 games (load 3 asserts teams 0 and is unaffected by a constant 0).
//  relay teams: only load 3 asserts 30. response headers: only C5 (load 1's espn answer) reads them.
//  field-error readback returning []: only load 2 expects an entry (loads 1 and 3 expect none).
//  a matcher that matches nothing: the checks that read that source's requests fail; checks about OTHER sources keep passing.
//    espn: C1 (one request), C2, C4 (espn 500), C7, C8 (the sw answer), and now C11 (load 4's espn answer) and C12 (load 3's espn
//    answer is the one the block invariant must flag).  relay: C4 (relay failed), C7 (relay 30).  C5 reads the espn request too, so M13 fails it.
//  the service-worker flag: C8 reads load 3's fromServiceWorker, and so does C12's second clause (load 3 must yield one violation),
//    so recording it as false fails both. C11 wants load 4's flag to be false, so that mutation leaves C11 passing.
//  serviceWorkers ignored (M16): load 4 behaves like load 3, a worker answers, so C11 (not from a worker, not controlled) and C12's
//    first clause (clean for load 4) fail; the label still says block, which is why the invariant reads the network records instead.
//  the block invariant neutralised (M17): only C12's second clause can see it (it needs one violation from load 3).
//  the UA invariant neutralised (M18) or the UA not read back (M19): C13 only (the typeof clause catches M19 even though a null
//    still differs from 'not-the-ua').
//  the scenario override removed (M20): load 4 is served the page for scenario 1 (hit 4 of 3 scenarios), so the espn answer is the
//    30-team body rather than the offline body: C11's body-keys clause fails, nothing else reads it.
//  main() wiring, in a data: page that asks for nothing:
//    UA ignored by main (N6): the page reports the default UA, the invariant throws, so no result is printed: exit 2 (K1), no coverage
//      line (K2), no invariants line (K4); the matcher lines came first (K3 holds).
//    UA ignored AND the abort removed (N7): the run goes on and prints "ua=applied in every load" over a load line showing the default
//      UA. Exit and coverage are normal, so only K4 (the load line must show the requested UA) can see it. That is the case the
//      abort exists for; a single mutation cannot reach it.
//    block not passed on by main (N9): the load line says mode=allow, so K5 only.
//  Added 2026-12-03 for the Rule 99 ratchet (the probe's four absence-collapse sites, fixed by code; derived here BEFORE the run):
//    a matcher check that throws (N2-N4) now also costs K6: the run stops before the invariants line it reads.
//    the fixture's own worker setup failing (M21: register() pointed at a path the fixture answers 404): the page records the failure
//      in _fieldErrors and goes on, so load 3 has no worker answer (C8: not from a worker, not controlled), one field error where C9
//      wants none (C9), and no worker answer for the block invariant to flag (C12's second clause). C7 holds (the fixture answers the
//      same 200 offline body with or without a worker), C10 holds (one navigation), load 4 is unchanged (register hangs under block).
//    the same failure with the record replaced by the old swallow (M22): C9 does NOT fire, because the failure is invisible - which is
//      what the old line did. C8 and C12 fail exactly as in M21. M21 against M22 attributes C9 to the recording.
//    PROBE_UA set but empty (N10, control): refused, so K7 holds. Refusal removed (N11): ua is '' (not undefined), the browser gets no
//      user agent, the invariant is skipped because '' is falsy, and the run prints "applied in every load" over a load that applied
//      nothing; exit is 1 (espn unseen) and no message, so K7 fails.
//    the invariants line's conditional inverted (N12 with no UA: prints "applied in every load" - K6; N13 with a UA: prints "browser
//      default, not asserted" - K4). The browser line's default text changed (N14): K6's first clause.
//  Added 2026-12-03g (the first source is now the relay's /espn-standings route, not site.api.espn.com; derived here BEFORE any run of
//  the new rows, from the mechanism: checkMatchers() runs first in main(), before the browser launches, and throws, so nothing after it
//  prints and exit is 2 rather than 1):
//    The espn matcher line is different text; ESPN_RE and ESPN_RE_BAD above are re-derived from it (the harness aborts if the anchor is not
//      unique). N2 keeps its declared set: a wrong host in that matcher stops main() at the matcher check (exit 2): K1, K2, K3, K6.
//    N15-N17 break how the PROBE derives the first source's URL from field.js. Each stops the run at the matcher check, so the same four
//      checks fail and the message is what tells them apart. N15: the host prefix is dropped, the URL has no host, "espn does not match
//      /espn-standings/...". N16: the _MLB_RELAY constant is not found, "cannot find _MLB_RELAY". N17: the route template is not found,
//      "cannot find the first source (the relay /espn-standings route)".
//    N18-N20 break the APP, with the probe untouched (the app: edits above). N18: the first source goes back to a site.api.espn.com literal,
//      so the probe finds no route template: "cannot find the first source" (the regression the probe's header claims it stops before a
//      browser opens). N19: _MLB_RELAY names another host, "espn does not match https://relay-mutant.example/espn-standings/...". N20: the
//      route names another league (basketball/wnba), "espn does not match .../espn-standings/basketball/wnba/...": the matcher ties the league.
//    N21 restores the matcher this probe carried before the change (site.api.espn.com), which is what the CC-CMD (docs/CC-CMD-2026-12-03-
//      chrome-audit-espn-denial.md, Task 1) asks the record to show going red: the app asks the relay route, the old matcher does not match
//      it, "espn does not match https://field-relay-nba.jeffunglesbee.workers.dev/espn-standings/...". N2 is the same stop with a typo'd host.
//    Same K set for all seven, K1, K2, K3, K6, because nothing after the matcher check runs. The N0 control (the committed app and probe) is the
//      row that shows the checks pass when nothing is broken.
//    NOT mutated, stated here: the app's query string (the matcher ends at the "?" and A752 pins the query), and that a real browser on a
//      runner asks the relay route at all: that is what the probe's runner passes show ("espn" seen in each load), not this harness.
const MUT = [
  { id: 'M0', mode: 'selftest', what: 'control: the probe as committed', find: null, expect: [] },
  { id: 'M1', mode: 'selftest', what: 'the status is always 200', find: 'r.status = res.status();', repl: 'r.status = 200;', expect: ['C4'] },
  { id: 'M2', mode: 'selftest', what: 'the failure text is dropped', find: 'r.failure = req.failure()?.errorText ?? null;', repl: 'r.failure = null;', expect: ['C4'] },
  { id: 'M3', mode: 'selftest', what: 'a failed request is recorded as a response', find: "r.outcome = 'failed';", repl: "r.outcome = 'response';", expect: ['C4'] },
  { id: 'M4', mode: 'selftest', what: 'the espn team count is always 0', find: 'teams: entries.length, children:', repl: 'teams: 0, children:', expect: ['C2'] },
  { id: 'M5', mode: 'selftest', what: 'the espn games played is dropped', find: 'firstGp: w != null && l != null ? w + l : null,', repl: 'firstGp: null,', expect: ['C2'] },
  { id: 'M6', mode: 'selftest', what: 'the relay team count is always 0', find: 'teams += (d.league?.[c]?.teams || []).length;', repl: 'teams += 0;', expect: ['C7'] },
  { id: 'M8', mode: 'selftest', what: 'no response header is recorded', find: 'HEADERS_KEPT.forEach((k) => { if (h[k] != null) r.headers[k] = h[k]; });', repl: 'HEADERS_KEPT.forEach((k) => { });', expect: ['C5'] },
  { id: 'M9', mode: 'selftest', what: "the page's _fieldErrors always reads back empty", find: '(window._fieldErrors || []).map((e) =>', repl: '([]).map((e) =>', expect: ['C6'] },
  { id: 'M10', mode: 'selftest', what: 'main-frame navigations are not recorded', find: 'if (f === page.mainFrame()) rec.navigations.push(', repl: 'if (false) rec.navigations.push(', expect: ['C10'] },
  { id: 'M11', mode: 'selftest', what: 'a service-worker answer is reported as a network answer', find: 'r.fromServiceWorker = res.fromServiceWorker();', repl: 'r.fromServiceWorker = false;', expect: ['C8', 'C12'] },
  { id: 'M12', mode: 'selftest', what: 'the page is always reported as not controlled by a service worker', find: 'rec.swControlled = await page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));', repl: 'rec.swControlled = await page.evaluate(() => false);', expect: ['C8'] },
  { id: 'M13', mode: 'selftest', what: "the espn matcher matches nothing (the first source of the chain is never seen)", find: 're: new RegExp(`^${o}/espn/standings', repl: 're: new RegExp(`^${o}/NOPE/standings', expect: ['C1', 'C2', 'C4', 'C5', 'C7', 'C8', 'C11', 'C12'] },
  { id: 'M14', mode: 'selftest', what: 'the relay matcher matches nothing (a non-first source is invisible)', find: 're: new RegExp(`^${o}/relay/liveData', repl: 're: new RegExp(`^${o}/NOPE/liveData', expect: ['C4', 'C7'] },
  { id: 'M16', mode: 'selftest', what: 'the serviceWorkers option is ignored (a blocked pass would run with workers allowed)', find: "serviceWorkers: opts.sw || 'allow',", repl: "serviceWorkers: 'allow',", expect: ['C11', 'C12'] },
  { id: 'M17', mode: 'selftest', what: 'the block invariant never reports a violation', find: 'if (q.fromServiceWorker === true) v.push(', repl: 'if (false) v.push(', expect: ['C12'] },
  { id: 'M18', mode: 'selftest', what: 'the UA invariant never reports a violation', find: 'if (r.userAgent !== expected.ua) v.push(', repl: 'if (false) v.push(', expect: ['C13'] },
  { id: 'M19', mode: 'selftest', what: 'the page user agent is not read back', find: 'rec.userAgent = await page.evaluate(() => navigator.userAgent);', repl: 'rec.userAgent = null;', expect: ['C13'] },
  { id: 'M20', mode: 'selftest', what: "the fixture's scenario override is removed (load 4 is no longer load 3's page)", find: "res.end(page(Number(u.searchParams.get('scenario')) || (((pageHits - 1) % 3) + 1)));", repl: 'res.end(page(((pageHits - 1) % 3) + 1));', expect: ['C11'] },
  { id: 'M21', mode: 'selftest', what: "the fixture's own worker setup fails (register() points at a path the fixture answers 404): the page must record it", find: ".register('/sw.js')", repl: ".register('/sw-missing.js')", expect: ['C8', 'C9', 'C12'] },
  { id: 'M22', mode: 'selftest', what: 'the same failure with the record replaced by a swallow (a handler that returns nothing, as the line did before): invisible, so C9 stays green',
    edits: [[".register('/sw.js')", ".register('/sw-missing.js')"], ["controlled().catch((e) => window._fieldErrors.push({ fn: 'fixture:sw-control', err: String(e), ts: Date.now() }))", 'controlled().catch(() => undefined)']], expect: ['C8', 'C12'] },
  { id: 'M23', mode: 'selftest', what: "content-type is dropped from the kept header list (its recording cannot be seen)", find: "'access-control-allow-origin', 'content-type', 'x-relay-error',", repl: "'access-control-allow-origin', 'x-relay-error',", expect: ['C5'] },
  { id: 'M24', mode: 'selftest', what: "access-control-allow-origin is dropped from the kept header list", find: "['access-control-allow-origin', 'content-type', 'x-relay-error',", repl: "['content-type', 'x-relay-error',", expect: ['C5'] },
  { id: 'N0', mode: 'nodata', what: 'control: main() on a page that never asks for standings', find: null, expect: [] },
  { id: 'N1', mode: 'nodata', what: 'the "saw nothing" guard is removed (exit 0 whatever was seen)', find: "process.exitCode = seen('espn') === 0 ? 1 : 0;", repl: 'process.exitCode = 0;', expect: ['K1'] },
  { id: 'N2', mode: 'nodata', what: 'the espn production matcher is wrong (the host)', find: ESPN_RE, repl: ESPN_RE_BAD, expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: espn does not match/ },
  { id: 'N3', mode: 'nodata', what: 'the relay production matcher is wrong (the file name)', find: RELAY_RE, repl: RELAY_RE_BAD, expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: relay does not match/ },
  { id: 'N5', mode: 'nodata-ua', what: 'control: main() with PROBE_UA set', find: null, expect: [] },
  { id: 'N6', mode: 'nodata-ua', what: 'main() does not pass PROBE_UA to the browser (the invariant must stop the run)', find: '{ sw: swMode, userAgent: ua }', repl: '{ sw: swMode, userAgent: undefined }', expect: ['K1', 'K2', 'K4'], stderr: /invariant violated, this result must not be read: load 1: PROBE_UA not applied/ },
  { id: 'N7', mode: 'nodata-ua', what: 'main() does not pass PROBE_UA AND the abort is removed (the run would print a false "applied")',
    edits: [['{ sw: swMode, userAgent: ua }', '{ sw: swMode, userAgent: undefined }'], ['if (violations.length) throw new Error(', 'if (false) throw new Error(']], expect: ['K4'] },
  { id: 'N8', mode: 'nodata-block', what: 'control: main() with PROBE_SW=block', find: null, expect: [] },
  { id: 'N9', mode: 'nodata-block', what: 'main() does not pass PROBE_SW on to the observer', find: '{ sw: swMode, userAgent: ua }', repl: "{ sw: 'allow', userAgent: ua }", expect: ['K5'] },
  { id: 'N10', mode: 'nodata-ua-empty', what: 'control: main() with PROBE_UA set to the empty string (refused)', find: null, expect: [] },
  { id: 'N11', mode: 'nodata-ua-empty', what: 'the empty-PROBE_UA refusal is removed (the run goes on and prints "applied in every load" with nothing applied)', find: "if (ua !== undefined && ua.trim() === '') throw new Error(", repl: 'if (false) throw new Error(', expect: ['K7'] },
  { id: 'N12', mode: 'nodata', what: 'the invariants line\'s user-agent conditional is inverted (no PROBE_UA, yet it says "applied in every load")', find: "${ua === undefined ? '(browser default, not asserted)' : 'applied in every load'}", repl: "${ua !== undefined ? '(browser default, not asserted)' : 'applied in every load'}", expect: ['K6'] },
  { id: 'N13', mode: 'nodata-ua', what: 'the same inversion with PROBE_UA set (it says "browser default, not asserted" over an applied user agent)', find: "${ua === undefined ? '(browser default, not asserted)' : 'applied in every load'}", repl: "${ua !== undefined ? '(browser default, not asserted)' : 'applied in every load'}", expect: ['K4'] },
  { id: 'N14', mode: 'nodata', what: "the browser line's text for no PROBE_UA is changed", find: "ua=${ua ?? '(browser default)'}", repl: "ua=${ua ?? '(none)'}", expect: ['K6'] },
  // 2026-12-03g: the first source is the relay's /espn-standings route. Every row below stops the run at the matcher check (see the declared paragraph).
  { id: 'N21', mode: 'nodata', what: "the probe's espn matcher is restored to the old direct site.api.espn.com one (the app asks the relay route)", find: ESPN_RE, repl: ESPN_RE_OLD, expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: espn does not match https:\/\/field-relay-nba\.jeffunglesbee\.workers\.dev\/espn-standings\// },
  { id: 'N15', mode: 'nodata', what: "the probe drops the host prefix from the first source's URL (the URL it derives has no host)", find: 'espn: mlbRelay + need(', repl: 'espn: need(', expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: espn does not match \/espn-standings\/basketball/ },
  { id: 'N16', mode: 'nodata', what: 'the probe cannot find the _MLB_RELAY constant in field.js', find: "^const _MLB_RELAY = '", repl: "^const _MLB_RELAYX = '", expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: cannot find _MLB_RELAY in src\/legacy\/field\.js/ },
  { id: 'N17', mode: 'nodata', what: "the probe cannot find the first source's route template in field.js", find: '\\$\\{_MLB_RELAY\\}(\\/espn-standings\\/', repl: '\\$\\{_MLB_RELAY\\}(\\/espn-standingz\\/', expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: cannot find the first source \(the relay \/espn-standings route\) in src\/legacy\/field\.js/ },
  { id: 'N18', mode: 'nodata', what: 'the APP goes back to a direct site.api.espn.com literal for its first source (the probe must stop before a browser opens)', app: [["`${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100&seasontype=2`", "'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?limit=100&seasontype=2'"]], expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: cannot find the first source \(the relay \/espn-standings route\) in src\/legacy\/field\.js/ },
  { id: 'N19', mode: 'nodata', what: 'the APP names another host in _MLB_RELAY (the first source is no longer on the relay the matcher expects)', app: [["const _MLB_RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev'", "const _MLB_RELAY = 'https://relay-mutant.example'"]], expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: espn does not match https:\/\/relay-mutant\.example\/espn-standings\// },
  { id: 'N20', mode: 'nodata', what: 'the APP asks the relay route for another league (basketball/wnba)', app: [['${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100&seasontype=2', '${_MLB_RELAY}/espn-standings/basketball/wnba/standings?limit=100&seasontype=2']], expect: ['K1', 'K2', 'K3', 'K6'], stderr: /matcher check: espn does not match https:\/\/field-relay-nba\.jeffunglesbee\.workers\.dev\/espn-standings\/basketball\/wnba\// },
];

// Inside node_modules (gitignored) so the mutants' bare `import '@playwright/test'` resolves by walking up to the repo's node_modules.
const cache = path.join(REPO, 'node_modules', '.cache');
fs.mkdirSync(cache, { recursive: true });
const tmp = fs.mkdtempSync(path.join(cache, 'standings-probe-mutants-'));
const env = { ...process.env };

function run(file, args, extra) {
  const r = spawnSync(process.execPath, [file, ...args], { cwd: REPO, encoding: 'utf8', timeout: 240000, env: { ...env, ...extra } });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

const rows = [];
let anchorsOk = 0, anchorsNeeded = 0;
const editsOf = (m) => m.edits || (m.find == null ? [] : [[m.find, m.repl]]);
const appEditsOf = (m) => m.app || [];
const APP_SRC = fs.readFileSync(path.join(REPO, 'src', 'legacy', 'field.js'), 'utf8');
// Applies [[find, repl], ...] to `text`; ABORTS unless every anchor occurs exactly once and the replacement changed the text.
function applyEdits(id, what, text, edits) {
  for (const [find, repl] of edits) {
    anchorsNeeded++;
    const n = text.split(find).length - 1;
    if (n !== 1) { console.error(`ABORT ${id}: anchor occurs ${n} times in ${what} (must be exactly 1): ${JSON.stringify(find.slice(0, 90))}`); process.exit(3); }
    const next = text.replace(find, () => repl);
    if (next === text) { console.error(`ABORT ${id}: the replacement did not change ${what}`); process.exit(3); }
    text = next;
    anchorsOk++;
  }
  return text;
}
for (const m of MUT) {
  const text = applyEdits(m.id, 'the probe', SRC, editsOf(m));
  const file = path.join(tmp, `${m.id}.mjs`);
  fs.writeFileSync(file, text);
  const syn = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (syn.status !== 0) { console.error(`ABORT ${m.id}: the mutant does not parse:\n${syn.stderr}`); process.exit(3); }
  // An app-side mutant: the probe is untouched and reads a broken COPY of src/legacy/field.js through PROBE_APP_SOURCE.
  let appEnv = {};
  if (appEditsOf(m).length) {
    const appFile = path.join(tmp, `${m.id}.field.js`);
    fs.writeFileSync(appFile, applyEdits(m.id, 'src/legacy/field.js', APP_SRC, appEditsOf(m)));
    const syn2 = spawnSync(process.execPath, ['--check', appFile], { encoding: 'utf8' });
    if (syn2.status !== 0) { console.error(`ABORT ${m.id}: the app copy does not parse:\n${syn2.stderr}`); process.exit(3); }
    appEnv = { PROBE_APP_SOURCE: appFile };
  }

  let failing = [], note = '';
  if (m.mode === 'selftest') {
    const r = run(file, ['--self-test'], {});
    const names = Object.entries(C);
    const lines = [...r.out.matchAll(/^(PASS|FAIL)  (.*)$/gm)].map((x) => [x[1], x[2]]);
    const cov = r.out.match(/coverage: self-test ran (\d+) checks over 4 fixture loads; (\d+) passed, (\d+) failed/);
    if (lines.length !== names.length || !cov || Number(cov[1]) !== names.length) { failing = [`(self-test did not run all ${names.length} checks)`]; note = r.out.slice(-300); }
    else failing = names.filter(([, name]) => (lines.find((l) => l[1] === name) || ['FAIL'])[0] === 'FAIL').map(([id]) => id);
  } else {
    const r = run(file, [], { PROBE_TARGET_URL: 'data:text/html,<title>x</title>', PROBE_LOADS: '1', PROBE_WAIT_MS: '400', ...KENV[m.mode], ...appEnv });
    const ok = {
      K1: r.code === 1,
      K2: /first source \(espn\) seen in 0 of 1/.test(r.out),
      K3: ['espn', 'relay'].every((id) => new RegExp(`matcher check: ${id} matches https://`).test(r.out)),
      K4: /\| ua=ProbeUA\/1\.0 \|/.test(r.out) && /invariants: sw=allow \(not asserted\); ua=applied in every load/.test(r.out),
      K5: /sw=\w+ mode=block \|/.test(r.out) && /invariants: sw=block \(no answer came from a service worker\)/.test(r.out),
      K6: /loads=1 waitMs=400 sw=allow ua=\(browser default\)/.test(r.out) && /invariants: sw=allow \(not asserted\); ua=\(browser default, not asserted\)/.test(r.out),
      K7: r.code === 2 && /PROBE_UA is set but empty/.test(r.out) && !/^load 1 \|/m.test(r.out),
    };
    failing = KSET[m.mode].filter((k) => !ok[k]);
    if (m.stderr && !m.stderr.test(r.out)) { failing.push('(expected message missing)'); note = r.out.slice(-300); }
  }
  const exp = [...m.expect].sort(), got = [...failing].sort();
  rows.push({ id: m.id, mode: m.mode, what: m.what, declared: exp, observed: got, verdict: JSON.stringify(exp) === JSON.stringify(got) ? 'AS-DECLARED' : 'MISMATCH', note });
}
fs.rmSync(tmp, { recursive: true, force: true });

console.log('mutation proof for scripts/standings-source-probe.mjs');
for (const r of rows) {
  console.log(`${r.id.padEnd(3)} ${r.verdict.padEnd(11)} [${r.mode}] ${r.what}`);
  console.log(`      declared: [${r.declared.join(', ')}]`);
  console.log(`      observed: [${r.observed.join(', ')}]${r.note ? `\n      note: ${r.note.replace(/\n/g, ' | ')}` : ''}`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
const controls = MUT.filter((m) => editsOf(m).length === 0 && appEditsOf(m).length === 0).length;
console.log(`\ncoverage: ${rows.length} of ${MUT.length} runs (${MUT.length - controls} mutants, ${controls} controls); anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} (the ${controls} controls have none); ${rows.length - bad.length} of ${rows.length} behaved exactly as declared`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ rows, anchorsOk, anchorsNeeded }, null, 2));
process.exitCode = bad.length ? 1 : 0;
