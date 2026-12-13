# Session 2026-12-12 (client) — PL client verify: the sheet-opened check and the `_plVerify.pushAllDataSport` merge

- **Date:** 2026-12-12 (ET). Work started 21:13 after the owner picked the fix (estimate 45 min); fix live 21:30; done condition read 21:33.
- **Owner instruction:** "fix" (21:04), then "PL verify fix (main page)" chosen from four options. At 21:16 the owner added that this is a separate issue from the prototype creation analysis, which is the crux of the original ask.
- **CC-CMD:** none (direct owner instruction).
- **HEAD progression:** `0305986` → `c41a904` → `c3bfd27`. The bot commit `f160f37` (the red control run's result) sits between them. The fix was committed locally as `4a8f4da` and became `c3bfd27` after a rebase onto `f160f37`; the committed `index.html` is the same file (sha256, first 16 hex: `415cbf5dc3098401`, tested and committed).
- **Smoke:** 1325 passed / 0 failed at start; 1333 / 0 at end (+8: `PL-VERIFY-001`, 7 cases and 1 coverage assertion).
- **SW_VERSION:** `2026-12-12b` → `2026-12-12c` in `sw.js`, `src/legacy/field.js` and `index.html`.

## Defect

`pl_client_verify.js` Probe 2 puts a synthetic game (`pl-verify-game`, sport label `Premier League`) into `allData` through `window._plVerify.pushAllDataSport`, then opens its bottom sheet. The function looked the sport up by name and did nothing when the slate already held it. On a day with a real "Premier League" entry the synthetic game never reached `allData`, `openBottomSheet` returned at its `if (!game)` guard before writing `#bs-content`, and the checks "Key Moments section label rendered" and "Goal event text rendered in Key Moments" read an empty sheet and failed (18/20). "bs-pl-inject anchor replaced" passed on the empty sheet because an empty sheet has no anchor.

## Per-commit summary

1. `c41a904` — `pl_client_verify.js`: a 21st check, "bottom sheet opened for the synthetic game" (`window._currentBottomSheetGameId === 'pl-verify-game'`), placed ahead of the checks that read the sheet; its failure message names the cause. Script only, no deploy.
2. `c3bfd27` — `src/legacy/field.js` (`_plVerify.pushAllDataSport`): when the sport exists, each game is appended to that entry once (by `_id`), and the entry's `games` list is made if it has none. A caller that passes an existing sport without a games list now throws, where it was skipped. `index.html` synced, `sw.js` and SW_VERSION bumped, `smoke.js` `PL-VERIFY-001`, the mutation harness and its transcript. Callers of the function: `pl_client_verify.js` (2 calls, both pass games) and `drama_arc_amnesty_probe.js` (sport `AmnestyProbe`, same `_id` in both cases, so its second call is still a no-op).

## Root-cause evidence (measured 2026-12-12; methods in brackets)

| Fact | Result |
|---|---|
| Unmodified script, Chrome 158.0.8127.107 (a third browser build), live page [local Playwright 1.66.0, 2 runs] | 18/20 both times; `_currentBottomSheetGameId` stayed null, `#bs-content` length 0, 4 real Premier League cards on the page |
| Same script, only the sport label changed to `Premier League (verify)` [same harness, 2 runs] | 20/20 both times; sheet id `pl-verify-game`, `#bs-content` length 1629 |
| Slate record in CI for 12-12 [NFL standings manifests (`diag.cardSports`) matched to PL verify summaries within 67 s] | 21 of 21 matched runs had Premier League on the slate, all 21 read 18/20 |
| Slate record 12-08 14:28Z to 12-10 13:50Z [same join] | 16 of 17 runs matched; Premier League on the slate in 0 of 16; all passing |
| All history [same join, 224 summaries] | 160 matched; Premier League on the slate: 57 fail / 10 pass; no Premier League: 11 fail / 82 pass |
| Playwright/Chromium between the 12-10 pass and the 12-12 fail [derived from npm publish times and each package's `browsers.json`, not logged] | Chromium 159.0.8154.6 → 160.0.8195.19 through the unpinned install; not the cause, since Chrome 158 reproduces the failure |

The history join is supporting evidence, not proof: 10 passes have Premier League cards recorded, the slate record belongs to another browser session up to 67 s away, and `allData` of the verify session itself was never recorded. The mechanism is shown by the direct reproduction and the label counterfactual. The new check now records the sheet id when it fails.

## Verification

| Claim | Artifact | Result |
|---|---|---|
| The new check goes red on the unfixed live page, in CI | run 49055697701 on `c41a904`; `outbox/pl-verify-summary-2026-12-13T02-21-15-634Z.json` | 18/21; red: the new check and the two Key Moments checks |
| The pin goes red when the fix is taken out | `outbox/pl-verify-merge-mutation-2026-12-12.txt` (M1 restores the original function) | red on C2, C4, C6 |
| The pin is not satisfied by a looser merge | same transcript, `outbox/pl-verify-merge-mutation-2026-12-12.mjs` | 6 of 6 mutants applied and caught; control 1333 passed / 0 failed; 0 other assertions red |
| The fixed page passes before deploy | deploy-shaped build (`build-bundle.mjs`, `strip-comments.js`) served on localhost, Chrome 158, 2 runs [session only, not committed] | 21/21 both times, 4 real Premier League cards on the slate |
| The fix deployed | deploy gate run 49056476754 (success); `curl` of the live `/sw.js` at 21:33 ET | `SW_VERSION = '2026-12-12c'` |
| End to end, post-deploy, on a Premier League day | run 49056713383 (`workflow_run` after the deploy); `outbox/pl-verify-summary-2026-12-13T02-33-00-521Z.json`; matched `outbox/nfl-standings-manifest-2026-12-13T02-32-17-493Z.json` (43 s earlier) | 21/21; `diag.cardSports` lists "Premier League" |

**Verification slip, corrected before commit.** After the last edit to `src/legacy/field.js` I ran `sync-source.mjs` through `tail`, which hid its failure (the repo's divergence guard fired). `index.html` still held the previous text (it had a `|| []` default on `sport.games`), and smoke, the mutation run and the local run were done against that text. The pre-commit hook blocked the commit with "index.html block diverged from src/legacy/field.js". `index.html` was restored from HEAD (its diff against HEAD had been only generated sync output, checked line by line), re-synced, and all three proofs were redone on the final text. The transcript in the outbox is the second run.

## Coverage and limits

- `PL-VERIFY-001` executes 7 of 7 designed cases over the real text of `_plVerify.pushAllDataSport` only; the rest of the `?pl-verify` test API is not run by smoke.
- The branch for a sport the slate does not hold (`if (!ex) { ...; return; }`) has not run live since the change. Designed cases C1, C5 and C7 run it in smoke. Its first live run is the next post-deploy PL verify run on a day with no Premier League entry on the slate; expected 21/21.
- Only one slate shape has been seen live after the fix: a Premier League matchday.

## Observations (not part of this task, no action taken)

- `pl-client-verify.yml` runs the script with `continue-on-error: true`, so the job is green whatever the script reads. 71 of 224 committed summaries are red; no tracked file other than the script and the workflow reads the summary shape (searched 2026-12-12).
- The same workflow installs `@playwright/test` unpinned and does not print the version it got.
- The jubilant-bassoon clone is shallow (404 commits, boundary `8c3437d`), so `git log -- <file>` names the boundary for any file untouched since. Use `gh api 'repos/jeffunglesbee-create/jubilant-bassoon/commits?path=...'` for a file's real history.
- The relay serves `PL_SEASON_CURRENT='777'` (the 2025/26 season) and `/pl/fixtures?gameweek=N` returned `[]` for all 38 gameweeks on 2026-12-12. Not investigated.
