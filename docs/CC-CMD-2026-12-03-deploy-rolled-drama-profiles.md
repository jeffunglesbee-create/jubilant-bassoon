# CC-CMD 2026-12-03: deploy the rolled NFL drama profiles and read them on the deployed page

**Status:** DONE 2026-12-03. It was HELD on the owner's authorization for one manual `deploy-gate` dispatch (a session's first attempt had been denied by the permission classifier, "Destructive or Unwanted Actions", and was not routed around). The owner then said "deploy it". One dispatch at 17:15:20Z: run `47160261664` (`workflow_dispatch`, head `34197fbd`), `success`. The done condition below is met: the deployed page serves 32 teams, all 32 equal to `team_drama_profiles_nfl.json` on `main`, `KC` 57.6, `CHI` 78, `ATL` 75.3, `MIN` 44.3, no `56.2`. Manifest (Rule 87.5): `outbox/cc-session-2026-12-03-drama-window.md`, section "Deploy"; artifacts `outbox/drama-deploy-live-read-2026-12-03.json` and `outbox/drama-deploy-live-compare-2026-12-03.mjs` / `.log`. The hold covered this one deploy and set no standing policy. BUILD-ON-A: searched `docs/CC-CMD-*.md` for `drama`, `deploy-gate` and `NFL_DRAMA_PROFILES`. `CC-CMD-2026-07-30-revive-nfl-drama-profiles.md` built the feature and `CC-CMD-2026-08-02-URGENT-trigger-deploy-gate.md` recorded that the job's own commit never deploys; neither covers this roll, and nothing here undoes either.

**Scope:** `jubilant-bassoon` only. One workflow dispatch and one read. No source change.

## What was true when this was filed (read 2026-12-03, before the deploy; the session doc has the commands)
- `main` carries the 2023–2025 profiles: the job's commit `a2ed4fa7` (run `47146904756`), `KC` 57.6, `CHI` 78.0, `ATL` 75.3, `MIN` 44.3. Source: `outbox/cc-session-2026-12-03-drama-window.md`.
- The deployed page still serves the 2022–2024 block (`KC` 56.2, `CHI` 58.3, `ATL` 78, `MIN` 69.8). The newest `deploy-gate` run was 47117319736 on `cc501bbc` at 13:35:34Z. The job's commit started no workflow at all (0 runs for its SHA).
- Measured with the compare API, `cc501bbc` to `main`: the only deploy-trigger path that changed is `index.html`, +2 −2, and the patch is the `// Generated` comment and the `NFL_DRAMA_PROFILES` const.

## Probe block (run first; Rule 87.1)
```
git log --oneline -5
gh api "repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/deploy-gate.yml/runs?per_page=3" --jq '.workflow_runs[] | [.id,.event,.conclusion,.created_at,.head_sha[0:8]] | @tsv'
git show origin/main:team_drama_profiles_nfl.json | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); console.assert(d.KC===57.6 && Object.keys(d).length===32, "main must carry the 2023-2025 profiles"); console.log("main KC", d.KC, "teams", Object.keys(d).length)'
```

## Tasks
1. **Re-measure what a deploy would ship.** Take the newest successful `deploy-gate` run's `head_sha` from the probe, then `gh api repos/jeffunglesbee-create/jubilant-bassoon/compare/<that sha>...main` filtered to `index.html`, `sw.js`, `field_utils.js`, `wrangler.jsonc`. Proceed only if the sole change is the two-line profile block in `index.html` (a later `SW_VERSION` sync commit by `deploy-gate` itself is fine). If anything else changed on a deploy path, stop and report it: the owner authorized the roll, not those changes.
2. **Dispatch the documented manual trigger.** `gh api -X POST repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/deploy-gate.yml/dispatches -f ref=main`, then wait on the run it creates. Success is required.
3. **Read the deployed page, not the repository.** The sandbox cannot reach `workers.dev`. With the FIELD_Handoff browser tools: `browser_navigate` to `https://jubilant-bassoon.jeffunglesbee.workers.dev/`, then `browser_extract` in `evaluate` mode with a regex over `document.documentElement.outerHTML` for `NFL_DRAMA_PROFILES\s*=\s*\{[^}]*\}` (the deployed bundle prints it spaced, `"KC": 57.6`); close the session. Or do the same on a runner.
4. **Outbox manifest last (Rule 87.5):** the deploy run id and its head SHA, the regex result, and the done-condition output.

## Done condition (a probe output, not "deployed")
The read in task 3 returns 32 teams with `"KC": 57.6`, `"CHI": 78`, `"ATL": 75.3`, `"MIN": 44.3`, and the match does not contain `"KC": 56.2`; the `deploy-gate` run is `success`.

## Not to do
Do not re-run `Update Drama Profiles`, change its window, or edit it to dispatch `deploy-gate` itself or to drop the skip directive: automatic production deploys from a data job are an authorization decision (session doc, "Adjacent, not changed"), not part of this CC-CMD. Do not edit `wrangler.jsonc`.
