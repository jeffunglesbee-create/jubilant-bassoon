# CC-CMD 2026-12-09: Lineup Edge draws its quality figure from stats.nba.com through the relay, and its id path reaches V2 NBA cards

**Date:** 2026-12-09
**Repo:** jubilant-bassoon (the relay half is `field-relay-nba` `10ea449`; the measurements and the decision rule are field-laboratory's)
**Branch:** main. Commit directly; no feature branch, no PR.
**Type:** B (a feature that draws nothing today, for two independent reasons)
**Confidence gate:** >= 95 before any commit

**Status:** FILED 2026-12-09 about 04:00Z; updated about 04:55Z. Tasks 0, 1 and 2 are done and measured: the relay deploy of `10ea449` is green (run 48221776651, 04:12:22Z). Task 3 was read between 04:22Z and 04:40Z: the Worker does not answer `/leaguedashplayerstats` (HTTP 520 four times), and the declared rule STOPs the build item (section 11). Tasks 4 to 8 are not built. The client build (Tasks 5 and 6) and its live proof (Task 7) stay STAGED behind four gates (section 7): gate 1 unanswered, gate 2 waiting for the relay CC-CMD's U0 to U3, gate 3 not met, gate 4 not measured. What happens next is the owner's choice of source (section 11). Time to finish once a source answers and the gates open: Tasks 5 and 6 about 2.5 hours (smoke block, mutation harness, one ~10 minute CI cycle per push); Task 7 needs a live NBA game (tip-offs from about 00:00Z).

**The owner's decision, verbatim** (queued 2026-12-09T02:49:06.222Z): "NBA stats, accept the risk." I read it as the reply STANDARDS Rule 45.3 asks for: accept the risk, for stats.nba.com player-level data. `field-relay-nba` `outbox/ADR-006-nba-stats-player-averages-2026-12-09.md` records it with that reading, the NBA.com terms language it was set against, and one open question: whether the reply stands with clauses (iii) to (vii) of the terms in view (I read those after the reply) and with the narrowing in Task 2. That question is the owner's. It is gate 1 in section 7. This document makes no legal assessment (relay Rule 45).

## 1. Where this came from, and the premises it refutes

The owner's note (queued 2026-12-09T02:25:59.940Z; five excerpts verbatim in ADR-006, "HOW IT WAS REACHED") asked for the quality figure behind Lineup Edge to come from stats.nba.com (`leaguedashplayerstats`, with `leaguedashlineups` as a bonus) through a nightly R2 job. Rule 42 decision 2 of the same day: no GOAT purchase, the archive holds no NBA player table, a free source is measured first, and the verdict follows the readings (delegated to me).

Three premises the work started from, each refuted by one command:

| # | Premise | What refuted it |
|---|---|---|
| R1 | the BDL season-averages list is thin | `GET /bdl/nba/v1/season_averages?season=2025&per_page=100` on the relay, 2026-12-08T19:58:11Z: status 200, header `x-relay-tier-gated: 1`, body `{"data":[],"meta":{"tier_required":"GOAT","upstream_status":401,...}}`. Zero rows, not few. The client keeps `[]` for the day (L29609). |
| R2 | a nightly R2 job can read stats.nba.com | A runner got no answer for `leaguedashplayerstats` (Base and Advanced) and `leaguedashlineups`: 6 of 6 timeouts at 40 s (run 48217416952, field-laboratory `c13e666a`), 12 of 12 with run 48227996720. (Corrected 04:55Z: this row first read "A runner timed out 6 of 6", which reads as "cannot reach stats.nba.com"; no runner read of `/leagueLeaders` was made.) The relay's Worker did answer one request on the existing route (Test W, section 4), and then did not answer `/leaguedashplayerstats` (section 11). ADR-003 also excludes R2, D1 and KV persistence of NBA data. So the build was one proxied path, a 6 h edge cache, and nothing stored. |
| R3 | with a working source the line draws | `injectLineupEdge` returns at L37429 for a V2 NBA card (P5). Changing the source alone changes nothing on the page. |

## 2. BUILD-ON-A: the search, by content (function, route, label), not by title

Searched `docs/CC-CMD-*.md` in jubilant-bassoon, field-relay-nba and field-laboratory for `injectLineupEdge`, `fetchRosterAdvantage`, `rai-line`, `Lineup Edge`, `fetchBDLSeasonAverages`, `season_averages`, `leaguedashplayerstats`, `leaguedashlineups`, `computeQuality`, `buildRaiCardLine` (2026-12-09 about 03:55Z). 8 client files, 1 relay file and 0 laboratory files matched.

| Found | What it says | Effect on this work |
|---|---|---|
| relay `CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` | Status FILED; owner chose (b) 2026-12-08; section 6 STAGED on-court (U0 to U3); section 7 bullet "Lineup Edge for V2 NBA, from reading, not run" names the id path; item 2 says a revival "needs the provider's GOAT tier ... and a V2 id path"; ADDENDUM 2026-12-09 (later) decides the stint figure (retired, code removal rides with commit 2 or the retire commit) and names this file | this IS that revival. The GOAT premise is superseded by decision 2 (no GOAT purchase); the V2 id path is Task 5. The stint code removal lands first (gate 2). A pure-append pointer goes there (done with the addendum) |
| `CC-CMD-2026-12-08-nba-suffix-names-last-token.md` (section 4 site 6, section 5) | the qMap matchers (L37095, L37170 at that HEAD) are NOT built; "unblocked when the same URL returns a non-empty `data` AND the owner revives Lineup Edge" | the unblock changes: the source is now stats.nba.com and the owner has revived it. Task 6 replaces both last-token matchers with a strict join. A pointer is appended there |
| `CC-CMD-2026-07-20-score-wrap-dirty-check.md` | "Do NOT Touch" `_raiRehydrateScoreWrap()`; it re-appends the cached `.rai-line` after every score-wrap replace | not edited. It builds its text through `buildRaiCardLine` (L21208), so the attribution goes in that one function |
| `CC-CMD-2026-07-09-espnscores-display-consumer-sweep.md` | `injectLineupEdge`'s caller reads its entry through `findEspnEntry` | the call site (L38274 to L38288) is unchanged |
| `CC-CMD-2026-07-13-bucketb-tierc-cluster4.md` | `fetchRosterAdvantage`'s tier chain; its one caller does `if (!rai) return` | the new fetch reports its failure through `captureFieldError`, as the BDL fetch does (L29604, L29627); it does not return a silent empty list |
| `CC-CMD-2026-07-13-bucketb-tierc-cluster1.md` | `fetchBDLSeasonAverages` and its consumer `fetchBDLMilestones` | untouched; its other readers (L29641; L27391 to L27393; L40506 to L40509) keep `_bdlSeasonAvgByTeam` |
| `CC-CMD-2026-07-05-gap-sweep-fixes.md` (Task 2 fixed an `isLateCloseGame` call inside `injectLineupEdge`), `CC-CMD-2026-07-01-atbat-edge-arsenal.md` (MLB `.rai-line` out of scope), `CC-CMD-2026-07-13-bucketb-tierc-cluster5.md` | mentions only | no effect |

The seven older client files carry no `Status`, `HOLD` or `VOID` marker about Lineup Edge (grep for those three words over them, 2026-12-09). The relay file is the one with rulings on this feature, and the table row above reads each. Nothing in any of them is undone or worked around.

## 3. Probe block, and the premises with the one command that tests each (Rule 100)

Run against client `aa597494`, relay `c3c01d4`, field-laboratory `ce6d5bcc` (2026-12-09).

```
git log --oneline -1
grep -n "async function fetchRosterAdvantage\|async function injectLineupEdge\|function buildRaiCardLine\|function buildRaiSheetSection\|function espnEventIdOf" src/legacy/field.js
grep -n -i "data-espnid\|dataset\.espnid" src/legacy/field.js        # one hit: the reader at L37428, no writer
grep -n "NBA, NHL, MLB, UCL removed" src/legacy/field.js              # L15286: ESPN_SPORTS has no NBA entry
grep -n "espnEventId: null" src/legacy/field.js                       # L16149 mapV2ToESPN, plus two at L40358 and L40391
```

| # | Premise | The one command that tests it | Result |
|---|---|---|---|
| P1 | the Worker serves `leaguedashplayerstats` with the parameter set the client will send | `probe-url.yml` with `urls` set to `https://field-relay-nba.jeffunglesbee.workers.dev/nba-stats/leaguedashplayerstats?<params>` (single-quote the URL; it holds `&`), read status, bytes and headers by name | REFUTED 2026-12-09 04:27Z to 04:29Z: the deploy is live (04:12:22Z) and the Worker answered HTTP 520 four times (section 11). Was UNMEASURED: Test W read a different path of the same route |
| P2 | the answer has `resultSets[0]` with headers `PLAYER_NAME`, `PLUS_MINUS`, `GP`, `TEAM_ABBREVIATION` | the same read, printing `Object.keys(doc)` and `headers` | NOT REACHED (no 200 to read; section 11); was UNMEASURED. Test W's body opens `"resultSet":{"name":"LeagueLeaders"` (singular), so the clutch consumer's `resultSets?.[0]` (`nbaPlayerCluichInit`, L4943) is a precedent for one path, not a fact about this one. Also unmeasured: whether the minimal parameter set answers or only the clutch-style set with its empty-string parameters. Record which |
| P3 | the list is the current season (rule 2) | the lab driver reads `playersGp10` and `gpMax` | NOT REACHED (section 11); was UNMEASURED |
| P4 | the strict join covers at least 0.90 of the players on the floor and never joins a different player (rules 3 and 4) | the lab driver, `joins.nba` | NOT REACHED (section 11); was UNMEASURED |
| P5 | `injectLineupEdge` returns before `fetchRosterAdvantage` for a V2 NBA card | Task 5's `vm` run over the real function text with the real `mapV2ToESPN` output | HELD from reading: `mapV2ToESPN` returns `espnEventId: null`, `_gameId` and no `id` or `gameId` (L16099 to L16165); `ESPN_SPORTS` (L15283) names no NBA entry, so `L19214` never runs for NBA; `data-espnid` has no writer. Live: 2026-12-09T03:45:38Z, one `browser_extract` evaluate on the deployed page (SW `2026-12-08h`): 1 live NBA card (`data-gameid="espn:401937080"`, `data-espnid` empty), `.rai-line` count 0. n = 1, printed in the session log only, not a committed artifact |
| P6 | a card's `data-gameid` is the ESPN id behind `espn:` for every live NBA card | one evaluate over all `.game-card.espn-live` NBA cards at Task 7 | n = 1 so far (P5's card). The relay record has the row-level fact: `/v2/games` NBA rows had `id === 'espn:' + espnEventId`, 196 of 196 (2026-12-08, relay CC-CMD, P1) |
| P7 | the attribution fits at 375, 768 and 1280 px without clipping | Task 7's Playwright manifest and three screenshots | UNMEASURED, and a real risk: `.rai-line` is `white-space:nowrap; overflow:hidden; text-overflow:ellipsis` at `.66rem` (`.7rem` to 600 px, `.65rem` in phone landscape, `.68rem` from 820 px; index.html L1206 to L1209). A line that does not fit is cut with an ellipsis, so the attribution, being the last words, is the first thing lost. The manifest records `scrollWidth <= clientWidth` per card |
| P8 | the owner's reply stands with terms clauses (iii) to (vii) in view | the owner's answer to ADR-006 OPEN 1 | UNANSWERED |

## 4. The decision rule, written before the data

One copy, in field-laboratory: `outbox/nba-ratings-source-probe-2026-12-09.md`, committed as `085650f1` (2026-12-09T02:58:15Z), before the first run (`c13e666a`, evidence stamped 02:59:50Z). Amendment A1 (`639d5af1`, 03:10:11Z) replaced the Worker half of rule 1 with Test W before Test W ran. The rules are applied as written there and are not restated here, so the two copies cannot drift: rule 1 reach, rule 2 season, rule 3 strict coverage, rule 4 wrong player, rule 5 display scale.

Applied so far (`outbox/nba-ratings-source-result-2026-12-09.md`, `ce6d5bcc`):

- **Rule 1 as first written:** STOP. A runner reached stats.nba.com 0 of 6 times (`TimeoutError` at 40 s, run 48217416952); BDL answered 0 rows.
- **Test W, the replacement criterion:** run 48218981468, job 148013984985 (03:11:34Z to 03:11:37Z): the Worker answered `GET /nba-stats/leagueLeaders?LeagueID=00&PerMode=PerGame&Scope=S&Season=2026-27&SeasonType=Regular%20Season&StatCategory=STL` with HTTP 200, 37,312 bytes. Criterion met. Evidence: `outbox/nba-ratings-source-testW-20261209T031135Z.txt`. Not captured by that instrument: response headers, so whether the answer was a cache hit is not known.
- **Rules 2 to 4:** NOT MEASURED. They need `leaguedashplayerstats` through the Worker (P1); the Worker answered HTTP 520 four times, the manifest's `listSource` is null, and amendment A2 STOPs (section 11).
- **Rule 5, the display scale** (per-game `PLUS_MINUS` against `NET_RATING`; the thresholds 0.5, 2, 4 and 8 at L37244 and L37255 were written for BDL): DECLARATION PENDING. It is appended to this section, before any client code, from the two printed distributions. The five-man question is not decided by the probe.

## 5. The sites (field.js at `aa597494`; `index.html` follows by `scripts/sync-source.mjs`)

| # | Site | Today | Action |
|---|---|---|---|
| 1 | `injectLineupEdge` L37420; id at L37428 to L37429 | `eData?.espnEventId \|\| eData?.id \|\| eData?.gameId \|\| card.dataset.espnid`: four sources, none set for a V2 NBA entry (P5); returns when empty | one source (Task 5) |
| 2 | `fetchBDLSeasonAverages` L29586 | the BDL fetch, cache `field_bdl_seasavg_${TODAY_ISO}` | untouched |
| 3 | `fetchRosterAdvantage` L37069: qMap L37080 to L37086 | built from BDL rows' `plus_minus`, keyed `first last` lowercased | built from the new fetch (Task 6) |
| 4 | the same function, Tier 0 blend L37109 to L37118, matcher L37114 | STAGED, inert (`fetchNBALiveBoxscore` returns empty on-court lists until U0 to U3) | goes with the retire commit (gate 2); if Tier 0 survives, the strict join replaces the matcher |
| 5 | `computeQuality` L37182 to L37195, matcher L37189 | `Object.entries(qMap).find(([k]) => k.endsWith(' ' + lastName))` | strict join |
| 6 | new fetch, beside `NBA_STATS_RELAY` (L4940) | none | Task 6: one request through `${NBA_STATS_RELAY}/leaguedashplayerstats`, read by header name, held in memory, single-flight |
| 7 | `buildRaiCardLine` L37237, `buildRaiSheetSection` L37249 | no attribution | "Stats: NBA.com" on every surface that shows the figure (ADR-003 risk 2). `_raiRehydrateScoreWrap` L21201 reaches it through `buildRaiCardLine` |
| 8 | `.rai-line` CSS, index.html L1206 to L1209 | `.66rem` | only if Task 7 shows clipping, in its own commit |

## 6. Plan

0. **DONE: probe.** Lab `c13e666a` (run 48217416952); `outbox/nba-ratings-source-20261209T025950Z.txt` and `.json`. Result: section 1, R1 and R2.
1. **DONE: the rule before the data, and Test W.** Section 4.
2. **Relay (code DONE; deploy not yet read).** `field-relay-nba` `10ea449` adds one path, `'/leaguedashplayerstats'`, to `NBA_STATS_ALLOWED_PATHS`, a 21600 s entry in `NBA_STATS_TTL_BY_PATH`, and a gate that fails when the allow-list differs from the declared one (`scripts/check-nba-stats-scope.mjs`, harness `scripts/mutate-nba-stats-scope.mjs`, 25 mutants and 7 equivalents; recorded in `outbox/nba-stats-scope-check-2026-12-09.txt`). `c3c01d4` corrected ADR-006 and the check's header against the session log. It is narrower than the owner's note: one path, no R2, no lineups. Done when: `gh api repos/jeffunglesbee-create/field-relay-nba/actions/runs/48221776651/jobs --jq '.jobs[] | {name, conclusion}'` prints `"conclusion":"success"` for `deploy`.
3. **STOPPED at (d), section 11. Read the list through the Worker, apply rules 2 to 4.** (a) P1 and P2: `probe-url.yml` on the Worker URL, minimal parameters first, then the clutch-style full set; record which answers, the status, the bytes, every response header by name as printed (Test W did not capture them, so whether an answer is a cache hit is not yet known), and `Object.keys` of the body. (b) The negative control, same run: `/nba-stats/leaguedashlineups` must answer 403 with `X-RELAY-Error: path-not-whitelisted`. (c) The lab driver (`scripts/nba-ratings-source-probe.mjs`; its pure functions stay as they are) reads the list from `${RELAY}/nba-stats/leaguedashplayerstats?...` instead of from stats.nba.com directly; dispatch `nba-ratings-source-probe.yml` with `et_date` set to the last full ET day. (d) Apply rules 2 to 4 as written. Artifact: a new `outbox/nba-ratings-source-<ts>.txt` and `.json` and an appended result section, with the Rule 91 coverage line (players judged of players on the floor, teams, games). If the Worker does not answer `leaguedashplayerstats`, or rule 2, 3 or 4 fails: STOP and report. No fallback source.
4. **Declare rule 5.** Append the display-scale declaration to section 4 of this file and to the lab note, from the two distributions Task 3 prints, before Task 6 is written. Until then the thresholds are not touched.
5. **The id path, red first** (own commit). (a) A smoke block (the next free `A7xx`; read `smoke.js`) EXECUTES the real text of `mapV2ToESPN`, `espnEventIdOf` and `injectLineupEdge`, cut by anchors that are checked to be unique and applied (the A762 and A764 method), in a `vm` with a fake card (`dataset`: `gameid 'espn:401937080'`, `home`, `away`, `sport 'NBA'`) and `eData = mapV2ToESPN(<designed live NBA row>)`. `fetchRosterAdvantage` is a recorder that returns a designed result with `matched: 2`. Rows: **I1** a live V2 card, the recorder is called once with `'401937080'`; **I2** the same card with an `eData` that carries `espnEventId`, same id; **I3** a card whose `data-gameid` is not an ESPN id (`'nba:1234'`), 0 calls and no `.rai-line`; **I4** `state 'pre'`, 0 calls; **I5** a `WNBA` sport tag, 0 calls. Declared red set on `aa597494`: **I1 only** (I2 to I5 pass on the old chain, so they pin what must not move). (b) The fix: L37428 becomes one source, `espnEventIdOf(card.dataset.gameid)`, the identity `findGameById(gid)` already used at the call site (L38279 to L38287). Four sources collapse to one (STANDARDS Rule 76, Rule 60). (c) Lab mutation rows, red sets declared first: delete the `espnEventIdOf` call (I1 red), read `dataset.espnid` instead (I1 red), drop the `state` gate (I4 red), drop the WNBA exclusion (I5 red), replace `espnEventIdOf` by an identity function (I3 red). SW_VERSION to the letter after `h`, `src/legacy/field.js` and `sw.js` together. Done when: `node smoke.js index.html` prints `0 failed` with I1 to I5 listed, and the harness prints every row turning exactly its declared set.
6. **The source switch** (own commit, after Task 5 in the same push). (a) The new fetch holds the name-to-`PLUS_MINUS` map in memory only: no `localStorage`, no IndexedDB, no copy of the NBA.com response kept past the page (ADR-006 reads the scope as "stores nothing"; the BDL fetch's daily `localStorage` copy is not the precedent here). One request per page load (single-flight, as `fetchNBALiveBoxscore` since `8d76f20`), the parameter string a constant so the edge cache key is the same one the lab read, `captureFieldError('nba-stats:player-plus-minus', e, true)` on failure. (b) The qMap at L37080 is built from it. (c) The strict join replaces both last-token matchers. What happens to the last-token fallback is rule 4's verdict, not decided here: `lastDiffers` above 0 drops it and the join is the strict key alone; at 0 the `lastUnconfirmed` names are read one by one and the result is written into this section before Task 6 is written. The repo's standing rule (no fallbacks, only fixes; STANDARDS Rule 76) puts the burden on keeping a fallback, not on dropping it. The lab's `strictKey` (`scripts/nba-ratings-source-probe.mjs`, line 103) is the specification and the oracle, so it is not paraphrased here: the smoke block EXECUTES both over a designed table (accents, suffixes, hyphens, apostrophes, initials) and over the names the Task 3 artifact joined and missed, and asserts they agree on every row, because the coverage that rule 3 measured is the lab's join, not the client's. (d) The attribution: `buildRaiCardLine` returns `Lineup edge: <leader> +<n.n> · Stats: NBA.com` and `Lineup edge: even · Stats: NBA.com`; `buildRaiSheetSection` labels the section `Lineup Edge<srcLabel> · Stats: NBA.com`. (e) A smoke block and lab mutation rows for each of (a) to (d) (red sets declared first); SW bump. Done when: smoke `0 failed` with the new rows listed, the harness turns exactly the declared sets.
7. **Live proof (Rule 89, Rule 91).** Artifact: a committed manifest from a Playwright run against the deployed URL, in a live NBA window: for each live NBA card, `data-gameid`, `.rai-line` text, whether it matches `^Lineup edge: (even|\S+ \+[0-9]+\.[0-9]) · Stats: NBA\.com$`, and `scrollWidth <= clientWidth` for the line at each width, the coverage line `N live NBA cards read of M on the board`; three screenshots of one such card at 375, 768 and 1280 px (P7). Built in field-laboratory (LAB-FIRST-A) by extending `nba-client-path-probe.yml`'s manifest or a sibling workflow, mutation-proven before use. A window with no live NBA card reads NOT JUDGED, and the re-dispatch for the next evening is armed in the same session, not left as a carry-forward.
8. **Outbox manifest, last** (`outbox/cc-session-2026-12-09-lineup-edge.md`): commit hashes, deploy run ids, the Task 3 and Task 7 artifacts, the owner's OPEN 1 answer verbatim, and the residual if any.

## 7. Gates, and what is STAGED (Rule 74)

**STAGED: Tasks 5, 6 and 7** (the client switch and its proof). Blocked by four gates; unblocked when all four are true:

1. **The owner answers ADR-006 OPEN 1.** Verify: the answer is recorded verbatim in ADR-006's Status and in this file. Until then nothing that shows NBA.com data to a visitor is built or pushed. (The relay allow-list entry is already deployed or deploying; ADR-006 states that it was started before the owner was asked.)
2. **The retire commit or commit 2 lands** (relay CC-CMD section 6, decision 1: the keys `homeStintPM` and `awayStintPM`, RAI's `homeStintNet`, `awayStintNet` and `stintLabel` go with it). It rewrites `fetchRosterAdvantage` and A762's expected key list, so this build edits the text that commit leaves. Verify: `grep -c "homeStintNet" src/legacy/field.js` prints 0, and A762 is green on `main`.
3. **The relay deploy is green and the Worker answers `leaguedashplayerstats`** (Task 2's done condition and Task 3 (a)). Status 2026-12-09 04:55Z: the deploy is green (met); the Worker does not answer (not met, section 11).
4. **Rules 2 to 4 pass on the real list** (Task 3 (d)) and rule 5 is declared (Task 4).

## 8. Not built, with unblock criteria

- **Five-man lineup ratings (`leaguedashlineups`).** ADR-006 allow-lists one path; ADR-003 requires its own Rule 45 review for every other endpoint. Blocked by: a second review and the owner's word, and a join probe (five-man keys do not exist in the client's data). Unblocked when both exist. Verify the block holds: the Task 3 (b) negative control.
- **A nightly R2 snapshot.** Blocked by ADR-003 (no R2, D1 or KV persistence of NBA data) and by premise R2 (a runner got no answer for `leaguedashplayerstats` or `leaguedashlineups`, 12 of 12). Not on the table without a new decision.
- **A paid tier.** Rule 42 decision 2: no GOAT purchase.
- **The stint figure.** Retired (relay CC-CMD, decision 1); not built here.
- **A change to the thresholds 0.5, 2, 4 and 8.** Only through Task 4's declaration.

## 9. Scope boundary

Edit only: `injectLineupEdge`'s id line, `fetchRosterAdvantage`'s qMap build and the two matchers, `buildRaiCardLine` and `buildRaiSheetSection` for the attribution, one new fetch, `smoke.js`, `sw.js` and the SW_VERSION pair. Do NOT touch `fetchBDLSeasonAverages` and its other readers, `_raiRehydrateScoreWrap`, `nbaPlayerCluichInit` and the clutch table, any relay file other than the two named, the BDL key anywhere (it is a literal in public repos; rotation is the owner's and this file does not repeat it), or the `.rai-line` CSS without Task 7's measurement.

## 10. Done condition (Rule 89)

1. Relay `deploy` job for `10ea449` is `success` and P1, P2 are recorded with status, bytes and headers by name.
2. `outbox/nba-ratings-source-<ts>.txt` exists, rules 2 to 4 are applied as written with the coverage line, and rule 5 is declared.
3. `node smoke.js index.html` prints `0 failed`; the new rows I1 to I5 and the join and attribution rows are listed; the lab harness prints every mutant turning exactly its declared set.
4. A committed Task 7 manifest shows at least one `.rai-line` on a live NBA card matching the pattern in Task 7, with the coverage line.
5. The Task 8 manifest is committed.

## 11. Result of Task 3, read 2026-12-09 04:22Z to 04:55Z: the Worker does not answer the path, Task 3 (d) STOPs, and the source is the owner's to choose

Appended. Ten earlier lines were corrected in place, each marked "corrected", "REFUTED" or "NOT REACHED": the Status line, premise R2, P1 to P4, the rules 2 to 4 bullet of section 4, Task 3's heading, gate 3, and the R2 clause in section 8.

**Task 2's done condition: met.** `gh api repos/jeffunglesbee-create/field-relay-nba/actions/runs/48221776651/jobs --jq '.jobs[] | {name, conclusion}'` prints `deploy` and `verify`, each `"conclusion":"success"` (deploy 03:33:26Z to 04:11:40Z; the run finished 04:12:22Z). The relay's Repo guards runs on `10ea449` (48221776640) and on `c3c01d4` (48222728433) are `success`.

**Task 3, step by step.**

| step | what it asked | what it read |
|---|---|---|
| (a) P1, P2 | `GET /nba-stats/leaguedashplayerstats`, Season 2026-27, PerMode PerGame, Base and Advanced, each with the minimal and the full parameter set, once each, through the Worker | **HTTP 520 four times**, after 40,646 to 40,928 ms, each body the 22 bytes "nba-stats returned 520" with `x-relay-error: nba-stats-520`. 4 of 4 not 200: no `resultSets`, no header list, no row count. P1 refuted; P2 to P4 not reached. Laboratory run 48227996720 (dispatched 04:22:31Z; evidence `outbox/nba-ratings-source-20261209T042245Z.txt` and `.json`, field-laboratory `95fa9b4a`; read in `77009c96`) |
| (b) the negative control | `/nba-stats/leaguedashlineups` with the GroupQuantity 5 parameters | **HTTP 403, 16 bytes, "Path not allowed"** (probe-url run 48227999760, 04:22:33Z). The `X-RELAY-Error: path-not-whitelisted` header that Task 3 (b) names was not read: probe-url prints the status and the first 400 bytes only. The run's own conclusion is `failure` because probe-url fails on a non-2xx answer, which is this control's expected result |
| (c) the driver reads through the Worker | field-laboratory `79d3e0d4` (amendment A2): self-test 31 of 31, mutation harness 50 of 50 | done |
| (d) rules 2 to 4 | the manifest's `listSource` | **null**: rules 2 to 4 NOT MEASURED, rule 5 not declared. Task 3 (d) reads "If the Worker does not answer `leaguedashplayerstats` ...: STOP and report. No fallback source." That is what was done |

**The diagnostic that followed** (field-laboratory amendments A3 and A3b, each declared before its run; `outbox/nba-ratings-source-result-2026-12-09.md`). One request per URL through the Worker, curl waiting 30 s: `leaguedashteamstats` 2026-27, `leaguedashplayerclutch` 2026-27 and `leaguedashplayerstats` 2025-26 (probe-url run 48229684757, 04:36Z), and `leaguedashplayerstats` 2026-27 again (run 48230182302, 04:40Z): no answer inside 30 s, each. In the same minute as the last, `/leagueLeaders` (StatCategory BLK) answered HTTP 200 with 37,311 bytes. Tally, 04:27Z to 04:40Z: 8 requests to three `leaguedash*` paths, none a 200; 2 requests to `/leagueLeaders` in this session (STL at 03:11Z, BLK at 04:40Z), both 200. Why is not read, and neither is whether it persists. Coverage (Rule 91): one request per URL and parameter set, each at one moment; `leaguedashteamclutch` and `teamdashboardbygeneralsplits` were not asked.

**Premise R2, corrected.** Row R2 first said "A runner timed out 6 of 6 at 40 s". Those were `leaguedash*` requests only (Base and Advanced of `leaguedashplayerstats`, and `leaguedashlineups`, each with two parameter sets), and run 48227996720 added 6 of 6 more: 12 of 12. No runner read of `/leagueLeaders` has been made, so "a runner cannot reach stats.nba.com" was never measured. ADR-006 (`field-relay-nba`) carries the same correction.

**What this file's plan does now.**

- Tasks 5 to 7 stay STAGED as section 7 says. Gate 3 is not met, gate 4 is not measured, gate 1 (the owner's answer to ADR-006 OPEN 1) has nothing to gate until a source answers, and gate 2 (the retire commit or commit 2) waits for the relay CC-CMD's U0 to U3, which wait for the laboratory's live box-score run 48226304243 (ends about 05:50Z). The unblock criterion in section 7 becomes: a source the owner has chosen, answering, with rules 2 to 4 (or the rule written for that source) passed.
- Nothing is built on a fallback (Task 3 (d); STANDARDS Rule 76).

**The owner's choices** (ADR-006, "OPEN, added after the deploy", item 4; none is taken here):

1. Keep reading `/leaguedashplayerstats` at other hours. Armed, below; nothing is built by it.
2. Read what `/leagueLeaders` carries: one request for the whole header list and the row count (400 bytes of its 37,311-byte answer were printed and the list stops at `"TEAM_`). If chosen, Tasks 3 and 4 are replaced by a probe under a rule written before its run: which column, if any, is the quality figure (a product decision, since the thresholds 0.5, 2, 4 and 8 at L37244 and L37255 were written for a per-game plus-minus), then rules 3 and 4 on its rows. Whether using that path for a per-player figure is within ADR-003's record is the owner's, not assessed here (Rule 45).
3. Drop Lineup Edge's quality line.
4. Buy BDL's paid tier: Rule 42 decision 2 declined it, so only on the owner's word.

**Armed (Rule 87.3); each prompt begins by reading notifications.** `trig_01XT8uKMGJSLNYnqmQ6axMDR` (2026-12-09T13:35Z, re-read 1 of 2) and `trig_01YFmzvuGCy9ccqBCEuS174j` (2026-12-10T01:05Z, re-read 2 of 2): each dispatches `nba-ratings-source-probe.yml`, applies amendment A2 as written and appends its section to the laboratory note. Neither builds anything or touches the allow-list. If a re-read returns `listSource` "relay", rules 2 to 4 are applied as declared and the result is reported; the build still waits for gates 1 and 2.

## 12. Gate 2 is met: the retire commit landed as `a8ad9a8b` (read 2026-12-09 about 08:10Z)

Appended; nothing above this heading is edited. Section 7's gate 2 reads: "The retire commit or commit 2 lands ... Verify: `grep -c "homeStintNet" src/legacy/field.js` prints 0, and A762 is green on `main`." Both halves were read on origin/main at `c50565e3`. `git show origin/main:src/legacy/field.js | grep -c "homeStintNet"` printed `0`. Smoke Test + Live Verify run 48250035034 (head `65f801af`, which carries the same page files as `a8ad9a8b`: `git diff --stat a8ad9a8b 65f801af -- index.html src sw.js smoke.js field_utils.js` prints nothing) concluded `success`, with smoke at 1329 passed, 0 failed. **Gate 2 is met.** The retire is the relay CC-CMD's task R1 (`docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, "LIVE PROBE RESULT 2026-12-09" and the entry "RESULTS 2026-12-09" that follows it in the relay repository).

**What it changes in this file's plan.**

- Section 5's row 4, the Tier 0 blend and its matcher, no longer exists. The retire removed the blend together with `homeStintPM`, `awayStintPM`, `homeStintNet`, `awayStintNet` and `stintLabel`, so "if Tier 0 survives, the strict join replaces the matcher" is moot. What survives of Tier 0 is its first statement, `await fetchNBALiveBoxscore(eidR)`, kept as a warm-up read in `fetchRosterAdvantage` (the retire commit's reason: it is the only per-card periodic read that fills the live-box and leaders caches; A762 S4 pins it as a statement and R14 runs it). It joins no names, so there is no matcher in it to replace.
- Rows 3 and 5, `fetchRosterAdvantage`'s `qMap` and `computeQuality`'s matcher, are untouched by the retire. The line numbers in section 5 were taken at `aa597494` and have moved; Tasks 5 and 6 must re-read the sites from HEAD before editing them.
- A762's expected key list no longer holds the stint keys, so Task 6's smoke edit starts from the retired list, not from the one this file's section 7 described.

**Gate status as of this entry.** Gate 1 (the owner's answer to ADR-006 OPEN 1): unanswered. Gate 2: **met**. Gate 3 (the Worker answers `/leaguedashplayerstats`): not met, section 11. Gate 4 (rules 2 to 4 on the real list, rule 5 declared): not measured. Tasks 5 to 7 stay STAGED and nothing was built from this entry. The two re-reads are armed as section 11 says (`trig_01XT8uKMGJSLNYnqmQ6axMDR` at 2026-12-09T13:35Z, `trig_01YFmzvuGCy9ccqBCEuS174j` at 2026-12-10T01:05Z).
