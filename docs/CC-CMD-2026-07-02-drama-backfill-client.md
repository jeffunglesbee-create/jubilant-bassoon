# Claude Code Command — Retroactive Drama Backfill

**Branch:** main — commit directly, do not create a feature branch or PR.

git pull. Read CLAUDE.md.

Write findings to outbox/cc-drama-backfill-2026-07-02.md.

## CONTEXT

Real, confirmed 2026-07-02: `drama_peak` is NULL for 128 completed games.
Root cause: the existing archival trigger (`if (_gameId && dramaPeak > 0)`
near line 36566, `dramaPeak` read from `localStorage`) only fires if a live
session was open long enough to accumulate samples. For one user, that's
true for a small fraction of games — structurally, not accidentally,
degraded since at least 2026-06-20.

**The fix does NOT touch RUWT/ADR-002 at all** — the relay's role is
unchanged (serve facts, store whatever the client computes and sends). What
changes: the client can now compute drama for a completed game it never
watched live, by replaying the **exact existing** `dramaScoreLive()`
function (confirmed real, line ~23010 — score-differential + period/clock
urgency, NOT a probability or momentum score) against real historical game
state, instead of requiring live-accumulated samples.

**Real data sources confirmed live 2026-07-02, not assumed:**
- **MLB**: ESPN's summary endpoint (`site.api.espn.com/.../summary?event=X`)
  has a real `plays[]` array — confirmed 505 real entries for a real game,
  each with `homeScore`, `awayScore`, `period.number`, and real `wallclock`
  timestamp. This is exactly `dramaScoreLive()`'s required input shape
  (`homeScore`, `awayScore`, `period`) — the client can call the *same
  function*, fed historical snapshots instead of live ones, and get
  results consistent with what live tracking would have produced.
- **Soccer**: ESPN's `keyEvents[]` does NOT carry running score directly —
  confirmed via a real check. It has `scoringPlay: true/false`, `period`,
  `clock`, `wallclock` per event. Running score must be **reconstructed**
  by iterating events in order and incrementing the scoring team's tally on
  each `scoringPlay: true` entry — this is real, doable, but is
  reconstruction, not a direct field read. Do not skip this step or assume
  a score field exists that doesn't.
- **BSD's `momentum` array was investigated and correctly rejected** for
  this purpose — it doesn't match `dramaScoreLive()`'s actual input
  requirements (score/period/clock, not a momentum index). Do not use it
  here; it was the wrong data source for this specific fix, confirmed by
  reading the real formula before building against it.

## PRE-BUILD PROBE (Rule 87)

```bash
grep -n "function dramaScoreLive" index.html
sed -n '23010,23110p' index.html   # confirm current exact formula, all sport branches, hasn't changed
grep -n "function recordDramaHistory\|function getDramaHistory\|function getDramaPeakWithTime\|function getDramaSustained\|function getDramaTrend" index.html
grep -n "dramaPeak.*localStorage\|_relayBase + '/archive/drama'" index.html   # confirm exact current trigger site, line numbers may have shifted
```

Confirm `dramaScoreLive()`'s real signature and all sport-specific branches
are unchanged from what's documented above before building the retroactive
replay — this doc's understanding of the formula could be stale by the time
this executes.

## TASK 1: New function — `computeDramaRetroactive(historicalStates, sport)`

Takes an array of `{homeScore, awayScore, period, clock}` snapshots
(reconstructed from ESPN data per sport, see Task 2/3) and replays
`dramaScoreLive()` against each snapshot in sequence, building the same
`{t, s, p}`-shaped history array `recordDramaHistory()` would have built
live — except `t` here is the real historical `wallclock` timestamp from
the source data, not `Date.now()`. This lets the *existing* `getDramaHistory
`/`getDramaPeakWithTime`/`getDramaSustained`/`getDramaTrend` functions work
unmodified against the reconstructed history — do not reimplement peak/
sustained/trend logic separately; reuse what already exists by feeding it
the right shape.

**Do not persist this reconstructed history to localStorage** — it's a
one-time computation for backfill, not live tracking. Compute in memory,
derive the final `drama_peak`/`drama_arc` payload, POST it, discard.

## TASK 2: MLB retroactive state reconstruction

Fetch `https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/summary?event={espn_event_id}`
(same ESPN base already used elsewhere in this file — confirm the exact
existing constant/pattern via probe, don't hardcode a new one). Map
`plays[]` directly:
```javascript
const states = (data.plays || []).map(p => ({
  homeScore: p.homeScore, awayScore: p.awayScore,
  period: p.period?.number, clock: '', // MLB dramaScoreLive doesn't use clock, only period
  t: new Date(p.wallclock).getTime(),
}));
```
Verify `dramaScoreLive()`'s MLB branch really only needs `period` (extra
innings threshold) and not `clock` — confirmed in this doc's context above
(`period>=10`/`>=9`/`>=7` checks, no MLB clock parsing) — but re-confirm
against the probe output, not this doc alone, since formulas can drift.

## TASK 3: Soccer retroactive state reconstruction

Fetch the ESPN soccer summary equivalent for the real `espn_event_id`.
Iterate `keyEvents[]` in order, reconstructing running score:
```javascript
let homeScore = 0, awayScore = 0;
const states = (data.keyEvents || []).map(e => {
  if (e.scoringPlay) {
    // Determine which side scored -- verify the real field for this
    // during PRE-BUILD PROBE (likely e.team.id compared against the
    // game's home/away team IDs; do not assume the field name without
    // checking a real keyEvents entry for a real goal first).
    if (/* home team scored */) homeScore++; else awayScore++;
  }
  return { homeScore, awayScore, period: e.period?.number,
           clock: e.clock?.displayValue || '', t: new Date(e.wallclock).getTime() };
});
```
**This task has a real unresolved gap, stated honestly:** which field
identifies the scoring team on a `keyEvents` entry was not confirmed in
this session — only that `scoringPlay: true/false` exists. Resolve this
during PRE-BUILD PROBE against one real completed match with a known real
scoreline (e.g., England 2-1 Congo DR, event 760495, confirmed real result
this session) before writing the reconstruction loop — verify the computed
final `homeScore`/`awayScore` matches 2-1 before trusting the loop for any
other match.

## TASK 4: Discovery + backfill loop

On app open, fetch `GET {relayBase}/archive/drama-missing?limit=3` (the
relay endpoint from the companion CC-CMD in field-relay-nba — confirm it's
deployed before this ships, real cross-repo dependency). Cap at 3 per
session — same conservative, rate-limit-conscious pattern already used
elsewhere in this codebase (`slice(0, 3)` per-league cap seen in the
existing multi-league scoreboard fetch). For each returned game: fetch the
sport-appropriate historical state (Task 2 or 3), run Task 1's retroactive
computation, POST the result to `/archive/drama` exactly as the existing
live path does (same endpoint, same payload shape, no relay change needed
for this part).

**Do not block app startup on this.** Fire-and-forget per game, same
`keepalive: true` / `.catch(() => {})` pattern as the existing live drama
POST — this is best-effort backfill, not a critical path.

## TASK 5: Verification

```bash
node --check <extracted script block>   # or existing smoke.js pattern for this file
```

Cannot fully verify end-to-end from the CC sandbox (needs live ESPN fetches
+ a real relay round-trip). Done condition: syntax valid, and the MLB
reconstruction inline-tested against event 401815989 (Rays 4, Royals 0 —
real confirmed result this session) produces a final state matching that
score before relying on it for any other game.

**Chat-side follow-up (not checkable by CC):** trigger the backfill flow for
a few real games from the 128-game backlog, confirm `drama_peak` actually
lands in D1 for each, and confirm the computed values are plausible (not
all identical, not all zero) before considering the backlog genuinely
addressed.

## TASK 6: Outbox manifest (last task)

State explicitly: what field actually identifies the scoring team in a real
soccer `keyEvents` entry (Task 3's stated gap, resolved or not), the real
MLB inline-test result against event 401815989, and confirm no more than 3
backfill POSTs fire per app session.

---

## ADDENDUM 2026-12-04: what the deployed loop does, measured by the Layer 3 attribution probe

Added here and not filed as a new CC-CMD (BUILD-ON-A): this CC-CMD covers the function. Source: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, Task 5 (F03 and F10 name the URL of every non-2xx response).

**Status of this addendum: OPEN.** Nothing in this CC-CMD is reverted, held or voided. Task 4 is built (`runDramaBackfillDiscovery` and `_backfillOneDramaGame`, `src/legacy/field.js`); this records two defects in how it is wired, and the done condition that closes them.

### Evidence (Rule 73: date, method, conditions)

1. **Page side, 2026-12-04.** Playwright Chromium on a GitHub runner, 3 loads of the deployed page per variant (F03-shaped and F10-shaped), every response recorded with its URL: `outbox/layer3-attribution-probe-2026-12-04.json`, run 47244149848. Per load, 12 requests `GET /espn-summary/sports/soccer/fifa.world/summary?event=<numeric id>` answer **404** (`espn-summary returned 404`, `x-relay-error: espn-summary-404`) and 1 request with `event=golf_401850982` answers **400** (`espn-summary-400`): 36 and 3 over the 3 loads of each variant. Earlier runs the same day showed the same counts (run 47238625528 onward); only the artifact of 47244149848 was re-read for this addendum.
2. **Source side, 2026-12-04.** D1 `field-archive`, the selection `/archive/drama-missing` uses (`field-relay-nba` `src/index.js` line 13745 at origin/main `33ca5628`): `SELECT sport, COUNT(*) FROM regular_season_games WHERE drama_peak IS NULL AND home_score IS NOT NULL GROUP BY sport` returns NBA 9, NHL 3, MLS 2, EPL 1, golf 1: 16 rows, all dated 2026-12-02 or 2026-12-03, and the golf row's `espn_event_id` is not numeric. The 12 404s a load are the NBA and NHL rows, the 400 is the golf row.
3. **Code side, HEAD 2026-12-04.** `_backfillOneDramaGame(g)` sets `isMLB` from the row's sport and sends every other row to `fetchSoccerHistoricalStates(g.espn_event_id)` with no league, so the default slug `fifa.world`. The retroactive path has two state reconstructors only (`fetchMLBHistoricalStates`, `fetchSoccerHistoricalStates`) and `computeDramaRetroactive` is called with `'mlb'` or `'soccer'` and nothing else.

### Defects

- **D-1, sport routing.** A row of a sport with no reconstructor (NBA, NHL, golf today) is requested from the soccer summary path: 13 requests a load that cannot produce a score. `fetchSoccerHistoricalStates` already takes a `league` argument that its only caller never passes, so the MLS and EPL rows also go to `fifa.world`. Those three rows did not appear among the non-2xx responses, so ESPN answered them on that path; whether the arcs reconstructed from a slug that is not theirs are right is NOT shown.
- **D-2, the cap is spent on rows nothing here can clear.** The route is `ORDER BY date DESC LIMIT min(20, N)` over every sport and the client asks for 20 (`?limit=20`, `slice(0, 20)`). This CC-CMD's Task 4 said 3, and the client's own comment above `runDramaBackfillDiscovery` still says "capped at 3". Today 16 rows are missing, which is under the cap, so nothing is crowded out yet. A row of a sport with no reconstructor can only be cleared by a live session that posted `drama_peak`, so each day's unscored NBA and NHL rows stay in the list and the newest 20 fill with rows this loop cannot clear. That is inferred from the selection and the daily flow of rows; it is NOT measured.

### Recommendation (the owner's standing "go with Claude's best recommendation")

Relay first (Rule 70, ATOMIC-A): `GET /archive/drama-missing?limit=N&sport=A,B` adds `AND sport IN (...)`, a selection with no computation, documented in `CONTRACTS.md`. Then the client asks for the sports it can reconstruct (MLB and the soccer leagues the archive holds), passes each row's league to `fetchSoccerHistoricalStates`, and does not request a row whose sport it does not know (`captureFieldError`, no fetch). A client-side filter of the unfiltered list is the band-aid Rule 64 describes and leaves D-2 in place.

### Done condition (Rule 89: the artifact is a probe output, not a statement)

`node scripts/layer3-live-probe.mjs --probe attribution --reps 3`, run on a runner by `layer-suites-probe.yml`, prints no `espn-summary` response with a status of 400 or more. The `KNOWN_RESPONSES` entries `drama-backfill-non-soccer-404` and `drama-backfill-non-numeric-id-400` in `field_browser.test.js` are DELETED in the same commit (they cannot be detected stale by the suite, because a soccer row legitimately answers 2xx on the same path), and F03 and F10 stay green without them.

---

## ADDENDUM 2026-12-12: the client's soccer path has the runner's tally guard and 7-day window

Added here and not filed as a new CC-CMD (BUILD-ON-A): this CC-CMD covers the function. The decision is the owner's, 2026-12-12, "runner's protections", option (b) of Task 5 in `field-relay-nba` `docs/CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard.md`; the proof is in `field-laboratory` (LAB-FIRST-A).

**Status of this addendum: DONE for what it covers.** Nothing in this CC-CMD is reverted, held or voided. The 2026-12-04 addendum's D-1 (sport routing) and D-2 (the 20-row cap) are still OPEN and are not touched by this change.

### What changed (`52a50568b`, SW `2026-12-12b`, `src/legacy/field.js` only; `index.html` is its sync)

- `fetchSoccerHistoricalStates(espnEventId, league, storedFinal)` returns no states when the last rebuilt state differs from the archive row's final on either side (strict equality, no coercion: a null, string, fraction or absent stored score equals no count). `_backfillOneDramaGame`, its only caller, always passes `{ home: g.home_score, away: g.away_score }`. The row stays NULL for the relay's runner.
- `_backfillOneDramaGame` returns before any read for a non-MLB row dated before today's UTC day minus `SOCCER_BACKFILL_DAYS` (7). MLB is not touched. The window covers the whole non-MLB branch because the client has no sport classifier: of the 559 NULL rows read in D1 on 2026-12-12, 476 are older than 7 days, 25 of those MLB, so 451 non-MLB rows (MLS 424, La Liga 6, WNBA 16, IPL 2, EFL Trophy 2, PGA Tour 1) are no longer requested by this path.
- No client counterpart to the runner's penalty-goal filter: the client counts ESPN's own `scoringPlay` flag. Read 2026-12-12, run 49013881361: 449 of 2,325 stored finals carry an event typed `Penalty - Scored`, and 0 of those events lack the flag.

### Evidence (Rule 73: date, method, conditions)

1. Laboratory `scripts/check-client-soccer-reader.mjs`, which slices these functions out of `field.js` and runs them: 51 fixtures (18 fail on the text before this change), 38 breaks of the library and of this text, each caught; log `outbox/client-soccer-reader-selftest-20261212.log` in the laboratory.
2. `smoke.js` DRAMA-BACKFILL-004 pins the five pieces of text; broken five ways in a copy of `index.html`, each turns exactly that assertion red, the unmutated control is green (1325 passed, 0 failed).
3. Deploy gate run 49012831195 `success`; its Confirm step: `live site confirmed serving 2026-12-12b`. Laboratory run 49013881361: the served page carries all five tokens exactly once (`checked 5 of 5 guard tokens`), and `checked 2325 of 2325`, 0 would be written with a differing final.

### What this does not show

`refused 0` of 2,325 on real data means nothing differed to refuse; the refusals are shown by the fixtures. Whether `F03` and `F10` of Layer 3 see fewer `espn-summary` 404s is not measured: NHL, NBA, golf and CFB rows inside the window (all 0 of 16, 9, 1, 1 older than 7 days) are still requested from the soccer path, so the `drama-backfill-non-soccer-404` entry stays accurate and is not deleted here.

---

## ADDENDUM 2026-12-18: the client asks the relay for the sports it can rebuild, and refuses a game whose events span more than 6 hours

Added here and not filed as a new CC-CMD (BUILD-ON-A): this CC-CMD covers the function. The decision is the owner's, 2026-12-17, "2b" of "1a. 2b. 3b." (keep the client's backfill and finish it). The rulings, the relay's side and each item's done condition are in `field-relay-nba` `docs/CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard.md`, sections "Rulings of 2026-12-17" and "Built 2026-12-17 (2b and 3b)"; the proofs are in `field-laboratory` (LAB-FIRST-A), session doc `outbox/cc-session-2026-12-18-lab-client-reader-span.md`. The relay deployed first (ATOMIC-A).

**Status of this addendum: DONE for what it covers.** Nothing in this CC-CMD is reverted, held or voided. The 2026-12-04 addendum's D-1 (sport routing) and D-2 (the 20-row cap spent on rows nothing here can clear) are answered, and its done condition holds as read on 2026-12-18 (Evidence 5 and 6). One reading cannot be made yet, because no row of a listed sport is NULL; its unblock criteria are in the last section.

### What changed (`src/legacy/field.js` only in both commits; `index.html` is its sync)

- **The span cap, `b97ef091` (SW `2026-12-17a`).** `fetchSoccerHistoricalStates` returns no states when the wallclocks of the kept key events span more than 6 hours, after the tally comparison; the row stays NULL for the relay's runner. N = 6 h was declared before the measurement. Laboratory run 50191673306 read 2,409 of 2,412 stored scored soccer finals (3 reads failed, HTTP 403): p50 1.89 h, p90 2.00 h, p99 2.67 h, p99.9 3.81 h, max 1,448.54 h. Two of the 2,409 span more than 6 h: La Liga 2026-12-09, event 401882849, 1,448.54 h over 17,397 states; UEFA Europa Conference League 2025-10-24, event 757986, 22.10 h over 273 states.
- **The routing, `ca75405e` (SW `2026-12-17b`).** `DRAMA_BACKFILL_SPORTS` holds MLB and 19 soccer labels: FIFA World Cup, EPL, MLS, UEFA Champions League, UEFA Europa League, UEFA Europa Conference League, each of those three with ` Qualifying` appended, EFL Championship, EFL League One, EFL League Two, EFL Cup, EFL Trophy, FA Cup, La Liga, Serie A, Bundesliga, Ligue 1. The discovery request is `GET <relay>/archive/drama-missing?limit=20&sport=<the 20 labels, comma-joined and URL-encoded>`, and the relay applies the filter before its cap of 20. `_backfillOneDramaGame` returns before any read for a row whose sport is not on the list, after `captureFieldError('archive:drama-backfill-unknown-sport', …, false)`. The two `KNOWN_RESPONSES` entries `drama-backfill-non-soccer-404` and `drama-backfill-non-numeric-id-400` are deleted from `field_browser.test.js` in the same commit; `git grep` for either id outside `docs/` and `outbox/` finds nothing.
- **Not done, on a measurement: the league is not passed to `fetchSoccerHistoricalStates`.** The 2026-12-04 recommendation said to pass it. The relay CC-CMD's D2 (its Rule 100 correction) keeps the default slug `fifa.world`: where both slugs answered, 48 of 48 pairs gave identical key events and an identical reconstruction, and EFL Cup's own slug is refused by the relay (12 of 12, HTTP 403 `espn-summary-path-not-whitelisted`). D-1 is routing by sport only.

### Evidence (Rule 73: date, method, conditions)

1. **Relay first.** Deploy RELAY Worker run 50195268335 (head `1c59cda`, which holds the filter's code commit `88ef266`): `success`, 2026-12-18 01:23Z, before `ca75405e` (01:43Z). The filter's answers on rows were judged live by the laboratory's `scripts/probe-drama-missing-sport-filter.mjs` at 03:03Z: `checked 26 of 26 cases: 26 PASS`, row level judged on 5 unfiltered rows of 2 sports, the cap not in play (`outbox/drama-missing-sport-filter-probe-20261218T030330Z.json` in the laboratory, commit `37d4ccea`). `CONTRACTS.md` was synced here in `314413f4` (identity run 50195811781, `success`).
2. **Deploy.** Deploy gate run 50193501413 (`b97ef091`): `live site confirmed serving 2026-12-17a (attempt 2)`. Deploy gate run 50203615646 (`ca75405e`), Confirm step: `✅ Deployed ca75405efd79a6c5db4ba407d57c72450e293163 — live site confirmed serving 2026-12-17b (attempt 2)`.
3. **The served page, read 2026-12-18 between 03:10Z and 03:12Z** by a same-origin `fetch('/')` in a headless browser (the handoff tool's `browser_extract`, which runs from a Cloudflare IP; this sandbox cannot reach the site): 2,105,230 characters; `SW_VERSION = "2026-12-17b"` in the page; the text `archive/drama-missing` once, and that one site reads `` `${relayBase}/archive/drama-missing?limit=20&sport=${encodeURIComponent(DRAMA_BACKFILL_SPORTS.join(","))}` ``; `archive:drama-backfill-unknown-sport` once; `DRAMA_BACKFILL_SPORTS` three times (declaration, request, guard).
4. **Tests.** `smoke.js` DRAMA-BACKFILL-003 (the request text), -005 (the cap) and -006 (the 20 labels in order, and the guard): 1369, then 1370, then 1371 passed with 0 failed; read again on this tree on 2026-12-18, `1371 passed, 0 failed`. The cap's text was broken 5 ways and the routing's text 12 ways in copies of `index.html`; each turned exactly the assertion declared for it red (5 of 5, 12 of 12) and the unmutated control stayed green. Laboratory `scripts/check-client-soccer-reader.mjs`: 104 of 104 (96 of 104 before the routing change, red on exactly the eight fixtures declared first). Laboratory comparison over the served page, run 50200154942 (dispatched 01:19Z, SW `2026-12-17a`): 8 of 8 guard tokens found exactly once, `checked 2432 of 2432`, the client would write a differing final for 0 of 2432 read games (refused 2), 2 of 2432 span more than 6 h, N stands.
5. **The done condition of the 2026-12-04 addendum, as read.** `layer-suites-probe.yml`, dispatched on `main`, run 50213702155 (2026-12-18 03:00:03Z to 03:06:58Z, head `0add061c`): `node scripts/layer3-live-probe.mjs --probe attribution --reps 3` printed 9 of 9 page loads and rows for three relay paths only (`/archive/upsets`, `/mls/stats/v1/matches`, `/user/state`, each 404); the job log holds the word `espn-summary` 0 times, and the artifact `outbox/layer3-attribution-probe-2026-12-18-50213702155-1.json` holds 30 failing responses, none of them to it. F03 and F10 stay green without the two entries: smoke run 50203615601, Playwright job 154833779851, F03 6.4 s and F10 2.7 s passed; its known non-2xx lines are `user-state-not-initialized (documented) x2`, `archive-upsets-no-route (known-defect) x1` and `mls-stats-v1-matches-not-found (known-defect) x2`, with no `drama-backfill-*`; `38 pass · 0 fail · 4 skip · 0 flaky`.
6. **That reading discriminates; an earlier one did not.** Before the change, the artifact of run 48560628276 (2026-12-10) shows 2 `espn-summary` 404s a load in all 9 loads, 18 in all. An earlier reading after the change, run 50207215970 (02:10Z to 02:17Z), also shows none, and proves nothing about the routing: D1 held 0 NULL finals at 01:27Z and 02:01Z, so the old routing had no row to send either. Run 50213702155 was dispatched while the unfiltered list `GET /archive/drama-missing?limit=20` held 5 NULL finals of sports outside the list (NHL 401892951, 401892950 and 401892946; NBA 401910131 and 401910130; all dated 2026-12-17, inside the 7-day window), read at 03:00:01Z before the run, about every 25 s until 03:07:16Z, and at 03:09:49Z after it: the same 5 rows each time. The client's own request (the 20 labels) returned 0 rows at the first and the last read. Under the 2026-12-04 routing each of those 5 rows is a request to the summary path under `fifa.world`, in parallel.
7. **The maintenance rule is checked.** Laboratory `scripts/check-client-drama-sports.mjs` (commit `b4288add`; the `client-soccer-reader` job of verify run 50212179909 `success`): `checked 20 client labels … 19 of 19 relay soccer labels: 19 are on the list, 0 left out by name, 0 neither`, `verdict: PASS`; self-test 39 of 39; its mutation harness 72 of 72 caught, 74 of 74 mutants applied. A league enters `DRAMA_BACKFILL_SPORTS` only after its events are shown readable on the default slug, and the check fails when a soccer label the relay writes is on neither the list nor named as left out.

### What this does not show

- **No row of a listed sport has gone through the path on the deployed page.** The client's request returned 0 rows at every read, so `_backfillOneDramaGame` has run on real rows only in the laboratory's fixtures and its comparison over stored finals. No client write has landed: the relay CC-CMD reads `drama_arc LIKE '{%'` at 0 of 7,796 rows on 2026-12-17 after 23:12Z.
- The attribution artifact lists failing responses only, so the filtered request's own `200` is not in it. That the page sent the filtered request in those 9 loads is read from the served text (Evidence 3), not from the run.
- D-2 is answered by the relay applying the filter before its cap. A list of more than 20 listed-sport rows has not been seen (the probe's cap property needs 20 rows, or the D1 counts, and was not in play).
- That a reconstruction on the default slug equals the competition's own is measured for the 48 pairs of 2026-12-11 (arm C of the relay CC-CMD), not for every league on the list.

### Waiting (Rule 74)

Waiting: the first NULL final of a listed sport. Blocked by: none exists (0 rows at 03:00:01Z and 03:09:49Z on 2026-12-18). Unblocked when the command below prints 1 or more, run from the repository root; it reads the 20 labels from `src/legacy/field.js`, so it stays right when the list changes:

```
L=$(node -e 'const s=require("fs").readFileSync("src/legacy/field.js","utf8");const m=s.match(/DRAMA_BACKFILL_SPORTS\s*=\s*\[([\s\S]*?)\]/);process.stdout.write(encodeURIComponent([...m[1].matchAll(/\x27([^\x27]+)\x27/g)].map(x=>x[1]).join(",")))')
curl -s "https://field-relay-nba.jeffunglesbee.workers.dev/archive/drama-missing?limit=20&sport=$L" | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log("rows the client is given:",(d.games||[]).length)'
```

(Run as written at 2026-12-18 03:19Z: `rows the client is given: 0`, exit 0.) Then, in this order: (1) dispatch the attribution probe, `gh api -X POST repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/layer-suites-probe.yml/dispatches -f ref=main`, and read its artifact for an `espn-summary` row with a status of 400 or more; the page's `200` answers are not in a failing-only artifact, so a row there means a listed league whose events the default slug does not serve, and that label leaves `DRAMA_BACKFILL_SPORTS` in its own commit and is named as left out in the laboratory check; (2) the write itself is read by the owner's scheduled task of the relay CC-CMD's 3b, which counts `drama_arc LIKE '{%'` daily and reports to the owner when it is above 0.
