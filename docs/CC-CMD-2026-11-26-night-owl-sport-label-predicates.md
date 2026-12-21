# CC-CMD-2026-11-26-night-owl-sport-label-predicates

**Repo:** jubilant-bassoon (the client). Symptom read from the relay's archive (`briefs` table), cause read from `src/legacy/field.js` and run from the source.
**Branch:** main — commit directly, no feature branch, no PR. Edit target for JS is `src/legacy/field.js` only.
**Status:** DONE 2026-12-21 — **Task 1's done condition, the College Football count, read PASS on the laboratory's runner:** `CFB` briefs created after 2026-11-26 22:46:00 n 8 (floor 3), xG 0, clean sheet 0, stripped `goal` 0, touchdown 3 as the positive control, seven controls 7 of 7 (field-laboratory `night-owl-cfb-read.yml`, run `50798981050`, 2026-12-21T12:18Z; `outbox/night-owl-college-football-after-2026-12-21.json`; section "Round 4 read 2026-12-21" below). Tasks 0, 1 and 3 built and deployed 2026-11-26 (`cc708b3`); **Task 2 built and deployed 2026-11-30** (`9e60640`, deploy gate run `46417485050`, "Deploy to Cloudflare Workers" and the live-site confirm both 12:21:08Z): Premier League and the six UEFA labels reach `FIELD_SOCCER_VOICE`; the probe prints `"mismatches": 0` (it was 9, then 7; re-run 2026-12-07 on main `8273927`, 2026-12-14 on `a4623e94` and 2026-12-21 on `5e3281d9`, 26 labels). **Task 2's live effect read PASS 2026-12-07:** EPL n = 29 since the deploy, 0 xG mentions, 0 possession percentages (`outbox/night-owl-soccer-voice-after-2026-12-07.json`); on 2026-12-21 the three UEFA labels hold 75 briefs since 2026-11-30 12:22:00 (Champions League 12, Europa League 36, Europa Conference League 27) with 0 xG mentions and 0 possession percentages (information, not a gate; the word possession appears in 6 of the 27 Conference League briefs, 0 of 18 on 2026-12-14, and their text was not read). **The zeros of 2026-11-30, 2026-12-07 and 2026-12-14 had a cause outside this repository (owner: "Cfb games were played, archiving failed"):** the relay served a finished college-football game as `post` and `mapV2ToESPN` reads only `final`, so no Night Owl write was attempted (section "Owner reply 2026-12-14"); the owner chose option (a) ("A, please") and it deployed 2026-12-14 (field-relay-nba `2874aa6`, serving from 17:56:29Z; that CC-CMD's Status is DONE), with no change here. Read 2026-12-21: the relay's boards for 2026-12-14 to 2026-12-21 hold 11 finished college-football games, all `final`, none `post`, and `CFB` Night Owl rows rose from 20 to 28 since 2026-12-14. The weekly read is not re-armed; nothing in this CC-CMD is open.
**Filed by:** CC, as the third CC-CMD of `docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md` (Rule 87.4). Found by Task 0 of `docs/CC-CMD-2026-11-26-night-owl-soccer-invented-numbers.md`: counting xG mentions per sport showed 6 of 13 College Football briefs saying "xG", which no football-code prompt should.

One-liner:
```
git remote get-url origin | grep -q jubilant-bassoon || { echo "WRONG REPO"; exit 1; }
git pull. Read docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md. Execute all tasks.
Do not commit unless confidence >= 95. If score < 95, report verbatim and stop.
```

---

## BUILD-ON-A check (2026-11-26)

Searched `docs/CC-CMD-*.md` by content (`college football`, `cfb`, `getFieldVoice`, `FIELD_SOCCER_VOICE`, `getQualityTarget`, `includes('football')`). The only hit that bears on this is one sentence in `docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md`, Task 1: "`College Football` still gives `goal` in the fallback chain, as before: its `includes('football')` test, an existing quirk this CC-CMD does not touch." That is a recorded exclusion, not a ruling, hold or VOID window; this CC-CMD is the follow-up it named. Nothing here undoes or works around a ruling.

## What was seen (2026-11-26; `briefs` table, read-only counts, no text copied; `outbox/night-owl-brief-counts-by-sport-2026-11-26.json`)

Night Owl briefs 2026-10-27 to 2026-11-26, sport = `College Football`: **13 briefs, all dated 2026-11-14; 12 mention "goal", 4 "clean sheet", 6 "xG", 0 "touchdown"**, 2 mention "points". A football game with no touchdown and a clean sheet is a soccer prompt.

## Cause, run from the source (`scripts/probe-night-owl-sport-label-branches.mjs`, artifact `outbox/night-owl-sport-label-branches-2026-11-26.json`)

The Night Owl fallback prompt chooses a sport's vocabulary three times from the game's `_sport` label with substring tests: the `_terms` line, the margin unit and `getFieldVoice`. The probe cuts the three real expressions out of the source and runs them for the 26 labels the client builds (`V2_SECTION_LABEL` plus the `SOCCER_LEAGUES` sections): **9 of 26 labels land on the wrong sport or on none.**

| label | vocabulary line | margin unit | voice |
|---|---|---|---|
| College Football | **soccer** | **goal** | **soccer** |
| Australian Football (AFL) | AFL (correct) | point (correct) | **soccer** |
| Premier League, UEFA Champions League, Europa League, Conference League, and the three Qualifying labels (7) | soccer (correct) | goal (correct) | **none** |

The soccer branch of the vocabulary line and of `getFieldVoice` tests `includes('football')`, and so does the fallback margin unit; "College Football" and "Australian Football (AFL)" contain it. The seven soccer labels reach no voice because `getFieldVoice` tests the codes (`epl`, `ucl`, `uel`) and the labels are display strings ("Premier League", "UEFA Champions League").

`getQualityTarget(sport)` has the same two faults in its own table: its soccer tags (with bare `football`) are listed before NFL, AFL and CFL, so College, Australian and Canadian football match soccer first; and its coaching text names the sport "soccer" for every key except MLB, NHL and NBA/WNBA, so an NFL, AFL, CFL or tennis game is coached on "recent soccer briefs". Read from the code; the stored scores are per browser and cannot be read from here.

## Result 2026-11-26

**Task 0 (done):** the two artifacts above and the probe.

**Task 1 (built):** `isNonSoccerFootballLabel` in `field_utils.js` with its identical inline copy in `src/legacy/field.js` (smoke A191): true for a label with the word "football" and one of college, ncaa, american, canadian, australian. Used at the fallback margin unit (`!isNonSoccerFootballLabel(_sp) && _sp.includes('football')`) and in `getFieldVoice`'s soccer clause. The `_terms` line sends `college football`, `ncaa football` and `cfb` to the American football line. After: College Football gets `Sport: American Football`, `MARGIN: N-points`, the American football voice; Australian Football gets its own voice; every soccer label keeps what it had (`outbox/night-owl-sport-label-branches-after-2026-11-26.json`: 7 mismatches left, all the soccer-voice case of Task 2).

**Task 3 (built):** `getQualityTarget`'s sport table gains `cfb`, puts `soccer` last, and its coaching text names the sport from a map (MLB, NHL, NBA/WNBA, NFL, college football, AFL, CFL, tennis, soccer).

**Tests:** `field_unit.js` +5 (103 pass); smoke **A748** (the three expressions, run for College / NCAA / CFB, Australian, Canadian, eight soccer labels and four other sports, plus the inline helper identical to the pure one) and **A749** (the real `getQualityTarget` run with a stored-scores stub for 15 labels, each coached on the right sport and no other); `A745` now passes the helper to its margin chain. Smoke 1088 passed, 0 failed. `scripts/mutate-night-owl-sport-label-predicates.mjs`: **19 of 19 mutants red** (the first run reported one anchor that occurred twice and one unit gap, the missing "football word required" test; both fixed before this count). `SW_VERSION` 2026-11-26e.

**Deploy:** commit `cc708b3`, Deploy gate run `45906535731`, success, complete 22:44:44Z. The boundary for the done condition below is `2026-11-26 22:46:00`.

## Task 2 — A soccer voice for the seven labels that reach none (BLOCKED, Rule 74)

What: `getFieldVoice` should return `FIELD_SOCCER_VOICE` for Premier League and the UEFA labels (the soccer clause tests `epl`, `ucl`, `uel`, `uecl`, none of which is in a display label; `isSoccerSportLabel` is the right test). Blocked by: that voice says "Expected goals (xG) tell you more than the scoreline. If xG is available, cite it." and gives "72% possession" as its example, and adding it to about 130 briefs a month (Premier League 62, Europa League 42, Conference League 21, Champions League 6) before the invented-numbers fix (`docs/CC-CMD-2026-11-26-night-owl-soccer-invented-numbers.md`) has been read would extend the voice that invites the numbers. Unblocked when: that CC-CMD's done condition reads 0 with a non-zero number of briefs (read by the follow-up armed for 2026-11-30 12:13Z). Verify after: `node scripts/probe-night-owl-sport-label-branches.mjs` prints `"mismatches": 0`, and A748 gains the seven labels.

## Task 2 result 2026-11-30 (BUILT; unblocked by the invented-numbers done condition, which read 0 of 140)

**Built (`9e60640`):** `getFieldVoice` gets `if (isSoccerSportLabel(sp)) return FIELD_SOCCER_VOICE;` after the World Cup line (that label keeps its own voice). Callers listed (Rule 13): the Night Owl fallback prompt and the playoff Series Brief; the EPL preview uses `FIELD_SOCCER_VOICE` directly and is unchanged. **Tests:** smoke A748 now requires every soccer label the client builds (the census, read from the source) to reach `FIELD_SOCCER_VOICE`, the World Cup its own line; 1123 passed, 0 failed; shown red on three deliberate breaks (clause removed, clause before the World Cup line, clause on the wrong predicate); the harness holds 22 mutants, **22 caught**. **Probe:** `node scripts/probe-night-owl-sport-label-branches.mjs` prints `"mismatches": 0` (`outbox/night-owl-sport-label-branches-after-2026-11-30.json`). `SW_VERSION` 2026-11-30a. **Live effect, STAGED (Rule 74):** what: EPL, Champions, Europa and Conference League Night Owl briefs written after 2026-11-30 12:22:00 carry no xG mention and no possession percentage (the voice now reaches them and says to cite xG when available; the numbers rule follows it). Blocked: none written since the deploy. Unblocked when: those labels' games are seen by the client. Verify: the follow-up's query 5.

## Done condition for Task 1 (Rule 89), as refined 2026-11-30 by the double-check (`outbox/night-owl-recheck-2026-11-30.json`)

After the deploy, `night_owl` briefs with sport `College Football` (**stored in `briefs.sport` as `CFB`**; the display label matches no row on any day, found 2026-12-07) created after `2026-11-26 22:46:00`: **n >= 3**, and in them **0 with `xG`, 0 with `clean sheet`, and 0 with `goal` once `field goal`, `goal line` and `goal-line` are removed**; `touchdown` is counted as a positive control. The first wording ("matching `goal`") would have failed a correct football brief: the plain substring matches `field goal`, which the table shows in 8 of 25 CFL briefs (1 after the removal) and in both NFL briefs (0 after). Artifact `outbox/night-owl-college-football-after-<date>.json`. College football is in season through the bowl games (to mid-January); below n = 3, re-arm and never call it passed on zero rows (read 2026-11-30: 0 briefs since the deploy; all-time 20, last 2026-11-14).

## Done condition for Task 2's live effect (Rule 89), same date

EPL and the three UEFA labels (**stored in `briefs.sport` as `EPL`, `UEFA Champions League`, `UEFA Europa League` and `UEFA Europa Conference League`**), created after `2026-11-30 12:22:00`: **pooled n >= 20** with 0 xG mentions and 0 possession percentages; below 20 the counts are reported with no verdict. Read 2026-11-30 15:59Z: **one brief** (EPL, 14:29:38Z, 0 and 0). The floor is the smallest n that would catch a 15% reintroduction of the numbers 96% of the time (0.85^20 = 3.9%); at n = 10 it would miss one 20% of the time.

## Round 2 read 2026-12-07 (the follow-up armed 2026-11-30, fired 12:16Z; D1 reads 12:17Z to 12:21Z; counts only)

| read | result |
|---|---|
| probe | `node scripts/probe-night-owl-sport-label-branches.mjs` on main `8273927`: `"mismatches": 0`, 26 labels |
| the code behind the briefs | `fetchNightOwlFromClaude`, `getFieldVoice`, `isSoccerSportLabel`, `isNonSoccerFootballLabel`, `getQualityTarget` and `FIELD_SOCCER_VOICE` are byte-identical in `src/legacy/field.js` at `9e60640` and at `8273927`; 27 commits touched `field.js` or `field_utils.js` in between and none changed these |
| Task 1, College Football (`CFB`, created after 2026-11-26 22:46:00) | **n = 0** (0 never rewritten): **NOT READ**. The window holds 344 Night Owl briefs of 13 labels and none is football-code; the latest `CFB` brief is 2026-11-14 23:17:31, the latest `CFL` 2026-11-08, the latest `NFL` 2026-09-28. `CFB` briefs exist for two dates in the season (2026-09-12: 7, 2026-11-14: 13) |
| Task 2 live effect (EPL and UEFA, created after 2026-11-30 12:22:00) | **pooled n = 29** (7 never rewritten, 22 rewritten), xG 0 and possession percentages 0 in each split: **PASS as written** (floor n >= 20). All 29 are `EPL`; the UEFA labels have no brief since the deploy (last briefs 2026-11-26 and 2026-11-27), so the pool says nothing about their text. Positive control: the same predicate fires on 57 of 139 briefs of these labels before the numbers fix. Pooled mean `quality_score` 166.86 (EPL only; reference 165.29 for 10 labels) |

**Two premises of the follow-up's SQL were wrong, found by listing the table's labels before querying (Rule 100).** `briefs.sport` stores the code, not the display label: `CFB` (not `College Football`), `EPL` (not `Premier League`) and `UEFA Europa Conference League` (not `UEFA Conference League`). `sport = 'College Football'` matches no row on any day, so the Task 1 query as written would have read zero for ever, whatever the table held, and looked like the unread state it was waiting for. The 20 all-time `CFB` briefs are the 20 this CC-CMD has always counted (xG 8, clean sheet 4, stripped `goal` 15, touchdown 0), which is how the right label was confirmed. The two done conditions above now name the stored labels.

**The re-run query for Task 1** (expect n >= 3, then xG 0, clean sheet 0, goal_stripped 0; `touchdown` is the positive control and should be above 0 once n is large enough; run as printed 2026-12-07 it returns n = 0, and with only the lower bound moved to `2026-01-01` the same text returns n 20, xG 8, clean sheet 4, touchdown 0, goal_stripped 15, so it can match):
```
SELECT COUNT(*) AS n,
       SUM(CASE WHEN updated_at IS NULL OR updated_at = created_at THEN 1 ELSE 0 END) AS n_never_rewritten,
       SUM(CASE WHEN brief_text LIKE '%xG%' THEN 1 ELSE 0 END) AS xg,
       SUM(CASE WHEN LOWER(brief_text) LIKE '%clean sheet%' THEN 1 ELSE 0 END) AS clean_sheet,
       SUM(CASE WHEN LOWER(brief_text) LIKE '%touchdown%' THEN 1 ELSE 0 END) AS touchdown,
       SUM(CASE WHEN LOWER(brief_text) LIKE '%goal%' THEN 1 ELSE 0 END) AS goal_raw,
       SUM(CASE WHEN REPLACE(REPLACE(REPLACE(LOWER(brief_text),'field goal',''),'goal line',''),'goal-line','') LIKE '%goal%' THEN 1 ELSE 0 END) AS goal_stripped
FROM briefs WHERE brief_type = 'night_owl' AND sport = 'CFB' AND created_at >= '2026-11-26 22:46:00'
```

**Re-armed (Task 1 only; Task 2's live effect has passed).** Weekly from 2026-12-14 with `send_later`, label `CFB`. The rule stops re-arming after 2027-01-20 and reports to the owner. The same read also prints the UEFA labels' counts when a UEFA matchday's briefs exist, as information and not as a gate. Why no `CFB` brief was written on the Saturdays of 2026-11-21, 11-28 and 12-05 is not established; the table says only that none exists.

## Round 3 read 2026-12-14 (the follow-up armed 2026-12-07, fired 12:15Z; the read ran 12:38Z on the laboratory's runner; counts only)

**Verdict: NOT READ, n = 0 (the third zero).** `CFB` briefs created after 2026-11-26 22:46:00: none. The same statement over all time returns n 20 (never rewritten 15, xG 8, clean sheet 4, touchdown 0, goal raw 15, stripped goal 15), so it can match. Seven controls pass: the window is not empty, the label is stored, the old-brief floor holds, the predicates fire, the window is within all time, and both counts agree with the label lists. The window holds 648 Night Owl briefs of 15 labels and none is football-code. The latest `CFB` brief is 2026-11-14 23:17:31, so the Saturdays of 2026-11-21, 11-28, 12-05 and 12-12 hold none. Artifact: `outbox/night-owl-college-football-after-2026-12-14.json`.

**Route.** The Cloudflare D1 connector refused its sign-in on 2026-12-14 (the first call and a reconnect), and `*.workers.dev` is outside the session's egress allowlist, so the read ran as the laboratory's `night-owl-cfb-read.yml` (field-laboratory `942be25d`, run `49287965980`): five single SELECTs through the relay's `/d1/execute`, none selecting `brief_text`. Its statement for `CFB` is the SELECT printed in the Round 2 section above, compared by command (691 bytes each, identical after whitespace and the quoted boundary; three one-change copies read different). Its own proof ran first in the same job: a self-test of 31 checks on a real SQL engine, and 13 of 13 file-level mutants of a copy of the script caught. The next rounds use the same route: dispatch the workflow, read the job log, copy the counts between its two JSON markers. The connector is not needed.

**Why a weekly read cannot move the count.** One call site writes `night_owl` rows: `archiveBrief('night_owl', …)` in `src/legacy/field.js`, run in the browser after `fetchNightOwlFromClaude` returns text. The relay's tracked source outside `docs/` and `outbox/` holds only comments and the label-migration script (`git grep`, 2026-12-14). A `CFB` row needs a browser session that generated a Night Owl brief for a college-football game. Why none did on four Saturdays is not established. The unblock is unchanged: at least 3 `CFB` briefs after 2026-11-26 22:46:00.

**Source.** `fetchNightOwlFromClaude` is the only one of the six functions that changed since `9e60640`, in two commits after round 2: `4d568970` (NBA box-score id lookup, 3 lines out and 1 in) and `b1332c63` (the NBA/WNBA PPG-leaders block removed under NO-BDL-A, 9 lines out). Both are NBA/WNBA-only. `getFieldVoice`, `isSoccerSportLabel`, `isNonSoccerFootballLabel`, `getQualityTarget` and `FIELD_SOCCER_VOICE` are byte-identical. The positive control (`9e60640~1` against `9e60640`) reads CHANGED on two of them. The probe prints `"mismatches": 0` over 26 labels on `a4623e94`.

**UEFA (information, not a gate).** 66 UEFA briefs now exist after 2026-11-30 12:22:00 (Champions League 12, Europa League 36, Europa Conference League 18). None mentions xG, none carries a possession percentage, and none contains the word possession. Round 2 found none.

**Re-armed.** Weekly: next read 2026-12-21, written to the next artifact named night-owl-college-football-after-2026-12-21.json. The rule stops re-arming after 2027-01-20 and reports to the owner.

## Owner reply 2026-12-14 ("Cfb games were played, archiving failed"; the cause found by running the client's page, not by the scheduled read)

**Cause: the relay and the client use different words for a finished football game.** The relay's `/v2/games` serves a finished college-football game as `state: "post"` (the NFL the same; NBA, NHL and soccer serve `final`). The client's `mapV2ToESPN` reads only `'final'`, so a `post` game is held as `in`. `checkForNewFinals` acts only on `post`, so `saveEspnFinal`, `renderNightOwlRecap` and `archiveBrief('night_owl', …)` never run for it. Nothing rejects the write on the way; none is attempted. This closes round 3's "why none did on four Saturdays is not established".

**Measured on the real page.** The client bundled from `b0e8f1e9`, one Playwright run per row, the relay and ESPN stubbed with the 2026-12-12 Celebration Bowl's own fields, 45 s each, a snapshot every second. The record, the script and its sha256 are field-laboratory `1fdc6a1b`, `outbox/cfb-final-word-page-test-2026-12-14.txt` and the `.cjs` beside it.

| the stubbed relay serves | the page holds the game as | `night_owl` POSTs |
|---|---|---|
| `final` | `post` for 45 of 45 s; Night Owl panel shown | 1 |
| `post` (what it serves today) | `in` for 45 of 45 s; panel hidden | 0 |
| `post`, and an ESPN final answering at once | `in` for 45 of 45 s | 0 |
| `post`, and an ESPN final answering after 4 s | `in` 20 s, `post` 25 s, `in` again at the next V2 poll | 1 |

The first row is the instrument's positive control: it sees a POST when one is made. The last row is the one path that writes a `CFB` row under `post`: the legacy ESPN poll asks for college football once at bootstrap, and when its answer lands after the V2 poll's first, the page holds `post` for about 25 s until the next V2 poll (about 30 s) flips it back. That path is consistent with the 20 historical `CFB` rows (2026-09-12 n 7, 2026-11-14 n 13); it is not shown to be their cause.

**NFL, read from the relay 2026-12-14T15:02:17Z** (`GET /v2/games?sport=nfl&date=2026-12-13`): 13 of 13 games `post`. Night Owl rows by label since 2026-11-01: NHL on 40 days, EPL 27, NBA 24, eleven other leagues 6 to 22, `CFB` 1, NFL none (NFL's only rows are 2 on 2026-09-28). A natural experiment, confounded by which sports a browser session had open; corroboration only.

**Where the owner's words hold.** The games were played: `regular_season_games` holds 58 `CFB` games for 2026-11-21 and 53 for 2026-11-28 (the margin gate is not the reason: 2026-12-05 and 2026-12-12 hold no game over 20). The relay's own archive wrote its `CFB` rows on 11-21, 11-28, 12-05 and 12-12 (`game_live`, `game_recap`, `pre_game`). The `night_owl` write is the client's, and for a `post` game it is never attempted. Correction to a premise held during the read: the 2026-12-12 row before today's re-key was Army-Navy; the Celebration Bowl sat under 2026-12-13 until relay `dd92ee0`.

**Decision, the owner's** (field-relay-nba `docs/CC-CMD-2026-10-24-v2-final-word.md`, appended 2026-12-14 in `cf699e3`, Status unchanged): (a) the relay says `final` everywhere (no client change; Rule 60; recommended), or (b) the client reads both words (two lines, `mapV2ToESPN` and the stale-final guard, plus a SW bump and smoke; Rule 64 calls it a compensation). Nothing is built. Unblocked when the owner names (a) or (b).

**Effect on Task 1.** The College Football count cannot read anything but zero until (a) or (b) deploys and a college-football game finishes with a browser session open. The weekly read stays armed (next 2026-12-21, stopping after 2027-01-20); a zero before the fix is expected, not a finding. After the fix the first Saturday or bowl day is the read, and the floor is unchanged: at least 3 `CFB` briefs after 2026-11-26 22:46:00.

**Not shown.** How the 20 historical rows arose; that the deployed page equals the local bundle (bytes not compared); NFL, WNBA, AFL, MLB or college-basketball on the page (only the NFL relay read and the college-football runs were made); what a card shows for a finished game held as `in`.

## Owner decision 2026-12-14 ("A, please"): option (a), deployed and read

**The owner chose (a): the relay says `final` for every finished game.** field-relay-nba `2874aa6` changed the five adapters that said `post`; the Worker serves it from 17:56:29Z (Deploy RELAY Worker run 49344709200, `success`). Nothing changed in this repository's code (Rule 60), and no Rule 64 compensation was added. The relay's record is its `docs/CC-CMD-2026-10-24-v2-final-word.md` (Status DONE, "Results 2026-12-14") and `outbox/cc-session-2026-12-14-v2-final-word.md`; CONTRACTS.md carries the word, byte-identical in both repositories.

**Read on the real relay and the real bundle** (field-laboratory probe run 49357545227, the client at `4015c28d`; evidence `outbox/v2-final-word-20261214T181811Z.txt` in field-laboratory): 8 of 8 boards, 71 of 71 finished games `final`; the page held 35 of 35 finished games of its seven polled sports as `post` in `espnScores`; the Night Owl chain made 1 `night_owl` POST for College Football. The same bodies with `final` put back to `post` fail on every board and layer (the page holds 35 as `in`; the chain makes no `night_owl` POST for College Football). In the table of the section above, the first row is now what the relay serves and the second row is the old behaviour.

**One consequence to know.** The stale-final guard in `fetchV2AllScores` (the `fg.state === 'final' && fg.start` block) used to see only the NBA, NHL and soccer finals, because only those boards said `final`; it now sees every sport's finals and drops one whose UTC start date matches neither the UTC nor the ET query date. Read from source and held by the probe's page run under its own clock (35 of 35); not run on a live evening board.

**Effect on Task 1.** The floor is unchanged: at least 3 `CFB` briefs after 2026-11-26 22:46:00, with 0 xG, 0 clean sheet and 0 stripped `goal`. It cannot read more than zero until a college-football game finishes with a browser session open on the deployed page, and none has finished since the deploy. The weekly read (`trig_012tAW791WnG6YqenhkndfzQ`, next 2026-12-21T12:15Z) was amended 2026-12-14 18:50Z to say the fix has deployed, to run a source check with a positive control on the relay, and to treat a zero after a college-football game day as a failure to investigate (Rule 77).

**Not shown.** A finished football card on the deployed page; the first `CFB` `night_owl` row written under the fix; the NFL, WNBA, AFL, MLB and college-basketball cards on a live evening (the probe read their bodies and held them in the bundle, not on the deployed page). Unblocked when a game finishes with a browser open; verify with the weekly read or, on a game day, field-laboratory's `v2-final-word-probe.yml` for the boards and `live-score-probe.yml` for the card.

## Round 4 read 2026-12-21 (the follow-up armed 2026-12-14, fired 12:15Z; the read ran 12:18Z on the laboratory's runner; counts only)

**Verdict: PASS, n = 8.** `CFB` briefs created after 2026-11-26 22:46:00: n 8 (never rewritten 2), xG 0, clean sheet 0, touchdown 3, goal raw 3, stripped `goal` 0; the latest is 2026-12-20 05:11:13. Positive control, the same statement over all time: n 28, xG 8, clean sheet 4, touchdown 3, goal raw 18, stripped `goal` 15 (2026-12-14: n 20, xG 8, clean sheet 4, touchdown 0, stripped `goal` 15). All-time rose by 8 while the window went from 0 to 8, so the eight are new rows, and they add no xG, no clean sheet and no stripped `goal`. Seven controls pass; the job's own proof ran first (31 of 31). The window holds 855 Night Owl briefs of 18 labels (648 of 15 on 2026-12-14); football-code labels: `CFB` 8 and `NFL` 14 (the window held none on 2026-12-14, and NFL's only rows were 2 on 2026-09-28). Artifact: `outbox/night-owl-college-football-after-2026-12-21.json`.

**Step 0, the word (read before the count, as the prompt orders).** field-relay-nba's Status for the word is DONE 2026-12-14. Source check in the relay checkout at `652c182f`: `git grep -a -c -E "[?:] 'post'" origin/main -- src/index.js` prints nothing and exits 1; the same command at `2874aa6^` prints 5, so the pattern can match. Deployed relay: `GET /v2/games?sport=cfb&date=<D>` for the 8 dates 2026-12-14 to 2026-12-21 (checked 8 of 8, HTTP 200 each, full bodies by curl): 13 games, 11 `final`, 0 `post`, 2 `pre` (2026-12-21, not started at the read). The finished games sit on the boards of 2026-12-15 (2), 2026-12-16 (1), 2026-12-18 (3) and 2026-12-19 (5), kickoffs 2026-12-15T22:30Z to 2026-12-20T01:00Z; the boards of 2026-12-14, 12-17 and 12-20 hold no game. A zero would therefore have been a failure to investigate; there was none.

**Route.** `night-owl-cfb-read.yml` was dispatched at 12:18:33Z on main (`815d5b33`); run `50798981050` was created 12:18:32Z and succeeded 12:18:49Z (job `156767943776`). The script and the workflow have one commit (`942be25d`), so the statement check of 2026-12-14 stands; it was not re-run. The Cloudflare D1 connector answered the daily drama read earlier the same morning, so its sign-in works again; the read did not use it.

**Source.** `node scripts/probe-night-owl-sport-label-branches.mjs` prints `"mismatches": 0` over 26 labels at `5e3281d9`. The six functions against `9e60640`, by the 2026-12-14 method: five byte-identical (`getFieldVoice`, `isSoccerSportLabel`, `isNonSoccerFootballLabel`, `getQualityTarget`, `FIELD_SOCCER_VOICE`); `fetchNightOwlFromClaude` changed in the same two NBA/WNBA-only commits (`4d568970`, `b1332c63`) and is byte-identical to its text at `a4623e94`. Positive control (`9e60640~1` against `9e60640`): CHANGED on exactly `getFieldVoice` and `FIELD_SOCCER_VOICE`. The sha256 prefixes of all six equal those recorded on 2026-12-14.

**UEFA (information, not a gate).** 75 briefs after 2026-11-30 12:22:00 (Champions League 12, Europa League 36, Europa Conference League 27; 66 on 2026-12-14): 0 xG, 0 possession percentages. The word possession appears in 6 of the 27 Conference League briefs (0 of 18 on 2026-12-14). It is in no done condition, the read selects no text, so its context is not known, and no action was taken.

**Closed.** Task 1's done condition passed, so the Status is DONE and the weekly read is not re-armed. Shown after the artifact was written: one read-only SELECT through the Cloudflare D1 connector at about 12:34Z (`changed_db` false, `rows_written` 0; a count and two timestamps, no text) returns the same 8 briefs with earliest `created_at` 2026-12-16 05:06:19, latest 2026-12-20 05:11:13 (UTC), and 0 rows at or before 2026-12-14 17:56:29, the time the fix began serving, so all eight are dated after the deploy. Not shown: which finished games the eight briefs belong to (the reads select no event or team); why eight briefs for eleven finished games (a brief is written by a browser session with the page open when a game ends, and which sessions had it open is not read); and a finished football card on the deployed page, which is named first in the first item under "Not read yet" in field-relay-nba `docs/CC-CMD-2026-10-24-v2-final-word.md`; that CC-CMD's section "Results 2026-12-21" (`3cb73c05`) holds its unblock and corrects its verify path (`live-score-probe.yml` judges in-play cards only).

## Not in scope

The soccer prompts (the invented-numbers CC-CMD), the relay's briefs, the `getQualityTarget` thresholds and scale, and a single sport-class function replacing the three substring chains (a refactor; its own prompt, commit and smoke run, Rule 69).
