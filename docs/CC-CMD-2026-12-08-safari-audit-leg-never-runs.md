# CC-CMD 2026-12-08: A Desktop Safari audit leg that never gets a macOS runner asserts nothing, and the summary job does not say so

**Status:** DONE except Task 3, which is the owner's. Task 1 (the `summary` job names every leg the jobs API lists, and says what each one did) is BUILT and proven under mutation on this machine: `outbox/safari-summary-mutation-2026-12-08.txt`, 73 assertions, 0 failed, 29 mutants all as declared. Task 2 (the same step, on a runner, against three real runs) is DONE: run 48087721729 concluded success and each of its three jobs printed `probe: PASS`, with 2, 1 and 0 NOT RUN lines as declared (`outbox/safari-summary-live-probe-2026-12-08.txt`, quoted under `## Result`). Its first dispatch (run 48086048551) was cancelled while queued, because running the real step against the real API from this machine showed that the probe's own count was wrong (Task 2); the fixed block is proven against the live API in `outbox/safari-summary-live-probe-local-2026-12-08.txt`, 18 of 18 executions as declared. The audit's own `summary` job has been read in three audit runs that carry the step, with a token of `actions: read` and `metadata: read` only. In 48088965361 and 48090633968 both legs ran and the step printed `asserted: 2` (`outbox/safari-summary-audit-own-read-2026-12-08.txt`). In 48086005370, the run the landing push started, D1 was never given a runner, and the step printed `D1 — Laptop ESSENTIALS: NOT RUN — the job was cancelled with no runner and 0 steps, so no assertion was made at this viewport` with `asserted: 1; not run: 1` (job 147588457682, `outbox/safari-summary-audit-own-read-not-run-2026-12-08.txt`). Task 3 is the owner's and is not started.

**Scope:** `jubilant-bassoon`: the `summary` job of `.github/workflows/desktop-safari-audit.yml` (and nothing else in that file), `.github/workflows/safari-summary-live-probe.yml` (new, `workflow_dispatch` only), `outbox/` (census, harness, fixtures). Out of scope, and not touched: the matrix job's `runs-on`, `timeout-minutes`, `continue-on-error` (smoke assertion A642 pins it), matrix and steps; `tests/desktop-safari-viewport.js`; the Chrome audit; the failing assertions of the 42 legs that did run (task #47's classification); any relay change.

**Existing CC-CMDs searched by content before filing (BUILD-ON-A, 2026-12-08):** `grep -rli` over `docs/` for `not acquired`, `macOS capacity`, `runner starv`, `never got a runner`, `no runner` finds nothing. The CC-CMDs that name the Safari audit are `CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (its Task 8, removing `continue-on-error`, is about `smoke-and-verify.yml` and is the owner's; this CC-CMD leaves every `continue-on-error` as it is), `CC-CMD-2026-12-03-chrome-audit-espn-denial.md` (lists the Safari audit as out of scope) and `CC-CMD-2026-12-04-viewport-all-spec-never-runs.md` (a different file). None rules on the audit's runner, timeout or summary. The one earlier record of a starved leg is `outbox/cc-session-2026-12-03-safari-audit.md`, "macOS capacity": D3 waited 23 min 55 s and D1 "was cancelled after 32 min 43 s; why D1 was cancelled was not read". It is answered below and a pure-append addendum points here.

## 1. What is wrong (measured 2026-12-08)

**A leg that never gets a runner is a leg that asserted nothing, and the run goes red for it.** `outbox/safari-audit-runner-census-2026-12-08.mjs` reads every run of this workflow created from 2026-12-03 to 2026-12-08T14:20Z through the jobs API, `--until=2026-12-08T14:20:00Z` so the same 77 runs come back on any later day. Its printed result is `outbox/safari-audit-runner-census-2026-12-08.txt` (JSON beside it):

```
coverage: 77 runs read of 77 listed since 2026-12-03; 154 matrix legs read, 154 completed and judged, 0 not completed ...
controls: 6 of 6 as declared
legs with no runner and 0 steps: 12 of 154; runs with at least one: 11 of 77; runs with both legs: 1
```

- 12 legs, D1 eight and D3 four, in 11 runs; run 47175020553 lost both. All 12 are `cancelled` with an empty runner name and 0 steps. All 11 runs concluded `failure`, although the matrix job is `continue-on-error: true`: a failing assertion is masked, a leg that never ran is not.
- Nine of the 12 ended at 15 min 01 s to 15 min 02 s. The other three ended at 15 min 20 s (47242061882, D3), 17 min 11 s (47200873494, D1) and 32 min 43 s (47195479889, D1).
- The 142 legs that did get a runner started: under 1 min, 111; about 5 min, 20; about 10 min, 7; 1 to 4.5 min, 1; 5.5 to 9.5 min, 1; 15 min or more, 2 (15 min 51 s in 47199382462 D1 and 23 min 55 s in 47195479889 D3; both ran and passed their job). Their conclusions: 100 success, 42 failure.
- By UTC day (legs / no-runner legs): 12-03 58/8, 12-04 72/1, 12-06 2/0, 12-07 20/3, 12-08 2/0.
- **After the census pin, in no count above:** run 48081916791 (head `779a2fd4a`, created 2026-12-08T14:28:59Z) lost both legs with the same annotation, D3 at 15 min 01 s (job 147531981150, `completed_at` 14:44:00Z) and D1 at 29 min 37 s (job 147531980522, `completed_at` 14:58:36Z). The second ending is not at 15 minutes.

**GitHub states the reason, on every one of the 12.** The check-run annotation of each reads `The job was not acquired by Runner of type hosted even after multiple attempts`. The census reads the annotations of all 154 legs: that text is on 12 of the 12 legs the predicate flags and on 0 of the 142 legs that ran, so the two sets are equal and the predicate has a signal independent of the two job fields it is built from. Every one of the 154 legs also carries `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times.`, which is therefore a standing notice on this runner type and does not separate the 12 from the rest.

**The summary job says nothing about such a leg.** Read from the job logs (`gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<id>/logs`):

| run | legs | what the `summary` job printed | its conclusion |
|---|---|---|---|
| 47175020553 (job 144508491275) | neither got a runner | `# Desktop Safari Viewport Audit Results`, `Timestamp: 2026-12-03T18:47:56Z`, nothing else | success |
| 47889076377 (job 146884613269, push `55d8c0e0a`) | D3 never got one, D1 ran | the same two lines, then `D1 — Laptop ESSENTIALS: 13/13 passed`; D3 is not mentioned | success |

**Two more states the same step hides.** A leg that ran and wrote no results file is not mentioned either. A leg whose assertion script crashed writes the `error` object that `tests/desktop-safari-viewport.js` prints when it catches (`{ engine: 'webkit', deviceId: DEVICE_ID, error: err.message, results: [] }`), which has no `total` and no `passed`; the step run on that file printed `D1 — ?: 0/0 passed`. That is what the audit's own summary printed while `webdriverio@latest` threw `reading 'bind'` before the first assertion (2026-10-07 to 2026-12-03): run 42955248674 (2026-11-11), summary job 130309351940, printed `D1 — ?: 0/0 passed` and `D3 — ?: 0/0 passed` after two legs that had concluded `failure`, and the summary job concluded `success`.

## 2. Premises, each with the one command that tried to refute it (Rule 100)

| premise | command | result |
|---|---|---|
| a starved leg is invisible in the summary | the two job logs above | held |
| `timeout-minutes: 15` counts queue time, so it ended the wait | the census's wait distribution | **refuted as a cap**: two legs waited 15 min 51 s and 23 min 55 s and ran. And three of the 12 ended after 15 min. Which timer ended the nine at 15 min 01 s is **not established** |
| the cause is unknown | the check-run annotations of the 12 | GitHub names it: not acquired by a hosted runner after multiple attempts. Why no macOS arm64 runner was free is not something this repo can read |
| a leg that ran carries the same annotation | the annotations of the 142 | held: 0 of 142 |
| the capacity notice marks the starved legs | the same read | **refuted**: it is on 154 of 154 |
| a crashed leg prints something distinguishable | the pre-change step on the `error` shape, then the real summary log of a November run (42955248674) | **refuted** twice: `D1 — ?: 0/0 passed` both times |
| a queued leg can be told from a starved one by its job fields | the first census run at 14:38Z read three runs a push of that hour had just started | **refuted**: a queued leg also has no runner and 0 steps; that run printed 16 flagged against 12 declared and the declared-equivalent mutant `M-CANCELLED-ONLY` stopped being equivalent. Only completed legs are judged now; the step refuses to report on a leg that is not completed |
| the summary job's token may list a run's jobs | `permissions: actions: read` on that job | **not yet read on a runner**: Task 2 |

## 3. Tasks

1. **BUILT (this commit set). The `summary` job reads the run's jobs from the API and reports every `desktop-safari (...)` leg.** Per leg it prints one of: `D1 — Laptop ESSENTIALS: 13/13 passed` (the line it printed before, unchanged); `NOT RUN` (completed, no runner, 0 steps; names the job's conclusion); `RAN, NO RESULTS FILE`; `ASSERTED NOTHING` (the `error` object, or `total` 0); `RESULTS UNREADABLE`. Each leg without a result also prints a `::warning` annotation, and every line is written to `$GITHUB_STEP_SUMMARY`. A final line gives the denominator: `legs listed by the jobs API: 2; asserted: 1; not run: 1; ran without results: 0; asserted nothing: 0; results unreadable: 0`. It fails, with a named message and no leg reported from the results files instead, when the jobs list cannot be read in three attempts, lists no leg, lists a leg whose name it does not understand, is truncated, or contains a leg that is not completed. It does not change the run's conclusion for a leg without a result (a cancelled leg already turns the run red; failing assertions stay masked by the job's `continue-on-error`, which is the owner's Task 8 elsewhere). The job's token is narrowed to `actions: read`; it was read/write on every scope. The legs come from the API and not from a literal list, so there is nothing to drift from the matrix.
   - **Proof:** `node outbox/safari-summary-mutation-2026-12-08.mjs` extracts the step from the workflow file and runs it as the runner would, against three real captures of the jobs API (`outbox/safari-summary-fixtures-2026-12-08/`) and derived variants, with `curl` and `sleep` stubbed: 14 scenarios and a structural group, 73 assertions. Then 29 mutants of the step and the job header, each declared with the scenarios that must go red: 27 caught in a scenario they were declared to be caught in, 2 declared equivalent (a runner-only predicate, and the length of the pause between attempts), 29 of 29 as declared. An anchor that is not found exactly once is an error, not a pass.
2. **Run the same step on a runner against the same three real runs: `.github/workflows/safari-summary-live-probe.yml`** (`workflow_dispatch`, ubuntu, about a minute). It prints the step through `--extract`, so there is no copy, and runs it with the real API and this job's real token against 47889076377 (expected 1 NOT RUN), 47175020553 (expected 2) and 47969794793, where both legs ran (expected 0). A step that always printed NOT RUN, or never did, cannot satisfy 1, 2 and 0. It also checks that each of the 2 legs raised its warning annotation and that the denominator line reads `legs listed by the jobs API: 2; asserted: 0; not run: N; `. The push that lands Task 1 also starts the audit itself, so its own `summary` job prints the denominator line on a normal run. Artifacts: `outbox/safari-summary-live-probe-2026-12-08.txt` and the run ids under `## Result`.
   - **The first version of the block was wrong and was caught before it ran.** It counted the text `: NOT RUN — ` on every output line, and the `::warning` annotation line of a starved leg carries the same text after `::`, so each starved leg counted twice and run 47889076377 would have read 2 where 1 was expected. The step was right and the measuring apparatus was wrong, the class that field-relay-nba's CLAUDE.md Rule 90 (MUTATE-FIRST-A) counts at fifteen of seventeen defects in the 2026-09-05 provenance build. It was found by running the real extracted step against the real jobs API from this machine, and the first dispatch (run 48086048551, created 14:49:41Z) was cancelled while still queued, so no runner executed it. The block now counts only a leg's own line (`^D[0-9]+ — .+: NOT RUN — `).
   - **Proof that the block can fail, against the live API:** `node outbox/safari-summary-live-probe-local-2026-12-08.mjs` reads the committed block out of the workflow file and runs it, with the real API and the three real runs, on the step as shipped (green on all three) and on five broken variants and the first version of the block, each declared red or green per run, each red required to carry a `PROBE FAILED` line: `coverage: 6 variants x 3 runs = 18 executions ...; 18 of 18 as declared`, kept as `outbox/safari-summary-live-probe-local-2026-12-08.txt`. It reads with this session's token; whether the job's own `actions: read` token may list another run's jobs is what the runner run shows.
3. **OWNER: how to get the leg to run at all. Not started; no option below is supported by a measurement of the 12 legs' own queue, because they never started and no wait is known for them.**
   - (a) Accept it and rely on Task 1: 12 of 154 legs is 7.8 %, and a named `NOT RUN` line makes each one visible. This is the only option built.
   - (b) A longer `timeout-minutes`. The evidence does not support it: the 15-minute mark is not shown to be what ends the wait.
   - (c) A different or larger macOS runner label. Availability and cost are not measured here.
   - (d) Run the audit on a schedule and not on every push. It reads the deployed Worker, so a push does not itself change what it reads until the deploy lands. That lowers the number of exposures and delays the signal; it needs the owner's view of how current Safari must be.
   - (e) Re-run a starved leg automatically. That retries the same job, which is a mitigation and not a fix to capacity; "no fallbacks, only fixes" is the owner's rule.
   - **Recommendation, stated because a recommendation was asked for in earlier sessions: (a) now, and revisit (d) if the rate stays above what a named line can carry.** (a) is built.

## 4. Done condition

A probe output, not "deployed":

1. `node outbox/safari-summary-mutation-2026-12-08.mjs` prints `RESULT: PASS`, `shipped: 73 assertions ... 0 failed` and `mutants: 29; 29 as declared`; committed as `outbox/safari-summary-mutation-2026-12-08.txt`.
2. The probe workflow's three jobs each print `probe: PASS for run <id> (2 legs listed)` with `1`, `2` and `0` NOT RUN lines; committed as `outbox/safari-summary-live-probe-2026-12-08.txt`. The same block on this machine, against the live API with this session's token: `outbox/safari-summary-live-probe-local-2026-12-08.txt`, `RESULT: PASS`.
3. The `summary` job of an audit run that carries the step prints `legs listed by the jobs API: 2; ...`; the line is quoted under `## Result` with the job id. Met by the run the landing push started (48086005370, job 147588457682, D1 never given a runner: `asserted: 1; not run: 1`), and by two later runs that carry the same step (48088965361, job 147580771824; 48090633968, job 147582587427: `asserted: 2`).

RETIRED 2026-12-08 15:47Z (it was STAGED under Rule 74): the NOT RUN line produced by the audit's own run, as against the probe's reading of old runs. It was blocked because a leg cannot be made to starve on demand, and unblocked by the run the landing push started: 48086005370, whose D1 leg was never given a runner (annotation `The job was not acquired by Runner of type hosted even after multiple attempts`, cancelled after 57 min 29 s) and whose `summary` job 147588457682 printed the leg's NOT RUN line. Verified by `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147588457682/logs | grep -a "NOT RUN"`; the record is `outbox/safari-summary-audit-own-read-not-run-2026-12-08.txt`.

## 5. Not covered (Rule 91) and not to do

- **Window.** 77 runs, 2026-12-03 to 2026-12-08T14:20Z. Before 2026-12-03 the audit threw before its first assertion for two months, and the earlier session's 20 sampled runs since 2026-06-17 "whose jobs failed before the assertion step were never classified" (`outbox/cc-session-2026-12-03-safari-audit.md`); neither is read here, and `--until` makes the 77 reproducible, not extendable (the census stops at 100 runs a page).
- **Mechanism.** Which timer ended the nine legs at 15 min 01 s, and why three ended later (and, after the pin, one at 29 min 37 s), is not established. The annotation is GitHub's, not a measurement of capacity.
- **Re-run attempts.** A re-run of failed jobs keeps the run id; whether the jobs list then shows an earlier attempt's leg as it was is not examined, and the summary reads the latest attempt the API returns.
- **What the stubs hide.** Task 1's harness stubs `curl` and `sleep`. The live API, the runner's `bash` and `python3`, and the token's permission were exercised by Task 2 (run 48087721729, a token that also held `contents: read`) and by the audit's own `summary` jobs (runs 48088965361 and 48090633968, a token of `actions: read` and `metadata: read` only). A leg without a runner was exercised in the audit's own run (48086005370, under `## Result`). Not exercised in an audit's own run: a leg without a results file, and a results file that asserted nothing or could not be read; the harness exercises those with stubs and the probe exercises the first on a runner with old runs.
- **The probe's controls are three old runs.** If one of them is deleted its jobs list answers 404 and the probe fails with `LEG STATUS UNAVAILABLE`, which means new controls and not a retry. Run retention for this repository was not read.
- **Not done, on purpose:** no change to the matrix job (runner, timeout, steps, matrix, `continue-on-error`); no automatic re-run; no change to the Chrome audit (it is ubuntu; whether it ever lacks a runner is not measured); no read of why the 42 legs that ran failed (task #47).

## Result

Read 2026-12-08, 15:24Z to 15:43Z. Every number below is in a committed file named beside it; each of those files says how many of how many it read.

**Task 2, the live probe** (`outbox/safari-summary-live-probe-2026-12-08.txt`). Run 48087721729 (`workflow_dispatch` at 14:58:03Z, head `387dc5786`) concluded `success` at 15:34:55Z. Its three jobs ran on ubuntu runners with the token block `Actions: read`, `Contents: read`, `Metadata: read`, and each printed `probe: PASS`:

| job | run it read | NOT RUN lines, declared / read |
|---|---|---|
| 147552691572 | 47175020553 | 2 / 2 (D1 and D3) |
| 147552692173 | 47889076377 | 1 / 1 (D3; D1 reads `RAN, NO RESULTS FILE`, because the probe's results directory is empty on purpose) |
| 147552692283 | 47969794793 | 0 / 0 (both legs read `RAN, NO RESULTS FILE`) |

A starved leg, as the step printed it on the runner: `D1 — Laptop ESSENTIALS: NOT RUN — the job was cancelled with no runner and 0 steps, so no assertion was made at this viewport`. The first job's denominator line: `legs listed by the jobs API: 2; asserted: 0; not run: 2; ran without results: 0; asserted nothing: 0; results unreadable: 0`. Each job raised two annotations titled `Safari audit leg D<n> has no result`. The verdict line in the committed file is computed by a check that was shown red on four mutated copies of a log before it was trusted; the first version of that check counted the step's echoed script text as failures and printed FAIL on correct logs, which is why the verdict is not typed by hand.

**Task 1, the audit's own `summary` job** (`outbox/safari-summary-audit-own-read-2026-12-08.txt`), in two audit runs whose head has `ccf52f7cc` as an ancestor:

- run 48088965361 (head `957624e8f`), `summary` job 147580771824, 15:37:24Z to 15:37:28Z, token block `Actions: read`, `Metadata: read`.
- run 48090633968 (head `e00c72a8e`), `summary` job 147582587427, 15:39:25Z to 15:39:29Z, the same token block.

Both printed `D1 — Laptop ESSENTIALS: 13/13 passed`, `D3 — Desktop ESSENTIALS: 13/13 passed` and `legs listed by the jobs API: 2; asserted: 2; not run: 0; ran without results: 0; asserted nothing: 0; results unreadable: 0`. So a token of `actions: read` and `metadata: read` alone does list the run's jobs, which the probe's token (it also held `contents: read`) could not show.

**Task 1, the NOT RUN line inside the audit's own run** (`outbox/safari-summary-audit-own-read-not-run-2026-12-08.txt`). Run 48086005370, the run the landing push started (head `c107f6617`, conclusion `failure`, updated 15:47:04Z). Its D1 leg (job 147546546838) was never given a runner: cancelled at 15:46:57Z, 57 min 29 s after the run started, 0 steps, with GitHub's annotation `The job was not acquired by Runner of type hosted even after multiple attempts`, the one the census found on 12 of 12 such legs and 0 of 142 that ran. Its `summary` job (147588457682, token block `Actions: read`, `Metadata: read`) printed:

```
D1 — Laptop ESSENTIALS: NOT RUN — the job was cancelled with no runner and 0 steps, so no assertion was made at this viewport
D3 — Desktop ESSENTIALS: 13/13 passed
legs listed by the jobs API: 2; asserted: 1; not run: 1; ran without results: 0; asserted nothing: 0; results unreadable: 0
```

and raised the annotation `Safari audit leg D1 has no result`. The run stayed red because of the cancelled leg and the `summary` job concluded `success`, as designed. This retires the STAGED item of section 4. Still pending at 15:47Z: run 48088295582, D1 queued; nothing below waits on it.

**Observed, not explained.** By the census's own definition (job `started_at` minus run `run_started_at`), the six legs of those four runs that got a runner waited 41m11s, 37m17s, 29m33s, 30m10s, 23m50s and 24m09s, and two more legs had not started after 53 and 42 minutes (read 15:42Z); the first of those two was then cancelled unstarted at 57 min 29 s (above). In the census window 111 of the 142 legs that got a runner waited under a minute and two waited 15 minutes or more (15m51s and 23m55s). None of these was cancelled at 15 minutes. This says capacity is tighter today than in the census window and adds to the list of legs that waited past 15 minutes and then ran. It does not say why the twelve legs of section 1 were cancelled, and it does not choose among the options of Task 3.
