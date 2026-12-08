# CC-CMD 2026-12-08: NBA display names keep the surname beside a suffix ("Jr." is not a name)

**Status:** OPEN, filed 2026-12-08 about 20:10Z, build follows in the same session (BUILD-ON-A: filing is not the work). Scope after measurement: ONE code commit (the five NBA display sites). The two qMap matchers and the clutch lookup were measured inert and are NOT built; their unblock criteria are in section 5 (Rule 74).

## 1. Where this came from, and the premise it refutes

The relay CC-CMD `field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, section 7, "Suffix names", wrote: "A shared last-name helper is separate work and gets its own CC-CMD (Rule 87.4)". That premise was written from memory and is refuted: a shared helper exists. `lastNameOf(fullNameOrObj)` is `src/legacy/field.js:4189` (with `_MLB_SUFFIX_TOKENS` at 4188). It was added 2026-07-01 for the MLB pitcher tables (`CC-CMD-2026-07-01-atbat-edge-arsenal.md`, Task 1), made suffix-aware the same day (`CC-CMD-2026-07-01-sprintspeed-key-fix.md`: "Witt Jr." not "Jr."), and is executed by smoke `MLBKEY-002`. What is missing is not a helper but its use: the NBA display builders still take `split(' ').slice(-1)[0]`.

## 2. BUILD-ON-A: the search, by content (function, expression, symptom), not by title

Searched `docs/CC-CMD-*.md` in this repo and in field-relay-nba, and `docs/` in field-laboratory, for `lastNameOf`, `slice(-1)[0]`, `suffix token`, `_MLB_SUFFIX_TOKENS`, `Hardaway`, `bare suffix`, `Jr.` (2026-12-08).

| Found | What it says | Effect on this work |
|---|---|---|
| `CC-CMD-2026-07-01-atbat-edge-arsenal.md` | introduced `lastNameOf` for PITCHER_ARSENAL / PITCHER_TEMPO | the helper this reuses; its text is NOT changed |
| `CC-CMD-2026-07-01-scouting-report-tempo-fix.md` (L76) | deferred a shared helper until a third site | superseded by the one above |
| `CC-CMD-2026-07-01-sprintspeed-key-fix.md` | suffix handling for the MLB key; `lastNameOf` hands `_mlbPlayerKey` the surname and suffix together | the contract `lastNameOf` keeps; smoke `MLBKEY-002` pins it |
| `CC-CMD-2026-07-02-player-mismatch-detector.md` (L119), `CC-CMD-2026-08-12-mlb-pitcher-payload-audit.md` | MLB key examples; "re-verify the helper" | MLB only; no NBA site |
| `CC-CMD-2026-07-18-esbuild-phase3e.md` (L20) | smoke asserts `lastNameOf`'s literal signature | a pin on its TEXT: this work calls it, never edits it |
| relay `CC-CMD-2026-07-01-identity-resolver-generalize.md` | relay `_stripPlayer` strips suffixes for KEYS | a different job (key, not display); unrelated |
| relay `CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` | owner choice (b) 2026-12-08; section 6 STAGED on-court (U0 to U3); section 7 names this finding | the source; a pure-append correction goes there. Its holds are untouched: no reader, no staged state, no threshold changes |

No open CC-CMD covers NBA display names; no ruling, hold or VOID window in any of them is undone or worked around.

## 3. Probe block, and the premises with the one command that tests each (Rule 100)

Run against client `1dc353c` (2026-12-08). Artifact for P1 to P3: field-laboratory `outbox/nba-suffix-names-probe-before-2026-12-08.txt` (lab `a1f2f7b1`; the probe cuts the client's own function text and runs it in a `vm`).

| # | Premise | Command | Result |
|---|---|---|---|
| P1 | the NBA builders return the bare suffix | `node outbox/nba-suffix-names-probe-2026-12-08.mjs --client <checkout>` | **HELD**: 3 of 3 suffixed names in the real summary (Tim Hardaway Jr., Larry Nance Jr., Kelly Oubre Jr.) print `Jr.`; `lastNameOf` gives `Hardaway Jr.`, `Nance Jr.`, `Oubre Jr.` |
| P2 | `lastNameOf` is the old rule for every name WITHOUT a suffix | the same probe's name table, then smoke `A764/N4` | table: 28 of 31 names in the real summary (athletes and officials) are identical under both rules; `A764/N4` pins it |
| P3 | the two qMap matchers (L37095, L37170) mis-match suffixed names in production | `mcp__FIELD_Handoff__browser_quick` on `https://field-relay-nba.jeffunglesbee.workers.dev/bdl/nba/v1/season_averages?season=2025&per_page=100` | **REFUTED as a live defect**: status 200, header `x-relay-tier-gated: 1`, body `{"data":[],"meta":{"tier_required":"GOAT","upstream_status":401,...}}` at 2026-12-08T19:58:11Z. `fetchBDLSeasonAverages` stores `[]`, `qMap` is empty, no player ever matches, so by reading `fetchRosterAdvantage` (L37062 to 37067, L37164 to 37178) and `buildRaiCardLine` (L37223) the line is never drawn. That last step is read, not run: the count of `.rai-line` on live NBA cards, tonight, is the artifact that confirms it. Nothing to fix in code that cannot run |
| P4 | the clutch lookup (L18608, L18609) is live | `grep -rn "_homeLeader\|_awayLeader"` over the client tree outside docs, outbox, build, public | **REFUTED**: 0 writers; the two reads see `undefined`, `getNBAClutchProfile` gets nothing |
| P5 | which builders are live | `grep -n "buildFoulTroubleContext(\|buildNBAOncourtContext(\|buildNBAScoreLeadersContext(\|buildNBAPlayerContext("` | live: foul trouble, leaders, NBA BOX (compound prompt L27328 to 27350, Night Owl L40159, L40562). STAGED: on-court (ships empty). All feed LLM prompt text (the callers above), so the bare token reaches the prompt; what the model then writes from it is not measured |

## 4. The sites

| # | Site (field.js at 1dc353c) | Rule today | State | Action |
|---|---|---|---|---|
| 1 | `buildFoulTroubleContext` L36982 | `p.name.split(' ').slice(-1)[0]` | live | `lastNameOf(p.name)` |
| 2 | `buildNBAOncourtContext` L36995, L36996 (two) | same | STAGED, unreachable (`oncourt` empty until section 6 U3) | `lastNameOf(p.name)`, so commit 2 inherits it |
| 3 | `buildNBAScoreLeadersContext` L37015 | `l.name.split(' ').slice(-1)[0]` | live | `lastNameOf(l.name)` |
| 4 | `buildNBAPlayerContext` L38597 | `p.name.split(' ').slice(-1)[0]` | live | `lastNameOf(p.name)` |
| 5 | compound prompt officials line L27350 | `o.name.split(' ').slice(-1)[0]` | live; 0 of the 3 officials in the real summary has a suffix, so its effect on real data is unmeasured | `lastNameOf(o.name)` |
| 6 | qMap matchers L37095 (Tier 0, STAGED) and L37170 (`computeQuality`) | `.split(' ').slice(-1)[0]` | inert (P3) | NOT built, section 5 |
| 7 | `getNBAClutchProfile(...name?.split(' ').pop())` L18608, L18609 | `.pop()` | inert (P4) | NOT built, section 5 |
| 8 | `nbaPlayerCluichInit` loader L4977 | `.split(' ').pop()...replace(/[^a-z-]/g,'')` | live, harmless today: keys the table by last name, and the table's 7 keys (`brunson`, `gilgeous-alexander`, `towns`, `anunoby`, `williams`, `wembanyama`, `holmgren`) hold no suffixed player | NOT built; section 5 |

Same expression elsewhere (NHL goals L17234 and L17378, soccer goal timeline L38576 to 38578, team nicknames) is a different sport or a team name and is out of scope. It was not measured.

## 5. NOT built, with unblock criteria (Rule 74)

- **qMap matchers (site 6).** Blocked by: the BDL free tier answers the season-averages route with an empty list. Unblocked when: the same URL returns a non-empty `data` AND the owner revives Lineup Edge (the relay CC-CMD's open owner decision; section 7 there also records that a V2 NBA card may never reach `injectLineupEdge`). Verify then, before editing: (1) the probe in P3 shows `data.length > 0`; (2) read what BDL puts in `last_name` for a suffixed player: if `Jr.` is inside `last_name` the fix is `lastNameOf(name)` at L37095 and L37170; if it is not, matching needs the suffix stripped, which is a different edit. Do not guess which.
- **Clutch lookup (site 7) and loader (site 8).** The table is keyed by a suffix-free last name, so `lastNameOf` is the wrong helper for them (it would produce `jacksonjr`). If `_homeLeader` ever gets a writer, key it the way the loader does after stripping a suffix token. Blocked by: no writer. Unblocked when: a writer lands.

## 6. Plan (one code commit, then the proofs)

1. **Tests first (Rule 90).** Smoke block `A764`, executed over the real function text with designed cache entries (A762 already pins reader to cache; A764 pins cache to line, so they do not move each other's mutants): N1 foul line, N2 NBA BOX and LEADERS lines, N3 on-court line (injected, the builder is staged), N4 differential on the real fixture's 31 names plus designed edge names, N5 the officials expression. Run on the unfixed text: N1, N2, N3, N5 must be red and N4 green.
2. **Fix** the six expressions of sites 1 to 5 (`src/legacy/field.js` only; `index.html` follows by `scripts/sync-source.mjs`). SW_VERSION `2026-12-08g` in `src/legacy/field.js` and `sw.js`.
3. **Mutation harness in the laboratory** (LAB-FIRST-A; field-laboratory `outbox/nba-suffix-names-mutation-2026-12-08.mjs`, reads a client checkout): each of the six expressions reverted alone, the helper broken three ways, controls; red sets declared BEFORE the first run; anchors asserted unique and applied.
4. **The existing A762 harness is re-run** (`outbox/nba-espn-box-mutation-2026-12-08.mjs`, 84 rows) to show A764 moved none of its declared sets.
5. `node smoke.js index.html` 0 failed; pre-commit; push to main; read the deploy gate; confirm the live page serves SW `2026-12-08g`.
6. Lab "after" probe committed beside the "before" file.

## 7. Done condition (artifacts, Rule 89)

1. `node smoke.js index.html` prints `0 failed` and lists `A764/N1` to `A764/N5` and the coverage label.
2. The lab's mutation result file: every row AS-DECLARED, `n of n`, with the anchor count; plus the A762 harness result unchanged.
3. Lab `outbox/nba-suffix-names-probe-after-2026-12-08.txt`: the name table's second column equals the first for the 25 unsuffixed names and reads `Hardaway Jr.`, `Nance Jr.`, `Oubre Jr.` for the three; path B prints no bare `Jr.`.
4. Deploy gate run id, conclusion success, and the live page's `SW_VERSION` read back as `2026-12-08g`.
5. **STAGED, not claimed:** a live instance (a suffixed player among the top three scorers or in foul trouble in a real game) cannot be summoned on demand. Blocked by occurrence. Unblocked when such a game is final. Verify then: the game's `[NBA BOX]` line in the stored brief contains `<Surname> Jr.` and no standalone `Jr.`. Until then nothing here says it was seen live.

## 8. Results

(Filled in after the build, as a pure append: commit, deploy run id, the smoke and harness counts, the lab commit, the correction appended to the relay CC-CMD.)
