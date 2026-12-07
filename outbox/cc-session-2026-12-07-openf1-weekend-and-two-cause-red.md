# CC session 2026-12-07: the OpenF1 weekend read and its schedule removed, the red on client main recorded as two causes, a ratchet-before-push hook proposed

**Date:** 2026-12-07
**Scope:** jubilant-bassoon (docs and one workflow file) and field-relay-nba (two CC-CMDs, docs only). No source change, no deploy, no `SW_VERSION` change.
**Instruction:** the owner's "Go with Claudes best recommendations" (2026-12-07), sent after the 2026-12-04 request for an account of the time and usage spent. The three recommendations taken: (1) remove the 17 cron entries of `openf1-live-measure.yml` and write the docs this session owed (Rule 67); (2) file the Rule 99 ratchet-in-the-hook idea as a CC-CMD proposal and install nothing; (3) record and flag the red on client main and fix nothing. Not started, on purpose (the owner's concern was scope): every item in the last section.

## HEAD progression and smoke

Client start `63d08af77`. The commits are found by path, because a commit's hash is not known until it lands (`git log --format=%h -1 -- <path>`):

| path | what changed |
|---|---|
| `.github/workflows/openf1-live-measure.yml` | The 17 `schedule` entries removed; `on:` is `workflow_dispatch` only; the header says what the weekend measured and how to re-arm a later window. Everything from `permissions:` down is byte-identical to its parent. |
| `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` | Section 1 gets "The Abu Dhabi weekend's samples, read 2026-12-07"; the Status gets an update sentence; Task 1(b) is NOT DONE and 1(d) is DONE; Task 7 (a to d) is all DONE with its evidence; the Rule 45 flag for `api-web.nhle.com` carries the search that found no owner decision; the Done condition and "Not to do" get a "Read 2026-12-07" sentence. |
| `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` | Task 10 read again (two causes, a per-run table); Task 11 added (the NBA scoreboard 403). |
| `docs/CC-CMD-2026-12-07-ratchet-before-push.md` | New. PROPOSED and HELD for the owner's answer to Q1. |
| field-relay-nba `docs/CC-CMD-2026-12-04-nhl-leaders-allowlist.md` | Status DONE; "Result, 2026-12-07" against each Done condition. |
| field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` | ADDENDUM 2026-12-07 for the client's scoreboard reader. |

Smoke: 1198 passed, 0 failed at the start (HANDOFF's last figure) and at the end (`node smoke.js index.html`, 2026-12-07). `SW_VERSION` is not bumped: nothing under `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc` changed.

## What was read, and from what

- **The OpenF1 weekend.** `node scripts/openf1-live-measure.mjs --summarize outbox/openf1-live-sample-*.json` printed `coverage: 19 samples read from 19 files`: 1 outside-before, 1 running, 17 outside-after, none in a margin. The running sample answered 401 on all five requests; the 18 others answered 200 (race_control 404 `No results found.`). Every scheduled run started at least 3 h 21 min after the last slot of its day (slots from the workflow file as of `63d08af77`, run starts from the run list).
- **Layer 3 against the vendor's windows.** Each `smoke-and-verify.yml` run created 2026-12-04 08:00Z to 12-07 00:00Z (28), its step "Run browser tests against live URL" from the jobs API, start and end classified by the script's own `phaseOf` with `REFERENCE_SESSIONS`: 21 had the step with times, 7 did not. Three read a running phase, all before the dormant commit and all `failure` (47308003821, 47310908329, 47313566949). From run 47315714674 on: 13 steps with times, 2 lead-out, 1 lead-in, 1 outside-before, 9 outside-after, 0 running. The 16 `layer-suites-probe.yml` runs of the weekend (14 success, 2 cancelled) all ran outside a window.
- **Task 7, the NHL leaders.** Relay probe `f7f519b67` (run 47332294760); client commit `2319eb051` deployed by Deploy gate run 47336072424; relay allow-list `2303ed6f6`; relay-base probe `2049d7cdc` (`COVERAGE: 8 of 8 requests answered`, the vendor's state for every id); live-route-probe block 1c PASS (`787db6183`); Layer 3 Mutation run 47712708586 (`coverage: 25 of 25 mutants as declared`, `control red: none`); `CONTRACTS.md` identical in both repos (`cmp`).
- **The red on client main.** The Layer 3 job logs of ten runs, 12-06 23:34Z to 12-07 07:14Z (table in the masked-reds CC-CMD, Task 10). F13 failed in all nine red jobs and F05 in the first seven (it is not in the failing list of the last two); F03, F04 and F10 joined in the three jobs from run 47761613687, which name `403 .../nba/liveData/scoreboard/todaysScoreboard_00.json`. `probe_relay_route` on that route: 403, 16 bytes, `nba returned 403`. No relay `src/index.js` commit since 12-05 changes a line naming `liveData`, `cdn.nba.com` or `todaysScoreboard` (8 commits, 0 matching diff lines in each).
- **The hook proposal.** `grep -c "check-absence-collapse" scripts/pre-commit` prints 0; the CI invocation run locally against the sibling relay checkout exits 0 in 1.2 s; the ratchet step failed after landing on `8f9fe137` (run 47193055397) and `54ea6611` (runs 47309059917 and 47309065320).
- **Gates run before the commits.** Relay: `check-doc-citations` (self-test and run), `cc-cmd-status-check`, `check-scope-claims` (self-test and run), `staged-verifier-check` (self-test and run), `check-handoff-current` (self-test and run), `check-closeout-session-doc`: all exit 0. Client gates: see the end of this file.

## Corrections to my own earlier statements (Rule 100: a premise is refuted by one command before it is published)

1. In chat earlier on 2026-12-07 I attributed the red to the NBA 403 alone. The per-run table refutes it: two causes, and the 403 joined between 02:41Z and 06:09Z. Recorded in Task 10 (re-read).
2. A draft of the weekend reading said no Layer 3 job read a running phase. The jobs API refuted it before it was written into the CC-CMD: three pre-dormant runs did. The text now carries the classification and its coverage.
3. The first commit message for the workflow change paired a measured bound with an inferred slot pairing; it was amended to the measured bound (3 h 21 min). The pairing (7 h 08 min to 8 h 48 min) stays in the CC-CMD, labelled an inference.

## Not verified and not determined (each with the command that would answer it)

- Why the CI loads from 00:45Z to 07:14Z found no `.stream-chip` while one load at about 08:31Z found 3 on 46 cards. Task 10's runner probe, unbuilt and unblocked (about 20 minutes).
- Why the NBA scoreboard route answers 403 now, whether it follows the clock or the day's games, and when it began. Task 11, owner-gated (a FILED relay CC-CMD carries the owner's direction).
- Whether an owner decision exists on keeping `api-web.nhle.com`. Found none by the commands quoted in Task 7; Drive and chat not searched. Rule 45: the owner's.
- The relay CC-CMD's Done 2, "before" half: no committed artifact reads block 1c against the closed allow-list.
- A page probe inside a vendor window (Done condition 2's page-probe clause): not recoverable for 2026; the re-arm recipe is in Section 1.

## Integration state (Rule 65)

- **NHL leaders.** Relay contract: `GET /nhl/v1/skater-stats-leaders/{season}/{gameType}` and the goalie twin, 200 with `rows`, TTL set by the relay's leaders constant (`CONTRACTS.md`, identical in both repos). Client consumer: `fetchNHLPlayoffLeaders`, season from `nhlSeasonIdForDate`. Status: VERIFIED. Known mismatches: none.
- **NBA scoreboard.** Relay: `GET /nba/liveData/scoreboard/todaysScoreboard_00.json`, 403 (the upstream CDN's refusal passed through). Client consumer: `fetchNBAScoreboardViaRelay` through `fetchNBARelayScores`. Status: UNRESOLVED, owner-gated. Known mismatch: the page treats the route as live while the relay serves a refusal.

## Residuals (each is in a CC-CMD; none was started)

Task 10's probe; Task 11 (owner); the hook proposal's Q1 (owner); the Rule 45 question for the NHL host (owner); Task 1(b) of the adjacent-defects CC-CMD (not recoverable). Unchanged by this session and named in their own sections: the `fieldTodayIso` fix (Section 6, Task 5(b)), the view-transition fix (Section 8, Task 6), `continue-on-error` removal (masked-reds Task 8, criterion unchanged), a paid OpenF1 route (Done condition 4).

## Client gates, run 2026-12-07 on the tree that was committed

Each was run the way `smoke-and-verify.yml` and `deploy-gate.yml` run it (the self-test first where the script has one), and each exited 0. The counts are the scripts' own printed coverage lines, not mine.

- `node scripts/check-ruled-out-terms.mjs`: self-test 13/13; the run printed `COVERAGE: 5513 tracked files, 5053 exempt (docs/, outbox/, this file)` and PASS.
- `node scripts/check-doc-citations.mjs`: self-test and run PASS, `bare citations do not grow (budget 26)`.
- `node scripts/check-exposed-secrets.mjs`: self-test and run PASS.
- `python3 scripts/check-push-lands.py`: self-test 19/19; the run printed `OK: all 104 push-retry loop(s) verify that the push landed`.
- `node scripts/check-workflow-dup-keys-logic.mjs` (8/8) and `node scripts/check-workflow-dup-keys.mjs` (`checked 145 file(s) in .github/workflows`): PASS.
- `node scripts/check-session-docs-indexed.mjs`: `checked 13 session doc(s) from the last 14 day(s) (of 163 in outbox/ overall) against HANDOFF.md`, PASS, with this file named in HANDOFF.md.
- `node smoke.js index.html`: `1198 passed, 0 failed`.
- The Rule 99 ratchet, run before the push against the relay checkout at its origin/main (`f205b1f64`, the relay's two doc commits of this session on top of `14eb231f8`): `node scripts/check-absence-collapse.mjs . ../field-relay-nba --require=src/legacy/field.js --require=field-relay-nba/src/index.js --baseline=docs/absence-collapse-baseline.json --baseline=../field-relay-nba/docs/absence-collapse-baseline.json` printed both `require OK` lines and `ratchet OK`, node exit 0. `scripts/pre-commit` does not run it; this is the manual form of what `docs/CC-CMD-2026-12-07-ratchet-before-push.md` proposes to automate.
- `scripts/pre-commit` (smoke, per-day invariants, units, lint, uPlot CSS) runs at each commit and blocks on failure. Its result is not recorded in this file: git keeps no record of whether a commit went through it, and a bypass would carry a `[no-verify: reason]` marker in the message, which `git log --format=%B origin/main -n 8 | grep -c "no-verify"` reads.


## Reading the landing

No hash is written here, because a commit's hash is not known until it lands. For each path in the HEAD-progression table, `git log --format=%h -1 -- <path>` names its commit, and `git show origin/main:<path> | cmp - <path>` exits 0 when the file on origin/main is byte for byte the file in the working tree. The relay's two files were read that way after the relay push on 2026-12-07 and both were identical; the relay commits were rebased once over one incoming docs commit, so the hashes they had before the push are not the ones they have now.
