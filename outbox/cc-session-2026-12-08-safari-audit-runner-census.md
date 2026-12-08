# CC session 2026-12-08: the Desktop Safari audit's legs that never get a macOS runner: a census, a summary job that names every leg, and the runner proof

**Date:** 2026-12-08 UTC (the census read at 14:42Z, A to C pushed at 14:49Z, the probe fix pushed just before the 14:58:03Z dispatch; the runner reads were still queued at 15:01Z and are appended in a later commit)
**Scope:** jubilant-bassoon only. `.github/workflows/desktop-safari-audit.yml` (the `summary` job and nothing else in the file), one new dispatch-only workflow, `outbox/` (census, harness, fixtures, kept results), `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md`. No page code, no `SW_VERSION` change (2026-12-07c), no relay change, no matrix-job change.
**Instruction:** the owner's "Resume jubilant bassoon activities" (after "All tasks with jubilant bassoon to be stopped for now, find a stopping point please"), under the standing orders: BUILD-ON-A, Rule 100, Rule 90, Rule 91, "no fallbacks, only fixes", "automate follow-ups", direct commits to `main`. The earlier stopping point left the Safari audit's "legs that never get a macOS runner" item open (task 97 in this session's list).

## Result

**Built, pushed and proven locally. The two runner reads are queued behind GitHub's backlog and are not in this document yet.** At 15:01Z the probe (run 48087721729, dispatched 14:58:03Z), the audit this push started (run 48086005370, created 14:49:28Z), the Chrome audit and `Smoke Test + Live Verify` of the same pushes were all `queued`, as were runs of earlier pushes.

1. **Measured.** 77 runs of the audit since 2026-12-03 (pinned 14:20Z): 12 of 154 legs, in 11 runs, are `cancelled` with an empty runner name and 0 steps, and all 11 runs concluded `failure`. GitHub's check-run annotation "The job was not acquired by Runner of type hosted even after multiple attempts" is on 12 of those 12 legs and on 0 of the 142 that ran (`outbox/safari-audit-runner-census-2026-12-08.txt`). The `summary` job said nothing about such a leg, and printed `D1 — ?: 0/0 passed` for a leg whose script crashed.
2. **Built and proven with a stubbed transport.** The `summary` job lists the run's jobs and names every leg; `outbox/safari-summary-mutation-2026-12-08.txt`: 73 assertions, 0 failed; 29 mutants, 29 of 29 as declared.
3. **Proven on this machine against the live jobs API.** The same step, run with the real `curl` for the three real runs, printed `not run: 1; ran without results: 1` for 47889076377, `not run: 2` for 47175020553 and `not run: 0; ran without results: 2` for 47969794793; the probe's block passes on it and fails as declared on six broken variants: `outbox/safari-summary-live-probe-local-2026-12-08.txt`, 18 of 18 executions as declared. This used this session's token, not the probe job's `actions: read` token.
4. **Seen after the census pin, in no count above.** Run 48081916791 (head `779a2fd4a`, the other session's push, created 14:28:59Z): both legs `cancelled` with no runner and 0 steps and the same annotation, D3 at 15 min 01 s (job 147531981150) and D1 at 29 min 37 s (job 147531980522, `completed_at` 14:58:36Z). The 15-minute mark is therefore not what ends every wait. Its `summary` job was `queued` when read; which version of the step it runs is read from its log when it finishes.
5. **Open.** The probe's three jobs and the audit's own `summary` job have not been read on a runner. The commands are under "Verified, and STAGED" below, and the reads are appended under a heading `Result, runner reads` in a later docs commit.

## HEAD progression

| step | commit | what |
|---|---|---|
| start | `ef6d6d858` | the other session's NBA control record; this work began from it |
| after `git pull --rebase --autostash origin main` | `da918e18c` | fourteen commits by other sessions and the bot came in first (`git rev-list --count ef6d6d858..da918e18c`: featured-line probe and fixes, NFL standings probe, the clean-window control, state commits) |
| A | `802017530` | docs: the census (`.mjs`, `.txt`, `.json`) and the CC-CMD |
| B | `ccf52f7cc` | ci: the `summary` job names every leg; its harness, its three fixtures and its kept result |
| C | `c107f6617` | ci: `safari-summary-live-probe.yml` (dispatch only). A to C pushed in one push at 14:49Z |
| C2 | `387dc5786` | ci: the probe block counts a leg's own line and checks the warnings, with its local live proof (made as `8cbd51ed0`, rebased over the bot's state commit `95f316b44`). Carries the skip directive on purpose; pushed just before the 14:58:03Z dispatch |
| D1 | this commit | docs: this document, the HANDOFF entry, the pointer in the 2026-12-03 doc, the post-pin observation in the CC-CMD |
| D2 | not yet made | docs: the runner reads appended under `Result, runner reads` here and in the CC-CMD |

Each commit passed the pre-commit hook, whose output reads `Branch + smoke + units + lint passed` (branch, sync, structural smoke, per-day smoke, units, lint, uPlot drift, generated-artifact check, ESLint); `git branch --show-current` printed `main` after the pushes.

## What was built, per commit

- **A.** `outbox/safari-audit-runner-census-2026-12-08.mjs` reads every run of the audit created from 2026-12-03 to a pinned instant through the jobs API (`gh api`, four retries) and prints its own coverage, six controls, the 12 legs it flags, the wait distribution of the 142 that ran, GitHub's check-run annotation of every leg, and eight mutants of its own tests. The CC-CMD holds the measured facts, the premise table with refutations, the built task, the runner proof, the owner's options and what is not covered.
- **B.** The `summary` job lists the run's jobs through the API and prints, per `desktop-safari (...)` leg, either the assertions it made or `NOT RUN`, `RAN, NO RESULTS FILE`, `ASSERTED NOTHING` or `RESULTS UNREADABLE`; a `::warning` annotation for each leg without a result; the same lines in the step summary; a denominator line. It fails with a named message on an unreadable, truncated or empty jobs list, a leg name it does not understand, or a leg that is not completed. The token is narrowed to `actions: read` (it was read/write on every scope). `outbox/safari-summary-mutation-2026-12-08.mjs` extracts the step from the workflow file and runs it as a runner would, against three real captures of the jobs API and derived variants.
- **C.** `safari-summary-live-probe.yml` prints the step from the audit's file (`--extract`, no copy) and runs it on ubuntu with the real API and the job's real token against three real runs, expecting 1, 2 and 0 `NOT RUN` lines.
- **C2.** The probe block of C was wrong (next section). It now counts a leg's own line, requires one warning per leg and still checks the denominator line. `outbox/safari-summary-live-probe-local-2026-12-08.mjs` reads the committed block out of the workflow file and runs it on this machine against the live jobs API and the three real runs: green on the step as shipped, red as declared on five broken variants and on the first version of the block, each red carrying a `PROBE FAILED` line (`outbox/safari-summary-live-probe-local-2026-12-08.txt`, 18 of 18 executions as declared).

## The probe's first version was wrong, and was caught before it ran (Rule 77, Rule 100)

Premise stated in C's comment: "a step that printed NOT RUN for every leg, or for none, cannot satisfy 1, 2 and 0 at once". It held for the step. It did not hold for the count: the block counted the text `: NOT RUN — ` on every output line, and a starved leg's `::warning` annotation line carries the same text, so each starved leg counted twice. One command refuted it: the real extracted step, run on this machine against the real jobs API for run 47889076377, printed 2 such lines where the probe expected 1 (and 4 where it expected 2 for run 47175020553). The first dispatch, run 48086048551 (created 14:49:41Z), was still queued; it was cancelled before a runner took it, so no red probe was recorded for a correct step. The step itself was right, and its harness-level proofs were not affected. This is the class field-relay-nba's CLAUDE.md Rule 90 counts: the defect was in the measuring apparatus, and a block that had been read and not run looked right.

## The first census run was wrong, and what it showed (Rule 77)

The first census run at 14:38Z had no end pin. It read 80 runs and 160 legs and flagged 16 legs where 12 were declared; the declared-equivalent mutant `M-CANCELLED-ONLY` stopped being equivalent and `A-LOOSE` was no longer equivalent. Cause, read from the printed rows: four legs of runs that the other session's pushes had just started (no runner, 0 steps, `conclusion` null). A queued or running leg looks like a starved one in those two fields. Fixes: the census judges only legs whose `status` is `completed` and reports unfinished ones separately, and takes `--until` so the same 77 runs come back on any later day; the summary step refuses to report on a leg that is not completed (scenario S10, mutant M29). The failing output was kept in the session scratchpad, not committed.

## Premises, each tried with one command (Rule 100)

The table is in the CC-CMD (Section 2): seven rows, three of them refuted (`timeout-minutes` as the cap on the wait; the capacity notice as a marker of starved legs; a queued leg distinguishable by its job fields). One inherited claim was dropped before it was published: my own compaction notes said the 2026-12-07 documents state that the Safari audit "was still queued at 18:30Z"; `grep` over those documents finds no such text, so no addendum was written for them.

## Verified, and STAGED (Rule 61, 74)

**VERIFIED, with the artifact:**

- The census, on the pinned window: `outbox/safari-audit-runner-census-2026-12-08.txt`. 12 of 154 legs have no runner and 0 steps, in 11 of 77 runs; GitHub's annotation "The job was not acquired by Runner of type hosted even after multiple attempts" is on 12 of those 12 and on 0 of the 142 legs that ran; 6 of 6 controls; 8 of 8 mutants as declared (4 caught, 4 equivalent on this data).
- The step, with `curl` and `sleep` stubbed: `outbox/safari-summary-mutation-2026-12-08.txt`, 73 assertions in 15 groups, 0 failed; 29 mutants, 27 caught and 2 declared equivalent, 29 of 29 as declared; `RESULT: PASS`. Regenerated after the last edit of the harness.
- Local gates on the tree that was pushed: the Rule 99 ratchet over both repos (`ratchet OK`), `check-workflow-dup-keys.mjs` (148 files), both workflows parse with PyYAML, smoke assertion A642's three conditions on the audit file (matrix job `continue-on-error: true`, D1 then D3, no `id: D2`), the doc-citation budget (`PASS bare citations do not grow (budget 26)`).
- The workflow diff touches only the `summary` job: every hunk starts after line 123 of the old file; the matrix job ends at line 118.
- The probe block against the live jobs API on this machine: `outbox/safari-summary-live-probe-local-2026-12-08.txt`, `RESULT: PASS`, `coverage: 6 variants x 3 runs = 18 executions against the live jobs API (api.github.com); 18 of 18 as declared`. The shipped step printed `legs listed by the jobs API: 2; asserted: 0; not run: 1; ran without results: 1; ...` for run 47889076377, `not run: 2; ran without results: 0` for 47175020553 and `not run: 0; ran without results: 2` for 47969794793. This used this session's `gh auth token`, not the job's `actions: read` token.
- **Not yet read on a runner (Rule 74):** (1) the probe's three jobs, run 48087721729; (2) this push's audit `summary` job, run 48086005370. *Blocked by:* both runs `queued` at 15:01Z. *Unblocked when:* a runner takes them (the probe is about a minute of ubuntu; the audit needs macOS, and if a leg starves its `summary` job prints the `NOT RUN` line, which would also retire the STAGED item below). *Verify:* `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/48087721729/jobs --jq '.jobs[] | [.id, .name, .conclusion] | @tsv'`, then `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -a 'probe: PASS'` must print `probe: PASS for run <id> (2 legs listed)` for 47889076377, 47175020553 and 47969794793; and `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/48086005370/jobs` names the `summary` job, whose log must contain `legs listed by the jobs API: 2; `.

**STAGED, with unblock criteria (Rule 74):** the `NOT RUN` line produced by the audit's own run, as against the probe's reading of old runs. *Blocked by:* a leg cannot be made to starve on demand. *Unblocked when:* the next audit run in which a leg is cancelled with no runner (11 of the last 77 runs). *Verify:* `node outbox/safari-audit-runner-census-2026-12-08.mjs 2026-12-08 --json-out=<file>` lists the run; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/<id>/jobs` gives the `summary` job id; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<summary id>/logs | grep "NOT RUN"` prints the leg's line.

## Coverage (Rule 91)

- Census: 77 runs read of 77 listed since 2026-12-03 (pinned at 2026-12-08T14:20Z); 154 matrix legs read, 154 completed and judged; annotations read for 154 of 154.
- Harness: the jobs lists are real for 3 runs of 77 (47969794793 both ran, 47889076377 one starved, 47175020553 both starved); the other scenarios are one-field edits of those, named in the result's coverage line (S4b S7 S8 S9 S10). `curl` and `sleep` are stubs.
- Probe: the same 3 runs of 77.
- Not read: the audit before 2026-12-03 (it threw before its first assertion for two months, so a missing runner was not its only silence) and the 20 sampled runs since 2026-06-17 whose jobs failed before the assertion step; the Chrome audit (ubuntu; whether it ever lacks a runner is not measured); why the 42 legs that ran concluded `failure` (task 47).
- Not established: which timer ended nine of the 12 legs at 15 min 01 s to 15 min 02 s. `timeout-minutes: 15` is not shown to be it: two legs that waited 15 min 51 s and 23 min 55 s then ran and passed, and three of the 12 ended at 15 min 20 s, 17 min 11 s and 32 min 43 s.

## Integration state (Rule 65)

- **Producer:** GitHub REST `GET /repos/{owner}/{repo}/actions/runs/{run_id}/jobs?per_page=100`. Fields read: `total_count`, `jobs[].name`, `status`, `conclusion`, `runner_name`, `steps`. For the three starved legs in the captures (47175020553 D1 and D3, 47889076377 D3) the job is `completed`, `cancelled`, with an empty `runner_name` and `steps: []`.
- **Consumer:** the `Summarize results` step of the `summary` job in `desktop-safari-audit.yml`; its results files (`results/desktop-safari-<D>/desktop-safari-<D>-results.json`) are unchanged in shape.
- **Status:** the logic is VERIFIED with a stubbed transport; the live read is in the Result section; the `NOT RUN` line from the audit's own run is STAGED (above). **Known mismatches:** none known between the captures and the live API; the live probe is what would show one.

## Adjacent, seen and not touched (Rule 69)

- The NBA scoreboard route's 403 and the owner's choice among (a), (b) and (c): the other session's record (this repo's HANDOFF part 2 entry of 2026-12-08). Not touched.
- Task 8 of the masked-reds CC-CMD (dropping `continue-on-error` in `smoke-and-verify.yml`) and smoke assertion A642 (which pins it on this audit): the owner's; not touched.
- The owner's Task 3 options for getting the leg to run at all (CC-CMD Section 3): only (a) is built; the recommendation is (a) now and revisit (d), and nothing else was started.
- The three scheduled tasks of this repo (`trig_01Vvj2ht7MhHGYNxJ5vP4vA8`, `trig_01V4cawr3uphha1CESp4CgJ2`, `trig_01GRH95J5SxjppM22mQZ9dQN`) stay enabled: whether to pause them was asked and not answered.

## Open carry-forwards (each has a home)

| carry-forward | home |
|---|---|
| how to get the leg to run at all (options a to e) | CC-CMD `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md`, Section 3, Task 3: the owner's |
| the `NOT RUN` line from the audit's own run | the same CC-CMD, Section 4 (STAGED, with its unblock criteria) |
| classify each assertion that fails now that the audit runs (the 42 failing legs) | the session's task 47; `outbox/cc-session-2026-12-03-safari-audit.md` |
| whether the Chrome audit ever lacks a runner | not measured. The census names its workflow in one constant (`WORKFLOW`), but its six controls are runs of the Safari workflow, so a Chrome census needs controls of its own: a new CC-CMD if the owner wants it |
