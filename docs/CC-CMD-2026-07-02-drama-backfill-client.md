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
