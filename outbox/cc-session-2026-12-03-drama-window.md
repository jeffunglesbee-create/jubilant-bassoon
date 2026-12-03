# Session 2026-12-03 (ET, part 3): the NFL drama baselines are rolled to 2023–2025 on `main`; production still serves 2022–2024

**Task:** the owner's "roll it to 2023-2025 and run it", the answer to my question whether the NFL drama baselines should move to seasons 2023–2025. Scope as I offered it: change the window, run the `Update Drama Profiles` job once on a runner, verify the committed profiles.

HEAD progression: `502230c0` (start) -> `ccb91ce2` (mine) -> `a2ed4fa7` (the job's data commit) -> the commit that carries this document. Smoke at start 1131/0 and at end 1131/0 (no assertion added; the end figure is the runner's own step after the inject, and my local run on the identical tree). `SW_VERSION` unchanged (`2026-12-03b`): my commit touches no deploy-path file, and the job's data commit does not bump it; `deploy-gate` syncs it when it deploys.

## Result

- **Done and verified on `main`.** Window rule `ccb91ce2`. Job run `47146904756`, dispatched with no inputs at 16:07:51Z, success by 16:09Z. Data commit `a2ed4fa7` (16:08:57Z). The job's log prints `Seasons: [2023, 2024, 2025]`. The three files it committed are byte-identical to my local regeneration (blob hashes below).
- **Not live.** Production serves the previous block. Read from the deployed page after the data commit: `KC` 56.2, `CHI` 58.3, `ATL` 78, `MIN` 69.8, all of them the 2022–2024 values. The newest `deploy-gate` run was 47117319736 (13:35:34Z, on `cc501bbc`) both before and after that read. I tried the documented remedy, a manual `deploy-gate` dispatch; the permission classifier denied it ("Destructive or Unwanted Actions"). I did not retry it or reach it another way. This is STAGED, below.

## What changed

| commit | change |
|---|---|
| `ccb91ce2` (mine, 3 files, +98 −7) | `scripts/drama_seasons.py` (new, stdlib only): `last_completed_season(today)` is `today.year - 1` from March 1 and `today.year - 2` before it; `default_seasons(today)` is that season and the two before it, **oldest first** (the recency weights 0.20 / 0.35 / 0.45 follow the order given). `scripts/drama_profile_builder.py`: the window is the `DRAMA_SEASONS` value when set, otherwise `default_seasons(date.today())`. `.github/workflows/update-drama-profiles.yml`: the `seasons` input defaults to blank, the literal `2022,2023,2024` is gone from the builder's env, and a stdlib self-test step runs before `pip install`. |
| `a2ed4fa7` (the job, 16:08:57Z) | `chore: update NFL drama profiles 2026`: `index.html` 2/2 lines, `src/legacy/field.js` 2/2, `team_drama_profiles_nfl.json` 32/32. The two lines in each script file are the `// Generated` comment and the `NFL_DRAMA_PROFILES` const. |

From 2026-03-01 to 2027-02-28 the rule gives 2023–2025. The next scheduled run (2027-09-01, `0 10 1 9 *`) gives 2024–2026 without anyone touching a file. `seasons` on a manual dispatch still names any window and wins.

## What the roll does to the numbers (all 32 teams moved; keys identical)

| | 2022–2024 (committed 2026-08-02) | 2023–2025 (now on `main`) |
|---|---|---|
| top 5 | ATL, WAS, IND, MIN, NYJ | CHI 78.0, ATL 75.3, HOU 70.5, DEN 66.7, GB 66.2 |
| KC | 56.2, rank 16 | 57.6, rank 11 |
| largest moves | | MIN 69.8 → 44.3 (−25.5), TEN 63.3 → 42.3 (−21.0), CHI 58.3 → 78.0 (+19.7), WAS 71.3 → 52.4 (−18.9), LV 49.6 → 32.0 (−17.6) |

For scale: re-running the **same** 2022–2024 window today moves the committed values by at most 2.9 (measured earlier today, `outbox/cc-session-2026-12-03-old-reds-sweep.md` in `field-relay-nba`). The moves above are the window, not data revisions: 2022 left the window and 2025 entered it, and the 0.45 weight now sits on 2025.

## Premises, each tried with one command (Rule 100)

| premise | command | result |
|---|---|---|
| the KC-top-5 calibration gate still binds this commit | read the owner's recorded decision in `outbox/cc-session-2026-08-02-nfl-drama-profiles-bracketdo-guard-milestones.md` ("Calibration gate — explicit human decision recorded") | **refuted**: the owner dropped it on 2026-08-02 ("1 please"). KC is 11th under 2023–2025; recorded, not gated. |
| the 2,600,000-byte file ceiling blocks the injection (that document says 75 bytes of headroom) | `wc -c index.html` after the inject; the ceiling comment in `smoke.js` ("Raised 2.6MB → 3.0MB (Aug 2 2026)") | **refuted**: `index.html` is 2,767,665 bytes, the ceiling is 3.0 MB, smoke 1131/0. |
| nflverse serves the 2025 season | the builder on a runner | **held**: 147,928 rows, 855 games across 2023–2025 (854 for 2022–2024). |
| the job's data commit deploys by itself | `gh api "repos/…/actions/runs?head_sha=<a2ed4fa7>"` | **refuted**: 0 workflow runs for that SHA, and the newest `deploy-gate` run is unchanged. Two causes are present, the skip directive in the job's commit message and the workflow's own token (a push made with `GITHUB_TOKEN` starts no push workflows); either alone gives 0. I did not separate them. |
| production serves the previous profiles | the deployed page, read with the headless browser tool, regex over its inline script | **held**: 32 teams, `KC` 56.2, `CHI` 58.3, `ATL` 78, `MIN` 69.8. |
| a deploy now would ship only the roll | `gh api repos/…/compare/cc501bbc…main` filtered to the four deploy-trigger paths | **held**: `index.html` +2 −2 and nothing in `sw.js`, `field_utils.js`, `wrangler.jsonc`; the patch is the `// Generated` line and the `NFL_DRAMA_PROFILES` const. |
| the manual override still wins after the change | builder with `DRAMA_SEASONS=2024,2025`, output to a file, real exit code | **held**: `Seasons: [2024, 2025]`, 570 games, exit 0. (A first read of this showed `exit=1` because `head -4` closed the pipe on the builder; the rerun without the pipe is the measurement.) |

## Verified (artifacts)

- **The rule fails when broken** (Rule 90). `outbox/drama-seasons-mutation-proof-2026-12-03.py` breaks `scripts/drama_seasons.py` ten ways (three boundary shifts, two year off-by-ones, reversed order, one season behind, one ahead, two and four seasons), each in three layers of the self-test (both, table only, loop only), plus one mutation of the loop's own invariant. Every anchor is asserted unique and applied, and a crash does not count as caught. Recorded run: `outbox/drama-seasons-mutation-proof-2026-12-03.log`, 36 runs, `ALL AS EXPECTED`: all 30 product runs CAUGHT, the checker mutation CAUGHT by the loop and not by the table, as it must be. The reversed-order mutant matters most: it would invert the recency weights without any error.
- **The self-test** (`scripts/drama_seasons.py --self-test`): 9 dated rows plus every day of 2020–2040 (7,671 days) against an independent restatement of the rule. 10/10 locally and 10/10 on the runner.
- **The runner.** Run `47146904756`, head `ccb91ce2`, every step success; the commit step pushed `ccb91ce..a2ed4fa`. Lines of its log (as downloaded): `self-test: 10/10`; `Seasons: [2023, 2024, 2025]`; `147,928 raw rows -> 129,647 after filtering`; `855 games processed`; `Injected 32 team profiles`; `Results: 1131 passed, 0 failed`.
- **Byte identity with my local regeneration** (python 3.11, nfl_data_py 0.3.3, pandas 1.5.3, built in a scratch worktree before the push): `git rev-parse HEAD:<file>` on `main` equals `git hash-object` of the local file for all three: `index.html` `073bb6af…`, `src/legacy/field.js` `9927468f…`, `team_drama_profiles_nfl.json` `0f98d9ea…`. The two fetches were minutes apart and agree to the byte.

## What this does not show (Rule 91)

- The mutation proof covers `scripts/drama_seasons.py` only (36 runs). The builder and workflow wiring is shown by one dispatch with a blank input (the `Seasons:` line) and one local override run. **The `schedule` trigger has not run** since the change; by GitHub's expression rules `github.event.inputs.seasons` is blank there too, which I have not observed. The next chance is 2027-09-01.
- One run of the job. One read of the deployed page, at one moment.
- **Nothing here shows the rolled numbers in production**, so `getMatchupDramaBaseline` serving them to `ViewingConditions.evaluate` is unverified until a deploy.

## STAGED (Rule 74): the rolled baselines in production

- **Staged:** `NFL_DRAMA_PROFILES` for 2023–2025 on `main`.
- **Blocked by:** no deploy since `a2ed4fa7` (see the premise table). The manual `deploy-gate` dispatch I attempted was denied by the permission classifier; that is a hold, not something to route around (`docs/CC-CMD-2026-12-03-deploy-rolled-drama-profiles.md`).
- **Unblocked by:** the owner approving the dispatch (or running it in the Actions tab), or any push that touches `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc`.
- **Verify, after:** the deployed page's inline script has `"KC": 57.6`, `"CHI": 78`, `"ATL": 75.3`, `"MIN": 44.3` and no `"KC": 56.2`. The sandbox cannot reach `workers.dev`; read it with the FIELD_Handoff browser tools (navigate, then evaluate a regex over `document.documentElement.outerHTML`) or on a runner.

## Adjacent, not changed (Rule 69)

- **The job still cannot ship its own data.** Its commit carries the skip directive and is pushed with `GITHUB_TOKEN`; the sibling `mlb-weekly-update.yml` dropped the directive on 2026-09-04, and this job did not. Removing it would not be enough, because of the token. A job that dispatches `deploy-gate` itself (`workflow_dispatch` is exempt from the token rule) would close the gap; that is an authorization decision about automatic production deploys, so I left it.
- **The `seasons` override is order-sensitive and nothing checks the order.** `2025,2024,2023` would give the 0.20 weight to 2025. The input description and the builder header now say "oldest first"; neither enforces it.
- **The job's `git push` has no rebase and no retry.** This repository gets pushes from other agents and crons all day; a rejected push fails the job after the data is built. It landed this time (`ccb91ce..a2ed4fa`).
- **The red `Desktop Safari Viewport Audit` run on `ccb91ce2` (47146863746) is not from this change, and it is not new.** The run-level failure is the D3 job never getting a macOS runner (no runner, 0 steps, cancelled at the job's 15-minute timeout). D1's assertion step failed the same way in the runs on `cc501bbc`, `5ca7464b`, `e6f8b174`, `f2a12fa1` and `6f0e8541` (all of today; five of the six earlier runs I read, and the sixth has no D1 job): `"error": "Cannot read properties of undefined (reading 'bind')"`, `"results": []`, on both attempts, so no viewport assertion ran. Those runs ended green only because the job carries `continue-on-error: true`. The audit tests the deployed Worker and nothing was deployed; the runner image (macos-26-arm64 20261123.0526.1), Safari 27.2, node 20.20.2 and `webdriverio@latest` (10.2.0, last published 2026-11-06) are the same in the red run and a green one; the test and workflow files last changed on 2026-06-15 and 2026-06-17. STANDARDS "Known CI Flakiness" describes a different error (an intermittent "Cannot find context"); this one is deterministic. Not touched. I could not read its stderr artifact: the sandbox proxy refuses the artifact host.

## Integration state (Rule 65)

- **Relay contract:** none (client-only; the source is nflverse play-by-play through `nfl_data_py`). **Client consumer:** `getMatchupDramaBaseline(home, away, sport)` inside the `//DRAMA_PROFILES_START` block of `src/legacy/field.js`, called from `ViewingConditions.evaluate`'s chain `storedPeak || matchupBaseline || preGameScore || 50`. Unchanged.
- **Integration status:** job and committed data VERIFIED; production STAGED. **Known mismatches:** none new (the key set is the same 32 teams).

## Reproduce (Rule 68)

```
python3 scripts/drama_seasons.py --self-test                                            # 10/10
python3 outbox/drama-seasons-mutation-proof-2026-12-03.py scripts/drama_seasons.py      # 36 runs, ALL AS EXPECTED
gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/47146904756/jobs --jq '.jobs[0].steps[] | "\(.number) \(.name) \(.conclusion)"'
git rev-parse a2ed4fa7:team_drama_profiles_nfl.json                                     # 0f98d9eaee367724b300a7ce4fb1805fdd1a45d7
```
