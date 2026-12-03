# CC session 2026-12-03 (part 5): the Desktop Chrome audit's `#1` — NBA standings read the relay's ESPN route

Date 2026-12-03 (UTC times below). Branch `main` throughout. Spec: `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md` (Tasks 1, 2 and 6 are this document; Task 3 did not run, its condition did not occur; Tasks 4 and 5 are the owner's). Parent session doc: `outbox/cc-session-2026-12-03-safari-audit.md`. `SW_VERSION` 2026-12-03f -> **g** (index.html and sw.js together). Smoke **1156 passed, 0 failed** before and after (A752 re-derived in place, no assertion added or removed).

## Result

`fetchNBAStandingsParsed` now asks ESPN's table through the relay (`${_MLB_RELAY}/espn-standings/basketball/nba/standings?limit=100&seasontype=2`), the route the page's NFL playoff seeds and standings dropdown already use, instead of `site.api.espn.com` from the browser. On the deployed build:

- **Eight of eight** Desktop Chrome audit attempts read `#1` `clean` (`"total": 13, "passed": 13, "failed": 0`, one attempt per job, table below). Before the change, 5 of the 9 attempts counted on the two previous builds were red.
- The standings source probe (two runs, four passes each, 36 loads of the live page) recorded `standings:nba-parsed` in **0 of 36** loads. The browser's own `HeadlessChrome/158.0.0.0` user agent with the service worker allowed, which is what the audit sees, recorded it in 0 of 18 loads; the same pass recorded it in 6 of 6 loads in each of the two runs before the change (47193080601, 47201738843). Both own-user-agent passes together: 0 of 24 loads, against 8 of 9 and 9 of 9 in those two runs. In 35 of the 36 loads the page's own request to the relay route answered **HTTP 200 with 30 teams** (first team Milwaukee Bucks, 23 games played, `season` "2026-27"); in 1 load the page made no standings request at all (see "Not shown").
- Both clauses of the CC-CMD's Done condition hold: the probe's four passes list no `standings:nba-parsed`, and 8 consecutive Chrome audit attempts read `#1` clean.

## HEAD progression (non-automated commits of this work)

| time (UTC) | commit | what |
|---|---|---|
| 22:36 | `88977b52` | fix: NBA standings read ESPN's table through the relay's `/espn-standings` route (field.js, index.html, sw.js `SW_VERSION`, smoke A752, its mutation harness and log) |
| 22:36 | `1d4ace9b` | ci: the standings probe follows the app (matcher, `appUrls`, workflow peeks) and its mutation record gains an app-side mechanism and seven rows |

Both pushed together at 22:35Z to `main` (the two commits were made locally as `75404b77` and `c515bd78`, then rebased onto two automated commits, `299ce657` and `cf5dc15e`, which touched only `CODE_MAP.json` and `FIELD-CURRENT-STATE.md`).

## Verified before the push (local, on the clean committed tree)

| check | artifact | result |
|---|---|---|
| smoke A752, re-derived: URL on the relay host, no season, `seasontype=2`, `limit=100`, and **no request to `site.api.espn.com`** in any case (E1 to E3) | `outbox/assertion-mutation-A752-2026-12-03.log` | 11 of 11 mutations as declared (X9 points the URL back at `site.api.espn.com`: E1, E2, E3 red; X10 builds it on `RELAY_BASE`: E1 red), anchors unique and applied 10 of 10 |
| the other three assertion harnesses, same shared file | A750, A751, A753 re-run | coverage lines identical to their committed logs (10 of 10, 9 of 9, 9 of 9) |
| the probe's matcher and its record | `outbox/standings-probe-mutation-2026-12-03.log` | 45 of 45 as declared (40 mutants, 5 controls), anchors unique and applied 42 of 42; the new rows N15 to N21 were declared in the harness before the run; the probe's self-test 13 of 13 |
| the deploy gate's own steps 4 to 26, from the workflow's `run:` text | local | 23 of 23 passed (includes the Rule 99 ratchet and the session-docs-indexed check) |
| `smoke-and-verify.yml` `smoke-static` steps 4 to 11 | local | 8 of 8 passed |
| pre-commit hook, both commits | | smoke, per-day invariants, units, ESLint, generated-artifact check: passed |

## Deploy

Deploy gate run **47219008329**, job 144655959629: `SW_VERSION synced to 2026-12-03g`, then at 22:37:59Z `Deployed 1d4ace9b… — live site confirmed serving 2026-12-03g (attempt 1)`.

## Runner verification (Task 2, executed in this session)

Everything below ran after 22:37:59Z. The push-triggered audit run 47219008021 is **not counted**: its D1 attempt 1 (result stamped 22:37:51Z) read `#1` red with `standings:nba-parsed`, its attempt 2 (22:38:11Z) clean, and its D3 attempt 1 (about 22:37:02Z) clean, so it straddles the deploy and its attempts cannot be attributed to a build. It does show the old build clean and red within a minute of each other.

**(a) Standings Source Probe**, observer self-test 13 of 13 on the runner each time, `matcher check: espn matches https://field-relay-nba.jeffunglesbee.workers.dev/espn-standings/basketball/nba/standings?limit=100&seasontype=2` in each pass.

| run (job) | pass | loads | first source seen in | `standings:nba-parsed` in |
|---|---|---|---|---|
| 47219505642 (144657712803) | 1: worker allowed, own UA (`HeadlessChrome/158.0.0.0`) | 6 | **5 of 6** | 0 of 6 |
| | 2: worker blocked, own UA | 3 | 3 of 3 | 0 of 3 |
| | 3: worker blocked, plain Chrome UA | 3 | 3 of 3 | 0 of 3 |
| | 4: worker allowed, plain Chrome UA | 3 | 3 of 3 | 0 of 3 |
| 47221243984 (144663759956), `loads=12` | 1: worker allowed, own UA | 12 | 12 of 12 | 0 of 12 |
| | 2, 3, 4 | 3 each | 3 of 3 each | 0 of 3 each |

Each request that was made answered 200 with 30 teams. The relay route's response headers in one load: `access-control-allow-origin: *`, `x-field-source: site.api.espn.com`, `cf-cache-status: HIT`, `age: 47`.

**(b) Desktop Chrome Viewport Audit**, four `workflow_dispatch` runs at 22:38Z, one attempt per job (no retry fired), every job `"total": 13, "passed": 13, "failed": 0`, `#1` `"pass": true, "actual": "clean"`, no `standings:nba-parsed` anywhere in any of the eight logs:

| run | D1 job | D3 job |
|---|---|---|
| 47219509905 | 144657728665 | 144657729095 |
| 47219519330 | 144657766706 | 144657767276 |
| 47219530360 | 144657804734 | 144657804306 |
| 47219539979 | 144657837180 | 144657836636 |

## Not shown (what this does not establish)

1. **That the audit's own Chrome asked the relay route in those eight attempts.** The audit records no per-source status. What the probe shows is the same page, same runner image and a Chrome 158 asking it and getting 200 with 30 teams.
2. **Why `#1` flapped before.** The two readings I recorded (ESPN answered in the clean jobs; the assertion ran before the chain fell through) are still not separated, and there is a third: the page asks for standings only when the brief render reaches `fetchStandingsForPrompt` over `sections.slice(0, 5)`, so a load whose first five sections have no NBA section makes no request, and `#1` is clean with nothing having been asked. That is a reading of `renderFieldBrief` and `fetchFIELDBriefFromClaude`, not a measurement. The change makes all three moot for this entry, which is why the cause was not pursued further.
3. **Why pass 1 load 1 of the first probe run made no standings request** in its 25 s window (`requests: []`, no console line, no field error, worker controlling the page). It was the first live load after the deploy (pass 1 began 22:39:31Z, the deploy gate confirmed `2026-12-03g` at 22:37:59Z, 92 s earlier). The other 14 loads of that run and all 21 loads of the second run asked. By the reading in 2, which sections the page had at that moment would decide it; the probe records no section list.
4. **Whether the relay's own Worker is currently accepted by ESPN.** The route answered from the edge cache in the one load whose headers were read (`HIT`, age 47 s), and 15 minutes is the cache TTL, so a `HIT` says nothing about whether a fresh Worker fetch of ESPN would be refused today. The trade-off named in the CC-CMD stands.
5. **An offline visit.** `sw.js` routes `site.api.espn.com` through `networkFirstWithFallback` (an API cache that answers when the network is gone) and passes the relay's origin straight through, so an offline visit no longer finds a cached NBA table. Read from `sw.js`, not measured.
6. **That a journalism prompt carried the new table.** The probe sees the request and the page's field errors, not the prompt.

## Seen, not touched (Rule 69)

- **`espn:injuries-prefetch`** is recorded in 6 of 6 loads of the pass with the worker **blocked** and the browser's own `HeadlessChrome` user agent (both runs, 3 loads each) and in 0 of 30 other loads. It is the page's other direct browser call to `site.api.espn.com` (`fetchESPNInjuries`, `ESPN_BASE`, the `/injuries` path); the relay has no route for it (`espnStandingsAllowed` accepts only `/<sport>/<league>/standings`, `espnSummaryAllowed` only `/sports/<sport>/<league>/summary`, and a text-mode grep of the relay's `src/index.js` at `origin/main` `c056a4ce` finds no `injuries` route). With the worker allowed, `networkFirstWithFallback` answers the failed fetch with `{error:'offline',cached:false}` (HTTP 200), the reader finds no data without raising, and the entry is not recorded, which is why the audit's `#1` does not carry it today. A fix is not client-only (a relay route first, Rule 70); it is recorded as a conditional task in the CC-CMD with its trigger.
- The MLB standings URL still hardcodes `season=2026`; the iOS and Android audits still install `webdriverio@latest` unpinned; the three-level chain in `fetchNBAStandingsParsed` is unchanged, two levels dead for every caller (Task 4, the owner's).

## Rule 45 flag (for human review)

The relay's `/espn-standings` route injects an `Origin` header on its upstream fetch (pre-existing, shared with `/espn-summary`). This change adds one reader of that route and no header, user agent or identity anywhere. No user-agent override was added to the audit, the probe or the page. No legal assessment is made here.

## Integration state (Rule 65)

- **Relay contract (unchanged, not touched):** `GET https://field-relay-nba.jeffunglesbee.workers.dev/espn-standings/basketball/nba/standings?limit=100&seasontype=2` answers `200 application/json`, ESPN's verbatim shape (`children[]` conferences, each `standings.entries[]`), `access-control-allow-origin: *`, `x-field-source: site.api.espn.com`, edge-cached 15 minutes.
- **Client consumer:** `fetchNBAStandingsParsed` (parse unchanged), reached through `fetchStandingsForPrompt` from the brief renderers; it fills `_relayStandingsCache['Basketball (NBA)']`, which `buildGameStandingsContext` reads for journalism prompts.
- **Integration status: VERIFIED** for relay -> client fetch -> parse, on the deployed page (35 of 35 requests answered 200 with 30 teams; an unparseable body would have fallen through to the two dead sources and recorded the aggregate error, A752 E2 and E3, and none was recorded). **Not verified:** a prompt built from the table (item 6 above).
- **Known mismatches:** none new. The stale sentence in the parent session doc ("ESPN's standings endpoint is called by the client directly, as before") is corrected in place.

## Open carry-forwards (each has a home)

| item | home |
|---|---|
| collapse the two dead legs of the chain (Rule 76) | CC-CMD Task 4, the owner's ruling |
| comment corrections for the "request ORIGIN" claims (two here, one in the relay) | CC-CMD Task 5, the owner's go |
| `espn:injuries-prefetch` through the relay | CC-CMD Task 7, conditional (trigger and verify commands in the CC-CMD) |
| Layer 2 Courier flag, `continue-on-error`, Layers 1 and 3 tasks | unchanged: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, relay `docs/CC-CMD-2026-12-03-courier-layer2-hop-1042.md` |

## Coverage (Rule 91)

Probe runs read: 2 of 2 dispatched, 36 live loads (15 + 21), 4 of 4 passes each time. Audit runs read: 4 of 4 dispatched post-deploy, 8 of 8 jobs, one attempt each; the fifth run (push-triggered) was read and excluded above. The probe's `requests` list holds only requests that match its three source matchers, so "no request to `site.api.espn.com`" is pinned by smoke A752 and not by the probe.
