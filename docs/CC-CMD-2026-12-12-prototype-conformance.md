# CC-CMD 2026-12-12: bring the live `/prototype` to its 30-item spec (named in the 12-12 analysis; filed and re-measured 2026-12-13)

**Status:** OPEN. Filed 2026-12-13 on the owner's "file the doc" (16:46 ET); the commit's author date is the filing time. The date in the name is the 12-12 analysis that announced this file (`outbox/cc-session-2026-12-12-prototype-analysis.md`, section 9). Measured against client `f470f0f` and the live build, `prototype.html` sha256 `964c4d703c636bc7ed6e506023ef130b647bbc6f2b031409814e2a8abd1395a3` (commit `7bd5796`; live bytes and repo bytes hashed equal at 16:50 ET and again at 17:18 ET, with no `prototype.html` commit between). Four commits changed `prototype.html` after that analysis (`8a29010`, `7cf2f1b`, `ee3d98c`, `7bd5796`); no CC-CMD governed them. Section 4 records what they fixed, each with a live artifact. Open work: Task 1 (blocked on ruling R6), Task 2 (committed 2026-12-13 as `544782c` and `54b0ab9`, NOT deployed: see the Task 2 result in section 6), Tasks 3 and 4 (unblocked). Owner rulings R1 to R8 (section 7) are OPEN. Section 1 corrects defect D1 of the 12-12 analysis.

**Scope:** `jubilant-bassoon`: `prototype.html` (Tasks 1, 2, 4) and one new runner workflow with its outbox artifacts (Task 3, built in field-laboratory per LAB-FIRST-A). Out of scope: the served page `index.html` and its `SW_VERSION` pair, the relay (its routes and payloads are read here, not changed), `scripts/render-check.mjs`, G2/G3, and every hold named in section 2.

## 1. Where this came from, and one correction

The 12-12 analysis read the 12-12 `prototype.html` build against `docs/ADR-002-UI-IMPROVEMENTS-30.md`, found ten defects (D1 to D10) and said the next step was this file. Between that analysis and this filing four commits changed the prototype. Their session records (`outbox/cc-session-2026-12-13-prototype-ask-field-ai.md`, `outbox/cc-session-2026-12-13-prototype-soccer-wp-draws.md`) use the analysis's defect ids, so they were built from it. This CC-CMD builds on them: it does not redo what they fixed, and it records what still fails on the live page.

**Correction to D1 (PREMISE-FIRST-A).** D1 said the page's direct ESPN calls were "blocked by CORS" and that the Standings tab fails for users. The mechanism was published untested and is wrong as stated.

- The 12-12 probe ran in Playwright's default user agent, `HeadlessChrome/158`. ESPN's CDN answers that agent `HTTP/2 403` `Access Denied` (`server: AkamaiGHost`, an HTML body of 434 bytes for standings and 440 for injuries, no CORS header; curl at 16:50 ET and again at 17:29 ET, the second run committed as `outbox/prototype-conformance-2026-12-13-espn-ua-curl.txt` with its script `outbox/prototype-conformance-2026-12-13-probe-espn-ua-curl-script.txt`; the same two URLs under the normal agent read `HTTP/2 200` and `access-control-allow-origin: *`), and Chrome reports a response without the header as a CORS error (`corsError: MissingAllowOriginHeader` in the CDP event).
- Same page, same two URLs, normal Chrome user agent: `200`, `type: "cors"`, `access-control-allow-origin: *`, 165,141 bytes (standings) and 1,065,556 bytes (injuries). Artifact: `outbox/prototype-conformance-2026-12-13-espn-ua.json`, script `outbox/prototype-conformance-2026-12-13-probe-espn-ua-script.txt`.
- The 12-12 session's own curl from this sandbox had read `200` with CORS `*` from the same host. The two readings were not reconciled.
- `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md` measured the same refusal of `HeadlessChrome` on 12-03 (its items 1 and 6).
- What stands: three direct ESPN call sites existed where production routes through the relay; they now route through it (`8a29010`). What does not stand: "the Standings tab fails for users". Whether a real visitor's browser gets `200` is not measurable from this sandbox; only a normal user agent was.

## 2. BUILD-ON-A: the search, by content

Searched `docs/CC-CMD-*.md` in jubilant-bassoon (409 files), field-laboratory (85) and field-relay-nba (485) for `prototype\.html`, `field_simplified_prototype`, `ADR-002-UI-IMPROVEMENTS`, `espn-standings`, `curatedRank`, `slice(0, 80)`, `Ask FIELD` and `CLAUDE_PROXY`, `OTA_NETWORKS`, `overflow-x-hidden`, `computeWpTriple` and "prototype conformance". Read for status, rulings and holds:

- `CC-CMD-2026-12-03-live-card-one-block-other-sports.md` (client): OPEN, blocked on an owner ruling. It governs the production live card and cites the owner's mock `docs/field_simplified_prototype.html`; the 12-12 prototype's `clockText` is separate code. No ruling or hold on this work; unchanged.
- `CC-CMD-2026-12-03-chrome-audit-espn-denial.md` (client): PARTIAL. Item 1 measured the `HeadlessChrome` refusal; item 6 found the "request origin" attribution unsupported; its Task 1 moved production NBA standings to the relay route. Section 1's correction is the prototype-side instance of the same finding. No ruling of it is undone here.
- `CC-CMD-2026-08-02-fix-espn-standings-all-sports.md` (client): no status line; its one hold-like line, "Do not touch MLB's already-shipped fix", concerns production code.
- The `curatedRank` hits (client: 07-15 x3, 08-02, 09-12, 12-07; relay: 07-15, 12-02) and the `CLAUDE_PROXY` hits (client 08-02; relay 06-23, 08-02, 12-03) concern production payloads, sectioning and proxies. Read: the client 07-15 and 08-02 files carry no status, ruling or hold; `CC-CMD-2026-09-12-past-date-slate-from-relay.md` is CLOSED 2026-09-12; `CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` records Q1 (a) BUILT 2026-12-08. The relay files were matched by name and line, not read in full; none names the prototype. The prototype reads `curatedRank` as served and posts to the proxy as production does.
- field-laboratory: no hit for the prototype. The Open-Meteo CC-CMDs there (`CC-CMD-2026-10-17-weather-live-http-outage.md` DONE 2026-10-20; `CC-CMD-2026-10-20-weather-first-call-connect.md` DONE 2026-11-03; the venue ones DONE; `CC-CMD-2026-11-10-live-chip-refused-payload.md` CLOSED 2026-11-14 on option 3; `CC-CMD-2026-11-11-runner-apt-mirror-dns.md` DONE 2026-11-16) cover production's weather steps, venue tables and the runner's package mirror. Task 3 reads the prototype's weather box and edits none of them.

No CC-CMD covers the 12-12 prototype. Holds in force elsewhere (the relay, `scripts/render-check.mjs`, G2/G3, the weather CC-CMDs in field-laboratory) are not touched by any task below.

## 3. Probe block (Rules 87.1 and 79), and the premises with the one command that tests each (Rule 100)

Run first, from the repo root, before any edit. Values at filing:

```
git log --oneline -5                                          # f470f0f at filing; first command per Rule 79
git log --format='%h %an %s' 8f99e57..HEAD -- prototype.html # 4 commits: 8a29010 (Antigravity), 7cf2f1b, ee3d98c, 7bd5796
sha256sum prototype.html                                      # 964c4d70...95a3; curl of /prototype hashed equal
grep -c "site\.api\.espn\.com" prototype.html                 # 0
grep -n "_portalTriggerEl" prototype.html                     # 1558, 1562, 2091, 2092, 2094
grep -n "getStat(e, 'overall', 'total')" prototype.html       # 1480, the Rec read in the standings table
grep -n 'id="sportFilterBar"\|data-filter="all"' prototype.html  # 161 and 149: the filter bar is not sticky
```

| # | premise | the command that tests it | result |
|---|---|---|---|
| 1 | ESPN's CDN refuses a browser's cross-origin call (D1's mechanism) | the same two URLs fetched from the same page under two user agents | refuted, section 1 |
| 2 | the four overnight commits fixed D1 to D9 | the six saved 12-12 probes re-run on the live build, plus `probe-current` (enumerated pairs) | held on every row of section 4; D8 at function level only |
| 3 | `8a29010` returns focus to the control that opened the portal | open by keyboard then Escape, open by mouse then Escape, close button; read `document.activeElement` each time | refuted: `BODY` on 3 of 3 paths (`current.json`, `focus`) |
| 4 | the prototype's VIBE-A rules equal production's | read both rule sets in source; production's period strings were not probed, so no input and output table is claimed | partly equal, R3 |
| 5 | the NBA Divisions view prints each team's record | the relay's `level=3` NBA payload, read with a script | refuted: 30 of 30 entries lack the `overall` stat and 30 of 30 carry `wins` and `losses`; the view prints `—` (`small.json`, `divisions[0].head`) |

Artifacts (all `outbox/prototype-conformance-2026-12-13-*`): `current.json`, `small.json`, `nfl-portal.json`, `espn-ua.json`, `espn-ua-curl.txt` (curl, with `probe-espn-ua-curl-script.txt`), `rerun-{conform,tabs,final,net,ota,portal2}.json` (the six 12-12 scripts, `outbox/prototype-analysis-2026-12-12-probe-*-script.txt`, unchanged, run against the rebuilt local Tailwind CSS), `mobile-header.png`, `standings-last-league.png`. Layout figures come from a locally built Tailwind standing in for the Play CDN the sandbox cannot reach; Task 3 replaces that with the real CDN on a runner.

## 4. D1 to D10 at filing

| ID | the 12-12 finding | fixed by | live artifact at filing | state |
|---|---|---|---|---|
| D1 | three direct ESPN call sites (standings, projections, injuries) | `8a29010`: standings and projections through `${RELAY_BASE}/espn-standings/...`; injuries from `/espn-summary` (`sum.injuries`) and `/nflverse/nfl-injuries.json` (NFL) | 0 direct ESPN matches in the file; 6 of 6 standings options and 5 of 5 projection options render; the NFL portal made 0 direct ESPN requests. Mechanism withdrawn: section 1 | FIXED |
| D2 | `#99` rank badges (63 of 72) | `8a29010`: `getTeamBadge` draws a seed 1 to 16 or a rank 1 to 25 | 27 badges, 0 read `#99` (`rerun-final.json`, `rankBadgesDom`) | FIXED |
| D3 | silent 80-card cap under "147 of 147" | `8a29010`: counter adds `(showing 80)`; a `Show all N` button | before: `128 of 128 games match your dial (showing 80)`, 80 cards, button `Show all 128`; after the click: 128 cards, no suffix (`current.json`, `cap`) | FIXED |
| D4 | AI box: HTTP 400 `model: Field required`, text `[object Object]` | `7bd5796`: the request carries `model`; error text is extracted; context is the scoped slate | POST answered 200 with `model` in the body keys; the box printed an answer (`rerun-net.json`); 3 of 3 answers printed (`rerun-final.json`, `aiBox`) | FIXED; guard: R3 |
| D5 | OTA substring match (4 of 16 false) | `8a29010`: `isOtaNetwork`, a whole-word match; Streaming Discovery drops finals | 16 enumerated label pairs: 13 ruled pairs pass (`CBSSN` false, `BlazerVision` false, `ION` true); 3 unruled read true: `CBS Sports Network`, `FOX Deportes`, `ABC News Live` (`small.json`, `ota`) | FIXED; the 3 are unmeasured edges |
| D6 | header not sticky (`#app` computed `overflow` hidden/auto) | `8a29010`: `style="overflow-x: clip;"` replaces the class `overflow-x-hidden` | after `scrollTo(0, 1800)`: header top 0 at 1280 and at 390 (`current.json`, `stickyDesktop`, `mobile.sticky`); local CSS, Task 3 repeats it with the real CDN | FIXED; side effect R6 |
| D7 | `Live (147)` counted the slate | `8a29010` | six samples read `Live (20) · Slate (128) · Ns ago`; ESSENTIALS reads `Live (18) · Slate (114)` (`rerun-conform.json`, `rerun-tabs.json`) | FIXED |
| D8 | soccer clock printed twice (`42' 42'`) | `8a29010`: `clockText` joins period label and clock only when they differ | 7 of 7 enumerated pairs pass, among them `mls live "42'" "42'"` gives `42'` and `epl live "2H" "67'"` gives `2H 67'` (`current.json`, `clockFn`); no soccer game was live at 16:58 ET (`rerun-ota.json`, `soccerLive` empty), so the live render is unverified | FIXED at function level; Task 3 reads it live |
| D9 | ESSENTIALS and WHOLE FIELD identical | `8a29010`: `getScopedGames()` and `ESSENTIAL_SPORTS` | WHOLE FIELD: 10 sport pills, Slate (128); ESSENTIALS: 6 pills, Slate (114) (`rerun-tabs.json`) | FIXED; set contents R2 |
| D10 | keyboard and focus gaps | `8a29010` in part | ArrowRight and ArrowLeft move the tab selection and wrap; focus enters the dialog on open; Space toggles a card (`aria-expanded` false, true, false); **focus returns to `BODY` after the portal closes, 3 of 3 paths** | PARTIAL: Task 2 |

New at filing: **D11**, the NBA Divisions view prints `—` in the Rec column for every team (Task 4). The 12-12 build could not show it because the standings call failed.

## 5. The 30 rows at filing

15 MET (row 21 with a deviation, row 22 carried from 12-12 and not re-measured), 13 PARTIAL, 1 NOT MET, 1 NOT VERIFIED. On 12-12: 10, 15, 4, 1.

| # | item | 12-12 | at filing | evidence or note |
|---|---|---|---|---|
| 1 | Two-Target card | MET | MET | body click: `aria-expanded` true, portal closed; pill click opens it |
| 2 | VIBE-A pills | PARTIAL | PARTIAL | 128 of 128 pills carry a `title`; `WATCHABLE` 0 matches in the prototype, `index.html` and `src/`; R3, R8 |
| 3 | WP bar and chart | MET | MET | 67 bars; 8 colour pairs sampled, nearest distance 149; `ee3d98c` adds a Draw segment for soccer |
| 4 | Accent borders | MET | MET | live `rgb(255, 59, 59)` x18, upcoming `rgb(201, 168, 76)` x62 in the first 80; no final in today's first 80 (12-12: x54) |
| 5 | Tabular numerals | MET | MET | 83 of 83 numeric leaf elements |
| 6 | Density modes | MET | MET | Compact 275x124, Standard 416x160, Featured 416x243 at 1280 |
| 7 | Rank and seed badges | PARTIAL | MET | 27 badges, 0 `#99` |
| 8 | Drama Dial, 4 steps | PARTIAL | PARTIAL | 3 presets over levels 0, 1, 2; `Clutch Only` 0 matches; finals no longer bypass the dial. R1 |
| 9 | Counter and presets | PARTIAL | PARTIAL | counter discloses the cap; preset names differ from `Slate`, `Close`, `Crunch`. R1 |
| 10 | Sticky sport and state filters | NOT MET | NOT MET | header holds at top 0; chips and sport pills scroll away (tops -1530 and -1492 at 1280; -1280 and -1188 at 390). Task 1, R6 |
| 11 | My Teams strip | PARTIAL | PARTIAL | `MY TEAMS · 1 LIVE LAC 14–6 LV (Q2 11:15)`; the card star adds the home team first; no overlap logic (the one "Conflict" match is an HTML comment) |
| 12 | 4-tier structure | MET | MET | sport pills, state chips, card brief, portal |
| 13 | 380px ambient panel | PARTIAL | PARTIAL | 380 px fixed at 1280, static at 390; Coming Up is now sorted by start; no 90-minute window; no amnesty recap in the panel |
| 14 | OTW 5-state banner | PARTIAL | PARTIAL | FIRE, LIVE, SOON, QUIET, OFFLINE (OFFLINE added `8a29010`); no `TONIGHT`. R8 |
| 15 | Pull-only SSE and WebSocket | MET | MET | `SSE: Connected`; live NFL portal opened `wss://.../ws/game/nfl/...`, `GameDO WS: Connected` |
| 16 | ESSENTIALS vs WHOLE FIELD | NOT MET | MET | D9. R2 |
| 17 | Wikipedia spike pills | MET | MET | 2 pills, 1.73x and 1.92x |
| 18 | Differentiated standings | NOT MET | MET | 6 of 6 league options; Divisions view renders for NBA, NHL, NFL with a heading per division; D11 on the NBA record column |
| 19 | Tournament hub, BracketDO, Selected Series Brief | NOT MET | PARTIAL | 5 of 5 projection options render, the BracketDO archive among them; `Selected Series Brief` 0 matches; the tree's interactivity was not exercised. R8 |
| 20 | "Playing Today" tap | PARTIAL | PARTIAL | chips `Today @ IND · 5:00 PM ↗` and `LIVE 69–73 ↗` render in the NBA bracket; the label `Playing Today` 0 matches. R8 |
| 21 | Bottom sheet or modal | MET (differs after `0d0f892`) | MET, differs | desktop: right drawer 440x900 at 1280x900; mobile at 390x844: sheet 523 px high, then 760 px after one grab-handle tap, then 523 again (`rerun-portal2.json`). R5 |
| 22 | Amnesty zone, WP arc | MET (NBA) | carried | no final NBA, NCAAM or NHL card among today's first 80 |
| 23 | Journal with JQ Gate badges | PARTIAL | PARTIAL | both feeds render; 0 matches for JQ, provenance, gate; `/journalism/tonight` keys: `brief`, `generatedAt`, `contextHash`, `gameCount`, `cycleId`, `proseScore`, `clicheCount`. R7 |
| 24 | Sport-specific telemetry | PARTIAL | PARTIAL | live NFL portal: `/espn-summary`, `/nflverse/nfl-injuries.json`, `/nflverse/ngs-passing.json`, `/context/game/{id}`; rendered `Injury Report`, `NFL Next Gen Passing`, `Stat Leaders`, `Team Box Score`. MLB Statcast is not measurable in December; NBA and NHL injury text was not captured |
| 25 | Weather and AQI | NOT VERIFIED | NOT VERIFIED | the sandbox's proxy refuses Open-Meteo. Task 3 |
| 26 | Service-aware streaming | PARTIAL | PARTIAL | `FREE TONIGHT (OTA) 19 Games`, `COVERED BY MY SERVICES 19 Games`, `BEST SINGLE ADD ESPN (+28)`; finals now excluded; `Unlockable` 0 matches. R8 |
| 27 | OTA highlights | PARTIAL | MET | D5 |
| 28 | Poll and freshness pill | PARTIAL | MET | offline event: `Offline · Cached (128)`; online event: `Live (21) · Slate (128) · 7s ago` |
| 29 | Keyboard and ARIA | PARTIAL | PARTIAL | D10. Task 2 |
| 30 | UserDO Pick'em and opt-in push | PARTIAL | PARTIAL | `GET /user/state?userId=<fresh id>` answered 404 `{"ok":false,"error":"not initialized"}` at about 17:15 ET; the file has 0 `/user/init` calls. R7 |

## 6. Tasks

Every task starts with the section 3 commands. After each `prototype.html` commit: `gh workflow run deploy-gate.yml --ref main` (a `prototype.html`-only push does not trigger the gate; the overnight deploys were manual dispatches, runs 49080553681, 49080654533, 49119117263 and 49120159997), wait for `success`, then hash the live `/prototype` and the repo file and require equal hashes. The commit goes to `main`; confirm `git branch --show-current` first. Do not edit `index.html`.

**Task 1. Sport pills and state chips stay on screen when the page scrolls (row 10). Blocked on R6.** Target: the filter block under the comment `Sticky Filter Bar + Sport Selector` (line 146), which holds the `data-filter` chips (149 to 154) and `id="sportFilterBar"` (161). Make it sticky below the header; the offset is the header's measured height, not a constant. Artifact (Rule 89): `current.json`'s `stickyDesktop` and `mobile.sticky` after the change, at `scrollTo(0, 1800)`, both `stateChipTop` and `sportBarTop` between the header's bottom edge and that edge plus 120 px, at 1280 and at 390, with `scrollW` equal to `vw` at 390. Red run, committed: tops -1530 and -1492 (1280), -1280 and -1188 (390).

**Task 2. Focus returns to the control that opened the portal (row 29, D10).** Target: `openStoryPortal` (line 1558) and `closePortal` (line 2086), and the pill markup in `renderCards`. Cause, read from source: `closePortal` calls `renderCards()`, which replaces `grid.innerHTML`, and only then tests `document.contains(_portalTriggerEl)`; a pill that lived in the grid is detached by then, so the test is false and nothing is focused. Fix the identity, not the symptom: keep the trigger's game id, and after the rebuild focus the rebuilt control for that id; do not change what `renderCards()` rebuilds. If the card is no longer rendered (filtered out or beyond the cap), record in the manifest what receives focus. Artifact: `probe-current`'s `focus.keyboardOpen.afterEscape`, `focus.mouseOpen.afterEscape` and `focus.closeButton.afterClick` each begin with `BUTTON`; none begins with `BODY`. Red run, committed: all three read `BODY`. Mutation (Rule 90): restore the old `closePortal` on a scratch copy; the probe must read `BODY` again, and the mutation harness must assert its anchor is unique and applied before it reports.

**Task 2 result, 2026-12-13 (committed; NOT deployed).** Commits `544782c` (the card pill and the detail button) and `54b0ab9` (the Picks and Amnesty buttons), both `prototype.html` only; session doc `outbox/cc-session-2026-12-13-prototype-conformance.md`. Cause, corrected: the opener is detached by `openStoryPortal`'s own `renderCards()`, before the portal is on screen (cause probe: one `renderCards()` call between the keypress and the read, stored opener `isConnected` false); `closePortal`'s rebuild is the second one. Fix as specified: each opener carries `data-portal-opener="<kind>:<game id>"` and `closePortal` focuses the rebuilt control with that key. The second commit goes past the card grid because the slate poll's `renderAll()` also rebuilds the Picks and Journal surfaces: the other-openers probe read 10 of 14 at `544782c`, the four failures being the Amnesty and Picks buttons after a rebuild while the portal is open. Artifact for this task's sentence (Chrome 158, 1280x900 and 390x844): the three focus fields begin with `BUTTON`; red 0 of 6 on the live page (`outbox/prototype-conformance-2026-12-13-task2-focus-red-live.json`), green 6 of 6 with 11 of 11 additional paths and 14 of 14 other-opener paths on the `54b0ab9` file served at the live URL through a route (`...-focus-green-commit2.json`, `...-other-green-commit2.json`). Mutation (Rule 90): 5 of 5 mutants caught exactly where expected, anchors asserted unique (`...-mutation-result.json`). If the opener's card is no longer rendered, `BODY` receives focus (recorded at both viewports); no fallback was added. Not measured: Safari, Firefox, a real device, the bracket team chip. **Open:** the deploy and the live re-probe (done condition items 1 and 4). The ATOMIC-A hold cleared at 20:25 ET: `/nfl/projections` and `/nfl/scenarios?team=WSH` answer 200 after relay run `49183905891` deployed, and the live responses carry the fields the client reads (`...-task2-relay-ready-check.txt`; the earlier 403 history is in `...-task2-relay-gate-reproduction.txt`). One hold remains: `node scripts/check-session-docs-indexed.mjs` must pass (another session's doc is unindexed, and `deploy-gate.yml` runs that check). Both scheduled check-ins have run; the dispatch now waits on that check and on the owner's word. Unblock criteria and commands: section 8 of the session doc.

**Task 3. A runner probe for what this sandbox cannot see (rows 25 and D6, D8 live).** Build in field-laboratory (LAB-FIRST-A: a new proof; the client keeps the served page). Pattern: `.github/workflows/ambient-skeleton-probe.yml` (Rule 90): a workflow triggered by an `outbox/.trigger-prototype-conformance` push, a real Chromium against the live `/prototype` with the real Tailwind CDN, a normal Chrome user agent, committing a manifest and screenshots to `outbox/`. Manifest fields (booleans and numbers, no prose): `prototypeSha256`, `ranAt`, `cdnReached`, for 1280 and 390 the header height, header, chip and sport-bar tops after `scrollTo(0, 1800)` and `scrollW`, `weather` (`outdoorGamesOnSlate`, each Open-Meteo request's host and status, whether the portal text matches `Outdoor (` followed by a temperature), `focusAfterClose` for the three paths of Task 2, and `soccerClock` (the `clockText` of each live soccer card, or `null` with the count of live soccer games). The probe takes a `date` input and tries today and the next six days until an outdoor-venue game exists. Every field carries its denominator, for example `checked 2 outdoor games of 31` (Rule 91). Artifact: the committed manifest.

**Task 4. NBA Divisions view prints each team's record (D11).** Target: the Rec read in the standings table, line 1480 (`getStat(e, 'overall', 'total')`). The `level=3` NBA payload has no `overall` stat and has `wins` and `losses` (30 of 30). Probe each league and view first (Rule 87.1; NHL needs its overtime-loss figure), then read the record from the one field that exists for that league and view. No second source and no placeholder (the owner's "no fallbacks, only fixes"). Artifact: the `small` probe extended to read the Rec cell of every row for NBA, NHL and NFL in both views; zero `—`. Red run, committed: `small.json`, `divisions[0].head` (`76ers — - +4`).

**Task 5. Manifest last (Rule 87.5).** `outbox/cc-session-<date>-prototype-conformance.md`: commit hashes, deploy-gate run ids, the live and repo hashes, the done-condition outputs, and a line in `HANDOFF.md` naming it.

## 7. Owner rulings (OPEN; each waits for the owner, and none is decided here)

- **R1 (rows 8, 9).** Spec: four steps `All Games`, `Close / Late`, `Volatile / Crunch`, `Clutch Only`; presets `Slate`, `Close`, `Crunch`. Built: three presets (`All Games`, `Active & Close`, `Crunch / Volatile Only`) over stored levels 0, 1, 2. Amend the spec to the three, or build the fourth step, which needs a named binary condition for `Clutch Only`.
- **R2 (row 16).** `ESSENTIAL_SPORTS` (`8a29010`) is nfl, nba, nhl, mlb, epl, ucl, cfb, cbb. The spec says "curated major leagues" and names none. Confirm or give the list.
- **R3 (ADR-002 flags A to D; facts only, Rule 45, for human review).** A: the VOLATILE rule matches `isVolatileMatchup` in `src/utils/odds.js` (moneyline gap of 200 or more, before the game) and the CRUNCH TIME margin of 5 matches `isCrunchTimeGame`. MISSION reads `_gameImportance` as production does, and also `gameImportance` and `situation.seriesDeciding`; 0 of 128 games carried MISSION on 12-13, neither `_gameImportance` nor `gameImportance` is a key of a feed game object, and `situation.seriesDeciding` was not probed. CRUNCH TIME differs in the period sets: `SPORT_CRUNCH_RULES` in `src/legacy/field.js` lists Basketball 4th or q4, Baseball 9th, Football 4th, Hockey 3rd or ot, AFL q4; the prototype adds soccer (75th minute or later, or stoppage, at a margin of 1 or less, and any shootout), college basketball from the second half at a margin of 5 or less, and any game at period number 5 or later at a margin of 5 or less. Measured today: a college basketball game at `H2 15:04`, 46–43, carries `CRUNCH TIME` with the rule text `Late period · Margin ≤ 5`. B: `renderOTW` picks the first live game with `dialLevel` 2 or more whatever the visitor's dial, so every visitor sees the same pick. C: the thresholds are written into the page. D: the AI guard is the system prompt plus a client-side filter that replaces five phrases (`you should watch`, `must-watch`, `don't miss`, `tune in now`, `skip this`) with `[redacted]` in the answer; whether that filter is the sanctioned mechanism is the owner's to rule.
- **R4 (LAB-FIRST-A).** `classifyGame`, `getScopedGames`, `computeWpTriple` and the output filter are computation added to the client after 2026-10-18; no ruling is recorded. Leave (the order is not retroactive) or move to field-laboratory.
- **R5 (row 21).** Spec: a slide-up sheet at `max-h-[85vh]` on mobile and a centred modal on desktop. Built since `0d0f892`: a right-side 440 px drawer on desktop and a two-step 62vh and 90vh sheet on mobile. Amend the spec or revert.
- **R6 (D6 side effect; blocks Task 1).** The header is now sticky. At 390 px it is 227 px tall (`outbox/prototype-conformance-2026-12-13-current.json`, `mobile.header`; `mobile-header.png`), 27 % of an 844 px viewport, at every scroll position. Options: collapse the mobile header on scroll, stick only its first row, or release it below the `sm` breakpoint. This is a layout change on one element, not a layout paradigm (CLAUDE.md rule 9), but the height is the owner's call.
- **R7 (rows 23, 30; relay held).** JQ Gate badges need a gate verdict the relay does not serve (`/journalism/tonight` carries `proseScore` and `clicheCount`). The prototype never calls `/user/init`; production calls it once (`_userDoRelay('/user/init', 'POST', null)`) and a fresh id answers 404 `not initialized`. Allow the client call to match production, and rule on the relay field.
- **R8 (rows 2, 14, 19, 20, 26).** Spec names with no counterpart in the prototype, `index.html` or `src/`: `WATCHABLE`, `Unlockable`, `Selected Series Brief`, the `Playing Today` label, `OTW · TONIGHT` (the build says `SOON`). Build to the spec's names, or amend the spec's.

## 8. Not built, with unblock criteria (Rule 74)

| item | blocked by | unblocked when | verify |
|---|---|---|---|
| Task 1 | R6 | the owner records the header ruling in this file | the Task 1 artifact |
| rows 8, 9 | R1 | R1 recorded | `dialSteps` in the conform probe lists the ruled step names |
| rows 2, 14, 19, 20, 26 | R8 | R8 recorded, per name | `grep -c` of each ruled name in `prototype.html` is 1 or more |
| rows 23, 30 | R7, relay hold | R7 recorded and the hold lifted | `GET /user/state?userId=<fresh>` after the prototype's init call answers 200 |
| row 22 | none | a final NBA, NCAAM or NHL card is in the first 80 | `portalFinal` in the final probe reads present |
| flags A to D, LAB-FIRST-A placement | R3, R4 | recorded | the owner's ruling text appended here |

## 9. Scope boundary

Edit only `prototype.html` (Tasks 1, 2, 4), the field-laboratory workflow and its outbox files (Task 3), this file's status and result sections, the Task 5 session doc and `HANDOFF.md`. Do not touch `index.html`, `sw.js`, `src/`, any relay file, `scripts/render-check.mjs`, the held CC-CMDs, or the four overnight commits' behaviour (D1 to D9 are done; a change to one needs a failing artifact first). Another session may be editing `prototype.html`; pull and rebase before each commit and re-run the section 3 hash.

## 10. Done condition (Rule 89)

1. `probe-current` re-run on the live build after the last deploy: `focus.*` fields all begin with `BUTTON` (Task 2); `stickyDesktop` and `mobile.sticky` meet Task 1's bound (after R6); `scrollW` equals `vw` at 390.
2. The extended `small` probe: zero `—` in the Rec column for NBA, NHL, NFL in both views (Task 4).
3. The Task 3 manifest is committed with its denominators and `cdnReached` true; `weather` shows both Open-Meteo requests answered 200 for at least one outdoor-venue game and the portal text matching, or the manifest names the seven dates tried and how many outdoor games each had. `soccerClock` lists each live soccer card's `clockText` with no repeated token, or reports `null` with the live soccer count (that count can be 0; D8 then stays "fixed at function level" in the result).
4. The live `/prototype` hash equals the repo file's after the last prototype commit, with the deploy-gate run id named.
5. The Task 5 session doc is committed, named in `HANDOFF.md`, and `node scripts/check-session-docs-indexed.mjs` prints PASS.

## 11. Coverage of this filing (Rule 91)

- Spec rows with a 2026-12-13 reading: 28 of 30. Rows 2, 12, 14 and 30 rest partly on source greps or relay reads rather than the page. Row 22 is carried from 12-12 (no final card of the needed sports in the first 80); row 25 cannot be measured here.
- Enumerated pairs: the clock function 7 of 7 pass; `isOtaNetwork` 13 of 13 ruled pairs pass, 3 unruled recorded. Leagues: standings 6 of 6 options and projections 5 of 5, default view; Divisions view 3 of 6 standings leagues (NBA, NHL, NFL; the soccer tables have no division view). Close paths for focus: 3 of 3. Viewports: 1280x900 and 390x844 only.
- Not measured: a live soccer card's clock (none was live), the weather render, MLB Statcast, NBA and NHL injury text in a portal, the bracket tree's interactivity, My Teams with an away-team star, the standings `Divisions` toggle on mobile, any real-Safari or real-device run. Layout figures used a locally built Tailwind, not the Play CDN.
- Not exercised because they write production state: `POST /user/event`, `/user/init`, `/push/subscribe`. The probes aborted those requests and the aborted list in each artifact is empty.

