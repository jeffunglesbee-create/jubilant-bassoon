# CC-CMD 2026-12-04: Client defects that Layer 3's per-URL attribution found (OpenF1 sessions, `/fd/matches`, the observation windows)

**Status:** OPEN. Filed 2026-12-04 from `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` Task 5 (F03 and F10 now name every non-2xx response by URL). Nothing in Sections 1 to 3 is built; each task has its unblock criterion and its done artifact. Four other defects the same probes found are filed on the CC-CMDs that already cover their code (BUILD-ON-A), listed in Section 4, and each of those carries a `KNOWN_RESPONSES` entry in `field_browser.test.js` whose `ref` is this file or that CC-CMD.

**Scope:** `jubilant-bassoon`: `src/legacy/field.js` (index.html follows through `scripts/sync-source.mjs`), `field_browser.test.js`, `scripts/layer3-live-probe.mjs`. Out of scope: the relay (a relay change found here is a Rule 60 fix in `field-relay-nba`, deployed first, Rule 70), `wrangler.jsonc`, the Layer 1 and Layer 2 work (their CC-CMD).

**Existing CC-CMDs searched by content before filing (BUILD-ON-A, 2026-12-04):** `grep -rli openf1 docs/` finds no CC-CMD (two outbox notes and the Rule 99 baseline); `grep -rl "fdPrefetchSoccerLive\|/fd/matches" docs/` finds `CC-CMD-2026-07-13-queue-deadcode-and-ambiguous.md` and the typed-result notes, which are about `fdPrefetchSoccerLive`'s error telemetry and say nothing about a failing request. No Status, hold or VOID line in either bears on this work.

## 1. OpenF1: the F1 live engine's gate cannot open (`openf1-sessions-comma-query`)

**Measured 2026-12-04.** Method: `scripts/layer3-live-probe.mjs --probe requests` in `layer-suites-probe.yml` on a runner, no browser, one request per 1.1 s. Run 47245634589, artifact `outbox/layer3-requests-probe-2026-12-04-47245634589-1.json`, which prints `coverage: 18 of 18 direct requests answered … 0 refused`. The first four rows were also read in run 47244149848. Conditions: a day with no F1 session running (about 01:45Z).

| request (`https://api.openf1.org/v1/sessions?…`) | answer |
|---|---|
| `date_start>=2026-12-04&session_type=Race,Qualifying,Sprint` (what the page sends) | 404 `{"detail":"No results found."}` |
| `date_start>=2026-01-01&session_type=Race,Qualifying,Sprint` (a window that holds sessions) | 404, the same body |
| `date_start>=2026-01-01&session_type=Race` | 200, 65 rows |
| `date_start>=2026-12-04&session_type=Race&session_type=Qualifying&session_type=Sprint` (key repeated) | 200, 70 rows, ascending by `date_start`, first `2026-12-05T14:00:00+00:00` (Qualifying, Yas Marina Circuit), last `2027-12-12T10:00:00+00:00` |
| `session_key=latest` | 200, 1 row: session 11428, Race, Lusail, `2026-11-29T16:00:00+00:00` to `18:00:00+00:00` |
| `date_start>=2026-12-20&date_start<=2026-12-31&session_type=Race` (a window with nothing in it) | 404, `{"detail":"No results found."}` |

Two defects, each enough on its own to keep the gate shut:

1. **A comma-joined `session_type` matches nothing.** The vendor answers 404 whatever the date (`field.js:20267`). The body is an object, so `!sessions?.length` (20269) is true and the failure is silent: no error, no log, the engine just never starts. `startOpenF1Engine` (20292, called once at boot, 22422) returns at `if(!session.isLive) return;`.
2. **With a well-formed query the page still picks the wrong row.** `const s=sessions[sessions.length-1]` (20270) takes the LAST element of a list that is ascending, which is the last session of the schedule (2027-12-12 today), so `isLive` (start minus 30 min to end plus 30 min) is false for every session this season.

Also read, not changed (Rule 69): the 5-minute negative cache (`expiry: Date.now()+300000`, 20269) never serves, because its guard is `if(_openF1SessionCache.key&&…)` (20264) and a negative entry has `key:null`; so every call re-fetches. `fetchOpenF1CurrentSession` has two callers by grep (20284 `pollOpenF1`, 20294 `startOpenF1Engine`) and `startOpenF1Engine` has one (22422), yet the attribution probe sees 2 OpenF1 requests per F03 load (6 of 6 loads in each of two runs) and 1 or 2 per F10 load: **why two is not explained.**

**A live window exists now.** The first row from today is Qualifying on 2026-12-05 at 14:00Z. The artifact keeps only the first and last rows of the list, so the time of the next session after it is not recorded here.

**Fix design (not built).** Ask `GET /sessions?session_key=latest`, take `[0]`, compute `isLive` from its own `date_start` and `date_end` with the existing 30-minute margins, and keep only the types the old query named. `latest` answers 200 on a non-session day (measured above), so the page makes no console 404 on any day. A bounded date window would reproduce the empty-result 404 (measured above) and turn Layer 3 red on every day without a session. Put the choice in a pure function `pickOpenF1Session(rows, nowMs)` with unit rows copied from the artifact, and mutate it (Rule 90).

**Not measured, measure before building:** what `latest` answers while a session is running, and in the 30 minutes before one starts. If it returns only sessions that have started, the old rule's 30-minute lead-in is lost; say so in the commit.

**Owner gate.** The fix opens a path that has not run in production: the engine polls `position` and `race_control` every 4 s per open page for the length of a session (`20297`–`20300`), writes `window._openF1LiveData` and dispatches `field:lead_change`. Its consumers have not been read for this CC-CMD. Recommendation: build the picker and measure `latest` on a runner during Qualifying on 2026-12-05 without deploying; deploy after one clean live run on a runner against the built page.

**Table entry.** `openf1-sessions-comma-query` (404, host `api.openf1.org`, path `/v1/sessions`, stale when a 2xx arrives at that path). It must be deleted in the fix commit, and the suite fails by itself as soon as the fixed page makes a 2xx call there.

**Done condition.**
1. `outbox/openf1-live-measure-<date>.json`, from a runner during Qualifying on 2026-12-05, holds `session_key=latest` rows asked at 13:45Z and 14:30Z with fields `queriedAtUtc`, `session_type`, `date_start`, `date_end`, and prints `coverage: N of N queries answered`.
2. Unit rows from that artifact pass, and each mutant of `pickOpenF1Session` (last-row pick, no end margin, wrong type filter, start margin dropped) is CAUGHT; the table is in `outbox/`.
3. After the deploy, F03's output has no `known non-2xx: openf1-sessions-comma-query` line and no stale failure.
4. A runner DOM probe during a live session records `window._openF1LiveData.sessionKey` equal to that session's key.

## 2. `/fd/matches`: an intermittent `net::ERR_FAILED`, cause open

**Measured 2026-12-04.** Method: the DOM probe (`scripts/layer3-live-probe.mjs --probe dom`) records `request`, `response` and `requestfailed` for every URL matching `/fd/`, on a runner, in a fresh browser context per case, 7 viewports in each of two runs: 14 loads. Artifacts `outbox/layer3-dom-probe-2026-12-04.json` (run 47244149848) and `outbox/layer3-dom-probe-2026-12-04-47245634589-1.json` (run 47245634589). Time origin is the probe's `goto`, the same origin as `dataReadyMs`.

- 14 of 14 loads send `GET field-relay-nba…/fd/matches?competitions=PL,BL1&dateFrom=<today>&dateTo=<today>` 2991 to 2999 ms after `window._fieldDataReady` (1223 to 1432 ms), and a second identical request 28 to 199 ms later. One load (run 47244149848, L2) also sent one at 1631 ms, which got a 200 at 1653 ms. 29 requests in all.
- 8 of 14 loads had both requests end `net::ERR_FAILED`, 16 to 56 ms after being sent: 2 of 7 in run 47244149848 (L1, T2), 6 of 7 in run 47245634589 (every case but the first). 16 of 29 requests failed.
- 9 requests got a response, all 200, all in run 47244149848 (P3-dpr3, L2, D3, default-1280). 4 requests, the two of the first case in each run (P3-dpr1), recorded neither a response nor a failure.
- The rate is not constant. Loads of 7 whose `window._fieldErrors` holds `scores:fetch-fd-soccer` ("Failed to fetch"), read from the git history of the DOM-probe artifact, one value per probe commit in time order (2026-12-03 23:41Z to 2026-12-04 01:46Z): `d7703016` 0, `93f708ab` 0, `5e83744d` 6, `edddf790` 0, `6c3a0b3e` 6, `c352a207` 2, `e5b2b0f8` 2, `91535c6c` 6. The request trace exists from `edddf790` on and agrees with the field-error count in each of those five. The page version served per run was not recorded.
- Asked directly from a runner with the page's `Origin` header, the relay answered 3 of 3 times 200, `access-control-allow-origin: *`, body `{filters, resultSet, matches: []}` (probe D rows `relay-fd-matches-1` to `-3`, run 47245634589). That is the relay's answer to a runner. It does not say what Chromium received in a failing load.

**Premises tested, one command each (Rule 100):**

| premise | command | result |
|---|---|---|
| a preflight fails | read `fdFetch`, `field.js:14521` | `fetch(url, {signal})`: no headers, no body, a simple GET; no preflight exists |
| the service worker intercepts it | the six `isAPI` substrings of `sw.js` tested against the URL | none matches (printed `[]`); the fetch handler returns without `respondWith` |
| it depends on the viewport | outcome per case, run against run | D3, default-1280, P3-dpr3 and L2 got a 200 in the first run and failed in the second |
| a response the relay builds lacks CORS headers | read `relayFetch`, `field-relay-nba` `src/cache-helpers.js:29-66` (HEAD `f2bb2f9b`) | refuted for what the Worker builds: the network-error, upstream-error and success paths all spread `...CORS`, and a cache hit returns the stored copy of the success path. **Not covered:** a response Cloudflare builds itself (an edge error page) carries none of these headers, and this reading says nothing about one |
| the two requests are two call sites | `grep -n fdPrefetchSoccerLive` | two calls: `19285` inside `fetchESPNScores()` (every ESPN poll) and `22423` `setTimeout(…, 3000)`. The first request's offset (2991 to 2999 ms after ready, 14 of 14) fits the timer. Which call sent the second is **not shown** |

**Not refuted, no evidence either way:** a connection-level failure between the runner and the relay; variance in the relay's answer; Chromium behaviour. **Which tests see it:** F02 only. Its window is ready + 4000 ms (`field_browser.test.js:242`) and it collects `requestfailed` for hosts outside `SOFT_FAIL_DOMAINS`, which the relay is not. F02 has not been run on a runner since the table work, so what it does when `/fd` fails is **predicted** from the code (red), not measured. **Effect for a visitor:** `fdPrefetchSoccerLive` fills `fdLiveCache` and calls `applyFDLiveToCards()` only on success (`12312`–`12372`). Today the batch holds 0 matches for PL and BL1 (the `matches: []` above), so nothing visible is lost today; on a match day the football-data overlay is what a failure costs, and that is not measured.

**Task 2a (unblocked): measure the cause.** In the DOM probe attach `context.newCDPSession(page)`, enable `Network`, and for URLs matching `/fd/` record `requestWillBeSent` (`initiator.type` and the first five stack frames' `functionName` and `lineNumber`), `responseReceivedExtraInfo` (`statusCode` and headers: the relay's real answer even where the page cannot read it), `loadingFailed` (`errorText`, `blockedReason`, `corsErrorStatus`, `canceled`) and `responseReceived` (`fromServiceWorker`, `protocol`, `connectionReused`). Add F02 as a third attribution variant, run as written, 3 loads. The pure part (turning raw CDP events into one row per request) gets a self-test and a mutation table like the rest of the probe.
**Done:** the artifact has, for every failed `/fd/` request, `corsErrorStatus` or its absence, the `statusCode` of `responseReceivedExtraInfo` or its absence, `connectionReused`, and the call site that sent it; and F02's 3 outcomes with their failure lists.

**Task 2b (blocked on 2a): fix at the cause.** If the relay's answer is at fault, that is a relay CC-CMD, deployed first (Rule 70, Rule 60). If the page's request is, fix it here. No `.catch`, no exemption of the relay host in `SOFT_FAIL_DOMAINS`, no retry added to hide it (Rule 76).
**Done:** F02, run 5 times on a runner, passes 5 of 5 and its printed line shows `0 failed request(s)`.

## 3. F03, F04 and F10 stop watching where the page's 3-second timer fires

**Measured 2026-12-04.** Their waits: F02 `awaitReady(page, 4000)` (`field_browser.test.js:242`), F03 3000 (264), F04 2000 (276), F10 500 (400). The page sends its first `/fd/matches` 2991 to 2999 ms after ready (Section 2, 14 of 14 loads), so F03's window closes on the request itself and any outcome, 16 to 56 ms later for a failure, lands after it. In the 12 loads of F03 and F10 as written (probe C, runs 47244149848 and 47245634589, 6 each) **no response from `/fd/` was recorded.** F04 and F10 close earlier still. The three print PASS while the latest boot request is outside what they watch, and nothing in their output says so (Rule 91).

**Task 3 (unblocked, test-only):** `assertResponsesAccounted` prints its window: `responses: N recorded over data-ready + W ms …`, with `W` passed by each caller; F04 prints its own. The windows are not widened: widening buys time, and the point of Rule 91 is the printed denominator.
**Done:** the Layer 3 job log, read with `gh api …/jobs/<id>/logs`, contains `data-ready + 3000 ms` (F03), `+ 500 ms` (F10) and `+ 2000 ms` (F04); and the mutant that drops the window from the line is CAUGHT.

## 4. Filed on the CC-CMDs that already cover the code (BUILD-ON-A)

Each has a section appended 2026-12-04, containing the table entry's id (the suite's `ref-lacks-id` rule fails the table if a referenced file does not contain it).

| table id | what | filed in |
|---|---|---|
| `archive-upsets-no-route` | `loadUpsets()` asks `/archive/upsets` first; the relay has no such route (404). The owner's decision: build the route or remove the probe; recommendation: build | `docs/CC-CMD-2026-06-15-client-features-2.md` |
| `drama-backfill-non-soccer-404`, `drama-backfill-non-numeric-id-400` | the backfill sends every non-MLB row to the soccer summary path with the default slug `fifa.world`; 12 and 1 requests a load | `docs/CC-CMD-2026-07-02-drama-backfill-client.md` |
| `mls-stats-v1-matches-not-found` | the vendor path `/v1/matches` answers 404 "Endpoint Not Found"; the per-date schedule path answers 200 with team-named fields; the July 19 CC-CMD's remedy would silently match nothing as written | `docs/CC-CMD-2026-07-19-fix-mls-live-endpoint.md` |
| `datamuse-egress-502` | the relay's Datamuse egress is refused | `field-relay-nba:docs/CC-CMD-2026-12-03-datamuse-blocks-the-worker-egress.md` |

## 5. Suite findings, recorded and not touched (Rule 69)

1. `EXPECTED_CONSOLE_PATTERNS` (`field_browser.test.js:56`) still holds five blanket masks: `/404/i`, `/ERR_/i`, `/Failed to fetch/i`, `/NetworkError/i`, `/Load failed/i`. F03 and F10 are now compensated for responses of status 400 and over by URL; a failure with no response (the `/fd` case) is accounted for nowhere but F02.
2. `SOFT_FAIL_DOMAINS` (line 43) says `/mls/stats/` is "400 when no MLS data available". Measured 2026-12-04: the vendor answers 404 "Endpoint Not Found" for `/v1/matches` (probe D rows `mls-matches-as-relayed`, `mls-matches-bare`).
3. `field.js:36021`, the "N games FREE tonight" row, scrolls to `document.querySelector('.free-badge')?.closest('.game-card')`. The card code has two class names: a bare `free-badge` (`8591`, in the stream-row template) and `chip-free-badge` (`6059`, in `chipHTML`). **Nothing is established here, and a first reading of mine (that only `chip-free-badge` is emitted) was wrong: line 8591 emits the bare one.** The 7-viewport DOM probe of run 47245634589 found 0 of both classes and no row (`arb.freeText: null`, `chips.total: 0`, 26 cards) because the 2026-12-04 slate at about 01:45Z had no free stream, so the tap could not be exercised and whether a viewport exists where the row shows with no `.free-badge` in the DOM is open. STAGED: blocked by a slate with a free OTA or cable game. Unblocked when a DOM probe shows `arb.freeText` non-null. Verify: in `outbox/layer3-dom-probe-<date>.json`, every case with `arb.freeText` non-null has `freeBadgeEls['free-badge'] >= 1`; a case with the row and 0 is the defect, and only then is the selector changed (Rule 100).
4. An earlier F03 failure recorded a 429 with no URL (before attribution existed). None appears in the 12 attributed F03 and F10 loads or the 14 DOM loads. If it recurs the table's judge fails the test with `429 <url>`; nothing further to build.

## Probe block (run first; Rule 87.1)
```
git log --oneline -5
grep -n "session_type=Race,Qualifying,Sprint\|sessions\[sessions.length-1\]\|async function startOpenF1Engine\|startOpenF1Engine().catch" src/legacy/field.js
grep -n "fetchOpenF1CurrentSession" src/legacy/field.js                       # 3 lines: the definition and two callers
grep -n "fdPrefetchSoccerLive" src/legacy/field.js                            # definition 12312, calls 19285 and 22423
grep -n "awaitReady(page, \(4000\|3000\|2000\|500\))" field_browser.test.js
node -e 'const d=require("./outbox/layer3-requests-probe-2026-12-04-47245634589-1.json");for(const r of d.rows.filter(r=>/openf1|relay-fd/.test(r.id)))console.log(r.id,r.status,r.shape&&r.shape.listLength)'
```

## Tasks
1. **Section 1 measurement, then the picker.** Build `scripts/openf1-live-measure.mjs` (asks `session_key=latest` at run time, writes the rows with `queriedAtUtc`, prints coverage) and a workflow that runs it on a runner at 13:45Z and 14:30Z on 2026-12-05 (`schedule:` plus `workflow_dispatch`, artifacts named by date, run id and attempt, and the landing check from `layer-suites-probe.yml`). Then the picker and its mutants. Unblocked by: nothing (it is a measurement). The deploy waits for the owner gate above.
2. **Section 2a.** Unblocked now. 2b waits for 2a's artifact.
3. **Section 3.** Unblocked now.
4. **Section 5.3**: STAGED with its unblock criterion above; nothing to build until the probe shows the row without a target.

## Done condition (probe outputs, not "deployed")
`grep -c "openf1-sessions-comma-query" field_browser.test.js` prints 0 and F03's job log has no stale line (Section 1); the Section 2a artifact exists and names the cause; the Layer 3 log carries the three `data-ready + N ms` lines (Section 3); F02 passes 5 of 5 on a runner with `0 failed request(s)` (Section 2b).

## Not to do
No new mask in `EXPECTED_CONSOLE_PATTERNS` or `SOFT_FAIL_DOMAINS`. No `.catch` that hides the OpenF1 or `/fd` failure. No change to the engine's 4-second poll interval from this CC-CMD. No deploy of the OpenF1 fix before one clean live run on a runner. No relay change from here, and no `wrangler.jsonc` change.
