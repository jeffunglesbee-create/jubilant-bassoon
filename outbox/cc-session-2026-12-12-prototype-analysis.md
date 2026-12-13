# Session doc, 2026-12-12 (ET): the 12-12 `prototype.html` read against its spec, its feeds, ADR-002 and LAB-FIRST-A

**Kind:** read-only analysis. No change to `prototype.html` or any other served file. The owner called the prototype's creation "the crux of the original ask" (Sat 21:16 ET) after the PL verify fix; this is that analysis.
**No CC-CMD** (direct owner instruction). BUILD-ON-A search: no CC-CMD governs the 12-12 prototype; the CC-CMDs that say "prototype" mean the owner's design mock (section 6).
**Probed:** Sat 2026-12-12 21:41 to 21:58 ET (six scripted passes), read-only checks at 22:10 ET, and a seventh pass on the portal alone at 22:18 ET, on live `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype`.
**Build identity.** Passes 1 to 6 ran on `prototype.html` as at `f544440` (22:57Z; 127,146 bytes; sha256 `a03ccf3b5b80d0e591cfa8d94f9b65ec9924b60b9fd47fa80463209d2e4999d5`; a byte comparison earlier today showed the live page equal to the repo file). At 22:07 ET another session pushed `0d0f892` (Story Portal as a right-side drawer on desktop and a two-step bottom sheet on mobile). The live page has served it since (129,313 bytes; sha256 `397e4dc1f103e6e8deba0393fe11a131181e3c4b922aaacd9fde48c29e2950e0`, equal to origin/main by curl at 22:16 ET). The diff of `0d0f892` has 5 hunks and touches only the portal markup, a ring class on the card `<article>`, and the portal open/close functions. Pass 7 re-measured the portal on the new build; every other row is as measured on `f544440`.
**Slate at probe time:** 147 games in `state.games` (10 sports; 17 to 21 live depending on the minute) plus one PGA card (`#pgaCard`, PGA Tour Q-School round 3) built from a separate payload and therefore outside the count, the 80-card cap, the dial and the sport pills. The PGA card is seen in `…-mobile-390-approx-render.png`; no probe recorded its text.
**Environment:** Chrome 158.0.8127.107 through Playwright 1.66.0, desktop 1280×900 and mobile 390×844. The Tailwind CDN script is blocked in this sandbox, so the page was rendered with CSS built by tailwindcss 3.4.17 from the page's own markup, injected where the CDN script loads. Widths, positions, overflow and DOM facts are measured; colours and spacing in the screenshots are an approximate render.
**Writes to production:** none. The browser aborted `/user/event`, `/user/init` and `/push/subscribe` (the aborted list was empty in the final runs: none was attempted). The AI box posted 4 requests to the proxy; each returned 400 before any model ran.

**Correction, 2026-12-13 (D1 and row 18; the text below is left as written).** This doc says the page's direct ESPN calls are "blocked by CORS" and that the Standings and Projections tabs fail for users (answer 2, row 18, D1, the feeds table, and the closing note that row 18 "matches the committed production artifact from 2026-08-16"). The mechanism was published without its refuting test. Every pass here ran in Playwright's default user agent, `HeadlessChrome/158`. ESPN's CDN answers that agent `HTTP/2 403` `Access Denied` with no CORS header (`outbox/prototype-conformance-2026-12-13-espn-ua-curl.txt`), and Chrome reports that as a CORS error. The same two URLs fetched from the same page under a normal Chrome user agent returned `200` with `access-control-allow-origin: *` (`outbox/prototype-conformance-2026-12-13-espn-ua.json`). What stands: three direct ESPN call sites existed where production uses the relay; they were routed through the relay in `8a29010`. Withdrawn: "the Standings tab fails for users", the CORS mechanism, and "matches the 2026-08-16 artifact" (that artifact records HTTP 200 with an error body, a different observation). The causes of the other nine defects lie in the page's own code or in the proxy's request validation, not in the browser's user agent, and eight of them were fixed overnight and re-measured on 2026-12-13 (D1 to D9; the CC-CMD's section 4). Detail: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, section 1.

## 1. Answer

1. Against the 30-item list the build says it demonstrates, at `f544440`: **10 met, 15 partial, 4 not met, 1 not verifiable here** (section 2). On the live build since `0d0f892`, row 21 differs from the spec's wording (a desktop drawer instead of a modal, 62vh and 90vh instead of `max-h-[85vh]`), which makes it 9, 16, 4, 1 if the wording is held to.
2. Ten defects are verified in a real browser; none is named as a defect in any of the 9 session docs (section 3). The largest: the Standings and Projections tabs and the NBA injuries box call ESPN straight from the browser, which CORS blocks; production documents this and routes through the relay.
3. Its own session doc claims a "5-state OTW banner"; the code has 4 states.
4. The 9 session docs prove 20 commits, 19 manual deploy runs and identifier presence in the served page. They do not prove that any feature works: 0 of 9 record running the page, and the deploy gate never reads `prototype.html` (section 6).
5. ADR-002 and LAB-FIRST-A: facts and four flags for the owner in section 5. No verdict is given (Rule 45).

## 2. The 30 items, one row each

Status key: MET, PARTIAL, NOT MET, NOT VERIFIED. Evidence is from the live page unless it says "source".

| # | Item (spec) | Status | Evidence |
|---|---|---|---|
| 1 | Two-Target card | MET | Body click: `aria-expanded` false→true, portal stayed closed. The `VOLATILE ↗` pill opened the portal. Enter on the focused body expands; Space does not (row 29). Re-checked on the live build (pass 7): a body click left the portal closed with `aria-expanded` true; the `CRUNCH TIME ↗` pill opened it. |
| 2 | VIBE-A named pills | PARTIAL | Pills: CRUNCH TIME, VOLATILE, MISSION, TOURNAMENT, plus LIVE, SCHEDULED, AMNESTY. `WATCHABLE` appears nowhere (source, DOM). Probe slate: AMNESTY 121, LIVE 11, SCHEDULED 9, VOLATILE 3, CRUNCH TIME 3, MISSION 0, TOURNAMENT 0. 80 of 80 pills carry a hover `title`; the VOLATILE one reads `Margin ≤ 1 · Live`, the game's current margin where the rule is margin ≤ 2; the CRUNCH TIME one reads `Late period · Close margin`. The 29 keys of a game object hold `vibe`, `vibeRule`, `dialLevel` and `wikiSpike` as derived fields and no composite or watch-value field; `dialLevel` (0, 1, 2) is never rendered. |
| 3 | Team-colour WP bar and chart | MET | 19 cards drew a two-colour bar; colour pairs sit at RGB distance 92 or more, 0 of 19 under 60. Portal chart is `<line>` segments coloured by direction of change (source: `dw > 0.002` home colour, `dw < -0.002` away colour); 336 path/line elements on a live NBA portal, 467 on a final one. |
| 4 | Status accent borders | MET | 80 of 80 cards: live rgb(255,59,59) ×17, upcoming rgb(201,168,76) ×9, final rgb(126,126,160) ×54, the spec's three colours. |
| 5 | Tabular numerals | MET | 88 of 88 numeric leaf elements in the card grid compute to `tabular-nums` (matched by text pattern: scores, clocks, WP %, lines). |
| 6 | Density modes | MET | Featured, Standard, Compact in the header. At 1280 px a card measures 416×187, 416×114 and 275×123 respectively (80 cards each). |
| 7 | Rank badges | PARTIAL | Badges draw for every `curatedRank`, including ESPN's unranked value 99: **63 of 72 rendered badges read `#99`**, 9 are real ranks. In the data 190 of 206 ranked team slots are 99. Examples: `#99Navy Midshipmen @ #99Army Black Knights`. Production draws a badge only when `typeof g.homeCuratedRank === 'number' && g.homeCuratedRank <= 25` (`src/legacy/field.js`, `buildRankBadge`). |
| 8 | Drama Dial, 4 steps | PARTIAL | A range input with 3 preset buttons (All Games, Active & Close, Crunch / Volatile Only); the spec names 4 steps incl. `Clutch Only`. Stored as 0/1/2 in `field_drama_dial`. No fetch, EventSource or WebSocket carries it (all 8 references are local). Finals bypass the dial (`!g.isFinal`): at the strictest step 124 of 147 games still show. |
| 9 | Match counter and presets | PARTIAL | Counter: `147 of 147`, `137 of 147`, `124 of 147 games match your dial` at steps 0, 1, 2. It counts matches, not cards: at most 80 cards render (D3). Preset names differ from the spec's `Slate` / `Close` / `Crunch`. |
| 10 | Sticky sport and state filters | NOT MET | The header has `sticky top-0`, but `#app` computes `overflow: hidden/auto` (it carries `overflow-x-hidden`), which makes it the sticky container, and `#app` never scrolls (height 1609 = content height; `body` and `html` overflow visible). After `scrollTo(0, 1800)`: header top −1800, state chips −1530, sport pills −1492; the header is the only sticky element on the page. State chips (source): All, Live, Free OTA, My Teams, My Picks, Final / Amnesty; no Upcoming. No horizontal overflow at 390 px (`scrollWidth` 390). |
| 11 | My Teams strip | PARTIAL | Star works and persists (`field_my_teams` = ["CLE"]); strip read `MY TEAMS · 1 LIVE GS 76–77 CLE (Q3 2:40)`; chip `My Teams (1)`. The card's star stars the home team only (button title `Star <home name>`). The strip lists starred teams' live games; the source has no conflict or overlap logic. |
| 12 | 4-tier structure | MET | Spec tiers League/Sport → Slate/State → Card Brief → Story Portal: sport pills, state chips, expandable card, portal, all four exercised. |
| 13 | 380px ambient panel | PARTIAL | At 1280 px: 380 wide, `position: fixed`, left 900. At 390 px: static, full width, in flow. Shows `SSE: Connected`, FIELD Brief, Live Now, Coming Up, Watch Free Tonight, Wikipedia Attention. Coming Up is the first five `isPre` games of the sorted slate (order: `dialLevel`, sport priority, start time), not the next five by start time and with no 90-minute window; amnesty recaps are in the Journal tab. |
| 14 | OTW 5-state banner | PARTIAL | Code has 4 states: FIRE, LIVE, SOON, QUIET. No TONIGHT, no OFFLINE. Observed `OTW · FIRE  Denver Nuggets @ Utah Jazz (0–0)  Q1 11:21 · Margin ≤ 0 · Live` (mobile screenshot), because VOLATILE fires at margin ≤ 2 in any period (section 5, A). The banner's button opens that game's portal (`openStoryPortal(top.id)`). |
| 15 | Pull-only SSE and WebSocket | MET | `EventSource` to `${RELAY_BASE}/live/ambient` shows `SSE: Connected`. Opening a live game's portal opens `wss://…/ws/game/{sport}/{id}` and the badge reads `GameDO WS: Connected`: NBA, NHL, MLS and CBB, 4 of 4 live portals. The final EPL portal opened no socket; the CFB probe recorded requests only. |
| 16 | ESSENTIALS vs WHOLE FIELD | NOT MET | The label flips. Cards stay at 80 and the sport pills are identical (10 sports) in both modes. The source fetches the same 16 sports in both modes (`SPORTS_TO_FETCH`) and reads `state.wholeField` once, in the card template (`showDetail`), where it adds detail rows in Featured density only. |
| 17 | Wikipedia spike pills | MET | 4 card pills, 1.27x to 1.58x, all ≥ 1.25. The panel's first rows read `Bolton Wanderers 2.4x (3698)`, `New Orleans Pelicans 1.92x (2170)`, `Brooklyn Nets 1.73x (2088)`, `Florida Panthers 1.58x (1470)`; the model's 8 ratios are 2.4, 1.92, 1.73, 1.58, 1.35, 1.3, 1.27, 1.23. Threshold `>= 1.25` is in the classifier (source). |
| 18 | Differentiated standings | NOT MET | Tab reads `Standings unavailable (Failed to fetch).` Cause measured in the page: `Access to fetch at 'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings' … has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header`. Production routes this through the relay for that reason (`src/legacy/field.js`, `fetchESPNStandings`: "`The BROWSER cannot read ESPN standings directly`"). The relay route returned 200 with 2 children and 30 entries in the same browser. The Playoff Race / Divisions toggle and league select render. |
| 19 | Tournament hub, BracketDO, Selected Series Brief | NOT MET | Tab reads `Projections unavailable (Failed to fetch).` (same ESPN call). The slate-driven `TODAY’S CUP / KNOCKOUT / BOWL MATCHUPS` list renders (two MLS conference finals). `Selected Series Brief` appears nowhere in the file (0 matches). `BracketDO Archive (/wc/bracket)` is an option in the Projections league select; it was not selected. |
| 20 | "Playing Today" tap | PARTIAL | `bracketTeamTodayChip` builds a chip (`LIVE a–h`, `Final a–h`, `Today @ OPP · time`) that opens the portal. It hangs off the bracket, which does not load (row 19). The label `Playing Today` appears nowhere in the file (0 matches). |
| 21 | Bottom sheet / modal | MET at `f544440`; differs from the spec's wording after `0d0f892` | At `f544440`: desktop centred modal 512×279 at 1280×900; mobile 390×844 bottom sheet, top 651, 193 high (23 % of the viewport) for an NHL game; markup `max-h-[85vh] overflow-y-auto`. **Live build (pass 7, `STL @ DAL`, `CRUNCH TIME` pill):** desktop `#portalPanel` is a right-docked drawer 440×900 at x=840, the slate dimmed and blurred behind it; Escape closes it, and a click at (300, 450) on the backdrop closes it; the opened card carries a ring (1 ringed card while open, 0 after). Mobile: sheet 390×523 at y=321 (62vh) with a grab bar; tapping it gives 390×760 at y=84 (90vh) and the hint flips from `Tap handle: Expand to 90vh ↑` to `Tap handle: Collapse to 62vh ↓`; a second tap returns to 523; Escape closes it, and a tap at (195, 100) above the sheet closes it. The spec names a desktop modal and `max-h-[85vh]`; a long portal was not measured on mobile. |
| 22 | Amnesty zone, WP arc | MET (NBA) | Final NBA portal: `AMNESTY`, linescore `Team 1 2 3 4 T / MIL 21 22 37 23 103 / MEM 28 39 31 38 136`, `Win Probability MIL 1% · MEM 99%`, WP SVG with 467 path/line elements. Final CFB portal: WP, odds line, CFBD ratings, team box; its linescore was not recorded. |
| 23 | Journal with JQ Gate badges | PARTIAL | Journal tab shows `/circadian/preview` and `/journalism/tonight` text. JQ Gate badges: none; 0 matches for JQ, verified, provenance or gate in the tab and in the source. |
| 24 | Sport-specific telemetry | PARTIAL | Requested on portal open: NBA `/espn-summary`, `/nba-clutch/clutch_playoffs.json`, `/context/game/{id}`, ESPN injuries; NHL `/nhl-gsax/playoffs.json`, `/context/game/{id}`, ESPN injuries; EPL `/fpl/bootstrap-static`, `/soccer-fbref/epl.json`; MLS `/soccer-fbref/mls.json`; CFB and CBB `/espn-summary`, `/context/game/{id}`. Rendered content read: NHL goalie line (`NHL Goalie GSAx Jake Oettinger (DAL: -3.1)`) and CFBD ratings in the CFB portal (Elo, SP+, FPI/SOR, SRS, Core, WEPA). FPL form, FBref xG and NBA clutch were requested, not read. The ESPN injuries calls are direct browser calls; the NBA one failed (`net::ERR_FAILED`), the NHL one was requested and its outcome was not captured. NFL Next Gen and MLB Statcast: no game of either sport on the slate. |
| 25 | Weather and AQI | NOT VERIFIED | Opening an outdoor-venue portal (EPL Brentford–Fulham, CFB Navy–Army) issued both Open-Meteo requests; this sandbox's proxy refused both (403), so no response was seen. The render path draws nothing when either call fails (`.catch(() => null)`) and has no retry; production staggers these calls (`src/legacy/field.js`: "`Stagger 150ms apart`"). A runner measured Open-Meteo reachable on 2026-11-19 (field-laboratory `outbox/open-meteo-egress-2026-11-19T00-23-04-276Z.json`), so a runner can settle this row. |
| 26 | Service-aware streaming | PARTIAL | 10 service toggles (`field_my_services`, default OTA Antenna + Peacock). Tiles: `FREE TONIGHT (OTA) 16`, `COVERED BY MY SERVICES 20`, `BEST SINGLE ADD ESPN+ (+53)`; no `Unlockable` tier (0 matches in the file). Counts run over the whole slate including finals: 10 of the 16 OTA rows are finished games, 2 live, 4 upcoming. |
| 27 | OTA highlights | PARTIAL | OTA pills draw. The match is `OTA_NETWORKS.some(n => String(s.label \|\| '').toUpperCase().includes(n))` over `['NBC','CBS','ABC','FOX','CW','ION','UNIVISION','TELEMUNDO']`, so `BlazerVision` (contains ION) and `CBSSN` ×3 (contains CBS) are flagged OTA: **4 of 16**. The `Watch Free Tonight` panel lists `ATL @ POR · BlazerVision`. Watch links call `trackWatchOpen`; not clicked (it posts to UserDO). |
| 28 | Poll and freshness pill | PARTIAL | Pill read `Live (147) · 12s ago`, counting up and resetting (12, 17, 3, 8, 13, 18 at 5 s steps over 25 s). `Syncing…` and `Relay error · Retry` exist. No offline or stale-cache state: `navigator.onLine`, `offline` and `stale` have 0 matches in the file (source; no offline run was made). The `Live (147)` figure is `state.games.length`, the slate total; 17 to 21 games were live. |
| 29 | Keyboard and ARIA | PARTIAL | Present: 1 tablist, 6 tabs, 1 `aria-selected="true"`, `aria-expanded` on 80 cards, one `role=dialog` with `aria-modal`, Escape closes the portal, Enter expands a card, default focus rings (auto 1px; solid 2px on `#teamSearch`), 0 unnamed buttons of 260. Measured gaps: ArrowRight on a focused tab leaves `Desk` selected; opening the portal with Enter leaves focus on the trigger behind the modal (`focusInsidePortal: false`); Space does not expand a card; 0 of 80 pills have an `aria-label` (title only). Live build (pass 7): after a mouse-click open, `document.activeElement` is `BODY`, not inside the portal, and stays `BODY` after Escape; the source now calls `renderCards()`, which rebuilds `grid.innerHTML`, in both `openStoryPortal` and `closePortal`; `#storyPortal` carries `role="dialog"`, `aria-modal="true"` and `aria-labelledby="portalTitle"`. |
| 30 | UserDO Pick'em and opt-in push | PARTIAL | Picks tab renders (`UserDO ID: e4506624…`, 0 picks, an upcoming pickable list built from `isPre` games, capped at 30 in the source). Fresh id: `GET /user/state` → 404 `{"ok":false,"error":"not initialized"}` (curl at 22:10 ET); the page never calls `/user/init` (0 occurrences) while production has one call, `_userDoRelay('/user/init', 'POST', null)` in `src/legacy/field.js`; returning visitors share `field_user_id` with production. Push is one user-initiated path (button → permission → subscribe → `POST /push/subscribe`). Pick submission, watch-open and push subscription write production state, so none was exercised. |

## 3. Defects verified live

Keyword search of the 9 session docs for the vocabulary of D1 to D10 (CORS, `#99`/unranked, the 80-card cap, ESSENTIALS, sticky, `[object`, `model`, `BlazerVision`/`CBSSN`/substring, a duplicate clock, `Live (147)`, keyboard/focus/ARIA): 0 of 9 for each. Two incidental hits that are not defect reports: the shell doc names `site.api.espn.com` as the standings source (a feature), and the picks doc lists `overflow-x-hidden` as present (D6's cause).

| # | Defect | Measured | Cause |
|---|---|---|---|
| D1 | ESPN called directly from the browser: Standings, Projections and the NBA injuries box fail | CORS block in the page (row 18); 3 call sites; relay route 200 with 30 entries in the same browser | Contradicts a production finding with a committed artifact (`outbox/nfl-standings-manifest-2026-08-16T03-28-28-978Z.json`, 5 URL variants, `workingVariant: null`) |
| D2 | `#99` badges | 63 of 72 rendered badges; 190 of 206 ranked slots are 99 | `g.away?.curatedRank ? … : ''`, a truthy test; production tests `<= 25` |
| D3 | Silent 80-card cap | 147 match, 80 render; CBB filter: 102 match, 80 render; no notice; all 67 hidden games were finals (121 finals, 54 rendered) | `filtered.slice(0, 80)` in `renderCards` |
| D4 | AI box returns nothing | 4 of 4 requests: HTTP 400 `model: Field required`; box prints `[object Object]` | Request body keys are `max_tokens, system, messages`, no `model`; `box.textContent = d.content?.[0]?.text \|\| d.error \|\| 'No response'` assigns an object. Not one of the 30 items |
| D5 | OTA misclassification | 4 of 16 OTA rows are substring hits (`BlazerVision`, `CBSSN` ×3); 10 of 16 are finals | The `includes(n)` match (row 27); no state filter in `renderStreamingDiscovery` |
| D6 | Header not sticky | Top −1800 after scrolling 1800 px | `#app` is `overflow: hidden/auto` (row 10) |
| D7 | `Live (147)` pill | Slate total shown as "Live"; the `Live` filter chip read `Live (18)` in the same read; the ambient panel read `Live Now 17` | `state.games.length` in `updatePollStamp` |
| D8 | Soccer clock printed twice | `42' 42'` on the live MLS card at 21:58 ET; `36' 36'` for the same live MLS match in the Projections matchups list at 21:50 ET | `clockText` joins `periodLabel` and `clock`, both `42'` for soccer |
| D9 | ESSENTIALS toggle does nothing | Row 16 | Flag read once, Featured density only |
| D10 | Keyboard and focus gaps | Row 29 | No roving tabindex, no focus move into the dialog, no Space handler |

Not counted: at 390 px the approximate render wraps the `Live (147) · 13s ago` pill onto three lines inside a round container, and the header controls and tab bar wrap onto extra rows (`…-mobile-390-approx-render.png`). The real CDN stylesheet was not available, so this is unconfirmed.

## 4. Data feeds: every network call site in the file

26 call sites (counted in `prototype.html` by `fetch(`, `new EventSource`, `new WebSocket`): 20 relay, 3 direct ESPN, 2 Open-Meteo, 1 AI proxy. **Coverage: 15 seen, 4 failed in the browser, 2 unverified (sandbox refused), 5 not seen.**

| Line | Call | Host | Status |
|---|---|---|---|
| 469 | `userDoRelay` helper: `/user/state` GET, `/user/event` and `/user/init` POST | relay | not seen from the page; relay answers a fresh id with 404 `not initialized` (curl, 22:10 ET); POSTs not exercised |
| 559 | `/espn-summary`, card WP (`hydrateCardTelemetry`, up to 8 non-final cards) | relay | seen (CBB summary request in the NHL-portal capture window) |
| 691 | `/v2/games?sport=…&date=…` ×16 sports (`SPORTS_TO_FETCH`) | relay | seen; 147 games rendered |
| 694 | `/v2/games?sport=pga&date=…` | relay | seen in effect: PGA card rendered (screenshot only) |
| 695 | `/nhl/v1/score/now` | relay | seen |
| 696 | `/circadian/preview/{date}` | relay | seen; Brief text rendered |
| 697 | `/journalism/tonight` | relay | seen; Journal text rendered |
| 698 | `/wiki/trending` | relay | seen; 8 ratios, 4 card pills |
| 1151 | `/wc/bracket` (Projections option) | relay | not exercised |
| 1166 | ESPN standings in `loadProjections` | ESPN, direct | failed: CORS |
| 1365 | ESPN standings in `loadStandings` | ESPN, direct | failed: CORS (2 `net::ERR_FAILED` events across the two tabs, console line captured) |
| 1438 | WebSocket `/ws/game/{sport}/{id}` | relay | seen: NBA, NHL, MLS, CBB live portals; none for the final EPL portal |
| 1457 | Open-Meteo forecast | Open-Meteo | request issued; sandbox refused (403); unverified |
| 1458 | Open-Meteo air quality | Open-Meteo | same |
| 1472 | `/espn-summary`, portal | relay | seen: NBA, EPL, MLS, CBB, CFB portals |
| 1605 | ESPN injuries | ESPN, direct | failed on the NBA portal (`net::ERR_FAILED`); NHL outcome not captured |
| 1619 | `/nba-clutch/clutch_playoffs.json` | relay | seen; content not read |
| 1628 | `/nhl-gsax/playoffs.json` | relay | seen; goalie GSAx line rendered |
| 1637 | `/fpl/bootstrap-static` | relay | seen; content not read |
| 1647 | `/soccer-fbref/{sport}.json` | relay | seen for EPL and MLS; content not read |
| 1661 | `/nflverse/ngs-passing.json` | relay | not exercised: no NFL game |
| 1708 | `/mlb-stats/expected_stats.json` | relay | not exercised: no MLB game |
| 1717 | `/context/game/{id}` | relay | seen: NBA, NHL, EPL, MLS, CBB, CFB portals |
| 1747 | AI proxy `field-claude-proxy` | proxy | failed: 4 of 4 HTTP 400 |
| 1856 | EventSource `/live/ambient` | relay | seen: `SSE: Connected` |
| 1889 | `/push/subscribe` | relay | not exercised (user-initiated write) |

Beyond the call sites: `cdn.tailwindcss.com` is loaded as a runtime script (blocked here, substituted); each of the 16 sport fetches has a `.catch` that returns `{ games: [] }`, so a failed fetch and a sport with no games look the same to the page.

## 5. What it computes, against ADR-002 and LAB-FIRST-A

**Facts (no verdict, Rule 45).**
1. The dial lives in `localStorage.field_drama_dial` and no network call carries it (8 references, all local).
2. Stream and socket opens happen at page load and portal open. Push subscription is one button-driven path. No autonomous send was observed.
3. The state labels are named booleans computed in `classifyGame` with hardcoded thresholds. `dialLevel` (0 to 2) is derived from them and is never rendered.

**Flags for the owner (each is a fact, not a classification).**

A. **The same label names carry different rules than production's.**

| Label | Production | Prototype |
|---|---|---|
| VOLATILE | pre-game only, moneyline gap `>= 200` (`src/utils/odds.js`, `isVolatileMatchup`) | live, margin ≤ 2, NBA/CBB/NHL, any period (fires at 0–0) |
| MISSION | `game._gameImportance === 'series_deciding'` (`src/legacy/field.js`) | man advantage (`g.situation?.manAdvantage`) |
| CRUNCH TIME | period in `SPORT_CRUNCH_RULES` and margin ≤ 5 (`src/legacy/field.js`, `isCrunchTimeGame`) | period ≥ 4 (NBA/NFL/CFB), ≥ 3 (NHL), ≥ 2 (CBB) with margin ≤ 4; soccer ≥ 75' with margin ≤ 1; any period ≥ 5 or a shootout |

B. **`dialLevel` orders the card list for every user whatever the dial says, and picks the OTW game.** Order: status, then `dialLevel` descending, then sport priority, then start time. OTW is `FIRE` when a live game has `dialLevel >= 2`. `docs/ADR-002-CONTEXT.md` describes composite used for internal logic (sort order, polling cadence) with no user-visible output as LOW; here the order and the FIRE banner are user-visible. Not classified.

C. **Thresholds are hardcoded** in `classifyGame` (margin ≤ 4, ≤ 2, minute ≥ 75, period numbers); the dial only filters. Instance (pass 7 screenshot): the banner read `OTW · FIRE  St. Louis Blues @ Dallas Stars (3–6)  P3 11:49 · Late period · Close margin` and the card carried the CRUNCH TIME pill, a 3-goal NHL margin.

D. **The AI box's only guard is a system-prompt sentence** (`Never use hype words or watch recommendations`); no output filter exists. The box returns no answer today (D4), so the guard has never been exercised.

**LAB-FIRST-A facts.** `prototype.html` is 1,908 lines (127,146 bytes), created 2026-12-12, after the 2026-10-18 order, so the "not retroactive" clause does not apply. Computation inside it: `classifyGame`, the card sort, `pickReadableTeamColors` (luminance and colour distance), `mlToProb` (moneyline to probability), standings-to-bracket projection, streaming coverage and best-add counts, `hydrateCardTelemetry`. None of the 9 session docs mentions LAB-FIRST-A, BUILD-ON-A, a CC-CMD or an owner request, and no document records an owner ruling that places it in the client. Precedent in the laboratory: `client-sections-probe.yml` states it was moved there "on the owner's word (LAB-FIRST-A: new proofs belong in this repo)".

## 6. What the record can and cannot prove

**Can prove.** 20 commits to `prototype.html` on 12-12, `3d35893` at 16:46Z (11:46 ET) to `f544440` at 22:57Z (17:57 ET); 9 session docs, all named in HANDOFF part 19; during passes 1 to 6 the live file equalled the repo file; 19 of the 20 commits have a deploy-gate run on the same SHA (the 20th, `ab34924`, has none). A 21st commit, `0d0f892` (22:07 ET, another session), is outside these counts: its doc, `outbox/cc-session-2026-12-12-prototype-story-portal-right-drawer.md`, lists the changes and records no run of the page, and `HANDOFF.md` gained one line in the same commit.

**Cannot prove.**
- **Who asked for it, and against what.** No doc cites an owner request. The 30-item list was committed as `docs/ADR-002-UI-IMPROVEMENTS-30.md` (`9afd555`) at 21:35 ET, 3 h 38 min after the last prototype commit. The shell doc already says it demonstrates "the 30 ADR-002-compliant UI improvements (… 5-state OTW banner …)".
- **That any feature works.** Every "Verification (E2E)" line records identifiers present in the served page, for example `getCutlineBadge`, `renderStandingsTable`, `loadProjections`, `bracketTeamTodayChip` present: the Standings and Projections code of the two tabs that fail in a browser. 7 of 9 docs list identifiers as "present"; 1 says "deployed and verified live" with no detail; 1 has no verification line. 0 of 9 record a run of the page, a smoke count, a run ID or a committed artifact.
- **That the gate tested it.** The deploy gate fires on pushes of the four trigger files only, so all 19 gate runs that match one of the first 20 prototype commits were manual `workflow_dispatch` runs (the run for `0d0f892`, 49059917801, is a dispatch too). Its smoke asserts the structure of `index.html`; `smoke.js` has no assertion about `prototype.html`, the pre-commit hook lints `index.html` only, and the Rule 99 ratchet reads `.js`, `.mjs` and `.cjs`. One of those runs failed, `86deb91` at 22:30Z, on the step "Every recent session doc is named in HANDOFF" (that commit added the cbbd/cfbd session doc); the next run, 1 min 41 s later, passed. A green gate says the deploy happened, not that the page works.

**The owner's mock is a different artifact.** `docs/field_simplified_prototype.html` (saved 12-03) is headed "fixes overlap, duplicate live scores, inverted PL scores, clipped chips & stale promos" and carries 11 commented sections. The 12-12 build shares its name only. `docs/CC-CMD-2026-12-03-live-card-one-block-other-sports.md` is OPEN, blocked on an owner ruling about extending the mock's one-block rule to other sports; no 12-12 doc cites it. Each section against the build:

| # | Mock section | Observed in the build |
|---|---|---|
| 1 | In-flow OTW bar (never overlaps logo or brief) | not measured |
| 2 | Mobile-only intelligence strip (`[MOBILE-INTEL-A]`) | not measured |
| 3 | Summary bar: no false "EPL Final Day" in December | `Final Day` has 0 matches in the file |
| 4 | Live Ticker: soccer uses H2 instead of Q2 | soccer shows minutes (`42'`), no `Q2`; printed twice (D8) |
| 5 | Collapsed by default so games appear above the fold | not measured |
| 6 | Live NBA: single canonical score/clock | met on the NBA card (one score, one clock) |
| 7 | Premier League: home-first score matches title & recap | EPL card reads `Brentford @ Fulham 2–0`; the source prints every score away–home, so the score follows the `Away @ Home` title and is not home-first; recap not read |
| 8 | Tennis: wrapped chips, no right-edge clipping | the file has no tennis handling (0 matches for `tennis`, `atp`, `wta`); `SPORTS_TO_FETCH` has no tennis |
| 9 | Golf: formatted date instead of raw ISO | a PGA card rendered (event, round, broadcasts, top six); it prints no date |
| 10 | 2-Column Broadcast History | not measured |
| 11 | Date-gated Streaming Discovery | the counts include finals (10 of 16 OTA rows, D5) |

Observed or checked against source: 7 of 11 (rows 3, 4, 6, 7, 8, 9, 11). Not measured: 4 (rows 1, 2, 5, 10).

## 7. Method and coverage

- 7 scripted passes (6 on `f544440` at 21:41 to 21:58 ET, 1 portal-only pass on the live build at 22:18 ET), saved as `.txt` (so the Rule 99 ratchet does not count one-off probe code as repo code), plus one read-only curl at 22:10 ET (`/user/state`). Probe 1's tab section is void (tabs are `role=tab`, not buttons; the locators timed out); probe 2's My Teams step errored (the star glyph changed after the click, so the follow-up locator timed out, the click worked). Probe 3 re-ran both. In probe 3 the first Tab press began at the last-clicked "All Sports" button, so its 14-stop order is not from the top of the page; it is used only for focus-ring and focusability facts.
- **Coverage:** 30 of 30 items examined; 6 of 6 tabs opened; portals opened for NBA (live and final), NHL, CBB, MLS, EPL and CFB games; 80 of 147 cards rendered and inspected; 26 of 26 network call sites classified (section 4: 15 seen, 4 failed, 2 unverified, 5 not seen); 11 of 11 mock sections classified (7 observed, 4 not measured).
- **Not done:** rows other than 1, 21 and the focus part of 29 were not re-measured on the post-`0d0f892` build (the source diff touches only the portal, the card ring class and the open/close functions); picks, watch-open and push (they write production state); a long portal on mobile; an offline or relay-failure run; NFL and MLB telemetry (no games); the PGA card's text and layout (screenshot only); a runner re-measure of Open-Meteo and of the in-page ESPN failure; the real CDN stylesheet.
- Row 18's CORS finding was measured here today and matches the committed production artifact from 2026-08-16.

## 8. Files

`outbox/prototype-analysis-2026-12-12-probe1-desktop-mobile.json` to `…-probe6-ota-soccer-clock.json` (outputs), `…-probe-{conform,tabs,final,net,espn,ota}-script.txt` (scripts), and the screenshots `…-desktop-1280-approx-render.png`, `…-desktop-scrolled-1800px.png`, `…-mobile-390-approx-render.png`, `…-mobile-390-portal.png`, `…-standings-tab.png`, `…-projections-tab.png`. Pass 7 on the live build: `…-probe7-portal-after-0d0f892.json`, `…-probe-portal2-script.txt`, `…-portal2-desktop-drawer.png`, `…-portal2-mobile-peek.png`, `…-portal2-mobile-expanded.png`.

## 9. Next step (on the owner's word)

First run `git log origin/main -- prototype.html` and read the newest session doc: `prototype.html` changed under this analysis at 22:07 ET, so the CC-CMD builds on that session's work (BUILD-ON-A). Then file `docs/CC-CMD-2026-12-12-prototype-conformance.md` with D1 to D10 as Done Conditions, each with its artifact (a probe field that must change), then fix the eight that need no ruling in `prototype.html`, one commit each: the ESPN calls through the relay (injuries route probed first), `rank <= 25`, the card-cap notice, the AI call's `model` and error text, exact OTA matching with a state filter, `overflow-x` on `#app`, the `Live` label, the soccer clock. Hold for the owner: D9 (what "curated major leagues" means), D10 and the spec gaps (whether the 30-item list is the target at all), the ADR-002 flags A to D, and LAB-FIRST-A placement. About 60 minutes.
