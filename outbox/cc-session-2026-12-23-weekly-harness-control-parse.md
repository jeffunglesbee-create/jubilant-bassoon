# 2026-12-23 (ET): the weekly Draw-tab harness reads its control run from smoke's summary line

Owner, 2026-12-23: "Go with Claudes best recommendations", in answer to a question that proposed this one-line change here and an admission of the workflow in field-relay-nba's dead-cron baseline until its next scheduled run.

## What changed
- `scripts/mutate-tennis-draw-pick.mjs`: the `controlFailed` assignment reads the summary line, `/Results: \d+ passed, (\d+) failed/`, where it read the first `N failed` anywhere in smoke's output. One insertion, one deletion, commit `0dc8214`, on top of `92c0b48`.
- `SW_VERSION` unchanged (`2026-12-23a`). No page, relay or served file changed; no deploy.

## Why
- `Mutation harnesses (weekly)` failed its last three scheduled runs: 48411522598 (12-09), 49860407356 (12-16), 51353762965 (12-23). Each stopped at step 4 with `control (unmutated copy): smoke exit 0, 1 failed` and `HARNESS DEFECT`. Smoke itself was green: `Results: 1371 passed, 0 failed`.
- Cause: the row `A762/S5` (added by `a8ad9a8b`, 2026-12-09T06:56:06Z, the NBA on-court retirement) has "U1 failed" in its label, and its line prints before the summary, so the first `N failed` was `1 failed`. Found by bisecting the 26 commits that touch `smoke.js` between the last green scheduled run's head (`1e09042b`) and the first red one's (`0349c086`); the evidence is field-relay-nba `outbox/mutate-tennis-draw-pick-control-parse-2026-12-23.log`.
- field-relay-nba's `silently-dead-crons` judges a workflow on its last three scheduled runs, so it read this one as new decay (run 51412745937, red at 18:57Z).

## Integration state (Rule 65)
- **Relay contract:** none changed. The consumer of this workflow's result is field-relay-nba `silently-dead-crons` (`scripts/watch-silently-dead-crons.mjs`), which reads `runs?event=schedule`.
- **Checked locally, on `92c0b48`:** the old parse exits 1 (`control (unmutated copy): smoke exit 0, 1 failed`, `HARNESS DEFECT`); the new parse exits 0 (`0 failed`, `ran 28 mutations, caught 28 of 28 ...; not caught 0; harness defects 0.`), and the tree is untouched afterwards. `node smoke.js index.html` 1371 passed, 0 failed before the commit. Pre-commit (smoke, units, lint) and pre-push (ratchet, citations, no-BDL) passed. The fixed expression still goes red for a summary of `2 failed` and for no summary at all (relay evidence log, section D).
- **VERIFIED live:** `workflow_dispatch` run 51445417416 on `main` at `0dc8214`: success, step 4 success, log lines `control (unmutated copy): smoke exit 0, 0 failed` and `ran 28 mutations, caught 28 of 28 (a neutral edit counts when smoke stays green); not caught 0; harness defects 0.`
- **Still STAGED (Rule 74): the watch turning green.** What is staged: field-relay-nba `silently-dead-crons` reading this workflow healthy. Blocked by: the watch judges scheduled runs only, and the next one is Wednesday 2026-12-30 06:40Z (the last three started 8 to 15 hours late). Unblocked when: that run succeeds and the watch runs after it. Verify: `gh api "repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/mutation-harnesses-weekly.yml/runs?event=schedule&per_page=1" --jq '.workflow_runs[0] | [.conclusion, .created_at] | @tsv'` prints `success` and a 2026-12-30 date. Until then field-relay-nba's `docs/dead-cron-baseline.json` admits the key with a review date.

## Not done
- Nothing from this scope. Searched `scripts/` and the top-level `.js` and `.mjs` files for the expression `(\d+) failed`: this script is the only match, so no other parse of smoke's output has the same shape.
