# CC session 2026-12-21: full-frame capture of the 2022 BDB archive, for the playground drive-chart prototype

**Repo:** jubilant-bassoon. **Branch:** main (owner approved the push to main this session).
**HEAD:** 4acacad at the start. Commits are listed under "What was built".
**No CC-CMD.** Direct owner instruction in session ("yes, build and dispatch it"), following a search of Drive, the relay and this repo for updated NGS information (`docs/NGS-SOURCES-2026-12-20.md`, both repos).
**SW_VERSION:** unchanged. No deploy-trigger path is touched.

## Why this exists

`field-playground/prototypes/nfl-drive-chart-3d` draws 22 players on 545 of 1,066 plays of 2022 week 2, at two frames per play (`ball_snap`, `pass_forward`), from `bdb_event_frames.json`. That file is a 2-frame cut of the Kaggle archive: dropbacks only, under a 2,000,000-byte ceiling, no orientation, speed, acceleration or heading. The 2026-12-20 NGS sources doc was read for a way past that and found none: `microsite/chart` is JPEG images (coordinates never extracted; the doc's own image fetch failed on a protocol-relative URL), `statboard` is aggregates, ESPN is one-dimensional. The route to more frames is the archive already wired here.

## Where it lives, and why not the laboratory

The Kaggle credentials (`KAGGLE_USERNAME`, `KAGGLE_KEY`) are this repository's secrets; `build-bdb-frames.py` and `bdb-update.yml` run here for that reason (`CC-CMD-2026-10-15-build-bdb-frames`, ruled 2026-10-16). The laboratory has no Kaggle reference anywhere (grep of `.github`, `scripts`, `docs`, `outbox`, `CLAUDE.md`, `HANDOFF.md`: only two data-verification docs in `docs/` mention the word, and they were not read for this). LAB-FIRST-A leaves "the captures that feed this repo" to the client and says where work can live in one repo only, that repo decides. This is a capture; the computation on it goes to the playground and the laboratory.

## BUILD-ON-A: what was read first

- `CC-CMD-2026-10-15-build-bdb-frames` (relay), Status DONE 2026-10-16, rulings read. Its 2,000,000-byte ceiling and "one row per named event frame, never per tick" govern the artifact the relay SERVES (measured on the served response, fetched on demand by phones). This capture is not served: no R2 write, no relay route, no client consumer, never bundled. It does not undo or work around those rulings. Its instruction "do not modify the six existing BDB files or their builders" holds: `build-bdb-frames.py` is imported, not changed. Its note that The Root needs a span from `snap` to `pass_forward`, which two frames cannot give, is a use of this capture.
- `CC-CMD-2026-10-16-bdb-vintage-retrofit` (client), Status DONE 2026-10-18. The capture carries `season: 2022` and `sourceDataset` on its envelope and no `targetYear`, as `bdb_event_frames.json` does.
- `docs/data-sourcing-legitimacy-2026-05-29.md` rates Big Data Bowl YELLOW (commercial productization not granted; research and derived metrics only). Rule 45: no legal verdict is made here. The capture is raw coordinates, as `bdb_event_frames.json` already is (committed under `outbox/nfl/`, mirrored in the laboratory), for 7 of the archive's 136 games; the volume is unmeasured until the full run reports it. It is for a playground prototype that ships nothing. **Flag for the owner:** whether raw per-frame tracking may be committed here is the owner's call, and the answer decides whether the full run's file stays.

## What was built

- `scripts/capture-bdb-full-frames.py`: `--mode probe` (first `--max-rows` rows of week 2, no game filter, report only) and `--mode full` (whole week file, `--games`, writes one file per game, `outbox/bdb-full-frames/bdb-full-frames-2022-w2-<gameId>.json.gz`, so a consumer can load one game). Imports `build-bdb-frames.py` for the Kaggle reader, `season_of`, `plays_index`, `standardise`, the source string and the declared position convention.
- `.github/workflows/bdb-full-frames-capture.yml`: dispatch-only, inputs `mode`, `games`, `max_rows`; runs both self-tests first; commits the report and the capture with the bot's usual retry and `is-ancestor` landing check.
- Per play: every frame, 22 players plus the football, `x, y, s, a, o, dir`, events and frame types by index, club per entity, offense and defense from `plays.csv`. Positions are the builder's offense-right frame; `o` and `dir` get the same 180 degree rotation on left plays. Entity-major arrays, delta coded per entity, angles in tenths of a degree with a wrapped difference.
- It fails, with the measured numbers in the report, on: a header without a needed column; a requested game absent from week 2 or without tracking rows; `dir` agreeing with the player's own displacement on under 90% of moving samples, on left or right plays; `o` within 45 degrees of `dir` on under 70% of sprinting samples; over 2% of tracked plays excluded; a file that decodes to different values than were built; a game's gzipped file over 12,000,000 bytes, or all files over 40,000,000. Nothing is shrunk to fit, and a failed run writes no data file. The ceilings are this session's choice (the first draft said 20 MB for one file, written before the probe showed plays run a median 152 frames, not the roughly 80 assumed); 32 MiB per file is the artifact publisher's limit.
- A play whose entities do not share one run of consecutive frames, or whose frame carries two events, or whose series is partly absent, is excluded with a named reason and counted. It is never repaired.

## Verified, and how

| claim | artifact | result |
|---|---|---|
| analysers and an end-to-end pass behave | `python3 scripts/capture-bdb-full-frames.py --self-test` on synthetic rows | 0 failed (75 checks) |
| the self-test can fail (Rule 90) | 27 mutants of the script, each with a unique applied anchor, run through the self-test | 34 of 34 caught (27 of the analysers and the reader, 7 of the per-game packaging); 5 of the first 27 survived (consecutive-frame check, speed floor, sprint floor, round-trip guard, checksum over angle fields) and each got a test; 3 are caught by a crash rather than an assertion |
| the whole path writes and reads back | dry run of `run()` against synthetic Kaggle files, full mode | exit 0; report and one `.json.gz` per game written; checksum built equals checksum decoded for each |
| the failure paths exit 1 | same dry run | game absent from week 2; game with no tracking rows; heading 90 degrees off |
| no BallDontLie token | `node scripts/check-no-bdl.mjs` | PASS, 0 hits |

## The probe, run on the real archive

Dispatch run 50701157154 (workflow_dispatch of `bdb-full-frames-capture.yml` on `dc0cd4a`, `mode=probe`, success, 3.9 s of reading). The first 400,000 rows of `tracking_week_2.csv`, no game filter, report committed as `outbox/bdb-full-frames/bdb-full-frames-probe-latest.json`. Coverage: 115 plays seen, 114 accepted, 1 excluded (`frame-sets-differ`, game 2022091900 play 137; probably the play the row limit cut, not confirmed). It is a sample of 115 plays, not of the week.

| premise | measured |
|---|---|
| header holds what the script needs | yes: `gameId,playId,nflId,displayName,frameId,frameType,time,jerseyNumber,club,playDirection,x,y,s,a,dis,o,dir,event` |
| 22 players and the football on every play | 23 entities on 114 of 114 accepted plays |
| the football has no `o` and no `dir` | NA for both on 17,219 football rows (one per frame of the accepted plays) and on no player row |
| frames are consecutive and the same for every entity | true for 114 of 115 plays; the other is the 1 excluded play, probably the one the row limit cut (not confirmed) |
| frames are 100 ms apart | median 100 ms; 17,105 of 17,105 steps within 10 ms |
| `dir` follows the declared angle convention | 47,737 of 47,762 samples on left plays, 45,969 of 45,995 on right plays (99.9% and 99.9%) |
| the alternatives fail | counter-clockwise from +x 9% and 9%; clockwise from +x 0.004% and 0%; from -y 0% and 0% |
| the 180 degree rotation of `dir` on left plays is needed | with `dir` left unrotated: 0 of 47,762 |
| `o` follows `dir` on sprinting samples | 17,499 of 21,329 (82.0%) |
| frames per play | min 51, median 152, max 296; 61% of rows are `BEFORE_SNAP`, 38% `AFTER_SNAP`, 0.7% `SNAP` |
| events | 24 distinct strings, among them `line_set`, `ball_snap`, `pass_forward`, `pass_arrived`, `man_in_motion`, `shift`, `huddle_break_offense`, `first_contact`, `tackle`, `touchdown` |

## The full run

Dispatch run 50703826935 (`workflow_dispatch` on `e2550d6`, `mode=full`, the prototype's seven games, success, 54.6 s). Report: `outbox/bdb-full-frames/bdb-full-frames-build-latest.json`; data committed by the bot as `8f55f83`.

| measure | value |
|---|---|
| tracking rows read / kept | 6,704,339 / 3,102,953 (0 malformed) |
| plays with tracking / in `plays.csv` for these games | 840 / 840 |
| plays emitted | **839 of 840** (99.88%); 1 excluded, named: game 2022091800 play 2122, `partial-missing-o` |
| entities per play | 23 on 839 of 839 |
| frames per play | min 31, median 163, max 489; 134,779 frames; 3,099,917 player-frames |
| frame step | 100 ms; 133,940 of 133,940 steps within 10 ms |
| `dir` follows the declared convention | left 370,726 of 371,069 (99.91%); right 355,938 of 356,231 (99.92%) |
| `o` within 45 degrees of `dir` when sprinting | 127,609 of 159,038 (80.2%) |
| size, gzipped | 7 files, 1.94 to 2.57 MB each, **16,382,220 bytes in all** (54,206,586 raw) |
| raw bytes by field, all games | x 8.1 MB, y 8.4 MB, s 8.4 MB, a 8.9 MB, o 9.3 MB, dir 10.6 MB |
| each file reads back to what was built | 7 of 7 |

Checked afterwards by hand, from the committed files (not part of the workflow):

- **Against the 2-frame extract the prototype uses today** (`field-laboratory data/bdb-event-frames-2022-w2.json`, 1,036 items): all 22,792 player positions equal the capture's at the same event frame, max difference 0.0000 yd, 0 items whose play is absent, 0 whose event is absent, 0 players absent. Both are built with the same `standardise`, so this proves the frame indexing and the decoder, not the source's frame; the angle convention is proven by the `dir` rows above.
- **Against the prototype's 1,066 plays:** 839 have a full-frame play, and the capture holds no play the prototype lacks. By type: pass 525 of 545, run 303 of 331, qb_kneel 11 of 12, punt 0 of 65, no_play 0 of 57, extra_point 0 of 37, field_goal 0 of 19. Why the archive's `plays.csv` holds 840 plays for these games and none of those four types was not investigated.

## Residual and open

- **Owner's call (Rule 45):** the capture is raw per-frame tracking, 16.4 MB gzipped, now in this repository's history under `outbox/bdb-full-frames/`. Big Data Bowl is rated YELLOW in `docs/data-sourcing-legitimacy-2026-05-29.md`. If it should not stay, deleting the files does not remove them from history.
- **The consumer (was STAGED, Rule 74): wired 2026-12-21.** `field-playground/prototypes/nfl-drive-chart-3d` commit `0ac8b3c` reads the capture at pin `5a1157a`, decodes it (reference decode in `scripts/frames-lib.mjs`, which reproduces this capture's checksum for 7 of 7 games) and plays every frame. Its verifier, run on the deliverable over every tracked play, shows the page equal to this capture: 839/839 plays, 120,692/120,692 sampled player-frames in position and speed, orientation within 8.5e-6 deg, frame count equal to `p.n` on 839/839; and the cross-check above, 22,792/22,792, runs in its build. Session doc there: `docs/outbox/cc-session-2026-12-21-nfl-drive-chart-3d-full-frames.md`.
- **The "stuck" run was a real hole in the commit step, now fixed.** Run 50701630966 (a `mode=full` dispatch at 00:33:40Z) sat queued for over 20 minutes, then started at 01:15:42Z from the ref it was dispatched at (`head_sha` `e2550d6`, which predates the capture files; an earlier version of this note named `28fb6ac`, which is the runner image provisioner's commit in the log header, not the checkout) and concluded **success** at 01:17:51Z. Its log (job log, 2026-12-21) shows what happened: it built the capture, committed, `git pull --rebase` hit an add/add conflict on all 7 capture files and the report (they had landed on `main` since its checkout), the push never ran, and the job still passed. Nothing on `main` changed (`git diff 5a1157a HEAD -- outbox/bdb-full-frames` is empty). Cause: the step checked `git merge-base --is-ancestor HEAD origin/main`, and after a conflicted rebase HEAD is detached on a commit that is already on `origin/main`, so the check passes with nothing pushed. Fix (this commit): a `landed` flag set only by a push that succeeded, the rebase aborted before a retry, and a failure message when no attempt landed. Proven on a real run: run 50710492555 (`mode=probe`, dispatched from `5b9e83f`, queued 47 minutes, job 02:40:21 to 02:41:49Z, success) committed, its `git pull --rebase` replayed that commit onto `bd4176f` (another bot's push in the meantime), the push landed (`bd4176f..669b080`, bot commit `669b080`), and `landed=1` was set. The conflict path is proven on a throwaway repo pair only, not in Actions: each scenario run through the step's own text: add/add conflict, old step exit 0 with the commit absent from origin (the hole), new step exit 1; stale base without conflict, new step exit 0 and landed; clean, exit 0 and landed; mutant (flag never set), exit 1 on the stale-base case that must land. The same check string, `git merge-base --is-ancestor HEAD origin/main`, is in 104 of 154 workflow files here (all 104 also contain `pull --rebase`), 17 of 99 in field-laboratory, 39 of 297 in field-relay-nba and 1 of 83 in field-playground (grep, 2026-12-21, after this fix; field-tonight has none). Whether each of them can reach a conflicted rebase, and so pass with nothing pushed, is NOT assessed: it needs a step that commits files a concurrent writer can also add or change. That is the work for a CC-CMD, and none is filed here.
- **A stray probe.** Run 50701605652 was a `mode=probe` run started by the Handoff `trigger_workflow` tool, which cannot pass inputs; it rewrote the probe report with the same numbers. Dispatch with inputs through `gh api`, as run 50703826935 was.

## Part 2 (2026-12-21, later): the players capture, the consumer, and corrections

- **Players capture** (`scripts/capture-bdb-players.py`, commit `e1f9d35`, run 50705910425, data commit `5a1157a`): the archive's `players.csv` for exactly the 516 nflIds the capture holds, with position, name, height and weight, in `outbox/bdb-full-frames/bdb-players-2022-w2.json` (30 KB, sha256 `3c8d5272eb310a75bac1e88154fd45846721c4440851cd9fd32b4447e3787cc3`). Positions: WR 68, CB 48, DE 45, TE 42, DT 41, RB 40, OLB 39, T 35, G 32, FS 25, ILB 24, SS 24, QB 17, C 16, NT 8, MLB 7, FB 4, DB 1. 13 self-test checks; 10 of 10 mutants of the script caught in a harness whose anchors were asserted unique.
- **Correction.** The script's docstring and the commit message of `e1f9d35` said the nflverse roster has no week-2 row for 12 of the 516 ids. That was wrong: the first probe split the roster CSV on commas and misaligned the quoted fields. With the build's CSV reader the roster has a week-2 row for all 516, and team equals club on 18,458 of 18,458 player-slots. The docstring is corrected in this commit (the pushed commit message cannot be amended). What remains true, and is the reason the capture exists: the roster's position is coarse (OL, DL, LB, DB), the archive's is the fine one. The roster's names and jerseys are used; its heights differ from the archive's by -3 to +2 inches for 94 of the 516 (weights equal).
- **Still open, and not mine to decide:** the Rule 45 flag above (raw per-frame tracking in this repo's history). Why 20 passes, 28 runs, 1 kneel and every punt, field goal, extra point and no-play are absent from the archive's play list is not investigated.
