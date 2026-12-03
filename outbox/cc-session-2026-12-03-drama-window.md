# Session 2026-12-03 (ET, part 3): the NFL drama baselines are rolled to 2023–2025, on `main` and in production

**Task:** the owner's "roll it to 2023-2025 and run it", the answer to my question whether the NFL drama baselines should move to seasons 2023–2025. Scope as I offered it: change the window, run the `Update Drama Profiles` job once on a runner, verify the committed profiles. After my report that the deploy had been denied by the permission classifier, the owner said "deploy it"; that authorized one manual `deploy-gate` dispatch (section "Deploy").

HEAD progression: `502230c0` (start) -> `ccb91ce2` (mine) -> `a2ed4fa7` (the job's data commit) -> `b8dc8e37` and `4b58e02f` (mine, docs) -> `34197fbd` (an automated current-state commit, the head the deploy shipped; the deploy was a workflow dispatch, so no commit of mine) -> the commit that carries this update. Smoke at start 1131/0 and at end 1131/0 (no assertion added; the end figure is the runner's own step after the inject, and my local run on the identical tree). `SW_VERSION` unchanged (`2026-12-03b`): my commits touch no deploy-path file and the job's data commit does not bump it. The deploy's sync step printed `SW_VERSION already in sync — no commit needed`, and `sw.js` and `index.html` both read `2026-12-03b` on `main` afterwards.

## Result

- **Done and verified on `main`.** Window rule `ccb91ce2`. Job run `47146904756`, dispatched with no inputs at 16:07:51Z, success by 16:09Z. Data commit `a2ed4fa7` (16:08:57Z). The job's log prints `Seasons: [2023, 2024, 2025]`. The three files it committed are byte-identical to my local regeneration (blob hashes below).
- **Live, after the owner's "deploy it".** Before it, production served the previous block: read from the deployed page after the data commit, `KC` 56.2, `CHI` 58.3, `ATL` 78, `MIN` 69.8 (the 2022–2024 values), and the newest `deploy-gate` run was 47117319736 (13:35:34Z, on `cc501bbc`). My first attempt, a manual `deploy-gate` dispatch, was denied by the permission classifier ("Destructive or Unwanted Actions"); I did not retry it or reach it another way, held it in `docs/CC-CMD-2026-12-03-deploy-rolled-drama-profiles.md` and asked. After the owner's word: one dispatch, run `47160261664` (head `34197fbd`), `success`; the deployed page now serves the 2023–2025 block, 32 of 32 teams equal to `team_drama_profiles_nfl.json` on `main`. Section "Deploy" has the run, the read and what each does and does not show.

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
| production serves the previous profiles (before the deploy) | the deployed page, read with the headless browser tool, regex over its inline script | **held**: 32 teams, `KC` 56.2, `CHI` 58.3, `ATL` 78, `MIN` 69.8. |
| a deploy now would ship only the roll | `gh api repos/…/compare/cc501bbc…main` filtered to the four deploy-trigger paths | **held**: `index.html` +2 −2 and nothing in `sw.js`, `field_utils.js`, `wrangler.jsonc`; the patch is the `// Generated` line and the `NFL_DRAMA_PROFILES` const. |
| the manual override still wins after the change | builder with `DRAMA_SEASONS=2024,2025`, output to a file, real exit code | **held**: `Seasons: [2024, 2025]`, 570 games, exit 0. (A first read of this showed `exit=1` because `head -4` closed the pipe on the builder; the rerun without the pipe is the measurement.) |
| the run's own Confirm step shows this deploy is what production serves | the step's script in the job log, and `SW_VERSION` in `sw.js` at `cc501bbc` against `34197fbd` | **refuted as proof**: the step greps the live HTML for the version string `2026-12-03b`, and the previous deploy carried the same string, so it would have passed on the old bundle too. It passed; it does not discriminate. |
| after the dispatch, production serves the rolled block | the deployed page read, then `outbox/drama-deploy-live-compare-2026-12-03.mjs` against `team_drama_profiles_nfl.json` at `34197fbd` and at `a2ed4fa7` | **held**: 32 teams checked, 0 differ at either ref; `KC` 57.6, `CHI` 78, `ATL` 75.3, `MIN` 44.3; no `56.2`. The same comparison against the pre-roll file (`cc501bbc`) reports 32 differ and exits 1. |

## Verified (artifacts)

- **The rule fails when broken** (Rule 90). `outbox/drama-seasons-mutation-proof-2026-12-03.py` breaks `scripts/drama_seasons.py` ten ways (three boundary shifts, two year off-by-ones, reversed order, one season behind, one ahead, two and four seasons), each in three layers of the self-test (both, table only, loop only), plus one mutation of the loop's own invariant. Every anchor is asserted unique and applied, and a crash does not count as caught. Recorded run: `outbox/drama-seasons-mutation-proof-2026-12-03.log`, 36 runs, `ALL AS EXPECTED`: all 30 product runs CAUGHT, the checker mutation CAUGHT by the loop and not by the table, as it must be. The reversed-order mutant matters most: it would invert the recency weights without any error.
- **The self-test** (`scripts/drama_seasons.py --self-test`): 9 dated rows plus every day of 2020–2040 (7,671 days) against an independent restatement of the rule. 10/10 locally and 10/10 on the runner.
- **The runner.** Run `47146904756`, head `ccb91ce2`, every step success; the commit step pushed `ccb91ce..a2ed4fa`. Lines of its log (as downloaded): `self-test: 10/10`; `Seasons: [2023, 2024, 2025]`; `147,928 raw rows -> 129,647 after filtering`; `855 games processed`; `Injected 32 team profiles`; `Results: 1131 passed, 0 failed`.
- **Byte identity with my local regeneration** (python 3.11, nfl_data_py 0.3.3, pandas 1.5.3, built in a scratch worktree before the push): `git rev-parse HEAD:<file>` on `main` equals `git hash-object` of the local file for all three: `index.html` `073bb6af…`, `src/legacy/field.js` `9927468f…`, `team_drama_profiles_nfl.json` `0f98d9ea…`. The two fetches were minutes apart and agree to the byte.

## What this does not show (Rule 91)

- The mutation proof covers `scripts/drama_seasons.py` only (36 runs). The builder and workflow wiring is shown by one dispatch with a blank input (the `Seasons:` line) and one local override run. **The `schedule` trigger has not run** since the change; by GitHub's expression rules `github.event.inputs.seasons` is blank there too, which I have not observed. The next chance is 2027-09-01.
- One run of the job. One committed read of the deployed page, at one moment and from one vantage point (about 17:21Z; an earlier read a few minutes before it agreed for the teams it printed and is not committed).
- **The data block is live; the function that reads it was not exercised on the deployed page.** `typeof getMatchupDramaBaseline` is `"undefined"` in the deployed page's scope, so I read the block and could not call the function there. Evaluated from the committed source instead (the block and function cut out of `src/legacy/field.js`, not the bundle), the pre-roll block (`cc501bbc`) and the rolled block (`34197fbd`) give: KC v MIN 64 -> 52, CHI v ATL 70 -> 77, KC v a team not in the table 54 -> 55, a non-NFL sport `null` in both. Whether `ViewingConditions.evaluate` shows a different number for a live NFL game because of this has not been looked at.

## Deploy (Rule 74: STAGED when this document was first written, closed 2026-12-03)

- **Was staged:** `NFL_DRAMA_PROFILES` for 2023–2025 on `main`. **Was blocked by:** no deploy since `a2ed4fa7`, and my first dispatch denied by the permission classifier. **Unblocked by:** the owner's "deploy it".
- **Re-measured before dispatching** (CC-CMD task 1): the compare API from `cc501bbc` (the last deployed commit) to `main` changed one deploy-trigger path, `index.html`, +2 −2, the `// Generated` line and the `NFL_DRAMA_PROFILES` const; nothing in `sw.js`, `field_utils.js` or `wrangler.jsonc`.
- **The dispatch:** `POST /repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/deploy-gate.yml/dispatches` with `ref=main` at 2026-12-03T17:15:20Z, HTTP 204. Run `47160261664`, event `workflow_dispatch`, head `34197fbd8ac761ddf41890097498cf3ea01dec61`, started 17:15:21Z, job completed 17:17:37Z, `success`, 33 of 33 steps success. The steps: the `SW_VERSION` sync (`SW_VERSION already in sync — no commit needed`), the gates, smoke against source (`1131 passed, 0 failed`), esbuild bundle, comment strip, `wrangler` (`Found 4 new or modified static assets to upload`, `Uploaded 4 files (75 already uploaded)`), and the run's own Confirm step (`live site confirmed serving 2026-12-03b (attempt 1)`).
- **What the run's own evidence shows:** `wrangler` found four changed assets and uploaded them, so this deploy changed what the Worker serves. **What it does not show:** the Confirm step greps the live HTML for the version string, and `cc501bbc` already carried `2026-12-03b`, so that step would have passed on the old bundle too (premise table). It cannot tell this deploy from the previous one.
- **The read that does discriminate** (CC-CMD task 3 and the done condition): the FIELD_Handoff headless browser on `https://jubilant-bassoon.jeffunglesbee.workers.dev/`, a regex over `document.documentElement.outerHTML` for `NFL_DRAMA_PROFILES\s*=\s*\{[^}]*\}`, parsed. Saved verbatim as `outbox/drama-deploy-live-read-2026-12-03.json` (saved 17:22Z): one assignment on the page, 32 teams. `outbox/drama-deploy-live-compare-2026-12-03.mjs` compares it team by team with `team_drama_profiles_nfl.json`. Recorded run `outbox/drama-deploy-live-compare-2026-12-03.log`: `checked 32 teams (32 in the committed file, 32 in the deployed block), 0 differ` at `HEAD` (`34197fbd`) and at `a2ed4fa7`. Its self-test breaks a copy of the read five ways (KC put back to 56.2, a team removed, a value moved by 0.1, a 33rd team, two teams swapped) and catches all five; against the pre-roll file (`cc501bbc`) it reports 32 differ and exits 1.
- **Done condition of the CC-CMD:** met. 32 teams; `"KC": 57.6`, `"CHI": 78`, `"ATL": 75.3`, `"MIN": 44.3`; no `"KC": 56.2`; the run is `success`.
- **Open:** nothing for this deploy.

## Adjacent, not changed (Rule 69)

- **The job still cannot ship its own data.** Its commit carries the skip directive and is pushed with `GITHUB_TOKEN`; the sibling `mlb-weekly-update.yml` dropped the directive on 2026-09-04, and this job did not. Removing it would not be enough, because of the token. A job that dispatches `deploy-gate` itself (`workflow_dispatch` is exempt from the token rule) would close the gap; that is an authorization decision about automatic production deploys, so I left it. The owner's "deploy it" covered this one deploy and did not set that policy. The job's earlier data commit was in the same position (`docs/CC-CMD-2026-08-02-URGENT-trigger-deploy-gate.md`); the mechanism (the skip directive in its message, a push made with `GITHUB_TOKEN`) is unchanged by my edit, so I expect the next scheduled run (2027-09-01) to leave `main` ahead of production the same way. I have not observed that.
- **The `seasons` override is order-sensitive and nothing checks the order.** `2025,2024,2023` would give the 0.20 weight to 2025. The input description and the builder header now say "oldest first"; neither enforces it.
- **The job's `git push` has no rebase and no retry.** This repository gets pushes from other agents and crons all day; a rejected push fails the job after the data is built. It landed this time (`ccb91ce..a2ed4fa`).
- **The red `Desktop Safari Viewport Audit` run on `ccb91ce2` (47146863746) is not from this change, and it is not new.** The run-level failure is the D3 job never getting a macOS runner (no runner, 0 steps, cancelled at the job's 15-minute timeout). D1's assertion step failed the same way in the runs on `cc501bbc`, `5ca7464b`, `e6f8b174`, `f2a12fa1` and `6f0e8541` (all of today; five of the six earlier runs I read, and the sixth has no D1 job): `"error": "Cannot read properties of undefined (reading 'bind')"`, `"results": []`, on both attempts, so no viewport assertion ran. Those runs ended green only because the job carries `continue-on-error: true`. The audit tests the deployed Worker and nothing was deployed; the runner image (macos-26-arm64 20261123.0526.1), Safari 27.2, node 20.20.2 and `webdriverio@latest` (10.2.0, last published 2026-11-06) are the same in the red run and a green one; the test and workflow files last changed on 2026-06-15 and 2026-06-17. STANDARDS "Known CI Flakiness" describes a different error (an intermittent "Cannot find context"); this one is deterministic. Not touched. I could not read its stderr artifact: the sandbox proxy refuses the artifact host.

## Integration state (Rule 65)

- **Relay contract:** none (client-only; the source is nflverse play-by-play through `nfl_data_py`). **Client consumer:** `getMatchupDramaBaseline(home, away, sport)` inside the `//DRAMA_PROFILES_START` block of `src/legacy/field.js`, called from `ViewingConditions.evaluate`'s chain `storedPeak || matchupBaseline || preGameScore || 50`. Unchanged.
- **Integration status:** job, committed data and the deployed data block VERIFIED; the consumer function on the deployed page not exercised (see "What this does not show"). **Known mismatches:** none new (the key set is the same 32 teams).

## Reproduce (Rule 68)

```
python3 scripts/drama_seasons.py --self-test                                            # 10/10
python3 outbox/drama-seasons-mutation-proof-2026-12-03.py scripts/drama_seasons.py      # 36 runs, ALL AS EXPECTED
gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/47146904756/jobs --jq '.jobs[0].steps[] | "\(.number) \(.name) \(.conclusion)"'
git rev-parse a2ed4fa7:team_drama_profiles_nfl.json                                     # 0f98d9eaee367724b300a7ce4fb1805fdd1a45d7
gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/47160261664 --jq '[.event,.head_sha,.conclusion]|@tsv'   # workflow_dispatch  34197fbd...  success
node outbox/drama-deploy-live-compare-2026-12-03.mjs outbox/drama-deploy-live-read-2026-12-03.json --self-test              # 5 of 5 breaks caught, clean copy passes
node outbox/drama-deploy-live-compare-2026-12-03.mjs outbox/drama-deploy-live-read-2026-12-03.json 34197fbd a2ed4fa7        # 32 teams checked, 0 differ at each ref
```
