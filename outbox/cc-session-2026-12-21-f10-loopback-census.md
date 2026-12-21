# CC session 2026-12-21 (part 5): F10's loopback failure is n = 4 on westus2 runners, the resolver's answer is now printed in the Playwright job, and option A's edit-only push is read live

**Date:** 2026-12-21 (ET). **Repo:** jubilant-bassoon, `main`, direct commits, no PR. **HANDOFF entry:** 2026-12-21 (ET, part 5). The Drive-upload work earlier the same day is `outbox/cc-session-2026-12-21-drive-upload-option-a.md`; its push 1 is the run Part 1 reads, and Part 7 closes its push 2.
**Owner's word:** none for this part. The day's "Yes" covers option A for the upload workflow and nothing else. This part acts on a clause the repository already carried: part 17, item 3, of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` says "Re-open when F10 fails again with that message: add a step to that job that prints `getent hosts api.github.com` before the browser test, and record the answer here". CLAUDE.md's "Automate follow-ups" and BUILD-ON-A ("Filing is not the work") are why I built it. It is one `ci:` commit and reverts alone. Any fix to F10 is the owner's and is not made here.
**HEAD progression:** `5b639c53` (push 2 of option A) to `4072711e` and `a6f364b5` (two bot commits) to `74dc2f91` (the diagnostic) to the records commit that carries this doc.
**`SW_VERSION`:** unchanged (2026-12-17b). **Smoke:** `node smoke.js index.html` 1371 passed, 0 failed, read at about 18:34Z on the tree at `74dc2f91`. The pre-commit hook (smoke, per-day smoke, units, lint, uPlot check, generated-block check, ESLint) and the pre-push hook (ratchet, NO-BDL self-test and check, citation check) passed on the code commit. `deploy-gate.yml` triggers only on `index.html`, `sw.js`, `field_utils.js` and `wrangler.jsonc`, none of which changed, so nothing deployed.
**BUILD-ON-A:** no CC-CMD was filed. Part 18 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (appended, Status unchanged) holds the finding. `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` got an addendum for the day's second audit leg lost to the macOS pool (Part 8).

## Part 1: why this was read at all

Push 1 of option A (`f46311be`) went red. Smoke Test + Live Verify run 50863764405: the Playwright job (156998297314, westus2) ended 36 passed, 1 failed, 5 skipped. The one failure is F10, which failed on its first try and again on the retry. Every other job of the run was success. Rule 77: a red is read before it is explained.

The console error in that job's log is the one part 17 recorded for 2026-12-18: Chrome's Local Network Access denial, "Permission was denied for this request to access the `loopback` address space", on the page's fetch of `https://api.github.com/repos/jeffunglesbee-create/jubilant-bassoon/actions/runs?per_page=3`. That request is the debug panel's (`fetchMCPStatus` in `src/legacy/field.js`). It is sent in one `Promise.all` with a read of `smoke.js` from `raw.githubusercontent.com`. F10 loads the live URL with `?debug=1` and asserts no console errors, so only the deployed page and the runner matter.

## Part 2: premises tried before building (Rule 100)

| premise | command or read | result |
|---|---|---|
| the red comes from today's Drive-upload commits | `git diff --name-only 5dea975b f46311be` (the last green run's head before them, to the failing head); the live URL the test loads; `deploy-gate.yml`'s triggers | 11 files: 8 under `outbox/`, `HANDOFF.md`, `FIELD-CURRENT-STATE.md` and `.github/workflows/drive-upload-outbox.yml`. None is served (`.assetsignore` names `outbox`, `HANDOFF.md`, `FIELD-CURRENT-STATE.md` and `.github`), and `deploy-gate.yml` triggers only on `index.html`, `sw.js`, `field_utils.js` and `wrangler.jsonc`. Its last run is 2026-12-18T01:44:09Z (read by file name at 18:37Z), so no deploy lies between push 1's red and the next push's run (50865750362, job 157003687875), which passed F10 against the same deployed page |
| this is new | the census of Part 3 | not new: n = 4 where part 17 had n = 1; three of the four predate the Drive pushes (2026-12-15, 12-18, 12-20) |
| the runner image is the discriminator | the image version in each Playwright log, crossed with region | each image carries both outcomes inside westus2 (20261129.15.1: 1 failed of 11; 20261214.36.1: 3 failed of 5), and neither carries a failure outside westus2 (0 of 66 and 0 of 21). The newer image overlaps the start date, so image and date are not separated |
| only the GitHub API request is blocked | the four logs | the console error names `api.github.com` in each; `raw.githubusercontent.com`, fetched in the same `Promise.all`, appears in none of the four; the other 36 to 38 tests of each job passed |
| region is the cause | the region count in Part 3 | not shown. It is an association with a region and a start date (4 of 6 westus2 jobs from 2026-12-15 23:55Z on, 0 of 10 before). The diagnostic exists to test one mechanism, not to confirm the region |

## Part 3: the census

**Method.** The push runs of `smoke-and-verify.yml` on `main` created 2026-12-11 to 2026-12-21, listed by file name: 109 runs, latest attempt each. Three runs only went green on a re-run (49677333088, 50195811789, 50674910272), and their first attempts hid the failure, so those three were read again through `actions/runs/{id}/attempts/1/jobs`: 112 rows. For each row the Playwright job's log was downloaded and read for the region (`Region:` in the set-up block), the runner image version, the F10 mark and the count of lines containing `loopback`.

**Coverage (Rule 91).** Checked 112 of 112 rows: 103 Playwright jobs that ran, each with a log, and 9 Playwright jobs `skipped` because the static job failed first, which have no log and no region. The window starts 2026-12-11, so a loopback failure before that is not read.

**The four failures.** In each, F10 failed on its first try and on the retry (1 failed, 36 to 38 passed), and the log holds 8 lines containing `loopback`.

| job | run, attempt | started (UTC) | region | image | what followed |
|---|---|---|---|---|---|
| 153020806588 | 49677333088, 1 | 2026-12-15 23:55 | westus2 | 20261129.15.1 | attempt 2 (westus3, job 153038495520) went green |
| 154808128671 | 50195811789, 1 | 2026-12-18 00:57 | westus2 | 20261214.36.1 | part 17's n = 1; attempt 2 (westus3, job 154811090766) passed |
| 156369260885 | 50674910272, 1 | 2026-12-20 20:24 | westus2 | 20261214.36.1 | attempt 2 (westcentralus, job 156383176319) passed |
| 156998297314 | 50863764405, 1 | 2026-12-21 18:07 | westus2 | 20261214.36.1 | the run concluded failure; the next push's run, 50865750362 (westcentralus, job 157003687875), passed F10 |

**By region** (jobs that ran): westus2 4 of 16; the other 12 regions 0 of 87 (centralus 16, westus3 14, eastus2 12, us-west-2 8, southcentralus 7, westcentralus 7, westus 7, eastus 6, us-east-1 4, northcentralus 3, eastus3 2, canadaeast 1). Split at the first failure: before 2026-12-15 23:55Z, 0 of 71 jobs (westus2 0 of 10); from it on, 4 of 32 (westus2 4 of 6, the other 10 regions 0 of 26). The chance that all four land among the 16 westus2 jobs if region did not matter is C(16,4) / C(103,4) = 1820 / 4,421,275 = 0.0004. It is an association with a region and a start date, not a cause.

**Three other F10 failures of a different class** (no `loopback` line in their logs), not counted above: job 150966722681 (eastus, 2026-12-13), whose console error was a CORS block on the relay's `/archive/query` route; job 153038495520 (westus3, 2026-12-16), a `page.goto` timeout at 30 s on the first try that passed on retry; job 155960541230 (eastus2, 2026-12-19), a load in which F02 recorded 33 server errors on hosts not soft-failed and 41 failed requests, with F02, F03, F04 and F10 all red.

## Part 4: what was built, and what proves it

Commit `74dc2f91437245a986f61d7dfe81137ae8b1184e` (pushed `a6f364b5..74dc2f91`), two files:

| where | change |
|---|---|
| `scripts/print-resolver-answers.sh` (new, 38 lines) | prints, for each host named on the command line, `host -> <unique addresses>` from `getent ahosts` (or `host -> no answer (getent exit N)`); the count of `/etc/hosts` lines naming github or workers.dev; the `nameserver`, `search` and `options` lines of `/etc/resolv.conf`; and `resolvectl query` of the first host where `resolvectl` is installed. It always exits 0 |
| `.github/workflows/smoke-and-verify.yml` (+15 lines), job "Browser runtime tests (Playwright)" | two steps that run `bash scripts/print-resolver-answers.sh api.github.com raw.githubusercontent.com jubilant-bassoon.jeffunglesbee.workers.dev`: one before "Run browser tests against live URL", one after it with `if: always()`, so an answer that changed during the run shows. The test step, the surface step and the job's outputs are unchanged |

Part 17 asked for `getent hosts api.github.com`. The script uses `getent ahosts`, which prints each address once per socket type (reduced here to the unique addresses), and adds `raw.githubusercontent.com` as the control (same page, same load, not blocked) and the page's own host.

**Proof before the push.** The step body was extracted from the parsed YAML and run under the stricter form the runner can use, `bash -eo pipefail`. The first form, inline in the workflow (`A=$(getent ... | awk ...)`), exited 2 when a host had no answer. That is the failure the script's `if R=$(getent ...); then ...; else ...` form removes. After the change: the real resolver of this sandbox (api.github.com and raw.githubusercontent.com answer; the Worker host answers `no answer (getent exit 2)`), plus five stubbed cases (a loopback answer, no answer, `::1` beside a public address, `resolvectl` failing with exit 1, `resolvectl` printing 12 lines) = 6 cases, each run under `bash -e` and under `bash -eo pipefail`: 12 of 12 runs exit 0; the no-argument call prints its usage and exits 0. (One test run read 141 only because my harness piped the script into `head`; that is the harness, not the script.) The workflow parsed to 10 steps in the order before (5), tests (6), after (7), surface (8). `check-workflow-dup-keys`, `check-no-literal-secret-writes` and `check-no-bdl` exited 0, and no workflow outside this one names the job's steps (Rule 39: the consumer audit found none).

**Not proved by that:** what the printed lines say on a runner. Part 5 reads them.

## Part 5: the first run of the new steps

Read at 18:38Z. Smoke Test + Live Verify run 50869387170 (push, head `74dc2f91`, created 18:27:51Z). Its Playwright job 157017139246 ran from 18:35:52Z to 18:38:00Z on a **westus2** runner, image 20261214.36.1: the region and image of three of the four failures. The new "before" step ran at 18:37:01Z, the same second the browser tests began; the "after" step at 18:37:54Z, when they ended. Both concluded `success`, and so did the surface step, so the job's gate is unchanged.

What the script printed (the same lines before and after the tests; the order of addresses within a line differs, nothing else):

| line | printed |
|---|---|
| `api.github.com ->` | `20.29.134.17` (one IPv4 address, public) |
| `raw.githubusercontent.com ->` | `185.199.108.133`, `185.199.109.133`, `185.199.110.133`, `185.199.111.133` and four `2606:50c0:800x::154` addresses |
| `jubilant-bassoon.jeffunglesbee.workers.dev ->` | `104.21.60.85`, `172.67.194.251`, `2606:4700:3030::6815:3c55`, `2606:4700:3030::ac43:c2fb` |
| `/etc/hosts` lines naming github or workers.dev | 0 |
| `/etc/resolv.conf` | `nameserver 127.0.0.53`, `options edns0 trust-ad`, `search ow4xarxv1mnungc1iv53lylpoa.xx.internal.cloudapp.net` |
| `resolvectl query api.github.com` | `20.29.134.17 -- link: eth0`, "acquired via protocol DNS in 2.7ms" before and 9.2 ms after, "Data from: cache network" |

The job's Layer 3 line reads 37 pass · 0 fail · 5 skip · 0 flaky (Playwright's own totals 37 expected · 0 unexpected · 5 skipped · 0 flaky), and F10 passed in 2.4 s. The only line of the log that contains the word `loopback` is the step's own echoed comment (job-log line 489), not a console error.

**What this shows.** VERIFIED: the steps run on the runner, print every line the script is built to print, exit 0, and leave the result to the test step. A control reading: a westus2 runner on the failing image answers `api.github.com` with one public address, keeps the answer for the length of the run, and uses the system stub (`127.0.0.53`) as its nameserver.
**What it does not show.** Anything about the four failing jobs. This job did not have the condition, so the reading neither supports nor refutes hypothesis (i) or (ii) of Part 6. The cause stays STAGED until a failing job prints its lines; the next red of this class gives the first comparison. With this job, westus2 from 2026-12-15 23:55Z on reads 4 of 7; the census of Part 3 is unchanged, because it was read before this run existed.

## Part 6: STAGED (Rule 74): the cause of the loopback classification, and any fix

- **What is staged:** why those VMs classify a request to `api.github.com` as loopback, and what to do about it in F10. Two hypotheses, neither tested: (i) the runner's resolver answers a loopback address for `api.github.com` (a runner-wide proxy or browser setting would be expected to block `raw.githubusercontent.com` too); (ii) the resolver answers a public address and Chromium's classification of the connection differs from it.
- **Blocked by:** no Playwright job that has the condition has yet run the new steps. The condition occurred in 4 of 103 jobs that ran (about one push run in 25).
- **Unblocked when:** the next Playwright job whose F10 log carries the loopback message.
- **Verify:** `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -n -A12 'api.github.com ->'`. An address beginning `127.` or `::1` on the `api.github.com ->` line supports (i). A public address there, beside the loopback console error in the same job, supports (ii).
- **The owner's decisions, once the read exists:** stub the GitHub request in F10 (F10 then stops depending on the runner's route to GitHub), or account for it in the test's table (a runner condition then reads as a known response). Both change what a blocking test asserts, so neither is chosen here. A dispatch-only matrix of runners could try to reproduce the condition on demand; none was run, and it would be a dispatch beyond the day's approval.

## Part 7: option A's edit-only push, read live (closes the option-A session doc's STAGED item)

The option-A session doc was committed before push 2 had run, and each further edit of it would add a Drive copy, so the result is recorded here.

- **Push 2** (`f46311be..5b639c53`, the edit-only push: `git diff --name-status` lists `HANDOFF.md` and one outbox doc, the option-A session doc itself, both modified, none added): the "FIELD Outbox to Drive" run 50865750703 (created 18:08:39Z) concluded `success`. Its select step printed `BEFORE="f46311be…"` and `Found 1 new file(s)`; its upload step printed `OK … -> Drive doc 16_GrVqR1mKhYb6dgAJW38CzKkgiJFQp7` and `Results: 1 uploaded, 0 failed`. On the old blob the harness's edit-only row selected nothing (`found=False new=[]`), as did four live runs earlier the same day (50801323757, 50803531617, 50843952299, 50847277793), whose upload step did not run and which concluded `success`.
- **The file in Drive:** a second file for that doc, created 18:11:04Z, 16,049 bytes, which equals `git cat-file -s 5b639c53:outbox/cc-session-2026-12-21-drive-upload-option-a.md`, with a title ending ` — rev 5b639c5`. Push 1 (run 50863764504) had produced the first revision tag, ` — rev f46311b`, on the Night Owl doc (35,363 bytes).
- **Done condition for option A:** both selection paths proved on live runs: an added doc keeps its plain title (push 1, session doc 12,248 bytes) and a modified doc arrives as a new file tagged with the push head (push 1, Night Owl; push 2, the option-A doc). The relay's CC-CMD carries the matching addendum (field-relay-nba `81acbc9b`).
- **Limits accepted, unchanged:** every revision is a new Drive file (about 3 a day at the last three weeks' pace); the tag is the push head, not the commit that edited the doc; there is no sweep, so a failed upload, or a commit that carries the skip directive, is not retried. Observed on push 1: the bot commit `fb391fa1` (it carries the skip directive, so no workflow ran) added `outbox/competitor-probe-2026-12-21.md` and `outbox/metric-gaps-2026-12-21.md`; neither was ever selected, and whether either reached Drive was not read. A dispatch of the workflow with `file_pattern` set to the basename uploads one with a plain title. A client sweep or ledger is not approved and not built.

## Part 8: also read, and not caused by this work

- **The exposed-credential step's duration on runners** (step 10 of the static job, "No known-exposed credential appears more often than declared"), from the jobs API's step timestamps: 2 min 47 s (run 50852622994), 3 min 27 s (run 50863764405, push 1), 2 min 30 s (run 50865750362, push 2) and 2 min 42 s (run 50869387170, the diagnostic push), against about 4.5 minutes in the sandbox where I ran it. Why the sandbox is slower is not established.
- **The Desktop Safari audit on push 1** (run 50863764517): the D3 leg ended `cancelled` with no runner and 0 steps at 15 min 01 s under `timeout-minutes: 30`, the second such leg of the day; D1 started after a 10 min 03 s wait and passed; the `summary` job named D3 as NOT RUN and concluded `success`. Recorded as the addendum of 2026-12-21, about 18:35Z, in `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md`. Task 3 there stays the owner's. On the diagnostic push both legs started within 4 s and passed (run 50869387166).

## Errors found and fixed, matter-of-fact

1. **The inline diagnostic exited 2 under `bash -eo pipefail`** when a host had no answer. Found by running the extracted step body under the stricter shell form; fixed before committing by moving the body into the script (Part 4).
2. **The census's first listing hid two of the four failures.** It listed each run's latest attempt, which showed 2 Playwright reds; the three runs that only went green on a re-run carried the other two failures in attempt 1. Fixed by reading attempt 1 of every run with more than one attempt (Part 3).
3. **My F10 mark counted any failed F10 line,** including one that failed once and then passed. The loopback class is separated by the count of `loopback` lines (8 in each of the four, 0 in the other three).
4. **Part 18's first wording of the image finding was wider than the data.** It said the image "is not the discriminator". The cross-table shows each image carries both outcomes inside westus2 and the newer image holds three of the four failures, so the text now says the image does not separate them on its own and that image and start date are not separated.

## Not changed

F10's assertions, the Playwright test file, the test step, the surface step and the job's outputs; the page and `sw.js` (`SW_VERSION` stays 2026-12-17b); `drive-upload-outbox.yml` after `170c4d96`; the Apps Script, its secrets and the relay's workflow; the two session docs the Drive workflow has already uploaded (`outbox/cc-session-2026-12-21-drive-upload-option-a.md` and `outbox/cc-session-2026-11-26-night-owl-margin-unit.md`), because each edit of an outbox doc adds a Drive copy; the Safari audit workflow and its timeout; every item on HANDOFF's held list.
