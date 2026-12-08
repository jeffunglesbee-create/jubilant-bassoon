# CC-CMD 2026-12-08: A Desktop Safari audit leg that never gets a macOS runner asserts nothing, and the summary job does not say so

**Status:** PARTIAL. Task 1 (the `summary` job names every leg the jobs API lists, and says what each one did) is BUILT and proven under mutation on this machine: `outbox/safari-summary-mutation-2026-12-08.txt`, 73 assertions, 0 failed, 29 mutants all as declared. Task 2 (the same step, on a runner, against three real runs) is dispatched after the push; its result is appended under `## Result`. Task 3 is the owner's and is not started.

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
2. **Run the same step on a runner against the same three real runs: `.github/workflows/safari-summary-live-probe.yml`** (`workflow_dispatch`, ubuntu, about a minute). It prints the step through `--extract`, so there is no copy, and runs it with the real API and this job's real token against 47889076377 (expected 1 NOT RUN), 47175020553 (expected 2) and 47969794793, where both legs ran (expected 0). A step that always printed NOT RUN, or never did, cannot satisfy 1, 2 and 0. The push that lands Task 1 also starts the audit itself, so its own `summary` job prints the denominator line on a normal run. Artifacts: `outbox/safari-summary-live-probe-2026-12-08.txt` and the run ids under `## Result`.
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
2. The probe workflow's three jobs each print `probe: PASS for run <id>` with `1`, `2` and `0` NOT RUN lines; committed as `outbox/safari-summary-live-probe-2026-12-08.txt`.
3. The `summary` job of the audit run that the landing push starts prints `legs listed by the jobs API: 2; ...`; the line is quoted under `## Result` with the job id.

STAGED, with its unblock criteria (Rule 74): the NOT RUN line produced by the audit's own run, as against the probe's reading of old runs. **Blocked by:** a leg cannot be made to starve on demand. **Unblocked when:** the next audit run in which a leg is cancelled with no runner (11 of 77 runs so far). **Verify:** `node outbox/safari-audit-runner-census-2026-12-08.mjs 2026-12-08 --json-out=/tmp/c.json` lists the run, and `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/<id>/jobs` gives the `summary` job id; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<summary id>/logs | grep "NOT RUN"` must print the leg's line.

## 5. Not covered (Rule 91) and not to do

- **Window.** 77 runs, 2026-12-03 to 2026-12-08T14:20Z. Before 2026-12-03 the audit threw before its first assertion for two months, and the earlier session's 20 sampled runs since 2026-06-17 "whose jobs failed before the assertion step were never classified" (`outbox/cc-session-2026-12-03-safari-audit.md`); neither is read here, and `--until` makes the 77 reproducible, not extendable (the census stops at 100 runs a page).
- **Mechanism.** Which timer ended the nine legs at 15 min 01 s, and why three ended later, is not established. The annotation is GitHub's, not a measurement of capacity.
- **Re-run attempts.** A re-run of failed jobs keeps the run id; whether the jobs list then shows an earlier attempt's leg as it was is not examined, and the summary reads the latest attempt the API returns.
- **What the stubs hide.** Task 1's harness stubs `curl` and `sleep`: the live API, the runner's `bash` and `python3`, and the token's permission are first exercised by Task 2.
- **Not done, on purpose:** no change to the matrix job (runner, timeout, steps, matrix, `continue-on-error`); no automatic re-run; no change to the Chrome audit (it is ubuntu; whether it ever lacks a runner is not measured); no read of why the 42 legs that ran failed (task #47).
