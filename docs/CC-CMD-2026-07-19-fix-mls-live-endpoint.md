# CC-CMD — Fix fetchMLSLive: stop using /v1/matches, use matches/seasons/{id}

**Date:** 2026-07-19
**Repo:** jeffunglesbee-create/jubilant-bassoon (sole)
**Branch:** main — commit directly. No PRs.

git remote get-url origin | grep -q jubilant-bassoon || { echo "WRONG REPO"; exit 1; }; git log --oneline -5

---

## CONTEXT — real, directly verified findings, not assumptions

Direct investigation tonight (live `curl` probes, both against `stats-api.mlssoccer.com`
directly and through the relay) confirmed:

- `/v1/matches` genuinely requires real authentication FIELD does not have —
  confirmed via `x-amzn-errortype: MissingAuthenticationTokenException` in the
  real response headers, consistent across repeated tests, both direct and
  through the relay.
- `/matches/seasons/{id}?match_date={date}` genuinely works with a real 200 and
  real, current data — confirmed directly (a real World Cup Final match, Spain
  vs. Argentina, returned correctly for today's real date), both direct and
  through the relay, using the relay's own already-allowlisted prefix
  (`/matches/seasons/` is already in `MLS_STATS_ALLOWED_PREFIXES` — no relay
  change needed).
- `fetchMLSLive()` (`src/legacy/field.js` ~L17934) is the only real call site
  for `/v1/matches` anywhere in the client — confirmed via direct grep, zero
  other matches. It is also confirmed to have zero real callers itself (a
  second grep for `fetchMLSLive(` found only its own definition) — this is
  real, well-designed, but currently dead code, not a live feature silently
  failing for real users right now.
- The real, correct season ID is already defined in scope, one line above
  the function: `const MLS_SEASON_2026 = 'MLS-SEA-0001KA';` (currently unused
  by this function).

**Real, explicit scope boundary: this CC-CMD fixes the broken endpoint inside
`fetchMLSLive()` only. It does NOT wire this function into any live render
path.** Whether FIELD should use this as an active live-MLS-data source
(supplementing or replacing the existing, working ESPN-based
`fetchSoccerFixtures` path) is a separate, real product decision, not made
here — don't make it unilaterally as part of this fix.

---

## PRE-BUILD PROBE BLOCK

```bash
git log --oneline -5
grep -n "async function fetchMLSLive" src/legacy/field.js
grep -c "fetchMLSLive(" src/legacy/field.js
# Re-confirm real, current season ID is still correct — seasons can roll over
grep -n "MLS_SEASON_2026" src/legacy/field.js
node smoke.js index.html 2>&1 | tail -3
```

Re-confirm `MLS_SEASON_2026`'s real, current value is still accurate before
using it — this doc's own reference (`MLS-SEA-0001KA`) was confirmed live
tonight, but re-verify directly rather than trust this note alone if any
real time has passed.

---

## TASK 1 — Fix the URL construction

Replace the real, current `/v1/matches?match_date%5Bgte%5D=...&match_date%5Blte%5D=...`
construction with `/matches/seasons/${MLS_SEASON_2026}?match_date=${today}`.

**Real, important structural difference to handle correctly:** the old path
took a date *range* (gte/lte) in one request; the new, real endpoint takes a
single `match_date` value per request. The function's own existing dual-date
loop (ET vs. UTC, `datesToFetch`) already iterates per-date — confirm this
maps cleanly onto the new endpoint's single-date parameter without needing
structural changes beyond the URL itself.

**Real response shape check:** confirm the real, actual response field name
for the match list — this doc's own probe saw a top-level `"schedule"` key
(matching the function's own existing `d.schedule || d.matches || d || []`
fallback chain, which should already handle this correctly, but verify
directly against a real response rather than assume).

## TASK 2 — Real, direct verification

```bash
# Real, direct test of the real endpoint with today's actual date
curl -s "https://field-relay-nba.jeffunglesbee.workers.dev/mls/stats/matches/seasons/MLS-SEA-0001KA?match_date=$(date -u +%Y-%m-%d)"
```

Confirm the real response genuinely contains real match data (or a real,
valid empty schedule if no real MLS games are scheduled for today — don't
treat an empty-but-valid response as a failure).

## TASK 3 — Confirm the fix doesn't change any live behavior

Since `fetchMLSLive()` has zero real callers, this fix should have zero
observable impact on the live app — confirm via smoke (958/0, or current
real count) and a real live content check that nothing else changed.

---

## DONE CONDITION

`fetchMLSLive()` genuinely uses the real, confirmed-working
`/matches/seasons/{id}?match_date={date}` endpoint instead of the broken
`/v1/matches` path, verified via a real, direct probe returning genuine data.
The function remains uncalled (not wired into any render path) — this is a
correctness fix to dead code, not a new feature activation.

**Confidence scoring:**
- TASK 1 (50 pts): real, correct URL fix, structural date-handling confirmed sound
- TASK 2 (30 pts): real, direct verification against actual live data
- TASK 3 (20 pts): confirmed zero behavioral change to the live app

Do not commit unless confidence >= 95. If score < 95, report verbatim and stop.

---

## ADDENDUM 2026-12-04: the premises of this CC-CMD no longer hold, and Task 1 as written cannot work

Added here and not filed as a new CC-CMD (BUILD-ON-A). Source: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, Task 5 (Layer 3 names the URL of every non-2xx response and found 12 of them a page load on this route).

**Status of this addendum: OPEN, STAGED fix (Rule 74 criteria below).** Nothing in this CC-CMD is reverted, held or voided, and the fix it orders was not applied: `fetchMLSLive` still builds `/v1/matches?...` (`src/legacy/field.js` 20186-20254, HEAD 2026-12-04).

### What the CONTEXT above says, and what was measured (Rule 73: date, method, conditions)

All rows: 2026-12-04, probe D of `layer-suites-probe.yml` on a GitHub runner, one request per 1.1 s, `outbox/layer3-requests-probe-2026-12-04.json` (run 47244149848). Off-season: the 2026 MLS season is over, so "today" has no matches.

| claim in CONTEXT | measured |
|---|---|
| `/v1/matches` "requires real authentication ... `MissingAuthenticationTokenException`" | `stats-api.mlssoccer.com/v1/matches` (bare) and the URL as `fetchMLSLive` builds it (`match_date[gte]`, `match_date[lte]`, four `include=`) both answer **404** `{"message":"Endpoint Not Found"}`. A different status and body from the one CONTEXT records; which is the vendor's current behavior is what these two rows are, and the old reading was not re-run. The path `/competitions` answers 200 from the same host, so the host is up and rejects this path, not every path. |
| `fetchMLSLive` "has zero real callers ... currently dead code" | **It is called at boot.** `src/legacy/field.js` line 22410: `setTimeout(fetchMLSLive, 800)`. The probe's grep `fetchMLSLive(` cannot match a reference written without parentheses (1 match for 3 references). On the deployed page Layer 3 counted 12 requests to `/mls/stats/v1/matches` over the 3 loads of its F03 variant, all 404 (`outbox/layer3-attribution-probe-2026-12-04.json`); its F10 variant (`?debug=1`) recorded none in its 3 loads, which was not investigated. The function skips a non-ok answer silently (`if (!r.ok) continue;`), so nothing reaches the user or `_fieldErrors`. |
| `/matches/seasons/{id}?match_date=D` "works with a real 200 and real data" | True: `.../matches/seasons/MLS-SEA-0001KA?match_date=D` answers **200** `{"schedule":[...]}` for 2026-10-17 (10 rows), 2026-10-24 (7), 2026-11-07 (8). The rows include other competitions on the same date (2026-10-17 carries `MLS NEXT Pro - Playoffs`, `competition_id` MLS-COM-000004). |
| "the function's existing `d.schedule || d.matches || d || []` chain should already handle this" | The list is found. **Nothing after it works**, see below. |

### Why Task 1 as written yields zero matches, silently

The first row of each of the three lists (only first rows were recorded, not all 25) has 39 or 40 top-level keys, 37 of them common to all three: `competition_id, competition_name, competition_type, end_date, away_team_id, away_team_name, home_team_id, home_team_name, home_team_short_name, home_team_three_letter_code, away_team_short_name, away_team_three_letter_code, match_scheduled, match_day, match_day_id, match_id, match_type, planned_kickoff_time, season, season_id, stadium_id, stadium_name, neutral_venue, start_date, date_quality, official_information, match_date_time_status, section_name, competition_label, series_type, competition_name_french, result, away_team_goals, home_team_goals, match_status, minute_of_play, stadium_city`. The 2026-10-17 row (a playoff) adds `away_team_seed`, `home_team_seed`, `bracket_structure_id`; the other two add `sub_league` and `stadium_country`.

`fetchMLSLive` reads, per row: `m.game_id || m.opta_id` (neither is a key; the row has `match_id`), `m.home_club.opta_id`, `m.away_club.opta_id`, `m.home_club_match.score`, `m.away_club_match.score`, `m.period`, `m.is_final`, `m.minute_display`. **None of these is a key of a season-endpoint row.** The dedup loop does `const gid = m.game_id || m.opta_id; if (!gid || ...) continue;`, so with the URL swapped every row is skipped and `allMatches` stays empty: a 200 with data, and an empty result. The `include=home_club_match ...` parameters belong to `/v1/matches`, which is the path that no longer answers.

What the season row does carry, by name: `home_team_goals`, `away_team_goals`, `match_status`, `minute_of_play`, `result`, `match_id`, `home_team_name`, `home_team_three_letter_code`, `planned_kickoff_time`. The VALUES of `match_status`, `minute_of_play` and `result` (their vocabulary, and what a live match looks like) are NOT measured: only key names were recorded.

### The fix, STAGED (Rule 61 and Rule 74)

- **What is staged.** `fetchMLSLive` reads the season endpoint and maps its own fields: identity from `match_id` and `home_team_*`/`away_team_*` (the `espnScores` key is `${_mlsOptaHome}|${_mlsOptaAway}`, built from Opta club ids that a season row does not carry, so the identity scheme needs a decision first: see below), score from `home_team_goals`/`away_team_goals`, state from `match_status`, clock from `minute_of_play`, and only rows of the competitions the page shows.
- **What blocks it.** (1) The Opta-id key. The maps `_mlsTeamMap` and `_mlsGameOptaIds` are written in this function and read nowhere (grep of `src/` 2026-12-04: lines 20183-20244 only), but the `espnScores[`${hId}|${aId}`]` key is what the renderers see, and whether the ESPN-based path keys the same MLS game differently (a duplicate card) is NOT checked here and must be before the scheme changes (Rule 71). (2) The vocabulary of `match_status` and `minute_of_play` is unmeasured. (3) No MLS match is live until the 2027 season (February), so the live states cannot be verified end to end before then. The final-state mapping can be verified now against the three captured Saturdays.
- **What unblocks it.** Measure the vocabulary first: the probe's `bodyShape` records key names only; extend it to record the distinct values of `match_status` and the formats of `minute_of_play` and `result` over those three dates (one probe row each, runner only: this sandbox cannot reach the vendor). Then decide the key scheme. Then ship the final-state mapping with a unit test over the captured rows, and leave the live-state mapping marked STAGED until the first live match day.
- **Verify when unblocked.** `node scripts/layer3-live-probe.mjs --probe requests` (runner) shows the `mls-season-matches-*` rows with the value sets; after the fix, `node scripts/layer3-live-probe.mjs --probe attribution --reps 3` prints no response for `/mls/stats/v1/matches` (the request is gone, not answered), and on a live match day the page's `espnScores` carries an entry with `source: 'mls-relay'` and the right `state` for it.
- **Product decision still the owner's** (from this CC-CMD's own scope boundary): whether `espnScores[...]` entries from this source should replace or supplement the ESPN-based fixtures. That function already feeds `injectV2SportSection('mls', ...)` (comment at `field.js` 20235-20242), so it is wired to rendering, which this CC-CMD says it is not.

### Layer 3 carries this as a named known-defect

`field_browser.test.js` `KNOWN_RESPONSES` entry `mls-stats-v1-matches-not-found` accounts for the 404 so the suite is not red for a defect that is filed here. The request disappears when the fix lands instead of answering 2xx, so the suite cannot detect the entry stale: **deleting the entry is part of this CC-CMD's done condition.**

### Done condition (Rule 89)

`node scripts/layer3-live-probe.mjs --probe attribution --reps 3` (runner) prints no response for `/mls/stats/v1/matches`; the `mls-stats-v1-matches-not-found` entry is deleted in the same commit; and the captured-rows unit test passes with the final-state mapping (a test that fails when `homeScore`/`awayScore` are read from a field the row does not carry).
