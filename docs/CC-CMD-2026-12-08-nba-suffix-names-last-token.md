# CC-CMD 2026-12-08: NBA display names keep the surname beside a suffix ("Jr." is not a name)

**Status:** DONE except section 7.5, which is STAGED (blocked by occurrence). Filed 2026-12-08 about 20:10Z and built the same evening: client `41fe774` (live as SW `2026-12-08g`; Deploy gate run `48155581705`, `success`), laboratory `6a6a9237`; results and two corrections to this file's own wording are in section 8. Scope: ONE code commit (the six NBA display expressions at five sites). The two qMap matchers and the clutch lookup were measured inert and are NOT built; their unblock criteria are in section 5 (Rule 74).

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

### Results, appended 2026-12-08 about 20:43Z

**Landed.** Client `41fe774` (the local commit `4a10ade`, rebased onto a bot commit): six expressions in `src/legacy/field.js`, SW `2026-12-08g` in `src/legacy/field.js` and `sw.js`, smoke `A764`, the correction to A762's sandbox, the amended A762 harness and its result. The Deploy gate run `48155581705` concluded `success`, including its step "Confirm — assert the LIVE site actually serves this deploy". The deployed `sw.js`, read through `html_probe` at about 20:41Z, holds `const SW_VERSION = '2026-12-08g';`. Laboratory `6a6a9237` holds the mutation harness, its result, its self-test and the after-probe; the before-probe is `a1f2f7b1`. Not part of this done condition: the Smoke Test + Live Verify run for `41fe774` (`48155581774`) was still running when this was written.

**Done condition, item by item.**

1. **Smoke.** On the unfixed text, 1287 passed and 4 failed: `A764/N1`, `N2`, `N3` and `N5` red, `N4` green, as declared before the run. On the fixed text, 1291 passed and 0 failed, with `A764/N1` to `A764/N5` and the coverage label listed. Re-run after the last edit to `smoke.js` (the designed `game` carries both id fields): 1291 passed, 0 failed.
2. **Mutation.** Laboratory `outbox/nba-suffix-names-mutation-2026-12-08.{txt,json}`: 21 of 21 rows as declared, anchors found exactly once and applied 20 of 20, the client tree identical before and after, run against `41fe774` with the two files read unmodified (harness sha256[0:16] `c54d8e48b56b69e0`). The same harness text gave 21 of 21 on the uncommitted code before the commit. Its self-test (`outbox/nba-suffix-names-mutation-selftest-2026-12-08.txt`: the harness pointed at a client copy whose `A764/N3` expectation was wrong) reports 13 MISMATCH and 8 as declared, exit code 1. The A762 harness, client `outbox/nba-espn-box-mutation-result-suffix-2026-12-08.{txt,json}`: 86 of 86 rows as declared (56 smoke, 30 unit), anchors 86 of 86. **Section 7.2 said "unchanged"; one declared set did change.** P50 (a piece cannot be cut out of the page) now also turns the six A764 labels red, because A764 reuses A762's sandbox text. That, and the new `FOUL3` anchor (the old expression is gone from the page), were written into the harness header and into P50's declared set before the re-run; every other row has the set it had. P37 (a cap of four, not three) still turns `A762/R2` red and nothing else, as declared.
3. **After-probe.** Laboratory `outbox/nba-suffix-names-probe-after-2026-12-08.txt` (client `41fe774`, "the two files read are unmodified"): path B prints `[FOUL TROUBLE] Nance Jr. 3 fouls (IND) · Oubre Jr. 3 fouls (IND)` and `[ON COURT] Pacers: Nance Jr./Oubre Jr.` where the before file printed `Jr.` each time. **Correction to this item and to section 3 P2.** Both say the probe's name table shows the unsuffixed names agreeing. It does not: the table lists the three suffixed names only, and the probe prints no count of unchanged names. The claim that 28 of the 31 names in the real summary come out the same under both rules is carried by `A764/N4` (executed; green on the unfixed text and on the fixed one), not by the probe.
4. **Deploy and live page.** Above.
5. **STAGED, unchanged.** No game with a suffixed top-three scorer or foul-trouble starter has been read through the deployed path. Blocked by occurrence. Unblocked when such a game is final. Verify then, from the stored brief for that game: the `[NBA BOX]` line contains `<Surname> Jr.` (or Sr., II, III, IV) and no standalone `Jr.`. Nothing here says it was seen live.

**What the build found that the plan did not say.**

- A762's sandbox lacked `lastNameOf` and its token set. After the first edit the builders threw into their own `try`/`catch` inside A762 and `A762/R2`, `R4`, `F1` and `F4` went red (the lines came back empty). The two pieces are now cut into A762's `nbxPieces` (8 pieces), and A764 reuses that text. The reds were the existing checks working, not a defect of the fix.
- A764's designed `game` carries `_gameId` and `_id`, equal. A762's P26 and P27 (the id read in the other order) therefore stay A762's to catch: the harness result shows both red on `F4` and `S3` only.
- Line numbers in section 4 are at `1dc353c`. At `41fe774` they are 5 higher: foul 36987, on-court 37000 and 37001, leaders 37020, box 38602, officials 27355.
- Not measured, not built: the same last-token expression elsewhere. At `41fe774`, `src/legacy/field.js` holds 10 occurrences of `split(' ').slice(-1)[0]` and 30 of `split(' ').pop()`, among them the NHL goals, the soccer goal timeline, the MLB umpire and pitcher names and team names. Which of them take a person's name was not examined.
- The pre-push ratchet reads the working tree of this repo and of the sibling `../field-relay-nba`, and its walk skips only `node_modules`, `.git`, `build`, `public`, `dist`, `obj`, `bin` and `.wrangler` (`scripts/check-absence-collapse.mjs:97`). Mutation scratch trees under the relay's `src/` therefore sit inside what it scans. The push of `1fc2104` was refused while such trees existed and went through, with no bypass, once they were removed. Recorded in `docs/CC-CMD-2026-12-07-ratchet-before-push.md`.

### Addendum, appended 2026-12-08 about 20:57Z

- **The other runs on `41fe774`** (all created 2026-12-08T20:35:52Z, read with `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs?head_sha=<sha>` at about 20:57Z), conclusions only: Deploy gate `48155581705`, Smoke Test + Live Verify `48155581774`, chrome inventory `48155581733`, Code Map `48155581595`, Desktop Chrome Viewport Audit `48155581587` and Desktop Safari Viewport Audit `48155581930`, each `completed success`. What the two audit workflows' legs did inside those runs was not read here (`docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` records how a leg can finish without running), and none of the six exercises section 7.5.
- **The ratchet record cited in the last bullet above now exists:** `docs/CC-CMD-2026-12-07-ratchet-before-push.md`, section "Finding 2026-12-08 (evening)", with the reproduction in laboratory `f6956ecd` and an owner decision (should the hook ignore what git ignores).

### Addendum, appended 2026-12-09 about 04:00Z (BUILD-ON-A: a pointer, not a new filing)

Nothing above is rewritten. The first bullet of section 5 ("qMap matchers (site 6)") has its unblock criterion changed by `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md`:

- **The revival has happened, on another source.** The owner replied "NBA stats, accept the risk." (queued 2026-12-09T02:49:06.222Z) to the Lineup Edge note, and the relay now serves `/nba-stats/leaguedashplayerstats` (`field-relay-nba` `10ea449`; deploy read pending, ADR-006 OPEN 1 unanswered). The criterion "the same URL returns a non-empty `data`" can no longer be the test: BDL answered zero rows behind a GOAT tier gate (2026-12-08T19:58:11Z), and the build no longer reads that route. Verification step (2) of the bullet, what BDL puts in `last_name` for a suffixed player, is moot for the same reason.
- **What replaces the two matchers.** A strict join keyed the way field-laboratory's `strictKey` keys it (`scripts/nba-ratings-source-probe.mjs`, line 103), with rule 4 of `outbox/nba-ratings-source-probe-2026-12-09.md` deciding what becomes of the last-token fallback. The two sites are L37114 (Tier 0, STAGED) and L37189 (`computeQuality`) at `aa597494`; they were L37095 and L37170 at `1dc353c`. `lastNameOf` is not used for them: it hands the matcher the surname with its suffix, and the matcher's job is to name one player, not a surname.
- **Still gated.** The replacement is the new CC-CMD's Task 6, behind its four gates (the owner's answer on ADR-006 OPEN 1, the stint-figure retire commit, the relay deploy, and rules 2 to 4 on the real list). Status of this document is unchanged.

### Addendum, appended 2026-12-09 about 08:15Z (BUILD-ON-A: a pointer, not a new filing; the on-court builder and the case that pinned its names are gone)

Nothing above is rewritten. The retire commit `a8ad9a8b` (the relay CC-CMD's task R1, `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` in `field-relay-nba`) removed `buildNBAOncourtContext` and RAI Tier 0's blend. What that changes here:

- **A764's N3 retired with its builder.** The block's own comment says so ("N3 retired 2026-12-09 with its builder"), and the ids N4 and N5 keep their numbers, so A764 now holds N1, N2, N4 and N5. The on-court builder's two name expressions are no longer sites of this CC-CMD.
- **The laboratory's mutation harness for this file was amended and re-run.** `outbox/nba-suffix-names-mutation-2026-12-08.mjs` in field-laboratory: unamended, `--anchors-only` aborted with `ABORT E2: the anchor occurs 0 times` (exit 3, kept as `nba-suffix-names-mutation-abort-before-amendment-2026-12-09.txt`); rows E2 and E3 were dropped with their anchors and the sets that held all five A764 cases now hold four, declared in the header before the re-run; the re-run read 19 of 19 rows as declared, anchors 18 of 18 (`nba-suffix-names-mutation-rerun-retire-oncourt-2026-12-09.{txt,json}`). The full list of instruments the retire touched, with the command that found each, is field-laboratory `outbox/retire-oncourt-stint-older-instruments-2026-12-09.md`.
- **The two matchers named in the 2026-12-09 04:00Z addendum are one.** Its Tier 0 matcher was removed with the blend; `computeQuality`'s matcher is the one left, and it stays gated behind the Lineup Edge CC-CMD's Task 6 (its gate 2, the retire, is met: section 12 of `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md`).
- **This file's Status is unchanged.**

> **2026-12-09 pointer (owner order NO-BDL-A; BUILD-ON-A).** The BDL free tier named as the blocker of the 'qMap matchers (site 6)' item is no longer a source: the client has read no BDL route since `b1332c63` under the owner's order of 2026-12-09 (no use of BDL for any process, item or feature). The matchers still exist and read `qMap`, which is `const qMap = {};` until Lineup Edge Task 6 fills it from another source (STAGED; sections 5 and 13 of the Lineup Edge CC-CMD). Verification step (2) of that item, what BDL puts in `last_name`, is moot. Nothing above is edited. See `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` section 13.
