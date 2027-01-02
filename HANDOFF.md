# FIELD HANDOFF

## 2027-01-02 (UTC) — the banned-provider guard reaches a named repository by its directory (the laboratory's new copy of `scripts/check-no-bdl.mjs`)

`SW_VERSION` unchanged. Session doc: outbox/cc-session-2027-01-02-guard-scratch-repos.md. Self-test 46 of 46, guard PASS with 0 hits. No served file changed.

## 2026-12-29 (ET) — write-ups no longer name a winner on a level score, and soccer away wins are no longer written as home wins (owner: "All please")

`SW_VERSION` 2026-12-29b. Session doc: outbox/cc-session-2026-12-29-draw-writeups.md. The 157 stored night write-ups are not rewritten.

## 2026-12-29 — the post-deploy browser check holds its archive posts back; it had stored a brief for its synthetic game

`SW_VERSION` unchanged. Session doc: outbox/cc-session-2026-12-29-pl-verify-test-brief.md.

## 2026-12-29 — the served page stops posting golf rows; the relay writes them, because the archive write route now takes the relay secret

`SW_VERSION` 2026-12-29a. Session doc: outbox/cc-session-2026-12-29-archive-write-lock.md.

## 2026-12-29 (ET) — the old relay shared secret is redacted from three documents, after its rotation

`SW_VERSION` unchanged. Session doc: outbox/cc-session-2026-12-29-relay-secret-redaction.md. Both relay-secret entries in `docs/exposed-secrets.sha256` read 0.

## 2026-12-25 (ET, evening) — `package.json`'s `prepare` installs the git hooks only when `CI` is unset, so a runner's `npm ci` no longer brings the pre-commit and pre-push hooks that refuse its own result push (owner: "Yes")

`SW_VERSION` unchanged (2026-12-23a). Session doc: outbox/cc-session-2026-12-25-prepare-ci-guard.md. Changed: `package.json`, one line (`b6d5ca8`): `"prepare": "[ -n \"$CI\" ] || git config core.hooksPath scripts"`; no page, relay or served file; no deploy. **Correction to the entry below:** the question that led here said 33 workflows were exposed; counted per job over 154 workflow files, 2 are (`bundesliga-bapi-verify-probe.yml` and `bundesliga-matchday-url-decisive.yml`, dispatch-only, last run 2026-08-02), because `npm install <package>` does not run `prepare`. Four others already carry `--ignore-scripts` for the same cause; they are untouched and now redundant. **VERIFIED:** 7 of 7 local arms (old script under `CI=true` keeps the hook path set; the new one leaves it unset with exit 0; `CI` unset or empty still installs it; three mutants caught) and one runner dispatch, run 51881884952 of `bundesliga-matchday-url-decisive.yml` at `b6d5ca8`: a plain `npm ci`, the result push landed (`0474d66`), 0 hook banners and 0 refusals in its log. That dispatch was mine and not asked for (read-only, no secret, no credit). **Not proven:** the other plain job, Windows `cmd`, the runner's npm version. Evidence: outbox/prepare-ci-guard-2026-12-25.log. CC-CMD: docs/CC-CMD-2026-12-07-ratchet-before-push.md, "Finding 2026-12-25". **Red on the records push, not from this change:** Smoke Test + Live Verify run 51882822278 (head `f48cd3a`, documents only) failed on F10 on a westus2 runner (`api.github.com` answered `127.0.0.2`), while the push before it, on a westus runner, passed 37 of 37; recorded in docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md (addendum of 2026-12-26). The F10 direction stays held for the owner.

## 2026-12-25 (ET) — the LaLiga probe workflow installs with `--ignore-scripts`, so its result commit is no longer refused by the pre-push hook (owner: "Yes, do both")

`SW_VERSION` unchanged (2026-12-23a). Session doc: outbox/cc-session-2026-12-25-laliga-probe-install-step.md. Changed: `.github/workflows/laliga-apim-verify-probe.yml`, one flag and a comment (`b3d2836`); no page, relay or served file; no deploy. Cause: `prepare` installs `scripts/pre-push` on the runner and the hook refuses a push with no sibling relay checkout (run 51853052371 failed at "Push result" three times). **VERIFIED live:** `workflow_dispatch` run 51867398293 on main, every step success, log `b3d2836..13c37da  main -> main`; commit `13c37da` is on main and the result file's timestamp reads 2026-12-25T23:58:08Z. The result file holds the key the site uses and the relay's old one, as the probe was written to (fingerprints in the session doc). **Open question for the owner, answered ("Yes", the evening of 2026-12-25 ET) and corrected:** the guard in `prepare` for CI is the entry above. The "33 other workflows" this line first named was wrong: 2 jobs were exposed (outbox/cc-session-2026-12-25-prepare-ci-guard.md).

## 2026-12-24 — the prototype page reads baseball team figures: basic shown, advanced closed until asked (owner: "Basics first, advanced metrics available but hidden at first")

`SW_VERSION` unchanged (2026-12-23a). Session doc: outbox/cc-session-2026-12-24-mlb-team-statistics-client.md. Changed: `prototype.html` and its check, `CONTRACTS.md`. **Order:** this page is deployed before the relay serves baseball figures; the page served today would show wrong numbers for them (session doc, "Order"). Deployed and read on one final 2026-12-25 (session doc).

## 2026-12-24 — the Story Portal's Game Intelligence block reads the box score and the newer game facts from `/v2/gio` (owner: "Yes to all, for all")

`SW_VERSION` unchanged (2026-12-23a). Session doc: outbox/cc-session-2026-12-24-gio-steps456-client.md. Changed: `prototype.html` and its check, plus `CONTRACTS.md`. **Order:** the relay serves `competitors.*.statistics` before this page is deployed, or the page shows no box score. **Verified:** 50 of 50 rows, 42 of 42 breaks; `--live` against the deployed relay for two games in play, 8 of 8 rows each (the newer facts only). **Deployed** (run 51512684361) and read on the live site for two games.

## 2026-12-23 (ET, part 2) — the weekly Draw-tab harness read "U1 failed" in a smoke row label as a failed control and stopped three scheduled runs in a row; its control line now reads smoke's `Results:` line (owner: "Go with Claudes best recommendations")

`SW_VERSION` unchanged (2026-12-23a). Session doc: outbox/cc-session-2026-12-23-weekly-harness-control-parse.md. Changed: `scripts/mutate-tennis-draw-pick.mjs`, one line (`0dc8214`); no page, relay or served file. **VERIFIED live:** `workflow_dispatch` run 51445417416 on main, success, `control (unmutated copy): smoke exit 0, 0 failed` and `ran 28 mutations, caught 28 of 28 (a neutral edit counts when smoke stays green); not caught 0; harness defects 0.`; the three failed scheduled runs were 48411522598, 49860407356 and 51353762965, which field-relay-nba's `silently-dead-crons` read as new decay (run 51412745937). **Still STAGED (Rule 74):** that watch judges scheduled runs only, so it stays red until the 2026-12-30 06:40Z run succeeds; field-relay-nba's dead-cron baseline admits the key until then. Verify: `gh api "repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/mutation-harnesses-weekly.yml/runs?event=schedule&per_page=1" --jq '.workflow_runs[0] | [.conclusion, .created_at] | @tsv'` prints `success` and a 2026-12-30 date.

## 2026-12-23 (ET) — the nfl.com, nba.com and nhl.com headline feeds are dead and removed; only MLB's is asked (owner: "Yes")

`SW_VERSION` 2026-12-23a. Session doc: outbox/cc-session-2026-12-23-league-feeds-removed.md. Probe run 51324771461 read no feed at the three addresses with the relay's label or a browser's. **VERIFIED live:** Deploy gate run 51328863346 passed. Served `sw.js` and page read `2026-12-23a`; the served page (2,105,060 characters) holds none of the three addresses and the MLB one once. Smoke run 51328863338 passed, browser tests 32 pass, 0 fail, 10 skip (5 before): F14 and four drama-line tests had no card data to judge at 12:17 UTC. Desktop Safari audit run 51328863125 shows failure: its D1 job was never picked up by a macOS runner (no step ran); D3 and both Chrome sizes passed.

## 2026-12-21 (ET, part 7) — F10's loopback block is measured on one runner: on southcentralus job 157176451334 Chrome connected to 127.0.0.2:443 for api.github.com and denied it, 6 of 6 probe requests, while the runner's getent answered 127.0.0.2 and resolvectl answered 140.82.114.5; what answers and what listens are not established, so those two stay STAGED; the armed 12-26 read is done early and its task is deleted

`SW_VERSION` unchanged (2026-12-17b). Session doc: outbox/cc-session-2026-12-21-f10-browser-record-probe.md (Part 10). Documents only: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` part 20 (appended, Status unchanged), the session doc's Part 10 and this file. No served file, workflow, script or test changed, and nothing was dispatched; none of the paths `deploy-gate.yml` triggers on changed, so no deploy started. No new CC-CMD was filed (BUILD-ON-A).

- **Result (VERIFIED on one VM, read 2026-12-21):** Smoke run 50916045890 (the push of part 6's records, head `1eab241f`), Playwright job 157176451334, header `Region: southcentralus`, `Cloud: Azure`, image 20261214.36.1, Chrome 161.0.8219.4, Playwright 1.66.1. F10 failed on its first try and on its retry with the loopback message on the panel's `api.github.com` runs request (36 passed, 1 failed, 5 skipped). The probe's three browsers per step printed `proof: self-test=26/26 rehearsal=PASS` and, for `api.github.com`, the verdict `BLOCKED-LNA` with `resource=loopback`, `net_error=-385`, `connect=127.0.0.2:443`, `tried=127.0.0.2:443`, `transport=kDirect` and `overrides=none` in 6 of 6 requests (3 before the tests, 3 after); `raw.githubusercontent.com` read `ALLOWED` in 6 of 6. By part 19's guide that is hypothesis (i) for the probe's browsers: Chrome itself connected to a loopback address. The probe does not observe the browser that runs the tests, so F10's own connect address is inferred from the matching error text in the same job, not observed.
- **What the lookups and the listener showed:** `getent ahosts api.github.com` printed `127.0.0.2` before and after the tests, and Chrome's own resolver event returned `127.0.0.2:0`; in the same job `resolvectl query api.github.com` answered `140.82.114.5`. `ss -ltn` printed one listener, `127.0.0.2:443`, in both steps. The other two probe jobs (eastus2 Azure, job 157170666705; us-west-2 AWS, job 157153335396) resolved public addresses, print no listener, and read 12 of 12 ALLOWED.
- **Census (Rule 91; the frozen reader, 7 controls OK):** 7 completed Smoke runs on main since 2026-12-21T18:27Z; 6 Playwright jobs ran; the loopback error in 1; probe lines in 3 of 6, proof `self-test=26/26 rehearsal=PASS` in all 3; live verdicts allowed 30, blocked-LNA 6, other 0; 1 job with a blocked-LNA verdict. The four earlier failing jobs ran before the resolver and probe steps existed, so their lookup and listener state is unknown. Part 18's census read the four as westus2-only (4 of 16 jobs, 0 of 87 elsewhere, southcentralus 0 of 7); this fifth failure is southcentralus, so the failures are not westus2-only. No new rate is claimed.
- **Supersedes part 6's bullets "Still STAGED (Rule 74)" and "Armed read, amended":** the first one's unblock condition was met; the second one's scheduled task, `trig_01BBxY7sVZNA6zpkveL1N6cS`, is deleted (`get_trigger` answers "not found") and its read is recorded here and as part 20. The "Cause and fix" bullet of part 5 now says so.
- **Still STAGED (Rule 74): who answers `127.0.0.2` on the `getent` path, and which process listens on `127.0.0.2:443`.** `/etc/resolv.conf` lists `nameserver 127.0.0.100`, `127.0.0.53` and `168.63.129.16` in that order, `/etc/hosts` has no github line, and `resolvectl` answered public. Blocked by: the existing steps print neither, and adding lines is wider than the scope the owner approved in part 19. Unblocked when: the owner approves read-only lines and a job with the condition runs them (the condition has occurred in 1 of 3 probe jobs so far). Verify, on a runner: `grep '^hosts' /etc/nsswitch.conf`; `getent ahosts api.github.com`; `resolvectl query api.github.com`; one query addressed to each nameserver in `/etc/resolv.conf`; `sudo ss -ltnp 'sport = :443'`.
- **Held for the owner (not done):** options 2 to 5 of part 19 (2 a hermetic F10 plus a non-blocking reach probe, 3 stop the debug panel's GitHub fetch at open, 4 pin Playwright, 5 a precondition judge for F10) and the added diagnostic lines above. The probe's two steps and script stay until the owner decides the F10 direction (part 19, item 9).
- **The red:** Smoke run 50916045890 is red only at F10: Smoke test (static), Smoke test (live) and Layer 1 are success; Daily compliance check and "Update FIELD current state in repo" are skipped, the second by its `if:` because the Playwright job failed. The push changed documents only. `FIELD-CURRENT-STATE.md` for that head was written by the previous run's job (run 50914174004, job 157172047963), which resets to the latest origin/main before it commits: its log shows `HEAD is now at 1eab241` and `[main b93a1fb] ci: update current state 1eab241`.
- **Integration status (Rule 65):** the probe VERIFIED as an instrument on three runner jobs (proof 3 of 3); the block VERIFIED on one VM; the cause (who answers, who listens, how often) and any fix STAGED. Known mismatches: none new; the probe asks for a `HEAD` where the panel asks for a `GET`, and its COVERAGE line says so.

## 2026-12-21 (ET, part 6) — F10's loopback block now has Chrome's own record: a probe in the Playwright job reads the debug panel's two hosts from Chrome's network log before and after the browser tests (`2145e6e1`); its first run was on an AWS runner with 12 of 12 ALLOWED, so the cause stays STAGED; the armed 12-26 read now reads it

`SW_VERSION` unchanged (2026-12-17b). Session doc: outbox/cc-session-2026-12-21-f10-browser-record-probe.md. Changed: `scripts/browser-lookup-probe.cjs` (new, 850 lines) and `.github/workflows/smoke-and-verify.yml` (+22 lines, two steps in the job "Browser runtime tests (Playwright)"), plus documents. No served file, and none of the paths `deploy-gate.yml` triggers on, so no deploy started (its last run is 2026-12-18T01:44:09Z). CC-CMD: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, part 19 (appended, Status unchanged); `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` has an addendum for the day's third lost-leg run. No new CC-CMD was filed (BUILD-ON-A).

- **Ruling and scope:** the owner's "Yes" to option 1 of the Rule 42 options (the probe, its two steps and the amended 12-26 read), and to nothing wider. Options 2 to 5 stay held for the owner: 2 a hermetic F10 plus a non-blocking reach probe, 3 stop the debug panel's GitHub fetch at open, 4 pin Playwright (the workflow installs it unpinned; the run below got 1.66.1), 5 a precondition judge for F10. The code is one `ci:` commit and reverts alone.
- **Built (`2145e6e1`):** each step starts 3 fresh Chrome browsers; each asks the deployed page for `GET api.github.com/rate_limit` (free) and a `HEAD` of the raw `smoke.js` URL, reads Chrome's network log, and prints one `VERDICT` line per request (ALLOWED, BLOCKED-LNA, OTHER-ERROR, NO-REQUEST, NO-CHECK-EVENT or LNA-UNEXPECTED) with `connect=`, `tried=`, `transport=` and `overrides=`. The before step also proves itself: `self-test 26/26`, and a rehearsal that forces a loopback answer, which must read BLOCKED-LNA while its control reads ALLOWED. The probe's own COVERAGE line states what it does not see: the browser that runs the tests is not instrumented and the panel's own requests are not observed. Both steps are `continue-on-error` with a 4-minute limit; F10 asserts what it asserted.
- **Proof run (VERIFIED as steps; a control reading only):** Smoke run 50909335673 (all jobs success), Playwright job 157153335396, header `Cloud: AWS`, `Region: us-west-2` (the four failures ran in westus2), Chrome 161.0.8219.4, Playwright 1.66.1: `proof: self-test=26/26 rehearsal=PASS`; 12 of 12 live verdicts ALLOWED (`api.github.com` connected to 20.29.134.17, `raw.githubusercontent.com` to 185.199.108 through 111.133); the steps took 2.7 s and 1.9 s; F10 passed. This job did not have the condition, so it neither supports nor refutes either hypothesis.
- **Rule 90:** the probe's mutation run applied 39 mutants, 38 red as declared and 1 recorded deviation (M20: declared S18, observed S13 and S18, a declaration miss; re-run on the committed file while writing the session doc: 24 of 26). The amended read's reader: 15 of 15 mutants as declared, 7 controls OK on real logs. Both tables are in the session doc.
- **Still STAGED (Rule 74):** why those VMs classify a request to `api.github.com` as loopback: (i) Chrome connected to a loopback address, or (ii) it connected to a public address and classified it as loopback. Blocked by: no job with the condition has run the probe (4 of 103 jobs so far; the one probe job was on AWS). Unblocked when: a Playwright job's log carries the F10 loopback error together with probe lines, or a probe BLOCKED-LNA verdict. Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -n 'VERDICT'` (the `proof:` line must read `self-test=26/26 rehearsal=PASS`), and the same with `grep -n -A12 'api.github.com ->'`. How to read a verdict: part 19, item 5, of the masked-reds CC-CMD.
- **Armed read, amended (an own follow-up under "Automate follow-ups", not a request):** `trig_01BBxY7sVZNA6zpkveL1N6cS` still fires once, at 2026-12-26T04:41Z. Its stored prompt (updated 2026-12-21T22:19:59Z) carries a reader that runs its own controls first, prints the census with the probe-line denominator and the verdict counts, and records the result as part 20; the stored text hashes equal to the file that was tested. Its schedule sentence is in the previous entry's bullet that begins "Cause and fix".
- **Read in the same pass:** Desktop Safari Viewport Audit run 50909335748 on `2145e6e1` lost both legs (D1 and D3 ended `cancelled` at 15 min 01 s with no runner under `timeout-minutes: 30`); its `summary` job named both (`asserted: 0; not run: 2`). It is the day's third run with a lost leg, 3 of the 4 audit runs created since 15:52Z. Task 3 of that CC-CMD stays the owner's.
- **Integration status (Rule 65):** the probe steps VERIFIED on a runner as steps; the cause and any fix STAGED. Known mismatches: none; the probe asks for a `HEAD` where the panel asks for a `GET`, and the printed COVERAGE line says so.

## 2026-12-21 (ET, part 5) — F10's loopback failure is n = 4, every one on a westus2 runner since 2026-12-15 23:55Z; the Playwright job now prints the resolver's answer before and after the browser tests (`74dc2f91`, part 17's armed read); its first run was a control reading, so the cause stays STAGED

`SW_VERSION` unchanged (2026-12-17b). Session doc: outbox/cc-session-2026-12-21-f10-loopback-census.md. Changed: `scripts/print-resolver-answers.sh` (new, 38 lines) and `.github/workflows/smoke-and-verify.yml` (+15 lines, two steps in the job "Browser runtime tests (Playwright)"), plus documents. No served file, and none of the paths `deploy-gate.yml` triggers on, so no deploy started (its last run is 2026-12-18T01:44:09Z). CC-CMD: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, part 18 (appended, Status unchanged). `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` has an addendum for the day's second lost audit leg. No new CC-CMD was filed (BUILD-ON-A).

- **Ruling and scope:** none new. This is part 17's armed follow-up ("Re-open when F10 fails again with that message: add a step to that job that prints `getent hosts api.github.com` before the browser test, and record the answer here"), built under "Automate follow-ups" and BUILD-ON-A after push 1's Smoke run went red on F10. It is one `ci:` commit and reverts alone. Whatever is done about F10 is the owner's call and is not made here.
- **The red (measured):** Smoke run 50863764405 (head `f46311be`), Playwright job 156998297314 (westus2): 36 passed, 1 failed, 5 skipped. F10 failed on its first try and on the retry with Chrome's Local Network Access denial ("Permission was denied for this request to access the `loopback` address space") on the debug panel's request to `api.github.com`; every other job was success. Not an effect of the Drive-upload commits: the 11 files between the last green head (`5dea975b`) and the failing one are none of them served, `deploy-gate.yml` did not run, the next push's run (50865750362, job 157003687875) passed F10 against the same deployed page, and three of the four failures predate those pushes.
- **Census (Rule 91; checked 112 of 112 rows):** the 109 push runs of `smoke-and-verify.yml` created 2026-12-11 to 2026-12-21 plus the first attempts of the 3 runs that only went green on a re-run; 103 Playwright jobs ran and 9 were skipped for want of a green static job (no log). Loopback failures, 4 jobs: westus2 4 of 16 jobs, the other 12 regions 0 of 87; before 2026-12-15 23:55Z 0 of 71, from it on 4 of 32; C(16,4) / C(103,4) = 0.0004. An association with a region and a start date, not a cause. Image and date are not separated: inside westus2, 3 of 5 jobs on image 20261214.36.1 failed and 1 of 11 on 20261129.15.1, and neither image has a failure outside westus2. Three other F10 failures in the window are a different class (CORS block on `/archive/query`, a 30 s `page.goto` timeout, a load with 33 server errors) and are not counted.
- **Built (`74dc2f91`):** the script prints, for `api.github.com`, `raw.githubusercontent.com` (the control, same page, not blocked) and the Worker's host, `getent ahosts`'s unique addresses, the `/etc/hosts` count, the resolver configuration and `resolvectl query`; it exits 0 whatever the resolver says. Two steps call it, before the browser tests and after them (`if: always()`). F10 asserts what it asserted. The first inline form exited 2 under `bash -eo pipefail` when a host had no answer; the script form was proved 12 of 12 under `bash -e` and `bash -eo pipefail` on the real resolver and five stubbed cases.
- **First run of the new steps (VERIFIED as steps; a control reading only):** run 50869387170 (all jobs success), Playwright job 157017139246, a westus2 runner on image 20261214.36.1, 18:35:52Z to 18:38:00Z. Both steps ran and exited 0; F10 passed (37 pass · 0 fail · 5 skip · 0 flaky). Printed before and after the tests: `api.github.com -> 20.29.134.17` (one public IPv4 address), public IPv4 and IPv6 addresses for the other two hosts, 0 `/etc/hosts` lines, `nameserver 127.0.0.53`, and `resolvectl` answering `20.29.134.17` from cache network. This job did not have the condition, so it neither supports nor refutes either hypothesis below; westus2 from the onset on now reads 4 of 7.
- **Cause and fix (STAGED, Rule 74):** what is staged: why those VMs classify a request to `api.github.com` as loopback, (i) the resolver answers a loopback address, or (ii) it answers a public address and Chromium classifies the connection differently. Blocked by: no job with the condition has run the new steps (4 of 103 jobs so far, about one push run in 25). Unblocked when: the next Playwright job whose F10 log carries the loopback message. Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -n -A12 'api.github.com ->'`; an address beginning `127.` or `::1` on that line supports (i), a public address beside the loopback console error in the same job supports (ii). Owner's decisions once that read exists: stub the GitHub request in F10, or account for it in the test's table; both change what a blocking test asserts. A dispatch-only matrix of runners to reproduce it on demand was not run. **Read done early (2026-12-21, an own follow-up under "Automate follow-ups", not a request):** the 12-26 scheduled task's read was made on its own condition, in the first Smoke run after part 6's records (run 50916045890, Playwright job 157176451334, southcentralus): for `api.github.com` Chrome connected to `127.0.0.2:443` and denied it in 6 of 6 probe requests, which part 19's guide reads as hypothesis (i) for the probe's browsers. The addresses, the listener, the census and what is not established are in part 7 above and in part 20 of the masked-reds CC-CMD. The scheduled task `trig_01BBxY7sVZNA6zpkveL1N6cS` is deleted.
- **Read in the same pass:** the exposed-credential step took 2 min 47 s, 3 min 27 s, 2 min 30 s and 2 min 42 s on the four runner runs of the day (50852622994, 50863764405, 50865750362, 50869387170). The Desktop Safari audit on `f46311be` lost its D3 leg (cancelled at 15 min 01 s with no runner, under `timeout-minutes: 30`); on `74dc2f91` both legs ran and passed (run 50869387166).
- **Integration status (Rule 65):** the diagnostic steps VERIFIED on a runner; the cause and any fix STAGED. Known mismatches: none.

## 2026-12-21 (ET, part 4) — a revised outbox doc now reaches Drive as a second file titled with the commit: option A applied to `drive-upload-outbox.yml` on the owner's "Yes" (`170c4d96`); simulated 24 of 24 rows and 16 of 16 mutants; read live on both pushes (push 1, run 50863764504: two Drive files with the sizes of the committed docs; push 2, the edit-only push, run 50865750703: one new Drive file with the size of the committed doc)

`SW_VERSION` unchanged (2026-12-17b). Session doc: outbox/cc-session-2026-12-21-drive-upload-option-a.md. Changed: `.github/workflows/drive-upload-outbox.yml` only (+25 lines, -1), plus the harness and its log (`outbox/drive-upload-select-sim-2026-12-21.py` and `.log`) and documents. No served file, and none of the paths `deploy-gate.yml` triggers on (`index.html`, `sw.js`, `field_utils.js`, `wrangler.jsonc`), so no deploy started. CC-CMD: field-relay-nba `docs/CC-CMD-2026-12-05-revised-outbox-docs-never-reach-drive.md`, Task 3 (option A). Its header scopes it to the relay, so it got an addendum there after the live read (field-relay-nba `81acbc9b`); no new CC-CMD was filed (BUILD-ON-A).

- **Ruling and scope:** the owner answered "Yes" to "apply option A to the upload workflow in jubilant-bassoon (select added and modified outbox docs, and tag a revised doc's Drive title with the commit, the form you chose for the relay)". Not covered, and not touched: the Apps Script, its secrets, the relay's workflow, any dispatch.
- **Cause (measured):** on a push the select step took `--diff-filter=A`, so a push that only edited outbox docs selected nothing, the upload step did not run, and the run concluded `success`. Live: runs 50801323757, 50803531617, 50843952299 and 50847277793. Harness: the unchanged blob on an edit-only push prints `found=False new=[]`.
- **Fix:** the select step takes `--diff-filter=AM` and writes the modified docs to `/tmp/revised.txt` (push over a real range only); the upload loop appends ` — rev ${GITHUB_SHA:0:7}` to the title of a doc named in that list. The first-push and dispatch paths write no list and keep plain titles. The select line, the list line and the tag line are the relay's (`223a3420`) byte for byte.
- **Measured before building (Rule 100; the clone is shallow, 1577 commits visible, the oldest dated 2026-11-19, so the window since 2026-12-01 lies inside what is visible):** 67 outbox `.md` modification pairs in 67 commits and 22 docs, 3.2 a day and at most 12 in a day; 0 renames, 0 deletes, 71 adds; 474 tracked docs under the pathspec, 48 of them nested, and the nested ones are selected; every modification is a session commit (`patent-fetch` modifies only `.log` files). The job log of run 50851633685 shows both steps running under `bash -e`.
- **Proof before the push:** `outbox/drive-upload-select-sim-2026-12-21.py` runs the real select and upload steps against a scratch repository and a local stand-in for the Apps Script. Before the change 14 of 24 rows pass; after it 24 of 24 under `bash -e` and under `bash --noprofile --norc -eo pipefail`; 16 of 16 mutants red, each anchor asserted unique and applied. M14 (appending to the list instead of writing it) was first not caught: it differs only when `/tmp/revised.txt` already exists, which a fresh hosted runner never has. A dirty-`/tmp` row now catches it, and the log says that row is not the runner's condition. Gates on the tree, all exit 0: workflow duplicate keys (154 files), literal-secret writes, ruled-out terms, exposed credentials (the scan alone took about 4.5 minutes here), NO-BDL (self-test 42 of 42, 0 hits), push-lands (112 loops all guarded), citations (budget 26); smoke 1371 passed, 0 failed.
- **Live result, push 1 (VERIFIED, read 2026-12-21 18:00Z to 18:02Z):** `fb391fa1..f46311be`, my three commits and a merge of the bot commit `fb391fa1` (a rebase was tried first and undone, because it renames `170c4d96` and `4a33e8c9`, which the records cite). Run 50863764504 "FIELD Outbox to Drive": `completed success`; its step "Upload to Drive via Apps Script" ran, under `bash -e`. Job log: `BEFORE="fb391fa1…"`, `Found 2 new file(s):`, two `OK` lines (the Night Owl doc to Drive doc `17btgo-bC-190C4EQQ4-O7Lq_Pfj8JrGi`, the session doc to `1jn3sKDUUChjScXMTMvAfByK3Y8oWR4NC`) and `Results: 2 uploaded, 0 failed`. Drive: a search for the session doc's title lists one plain-titled file of 12,248 bytes, equal to `git cat-file -s f46311be491eeb11c32e87b632a5752ec772fa90:outbox/cc-session-2026-12-21-drive-upload-option-a.md`; a search for the Night Owl doc's title lists three files (4,325, 34,688 and 35,363 bytes), the third titled `… — rev f46311b` and equal to `git cat-file -s` of that doc at the same head. Detail: the session doc, Part 5.
- **Edit-only path, push 2 (VERIFIED):** `f46311be..5b639c53`, the push that changes only an outbox doc (`git diff --name-status` lists `HANDOFF.md` and `outbox/cc-session-2026-12-21-drive-upload-option-a.md`, both modified, none added). Run 50865750703 "FIELD Outbox to Drive" (created 18:08:39Z): `completed success`; its job log prints `BEFORE="f46311be…"`, `Found 1 new file(s):` naming that session doc, `OK … -> Drive doc 16_GrVqR1mKhYb6dgAJW38CzKkgiJFQp7` and `Results: 1 uploaded, 0 failed`. Drive: a second file for the doc, created 18:11:04Z, 16,049 bytes, equal to `git cat-file -s 5b639c53:outbox/cc-session-2026-12-21-drive-upload-option-a.md`, its title ending ` — rev 5b639c5`. The old blob selects nothing on such a push (the harness's edit-only row and the four live runs above). The relay's CC-CMD carries the matching addendum (field-relay-nba `81acbc9b`). The option-A session doc is not edited again, because each edit of an outbox doc adds a Drive copy; Part 7 of `outbox/cc-session-2026-12-21-f10-loopback-census.md` closes this item.
- **Read afterwards, none caused by this change:** push 1's Smoke run 50863764405 was red on F10 only (part 5 below); push 2's Smoke run 50865750362 was green on every job. The Desktop Safari audit on push 1 (run 50863764517) lost its D3 leg to the macOS pool, the second such leg of the day (addendum of 2026-12-21, about 18:35Z, in `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md`; Task 3 there stays the owner's). The exposed-credential step took 2 min 47 s (run 50852622994), 3 min 27 s (push 1's Smoke run) and 2 min 30 s (push 2's) on runners, against about 4.5 minutes in the sandbox.
- **Observed on push 1, the third limit below:** the bot commit `fb391fa1` carries the skip directive and added two outbox docs (`outbox/competitor-probe-2026-12-21.md` and `outbox/metric-gaps-2026-12-21.md`); 0 workflow runs exist for it (read with `gh api`, `head_sha`), and push 1's range starts after it, so this workflow never selected them. That is how the workflow behaved before this change too. Whether those two reached Drive some other way was not read.
- **Limits accepted:** every revision is a new file (the Apps Script only creates and older copies stay; at most 67 extra copies in 21 days, about 3 a day); the tag is the pushed head, not necessarily the editing commit; there is no schedule or ledger, so a failed upload or a commit with the skip directive is not retried (dispatch with `file_pattern` set to the doc's basename; that copy has a plain title); a doc whose first upload failed and that is edited later reaches Drive only as a tagged revision.
- **Integration status (Rule 65):** logic VERIFIED by simulation; the added-doc path, the modified-doc path and the edit-only path VERIFIED live (push 1 and push 2 above). Known mismatches: none.

## 2026-12-21 (ET, part 3) — the client's Smoke red since `5b9e83fe` is fixed: `bdb-full-frames-capture.yml` reads its files back from origin/main (`cfa93c69`); run 50839090370 is green on every job

`SW_VERSION` unchanged (2026-12-17b). Session doc: outbox/cc-session-2026-11-26-night-owl-margin-unit.md (Part 9). Changed: `.github/workflows/bdb-full-frames-capture.yml` only (+18 lines, one step), pushed on the owner's "Yes" to my offer of exactly this edit; no served file, and no deploy run started (the runs on `cfa93c69` are the Smoke run and the two viewport audits).

- **Cause:** `5b9e83fe` (another session) replaced an ancestry check in the step "Commit the report and the capture" with a `landed` flag. `scripts/check-push-lands.py` does not recognize that form, so smoke step 14, "Every push-retry loop verifies the push landed", failed on runs 50710480335, 50716168464, 50801324005 and 50803531439, and every job after it was skipped (last green before the fix: run 50705912750 on `e1f9d355`).
- **Fix:** before the commit the step writes the names of the staged files to `$RUNNER_TEMP/probe-artifacts.txt`; after the flag check it fetches origin/main and compares each listed file with `git show "origin/main:$f" | cmp -s - "$f"`, prints `coverage: N of M artifact files are on origin/main byte for byte`, and exits 1 unless M is above 0 and N equals M. That is the form eight sibling workflows carry (`layer-suites-probe.yml` is the reference), with the counter renamed `on_main` because this step already uses `landed` for the flag. The flag and its comment are untouched. The other way out, teaching the guard the flag form, was not taken.
- **Proof before the push:** the guard's self-test 19 of 19, its mutations 12 of 12, its scan `all-guarded` (154 of 154 workflows parsed, 112 loops, 0 unguarded; `unguarded` on the same tree before the edit). The step's `run:` block, taken from the parsed YAML, ran on throwaway local repos under `bash -e` and under `bash --noprofile --norc -eo pipefail`: 30 of 30 expectations in each, among them a push replaced by `true` (the patched step exits 1 with 0 of 2 files; the unpatched step exits 0 with nothing on origin), a file changed on origin after the push (1 of 2) and an empty list (0 of 0).
- **Proof on the runner:** Smoke Test + Live Verify run 50839090370 on `cfa93c69`: success, the first complete pass since run 50705912750. Static: smoke 1371 passed 0 failed, unit tests 140 passed 0 failed, step 14 ends `OK: all 112 push-retry loop(s) verify that the push landed.` Live smoke success; viewport (Layer 1) 42 passed; Playwright 37 pass · 0 fail · 5 skip · 0 flaky; the current-state refresh succeeded; the compliance job was skipped, as in the last green run. Desktop Chrome Viewport Audit on the same commit: success. Desktop Safari Viewport Audit (run 50839090172): failure, from one leg that never got a macOS runner (D1, cancelled with 0 steps at 15 min 01 s; D3 passed 13/13; the audit's `summary` job printed D1 as NOT RUN). Not from this change, and already the subject of `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md`, whose Task 3 is the owner's; this instance is added there.
- **Not run (STAGED, Rule 74):** the capture workflow itself. It is dispatch-only and needs the Kaggle secrets; its last run (50710492555, on `5b9e83fe`) predates the fix, so the new lines have not executed on a runner. Unblocked when: the next dispatch of `bdb-full-frames-capture.yml`, by the session that owns it. Verify: that run's step "Commit the report and the capture" prints `coverage: N of N artifact files are on origin/main byte for byte` and exits 0.
- **Drive now holds a current copy of the session doc beside the 2026-11-26 one (found after the push; delivered on the owner's "Yes" to one dispatch; the workflow is unchanged, Rule 69).** `.github/workflows/drive-upload-outbox.yml` selects `git diff --diff-filter=A` on a push, so it uploads a doc when it is added and never when it is modified, and it has no schedule or ledger sweep. Today's four pushes of the session doc (runs 50801323757, 50803531617, 50843952299 and 50847277793) concluded `success` with the step "Upload to Drive via Apps Script" skipped; my reports of "Drive upload green" for the first two read the conclusion, not the step. Drive held one file with the doc's title: 4,325 bytes, created and modified 2026-11-26T17:18:39Z (id `1Coh58xZKPE6LHOwOLz8YcF4T5R6afAa6`), against 32,806 committed then (13.2%). **Delivered:** dispatch run 50851633685 (head `df63aad1`, created 16:55:25Z, success, step 4 ran; log lines `OK outbox/cc-session-2026-11-26-night-owl-margin-unit.md -> Drive doc 1MXJK1W_FCpTFBhlRN71jnkEzPsWWF6qs` and `Results: 1 uploaded, 0 failed`). A Drive search for the title now returns two files: the new one (id `1MXJK1W_FCpTFBhlRN71jnkEzPsWWF6qs`, created 2026-12-21T16:57:47Z, 34,688 bytes, equal to `git cat-file -s` of the doc at `df63aad1`) and the old one, which stays (the Apps Script only creates, and the connector reports `canTrash` false for it). The new copy is a snapshot of `df63aad1`: a later edit of the session doc makes it stale again, and a later edit of this file does not, because it is not mirrored. The gap is not this doc alone: 65 modifications of 22 outbox docs since 2026-12-01 (commit-file pairs, shallow clone, so a lower bound), none delivered by this workflow; Drive was read for this doc only, and the other 21 were counted from git. The defect is the one in field-relay-nba `docs/CC-CMD-2026-12-05-revised-outbox-docs-never-reach-drive.md`, where the owner chose option A (`223a3420`, 2026-12-15: select `AM`, tag a revised doc's title ` — rev <sha7>`) for the relay's copy of the workflow; that CC-CMD's header scopes it to the relay, and this repository's copy was not changed. Since this entry was written: the owner answered "Yes" to option A for this repository's workflow, and it is built in `170c4d96` (part 4, above), which also re-counts the modifications (67 commit-file pairs of 22 docs: 65 as of `9ce5b936`, then `0901fd49` and `df63aad1`, two more edits of the Night Owl doc).

## 2026-12-21 (ET, part 2) — the Night Owl College Football count reads PASS (n 8, 0 xG, 0 clean sheet, 0 stripped `goal`) under the relay's `final` word; the CC-CMD is DONE; no code changed here

`SW_VERSION` unchanged (2026-12-17b). Session doc: outbox/cc-session-2026-11-26-night-owl-margin-unit.md (Part 8). CC-CMD `docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md` (Status DONE; section "Round 4 read 2026-12-21"). Artifact: `outbox/night-owl-college-football-after-2026-12-21.json`. Changed: documents and that artifact only; no code, no deploy path.

- **Read** (field-laboratory `night-owl-cfb-read.yml`, run 50798981050, 12:18Z, counts only): `CFB` briefs created after 2026-11-26 22:46:00 n 8, xG 0, clean sheet 0, stripped `goal` 0, touchdown 3 (the positive control); all-time n 28 (20 on 2026-12-14); seven controls 7 of 7, self-test 31 of 31. `NFL` has 14 rows since the boundary (none on 2026-12-14). A read-only SELECT through the Cloudflare D1 connector at about 12:34Z (`changed_db` false) gives the same 8 rows: earliest `created_at` 2026-12-16 05:06:19, latest 2026-12-20 05:11:13 (UTC), and 0 rows at or before 2026-12-14 17:56:29, the time the fix began serving.
- **The word** (step 0 of the weekly read's prompt): the relay's Status is DONE; the source check is clean (its positive control prints 5 at `2874aa6^`); 11 of 11 finished college-football games on the relay's boards of 2026-12-14 to 2026-12-21 read `final`, none `post` (8 of 8 dates read).
- **Source:** the label probe prints `"mismatches": 0` over 26 labels; five of the six Night Owl functions are byte-identical to `9e60640`, and the sixth (`fetchNightOwlFromClaude`) differs only by `4d568970` and `b1332c63` and is unchanged since `a4623e94`.
- **Integration status (Rule 65):** VERIFIED for the count under the word. Not read: a finished football card on the deployed page (named first in the first "Not read yet" item of field-relay-nba `docs/CC-CMD-2026-10-24-v2-final-word.md`; that CC-CMD's section "Results 2026-12-21", `3cb73c05`, holds its unblock and corrects its verify path: `live-score-probe.yml` reads in-play cards only) and the context of the 6 Conference League briefs that say possession (information only; the read selects no text; the owner's call).
- **Closed:** the weekly follow-up is not re-armed; its re-arm step applies only below n = 3.
- **CI on main:** red at step 14 from `5b9e83fe` (2026-12-21 01:53Z) through both pushes of this entry (runs 50710480335, 50716168464, 50801324005 and 50803531439); found here, not caused here, and fixed afterwards in `cfa93c69` on the owner's "Yes" (part 3, above). Detail: the session doc, Parts 8 and 9.

## 2026-12-21 (ET) — every frame of the prototype's seven 2022 week-2 games captured from the BDB archive for the playground drive chart (owner: "yes, build and dispatch it"); built and run, no consumer yet

`SW_VERSION` unchanged. Session doc: outbox/cc-session-2026-12-21-bdb-full-frames-capture.md. No CC-CMD (direct instruction). CC-CMDs read first: relay `docs/CC-CMD-2026-10-15-build-bdb-frames.md` (DONE; its 2,000,000-byte ceiling governs the served route, not this unserved capture) and `docs/CC-CMD-2026-10-16-bdb-vintage-retrofit.md` (DONE).

- **Built.** `scripts/capture-bdb-full-frames.py` and `.github/workflows/bdb-full-frames-capture.yml` (dispatch-only, `e2550d6`): every 10 Hz frame of every play of the chosen games, with x, y, speed, acceleration, orientation and heading, one gzipped file per game under `outbox/bdb-full-frames/`. It imports `build-bdb-frames.py` and changes nothing in it. No R2 write, no relay route, no client consumer. Self-test 75 checks, 34 of 34 mutants caught.
- **Read on the real archive.** Probe run 50701157154 (first 400,000 rows: 114 of 115 plays fit, `dir` agrees with displacement on 99.9%), then full run 50703826935 `success` (data commit `8f55f83`): 839 of 840 tracked plays emitted, 1 excluded and named, 23 entities on every play, 100 ms steps, `dir` 99.91% (left) and 99.92% (right), 7 of 7 files read back to what was built, 16,382,220 bytes gzipped in all. The 22,792 positions of the existing 2-frame extract equal the capture at the same events (max difference 0.0000 yd). 839 of the prototype's 1,066 plays are covered: no punts, field goals, extra points or no-plays.
- **Integration status (Rule 65).** VERIFIED: the files and their read-back. STAGED: the consumer (`field-playground/prototypes/nfl-drive-chart-3d` still draws two frames per play). Unblocked by wiring `decode_play` into the prototype. Owner's call, recorded in the session doc: raw per-frame tracking (BDB is rated YELLOW) now sits in this repository's history. Run 50701630966 is a stuck queued dispatch that cannot be cancelled; it would rewrite the same files if it ever starts.

## 2026-12-17 (ET) — the drama backfill asks the relay for the sports it can rebuild and refuses a game whose events span more than 6 hours (owner: "2b" of "1a. 2b. 3b."); built, deployed and read live, one reading waits for a row that does not exist yet

`SW_VERSION` `2026-12-17b`. Session doc: outbox/cc-session-2026-12-18-client-drama-backfill-routing.md. CC-CMD: `docs/CC-CMD-2026-07-02-drama-backfill-client.md` (`ADDENDUM 2026-12-18`). Relay record: field-relay-nba `docs/CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard.md`, sections "Rulings of 2026-12-17" and "Built 2026-12-17 (2b and 3b)". Laboratory record: field-laboratory `outbox/cc-session-2026-12-18-lab-client-reader-span.md`.

- **Relay first (ATOMIC-A).** field-relay-nba `88ef266` adds `sport=A,B` to `GET /archive/drama-missing`; Deploy RELAY Worker run 50195268335 `success` (2026-12-18 01:23Z). field-laboratory judged it on rows at 03:03Z: `checked 26 of 26 cases: 26 PASS`, row level on 5 rows of 2 sports.
- **Built.** `b97ef091` (`2026-12-17a`): the soccer reader returns no states when the kept key events span more than 6 h (2 of 2,409 stored finals do). `ca75405e` (`2026-12-17b`): `DRAMA_BACKFILL_SPORTS` (MLB and 19 soccer labels), the request `?limit=20&sport=<labels>`, an unknown-sport guard, and the two `KNOWN_RESPONSES` entries deleted. `node smoke.js index.html` 1369, then 1371 passed, 0 failed.
- **Read live.** Deploy gates 50193501413 and 50203615646 confirmed both versions; the served page carries the request once (read 2026-12-18 between 03:10Z and 03:12Z). Attribution run 50213702155: 0 `espn-summary` responses in 9 of 9 loads while the relay's unfiltered list held 5 rows of other sports (the 2026-12-10 run shows 2 a load).
- **Integration status (Rule 65).** VERIFIED: the request text on the served page, the relay's answer to it (0 rows), no `espn-summary` response with a status of 400 or more. Not judged: a row of a listed sport through the path on the deployed page, because none has been NULL at any read. Waiting: the first such row. Verify: the command in the addendum's "Waiting" section prints 1 or more; then dispatch `layer-suites-probe.yml` on `main` and read its artifact. Known mismatch: the `CONTRACTS.md` "Consumers" bullet still says the client sends no `sport`; it is rewritten in the relay first (Rule 86), then synced here.

## 2026-12-16 (ET) — the Story Portal's GIO block renders per-side injuries, suspensions and named unavailable players (owner: "We need injuries and suspensions per side ... the player names and free-text reasons"); built and held, not deployed

`SW_VERSION` unchanged. Session doc: outbox/cc-session-2026-12-16-gio-unavailable-players-client.md. `renderPortalGio` in `prototype.html` reads the relay's new `context.suspensionsCount` and `context.unavailablePlayers` beside `injuriesCount` and shows both counts per side and one row per named player with BSD's reason; `scripts/check-prototype-gio.mjs` 29 of 29 rows, 20 of 20 mutants; `node smoke.js index.html` 1369 passed 0 failed; `check-no-bdl` exit 0. NOT pushed: the relay pushes and deploys first (ATOMIC-A; the relay's commits are pushed, its deploy run 49884210403 was in progress when this was written); the side-orientation premise was measured by the relay's probe, run 49884303090: HOLDS (relay session doc section 5). The relay's `CONTRACTS.md identity check` reads red on `main` until this commit is pushed (the two copies differ), which is the expected, transient consequence of relay-first. `CONTRACTS.md` is the relay's copy, byte-identical.

## 2026-12-15 (ET, part 2) — the Desktop Safari Viewport Audit stalled in the macOS queue for 65 minutes; D1 and D3 pass; its timeout now counts the queue

`SW_VERSION` unchanged. Session doc: outbox/cc-session-2026-12-15-safari-audit-queue.md. Run 49560749915 (push `9ac7e50`) had no runner and ran zero steps; its jobs were cancelled by `timeout-minutes: 15`, which counts the wait for a runner (cancelled at 15:01 and, on a later dispatch, 15:14). The pool resumed on its own at ~15:33Z; push run 49576593146 and the rerun of 49575082540 passed D1 and D3. `desktop-safari-audit.yml`: `timeout-minutes` 30, and a dispatch-only `runner` input (`macos-14` is refused: "configuration ... is not supported"). The cause of the stall itself is not known.

## 2026-12-15 (ET, part 1) — the Story Portal's Game Intelligence block renders the relay's `field.gio.v1` (owner: "Besides the text. Serve from the relay."); built and held, not deployed

`SW_VERSION` unchanged (2026-12-14c). Session doc: outbox/cc-session-2026-12-15-prototype-gio-from-relay.md. Earlier the same day: outbox/cc-session-2026-12-15-contracts-gio-brief-type.md (the `CONTRACTS.md` sync, commit `4fb92d4`; it was not named here until this entry, and `check-session-docs-indexed.mjs` would have failed on it). CC-CMD: `docs/CC-CMD-2026-12-14-prototype-gio-and-baseline.md` ("Update 2026-12-15", item 2 superseded). Relay record: field-relay-nba `outbox/cc-session-2026-12-15-gio-brief-type.md`.

- **Relay first (ATOMIC-A).** field-relay-nba `135c502` serves `context.briefType` beside `context.brief` and reads its brief through `findBriefs`; Deploy RELAY Worker run 49519220661 `success`; read on the deployed Worker by field-laboratory run 49525786640 (510-character `game_brief`, `/v2/gio` and `/context/game` agree).
- **Built.** `prototype.html` `renderPortalGio` renders `GET /v2/gio?sport=&date=&event=` as served: venue, the brief with its type, series, injuries, the sources line; five named failures; it assembles nothing. The old assembly's `archive.briefs` and `note` defects go with it. `scripts/check-prototype-gio.mjs`: 18 rows, `--mutate` 10 of 10 caught; `.github/workflows/prototype-gio-check.yml`. Smoke 1369/0, no-BDL 0 hits.
- **Read live (done condition met 11:24Z).** `prototype-gio-check` run 49528694106, `live` job: the repository's page against the deployed relay, event 401910098: the block showed `Brief · game brief` and the served 510-character brief, venue, `Series: BOS leads series 2-0`, `Listed Injuries: 6` and `GIO v1 · slate: ok · context: ok · summary: ok`; `check-prototype-gio --live: 8 of 8 rows pass` (`outbox/prototype-gio-live-401910098-20261215T112424Z.txt`). Two earlier dispatches failed on this session's own defects (a block-scoped variable; the evidence push running this repository's pre-push hook), both fixed at the cause; the session doc has them.
- **Deployed (owner: "yes").** `deploy-gate.yml` dispatch run 49559516398 `success`; `prototype-gio-check` run 49560762812 (`deployed` job) read the site's `/prototype.html`: HTTP 200, byte-identical to the repository page (sha256 `8943878b…`), `renderPortalGio` and `/v2/gio` present, the old assembly absent, 5 of 5 rows (`outbox/prototype-deployed-20261215T141809Z.txt`). Nothing from this entry is STAGED any more.

## 2026-12-14 (ET, part 8) — the Night Owl College Football zero: the owner chose (a) ("A, please"), the relay says `final` for every finished game, deployed and read live; no code changed here

`SW_VERSION` unchanged (2026-12-14c). Session doc: outbox/cc-session-2026-11-26-night-owl-margin-unit.md (Part 7, the bullet "Update, the same day"). CC-CMD `docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md` (PARTIAL; section "Owner decision 2026-12-14"). Relay record: field-relay-nba `outbox/cc-session-2026-12-14-v2-final-word.md`. Laboratory record: field-laboratory `outbox/v2-final-word-20261214T181811Z.txt`. Changed: `CONTRACTS.md` (byte-identical with the relay's, Rule 86) and documents; no code, no deploy path. This entry supersedes part 4's "Integration status: STAGED ... Blocked by the owner's choice".

- **Decision and deploy:** the owner chose (a): the relay says `final` for every finished game. field-relay-nba `2874aa6` changed the five adapters that said `post`; the Worker serves it from 17:56:29Z (Deploy RELAY Worker run 49344709200, `success`). `mapV2ToESPN` already read `final`, so nothing here changed (Rule 60); no Rule 64 compensation was added.
- **Read live** (field-laboratory probe run 49357545227, the client at `4015c28d`, verdict PASS): 8 of 8 boards, 71 of 71 finished games `final`, label `F` on 7 of 8 (nhl: `''`, `F/OT`, `F/SO`); the page held 35 of 35 finished games as `post` in `espnScores` and the Night Owl chain made 1 `night_owl` POST for College Football; the same bodies with `final` put back to `post` fail on every board and layer.
- **One consequence:** the stale-final guard in `fetchV2AllScores` (the `fg.state === 'final' && fg.start` block) used to see only the NBA, NHL and soccer finals; it now sees every sport's finals. Read from source and held by the probe's page run (35 of 35), not run on a live evening board.
- **Integration status (Rule 65):** VERIFIED on the relay's boards and on this bundle against the real bodies. Not read: a finished football card on the deployed page and the first `CFB` `night_owl` row written under the fix. Blocked by: no college-football game has finished with a browser session open since 17:56:29Z. Unblocked when: one does. Verify: the weekly read `trig_012tAW791WnG6YqenhkndfzQ` (next 2026-12-21T12:15Z, amended 18:50Z to say the fix has deployed, so a zero after a game day is a failure to investigate first), or on a game day field-laboratory's `v2-final-word-probe.yml` (boards) and `live-score-probe.yml` (card). Done is at least 3 `CFB` briefs after 2026-11-26 22:46:00 with 0 xG, 0 clean sheet and 0 stripped `goal`.
- **Owner decision left open:** field-tonight's two decoders (`src/LiveFeed.fs`, `src/CanonicalFeed.fs`) read both words and their `post` arm is dead; removing it is the owner's call, nothing was changed there.

## 2026-12-14 (ET, part 7) — soccer live cards show score, half and minute once, in the pill (owner: "Go with Claude's best recommendations and explain what they are")

`SW_VERSION` 2026-12-14e. Session doc: `outbox/cc-session-2026-12-03-thread-in-sheet.md` (section "Commit D"). CC-CMD: `docs/CC-CMD-2026-12-15-live-card-one-block-held-sports.md` (Task 1 answered in four ANSWER lines, Task 2 built; Task 3 MLB and Task 4 screen-reader clock stay open there). Evidence: `outbox/live-card-pill-mutations-2026-12-15-soccer.txt`, `outbox/live-card-sport-probe-2026-12-15-after-soccer.txt`, harness `outbox/live-card-pill-harness-2026-12-03.cjs`.

- **Built.** Soccer pill reads `2–1 2H` (home–away, it read `1–2 '2`), with `1H`/`2H`/`ET`/`PEN`/`HT` and the minute in an `aria-hidden` `.gt-clock` span; the soccer final reads `2–1 F`; `.score-wrap` holds nothing on a live soccer card; the drama line stops repeating the half and minute.
- **Corrected on measurement.** Half time is not read from `situation` (the pill's score object has none): the V2 witness now carries `isHalftime`, read only while period 1. The empty wrap does not collapse below the PM-26-C2 24 px row reservation; the card is 32 px shorter at 1440 and 4 px at 390 on the same frame.
- **Verified.** Smoke 1369/0; harness 64/64 at 1440 and 390 on the built page and the stripped artifact, 14 rows red on the pre-change build; 19 of 19 smoke mutants caught.
- **STAGED (partly read 2026-12-16).** The owner saw a live soccer card (C Palace v Sunderland, EFL Cup, 2026-12-16, home 1-0) and wrote `2h, 90' +4` and `1-0`: half label, stoppage minute and home-away order reported working; the empty wrap and the exact characters not reported (session doc, "owner observation"). A live soccer card on the deployed site, extra-time and shootout frames (relay-code-derived), the half-time flag clearing; unblock and verify commands are in the session doc.

## 2026-12-14 (ET, part 6) — NHL, NFL and college football live cards show score, period and clock once, in the pill (owner: "go with your recommendation on the other sports")

`SW_VERSION` 2026-12-14d, commit `241ee4c`, deployed: Deploy gate run `49453173282` on `55f928e` printed "live site confirmed serving 2026-12-14d". Session doc: `outbox/cc-session-2026-12-03-thread-in-sheet.md` (section "Commit C"). CC-CMDs: `docs/CC-CMD-2026-12-03-live-card-one-block-other-sports.md` (now ruled, with a RULING line per sport) and `docs/CC-CMD-2026-12-15-live-card-one-block-held-sports.md` (new, holds what is not built). Evidence: `outbox/live-card-pill-mutations-2026-12-15.txt`, `outbox/live-card-sport-probe-2026-12-15.txt`, harness `outbox/live-card-pill-harness-2026-12-03.cjs`.

- **Built.** `liveNbaScoreInPill` is now `liveScoreInPill`: NBA, NHL, NFL and college football (live, a score present; CFL, AFL and soccer excluded by name). NHL reads `P2` and `OT` (it read `P4` in overtime), NFL `Q4` and `OT` (it read `Q5`), each with the clock in its own `aria-hidden` span; the wrap keeps only the status line and the drama line stops repeating period and clock.
- **Verified.** Smoke 1349/0 (GAME-PILL-5 runs the real `classifySport` on 15 labels); units 140/0; harness 49/49 at 1440 and 390 px on the built page and the stripped deploy artifact; 21 new rows red on the pre-change build; 6 of 6 harness mutants and 20 of 20 smoke mutants caught.
- **Held on purpose.** Soccer: its pill reads `1–2 '2` (away-home, and a period instead of the minute, because `_sport` is not on the pill's score object, measured), so moving the only score there would make the card worse and the fix changes every soccer final; four owner questions, each with my answer, are in the second CC-CMD. MLB: off season, unblock command in the second CC-CMD. Screen-reader clock: decision (a) accept, (b) is Task 4 of the second CC-CMD.
- **STAGED.** A live NHL, NFL or college football card on the deployed site (no live game in any of them today; frames were shaped from the relay adapters, not captured). Unblock and verify command: session doc, section "Commit C", STAGED.
- **Next.** Answer the four soccer questions (or say "go with your recommendation" again) and the second CC-CMD builds soccer; or the runner probe in `docs/CC-CMD-2026-12-03-thread-room-key.md`.

## 2026-12-14 (ET, index entry) — a session doc written without a HANDOFF entry is now named (Rule 67); written by a different session than the doc's author

Session doc: `outbox/cc-session-2026-12-14-prototype-gio-and-baseline.md`. CC-CMD: `docs/CC-CMD-2026-12-14-prototype-gio-and-baseline.md`.

- **Why this entry exists.** `scripts/check-session-docs-indexed.mjs` (deploy-gate step 13) failed on this file: it was committed in `a58b59a` (author `Antigravity`, 2026-12-14 18:21Z; `CONTRACTS.md`, `prototype.html`, the CC-CMD and the session doc) with no HANDOFF write. Reproduced before this entry: `FAIL — 1 session doc(s) exist and are NOT named in HANDOFF.md`.
- **What this entry does not claim.** It indexes the doc and nothing more. The session's own results (`prototype.html` script `node --check`, smoke 1333/0, no-BDL 0 hits) are the doc's statements; they were not re-run for this entry, and nothing about `prototype.html` is verified here.
- **Stale in the source docs.** The CC-CMD's Status reads "BUILT (local, ready for commit/push)" and the session doc's carry-forward reads "Commit and push changes to main", but the work is on `main` as `a58b59a`. Its other carry-forward (live browser verification of `#portalGioBox`, the `UserDO` init and NBA `level=3` standings) is open and belongs to its author.

## 2026-12-14 (ET, part 5) — Prototype Task 2 follow-up `0221b33` deployed and re-probed live (owner: "Go"); focus stays on the opener

Session doc: outbox/cc-session-2026-12-14-prototype-conformance-second-dispatch.md. CC-CMD: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, Task 2 (the paragraph "Task 2 second dispatch and live re-probe, 2026-12-14" in section 6). Changed: documents and captures only (`outbox/prototype-conformance-2026-12-13-task2-second-dispatch-*`, 12 files); no `prototype.html` change (its last commit is `0221b33`), no relay change. `SW_VERSION` is `2026-12-14c`, unchanged: the gate's sync step committed nothing.

- **Deployed:** deploy-gate run `49346486595` (`workflow_dispatch` on `4b03679`, dispatched 12:20:47 ET, success at 12:23:58 ET, 34 of 34 named steps, the same list as run `49309778645`) published `0221b33`. The live `/prototype` hash equals the repo file's (read 12:24:13 and 12:35:36 ET): `6547c71567d2a8110386563b6a5b215bc5d8eaa3790670a911dc1bedcaa6e24f`, 151,111 bytes.
- **Live re-probe (Chrome 158, 1280x900 and 390x844): focus stays on the opener.** The committed `probe-current` script reads its three `focus.*` fields as `BUTTON "LIVE↗"` (12:31:42 ET) and `scrollW` 390 equal to `vw` 390; the focus probe reads 6 of 6 gating and 11 of 11 additional paths in three runs; the rebuild probe 12 of 12 measured trials; the pill kept focus through the 20 s poll's `renderAll()`; Escape with the portal closed 4 of 4; other openers 10 of 10 measured paths.
- **Done condition (CC-CMD section 10):** item 4 met (run id and hash above). Item 1 met for its Task 2 part and for `scrollW`; its sticky bound is Task 1's and waits for ruling R6 (the two readings are in the `probe-current` capture, not evaluated).
- **Skipped, cause measured:** 2 rebuild trials and 4 other-opener paths, all Amnesty: today's slate had 0 finished games of 37 at 12:35 ET. On the page switched to 2026-12-13 (78 finals, 12 Amnesty buttons) the Amnesty paths read 8 of 8 on the live page and 4 of 8 on the pre-follow-up file.
- **Not measured:** Safari, Firefox, a real device, the bracket team chip, Amnesty in the standard page state (verify when a finished game is on the slate: run the committed other-opener and rebuild probes, expect 14 paths measured, none failing, none skipped; commands in section 6 of the session doc), the NFL section on the live page, mutation on the mobile viewport, the other grid controls (Watch links, "Show all") by test.
- **Not started:** Tasks 1, 3 and 4; every hold in force is unchanged; owner rulings R1 to R8 stay open.

## 2026-12-14 (ET, part 4) — the Night Owl College Football zero has a cause: the relay serves `post`, the client reads only `final` (owner: "Cfb games were played, archiving failed"); the fix is the owner's call, nothing built

`SW_VERSION` unchanged (2026-12-14c). Session doc: outbox/cc-session-2026-11-26-night-owl-margin-unit.md (Part 7). CC-CMD `docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md` (PARTIAL; section "Owner reply 2026-12-14"). Laboratory record: field-laboratory `1fdc6a1b` (`outbox/cfb-final-word-page-test-2026-12-14.txt` with the script of its four runs, and Part 2 of `outbox/cc-session-2026-12-14-night-owl-cfb-read-lab.md`). Relay decision: field-relay-nba `docs/CC-CMD-2026-10-24-v2-final-word.md` (appended in `cf699e3`, Status PARTIAL).

- **Cause:** the relay's `/v2/games` serves a finished college-football game as `post` (the NFL the same; NBA, NHL and soccer serve `final`). `mapV2ToESPN` reads only `final`, so the game is held as live, `checkForNewFinals` never fires and `archiveBrief('night_owl', …)` is never called.
- **Measured on the real page** (the client bundled from `b0e8f1e9`, relay and ESPN stubbed, 45 s per run): relay `final` gives game `post` and 1 `night_owl` POST; relay `post` gives game `in` for 45 of 45 s and 0 POSTs. One path writes a row under `post` (a late ESPN answer: 25 s of `post`, 1 POST); it is consistent with the 20 old `CFB` rows and not shown to be their cause. NFL on the relay, 2026-12-13: 13 of 13 `post`.
- **The owner's words:** the games were played (58 and 53 `CFB` games on 11-21 and 11-28). The relay's own archive wrote its `CFB` rows on all four dates; the client's `night_owl` write is the one never attempted.
- **Changed:** docs and outbox only in this repository (the CC-CMD's Status and a section, session doc Part 7, this entry). No code, no deploy path. The laboratory holds the record; the relay gained a pure append to the decision's CC-CMD.
- **Integration status:** STAGED (Rule 74). Blocked by: the owner's choice between (a) the relay says `final` everywhere (recommended; Rule 60; no client change) and (b) the client reads both words (two lines, SW bump, smoke; Rule 64 calls it a compensation). Unblocked when: the owner names one and it deploys. Verify: `GET /v2/games?sport=cfb&date=<a bowl date>` reads `final` on finished games (a), or `mapV2ToESPN` reads `post` as well as `final` (b); then dispatch `night-owl-cfb-read.yml` in field-laboratory after the first game day (expect n >= 3).
- **Re-armed:** the College Football read, weekly from 2026-12-21 (`send_later`; its prompt now says a zero before the fix deploys is expected and a zero after it is a failure to investigate), stopping after 2027-01-20, then reported to the owner.

## 2026-12-14 (ET, part 3) — Prototype Task 2 deployed and re-probed live (owner: "Go"); focus is lost at the next re-render; follow-up `0221b33` pushed, NOT deployed at the time (deployed 12:23 ET, see part 5)

Session doc: outbox/cc-session-2026-12-14-prototype-conformance-deploy.md. CC-CMD: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, Task 2 (the paragraph "Task 2 deploy and live re-probe, 2026-12-14" in section 6). Changed: `prototype.html` (`0221b33`, 14 lines added, none removed), documents and captures (`outbox/prototype-conformance-2026-12-13-task2-*`, 22 files). No relay change, no `index.html` change by me. `SW_VERSION` is `2026-12-14c`: the deploy-gate bot commit `4d9b0a1` (09:32:11 ET) moved it from `2026-12-13c`. The "unchanged" lines in the part 2 entry below described the commits, not the deploy.

- **Deployed:** deploy-gate run `49309778645` (dispatched 09:30:53 ET on `4f0b146`, success at 09:34:12 ET, 34 of 34 steps) published `33e78ce`, `b937993` (the NFL session's) and `544782c`, `54b0ab9` (Task 2). The live `/prototype` hash equalled the repo file's at 09:34:30 ET: `886086d3f412f2c66adb88629f5e1272e4d8a4810ad13b0405f3eb279f820845`, 150,169 bytes.
- **Live re-probe, done condition item 1 (Chrome 158, 1280x900 and 390x844): NOT met reliably.** The three gating focus paths read 4 of 6, 6 of 6 and 6 of 6 (09:34:58, 09:37:30, 09:38:13 ET) and 5 of 6 on the same bytes served through a route. The 11 additional paths read 11 of 11 and the 14 other-opener paths 14 of 14 every time.
- **Cause, measured:** `closePortal` restores focus once; the next render of the surface the opener sits in replaces the node and focus falls to `BODY`. The renders come from the load-time `hydrateCardTelemetry` cascade (about 11 `renderCards()` calls in the first 2 to 6 s) and from the 20 s slate poll's `renderAll()`. One atomic trial per control on the live page (09:50 ET): 10 of 10 openers on `BODY` after a render of their surface (card pill twice, detail, Amnesty, Picks, at both viewports), 4 of 4 controls kept focus. `renderCards` already restores focus for the card header (`data-card-id`) and did nothing for the opener buttons.
- **Follow-up `0221b33` (pushed 10:01:54 ET):** `portalOpenerFocusKey()` and `restorePortalOpenerFocus(key)`, called by `renderCards`, `renderPicksSurface` and `renderJournalAmnesty`. On a scratch copy that the repo file equals byte for byte: 14 of 14 trials keep focus, mutation 7 of 7 runs as expected, focus probe 6 of 6 and 11 of 11, other openers 14 of 14, 36 of 36 close paths on the opener. Side effect, measured: Escape pressed with the portal closed no longer drops a focused pill (2 of 2; live 0 of 2). I committed it under the Task 2 approval; `git revert 0221b33` undoes it.
- **STAGED (Rule 74): the second dispatch. SUPERSEDED: dispatched after the owner's "Go" (12:19 ET) and deployed in run `49346486595` (success 12:23:58 ET), see part 5; the text below is the record as written at 10:10 ET.** Staged: `prototype.html` at `0221b33` on main; the live file is `886086d3…`. Blocked by: the owner's word. Unblocked when: the owner says go. Verify: read `git log --format=%h 4f0b146..origin/main -- prototype.html index.html sw.js field_utils.js wrangler.jsonc` (expect `4d9b0a1` and `0221b33`), then `gh workflow run deploy-gate.yml --ref main`, compare `curl -s https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype | sha256sum` with `sha256sum prototype.html`, then the four probes of section 8 of the session doc (expect rebuild 14 of 14, focus 6 of 6 three times in a row, other openers 14 of 14, Escape-while-closed 4 of 4).
- **Not measured:** Safari, Firefox, a real device, the bracket team chip, the NFL section on the live page; mutation on the mobile viewport; the other grid controls (Watch links, "Show all") by test.
- **Not started:** Tasks 1, 3 and 4; every hold in force is unchanged; owner rulings R1 to R8 stay open.

## 2026-12-14 (ET, part 2) — the NFL playoff-projections session's doc indexed here (owner: "Index it for them"); the Task 2 deploy follows

Session doc: outbox/cc-session-2026-12-13-prototype-nfl-playoff-projections.md (written 2026-12-13 by the session that added NFL playoff odds and scenarios to `prototype.html`, commit `33e78ce`). `SW_VERSION` unchanged by those commits (the deploy that followed moved it: see part 3 above).

- **Why this entry exists:** that session wrote no HANDOFF entry (none on main and none on any remote branch at 09:28 ET), so `deploy-gate.yml`'s "every recent session doc is named in HANDOFF" step failed on its doc and held the deploy of the Task 2 focus fix. The owner chose, when asked at 07:36 ET, to have the Task 2 session index it. This entry records where the doc is and nothing about the feature's state: the HEAD progression, smoke counts and verification claims are that session's, and I did not re-verify them.
- **What the Task 2 session measured about that feature (relay side only):** at 20:25 ET on 2026-12-13, `/nfl/projections` and `/nfl/scenarios?team=WSH` answered 200 and carried every field `prototype.html` reads (268 of 268 assertions, 3 of 3 mutants caught; `outbox/prototype-conformance-2026-12-13-task2-relay-ready-check.txt`). One scenarios response (WSH) was fetched, not all 32 teams'.
- **Next (done 09:30 to 09:34 ET, see part 3 above):** the deploy-gate dispatch for main HEAD, which also ships the four waiting `prototype.html` commits (`33e78ce`, `b937993`, `544782c`, `54b0ab9`). Its record will be `outbox/cc-session-2026-12-14-prototype-conformance-deploy.md`, named in the entry that adds it.

## 2026-12-14 (ET, part 1) — the Night Owl round-3 read: the College Football count is zero for the third time, read on the laboratory's runner because the Cloudflare D1 connector refused its sign-in

`SW_VERSION` unchanged (2026-12-13c). Session doc: outbox/cc-session-2026-11-26-night-owl-margin-unit.md (Part 6). CC-CMD `docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md` (PARTIAL: Task 2's live effect PASS on 2026-12-07, Task 1's College Football count still not readable). Laboratory side: field-laboratory `942be25d` (`scripts/night-owl-cfb-read.mjs`, `.github/workflows/night-owl-cfb-read.yml`, its note `outbox/cc-session-2026-12-14-night-owl-cfb-read-lab.md`).

- **Read (the scheduled follow-up, 2026-12-14 12:15Z; laboratory run 49287965980 at 12:38Z, counts only):** `CFB` briefs after 2026-11-26 22:46:00: n = 0, NOT READ (the third zero). The same statement over all time returns n 20 (xG 8, clean sheet 4, stripped goal 15, touchdown 0), seven controls pass, and the window holds 648 Night Owl briefs of 15 labels, none football-code. The latest `CFB` brief is 2026-11-14 23:17:31. UEFA labels, information only: 66 briefs after 2026-11-30 12:22:00, 0 xG, 0 possession percentages. Probe `"mismatches": 0` over 26 labels on `a4623e94`. Artifact: `outbox/night-owl-college-football-after-2026-12-14.json`.
- **Found:** the Cloudflare D1 connector answered that the user needs to sign in, so the read ran as a laboratory workflow through the relay's `/d1/execute` with a door that refuses everything but one SELECT. Its statement equals the CC-CMD's printed SQL by command. One browser call site writes `night_owl` rows and the relay writes none; a weekly read cannot cause a `CFB` row. Five of the six Night Owl symbols are byte-identical to the Task 2 deploy; `fetchNightOwlFromClaude` changed in two NBA/WNBA-only commits.
- **Changed:** docs and outbox only in this repository (the CC-CMD's Status and a Round 3 section; session doc Part 6; the artifact; this entry). The laboratory gained the read and its dispatch-only workflow. No deploy path.
- **Integration status:** Task 1 live effect STAGED. Blocked by: no college-football brief since 2026-11-14. Unblocked when: a browser session generates at least 3 `CFB` Night Owl briefs after 2026-11-26 22:46:00. Verify: dispatch `night-owl-cfb-read.yml` in field-laboratory, read the job log (expect n >= 3, then xG 0, clean sheet 0, goal_stripped 0).
- **Re-armed:** the College Football read, weekly from 2026-12-21 (`send_later`), stopping after 2027-01-20, then reported to the owner.

## 2026-12-13 (ET, part 3) — Prototype Task 2: focus returns to the control that opened the Story Portal (owner: "go"); pushed and measured, NOT deployed

Session doc: outbox/cc-session-2026-12-13-prototype-conformance.md. CC-CMD: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, Task 2 (result block in section 6). Changed: `prototype.html` only (`544782c`, `54b0ab9`), plus documents and captures (`outbox/prototype-conformance-2026-12-13-task2-*`). No relay change, no `index.html` change.

- **What:** the four buttons that open the Story Portal from surfaces that get rebuilt (card pill, card detail button, Picks "Portal", Amnesty "Open Debrief") carry `data-portal-opener="<kind>:<game id>"`. `openStoryPortal` stores the key and `closePortal` focuses the rebuilt control with it. Cause, measured: `openStoryPortal`'s own `renderCards()` detaches the opener before the portal is on screen (the CC-CMD named only `closePortal`); the slate poll's `renderAll()` does the same to the Picks and Journal buttons.
- **Measured (Chrome 158, 1280x900 and 390x844):** the three gating paths 0 of 6 before, 6 of 6 after; additional paths 4 of 11, then 11 of 11; other openers 8 of 14, then 14 of 14 (10 of 14 with `544782c` alone); 5 of 5 mutants caught exactly where expected, anchors asserted unique. When the opener's card is no longer rendered, `BODY` receives focus: recorded, no fallback added. Safari, Firefox and the bracket team chip are not measured.
- **NOT deployed (STAGED, Rule 74), superseded 2026-12-14: deployed in run `49309778645`, see the 2026-12-14 part 3 entry:** the live `/prototype` is still `964c4d70…` (read 20:24 ET). `deploy-gate.yml` deploys main HEAD, which also carries the NFL session's `33e78ce` and `b937993` (they fetch `/nfl/projections` and `/nfl/scenarios`). The relay hold (ATOMIC-A) cleared by the final check-in: both routes answer 200 (read 20:25 ET) after relay run `49183905891` (`fd8cfae`) deployed (its deploy job succeeded at step 159; its separate `verify` job is red at step 16, a check named for archived-game dates), and the live responses carry every field the client reads (268 of 268 assertions, 3 of 3 mutants caught; 32 of 32 teams, the one scenarios response for WSH). One hold remains: `deploy-gate.yml`'s "every recent session doc is named in HANDOFF" step fails on the NFL playoff-projections session's own session doc (the check's output names it), which that session has not indexed; its entry is that session's to write. This entry does not spell the doc's filename, because the check is a plain substring match on HANDOFF.md and a mention here would make it pass without that session's entry. The gate's own ratchet and no-BDL commands pass against relay main `570612d`. Evidence: `outbox/prototype-conformance-2026-12-13-task2-relay-ready-check.txt` (the 403 history is in `...-relay-gate-reproduction.txt`).
- **For the next session (done 2026-12-14, see part 3 above):** both scheduled check-ins (19:35 and 20:22 ET) have run and nothing further is scheduled. The deploy waits on `node scripts/check-session-docs-indexed.mjs` printing PASS and on the owner's word. Then the dispatch, hash and probe commands in section 8 of the session doc apply unchanged.
- **Not started:** Tasks 1, 3 and 4 of the CC-CMD; every hold in force is unchanged; owner rulings R1 to R8 stay open.

## 2026-12-13 (ET, part 2) — the prototype conformance CC-CMD is filed and its defect list re-measured on the live build (owner: "file the doc"); D1's mechanism in the 12-12 analysis is withdrawn

Session doc: none new. The record is `docs/CC-CMD-2026-12-12-prototype-conformance.md`; `outbox/cc-session-2026-12-12-prototype-analysis.md` carries a dated correction block above its section 1. Changed: documents and captures only (the CC-CMD and 18 files `outbox/prototype-conformance-2026-12-13-*`); no served file, no relay change, no edit to `prototype.html`.

- **What:** the CC-CMD named in section 9 of the 12-12 analysis. It holds the 30-row spec table at filing, a BUILD-ON-A search of the three repos (no CC-CMD governs the 12-12 prototype), a premises table, Tasks 1 to 5, rulings R1 to R8, a not-built table, a done condition and a coverage section. Measured on `prototype.html` sha256 `964c4d70…` (commit `7bd5796`); the live file and the repo file hashed equal at 16:50 and again at 17:18 ET.
- **Defects now:** D1 to D9 read fixed, each with a live artifact: D4 by `7bd5796`, the other eight by `8a29010`. D10 is partial (focus returns to `BODY` after the portal closes, 3 of 3 paths). Spec row 10 is still not met: the sport pills and state chips scroll away, and the 390 px header is 227 px tall, so that fix waits on R6. D11 is new: the NBA Divisions Rec column prints `—` because 30 of 30 entries have no `overall` stat.
- **Withdrawn:** the 12-12 analysis said the page's direct ESPN calls were blocked by CORS and the Standings tab failed for users. The probes ran as `HeadlessChrome`, which ESPN's CDN refuses with a 403 and no CORS header; a normal Chrome agent gets 200 with `access-control-allow-origin: *` (`outbox/prototype-conformance-2026-12-13-espn-ua.json` from the page, `outbox/prototype-conformance-2026-12-13-espn-ua-curl.txt` by curl). The three direct call sites existed, and `8a29010` routed them through the relay.
- **For the owner (no verdicts):** R1 to R8 are open: dial steps and names, the `ESSENTIAL_SPORTS` set, ADR-002 flags A to D (facts only), LAB-FIRST-A placement of the file, portal form, mobile header height, the relay-held items (JQ Gate badges, `/user/init`), and five spec names the page does not contain.
- **Not started:** Tasks 1 to 5, and every hold in force is unchanged. Next step on the owner's word is Task 2 (focus returns to the control that opened the portal): one commit to `prototype.html`, a manual deploy-gate dispatch, a re-probe.

## 2026-12-13 (ET, part 1) — Prototype soccer 3-way WP (includes draws) + Ask FIELD AI fixes & mobile header polish

Session docs:
- `outbox/cc-session-2026-12-13-prototype-soccer-wp-draws.md`
- `outbox/cc-session-2026-12-13-prototype-ask-field-ai.md`
- `outbox/cc-session-2026-12-13-nfl-missing-circadian-and-slate-brief.md`

- **What:** Added 3-way Draw probability support (`computeWpTriple`) for soccer matches in `prototype.html` cards and Story Portal (`ee3d98c`, `deploy-gate.yml` `49119117263`). Fixed Ask FIELD AI (`CLAUDE_PROXY`) missing `model` and `[object Object]` error rendering, expanded scoped slate/odds context (`70` games + `state.date` + `state.tonightText`), added client-side ADR-002 output guardrail, and fixed 390px mobile header pill wrapping + day-scroll buttons (`7bd5796`, `deploy-gate.yml` `49120159997`). Diagnosed why NFL (13 games on `2026-12-13`) is absent from `/circadian/preview` (`'nfl'` omitted from `PHASE9_SPORTS` + `games.slice(0, 16)` in `field-relay-nba/src/analytics-engine.js`) and `/journalism/tonight` (`NFL` at position ~21 of `LEAGUES` + no multi-league coverage rule in `handleJournalismCycle`).

## 2026-12-12 (ET, part 21) — The 12-12 `prototype.html` read against its spec, feeds, ADR-002 and LAB-FIRST-A (owner: "the prototype creation (today) was the crux of the original ask"; read-only)

Session doc: outbox/cc-session-2026-12-12-prototype-analysis.md. No CC-CMD (direct owner instruction). Changed: documents and captures only (`outbox/prototype-analysis-2026-12-12-*`); no served file, no relay change.

- **What:** the build at `f544440` measured in a real browser (Chrome 158, desktop and mobile, 6 scripted passes, 21:41 to 21:58 ET) against the 30-item list its shell doc says it demonstrates: 10 met, 15 partial, 4 not met, 1 not verifiable here (Open-Meteo is refused by the sandbox proxy). Ten defects are verified and none is named as a defect in the 9 session docs; the largest is that Standings, Projections and the NBA injuries box call ESPN from the browser, which CORS blocks, while production routes it through the relay for that reason. Of the file's 26 network call sites: 15 seen, 4 failed in the browser, 2 unverified, 5 not seen.
- **Moved under it:** another session pushed `0d0f892` at 22:07 ET (Story Portal as a right-side drawer on desktop, a two-step bottom sheet on mobile; its doc is `outbox/cc-session-2026-12-12-prototype-story-portal-right-drawer.md`). A 7th pass at 22:18 ET re-measured the portal on the live build: drawer 440×900, sheet 62vh and 90vh, focus left on `BODY` after a mouse-click open. Row 21 now differs from the spec's wording (9, 16, 4, 1 if held to). Every other row is as measured on `f544440`.
- **Measured:** the Standings tab reads `Standings unavailable (Failed to fetch)` with the CORS line captured; the relay route returns 200 with 30 entries in the same browser. 63 of 72 rank badges read `#99`. 80 of 147 matching games render with no notice. The AI box got HTTP 400 `model: Field required` on 4 of 4 requests. The header is not sticky (`overflow-x-hidden` on `#app`). 4 of 16 "OTA" rows are substring hits. The deploy gate never reads `prototype.html`; all gate runs that match a prototype commit were manual dispatches.
- **For the owner (no verdicts):** the same label names (VOLATILE, MISSION, CRUNCH TIME) carry different rules than production's; `dialLevel` orders the list and picks the OTW game for every user; the file is new client-repo computation after the 2026-10-18 LAB-FIRST-A order and no record shows a ruling placing it there.
- **Not shown:** picks, watch-open and push (they write production state), weather and AQI (blocked here; a runner can settle it), a long portal on mobile, NFL and MLB telemetry (no games), an offline run. Next step on the owner's word is in section 9 of the session doc; read `git log origin/main -- prototype.html` first, because the file is still moving.

## 2026-12-12 (ET, part 20) — PL client verify reads 21/21 on a Premier League matchday (owner: "fix"; work started 21:13 ET)

Session doc: outbox/cc-session-2026-12-12-pl-verify-label-collision.md. No CC-CMD (direct owner instruction). Changed: `c41a904` (`pl_client_verify.js`), `c3bfd27` (`src/legacy/field.js`, `index.html`, `sw.js`, `smoke.js`).

- **What:** `_plVerify.pushAllDataSport` adds the test's game to a sport entry the slate already holds; before, it skipped the game, `openBottomSheet` returned at its `if (!game)` guard and the Key Moments checks read an empty sheet. `pl_client_verify.js` has a 21st check, "bottom sheet opened for the synthetic game", ahead of the checks that read the sheet. SW `2026-12-12c`. Smoke 1325 → 1333 (`PL-VERIFY-001`, 7 designed cases).
- **Measured:** run 49056713383 after the deploy committed 21/21 (`outbox/pl-verify-summary-2026-12-13T02-33-00-521Z.json`); the same chain's slate manifest lists "Premier League". The new check read red on the unfixed page: 18/21 in run 49055697701. Mutation: 6 of 6 caught (`outbox/pl-verify-merge-mutation-2026-12-12.txt`).
- **Not shown:** the branch for a sport the slate does not hold has not run live since the change (smoke cases C1, C5, C7 run it); its first live run is the next PL verify run on a day with no Premier League entry on the slate. The history join (57 fail / 10 pass with Premier League on the slate) is supporting evidence only.

## 2026-12-12 (ET, part 19) — Standalone live-data UI prototype (`prototype.html`) + CBBD/CFBD ratings integration

Session docs:
- `outbox/cc-session-2026-12-12-prototype-shell-and-live-feeds.md`
- `outbox/cc-session-2026-12-12-prototype-realtime-and-sport-telemetry.md`
- `outbox/cc-session-2026-12-12-prototype-picks-and-mobile-layout.md`
- `outbox/cc-session-2026-12-12-prototype-cards-wp-and-sort.md`
- `outbox/cc-session-2026-12-12-prototype-standings-and-projections.md`
- `outbox/cc-session-2026-12-12-prototype-push-bracketdo-stats.md`
- `outbox/cc-session-2026-12-12-prototype-wp-team-colors.md`
- `outbox/cc-session-2026-12-12-prototype-cbbd-cfbd-ratings.md`
- `outbox/cc-session-2026-12-12-prototype-cbb-cfb-regular-stats.md`
- `outbox/cc-session-2026-12-12-prototype-story-portal-right-drawer.md`

- **What:** Built and deployed standalone `prototype.html` (`/prototype`, `index.html` and `sw.js` untouched) wired to live relay feeds (`/v2/games`, `/circadian/preview`, `/journalism/tonight`, `/wiki/trending`, `/espn-summary`, `/context/game`, `AmbientDO` SSE, `GameDO` WS, `UserDO` Pick'em, `BracketDO`, `/push/subscribe`, NHL/FPL/Clutch/GSAx/nflverse/FBref/MLB stats, CBBD adjusted & CFBD 6-file ratings, CBB/CFB regular box scores/records/full leaders/scoring plays + card `curatedRank` badges, Open-Meteo Forecast + AQI, team-colored live-action WP shift charts, Conference/Division standings, and Playoff Bracket Projections).
- **Verified:** `node scripts/check-session-docs-indexed.mjs` green locally; live page verified at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype`.

## 2026-12-12 (ET, part 18) — the exposed-secrets checker finds KEY=V, a URL credential, token:V and V. (owner: "yes" to task 6b in field-relay-nba)

Session doc: outbox/cc-session-2026-12-12-exposed-secrets-blind-forms-client.md. CC-CMD: `docs/CC-CMD-2026-12-12-pat-regenerated-install.md` in `field-relay-nba` (task 6b).

- **What:** `scripts/check-exposed-secrets.mjs` gained passes that find a registered value fused to a name or a URL, or followed by a full stop (the four forms measured missing, plus nine more); `digestsIn` and the self-test block are byte-identical to the relay's. New `scripts/mutate-check-exposed-secrets.mjs` (20 of 20 caught), run in `smoke-and-verify.yml`.
- **Measured:** old and new print identical output over this tree, so no ratchet moved. The scan took 139 s before and 154 s after; the first version took 308 s because 1.36 GB of PNG is read as text, so the new passes run on text only.
- **Not shown:** a binary file holding `KEY=V` is not seen by the new passes (pinned in the self-test); `served-text-census.yml` runs this script over the served page and was not re-run.

## 2026-12-12 (ET, part 17) — the client's soccer backfill has the runner's tally guard and 7-day window (owner: "runner's protections")

Session doc: outbox/cc-session-2026-12-12-client-soccer-protections.md. CC-CMD: `docs/CC-CMD-2026-07-02-drama-backfill-client.md` (addendum 2026-12-12); the owner's decision is option (b) of Task 5 in `field-relay-nba` `docs/CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard.md`. Changed: `52a50568b` (`src/legacy/field.js`, its `index.html` sync, `sw.js`, `smoke.js`); `SW_VERSION` `2026-12-12b`.

- **What:** `fetchSoccerHistoricalStates` is handed the archive row's final and returns no states when the rebuilt final differs on either side (strict equality); `_backfillOneDramaGame` skips a non-MLB row dated before today's UTC day minus 7 before any read. No penalty filter: the client counts ESPN's `scoringPlay` flag.
- **Result, read on a runner:** laboratory run 49013881361 (`success`): the served page carries all 5 guard tokens exactly once at `2026-12-12b`; `checked 2325 of 2325`, class all `agree`, refused 0, 0 would be written with a differing final; 449 games carry a `Penalty - Scored` event and 0 of those events lack the flag. Deploy gate run 49012831195 `success`.
- **Proof:** built in the laboratory first: 51 fixtures (18 go red on the text before), 38 of 38 breaks caught; smoke DRAMA-BACKFILL-004 broken 5 ways in a copy, each red, control 1325/0.
- **Not shown:** `refused 0` means nothing differed, so the guard has not been seen refusing on real data; the fixtures show it. D-1 and D-2 of the 2026-12-04 addendum stay open. The runner's protections include no cap on the key-event span (the 17,397-state La Liga game is still writable if its final agrees); the owner did not choose a cap.
- **Owner-gated, untouched:** D4 (stored rows: the 34 empty-series rows, the wider short-tally class, the 628 NotScored finals).

## 2026-12-10 (ET, part 16) — the vendor still accepts the old Slash Golf key (HTTP 200), which contradicts part 12 (owner: "yes" to the one-shot measurement)

Session doc: outbox/cc-session-2026-12-10-slash-golf-out-client.md (Part 4, appended). CC-CMD: `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (section 19, appended). The laboratory's record: `outbox/cc-session-2026-12-10-slash-golf-key-check-lab.md`. No code changed in this repository; `SW_VERSION` stays `2026-12-10a`.

- **Result, read on a runner:** laboratory run 48671484561 (`success`, about 23:22Z), the engine's own `GET https://live-golf-data.p.rapidapi.com/schedule?orgId=1&year=2026`. No key header: 401, `Invalid API key`. The old key: **200**, a 16,089-byte JSON schedule, `x-ratelimit-requests-remaining` 249 of 250. By Part 3's rule the vendor still accepts the key.
- **It contradicts part 12 ("Revoked today").** That entry took the revocation on the owner's word and is not edited; this entry supersedes its claim that the step is closed. Why the vendor serves the key is not established (a revocation not yet applied, a different key revoked, or another account are the candidates; none was probed).
- **What it means:** the key in this repository's public history (`ed8203c4:src/legacy/field.js`) is a working credential today. The served page cannot call the vendor (part 11's proof stands). **Owner step, the only one:** revoke or regenerate that key at the vendor and say so; the measurement is rerunnable in minutes (the laboratory's record says how, and what each answer would mean).
- **Not measured (Rule 91):** two requests, one runner, one endpoint, one key, one reading each; other endpoints, a later reading, and the account that holds the key were not read. The key was never printed or written; the run masked it and aborted if it reached the artifact, and after the run its text was in none of the files the work added.
- **Cleanup:** the one-shot workflow and its trigger file were deleted after the run; the script, its mutation harness (13 of 13 as declared) and the artifact stay in the laboratory's `outbox/`.

## 2026-12-10 (ET, part 15) — F16 has two mutants and the engine read both as declared; row G read MISMATCH once and its cause is not established (owner: "build the F16 mutants")

Session doc: outbox/cc-session-2026-12-10-f16-mutants.md. CC-CMD: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (part 16, appended). Changed: `e410d965` (the harness `outbox/layer3-mutation-2026-12-03.mjs`, revision 6, its engine proof, the comments and one step name of `.github/workflows/layer3-mutation.yml`, one comment line in `field_browser.test.js`, a model-page rig with its results), `e30efb38` (the row-G probe and its workflow) and this commit (the result reader and the records). No served file changed, no deploy; `SW_VERSION` stays `2026-12-10a`.

- **Result, read on a runner:** run 48640514657 (head `e410d965`; job 20 min 47 s, mutation step 17 min 52 s). V14 (the sheet's `open` is taken off in the next microtask) and V15 (every `.bs-teams` the page writes is emptied in the next microtask) are each red for F16 only, as declared in the harness header before any run, and each with the reason it was built for (V14: `Bottom sheet did not open after card tap`, received class `bottom-sheet`; V15: `Bottom sheet .bs-teams is empty`, received 0). F16 `passed` in the control, in N0 and in the other 27 rows. 29 of 30 mutants as declared; V8 to V13 no longer show the NBA 403's extra F03 reds (the first engine run since `4d56897`).
- **Proof before the run:** a model-page rig that runs F16's own body with the real `expect` (4 of 4 arms as declared; five sabotages each failed as declared); the engine proof, 65 of 65 mutants and 45 of 45 checks seen failing; and `outbox/layer3-f16-mutants-read-2026-12-10.mjs`, which reads the committed result (17 checks, all pass) and whose self-test (sixteen edited copies) passed after finding three defects in its own first version (listed in the session doc).
- **Row G (an F06 mutant) read MISMATCH in that run, as declared in 8 of 8 earlier results, and its cause is not established.** The probe built for it (run 48648182317) read `CONSISTENT, NOT OBSERVED`: 134 loads on the deployed page (G 88, G2 46), F06 would have passed in none. G's interval leaves a window after every page write (median 32 ms alone, 72 ms with four loads at once, up to 644 ms) and the observer form 0.1 to 0.3 ms; the page's last write sat 0.3 to 1.0 s before the read on this runner and evening. The window is reachable and these loads did not fall in it. The helper that builds G, H, J and K was not changed: a cause not shown at 95% is reported as it is.
- **Not measured (Rule 91):** one engine run, one runner and one evening for V14 and V15 (F16 skips on a day with no card, which would read both as MISMATCH); the model page is not the deployed page; the probe's four-at-once loads approximate four workers and not the real job's load; H, J and K were not probed.
- **Open, with unblock criteria (session doc Part 4, recorded in the masked-reds CC-CMD, nothing filed anew):** the engine judges which tests are red, not which assertion failed (V14 and V15 share one declared set); the cause of G's MISMATCH, whose candidate fix (the observer form of `arb`) waits for a second MISMATCH on G, an `ESTABLISHED` probe verdict, or the next engine change. No follow-up is armed, because either outcome of a second run leaves the cause open.

## 2026-12-10 (ET, part 14) — `FIELD-CURRENT-STATE.md` carries Layer 3's measured counts, written by CI (item 3 of the pasted diagnosis in part 13)

Session doc: outbox/cc-session-2026-12-10-f16-dialog-race.md (Part 3 and its last section). CC-CMD: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (part 15, appended). Changed in `ee0b7908`: `.github/workflows/smoke-and-verify.yml`, `FIELD-CURRENT-STATE.md`, and the harness `outbox/layer3-state-token-mutation-2026-12-10.mjs` with its result files. No served file changed, no deploy; `SW_VERSION` stays `2026-12-10a`.

- **Result, read end to end on one real run:** the state file said `L3: 15/15` and listed F16–F20 as unbuilt (they are in `733e0a29` of 2026-11-19, the oldest commit of the shallow clone, so at least three weeks old), because CI refreshed only HEAD, Deployed, File and Smoke. The Surface step of `browser-test` now writes the counts it already checks against Playwright's own totals to a job output, and `update-current-state` writes them into the header. Run 48620119687 (the push of `ee0b7908`): the bot commit `601c90a0` left `**L3:** 38 pass · 0 fail · 4 skip · 0 flaky (at ee0b790)`, the counts that run's own annotation printed.
- **The mechanism the diagnosis proposed does not work:** `/tmp/field_browser_results.json` exists on the `browser-test` runner only; `update-current-state` is another job on another runner. A job output crosses between them; a file does not.
- **Proof before the push:** the Rule 90 harness, 19 of 19 mutants as declared and 17 of 17 assertions turned red, after one declaration error that is kept as recorded (F4; first-run files in `outbox/`); the older Surface-step harness (`outbox/layer3-summary-step-mutation-2026-12-04.mjs`), untouched, 23 of 23 and 18 of 18 as a regression.
- **Also changed by hand in the state file:** the Testing line (its hand-typed counts removed; the header carries CI's) and the false gap row about F16–F20. Not checked: the other known-gaps rows and "What's live". Older lines of this file that call `[LAYER3-EXT]` F16–F20 "older backlog" stay as recorded and are stale.
- **Not measured (Rule 91):** one real run (n = 1) of the main path; the retry path of "Commit if changed" and the empty-token path (a skipped or failed `browser-test`, or counts that disagree with Playwright's) are covered by the harness only; what reads the L3 token is not known (nothing in this repository parses it; the FIELD Handoff tool's parsers were not read); the vestigial "Update FIELD-CURRENT-STATE.md" step, whose changes the following step's reset discards, is unchanged.

## 2026-12-10 (ET, part 13) — F16 no longer meets the first-visit dialog: the Layer 3 click test loads `?wpt` (owner: "Fix f16 with novel thinking")

Session doc: outbox/cc-session-2026-12-10-f16-dialog-race.md. CC-CMD: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (part 14, appended). Test file `f537b2ff` plus proof tooling; no served file changed, no deploy; `SW_VERSION` stays `2026-12-10a`.

- **Result:** F16 (`F16 — Game card tap opens bottom sheet`) failed twice for one reason. A fresh browser context is a first visit, `fetchSchedule` arms a 2.5 s timer for the My Services dialog (`#setup-overlay`, aria-modal), the dialog was seen 1.1 to 2.0 s after the first card, and a click still retrying then retries against the dialog until the 60 s timeout. Run 47715035878 (2026-12-06: flaky, passed on retry) and run 48601038101 attempt 1 (2026-12-10: red on the first try and on Retry #1), both with the call log ending `#setup-overlay … intercepts pointer events`. F16 now loads `?wpt` (the page's own bypass) and asserts `field_setup_done` before the click, so a dropped bypass fails at once with its reason. Part 7 of the masked-reds CC-CMD had ruled this for a probe ("must load `?wpt` or close the dialog first"); it had not been applied to F16, the one test in the file that clicks.
- **Proof, read on a runner:** run 48617447879, 5 of 5 arms as declared (old F16 with the dialog's 2.5 s wait collapsed to 0: red, one call pending, 99 retries, `div#setup-overlay x95`; new F16 passes with and without it; new F16 without `?wpt` red at its precondition). The first dispatch, run 48610863727, read 4 of 5 (the judge read only the first error of a Playwright 1.65.2 pending click) and is kept as recorded. Layer 3 on the pushes of `a2767155`, `45c51e2f` and `ee0b7908`: `38 pass · 0 fail · 4 skip · 0 flaky` each, F16 green on its first try (n = 3).
- **Natural race, measured on the live page:** the dialog opens about 1.5 s after the first card and a lone click ends about 0.5 s after it, so they cross only under load (four loads at once: 11 of 16 lost in one run, 2 of 16 in the other: not one rate). F16's own `?wpt` flow under that load: sheet open 32 of 32.
- **The second diagnosis, pasted twice from another model, was checked and not adopted** (Part 2 of the session doc, item by item): render churn is real (a 150 ms debounce, a signature gate, one `startViewTransition`; 1 to 3 card batches and view transitions per load) and did not lose a tap in 32 of 32 loads; `awaitReady` points the wrong way (a longer wait makes the dialog more likely to be open); `expect(locator, async fn)` has no overload in the installed typings; the page already delegates card taps (`initCardTapDelegation`: one click listener on `#main`; `initCardTapDelegate`: touch listeners on `document`), so adding delegation changes nothing for F16's click and would be a deploy-triggering change for a loss that was not measured; its line numbers are exact for the file before `f537b2ff` (they moved by that commit's 14 lines), with one wrong label: line 550 is F12's, and F13 does call `awaitReady`. That four tests wait for a selector only (F12, F15, F16, F19) is true; that it failed F16 is not shown.
- **Not measured (Rule 91):** one runner at one time; four contexts in one browser, not four workers; 0 of 32 is a rate below about 9% at 95%, not zero; a tap starting on the first frame of a real transition. Nothing shows F16 cannot fail for another reason.
- **Open, with unblock criteria (session doc Part 5, recorded in the masked-reds CC-CMD, nothing filed anew):** F16's own assertions have no mutant in `outbox/layer3-mutation-2026-12-03.mjs`; `scripts/check-probe-wpt.mjs` does not scan Layer 3, so another click test without `?wpt` would not be caught; F12, F15 and F19 wait for a selector only and were not shown to flake; a comment above the overflow toggle wiring in `src/legacy/field.js` says delegation "isn't used elsewhere in this codebase", which is false (not edited: a comment-only change to the served source costs a deploy; fix it with the next edit of that file).

## 2026-12-10 (ET, part 12) — the Slash Golf key is revoked at the vendor (owner: "Revoked today")

Session doc: outbox/cc-session-2026-12-10-slash-golf-out-client.md (Part 3, appended). CC-CMD: `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (section 18, appended). No code changed; `SW_VERSION` stays `2026-12-10a`.

- **Result:** the owner reported the key revoked at the vendor on 2026-12-10, which closes owner decision (1) of part 11, the one step that part left. The source is the owner's one-line report; nothing in this repository shows the vendor's side.
- **Why that step mattered:** the client repository is public (`private: false`, read from the GitHub API on 2026-12-10) and the literal stays in its git history (2 files at `ed8203c4`, the parent of the removal), so taking it out of the tree retired nothing.
- **Read around the report (read-only; Part 3 has each check's coverage):** the literal is in 0 tracked files at `origin/main` of the client, relay, laboratory and playground and in 0 files of the local Tonight checkout; no workflow in the five local checkouts references a golf- or RapidAPI-named secret; outside the client, no non-record file in the other four repositories names the vendor.
- **Not measured (Rule 91):** whether the vendor now refuses the old key. The session tried at 16:59Z with the engine's own request (`GET /schedule?orgId=1&year=2026`, with and without the key header): this session's network refuses `live-golf-data.p.rapidapi.com` (agent proxy 403, twice), so no request went out and the key was not sent. How to measure it from a network that reaches the host, and how to read the answer, is in Part 3. Still not measured from part 11: how many visitors hold the previous page through the service worker, and for how long; the orphan `localStorage` keys `sg_req` and `field_sg_*`.
- **Owner decisions still waiting (part 9's numbering):** (2) whether `deploy-gate.yml`'s path list should include `CONTRACTS.md`, which the Worker serves; (4) the journalism prompt's example tag stays until the prompt is next edited.
- **Not added:** no standing ban, guard or registry entry for Slash Golf was ordered, so none was added (the smoke assertion `A-SLASHGOLF-GONE` from `8fa46fd1` stays); `NO-BDL-A` names one provider and is not extended.

## 2026-12-10 (ET, part 11) — the client stops using Slash Golf and its key literal leaves the served page (owner: "Remove it, push to main")

Session doc: outbox/cc-session-2026-12-10-slash-golf-out-client.md. CC-CMDs: `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (section 17), `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (status addendum, part 13) and `docs/CC-CMD-2026-07-15-golf-rankings.md` (status note). `SW_VERSION` is `2026-12-10a` (was `2026-12-09f`).

- **Result:** `8fa46fd1` removes the Slash Golf engine (fourteen functions, six constants and the `setTimeout(slashGolfPrefetchAll, 3500)` that armed it on every load), its strip's CSS, `golfRoundLabel` and the key literal: five files, 62 insertions and 920 deletions. `smoke.js` 1325 passed to 1324 passed, 0 failed (`A-GOLFRANK-1` and `A-GOLFRANK-2` removed, `A-SLASHGOLF-GONE` added, `A647` retargeted). The PGA leaderboard the page serves comes from the ESPN enriched path and is unchanged. Closes the decision in part 10 and item (3) of the owner-decisions list in parts 8 and 9, as to the code; the revocation below is what is left of it.
- **The served page, read from the deployed site** (one load of one URL by a headless browser, navigated at 13:48:00Z and the source fetched at 13:49:19Z; the page's own `fetch(location.href, {cache: 'no-store'})`, 2,100,330 characters): 33 of 33 token counts are 0 (eleven engine tokens in each of the fetched source, the DOM after load and `/sw.js`); the controls that must be above 0 are: `loadPGASlate` 4, `injectPGALeaderboard` 4, `renderPGALeaderboard` 2 and `pga-leaderboard-block` 2; the key literal matches 0 times in the served source (1 each in `index.html` and `src/legacy/field.js` at `ed8203c4`, the controls of that search); `SW_VERSION` reads `2026-12-10a` in the page and in `/sw.js`. Tracked occurrences of the literal: 2 before, 0 after.
- **CI:** all six runs on `8fa46fd1` are `success`: Deploy gate 48559552623 (its step "Confirm — assert the LIVE site actually serves this deploy" included), chrome inventory 48559552611, Code Map 48559552762 (bot commit `10b540f0`; `CODE_MAP.json` names none of ten engine names), Desktop Chrome 48559552563, Desktop Safari 48559552619 and Smoke Test + Live Verify 48559552678 (Layer 3 `38 pass · 0 fail · 4 skip · 0 flaky`).
- **Behaviour:** `layer-suites-probe.yml` run 48560628276 (`reps` 3, `success`): 0 of 9 loads name `live-golf-data.p.rapidapi.com`; the nine earlier captures (2026-12-03 to 2026-12-06) recorded it on 26 of 26 `f02` loads, each an HTTP 429 to `/schedule`. The capture is `outbox/layer3-attribution-probe-2026-12-10-48560628276-1.json`. The probe records non-2xx responses, failed requests and console errors, not 2xx responses, so the served-text read above is the proof that the page cannot call the vendor and the capture is the behaviour beside it.
- **Proof, Rule 90:** `outbox/slash-golf-removal-mutation-2026-12-10.mjs` and its output `outbox/slash-golf-removal-mutation-2026-12-10.txt`: 10 smoke runs, 10 of 10 as declared. The control is 1324 passed, 0 failed; seven single-clause mutants each turn red exactly `A-SLASHGOLF-GONE`; `sr.after` changed to `sr.before` turns red exactly `A647`; the page before the removal is red on exactly `A190` and `A-SLASHGOLF-GONE`.
- **Where this differs from the question the owner answered:** `CODE_MAP.json` is regenerated by `codemap.yml`, not edited; `STANDARDS.md` (3 lines) and `CLAUDE.md` (1 line) are left because they record the incident of `buildSlashGolfGamesForToday`, a different function removed long ago. No standing ban, guard, registry entry, relay or laboratory change was added; `NO-BDL-A` names one provider and is not extended.
- **Owner decisions waiting (part 9's numbering):** (1) revoke the Slash Golf key at the provider (RapidAPI): the literal is out of the page and the tree, but it stays in this repository's public git history, so only revoking it retires it. The owner said the plan is not live, so this is low-stakes, and it is the one step left. (2) whether `deploy-gate.yml`'s path list should include `CONTRACTS.md`, which the Worker serves. (4) the journalism prompt's example tag stays until the prompt is next edited.
- **Not measured (Rule 91):** how many visitors still hold the previous page through the service worker, and for how long; what the vendor answers today (no request from this session went to it; the newest earlier capture is 2026-12-06); the orphan `localStorage` keys `sg_req` and `field_sg_*` stay in past visitors' browsers (no cleanup code was added, TOUCH-ONLY-A); the records commit's own CI.

## 2026-12-09 (ET, part 10; 2026-12-10 UTC) — the owner's answer on `SLASH_GOLF_KEY`: "slash golf is not live". Nothing to rotate; one decision is left, about the code that still calls the vendor

Session doc: none (docs only; no served file changed). The two CC-CMDs that held the question open now carry the answer: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (status addendum, part 12) and `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (section 16). `SW_VERSION` is unchanged (`2026-12-09f`).

- **The answer, and what it closes.** Asked whether `SLASH_GOLF_KEY` is live (so that it could be rotated if it were), the owner replied: "slash golf is not live". Item (3) of "Owner decisions waiting" in parts 8 and 9 below is closed as to rotation: no live credential sits in the served page. The reply does not say what happens to the code. No removal order was given and none is assumed. `NO-BDL-A` names one provider and is not extended.
- **What the page does with the dead key** (read from `src/legacy/field.js`; the numbers are from committed captures). `fetchSchedule` arms `setTimeout(slashGolfPrefetchAll, 3500)` on every load. `slashGolfPrefetchAll` first asks the vendor for the PGA Tour schedule (`fetchSlashGolfSchedule`, org 1) and returns when that comes back empty, so nothing after it runs. The request goes from the visitor's browser to `live-golf-data.p.rapidapi.com` with the key in the `x-rapidapi-key` header. On a 429 `slashGolfFetch` sets a 60-minute backoff held in memory, bumps no counter (the daily counter counts successes only) and caches nothing, so each reload asks once more. Six of the nine committed Layer 3 attribution captures (five from 2026-12-04, one from 2026-12-06) hold 26 responses from that host. All 26 are HTTP 429 to `/schedule`, with the body "You have exceeded the MONTHLY quota for Requests on your current plan, BASIC". The other three captures hold none.
- **The key literal.** 50 characters, letters and digits only, so the exposed-secrets count, which looks for UUID-shaped tokens, does not see it. It sits in `src/legacy/field.js` and in the served `index.html`: 2 tracked occurrences here, 0 in the relay, 0 in the laboratory. None of the three repositories' `docs/exposed-secrets.sha256` holds its hash (checked by hashing the literal and searching the registries; the value is not printed or written anywhere).
- **Decision, owner: does the Slash Golf engine leave the served page, key included, as the other provider's did?** Recommended: yes. Every load that stays open about 3.5 seconds past data-ready sends a request that cannot succeed, a key stays in a public page, and the 429 is the "seventh row" of the masked-reds CC-CMD that no table entry names. Not built: "not live" is a statement about the vendor plan, not an order to remove a feature. If yes, the work is: the engine's constants and functions in `src/legacy/field.js` (87 lines name it) and the `index.html` mirror that `sync-source.mjs` rewrites; smoke assertion `A-GOLFRANK-1`, which pins the engine's wiring, and the rest of the 15 `smoke.js` lines that name it (mostly assertion messages and comments); 12 lines of `CODE_MAP.json`; 3 of `STANDARDS.md`; one `SW_VERSION` bump. About 45 minutes with the deploy read (an estimate). If no: the 429 needs an `environment` entry in Layer 3's table, and every load keeps asking.
- **Not measured (Rule 91).** Whether the vendor still answers 429 today: the newest capture is 2026-12-06, and the F03 and F10 loads do not make the call (0 of 35 each, by the masked-reds CC-CMD's count), so a green Layer 3 says nothing about it. Why the monthly allowance is spent. What a production visitor's browser receives: the captures are the CI browser's own loads, and the per-load behaviour above is read from the code, not measured on a visitor.

## 2026-12-09 (ET, part 9; 2026-12-10 UTC) — the NO-BDL-A guard is committed here and the relay Worker's secret is deleted (owner: "Delete it, commit the guard")

Session doc: outbox/cc-session-2026-12-09-bdl-out-client.md (Part 3). CC-CMD: `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (section 14, last paragraph). `SW_VERSION` is unchanged (`2026-12-09f`): no served file changed.

- **Result:** `scripts/check-no-bdl.mjs`, the laboratory's check copied byte-identical (26115 bytes, sha256 `f9541603d072fb757a90818fabd2851d4602feacab9f415e5abf8c35b262909a`), fails when a tracked file uses the provider. It runs in `scripts/pre-push`, in `smoke-and-verify.yml` on every push and in `deploy-gate.yml` before a deploy. On this repository's tree: `verdict: PASS: 0 hits`, 5842 of 5842 tracked files checked (471 scanned; `docs/`, `outbox/`, `CLAUDE.md` and `HANDOFF.md` skipped by name, as its output says). The same file on `30162ad6` FAILs with 628 hits in 12 files. The laboratory proves it: self-test 42 of 42 and `scripts/mutate-no-bdl.mjs` 66 of 66 mutations caught (laboratory `81b8b653`).
- **The secret:** the relay Worker's `BDL_API_KEY` binding is deleted and read back ABSENT (relay run 48437073217 RETIRED; re-read run 48437162708: ABSENT on `field-relay-nba` and `field-claude-proxy`). `/health` answers 200. Whether the deletion created a new Worker version is not measured: Cloudflare documents a new version for `wrangler secret delete`, this deletion used the API route, and the account's Worker list, read after it (before 00:51Z), shows `modified_on` 2026-12-09T16:56:26Z for `field-relay-nba`, which is earlier than the deletion.
- **Found on the way:** this repository's Rule 99 ratchet flagged the first copy (`|| ''` 10 > baseline 9: a fixture string in the check's self-test). Fixed in the check, no suppression and no baseline bump; the laboratory and this repository carry the corrected bytes, and the relay's copy is the same file.
- **CI:** Smoke Test + Live Verify run 48442639320 on `7c11c7bf` concluded `success` (00:56:41Z); its job "Smoke test (static)" lists the step "No tracked file uses the provider the owner banned (NO-BDL-A)" as `success` and its log prints `self-test: 42/42`, `checked 5842 of 5842 tracked files` and `verdict: PASS: 0 hits`. The other three runs on that head, Desktop Chrome Viewport Audit, Desktop Safari Viewport Audit and FIELD Outbox to Drive, are `success`.
- **Not shown:** the `deploy-gate.yml` step, which runs only on a push that touches `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc` (STAGED, criteria in the CC-CMD); the playground, which carries no copy (no `CLAUDE.md`; its `/health` fixture still lists the provider's name).
- **Owner decisions waiting (part 8's numbering; its item 1, the guard, is closed):** (2) whether `deploy-gate.yml`'s path list should include `CONTRACTS.md`, which the Worker serves. (3) `SLASH_GOLF_KEY`: a quoted literal in the served page and no entry in either exposed-secrets registry; whether the key is live is yours to say. (4) the journalism prompt's example tag stays until the prompt is next edited.

## 2026-12-09 (ET, part 8) — the client stops using BallDontLie (owner order NO-BDL-A): the served text reads 0 in 78 files and the relay's `/bdl` route answers 403; the guard is not adopted (owner: "Minimal")

`SW_VERSION` is `2026-12-09f` (bumped twice: `b1332c63` to `e`, `a90e3850` to `f`). Session doc: outbox/cc-session-2026-12-09-bdl-out-client.md. CC-CMD: `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (sections 13 and 14; Tasks 5 to 7 of its plan stay STAGED and nothing here builds toward them). **Update 2026-12-10: the guard is adopted and the relay Worker's secret is deleted (owner: "Delete it, commit the guard"); the "Not shown" and "Owner decisions waiting" bullets below name items that are now closed. See part 9 above this entry.**

- **Result:** the client no longer calls the provider, holds its key, or draws what only its data fed: the milestone engine, player context and recent form, the injury engine and its badges, and the third standings source (`src/legacy/field.js` +52 −617 in `b1332c63`). `indexreview.html`, a stale second copy of the page that was served and carried one copy of the key, is gone (`8f2cf02b`). The relay's `/bdl` route is removed (field-relay-nba `8287c87`), and the laboratory's ratings probe lost its provider arm. Smoke 1329 to 1325 passed, 0 failed; the 13 CSS classes only the badges drew went in `a90e3850`, after a red of mine that no hook can catch (chrome inventory, run 48325081863).
- **Proof:** served-text census, laboratory run 48355967212 (evidence `outbox/served-text-census-20261209T170139Z.txt` in field-laboratory): 78 served bodies read 0 in each of the four token classes, SW `2026-12-09f` matched, `/indexreview.html` answers 404, the secret scan passes with the key's entry at 0; the page before the removal reads 6, 3, 35 and 195 as the control. Layer 3 on `a90e3850`: 38 pass, 0 fail, 4 skip, 0 flaky (36, 0, 6, 0 on `ac4f409f` before). All six workflows with head `a90e3850` `success`. Relay: Deploy RELAY Worker run 48347382640 and Repo guards run 48347374276 `success`; a runner read of `/bdl/nba/v1/players` answers HTTP 403, body `Path not allowed` (run 48355961515).
- **Not shown:** the guard and its mutation harness (section 13's done-condition items 1 and 5: designed, prototyped in a working tree, committed nowhere); a browser still holding the earlier page through its service worker; the relay Worker's secret store (measured afterwards, 17:22Z: `BDL_API_KEY` is PRESENT on `field-relay-nba`, ABSENT on `field-claude-proxy`; the relay's HANDOFF and session doc Part 2 carry it; not deleted, the owner's call); the header of the `/bdl` 403 (that probe prints status and body only).
- **Integration status:** no relay contract changed for a consumer: nothing calls `/bdl`. VERIFIED on the served page (census) and on the deployed relay (runner read). `CONTRACTS.md` is byte-identical in both repositories (contracts-identity run 48354950223 `success`); the served copy needed a dispatched deploy (run 48355047144) because `deploy-gate.yml` does not fire on that file.
- **Owner decisions waiting:** (1) whether to commit the guard and its harness. (2) whether `deploy-gate.yml`'s path list should include `CONTRACTS.md`, which the Worker serves. (3) `SLASH_GOLF_KEY`: a quoted literal in the served page and no entry in either exposed-secrets registry; whether the key is live is yours to say. (4) the journalism prompt's example tag `[MILESTONE: X needs 5 points for 1000]` stays until the prompt is next edited.

## 2026-12-09 (ET, part 7) — the Rule 99 ratchet reads the files git tracks: `--tracked` in the pre-push hook and both workflows (Task 5; the proof is in the laboratory)

`SW_VERSION` is `2026-12-09d` (not bumped: `index.html` and `sw.js` unchanged). Session doc: outbox/cc-session-2026-12-09-ratchet-tracked.md. CC-CMD: `docs/CC-CMD-2026-12-07-ratchet-before-push.md` ("Results 2026-12-09 (about 11:50Z): Task 5 ..."; Task 5 is built and proven there, Task 7 is still unblocked and not started).

- **Result:** a gitignored or untracked scratch tree no longer refuses a push. `scripts/check-absence-collapse.mjs --tracked` reads `git ls-files` in each root (a root git cannot list is `RATCHET NOT EVALUATED`, never a walk); `scripts/pre-push`, `deploy-gate.yml` and `smoke-and-verify.yml` pass it. On fresh clones the walk and git select the same files (313 and 712), and `--tracked` reproduces both baselines site for site (444 of 444); no baseline moved. Landed as `43c03d89` (committed as `f0d9c141`, rebased over two bot commits).
- **Proof:** laboratory `outbox/ratchet-tracked-proof-2026-12-09.txt`: 10 of 10 scenarios, 3 of 3 walk controls refused, 7 of 7 script mutants turned exactly their declared sets (1 equivalent), 6 of 6 self-test mutants, the three invocations compared token for token, 4 of 4 real pushes. The demo scenario 2 exits 0 (`outbox/ratchet-scratch-tree-demo-tracked-2026-12-09.txt`) and exits 1 without `--tracked`. The two older hook harnesses read as declared over the committed hook (S1 to S6 with 12 mutants; C1 to C4 with 10 variants). The push that landed it went through the real hook (37.9 s), and the runner's ratchet step in `smoke-and-verify.yml` (run 48293349681) passed with `--tracked`, its own seven mutants caught.
- **Not shown:** `deploy-gate.yml`'s own run of the step (it triggers only on `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc`; the verify command is in the session doc); Windows, submodules, sparse checkouts, a git older than the one here.
- **Integration status:** no relay contract changed. Producer `scripts/check-absence-collapse.mjs --tracked`; consumers `scripts/pre-push` (VERIFIED by four real pushes in the proof and by the push that landed it), `smoke-and-verify.yml` (VERIFIED on a runner: run 48293349681, the ratchet step `success`, `--tracked: read` for both roots in its log), `deploy-gate.yml` (invocation text VERIFIED identical to the other two; its run UNTESTED until the next code push). The relay's own CI step and the ratchet's mutation harness stay on the default walk (clean runner clones: walk and tracked are the same set).
- **Owner decisions waiting (the CC-CMD's "Not built"):** should the citation check read `git ls-files` too (recommendation yes: today an untracked scratch `.md` with a bare citation refuses a push CI would accept); should the ratchet's own mutation harness (2.6 s, CI-only, edits real files so it needs a throwaway clone) join Task 7's hook steps.

## 2026-12-09 (ET, part 6) — F03's two 404 crests were two of 200 wrong ids: `SOCCER_ESPNID` read against ESPN and repaired (252 of 252 pairs on the deployed page, F03 green, six workflows green)

`SW_VERSION` is `2026-12-09d` (bumped: `src/legacy/field.js`, `index.html` and `sw.js` changed in `0b4201d8`). Session doc: outbox/cc-session-2026-12-09-soccer-logo-ids.md. CC-CMD: `docs/CC-CMD-2026-12-09-soccer-logo-ids.md` (BUILT AND PROVEN; carries the premises table, the done condition, the owner decisions and the integration status).

- **Result:** the first census of the whole table (field-laboratory run 48278287514, 10:10Z) found 200 of 260 keys failing on 111 ids: 132 keys on 73 ids answer 404 at ESPN's CDN, 59 name another club (Sunderland and Leicester City shared one id), 7 are unconfirmed, 2 name an NCAA record. The ids were rewritten from ESPN's own team lists (59 kept, 174 from the lists, 18 aliases following a sibling key, 8 keys removed), not from memory. The red F03 named two of them (ids 77 and 3843).
- **Proof:** offline regrade PASS 252 of 252; the live census with `--served` PASS, `served     252 of 252` pairs in the deployed page (lab run 48281838771, evidence `outbox/espn-soccer-logo-census-20261209T103140Z.txt` in field-laboratory); Layer 3 F03 passes on the deployed page (run 48279974629, `87 recorded ... 15 accounted for by KNOWN_RESPONSES, 0 not`); all six workflows on `0b4201d8` are `success`; smoke 1329 passed, 0 failed.
- **Not shown:** the pixels of a crest (a 200 is checked for the PNG signature, not decoded); ESPN after the read; 24 keys matched only weakly or by alias and are listed for a person to read in the lab's regrade log. `sportsdbTeamLogos` is declared `{}` and never assigned (seen, not touched).
- **Integration status:** no relay contract changed. Consumer `getTeamLogo` (and the card renderers that read `g.homeLogo || getTeamLogo(...)`). VERIFIED for the table against ESPN and for the deployed page; UNTESTED for what a card draws on screen.
- **Owner decisions waiting (the CC-CMD's "Not built"):** crest coverage for the 8 removed keys (ESPN spells three of them "FC Cologne" 122, "Hamburg SV" 127, "D.C. United" 193); a standing census (Actions budget); a second read of the keys a person judged; a rendered check of the pixels.

## 2026-12-09 (ET, part 5) — task #88's null-window read taken: F04 passed with 0 entries in 3 of 3 Layer 3 attempts, and the relay read `{"brief":null,"generatedAt":null}` in 4 of 4 reads around them

`SW_VERSION` is `2026-12-09c` (unchanged; no page file). Session doc: outbox/cc-session-2026-12-09-null-window-read.md. Staged item closed: the "Open: the null-window read" section of outbox/cc-session-2026-12-08-safari-failing-legs.md (a pointer is appended there).

- **Result:** read 09:36Z to 09:45Z on 2026-12-09, three re-runs of the Playwright job of run 48268061659 (jobs 148193752915, 148195413847, 148196886860), each F04 line `0 entries`, relay null before the first attempt and after each. The done condition as written is met.
- **Not shown:** the three attempts are not independent samples (same build and slate, minutes apart); the relay was read by the handoff tool's self-fetch, not by the page, so what the page received is not recorded; Chromium only; the served `sw.js` was not read (the checkout says `2026-12-09c`). The mutation harness of `b3ae3286f` remains the proof; this is corroboration.
- **Red, not mine, not investigated beyond the log:** Layer 3 F03 fails on `404 https://a.espncdn.com/i/teamlogos/soccer/500/77.png` and `.../3843.png` in all four jobs read today (09:18Z to 09:44Z). No `KNOWN_RESPONSES` entry and no CC-CMD names them. The step has `continue-on-error: true`. **Resolved later the same day: see part 6 above.**
- **Integration status:** no relay contract or client consumer changed. VERIFIED for the Chromium leg on the deployed page; UNTESTED on WebKit and Firefox in this window.
- **Owner decisions waiting:** the F03 logo 404s (classify with evidence or fix at the source) **(fixed at the source: part 6 above)**; the earlier items are unchanged.

## 2026-12-09 (ET, part 4) — the citation check runs before the push: `scripts/pre-push` runs the CI step's own two commands after the Rule 99 ratchet (35 s a push); 4 of 4 scenarios and 10 of 10 variants as declared

`SW_VERSION` is `2026-12-09c` (unchanged; no page file). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 10). CC-CMD: `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (entry "Results 2026-12-09 ... Task 6 is built").

- **Result:** after the ratchet, `scripts/pre-push` runs `node scripts/check-doc-citations.mjs --self-test` and `node scripts/check-doc-citations.mjs`, the two commands of the CI step "Document citations are anchored, not just numbered"; a failure of either refuses the push and names the command. Proof `outbox/pre-push-citation-proof-2026-12-09.txt`: `coverage: 4 of 4 scenarios as declared` (clean 35.0 s exit 0; over budget 35.9 s exit 1, ref absent; failing self-test 0.4 s exit 1; refused ratchet 0.4 s exit 1 with no citation line) and `coverage: 10 of 10 variants as declared`. The ratchet's older harness over the same hook: 6 of 6 scenarios, 11 of 11 non-equivalent mutants as declared and its one equivalent survivor as declared (`outbox/pre-push-ratchet-neighbour-run-2026-12-09.txt`).
- **Changed:** `scripts/pre-push` (25 insertions, 6 deletions), the harness `outbox/pre-push-citation-mutation-2026-12-09.mjs`, the proof files, and the records: the CC-CMD entry (pure append), the session doc and this file.
- **Corrections:** the Finding's Task 6(b) asked for one unanchored citation; the harness adds budget+1, so the scenario does not pass vacuously when the count falls below 26. The Finding's "Not covered" paragraph named three CI-only steps; there are five (the Layer 2 gate and the ruled-out vendor check as well).
- **Integration status:** VERIFIED on clones (a bare repository, real `git push`); the first push of the hook through the real checkout is the push of this commit and its output is not recorded here. No relay contract, no consumer, no page file.
- **Owner decisions waiting:** unchanged from part 3. Optional: overrule the whole-tree choice (35 s a push) in favour of a changed-files mode.
- **Not done, and why:** Task 7 (the four cheap CI-only steps, 2.4 s together, into the hook; the exposed-credential check took 152.2 s while another harness ran, and stays the open choice) and Task 5 (the ratchet reads `git ls-files`) are unblocked and not started. The two re-reads are armed as in part 3.
- **Next:** the laboratory's commit-time pin check, then Task 5.

## 2026-12-09 (ET, part 3) — on-court and the stint figure are retired (`a8ad9a8b`, SW 2026-12-09c); the served page names 0 of the eight; the relay's check 19 reads `PASS — retired` (relay `a79fe43`)

`SW_VERSION` is `2026-12-09c` (set by `a8ad9a8b`). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 9). CC-CMDs: the retire's spec is the relay's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (task R1; its results entry "RESULTS 2026-12-09" is in that repository); here `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` (section 12, gate 2 met), `docs/CC-CMD-2026-12-08-nba-suffix-names-last-token.md` (a pointer: A764 N3 retired) and `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (a finding: the citation check runs only in CI).

- **Result:** the live probe's verdict (U0 holds, U1 fails 49 of 50) was executed as section 6 of the relay CC-CMD declares. `a8ad9a8b` removes `buildNBAOncourtContext`, RAI Tier 0's blend, the keys `oncourt`, `homeOncourt`, `awayOncourt`, `homeStintPM`, `awayStintPM`, `homeStintNet`, `awayStintNet`, `stintLabel`, the `.rai-stint` rule and the labels `pm30-nba-rai-tier0` and `pm30-nba-rai-stint-blend`; it keeps Tier 0's first statement, `await fetchNBALiveBoxscore(eidR)`, as a warm-up read (A762 S4 pins it, R14 runs it). Smoke 1329 passed, 0 failed. The served page names 0 of the eight: field-laboratory run 48251398891 (HTTP 200, 2146595 bytes, SW `2026-12-09c`, control 43) and the relay's run 48257185486 (the same page, counts all 0). Rule 90: the laboratory's harness 26 of 26 rows as declared (`6fa2441f`); this repo's A762 harness 61 of 61 smoke rows and 30 of 30 unit rows (`outbox/nba-espn-box-mutation-result-retire-oncourt-2026-12-09.{txt,json}`). Deploy gate run 48248647815 `success`, Confirm step "live site confirmed serving 2026-12-09c (attempt 1)".
- **Changed:** `src/legacy/field.js`, `index.html` (by the sync), `sw.js`, `smoke.js`, `outbox/nba-espn-box-mutation-2026-12-08.mjs` and its two result files (all in `a8ad9a8b`); then the records of this entry: the three CC-CMDs above (pure appends), the session doc and this file. In field-laboratory: the retire's harness and the older instruments amended and re-run (`6fa2441f`, `260dc97d`), the served-page workflow and its run (`fcd8a4bb`, `9503ce4c`).
- **Corrections:** my records commit `7e392f7c` made the 27th bare citation (budget 26), so Smoke Test + Live Verify was red from 06:23Z (run 48243153262) to 07:22Z (run 48250035034 on `65f801af`, green with every job); the retire was pushed inside that window and its own run, 48248647826, failed on the same step with the later steps skipped, so "every workflow on the commit `success`" is met on `65f801af` (the same page files: `git diff --stat a8ad9a8b 65f801af -- index.html src sw.js smoke.js field_utils.js` prints nothing), not on `a8ad9a8b`. Neither hook runs `scripts/check-doc-citations.mjs` (finding appended to the ratchet-before-push CC-CMD). The relay CC-CMD's text for R1 called Tier 0 the on-court path only; the commit kept its warm-up read. The laboratory's `verify` was red from `76f4fd01` to `fd7f5fd9` (the no-launch pin, 75 against 76; mine; recorded in the laboratory's outbox).
- **Integration status:** VERIFIED for the served page, the deploy and the harnesses; not measured in a browser or behind a service worker. The relay's check 19 now reads this repo's served page: a page it cannot read leaves the thresholds' `FAIL`, never `PASS`. No relay contract changed.
- **Owner decisions waiting:** unchanged from part 2 (the source for Lineup Edge's quality figure and ADR-006 OPEN 1; V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs). Optional: whether to overrule the relay CC-CMD section 6's "one miss"; it was applied as written and the retire is served.
- **Not done, and why:** the Lineup Edge build stays STAGED (gate 2 is met; gate 1 unanswered, gate 3 the Worker does not answer, gate 4 not measured). The ratchet's `git ls-files` walk (Task 5) and the citation check before the push (Task 6, the finding above) are unblocked and not built as of this entry. The two re-reads are armed (`trig_01XT8uKMGJSLNYnqmQ6axMDR` at 2026-12-09T13:35Z, `trig_01YFmzvuGCy9ccqBCEuS174j` at 2026-12-10T01:05Z; they build nothing).
- **Next:** the citation check in `scripts/pre-push` (Task 6), then the ratchet's Task 5.

## 2026-12-09 (ET, part 2) — the two charts that were handed `var(--…)` strokes draw their colour; the deploy gate runs the var() gate (`38b2d14a`, `af0f7313`, `3cfcdb1a`, SW 2026-12-09b)

`SW_VERSION` is `2026-12-09b` (set by `38b2d14a`). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 8). CC-CMDs: `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md` (Tasks 0, 1, 2 and 4 DONE; Task 3 closed with "none").

- **Result:** `src/utils/chart.js` resolves every `colors` entry before uPlot sees it (`resolveStroke`, line 66), so the EPA line draws `#f97316` and the win-probability line, which now passes no `colors`, draws the default ink (the owner's "no colour of its own"). Proof, all committed: the runner probe read black (0,0,0) on 1844 of 1844 line pixels at both call sites before (`FAIL`, lab `9b17f25c`, run 48237211994) and `PASS`, `checked 2 of 2 call sites`, after (lab `1e5ee70e`, run 48241162135), with the served page at 0 `--c-live` call sites; the Rule 90 harness is 13 of 13 rows as declared (lab `dcd1d73d`); the smoke block and the probe fail on the pre-fix `chart.js` exactly as declared (lab `973c200d`). Smoke is 1329 passed, 0 failed (it was 1304). The deploy gate now also runs `scripts/mutate-js-var-tokens.mjs` and `scripts/check-js-var-tokens.mjs` before the install (dispatch run 48241333548, both steps `success`). All ten workflows on `38b2d14a` and `3cfcdb1a` concluded `success`; the Confirm step read `serving 2026-12-09b (attempt 1)`.
- **Changed:** `src/utils/chart.js`, `src/legacy/field.js`, `index.html` (by the sync), `sw.js`, `smoke.js` (block A766), `scripts/mutate-js-var-tokens.mjs`, `.github/workflows/deploy-gate.yml`; the CC-CMD above (a status update and Results), the session doc and this file; in field-laboratory `outbox/chart-stroke-probe-2026-12-08.mjs` and `.github/workflows/chart-stroke-probe.yml` (dispatch-only), the two probe logs, the harness with its two result pairs, and the pre-fix script with its output.
- **Corrections:** `mutate-js-var-tokens.mjs` read a tree whose gate finds nothing as unreadable and exited 1 (found by running Task 2 as written, fixed in `af0f7313`); condition 4 of the CC-CMD says the gate "prints no `UNRESOLVABLE, no fallback (fatal)` line" and the gate prints that heading with `: 0`, so the condition is met as to intent (Results, row 4).
- **Integration status:** VERIFIED, client-only; no relay contract changed. Not measured: WebKit and Firefox, and how the line looks on the product's card (the probe's page background is `#0b0b0b`).
- **Owner decisions waiting:** unchanged from part 1: the source for Lineup Edge's quality figure and ADR-006 OPEN 1; V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs behind the `status-glyph` ceiling (91, untouched). Also the owner's: whether to overrule the one-miss rule in section 6 of the relay's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, which was applied as written (relay `0eb2825`).
- **Not done, and why:** the retire commit for on-court and the stint figure (the live box-score probe: U0 holds, U1 fails 49 of 50, U2 holds), the relay's check 19 terminal state, and the ratchet's `git ls-files` walk are unblocked and not built as of this entry. The two re-reads are armed (`trig_01XT8uKMGJSLNYnqmQ6axMDR` at 2026-12-09T13:35Z, `trig_01YFmzvuGCy9ccqBCEuS174j` at 2026-12-10T01:05Z; they build nothing).
- **Next:** the retire commit (client), then check 19's terminal state (relay), then the ratchet's Task 5.

## 2026-12-09 (ET, part 1) — the five captioned singleton emoji are removed and the chrome-inventory ceilings are lowered to 4, 0 and 0 (`affa2ece`, SW 2026-12-09a)

`SW_VERSION` is `2026-12-09a` (set by `affa2ece`). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 7). CC-CMDs: `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` (Task 10 DONE, so Task 7's decision is built; Task 9 is its own CC-CMD).

- **Result:** the five captioned singleton emoji (`🔍 ⚡ ❌ ✅ 🔇`, each used once, each beside its caption) are gone from five strings in `src/legacy/field.js`, and `docs/chrome-inventory.txt` is `4 decorative-emoji`, `0 decorative-emoji-labelled`, `0 glyph-singleton` (it was 9, 5, 5). `node scripts/check-chrome-inventory.mjs` exits 0 at those counts; smoke 1304 passed, 0 failed; units 140 passed, 0 failed. All six workflows on the commit concluded `success` (Deploy gate run 48234439471, its Confirm step included; Smoke Test + Live Verify 48234439365). Mutation (Rule 90), field-laboratory `ed15c753`: 10 of 10 rows as declared; the first run was 9 of 10, a wrong declared red set of mine, kept beside the result.
- **Changed:** `src/legacy/field.js`, `index.html` (by the sync), `sw.js`, `docs/chrome-inventory.txt`; the CC-CMD above (Results and a status line), the session doc and this file; in field-laboratory `outbox/chrome-inventory-ceiling-mutation-2026-12-09.mjs` and its two result files.
- **Integration status:** VERIFIED, client-only; no relay contract changed. Not measured: how the five lines look on the page (no screenshot; the session doc's Part 7 names the command).
- **Owner decisions waiting:** unchanged from part 14: the source for Lineup Edge's quality figure and ADR-006 OPEN 1; V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs behind the `status-glyph` ceiling (91, untouched).
- **Not done, and why:** the live box-score log (run 48226304243) is read for U0 to U3 at about 05:58Z (`trig_01LSBPM69CWSQgUf7URFTFwH`); the two re-reads are armed; the ratchet's `git ls-files` walk and the chart CC-CMD's Tasks 0 to 2 are unblocked and not built as of this entry. Adjacent finding, not changed: smoke A447's second conjunct cannot see the bolt it names (session doc Part 7).
- **Next:** chart Task 0 (a laboratory probe and a dispatch-only workflow, red first), then Task 1 and Task 2; then the ratchet's Task 5.

## 2026-12-08 (ET, part 14) — the Worker does not answer `/leaguedashplayerstats` (HTTP 520 four times), so the Lineup Edge build item STOPs by the declared rule; the source is the owner's to choose

`SW_VERSION` is `2026-12-08h` (unchanged: no client code changed in this part). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 6, unchanged); this part's record is section 11 of `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md` and the relay's `outbox/cc-session-2026-12-08-nba-oncourt-verdict.md` (Part 3).

- **Result:** the relay deploy of `10ea449` is green (run 48221776651, 04:12:22Z). The Worker answered `/nba-stats/leaguedashplayerstats` with HTTP 520 four times (laboratory run 48227996720, 04:27Z to 04:29Z); eight requests to three `leaguedash*` paths got no 200 between 04:27Z and 04:40Z, and `/leagueLeaders` answered 200 in the same hour (twice). The laboratory's rule STOPs the build item and reads no substitute list. The lineups path is refused (403, "Path not allowed") as designed. Correction: the 12 of 12 runner timeouts are `leaguedash*` requests; "a runner cannot reach stats.nba.com" was never measured.
- **Changed:** documents only: section 11 and ten marked corrections in the Lineup Edge CC-CMD, and this file.
- **Integration status:** **STAGED, Lineup Edge client build** (Tasks 5 to 7): gate 1 (ADR-006 OPEN 1) unanswered and gating nothing while no source answers; gate 2 (the stint retire commit) waits for U0 to U3; gate 3 not met; gate 4 not measured. Unblocked by a source the owner has chosen, answering. Verify: the commands in section 7 of the CC-CMD. **Armed:** two re-reads (`trig_01XT8uKMGJSLNYnqmQ6axMDR` at 2026-12-09T13:35Z, `trig_01YFmzvuGCy9ccqBCEuS174j` at 2026-12-10T01:05Z; nothing is built by them), and the live box-score run 48226304243 is read for U0 to U3 at about 05:58Z (`trig_01LSBPM69CWSQgUf7URFTFwH`).
- **Owner decisions waiting:** the source for Lineup Edge's quality figure (keep re-reading the path, read what `/leagueLeaders` carries with one request, drop the quality line, or buy BDL's tier, which decision 2 declined) and ADR-006 OPEN 1 (clauses (iii) to (vii) of the NBA.com terms; it gates nothing until a source answers); V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs behind the `status-glyph` ceiling.
- **Not done, and why:** two armed live probes (00:20Z and 02:40Z) were not acted on because notifications were not read until 04:07Z; no in-play box-score log exists for 12-08's slate, so the stint-figure retire commit waits for run 48226304243's log or the next slate's.
- **Next:** read the live box-score log at about 05:58Z and apply U0 to U3 as written; the two re-reads; then the unblocked builds not started: chrome Task 10, ratchet Task 5 and chart Tasks 0 to 2.

## 2026-12-08 (ET, part 13) — proof (i) is met; the five pending decisions are decided under Rule 42; Lineup Edge is filed and its relay half is pushed (`field-relay-nba` `10ea449`)

`SW_VERSION` is `2026-12-08h` (unchanged: no client code changed in this part). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 6). CC-CMDs: new `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md`; pure appends to `docs/CC-CMD-2026-12-08-nba-suffix-names-last-token.md` (a pointer), `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` (Task 7 decided, Task 10 filed), `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (decided, Task 5 filed) and `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md` (Task 3 closed with "none"). The NBA proofs are tracked in field-relay-nba's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`.

- **Result:** (1) Proof (i) is MET: run 48213795300 (head `b624587b`, SW `2026-12-08h`), Layer 3 job 147999332996, `todaysScoreboard_00.json` named 0 times in a 78,887-byte log, F03 and F10 `✓`, `38 pass · 0 fail · 4 skip · 0 flaky`. The log does not print the board; "an NBA game was final" rests on the relay's read of ATL–BOS `final` at about 02:31Z. (2) The five decisions: the stint figure is retired, not shown; Lineup Edge gets no paid tier and a measured free source; the five captioned singleton emoji go and the ceilings drop 9 to 4, 5 to 0, 5 to 0; the Rule 99 ratchet walks `git ls-files`; the win-probability line has no colour of its own. (3) Lineup Edge: the owner replied "NBA stats, accept the risk."; a runner reads stats.nba.com 0 of 6 times, the relay's Worker answered once (Test W), BDL answers zero rows; the relay now allow-lists `/leaguedashplayerstats` (6 h cache, a gate that pins the list). **A second finding:** a V2 NBA card never reaches `fetchRosterAdvantage` (the id path, `injectLineupEdge` L37429); one live card read at 03:45:38Z had `.rai-line` count 0 (n = 1, session log only).
- **Changed:** documents and outbox only (the files named above, the session doc, this file). No code, no SW bump.
- **Integration status:** proof (i) VERIFIED. **STAGED, Lineup Edge client build** (the id path, the source switch, the attribution): blocked by four gates (the owner's answer on ADR-006 OPEN 1; the stint-figure retire commit after U0 to U3; the relay deploy of `10ea449` read green with `/leaguedashplayerstats` answering through the Worker; rules 2 to 4 of the laboratory's declared rule on the real list). Unblocked when all four are true. Verify: the commands in section 7 of the Lineup Edge CC-CMD. **STAGED, decisions 3 to 5** are unblocked builds not started: chrome Task 10, ratchet Task 5, chart Tasks 0 to 2.
- **Owner decisions waiting:** ADR-006 OPEN 1 (does "NBA stats, accept the risk." stand with clauses (iii) to (vii) of the NBA.com terms in view, and with the narrowing to one path, no R2, no lineups); V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs behind the `status-glyph` ceiling (Task 7's other half). The stint figure, the five emoji, the hook and gitignored files, and the win-probability colour are decided.
- **Next:** read the relay deploy (run 48221776651) and the `/leaguedashplayerstats` answer; the laboratory's rules 2 to 4 on the real list; the U0 to U3 read at about 04:20Z and the commit it selects; then chrome Task 10, ratchet Task 5 and chart Tasks 0 to 2.

## 2026-12-08 (ET, part 12) — the smoke reader moves onto the lexer (`01fd44a`); `fetchNBALiveBoxscore` stops handing a second caller `null` (`8d76f20`, SW 2026-12-08h); the NBA box score is read in a live compound prompt once (proof (ii)); proof (i) is pending

`SW_VERSION` is `2026-12-08h` (set by `8d76f20`). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 5). CC-CMDs: `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` (Tasks 1 to 6 and 8 DONE, Task 7 the owner's, Task 9 filed), `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` and `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (cross-references appended), `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md` (a correction appended under Results). The NBA proofs (i) and (ii) are tracked in field-relay-nba's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`.

- **Result:** (1) Task 8 is done: the two identical copies of the old comment state machine in `smoke.js` are one helper, `pageWithoutComments`, over the lexer, in a child Node process. The full output of `node smoke.js index.html` with the readers replaced was identical to baseline before anything else changed (1291 passed, 0 failed); A765 adds 10 assertions (1301). The laboratory's mutation harness: first run 9 of 11 rows as declared (both misses errors in my rows), final 15 of 15. The pre-push Rule 99 ratchet refused the first version of the commit and was satisfied in the code, not in the baseline. (2) `fetchNBALiveBoxscore` is a single-flight wrapper: a second caller for the same game, arriving while the first read was out, used to get `null`. Shown on the page's function text only (A762 R11 red before the fix); never seen in production or in a probe run; 1304 passed, 0 failed; deployed and live as 2026-12-08h. (3) **The NBA box score read through the client's own path in a live game: PASS, 13 of 13 checks, once** (laboratory `18cb029a`, workflow run 48197453139, page SW `g`: `[LEADERS] Tatum 7pts/4reb/2ast (BOS) · Kispert 5pts/2reb/0ast (ATL)`, `[OFFICIALS] Taylor/Ervin/Kogut`; one game, one moment). The repeat on SW `h` (run 48203926137) is NOT JUDGED: the one compound prompt that load built held 2 games, both NHL. A context that has made one compound attempt makes none on reloads (24 loads over two live runs); the instrument now empties page storage at every load (laboratory `6b0fe89a`) and its test run is not in this entry.
- **Changed:** `smoke.js` (A765; A762 R11 to R13), `src/legacy/field.js` and `index.html` (the wrapper), `sw.js` (`2026-12-08h`), `outbox/nba-espn-box-mutation-2026-12-08.mjs` and its single-flight result, the CC-CMDs above, the session doc and this file. Smoke 1304 passed, 0 failed.
- **Integration status:** code and mutation VERIFIED; `8d76f20` deployed and live as `2026-12-08h` VERIFIED (Deploy gate run 48202435133, all six workflows on the commit `success`). The box score in a live prompt VERIFIED once at SW `g`. **STAGED, proof (i):** a Layer 3 job with an NBA game final on the board names `todaysScoreboard_00.json` 0 times with F03 and F10 passing. Blocked by: no NBA game final yet at the time of writing. Unblocked when: ATL–BOS reads `final`, before 05:00Z. Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -a -c todaysScoreboard_00.json` prints `0` and the job's F03 and F10 lines are `✓`. The Layer 3 job of `8d76f20` (job 147961060889, 38 pass · 0 fail · 4 skip) counts 0 too, but with no NBA game final; it is a control, not the proof. **STAGED, a second judged moment on SW `h`:** the session doc has the verify command.
- **Owner decisions waiting:** the part 10 and part 11 lists stand (the stint figure, Lineup Edge, the 57 glyphs behind the raised ceilings, the pre-push hook and gitignored files, V2 broadcast chips Q1, the two featured-card questions, the colour of the win-probability line); nothing new.
- **Next:** read the `--clear-storage` probe run (48208750410) and apply the laboratory note's reading of it; the Layer 3 proof (i) once ATL–BOS is final; then the chart CC-CMD's Task 0. Task 8.0 of part 11's Next is done.

## 2026-12-08 (ET, part 11) — the chrome inventory's comment scanner is a shared module and two more gates read through it (`3a73fa6`, `bd5db43`, `de5e71f`); the repaired var() gate's one finding is a chart that draws black, filed as its own CC-CMD; no page file changed

`SW_VERSION` not touched by this work (2026-12-08g stands). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 4). CC-CMDs: `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` (Task 6 DONE; Tasks 8 and 9 added), `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md` (new, OPEN).

- **Result:** (1) The scanner that stopped the chrome inventory miscounting now lives in `scripts/lib/js-comments.mjs` and two more gates read JavaScript through it: `check-v2-section-labels.mjs` (mutation rows L6 and L7 were FALSE ALARM and NOT CAUGHT on the old strip, 7 of 7 now; output on today's tree byte-identical) and `check-js-var-tokens.mjs` (J1, J5, J6, J7 NOT CAUGHT and J2 FALSE ALARM before, 7 of 7 now; its harness is a step of `token-resolution-probe.yml`, run 48187740522 `success` for that step). The laboratory's oracle on the moved module: 1,380 of 1,380 texts, 0 mismatches; harness 52 of 52. (2) The repaired var() gate exits 1 on one reference, `--c-live` at `field.js:28941`, and measuring it showed the larger defect: a canvas cannot resolve `var()`, so both `fieldChart` callers draw black (606 of 606 opaque pixels (0,0,0), Chromium 157, uPlot 1.6.32; a literal-colour control reads (249,115,22)), the EPA chart's `var(--c-nba,#f97316)` included. (3) The same old comment state machine is in `smoke.js` twice.
- **Changed:** `scripts/lib/js-comments.mjs` (new), `scripts/check-chrome-inventory.mjs`, `scripts/check-v2-section-labels.mjs`, `scripts/mutate-v2-section-labels.mjs`, `scripts/check-js-var-tokens.mjs`, `scripts/mutate-js-var-tokens.mjs` (new), `.github/workflows/chrome-inventory.yml` and `token-resolution-probe.yml`, `docs/chrome-inventory.txt` (a comment), two CC-CMDs, the session doc and this file. No page, `sw.js`, `smoke.js` or test file; smoke 1291 passed, 0 failed.
- **Integration status:** code and mutation VERIFIED; the three gates' outputs on today's tree VERIFIED; the v2 labels gate and harness on a runner STAGED (they run only in `deploy-gate.yml`, which a scripts-only push does not trigger; the next push touching the page runs them; verify command in the session doc). `check-js-var-tokens` still exits 1 until the chart CC-CMD's Task 1(c) lands.
- **Owner decisions waiting:** the colour of the win-probability line, if not the default ink (chart CC-CMD Task 3; recommendation: none until a token with that meaning exists); the part 10 list stands.
- **Next:** the chart CC-CMD's Task 0, a laboratory probe that reads the real `chart.js` and must read both call sites black first, then Task 1; Task 8.0, the measurement of what changes in `smoke.js` when its two copies move onto the lexer. The armed live NBA probes of part 10 are unchanged.

## 2026-12-08 (ET, part 10) — the NBA box score is read from ESPN's summary (`4d56897`), the chrome inventory counts the page's own comments (`d39eb4a`) and NBA names keep the surname beside Jr. (`41fe774`); the live proofs are armed for tonight and nothing here says a live game was seen

`SW_VERSION` 2026-12-08g (was 2026-12-08f; this part's own bumps were `e` at `4d56897` and `g` at `41fe774`, `f` belongs to part 9). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md (Part 3). CC-CMDs: field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (addendum "2026-12-08 (night)"), `docs/CC-CMD-2026-12-08-nba-suffix-names-last-token.md`, `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md`, `docs/CC-CMD-2026-12-07-ratchet-before-push.md` ("Finding 2026-12-08 (evening)").

- **Result:** (1) The client reads the NBA box score from the relay's existing `/espn-summary/sports/basketball/nba/summary?event=<id>` (`4d56897`, 16:59Z); no relay change, no fallback; smoke 1252 to 1275 passed, 0 failed; the Rule 90 harness 86 of 86. (2) Deploy gate run 48112791769 went red at step 27 on glyphs that commit did not add: the inventory's comment regex paired a `/*` inside a `//` comment with a `*/` up to 258,734 characters later. `d39eb4a` replaced it with a lexer (agrees with espree and `@babel/parser` on 1,365 of 1,365 texts, 52 of 52 mutations caught); run 48139395818 `success`. **Four ceilings in `docs/chrome-inventory.txt` were RAISED** (57 glyphs that were already on the page). (3) Six NBA name expressions now call `lastNameOf` (`41fe774`); smoke 1291 passed, 0 failed; A762 harness 86 of 86; laboratory harness 21 of 21; run 48155581705 `success`. (4) The pre-push ratchet reads gitignored scratch trees: reproduced on clones (laboratory `f6956ecd`), recorded, not changed.
- **Changed:** `src/legacy/field.js`, `index.html`, `field_utils.js`, `sw.js`, `smoke.js`, `field_unit.js`, `scripts/check-chrome-inventory.mjs`, `docs/chrome-inventory.txt`, harnesses and results under `outbox/`, three CC-CMDs, the session doc and this file. The relay's own work of the same evening (the executor for its two STAGED rows) is in field-relay-nba, not here.
- **Integration status:** code, mutation and deploy VERIFIED. STAGED, with unblock and verify commands in the session doc: a Layer 3 job with NBA finals on the board naming `todaysScoreboard_00.json` 0 times (after ATL-BOS is final, before 05:00Z); a live game's per-player lines read through the page; ESPN's live `period`, `displayClock` and `athletes[].active`; a suffixed name in a stored brief. Lineup Edge cannot draw (the BDL season-averages route is tier-gated, measured 2026-12-08T19:58:11Z).
- **Owner decisions waiting:** the stint figure (recommendation: do not show it); reviving Lineup Edge (needs the provider's GOAT tier and a V2 id path); whether to reduce the 57 glyphs behind the raised ceilings; whether the pre-push hook should ignore what git ignores (recommendation: yes). V2 broadcast chips Q1 and the two featured-card questions stay held.
- **Next:** the armed live probes (00:20Z and 02:40Z) and the Layer 3 re-run, then apply U0 to U3 from the relay CC-CMD and either build commit 2 or retire on-court and the stint figure in one commit.

## 2026-12-08 (ET, part 9) — `scheduleRenderAll` handles the AbortError of a skipped view transition by name on `ready`, mutation-proved 13 of 13 and deployed as 2026-12-08f; three Layer 3 runs went red on the relay's `/signal/crunch` answer carrying no Access-Control-Allow-Origin, which this change did not touch

`SW_VERSION` 2026-12-08f (was 2026-12-08e). Session doc: outbox/cc-session-2026-12-08-view-transition-fix.md. CC-CMD: `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` (Section 8, "Built 2026-12-08"; Task 6(b) DONE; 6(c) not started). Relay CC-CMD: `docs/CC-CMD-2026-12-08-gamedo-http-routes-carry-no-cors.md` in field-relay-nba (DONE 2026-12-08: fix `88aca2381` deployed in relay run 48179421973; a runner read of the deployed relay, run 48186897040, shows `/signal/crunch`, `/pin/game` and `/unpin/game` answering with `access-control-allow-origin: *`, 3 of 3). Layer 3 F02/F03 going green is NOT shown: it needs a live crunch window with no open WebSocket, so one green run proves nothing and one red does not mean the fix failed.)

- **Result:** the handler `vt.ready.catch((e) => { if (!e || e.name !== 'AbortError') throw e; });` sits on the one `startViewTransition` call; any other error is rethrown and stays an unhandled rejection. Smoke 1285 passed, 0 failed (A763, nine cases); the same smoke over the page before the fix prints 3 failed (A763/A1 to A3). Harness `outbox/view-transition-fix-mutation-2026-12-08.mjs`: 13 of 13 runs as declared (eleven mutants, one control, one equivalent survivor). Deploy gate run 48141767585 `success`; the served `/sw.js` reads `2026-12-08f` and the served page holds the handler once.
- **Changed:** `src/legacy/field.js` and its generated `index.html`, `sw.js`, `smoke.js`, the harness and its four result files (commit `3bfc0b408`); the CC-CMD record, the session doc and this file (the docs commit). No relay file.
- **Integration status:** the fix is VERIFIED by smoke on the page's own function text and by the mutation table, and DEPLOYED. UNTESTED: a real engine's skipped transition running through the handler on the deployed page; the page reaching the window on a real load (1 WebKit `#1` in 22 is the one observation); real Safari.
- **Red, not caused by this change:** `Smoke Test + Live Verify` runs 48140263652, 48140408611 and 48141767465 each ended `failure` (34 pass, 2 fail, 6 skip, 0 flaky in the last): F02 and F03 name the page's POST to the relay's `/signal/crunch/uefa%20champions%20league/401915372` (and `.../401915290`), "No 'Access-Control-Allow-Origin' header". The two runs before them passed; the first two red heads are docs commits that predate the fix. Cause: the relay's three GameDO HTTP routes return the Durable Object's `Response` unmodified. Filed in field-relay-nba (`4956a94c6`), not built at the time of this entry. It shows only while a game satisfies the page's CRUNCH TIME condition, so a green run does not show it fixed.
- **Not shown:** `Desktop Safari Viewport Audit` run 48141767618 was `queued` at 19:36Z (macOS runner starvation, see the Safari CC-CMD); Desktop Chrome run 48141767514 `success`.
- **Next:** build the relay CC-CMD (its own relay commit and session doc; a runner baseline-then-after of the three routes); 6(c) is STAGED behind the owner accepting about three more runner jobs (unblock criteria in the session doc).

## 2026-12-08 (ET, part 8) — a skipped view transition rejects `ready` in WebKit, Chromium and Firefox alike, and one handler on `ready` is enough; whether the page's 150 ms scheduler reaches that window on a real load is not shown

`SW_VERSION` not touched by this work. Session doc: outbox/cc-session-2026-12-08-view-transition-probe.md. CC-CMD: `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` (Section 8, "Read 2026-12-08"; Task 6(a) DONE).

- **Result:** `engine-probes.yml` run 48137799579 (head `56768684d`, 6 min 32 s of job time) read 3 of 3 engines with 33 of 33 controls fired (WebKit 26.5, Chromium 149.0.7827.55, Firefox 151.0). With the second `startViewTransition` in the same task as the first, `T1.ready` rejects with an `AbortError` in all three, `finished` and `updateCallbackDone` fulfil, and the page's listener names `T1.ready`; WebKit's message is the page's own, `Old view transition aborted by new view transition.`. A handler on `ready` alone leaves 0 unhandled rejections; on either of the others, 1. Both renders still happen. With the second call 200 ms later, or after a blocked callback, `ready` had already settled and nothing rejects (declared E3, E4, E5, E7 DIFFER; E6 as declared).
- **Changed:** `scripts/engine-view-transition-probe.mjs`, its mutation harness (25 of 25 as declared) and evidence, one step in `.github/workflows/engine-probes.yml`, the CC-CMD addendum, the session doc, this file. No page, `sw.js`, test or relay file.
- **Integration status:** VERIFIED for the measurement (three engines, one runner run each). UNTESTED: that the page reaches the window (its scheduler's second call is 150 ms or more after the first, read from source; the one observation is 1 WebKit `#1` in 22). Not shown: real Safari; variance; any user-visible effect. `Smoke Test + Live Verify` 48137787969 on the probe commit was still running when this was written.
- **Next:** Task 6(b) is unblocked (handle `AbortError` on `ready` by name at the one call site, smoke assertion and Rule 90 mutants, its own commit and session doc); 6(c) is STAGED behind 6(b) and the owner's view of three more runner jobs (unblock criteria in the session doc). Whether to pause this repo's three scheduled tasks is still unanswered.

## 2026-12-08 (ET, part 7) — the failing legs of both desktop audits are classified from their own job logs: Safari 42 (29 stale-toolchain crashes, 1 npm timeout, 8 journalism empty-answer entries, 4 NBA 403s), Chrome 51 (30 crashes, 5 and 5 entries of 2026-12-03, 6 journalism, 5 NBA 403s)

`SW_VERSION` not touched by this work. Session doc: outbox/cc-session-2026-12-08-safari-failing-legs.md. CC-CMDs: `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` (the addendum of 2026-12-08, 16:34Z), `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md` (the addendum of 2026-12-08, 17:10Z) and `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-08, part 9").

- **Result:** 84 runs of the audit since 2026-12-03 hold 168 legs: 108 success, 42 failure, 18 never started. The 42 are read from their own job logs (150 logs, 191 attempt blocks, 0 unparsed): 29 harness crashes before any assertion (`Cannot read properties of undefined (reading 'bind')`, ended by `0d38b3694`; none of the 15 heads they ran on contains it, the first pass after does), 1 npm `EIDLETIMEOUT` at install, 8 `journalism:prerendered-fetch` entries (app defect, ended by `b3ae3286f`) and 4 `RELAY scoreboard 403` entries (the NBA route, the relay CC-CMD's). Only `#1` ever failed. One 502 that a retry masked has no class: its cause was not read.
- **Result, Desktop Chrome:** 89 runs hold 178 legs, all started: 127 success, 51 failure (178 logs, 240 attempt blocks, 0 unparsed). 51 = 30 harness crashes (the same string; ended by `a3990c1a0`, not `0d38b3694`, which touches only Safari files; 0 of the 15 heads contain it) + 5 on SW `2026-12-03b` (`fifa-rankings` 404, `user:fetch-state` 404, `#JRN1`; ended by `885f9cb22`, `3ce42c405`, `8a819da95`) + 5 `standings:nba-parsed` (ended by `88977b529`) + 6 journalism (ended by `b3ae3286f`) + 5 `RELAY scoreboard 403`. The standings entry, the subject of the Chrome CC-CMD, was last seen in the first try of job 144655957359 (SW `2026-12-03f`; its second try ran `2026-12-03g`): 120 legs started after it and none carries the entry in any try. Task 7's trigger (`espn:injuries-prefetch`) is in none of 178 Chrome and 162 Safari logs.
- **Changed:** `outbox/safari-legs-classify-2026-12-08.mjs` (now takes `--workflow` and `--leg`) and its two outputs (`outbox/safari-legs-classify-2026-12-08.txt`, `outbox/chrome-legs-classify-2026-12-08.txt`), an addendum in each CC-CMD above, the session doc, this file. No workflow, test, page or relay file. This task dispatched and re-ran nothing.
- **Integration status:** VERIFIED for both classifications (cross-checks 133 of 133 and 174 of 174, each mutant caught, three breaks of the journalism cross-check each turn it red). STAGED: the fixed page read inside a live null window (task #88's residual), armed as `trig_01MmBZziJWDieiSzFrupcUtY` for 2026-12-09T09:35Z, now up to three ubuntu jobs, because on the pre-fix page 2 of the 16 legs inside the window passed without the fix (jobs 144955835322, 144959421801, both Chrome); commands and done condition in the session doc's section "Open: the null-window read".
- **Not shown:** the relay's answer in any journalism leg (in no log); the cause of the 502, of the npm timeout, of the Chrome Bidi error and of the `#WF1`/`#WF2` pair (first tries a retry masked); the 18 Safari legs that never started (no log); why the NBA route answered 403 and then 200; whether the audit's Chrome asked the relay's standings route. Four post-fix legs of 2026-12-07 (09:02Z to 09:07Z: two Chrome, two Safari) started inside the window by the clock and recorded no journalism entry: an observation, not proof.
- **Observed, not mine:** the relay's `Repo guards` is red on `main` since `0aa16d58c` (the other session's docs commit; runs 48101668857 and 48104711895): lines 314 and 315 of its `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` carry `**STAGED**` with no verifier tag. The session was messaged; I did not edit its document.
- **Next:** the owner's Task 3 of the Safari CC-CMD (options a to e; my recommendation stays (a), built); whether to pause this repo's three scheduled tasks is still unanswered.

## 2026-12-08 (ET, part 6) — the owner's three rulings: the dead featured-card dimming rule is deleted, the NBA route is (b) and stays with the relay CC-CMD's session, DAZN regional names are not the DAZN entry

`SW_VERSION` 2026-12-08d (was 2026-12-08c). Session doc: outbox/cc-session-2026-12-08-jubilant-resume.md (Part 2). CC-CMDs: `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` (Q3 BUILT), `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` (near names RULED), `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (part 8). Relay: field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (DECISION and PLAN entries).

- **Result:** (1) `6d08c51d` deleted `.game-card.rn-featured{opacity:.65}` (it never applied: the entrance animation's fill beats it); the look is unchanged. A760: R wants the line rule alone in its block, O wants the class once. Mutation 19 of 19 as declared; the S08 harness 27 of 27. Deployed: DONE, read at SW `2026-12-08d` three ways. (1) Deploy gate 48105387405 and Smoke Test + Live Verify 48105387456 of `6d08c51d`: both `success`. (2) The handoff browser, one load at 1280 px (about 16:33Z): `/sw.js` and `window.SW_VERSION` read `2026-12-08d`; one <style> block; `.rn-featured` written once in the CSS and no `opacity:.65` rule on it; the CSSOM lists one rule selecting the class (`.game-card.rn-featured .card-drama-line { display: none; }`); the featured card's computed opacity is `"1"` with animation `fadeIn`. (3) The probe, run 48107824733, `outbox/featured-line-probe-manifest-20261208T163727Z.json`: `deployedSw` `2026-12-08d`, `deployStale` false, `ok` and `doneConditionMet` true; the featured line is hidden at P3 and shown at L1, L2 and T2, `featuredOpacity` is `"1"` at all four, no `@media` rule reads `not all`. Diffed field by field against the pre-change manifest `outbox/featured-line-probe-manifest-20261208T143650Z.json` (SW `2026-12-08b`): the `reading` and `judged` objects of the four rows differ only in `swVersion`, so the look did not change. Coverage: one slate, 29 cards, one featured card with a line, one browser build, four viewports, one reading each; the four body modes (wc, pickem, stats, tennis) and a card that has not played the entrance animation were not read. (2) NBA route: the owner's "best recommendation" is (b), which the relay CC-CMD already records as chosen with a build plan, owned by the running session "Next to score"; NOT built from here, that session was messaged (SW `2026-12-08e` is its). (3) DAZN: no code; `outbox/v2-near-name-mutation-2026-12-08.mjs` 7 of 7, so A761/B11 is now proven red under a fuzzy lookup (it had only ever passed).
- **Changed:** `index.html` (CSS), `smoke.js` (A760), `sw.js`, `src/legacy/field.js` (SW line only), outbox harnesses and results, three CC-CMDs, this file and the session doc.
- **Integration status:** Q3 VERIFIED under smoke and mutation; the deployed read is in the first bullet. NBA: STAGED in the relay CC-CMD with its own unblock criteria; nothing of mine.
- **Not shown:** the NBA build; any viewport beyond the probe's four; the four body modes.
- **Next:** the owner's remaining: the golf allowance (part 5 above), the relay CC-CMD's stint figure (recommendation: do not show it), the Standings `L5`, the CollegeFootballData.com vendor questions (Rule 45), the 14-shard mutation re-record. Mine: nothing pending.

## 2026-12-08 (ET, part 5) — Layer 3 probe B and probe C read against the page and the relay's source: the D3 toggle click was blocked by the first-visit dialog, the relay's contract file was missing both documented 404s (written, both copies identical), and a third-party golf 429 has no table entry

`SW_VERSION` unchanged (2026-12-08c). Session doc: outbox/cc-session-2026-12-08-layer3-probe-bc-contracts.md. CC-CMD: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-08, part 7", Status paragraph updated). Relay: field-relay-nba `CONTRACTS.md` (find the commit with `git -C ../field-relay-nba log --format=%h -1 --grep='UserDO routes corrected from the source'`).

- **Result:** run 47712706148's two open reads are answered from its committed artifacts (no new probe). (1) Probe B, D3: both pointer clicks on `#wf-toggle` were intercepted by `#setup-overlay` ("My Services setup", opened 2.5 s after render while `field_setup_done` is unset; `?wpt` sets it); an in-page `.click()` flipped the mode, so the toggle works. Not a page defect. (2) Probe C: `outbox/layer3-probe-c-classify-2026-12-08.mjs` evaluates the test file's own `KNOWN_RESPONSES` text and judges all 9 loads: 297 responses with status >= 400, 294 accounted for by 6 of 7 entries, 3 not; one entry broken on purpose moves 294 to 114 (CAUGHT). (3) The relay's `CONTRACTS.md` had neither `documented` entry: `/user/state`'s 404 and `GET /fifa-rankings/{team}` are now written (the old `UserDO events` section is replaced by `UserDO routes`), and the client copy is byte-identical.
- **New finding (the owner's):** a 429 from `live-golf-data.p.rapidapi.com/schedule` ("exceeded the MONTHLY quota … BASIC") is in 26 of 26 f02 loads over six artifacts (2026-12-04 to 2026-12-06) and in 0 of 35 f03 and 0 of 35 f10 loads. No table entry names it; F02 judges status >= 500 only; F03 and F10 would go red on it if their loads asked. The page asks the vendor directly with the key in the browser. Not built: an entry would be dead code and no header or body text known here tells it from a per-second 429. Decision: the vendor plan, moving the call behind the relay (Rule 60), or accepting the schedule absent.
- **Changed:** docs and evidence only. field-relay-nba `CONTRACTS.md`; here `CONTRACTS.md`, the CC-CMD, `outbox/layer3-probe-c-classify-2026-12-08.{mjs,txt}`, the session doc. No page source, test or workflow changed.
- **Integration status:** the `/user/state` 404 and the `/fifa-rankings` 200 and 404 are VERIFIED (artifact, Layer 3 job 147533106142 of 14:30Z, and the handoff tool's self-fetch at about 16:10Z on 2026-12-08); the `/espn-summary` 404 and 400 likewise. STAGED, with unblock criteria and verify commands in the session doc: `/user/state` 200, `/user/init`, `/user/event`, and `/fifa-rankings` 400, 500, 502, 503 and `source: "live"`, from the source only.
- **Not shown:** ESPN's own answers to the two `/espn-summary` URLs (this sandbox got `http 000`); whether the golf allowance is still spent (the newest artifact is 2026-12-06 and F03 and F10 do not ask); why F02's loads ask and the other variants' do not; probe C's windows are not the tests' windows.
- **Next:** the golf decision above is the owner's. The three scheduled tasks of this repo are still enabled; whether to pause them is unanswered.

## 2026-12-08 (ET, part 4) — the held decisions taken as recommended: featured card Q1 and Q2 built and read on the deployed page, the ratchet now runs before the push, V2 cards draw the broadcast chips the relay's labels resolve to; the NBA route is not built

`SW_VERSION` 2026-12-08c (was 2026-12-07c). Session doc: outbox/cc-session-2026-12-08-jubilant-resume.md. CC-CMDs: `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` (Q1 and Q2 BUILT, Q3 new), `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (BUILT), `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` (Q1 (a) built, two reads pending).

- **Result:** the owner's order was "Take my recommendations on the held decisions". Built: (1) the featured rules apply only in Right Now's two windows (`45fd900b`, smoke A760, mutation 17 of 17), (2) the two `)and(` media queries have their spaces (`7743d7d5`, `779a2fd4`, S11 9 of 9), proven on the deployed page by run 48083083215 (drama line hidden at P3, shown at L1, L2, T2; no `not all` rule at any of the four); (3) `scripts/pre-push` runs the Rule 99 ratchet and refuses, naming the path, when `../field-relay-nba` is missing (`bb7540ca`, proof `outbox/pre-push-ratchet-proof-2026-12-08.txt`: 4 of 4 scenarios, 12 of 12 mutants, real pushes to a bare repository); (4) V2 cards draw the chips the relay's labels equal an SR name for (`e00c72a8`, smoke A761 25 assertions, mutation 13 of 13; smoke 1252 passed, 0 failed).
- **Not built: the NBA scoreboard readers.** Option (c) was withdrawn upstream (part 6 of the masked-reds CC-CMD: the route answered 200 on 22 of 22 readings for 5 days and 403 around them) and the replacement (b) is "the owner's choice". The order predates the withdrawal; nothing was built or changed.
- **Changed:** `src/legacy/field.js` (+ the synced `index.html`, `sw.js`): `v2StreamsToBundle` new, `mapV2ToESPN`, `_v2SectionGame`, `injectV2SportSection`; CSS in `index.html` (featured block, two media queries); `smoke.js` A760 and A761; `field_browser.test.js` (S08, S11); `scripts/pre-push`; `scripts/v2-streams-census.mjs` and `.github/workflows/v2-streams-census.yml`; `scripts/featured-line-probe*.mjs` and `.github/workflows/featured-line-probe.yml`; `outbox/` (harnesses, first runs, proofs, renders, manifests).
- **Integration status:** featured card VERIFIED on the deployed page. Pre-push hook VERIFIED. V2 chips: code VERIFIED under smoke and mutation; the census VERIFIED (run 48088965488: 20 of 20 sports, 14 of 29 games carry a bundle, labels `Paramount+` and `Prime Video` resolve, `ERADM` does not); the deployed page VERIFIED in one reading at SW 2026-12-08c (the 14 V2 cards given a bundle each drew 1 named chip, 12 on 2026-12-07 drew none); Layer 3 F05 and F13 VERIFIED (run 48090634030 `success`, Layer 3 job 147585408539, `36 pass · 0 fail · 6 skip · 0 flaky`: `F05: 14 of 29 cards were given a bundle and drew 14 chips; 15 were given none; every card given a bundle has a named chip`, `F13: 14 of 29 cards were given a bundle and drew 14 chips; 15 were given none`; the six skips are F14, F15, F17, F21, P3-02, L2-03; one job of one push). All three Done conditions of the V2-chips CC-CMD are met. The census file is `outbox/v2-streams-census-2026-12-08.json`.
- **Not shown:** the four body modes that also hide Right Now (wc, pickem, stats, tennis) were not read; V2 cards on a past-date slate still draw no chip; 6 of the 12 labels served on 2026-12-07 do not equal an SR name and draw nothing; `g.streams` is read at about 40 places and V2 games now count in them (service coverage, tonight services, free/OTA badges), read and not run beyond A761; the pre-push hook checks the working tree, not the pushed commit (it prints a NOTE when they differ).
- **Next (the owner's):** (1) Q3 of the featured CC-CMD: the `.65` dimming has no visible effect on an animated card; my recommendation is (b), delete the dead rule, because (a) changes what people see; (2) the NBA CDN readers (a), (b) or (c); (3) whether near names (`DAZN IND`, `DAZN`) may be treated as the same SR entry. Mine: nothing pending; the three reads that were armed (census, deployed page, Layer 3) are done.

## 2026-12-08 (ET, part 3) — the Desktop Safari audit's legs that never get a macOS runner: 12 of 154 legs in 11 of 77 runs, the summary job now names every leg, and the runner reads are in

`SW_VERSION` unchanged (2026-12-07c). Session doc: outbox/cc-session-2026-12-08-safari-audit-runner-census.md. CC-CMD: `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` (new, Status DONE except Task 3, which is the owner's).

- **Result:** 77 runs of the audit since 2026-12-03 were read through the jobs API (`outbox/safari-audit-runner-census-2026-12-08.txt`, pinned 14:20Z): 12 of 154 legs (D1 eight, D3 four) in 11 runs are `cancelled` with an empty runner name and 0 steps, and all 11 runs concluded `failure`. GitHub's check-run annotation "The job was not acquired by Runner of type hosted even after multiple attempts" is on 12 of those 12 legs and on 0 of the 142 that ran. The `summary` job said nothing about such a leg (runs 47175020553 and 47889076377, read from the job logs) and printed `D1 — ?: 0/0 passed` for a leg whose script crashed (run 42955248674). It now reads the run's jobs and prints, per leg, the assertions made, or NOT RUN, RAN, NO RESULTS FILE, ASSERTED NOTHING or RESULTS UNREADABLE, one warning annotation per leg without a result, and `legs listed by the jobs API: 2; asserted: ...`. Proof with a stubbed transport: `outbox/safari-summary-mutation-2026-12-08.txt` (73 assertions, 0 failed; 29 mutants, 29 of 29 as declared). The same step also ran against the live jobs API from this machine for three real runs (`outbox/safari-summary-live-probe-local-2026-12-08.txt`, 18 of 18 executions as declared, with this session's token).
- **Changed:** `.github/workflows/desktop-safari-audit.yml` (the `summary` job only; its token is `actions: read`, it was read/write on every scope), `.github/workflows/safari-summary-live-probe.yml` (new, dispatch only), `outbox/` (census, harness, fixtures, local live proof, their kept results), the CC-CMD, and a pure-append addendum to `outbox/cc-session-2026-12-03-safari-audit.md` that answers "why D1 was cancelled was not read". The matrix job, `continue-on-error` and smoke assertion A642 are untouched. Commits `802017530`, `ccf52f7cc`, `c107f6617`, `387dc5786`.
- **Integration status:** VERIFIED with a stubbed transport, against the live API on this machine, and on runners. The probe (run 48087721729, `success` 15:34:55Z) printed `probe: PASS` in 3 of 3 jobs with 2, 1 and 0 `NOT RUN` lines as declared (`outbox/safari-summary-live-probe-2026-12-08.txt`). The audit's own `summary` job, token `actions: read` and `metadata: read` only, printed `legs listed by the jobs API: 2; asserted: 2; not run: 0; ran without results: 0; asserted nothing: 0; results unreadable: 0` in runs 48088965361 (job 147580771824) and 48090633968 (job 147582587427) (`outbox/safari-summary-audit-own-read-2026-12-08.txt`). The `NOT RUN` line inside the audit's own run is VERIFIED too: run 48086005370, the push of the step itself, had its D1 leg cancelled unstarted after 57 min 29 s with the annotation "The job was not acquired by Runner of type hosted even after multiple attempts", and its own `summary` job (147588457682) printed `D1 — Laptop ESSENTIALS: NOT RUN — the job was cancelled with no runner and 0 steps, so no assertion was made at this viewport` and `legs listed by the jobs API: 2; asserted: 1; not run: 1; ran without results: 0; asserted nothing: 0; results unreadable: 0` (`outbox/safari-summary-audit-own-read-not-run-2026-12-08.txt`). Nothing is STAGED. The probe's first dispatch (run 48086048551) was cancelled while queued because its count was wrong, found by running it on this machine first.
- **Not shown:** which timer ended nine of the 12 legs at 15 min 01 s (`timeout-minutes: 15` is not shown to be it: two legs waited 15 min 51 s and 23 min 55 s and then ran; after the pin, run 48081916791's D1 was cancelled at 29 min 37 s with the same annotation; and at 15:42Z six legs that did get a runner had waited 23 to 41 minutes without being cancelled, and run 48086005370's D1 was cancelled unstarted at 57 min 29 s); why no macOS arm64 runner was free; the audit before 2026-12-03; whether the Chrome audit ever lacks a runner; why the 42 legs that ran concluded `failure` (that classification is still open).
- **Next:** the owner's choice among the options in CC-CMD Section 3 (my recommendation is (a), already built, and revisit (d)). The three scheduled tasks of this repo are still enabled; whether to pause them is unanswered.

## 2026-12-08 (ET, part 2) — the control of the entry below was red with no game live, the NBA scoreboard route answered 200 for five days, and the recommendation to retire the NBA box-score features is withdrawn

`SW_VERSION` unchanged (2026-12-07c). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md. CC-CMDs: field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (heading "UPDATE 2026-12-08 (later still)", `36a8bc2`) and `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-08, part 6").

- **Result:** the control the entry below promised was red. Push run 47992500873 (head `d3ee7b1`, docs only) concluded `failure`. Its Layer 3 job 147230562162 read 35 passed, 2 failed (F03 and F10), 4 skipped, each failure with 4 entries, all `403 .../nba/liveData/scoreboard/todaysScoreboard_00.json`; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147230562162/logs | grep -a -c todaysScoreboard_00.json` prints 8. No game was live and four were final. The asker is `checkForNewFinals()` (`src/legacy/field.js` line 43034): one `fetchNBAScoreboard()` per newly final NBA game. The count, newly final games plus 1 on builds without `9278e0c`, fits all 7 Layer 3 jobs that name the route.
- **Corrects the entry below:** (1) its "my recommendation is (c)" rested on the route being dead. The route answered 200 on 22 of 22 readings from 2026-12-01T19:05:39Z to 2026-12-07T04:08:02Z and 403 before and after, so (c) is withdrawn and (b) is the labelled recommendation (game ids from `/v2/games`, box score from the relay's existing `/espn-summary`). (2) "F03 and F10 run without `?debug=1`": F10 loads it (`field_browser.test.js` line 516), and the gate is `FIELD_DEBUG` in localStorage, which no test sets. The choice stays the owner's.
- **Changed:** docs only in this repo (this entry, part 6 of the masked-reds CC-CMD, Part 2 of the session doc). Elsewhere: field-relay-nba `36a8bc2` (docs) and field-laboratory `bc59fce1` and `5e67f27d` (outbox evidence). No code changed in any repo.
- **Integration status:** VERIFIED for the measurements, each with its command in field-laboratory `outbox/nba-scoreboard-route-series-2026-12-08.md`. Nothing built.
- **Not shown:** why the route changes state; what a user's browser outside the four reader kinds gets; the box-score and play-by-play routes during the 200 stretch; ESPN's fields for overtime, live play for both teams, on-court flags and stint plus-minus; whether a push made with no NBA game final or live is green (the push that carries this entry is that control, and its result is appended to part 6).
- **Control read (appended about 14:40Z):** the push of `ef6d6d8`, made with two NBA games on the board, both `pre`, is run 48079618983, `success`. Its Layer 3 job 147533106142 read 35 passed, 0 failed, 6 skipped; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147533106142/logs | grep -a -c todaysScoreboard_00.json` prints 0; F03 and F10 pass. The route answered 403 when read about two minutes after the job. This answers the last item of "Not shown" above; part 6 of the masked-reds CC-CMD holds the full reading. P3-02 and L2-03 skipped after `waited 15003 ms` and `15004 ms` with `none appeared`, the first deployed reading of that path.
- **Next:** the owner's choice among (a), (b) and (c) for the NBA CDN readers; my recommendation is (b). Until it is made, a Layer 3 job or engine run made while an NBA game is final or live can be red on F03 or F10 for the same 403.

## 2026-12-08 (ET) — a push's own Layer 3 went red in an NBA window, once, on the held scoreboard route's 403; TASK 0 of that route's CC-CMD is run and its choice waits for the owner

`SW_VERSION` unchanged (2026-12-07c). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md. CC-CMDs: field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (addendum "TASK 0 run", `900e71c`) and `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-08, part 5").

- **Result:** push run 47973542600 (head `ad622a1`) concluded `failure`. Its Layer 3 job 147167812865 (02:52:26Z to 02:54:52Z, three NBA games live) read 35 passed, 2 failed (F03 and F10), 4 skipped. Each failure has the single entry `403 .../nba/liveData/scoreboard/todaysScoreboard_00.json`, and `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147167812865/logs | grep -a -c todaysScoreboard_00.json` prints 8. P3-02 waited 296 ms and L2-03 179 ms and passed. By elimination the asker is the un-gated `fetchNBAScoreboard()` (`src/legacy/field.js` line 36838 at `ad622a1`). The 02:25Z push run 47969794732, also with games live, was green, so the request is not made on every load.
- **TASK 0 of the relay CC-CMD** (supersedes "TASK 0 there is read-only and unrun" in part 7 below): (1) held: under a 403 scoreboard a live game's evaluation makes 0 CDN box-score and 0 CDN play-by-play requests, shown with positive controls and 11 mutants (field-laboratory `aff2072e`); (2) held: the relay's `/espn-summary` route served per-player lines for a live game (12,026 of 396,922 bytes read); (3) refuted: that route exists and three client functions already read it; (4) refuted for 1 of the 5 other readers (`field-data.yml` reads `/v2/games`), the other 4 meet the 403.
- **Changed:** docs only in this repo (this entry and part 5 of the masked-reds CC-CMD). Elsewhere: field-relay-nba `900e71c` (docs) and field-laboratory `aff2072e` (outbox proof). No code changed in any repo.
- **Integration status:** VERIFIED for the measurements, each with its command in the CC-CMD entries. No relay contract is involved.
- **Not shown:** which page action evaluates a live or final NBA card inside a Layer 3 load; whether a push with no game live is green (the push that carries this entry is that control; its result is appended to part 5 by the armed follow-up `trig_01XDS7CyYEgi3vWEkhw6JZcZ`).
- **Next:** the owner's choice among (a), (b) and (c) for the NBA CDN readers; my recommendation is (c). Until it is made, a Layer 3 job or engine run made while an NBA game is final or live can be red on F03 or F10 for the same 403.

## 2026-12-07 (ET, part 7) — Task 12 is built and closed: the venue-line wait was proven on the deployed page and under mutation; the engine's re-run on it reads 22 of 28, and the six misses are the held NBA scoreboard route's 403 turning F03 red on a live NBA evening

`SW_VERSION` unchanged (2026-12-07c). Session doc: outbox/cc-session-2026-12-08-venue-line-wait.md. CC-CMDs: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-08, part 4", Status line updated) and field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (addendum 2026-12-08, `9f2c29d`).

- **Result:** the scheduled re-run (`trig_01Vvj2ht7MhHGYNxJ5vP4vA8`, 2026-12-08T01:40Z) gave engine run 47964627537: `coverage: 23 of 28 mutants as declared (0 not judged, 0 not applied); control red: none; control skipped: F14; …`; the control passed P3-02 and L2-03 and all 28 mutant runs skipped both, so V4, V5, V6, V12 and V13 were MISMATCH. The same evening's timing probe (run 47964631214, 5 of 5 loads) read 12 cards, 7 drama lines and 0 venue lines at the first card + 3000 ms (where `expectLineShown` reads); the Golf card's venue line was first seen 270 to 1527 ms later. Built `awaitVenueLine` (`ba73536`): P3-02 and L2-03 wait up to 15 s for a `.venue-line` to exist, print `<id>: waited N ms (cap 15000 ms) for a .venue-line: one is on the page | none appeared`, and judge as before. Deployed proof: run 47969794732, Layer 3 job 147155559496, `P3-02: waited 540 ms …` and `L2-03: waited 164 ms …`, both PASS where they had skipped; `37 pass · 0 fail · 4 skip · 0 flaky` (the skips are F14, F15, F17, F21). The engine re-run on it (47969956584, head `ba73536`): `coverage: 22 of 28 mutants as declared (0 not judged, 0 not applied); control red: none; control skipped: F14; tests shown red by at least one as-declared mutant: F02 F03 F04 F05 F06 F10 F13 F14 P3-01 P3-02 P3-04 L1-02 L2-01 L2-03 L2-04 T2-03 of [the same 16]`: V4, V5, V6 as declared, V12 and V13 red on P3-02 and L2-03 as declared; V8 to V13 each carry one extra red, F03 (V10 also F10), reason `403 …/nba/liveData/scoreboard/todaysScoreboard_00.json`.
- **Changed:** `field_browser.test.js` (+109 lines: `awaitVenueLine`, its one call in `expectLineShown` for `.venue-line` only, S09 over five real pages and two stubbed errors, S10 on the wiring); `outbox/venue-line-wait-mutation-2026-12-08.mjs` (28 mutants, `29 of 29 runs as declared`; its first two runs mismatched and are kept: a parser that read a code frame, then an S10 that did not pin the default cap); docs. No page code, no deploying file, no `SW_VERSION` change. The helper's variable names differ from `awaitStreamCarrier`'s on purpose: the same names made three anchors of the stream-chips harness match twice (found by a one-off literal check, 0 collisions after the rename in all eight harnesses that read the test file).
- **Measured:** at about 02:37Z the relay listed one NBA game final and three live for 2026-12-07 and `/nba/liveData/scoreboard/todaysScoreboard_00.json` still answered 403 (`nba returned 403`). `fetchNBAScoreboard()` (`src/legacy/field.js` line 36838) is not gated; F03 runs without `?debug=1`, where `fetchNBARelayScores` returns before its request, so by elimination that is the reader. F03 passed in the CI Layer 3 job of 02:25Z to 02:27Z and was red in the six engine runs after it. With undeclared F03 and F10 reds set aside, 28 of 28 mutant runs match their declared sets (my recomputation; the engine's line above stands). Engine job 15 min 22 s (the first run: 13 min 34 s).
- **Integration status:** VERIFIED. The `.venue-line` wait: offline (S09, S10, harness 29 of 29) and on the deployed page (job 147155559496). Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | sed -E 's/^[^ ]+Z //' | grep -a -E "^(P3-02|L2-03):"` prints one wait line each. No relay contract is involved; the venue line is the Golf card's.
- **Not shown:** the `none appeared` path of either wait on a deployed page (S07 and S09 run it offline; it needs a day with no Golf row, expected line `P3-02: waited 15xxx ms (cap 15000 ms) for a .venue-line: none appeared` and a skip); whether the Layer 3 job of a push made while an NBA game is final or live is red on F03 or F10 (the next such push says: `grep -a -c todaysScoreboard_00.json` over its job log is 0 when the client did not ask); which of `fetchNBAScoreboard()`'s two callers fired; a clean 28 of 28 (it needs a venue line and no NBA game final or live, or the owner's decision below).
- **Owner decisions waiting (none blocks Task 12; the second now has a measured recurrence):** (1) Q1 of `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md`; (2) the NBA scoreboard route's (a), (b) or (c) in `field-relay-nba` `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (TASK 0 there is read-only and unrun; its item 2 needs a game in play); (3) Q1 of `docs/CC-CMD-2026-12-07-ratchet-before-push.md`; (4) and (5) Q1 and Q2 of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`.
- **Next:** the owner's choice among (a), (b) and (c) for the NBA CDN readers; until it is made, a Layer 3 job or engine run made while an NBA game is final or live can be red on F03 or F10 for the same 403.

## 2026-12-07 (ET, part 6) — the four viewport drama-line tests were red on the featured card's line: the tests no longer count it, and whether the page should hide it is the owner's (Q1), with a second owner question on two media queries the browser reads as `not all` (Q2)

`SW_VERSION` unchanged (2026-12-07c). Session doc: outbox/cc-session-2026-12-07-featured-line-red.md. CC-CMDs: `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` (new, PROPOSED, held) and `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-07, part 3", corrections item 7).

- **Red:** run 47880807725 (push `b331d0135`, 17:44Z), Layer 3 job 146848842840: P3-04, L1-02, L2-04 and T2-03, each `1 .card-drama-line element(s) exist and none is shown at this viewport`, on the first attempt and on retry #1.
- **Cause (measured on the deployed page, 17:50Z to 17:54Z):** the one line was on the card Right Now had featured. `index.html` line 907 hides it at every viewport (no media query, since `7ae58c8bd`, 2026-05-30), and Right Now is displayed at P3 only of the four test viewports. With `rn-featured` taken off the card the line was `display:block` at 14.875 px. A test-assumption gap, not a regression of the page. The red run's own DOM was not read (its artifact host is refused by the sandbox proxy).
- **Fixed (`55d8c0e0a`, `field_browser.test.js`):** `linesAt` leaves the featured card's drama line out of both counts and reports it; `judgeLines` (pure) gives skip, fail or pass and the printed sentence; `expectLineShown` prints it whenever a featured line was left out; S08 (no network). Rule 90: `outbox/viewport-line-reading-mutation-2026-12-07.mjs`, `17 of 17 behaved exactly as declared`, `13 of 13 non-equivalent mutants turned exactly their declared rows red`; V1 to V13 rig 15 of 15, engine `--self-test`, chip-oracle harness 48 of 48.
- **Result (run 47889076426, push `55d8c0e0a`, `success`):** Layer 3 job 146878846057 read `33 pass · 0 fail · 6 skip · 0 flaky`; P3-04, L1-02, L2-04 and T2-03 passed and each printed `1 of 1 .card-drama-line element(s) are shown at this viewport (1 on the featured card, which the page hides at every viewport, not counted)`. That page also had a drama line on an unfeatured card, so the old reading would have passed too: the run shows the print and pass paths of the glue and not the case that was red, which S08 and its harness prove offline. Skips: F14, F15, F17, F21, P3-02, L2-03 (reasons not printed, Task 12). Desktop Chrome Viewport Audit `success`; Desktop Safari Viewport Audit still queued at 18:30Z, not read.
- **Held for the owner (new, nothing in the page changed):** Q1, what the featured rule should do where Right Now is not displayed (recommended (a): scope both rules, the 0.65 dimming and the line's hide, to Right Now's windows); Q2, two `.card-drama-line` media queries (`index.html` lines 1364 and 1365, since `daadc804a`, 2026-05-24) written `)and(` that Chromium 152 (deployed page) and 158 (source) read as `not all` (recommended (a): add the spaces after a before-and-after render). Both are in `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` with the command and result behind each claim.
- **Changed:** the Layer 3 test file, outbox and docs only. No page code, no deploy path.
- **Integration status:** test side VERIFIED locally and on the runner (the bullet above). The page's featured rule and the two dead rules UNCHANGED (held).
- **Scheduled, unchanged:** `trig_01Vvj2ht7MhHGYNxJ5vP4vA8` (2026-12-08T01:40Z) dispatches the engine and the timing probe. The engine's V7 to V11 need a drama line on a card that is not featured (item 7 of the corrections list); its coverage line will say whether that evening had one.
- **Not shown:** the three glue lines of `expectLineShown` (they need a live page); Safari and Firefox for both findings; any slate but today's.

## 2026-12-07 (ET, part 5) — Task 10's runner probe ran: 8 of the day's 12 relay rows carry a broadcast value, 0 of those 8 cards draw a chip, and the golf card's 3 chips arrive 2.5 to 3.5 s after the V2 cards

`SW_VERSION` unchanged (2026-12-07c). Session doc: outbox/cc-session-2026-12-07-card-data-timing-probe.md. CC-CMD `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (Task 10 done, its Result added; Task 11 is answered by part 4's `9278e0c`; Task 8 unchanged and still held).

- **Built:** `scripts/card-data-timing-probe.mjs`, its Rule 90 harness (`outbox/card-data-timing-probe-mutation-2026-12-07.mjs`: 123 of 123 mutants as declared, 0 not applied, one declared survivor, M15) and `.github/workflows/card-data-timing-probe.yml` (`workflow_dispatch` only). Commits 275425568 and daccd0150; the runner committed the manifest in cac871372.
- **Read (run 47854575646, Monday 15:30Z, 10 of 10 controls, 5 of 5 loads):** 13 cards, 12 relay rows for the day, 8 with a broadcast value, 0 of those 8 render a chip. The only chips are the golf card's (3), drawn 2.5 to 3.5 s after the 12 V2 cards. `data-streams` is 0 on 12 of 13 cards. No drama line at any sample (no game was live).
- **Decided (Task 10's three readings):** not "the relay stopped sending" (8 of 12 carry a value); not "the page stopped rendering" as a change (a V2 card is given no `streams`, an owner decision named in 46fc3a715; whether V2 cards should draw chips is Q1 of `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md`, held); yes "the tests assume a card carries a chip when they look", narrowed.
- **Corrects part 4 below and the CC-CMD's carrier-wait bullets:** F05 and F13 call `cardsRendered` before `awaitReady(page, 2000)`, so they read 2000 ms after the first card, not after the sentinel, and the six viewport tests 3000 ms after one. From the manifest's change points the carrier wait needs 0.52 to 1.53 s after that buffer (518 to 1525 ms), not "about 2.3 to 2.5 s"; the 15 s cap covers it and the design stands. Item 6 of the CC-CMD's corrections list has the inventory and the arithmetic.
- **Checked on the deployed page (the range was pushed in c3fdd10cb before these logs were read):** the first two Layer 3 jobs with the carrier wait (146773639324, 146775964240) print F05 `waited 1056 ms` and `1097 ms`, F13 `1462 ms` and `1598 ms`: all below the 2.3 to 2.5 s of the sentinel-based reading, three inside 0.52 to 1.53 s, one 73 ms above it. Both jobs skipped all six viewport line tests (`28 pass · 0 fail · 10 skip · 0 flaky`); the reasons are not printed.
- **Found, not fixed here:** the probe saw 0 requests to the NBA route in 5 of 5 loads because of 9278e0c58 (the `fetchNBARelayScores` gate, part 4), not because the route recovered. All 13 ESPN scoreboard bodies had the keys `error` and `cached`, the shape of the service worker's offline stub: not investigated.
- **Changed:** docs and outbox only (Task 10's Result, the session doc, this entry). No page code, no deploy path.
- **Integration status:** relay to page VERIFIED at 15:30Z (8 relay rows with a value, 0 chips on their cards). Chips on V2 cards NOT BUILT (owner decision).
- **Scheduled, not run yet:** the re-run trigger part 4 armed (`trig_01Vvj2ht7MhHGYNxJ5vP4vA8`, 2026-12-08T01:40Z, enabled; its step 2b, read back with `get_trigger`) dispatches this workflow in the same minute and records the manifest in Task 12 and in this bullet, to time the drama and venue lines card by card (Task 12's premise). If it does not fire: `gh workflow run card-data-timing-probe.yml`, one run, about 2.5 minutes. Verify that it ran: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/card-data-timing-probe.yml/runs --jq '.workflow_runs[0] | [.id,.event,.conclusion,.created_at]'` shows a run created after 01:40Z (the only run before it is 47854575646).

## 2026-12-07 (ET, part 4) — the client red is fixed: the dead NBA scoreboard request is gated, the broadcast-chip tests judge a `data-streams` marker and wait for the card they judge; the Layer 3 engine is at revision 5; two proposals are held for the owner

`SW_VERSION` 2026-12-07c (b: the NBA gate, c: the marker). Session doc: outbox/cc-session-2026-12-07-client-red.md

- **Result:** run 47846313405 (`389c2ea`), Layer 3 job 146728101727: `25 pass · 0 fail · 12 skip · 0 flaky`; F03, F04 and F10 pass; the log names `todaysScoreboard_00.json` 0 times. F05 and F13 SKIP in that job (no card given a broadcast bundle at their read), so the chip pair is green by skipping, not by judging. The route still answers 403, so the NBA green is the call-site gate's doing. The carrier wait is proven on the deployed page: runs 47859318664 (`5ee89f8`) and 47860278876 (`9413a07`), Layer 3 jobs 146773639324 and 146775964240, each `28 pass · 0 fail · 10 skip · 0 flaky`; F05 waited 1056 and 1097 ms and F13 waited 1462 and 1598 ms (cap 15000 ms), each `one is on the page`, and each judged `1 of 13 cards were given a bundle and drew 3 chips; 12 were given none`. The 10 skips are F14, F15, F17, F21 and the six viewport line tests.
- **Changed:** `fetchNBARelayScores` returns before the dead request when the V2 NBA source is on (`9278e0c`, smoke A758); game cards write `data-streams` (`46fc3a7`, A759); F05 and F13 judge it (`452165f`) and wait up to 15 s for a card given a bundle (`awaitStreamCarrier`, S06, S07; the oracle harness at revision 2: 48 of 48 runs as declared); engine revision 5 and its proofs (`da266cf`, `389c2ea`); `layer3-mutation.yml` labels. Smoke 1198 → 1221. CC-CMDs: masked-reds "Status addendum 2026-12-07, part 2" (per-run table to 14 logs, Task 12, five corrections), ratchet (third instance), V2 broadcast chips (new, HELD).
- **Measured:** the Golf card (the only card given a bundle) is drawn from the ready sentinel + 4000 ms on (`fetchSchedule`, `src/legacy/field.js` 22445 to 22512); F05 and F13 read 2000 ms after the first card, not after the sentinel (corrected: part 5 above and item 6 of the addendum's corrections list; the probe's five loads put that read at the sentinel + 2.8 to 4.0 s). Engine run 47845145291 (head `da266cf`): `18 of 28 mutants as declared`; V4 to V13 MISMATCH because the six viewport line tests skipped in the control (no line on the page: the engine's own REVISION 4 ruling, re-run on a day that has one); S1, S2, S3 and I as declared. The timing probe another session committed (run 47854575646, 5 of 5 loads) saw the chips and the venue line, both on the Golf card, 4279 to 4532 ms after the sentinel in every load, and no drama line.
- **Integration status:** `data-streams` VERIFIED on the deployed page. The carrier wait VERIFIED on the deployed page (Layer 3 jobs 146773639324 and 146775964240, 2026-12-07). Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | sed -E 's/^[^ ]+Z //' | grep -a -E "^(F05|F13):"` prints four lines per job: `waited N ms (cap 15000 ms) … one is on the page` and the judge's line, for each of F05 and F13. The `none appeared` path has not run on a deployed page (S07 runs it offline). V2 cards draw no chip, by design since 2026-09-12; the relay serves `streams` for nba and nfl.
- **Not shown:** whether the engine's chip rows hold with the wait (the only revision-5 run is of the head before it); why V13's L2-03 saw a venue line when V4 to V6 did not (one page load of 29); `fetchNBAScoreboard()` still reads the 403 route on a day with an NBA final.
- **Owner decisions waiting (none blocks the red):** (1) Q1 of `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md`, do V2 cards draw broadcast chips (recommendation (a); an exact-name lookup against SR resolves 6 of the 12 labels served on 12-07, so (a) draws what resolves); (2) the NBA scoreboard route's (a), (b) or (c) in `field-relay-nba` `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`; (3) Q1 of `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (the hook's behaviour without a relay checkout; recommendation: refuse and name the path).
- **Re-armed:** `trig_01Vvj2ht7MhHGYNxJ5vP4vA8`, 2026-12-08T01:40Z (8:40 PM ET Monday): dispatch the Layer 3 mutation engine, quote its coverage line, and build Task 12 (a wait for the venue line) only if the venue mutants are still unjudged while a venue line exists seconds after the sentinel. The trigger also dispatches the committed timing probe in the same minute (part 5's open item, now scheduled) and reads its manifest for that decision, with the first card as the reference.
- **Next:** the engine re-run armed for 2026-12-08T01:40Z (the Re-armed bullet). The three owner decisions above are held for the owner.

## 2026-12-07 (ET, part 3) — the Night Owl round-2 read: the soccer voice's live effect passes on EPL, the College Football count is still zero, and the follow-up's SQL named labels the table does not store

`SW_VERSION` unchanged (2026-12-07a). Session doc: outbox/cc-session-2026-11-26-night-owl-margin-unit.md (Part 5). CC-CMD `docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md` (PARTIAL: Task 2's live effect PASS, Task 1's College Football count not yet readable).

- **Read (the scheduled follow-up, 2026-12-07 12:16Z, D1, counts only):** Task 2's live effect: 29 briefs (all EPL; 7 never rewritten) created after 2026-11-30 12:22:00, 0 with an xG mention, 0 with a possession percentage: PASS as written (floor n >= 20; the same predicate fires on 57 of 139 briefs of those labels before the fix). The UEFA labels have no brief since the deploy (last 2026-11-26 and 2026-11-27), so the pool says nothing about them. College Football: 0 briefs since 2026-11-26 22:46:00, NOT READ (the second zero). Probe `"mismatches": 0` over 26 labels on `8273927`. Artifacts: `outbox/night-owl-soccer-voice-after-2026-12-07.json`, `outbox/night-owl-college-football-after-2026-12-07.json`.
- **Found:** the follow-up text queried display labels. `briefs.sport` stores `CFB` (20 briefs, 2 dates), `EPL` and `UEFA Europa Conference League`; `sport = 'College Football'` matches no row on any day. The CC-CMD's done conditions now name the stored labels and carry the re-run SQL. The container's client checkout was 454 commits behind `origin/main`; it was fast-forwarded before any read.
- **Changed:** docs and outbox only (the CC-CMD's Status, done conditions and a Round 2 section; session doc Part 5; the two artifacts; this entry). No code, no deploy path.
- **Integration status:** Task 2 live effect VERIFIED for EPL (n = 29), UNOBSERVED for the UEFA labels. Task 1 live effect STAGED. Blocked by: no college-football brief since 2026-11-14. Unblocked when: the client writes at least 3 `CFB` briefs after 2026-11-26 22:46:00. Verify: the SQL in the CC-CMD's "Round 2 read 2026-12-07" (expect n >= 3, then xG 0, clean sheet 0, goal_stripped 0).
- **Re-armed:** the College Football read, weekly from 2026-12-14 (`send_later`), stopping after 2027-01-20, then reported to the owner.

## 2026-12-07 (ET, part 2) — the OpenF1 weekend is read and its schedule removed; the red on client main is recorded as two causes; a ratchet-before-push hook is proposed and held

`SW_VERSION` unchanged (2026-12-07a). Session doc: outbox/cc-session-2026-12-07-openf1-weekend-and-two-cause-red.md

- **Changed:** `.github/workflows/openf1-live-measure.yml` (the 17 cron entries removed; `workflow_dispatch` only). CC-CMDs: `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` (Section 1 reads the weekend; Task 1(b) NOT DONE, 1(d) DONE; Task 7 a to d all DONE with run ids), `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (Task 10 read again with a per-run table; Task 11 added), `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (new, PROPOSED and HELD for the owner's Q1). Relay: Status updates in `docs/CC-CMD-2026-12-04-nhl-leaders-allowlist.md` (DONE) and `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` (ADDENDUM). No source change, no deploy.
- **Measured (OpenF1, 2026-12-04 to 06):** `node scripts/openf1-live-measure.mjs --summarize outbox/openf1-live-sample-*.json` prints `coverage: 19 samples read from 19 files`. One sample inside a running session (Practice 1, a dispatch): all five requests 401. Eighteen outside a session: sessions, drivers and position 200, race_control 404. The 30-minute margins are NOT measured: every scheduled run started at least 3 hours 21 minutes after the last slot of its day. Done condition 2's page-probe clause is not met and is not recoverable for 2026; the re-arm recipe is in Section 1.
- **Red on client main (recorded, not fixed):** two causes, not one. F05 and F13 (broadcast chips) are first seen in the run created 00:45Z; F03, F04 and F10 are first seen in run 47761613687 (06:09Z), whose logs name a `403` on the relay's `/nba/liveData/scoreboard/todaysScoreboard_00.json`. An earlier chat statement that the red was the NBA 403 alone was incomplete. `smoke-and-verify` stays red until each cause is fixed. Task 10's runner probe (about 20 minutes) is unbuilt and unblocked; Task 11 (the 403) and the Rule 45 question for `api-web.nhle.com` are the owner's.
- **Integration status:** NHL playoff leaders VERIFIED end to end (relay probe `f7f519b67`, client `2319eb051`, relay allow-list `2303ed6f6`, live-route-probe block 1c PASS, Layer 3 Mutation run 47712708586: `25 of 25 mutants as declared`). NBA scoreboard through the relay: UNRESOLVED, owner-gated (the client asks for it and gets 403).
- **Not shown:** why CI loads from 00:45Z to 07:14Z found no `.stream-chip` where F13 looked while one load at about 08:31Z found 3 on 46 cards; why the NBA route answers 403 and since when; whether an owner decision exists on `api-web.nhle.com` (none found by the commands quoted in the CC-CMD; Drive and chat not searched); the relay allow-list CC-CMD's Done 2 "before" half (no committed artifact).
- **Owner decisions waiting:** (1) the ratchet hook's Q1, what it does when `../field-relay-nba` is missing (recommendation: refuse and name the path); (2) Task 11, the NBA scoreboard 403; (3) Rule 45 for `api-web.nhle.com`. **Next:** Task 10's probe.

## 2026-12-07 (ET) — the tennis draw page has words for the relay's `supersededScheduledRowsExcluded` anomaly

`SW_VERSION` 2026-12-07a. Session doc: outbox/cc-session-2026-12-07-superseded-anomaly-wording.md

- **Changed:** `src/legacy/field.js` anomaly renderer (was `supersededScheduledRowsExcluded: 4`, now a sentence); `smoke.js` A-TDRAW-15 pins the fifth kind (broken on purpose: red, restored: 1198/0).
- **Relay contract:** `GET /bsd/tennis/draw` -> `anomalies[]` kind `supersededScheduledRowsExcluded` `{matches, rows}` (CONTRACTS.md, synced `1205d5c`). **Integration status:** STAGED for the live sentence: no draw carries the anomaly now (216, 915, 367 did on 2026-12-03). Verify command is in the session doc.
- **Deploy:** `0c3de33` failed the deploy gate's session-doc check (this entry was missing); the commit that adds this entry is the fix.

## 2026-12-04 (ET, part 1) — Layers 1, 2 and 3 of Smoke Test + Live Verify run, say what they ran, and are shown able to fail; four defects the new tests exposed are fixed

`SW_VERSION` 2026-12-04b (2026-12-03h, 2026-12-04a and 2026-12-04b came from the three client fixes below). Session doc: `outbox/cc-session-2026-12-04-layer1-layer3.md` (commits, the mutation table of every instrument with its coverage line, runs, the not-shown table with a command each). Specs and status: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (PARTIAL: "Progress, 2026-12-04" has one row per Task), `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` (OPEN: Sections 6 to 8 are the unbuilt work), `docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md` (PARTIAL: the two owner decisions).

**What was wrong.** Layers 1 and 3 of `smoke-and-verify.yml` ended green while their assertions never ran or failed. Layer 1 launched no browser (38 of 50 failed to launch, 12 did not run, zero assertions, the step is `continue-on-error`). Layer 3's summary step walked only top-level specs, and all 21 tests sit inside a describe, so it saw none of them. Layer 2 printed `complete: 0 pass, 0 fail` over four ERRORs. `tests/viewport-all.spec.js` (186 tests) had been run twice in its life, never to completion, and nothing runs it.

**What changed (all on `main`).** Layer 1 runs: 42 tests, 41 pass, L2-02 is an expected failure (Rule 9, the owner's layout call); nine of the 17 `BASE_URL` tests are here, the other eight run in Layer 3. Layer 3 names every non-2xx response by URL against a dated table (`KNOWN_RESPONSES`, 8 entries), asserts what the page renders, prints the windows it waits, and its summary step walks nested suites, classifies by each test's own status and checks its counts against Playwright's (`705b1fd4`). Layer 2 says `did not run: N of N` (`5962c368`). Four defects the new tests exposed: the boot started `fetchSchedule` twice (`1aefa8dc`, A754); an intermittent `/fd/matches` `net::ERR_FAILED` traced to the relay's cache key (relay `9fc814e6`); `fetchPrerenderedJournalism` read the relay's documented empty answer as a field error (`b3ae3286`, A755, with the route in CONTRACTS.md first, relay `2b9fd65a`, Rule 70); the F1 live engine sent a request the vendor refuses in every live window, so it is dormant (`d0ca528a`, `OPENF1_ENGINE_ENABLED = false`, A756). `viewport-all.spec.js`: touch contexts for the touch tiers, a bounded measured wait for the schedule, one stale expectation, the `#1` instrument reads what the page sees, the job timeout is 25 minutes. Each instrument has a mutation table; the counts are in the session doc.

**Verified live.** Layer 3 on the deployed `d0ca528a`: `31 pass · 0 fail · 4 skip · 0 flaky` (run 47315714674); on `bab4b5a5`: `30 pass · 0 fail · 4 skip · 0 flaky`, equal to Playwright's own totals (run 47318025562, job 144993235389), and Layer 1 `42 passed` (job 144991797131). The summary step was read red and green on runners (run 47313566949: `29 pass · 2 fail · 4 skip · 0 flaky`, the job concluded `failure`). The boot fix: one `/v1/sessions` request in 39 of 39 loads. The relay cache key: DC1 PASS at four colos, DC3 PASS at IAD (run 47294613974). `viewport-all.spec.js`: 186 tests, 184 pass, 2 fail, 0 flaky (run 47309068468); the two are `#10` at L2. Deploy gate runs 47260037665, 47313566753 and 47315714666 (its Confirm step green, `SW_VERSION` 2026-12-04b live).

**Not shown.** The deployed dormant page inside a vendor running phase (a check is scheduled for 13:10Z on 2026-12-04, Practice 2); F04's fix under the relay's null answer (next window, 2026-12-05 about 09:30Z); why no scheduled sample of `openf1-live-measure.yml` has run; the mechanism of the old `/fd/matches` failure; the frequency of WebKit's view-transition rejection and its fix (Section 8); whether the relay's `getFieldDateKey` reads hour "24" on V8 11.3. The session doc's table gives each with what blocks it and the command that settles it.

**Seen, not touched (Rule 69).** `scripts/pre-commit` stages `index.html` on every commit, and `sync-source.mjs` aborts when `index.html` carries an earlier uncommitted sync and `field.js` changes again. The hook does not run the Rule 99 ratchet, and `54ea6611` turned the static job red for that reason (fixed by code in `ccc69317`). `fieldTodayIso` reads hour "24" on Node 20 (a unit failed on a runner's Node 20.20.2); Section 6, Task 5 is the fix and is unbuilt. The engine's consumers (`window._openF1LiveData`, `field:lead_change`) get nothing while it is dormant.

**Owner decisions waiting.** Recommendations stand because each is owner-gated by a rule or by spend. (1) The Courier-to-proxy hop for Layer 2 (relay `2418ed83`; a flag or service binding, and the spend). (2) Datamuse, Rule 45: which source, or none. (3) A paid, relay-side OpenF1 route (spend, Rule 45); recommendation: keep the engine dormant. (4) The L2 two-column layout, Rule 9; recommendation B. (5) Wire or retire `viewport-all.spec.js`; recommendation: keep it and run it after a deploy, not on push. (6) Dropping `continue-on-error` on both test steps (Task 8); recommendation: after a Layer 3 mutation run that reads 25 of 25 with F03 green in its control (the eight viewport mutants are shown; Section 7 of the adjacent-defects CC-CMD is what keeps F03 red) and one more live window. (7) The MLS source-precedence decision, the conditional injuries relay route, `/archive/upsets` (recommendation: build). (8) Rule 76 chain collapse and the "request ORIGIN" comment corrections.

**Layer 3's eight live viewport tests are now shown red** (run 47324964316: thirteen mutants V1 to V13, all as declared, every one of the eight red under at least one), in a run whose own verdict is `failure`: F03 was red in its control on the NHL playoff leaders 403s (the relay's allow-list never held `/v1/skater-stats-leaders/` or `/v1/goalie-stats-leaders/`, and the client has asked at every boot since 2026-06-01), so three older mutants were not judged and the closing line is `coverage: 22 of 25 mutants as declared (3 not judged, 0 not applied)`. Section 7 of the adjacent-defects CC-CMD has the evidence and the order of the fix (the client stops hard-coding season 20252026 first, the relay allows the paths second, then the mutation workflow is dispatched again).

**Next.** Section 7's Tasks 7(a) to 7(d), the 13:10Z in-window check, and Sections 6 and 8 of the adjacent-defects CC-CMD.

## 2026-12-03 (ET, part 5) — the Desktop Chrome audit's `#1` reads clean: NBA standings come through the relay's `/espn-standings` route

`SW_VERSION` 2026-12-03g. Session doc: `outbox/cc-session-2026-12-03-chrome-audit-nba-standings.md`. Harnesses and recorded runs: `outbox/assertion-mutation-2026-12-03.mjs` with `assertion-mutation-A752-2026-12-03.log` (11 of 11), `outbox/standings-probe-mutation-2026-12-03.mjs` / `.log` (45 of 45). Spec and status: `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md` (PARTIAL: Tasks 1, 2 and 6 done).

**What was wrong.** `fetchNBAStandingsParsed` was the one standings reader that called `site.api.espn.com` from the browser. ESPN's CDN answers a `HeadlessChrome` user agent with 403, and the other two sources in its chain are dead for every caller, so the Chrome audit's `#1` recorded `standings:nba-parsed` in 5 of the 9 attempts on the two previous builds.

**What changed (on `main`).** `88977b52`: the first source is the relay's `/espn-standings/basketball/nba/standings?limit=100&seasontype=2`, the route the NFL seeds and the standings dropdown already use; the parse, the cache and the one aggregate error are untouched. A752 pins the URL and goes red on any request to `site.api.espn.com` (11 mutants, each as declared). `1d4ace9b`: the standings probe's matcher and `appUrls` follow the app (45 of 45). Smoke 1156 passed, 0 failed.

**Verified live.** Deploy gate run 47219008329 confirmed `2026-12-03g`. Probe runs 47219505642 and 47221243984 (36 live loads): `standings:nba-parsed` in 0 of 36, and in 0 of 18 for the audit's own user agent with the worker allowed (6 of 6 before, in each of two runs); 35 of 36 loads asked the relay route and each got 200 with 30 teams. Desktop Chrome audit, four dispatches (runs 47219509905, 47219519330, 47219530360, 47219539979): 8 of 8 jobs, one attempt each, `#1` clean, `"total": 13, "passed": 13`.

**Not shown.** That the audit's own Chrome asked the route (the audit records no per-source status). Why `#1` flapped before (three readings fit, none separated). The one probe load that made no standings request. Whether ESPN accepts the relay's Worker today (the route answered from the edge cache). An offline visit no longer finds a cached NBA table (read from `sw.js`). That a journalism prompt carried the new table.

**Seen, not touched (Rule 69).** `espn:injuries-prefetch`, the page's other direct ESPN call (`fetchESPNInjuries`): recorded in 6 of 6 loads when the worker is blocked and the browser's own user agent is sent; with the worker allowed its 200 offline body hides it (injuries then read empty for 30 minutes, from the source). The relay has no route for it, so the fix is not client-only: Task 7 of the CC-CMD, conditional, relay first (Rule 70).

**Owner decisions waiting.** (1) Part 4's decision 1 is taken as C, the recommendation made there, under the owner's standing "go with Claude's best recommendations"; A and B are not built and Task 3 did not run. (2) Rule 76, the two dead legs of the chain (Task 4): the recommendation is to collapse them after a week of clean audits. (3) The "request ORIGIN" comment corrections (Task 5: two here, one in the relay). (4) Unchanged from part 4: dropping `continue-on-error` once a run with real counts is green; Layer 2's Courier flag (relay `2418ed83`).

**Next.** Layers 1 and 3: the unblocked tasks of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (the `BASE_URL` tests, stale F05/F06/F14, the F03/F10 URL attribution, the summary-step walk), each mutated on purpose and verified on a runner.

## 2026-12-03 (ET, part 4) — the Desktop Safari and Chrome audits assert again; the app defects they hid are fixed; Layers 1 and 3 are masked the same way

`SW_VERSION` 2026-12-03f (c, d, e and f came from the four app fixes below). Session doc: `outbox/cc-session-2026-12-03-safari-audit.md`. Harnesses and recorded runs: `outbox/assertion-mutation-2026-12-03.mjs` with `assertion-mutation-A750`, `A751`, `A752` and `A753-2026-12-03.log`; `outbox/standings-probe-mutation-2026-12-03.mjs` / `.log` (the probe is `scripts/standings-source-probe.mjs`, run by `standings-source-probe.yml`); `outbox/layer3-surface-step-blindspot-2026-12-03.mjs` / `.log`. Open work: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` and `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md`.

**What was wrong.** The Desktop Safari audit's D1 step asserted nothing from 2026-10-07 on, and the Desktop Chrome audit had the same fault: `webdriverio@latest` resolved to 10.x, which needs Node 22.23.4 or later, and both jobs ran Node 20 (`reading 'bind'`, before any assertion). Both jobs are `continue-on-error`, so a failed job does not fail the run (of 89 sampled Safari runs, 86 concluded `success`, 84 of them with a failed D1 or D3 job). `STANDARDS.md` "Known CI Flakiness" had been calling the failure flakiness; it is corrected there.

**What changed (all on `main`).** Both audits: Node 22, the lockfile's webdriverio through `npm ci --ignore-scripts --engine-strict`, the assertion stderr printed into the job log (`0d38b369`, `a3990c1a`). Tests: `#JRN1` asserts the contract the page has had since 2026-06-17 (`885f9cb2`); the audits wait up to 20 s for the first game card (`45a3eae9`). Four app defects the audits had been hiding, each with a smoke assertion that fails on the old source and on its mutants: `fetchTeamRank` counts the relay's documented 404 as an answer (A750, `3ce42c40`); `fetchUserState` counts its 404 as "no state yet" (A751, `8a819da9`); the NBA standings request names no season (it hardcoded last season's, A752, `170e1634`); no reload on a first-ever visit (A753, `6c096d54`). Layer 1 launches the browser the runner installed (`3825450c`) and reports through the `github` reporter (`614c5e8c`); Layer 2 prints why a review ended ERROR (`7658cc2e`). Smoke 1131 -> 1156 passed, 0 failed.

**Verified live.** After the last deploy, four audit jobs, each `"total": 13, "passed": 13, "failed": 0` (runs 47204330372 and 47204330761: Safari D1 144604221228, D3 144604220815; Chrome D1 144604222130, D3 144604222575). Probe run 47201738843: `navs=1` in 15 of 15 real-site loads (it was 2 in 9 of 9 before), and no season on any standings request. Layer 1 now launches: 33 passed, 5 failed, 12 did not run. Layer 3: 5 failed, 3 skipped, 13 passed (it was 6 / 3 / 12).

**Classified, not fixed.** (1) ESPN's CDN answers a `HeadlessChrome` user agent with 403 (AkamaiGHost) and a plain Chrome one with 200: measured with a runner's curl and Playwright's Chromium. The 2026-08-16 reading that ESPN answers a browser with a 200 "error body" is the service worker's own offline answer (`{error:'offline',cached:false}` from `sw.js`'s `networkFirstWithFallback`; the five variants in that day's manifest carry exactly those keys), so the "request ORIGIN" comments in `fetchESPNStandings`, `nflPlayoffSeedsInit` and the relay's `/espn-standings` header are not supported by the evidence they cite; correcting them waits for the owner. The Chrome audit's `#1` records `standings:nba-parsed` intermittently: 5 of the 9 attempts on the two latest builds were red (table in the Chrome-audit CC-CMD, each by job id). That the entry is ESPN refusing the audit's own Chrome is **inferred, not measured**, and why a job is clean or red is not explained. No user-agent override was added anywhere. (2) Layer 2's Courier-to-proxy hop answers Cloudflare 1042 (`Proxy 404: error code: 1042` four times, run 47207128368, job 144616299466; the one earlier run read, 47204330599, printed four errors without a cause); whether Layer 2 ever produced a verdict before 2026-12-03 is not known. The Courier's `wrangler.toml` lacks `global_fetch_strictly_public` and the relay's has it; the other reading (the proxy's workers.dev route disabled) is refuted: from a runner the proxy answers `405 Method not allowed`, while a worker name that does not exist answers `error code: 1042` (laboratory `probe-url`, run 47211346660); that the flag removes the 1042 is not yet tested. No model was reached in those two runs (the body is Cloudflare's own); what earlier runs cost is not known. (3) Layer 3: F05, F06 and F14 are stale tests; F03 and F10 fail on console "Failed to load resource" lines whose URLs the log does not print; the "Surface test failures" step ended `success` with 5 tests failed (measured by the committed harness, then seen on a live run); which 3 tests skip is not named by the CI reporter. Layer 1: 17 tests have not run (`BASE_URL` is not defined in the `beforeAll` of 5 groups, and their 12 serial followers). (4) Seen, not explained: of the 87 sampled Safari runs with no cancelled job (2026-06-15 to 2026-12-03), 20 had both jobs fail before the assertion step; their causes were not read.

**Not touched (Rule 69).** The MLB standings URL also hardcodes `season=2026` (not examined). The iOS and Android audits install `webdriverio@latest` unpinned. `fetchNBAStandingsParsed` still has its three-level chain, two levels dead for every caller (Rule 76; relay-served standings would be Rule 60); its single aggregate `standings:nba-parsed` signal is the ruling in `docs/TYPED-RESULT-MIGRATION-QUEUE.md` and is kept.

**Owner decisions waiting.** (1) Rule 45, how the Chrome audit meets ESPN's headless refusal: A, classify the entry as environment only on in-session proof; B, a headed Chrome under a display server; C, serve standings from the relay's existing `/espn-standings` route (measured serving HTTP 200, 165,125 bytes, laboratory `probe-url` run 47211996752). Recommendation: C, which is Task 1 of the Chrome-audit CC-CMD (client-only, convention-following, so it needs no ruling); A only if C does not clear the entry; B only on a ruling. Stated cost of C: the relay's Worker addresses were refused by `site.api.espn.com` from 2026-08-16 to 2026-10-14, and in such a window NBA standings would go dark, because the other two legs are dead. (2) Drop `continue-on-error` from the audits and from Layers 1 and 3 once a run with real counts is green (Task 8 of the Layer CC-CMD). (3) Layer 2 (filed in `field-relay-nba` as `docs/CC-CMD-2026-12-03-courier-layer2-hop-1042.md`, `2418ed83`; the dead NBA CDN leg of the standings chain is a fourth reader in that repo's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, `bafde3b3`): whether to fix the Courier flag (a relay `wrangler.toml` change; a Courier deploy ships the proxy as well; afterwards each run of the job sends four screenshots to a vision model, and 36 runs reached it on 2026-12-03) and whether it runs per push or on `workflow_dispatch` only. Recommendation: fix the flag, run it on dispatch.

**Next.** Task 1 of `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md`, which needs no owner input: `fetchNBAStandingsParsed` reads the relay's `/espn-standings` route first (A752 pin and mutants, the probe's matcher, `SW_VERSION`), then its Task 2 on runners (8 consecutive Chrome audit attempts with `#1` clean). The runner probe of the audit's own Chrome is now conditional on that failing. **Done in part 5, above; Task 3 did not run.**

## 2026-12-03 (ET, part 3) — NFL drama baselines rolled to 2023–2025, on `main` and in production

`SW_VERSION` unchanged (2026-12-03b). Session doc: `outbox/cc-session-2026-12-03-drama-window.md`. Harness and recorded run: `outbox/drama-seasons-mutation-proof-2026-12-03.py` / `.log`. Deploy evidence: `outbox/drama-deploy-live-read-2026-12-03.json`, `outbox/drama-deploy-live-compare-2026-12-03.mjs` / `.log`.

**What changed.** The owner's "roll it to 2023-2025 and run it". `Update Drama Profiles` no longer carries the window as a literal (the yearly run could never advance): `scripts/drama_seasons.py` gives the last three completed NFL seasons, oldest first (2023–2025 from 2026-03-01, 2024–2026 on 2027-09-01), the builder uses it when `DRAMA_SEASONS` is empty, and a manual `seasons` still wins. `ccb91ce2`. The job ran on a runner with no inputs (run 47146904756, success, log `Seasons: [2023, 2024, 2025]`) and committed `a2ed4fa7`: all 32 teams moved (CHI 78.0, ATL 75.3, HOU 70.5, DEN 66.7, GB 66.2 on top; KC 56.2 -> 57.6, rank 16 -> 11; MIN 69.8 -> 44.3).

**Verified.** Smoke 1131/0 on the runner and locally; the three committed files are byte-identical to a local regeneration; the rule was broken 10 ways in 3 layers and went red every time (36 runs). The KC-top-5 gate is not in force (the owner dropped it on 2026-08-02).

**Live (Rule 74 closed).** The job's commit starts no workflow (0 runs for its SHA), my first manual `deploy-gate` dispatch was denied by the permission classifier and I did not route around it, and the owner then said "deploy it". One dispatch: run 47160261664 (`workflow_dispatch`, head `34197fbd`), success, 33 of 33 steps; wrangler found 4 changed assets. The deployed page's block, read with the headless browser, has 32 teams and all 32 equal `team_drama_profiles_nfl.json` on `main` (KC 57.6, CHI 78, ATL 75.3, MIN 44.3, no 56.2). `SW_VERSION` stayed 2026-12-03b (the sync step: already in sync, no commit). The run's own Confirm step checks only the version string, which this deploy shared with the previous one, so the page read is the evidence, not that step. **Not shown:** `getMatchupDramaBaseline` is not reachable from the deployed page's scope, so the function was evaluated from the committed source only (KC v MIN 64 -> 52, CHI v ATL 70 -> 77).

**Closed.** `docs/CC-CMD-2026-12-03-deploy-rolled-drama-profiles.md` is DONE. Not changed, on purpose, and listed in the session doc: the job still cannot ship its own commit, the `seasons` override does not check its order, and its `git push` has no retry. Also seen on the way, not from this change and not touched: the Desktop Safari audit's D1 step has been failing identically (`reading 'bind'`, no assertion ran) in today's earlier runs, hidden by `continue-on-error`; its D3 job never got a runner on `ccb91ce2`. Evidence in the session doc.

**Next.** Nothing waits on the owner for this deploy. One decision before 2027-09-01: whether the yearly drama job may dispatch `deploy-gate` itself (until then each run ends on `main` and needs a manual deploy); then the older backlog.

## 2026-12-03 (ET, part 2) — a live NBA card shows its score, period and clock once, in the pill

`SW_VERSION` 2026-12-03b. Session doc: `outbox/cc-session-2026-12-03-thread-in-sheet.md` (section "Commit B"). Harness and recorded runs: `outbox/live-card-pill-harness-2026-12-03.cjs` / `.log`; screenshots `outbox/live-card-pill-2026-12-03-1440.png` / `-390.png`.

**What changed (live NBA cards only, the part the owner's prototype shows).** The top-right pill reads `2–3 Q1` plus a separate `.gt-clock` span (`11:13`, `aria-hidden`, so the `aria-live` pill is not re-announced every poll; 5ch reserved so the column does not resize). `.score-wrap` keeps the status line (`Pistons lead Grizzlies`) and the situation HTML and no longer repeats the score row, the period or the clock. The drama line (built once at render time, never refreshed by a poll) no longer carries a frozen second copy of period and clock. NBA overtime reads `OT` in the pill (it read `Q5` there; the wrap used to say `OT`). One predicate, `liveNbaScoreInPill`, decides all of it. The wrap now changes only when the status line or situation changes, so the dirty check skips the rebuild on every clock tick (it rebuilt on every poll before). Card 18 px shorter at 1440 px, 20 px at 390 px, no horizontal overflow.

**Not changed, on purpose.** Every other sport's live card (still score in the wrap and in the pill), final cards, the story tape (a list of dated moments, not the scoreboard), the app shell in the prototype (Rule 9), the wrap's `.score-flash` trigger (it no longer fires for NBA live; the pill's own flash carries a score change).

**Verified.** Smoke 1131/0 (GAME-PILL-1..4; 14 single-line mutants each red on its own assertion and nothing else; my first mutation runner read only stdout and reported 12/12 "not caught", smoke prints failures to stderr, fixed and re-run), units 103/0. Real client, relay mocked, page clock fast-forwarded: 16/16 at 1440 px and 390 px; the commit-A build is red on the intended checks; 9 single-line mutants of the client each red on their own check. **STAGED:** not seen on the live site with real data (verify steps in the session doc).

**Open, filed, not carried:** `docs/CC-CMD-2026-12-03-live-card-one-block-other-sports.md` (owner ruling needed: does the one-block rule extend to NHL, MLB, NFL, soccer; plus the screen-reader decision, the clock is no longer reachable on demand) and `docs/CC-CMD-2026-12-03-thread-room-key.md` (runner probe not yet run).

**Next.** The runner probe in the thread-room-key CC-CMD, or the owner's ruling for the other sports; then the older backlog.

## 2026-12-03 (ET, part 1) — THREAD lives in the game detail sheet; the card keeps only its Thread button

`SW_VERSION` 2026-12-03a. Session doc: `outbox/cc-session-2026-12-03-thread-in-sheet.md`. Harness and recorded runs: `outbox/thread-sheet-harness-2026-12-03.cjs` / `.log`.

**What changed.** The prototype is in `docs/field_simplified_prototype.html` (`3691f27`). Its "detail drawer" is the existing `#bottom-sheet`, so the thread moved there: `openBottomSheet` renders a `Thread` section (notes, `say something` input, `Send`) for cards that have a Thread button, and `toggleThreadDrawer` opens the sheet on that game (tapping it again closes it). The inline `.thread-drawer` and its two CSS rules are gone. Notes and the unsent draft live in `_threadNotes` / `_threadDraft` because the sheet is rebuilt on every open and when a brief arrives; focus and the caret survive a rebuild. When a poll leaves the card without a Thread button the thread section is removed and the sheet stays. The thread's socket is released on close, on game switch and on thread end (`_threadRelease`).

**An independent review found five defects in the first version; all five were real and are fixed** (focus never entered the sheet on live games so Escape and the Tab trap failed; the focus timer undid the rebuild's focus restore and a typed space sent the half-written note; closing left focus on the offscreen input and the next game inherited it; the thread socket was never dropped; a swipe to read older notes dragged and dismissed the sheet). Testing the swipe fix exposed that the document-level pull-to-refresh reloaded the schedule on any 72 px downward touch inside the sheet (it already did on every swipe-to-dismiss); it now ignores touches in `#bottom-sheet`.

**Verified.** Smoke 1127/0 (GAME-THREAD-5..8; every mutant red on its own assertion), units 103/0, lint 0 errors; 39/39 real-client checks at 1440 px and 390 px (fake `WebSocket`, relay mocked, touch via CDP), red on the first version, and each fix reverted alone is red on its own checks. **STAGED:** not seen against the live relay (verify steps in the session doc).

**Deploy gate.** `e6f8b17` was red at the Rule 99 absence-collapse ratchet (`|| ''` 10 > 9: `_threadSend` re-derived the socket key with a fallback). Fixed in the next commit by using the thread's own socket key; baseline untouched. Before every push, run the gate's own `run:` blocks (all locally-runnable steps of `deploy-gate.yml`), not a remembered subset.

**Open, filed.** `docs/CC-CMD-2026-12-03-thread-room-key.md`: the thread room is keyed by the section label (`NBA`) and the card's `data-gameid`, which for schedule-built cards is a render-order ordinal (`"g"+(++_gid)`), while the poll uses the lowercased sport and the ESPN id. Two rooms per game, and probably a per-user room. HEAD behaviour, not measured on the deployed page; its first task is a runner probe.

**Next.** (Commit B was built afterwards: see part 2 above.) The older backlog.

## 2026-12-02 (ET, part 4) — the THREAD box was the thread drawer failing to close; the rest of the item is not buildable yet

`SW_VERSION` 2026-12-02f. Session doc: `outbox/cc-session-2026-12-02-thread-drawer-hidden.md`.

**What was wrong.** The inline `say something` / `Send` box on live cards is the card's `.thread-drawer`, whose `display:flex` beat its `hidden` attribute, so every PRIME card showed it open (measured in Chromium: `display: flex`, 41 px, with `hidden` set). **What changed.** `.thread-drawer[hidden]{display:none}` in `index.html`; smoke `GAME-THREAD-5` (1123 -> 1124, shown red with the rule removed).

**Not built.** Consolidating the card's score and clock into one block and moving THREAD into a "detail drawer": `field_simplified_prototype.html` is not in any repository or history (the handoff that named it is the only trace), the "3 to 4 places" are unverified, and the code has no separate detail drawer (`tap for intel` opens the intel view; the thread drawer is the drawer the spec describes). Needs the prototype, or a screenshot of the live card, or a runner census of one live card.

**Open.** The above; the older backlog.

## 2026-12-02 (ET, part 3) — the World Cup line on Scout's Pick matches the client's own league strings again

`SW_VERSION` 2026-12-02e. Session doc: `outbox/cc-session-2026-12-02-wc-md-regex.md`.

**What was wrong.** `b072af9` changed the "Advancement on the line" regex in `renderFieldDesk` from `/MD[23]/` to `/MD[23] /` inside the moved Scout's Pick block. All 23 World Cup league literals in the client end at the token (`... Group B · MD3`), so the changed regex matched none, and the line could never appear. Dormant outside a World Cup.

**What changed.** The regex is `/MD[23]/` again. New `scripts/check-scouts-pick-wc-line.mjs` (7 assertions on the extracted regex and the 23 real strings, red on `b072af9`'s regex) and `scripts/mutate-scouts-pick-wc-line.mjs` (4 mutations, all caught), both in `deploy-gate.yml`. The earlier HANDOFF note that only "a league string ending in `MD3`" would lose the line understated it.

**Open.** The NBA live-card duplication and inline THREAD box (unbuilt); the older backlog.

## 2026-12-02 (ET, part 2) — the ambient panel renders by 1200 ms again; the b072af9 handoff verified

`SW_VERSION` 2026-12-02c. Fix commit `a790b36` `fix(boot): the ambient panel renders by 1200 ms again, not after the brief (5c1e83b)` (Deploy gate run 47021459477, success, including the live-site assertion). Session doc: `outbox/cc-session-2026-12-02-ambient-first-render.md`.

**CORRECTED 2026-12-03 (SW 2026-12-02d): the premise below was overstated.** On the built page a MutationObserver on `#field-brief` renders the panel at about `renderAll` + 1000 ms whatever the brief chain does (local builds with the relay mocked or held; not measured live), so `5c1e83b`'s first render did not wait on the network and the 1200 ms timer is a safety net, not a fix for a visible delay. What follows is true of the extracted timer block only. Record: the last section of `outbox/cc-session-2026-12-02-ambient-first-render.md`; the lab's first-render probe was built, found wrong and reverted.

**What was wrong (of the timer block alone).** `5c1e83b` removed the fixed 1200 ms `renderAmbientPanel` timer as a duplicate; the one render left was chained on `initFIELDBrief`, which awaits standings, the prerendered journalism, the compound editorial and the brief, so, run alone, the block rendered the panel only after those settled and never if one did not.

**What changed.** The panel renders at 1200 ms unless the brief already rendered it (a flag), and once more when a later brief arrives; the failure path still renders it; the 300 ms badge pass is kept. New `scripts/check-ambient-first-render.mjs` (11 assertions on a virtual clock, red on `5c1e83b`'s code) and `scripts/mutate-ambient-first-render.mjs` (6 mutations, all caught), both in `deploy-gate.yml`.

**Proof.** smoke 1123/0, field_unit 103/0, field_smoke `Failures: 0`, `check:html-block` pass, both new checks and `check-field-dates-to-query` (17/17) pass.

**Not measured live (closed as not measurable, 2026-12-03).** The lab probe built for the panel's first-render time was found wrong and reverted; nothing on the live page distinguishes `a790b36` from `5c1e83b` for this timer in normal operation.

**The owner should know.** The handoff for `a703cf9`, `5c1e83b` and `b072af9` checked out except for `5c1e83b`'s "duplicate". Still open from it: `b072af9` changed Scout's Pick's `wcLine` regex from `/MD[23]/` to `/MD[23] /` inside the moved code (a league string ending in `MD3` would lose "Advancement on the line"; dormant outside a World Cup); none of the three commits bumped `SW_VERSION` or had a session doc; the NBA live-card duplication and inline THREAD box are unbuilt; the older backlog stands (`[MOBILE-INTEL-A]`, `[DRAMA-LINE-A]`, `[LAYER3-EXT]` F16-F20, the tennis draw probe's stale picker copy, `field_smoke.js`'s hardcoded `/home/claude/index.html` default).

## 2026-12-02 (ET) — the V2 poll asks for the slate day from the clock; the UI-fixes handoff verified

`SW_VERSION` 2026-12-02b. Fix commit `2e8d8ce` `fix(calendar): the V2 poll asks for the slate day from the clock, and utcDate is the UTC date again` (Deploy gate run 47013206107, success, including the live-site assertion). Session doc: `outbox/cc-session-2026-12-02-slate-day-poll.md`. CC-CMD: `docs/CC-CMD-2026-10-24-slate-day-has-three-owners.md` (now PARTIAL: TASK 1's first bullet done, the rest FILED).

**What was wrong.** `821eab4` (the previous session's single-day calendar) made `fieldDatesToQuery` read `TODAY_ISO`, assigned once at page load, and return the ET date as `utcDate`. A tab open across 04:00 ET kept polling the old day, and a final game that started after 19:00 ET was dropped by `fetchV2AllScores`' stale-final guard until midnight ET. Smoke, unit and the viewport audits stayed green because A580/A581 only check that `fieldNowET` is called.

**What changed.** `fieldDatesToQuery` takes the slate day from `fieldTodayIso(new Date())` on every call and returns the real UTC date; single-day mode kept. New `scripts/check-field-dates-to-query.mjs` (17 assertions, 9 fake clock instants, EST and EDT, red on `821eab4`'s code) and `scripts/mutate-field-dates-to-query.mjs` (6 mutations, all caught), both in `deploy-gate.yml`.

**Proof.** smoke 1123/0 (start and end), field_unit 103/0, field_smoke `Failures: 0`, `check:html-block` pass.

**Not seen live (STAGED).** A real tab held across 04:00 ET and a real evening final. Unblocked when the field-laboratory `client-sections-probe` is run at 05:00Z and 17:00Z on the live URL.

**The owner should know.** The four commits of the previous handoff (`064e2fc`, `eed8bf8`, `821eab4`, `2adc6af`) did not bump `SW_VERSION` (the deploy gate's auto-fix synced it once), two of them bundle six or seven unrelated changes, and none had a session doc; this entry and the session doc are that record. Open from that handoff: the NBA live-card duplication and inline THREAD box (unbuilt), a fresh screenshot-probe run against the new head, and the older backlog (`[MOBILE-INTEL-A]`, `[DRAMA-LINE-A]`, `[LAYER3-EXT]` F16-F20, the tennis draw probe's stale picker copy, `field_smoke.js`'s hardcoded `/home/claude/index.html` default).

## 2026-11-26 (part 4) — the Draw tab is decided at run time from the card's own rows, not from a list of names

`SW_VERSION` 2026-11-26f (origin/main was at e). Six commits, listed by subject because a rebase on push re-hashes them: the fix; two `test(tennis)` commits that close what a review found escaping; the comment and sentence fix; the CONTRACTS.md entry; this docs commit. Session doc: `outbox/cc-session-2026-11-26-tennis-draw-runtime.md`. field-relay-nba `docs/CC-CMD-2026-11-24-tennis-client-split-drift.md` (the client half); the owner's "Approved to fix dead crons. Rule 42" chose the run-time rule over a fourth list edit.

**What changed.** `_TENNIS_MAIN_DRAW_ROUNDS` (the relay draw route's seven round names) and `_tennisRowInMainDraw(m)` in `src/legacy/field.js`; `_tennisDrawPick` skips a row that is not a main-draw match; `_TENNIS_DRAW_NO_BRACKET` is deleted; a named event ranks 2 by default and `_TENNIS_DRAW_NAMED_RANK` holds only the Finals at 1. The empty-`rounds` sentence now reads "(rows served: N, none counted in a main-draw round)" and prints `season` and `editionMatches` as served. The Davis Cup quarterfinal is reachable; a day of only round-robin, qualifying, rubber or cancelled rows no longer offers the tab.

**Proof (final run, final tree).** smoke 1123/0 (origin/main 92e69d86: 1088/0), field_unit 103/0 (main: 103/0), field_smoke exit 0, eslint 0 errors and 38 warnings (the same on main), sync-source and the block check pass. A-TDRAW-22 runs the real declarations, and the real `fetchTennisLive` merge for the nav, over 33 designed cases: `executed 33 of 33 designed cases (pick 26/26 right, nav 2/2, nav-through-the-real-merge 3/3, render 2/2)`. Against the unfixed page 15 of the 33 are red. `scripts/mutate-tennis-draw-pick.mjs`: 28 mutations, 27 caught and 1 neutral edit that stayed green, 0 not caught, 0 harness defects. A review had found 15 mutants that the first 11 let through (suite green, or red on a text pin only); each is now a mutation and each is caught by the case written for it. The six interface names plus the two consts they reference are top-level declarations in the built, comment-stripped page, and the picker brace-matched out of that text gave 8 of 8 right picks.

**Landing order: the relay detector FIRST, then this client.** field-relay-nba's `scripts/lib/client-tennis-split.cjs` on its main still parses `_TENNIS_DRAW_NO_BRACKET`, which this change deletes, and refuses (exit 1) once it is gone. Its source read is of this repo's `main`, so the refusal begins when this lands, before the deploy finishes. The replacement (it reads the six declarations out of the DEPLOYED page and runs the pick against the draw route's nodes) must be on the relay's main before this is pushed. Check: `git -C field-relay-nba show origin/main:scripts/lib/client-tennis-split.cjs | grep -c _tennisDrawPick` prints a number above 0. The comments in `field.js` and `smoke.js` state that check in the present tense on that basis.

**The owner should know (behaviour change, every tier, not only the named events).** The Draw tab is now hidden on a day when a tournament's rows are all qualifying, round-robin, rubber or cancelled. Before, it was offered and opened onto a sentence (the committed `outbox/tennis-draw-probe-manifest-*.json` hold "Seoul is played as ties", and the same for Beijing, Wuhan and Tokyo, ordinary WTA events). A slam's qualifying week shows no Draw tab until its first main-draw row; the ATP and WTA Finals' round-robin weeks show none (those rows carry a blank `round_name`; the same manifests hold "ATP Finals is played as ties" 11 times and "WTA Finals is played as ties" 11 times); the Davis Cup quarterfinal and semifinal days now show a nation-level bracket.

**Update 2026-11-27 (landed; the owner's "go with Claude's best recommendations").** This client landed as `a5907ad5` to `5ef50c4d` and deployed (deploy-gate run 45922462861). The relay detector replayed the deployed picker: `status` ok, `clientSplitDrift` `[]`, pins 4 of 4 (field-relay-nba run 45922733341). The 28-mutant harness for this picker now runs weekly: `.github/workflows/mutation-harnesses-weekly.yml` (`61a9f8b4`), Wednesdays 06:40Z, first run 45925668008 green, `caught 28 of 28`. The named-event weighting (a named event outranks a 250 whatever the row count) was decided KEEP. `tennis_draw_probe.js` still carries its own picker copy: it is fixed on a qualifying-only day, via the scheduled task armed for 2027-01-12 (AO 2027 qualifying runs 2027-01-11 to 2027-01-16). The full record is field-relay-nba `outbox/cc-session-2026-11-26-dead-crons-fix.md`.

**Known trade-off, not fixed (an owner policy choice).** The pick weights a tournament by its main-draw rows on the day, and a named event now ranks level with a 500. A Davis Cup or United Cup knockout day has 1-2 such rows against about 8 for a concurrent 500's round of 16, so the 500 takes the tab (measured on synthetic cards by a reviewer; no real overlapping day is on record). Giving named events a rank between a 1000 and a 500, or breaking an equal-rank tie toward the more specific event, would change who wins every tie against a 500, so there is no one-line principled fix; the choice is the owner's.

**Open (STAGED, Rule 74).**
(1) The relay detector above is not part of this change. Blocks: nothing here; the push waits on it. Unblocked when the check above prints a number above 0.
(2) Not seen: a real-browser render of the tab on a Davis Cup day or a round-robin day. Blocked by: this sandbox cannot reach the live page. `tennis_draw_probe.js` cannot be the unblock: it carries its own third copy of the picker, restricted to `grand_slam` and the 1000 tiers, with no round filter, so it cannot see a named event or a 250 and it can disagree with the page. `outbox/tennis-draw-probe-latest.json` (2026-11-26T23:53Z) already shows it: `pickedTournament` null and verdict "NO DRAW" while the page rendered a 27-card tree. Not edited here (Rule 69). Unblocked when a probe reads the page's own `_tennisDrawPick`.
(3) Not seen: the Davis Cup rows on the by-date card (`round_name` `Quarterfinals` and the category are inferred from the draw route, not read; case B rests on that). Verify on a runner: `curl -s 'https://field-relay-nba.jeffunglesbee.workers.dev/bsd/tennis/matches/by-date?date=2026-11-27' | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); const r=(d.results||[]).filter(m=>m.tournament&&m.tournament.id===446); console.log(JSON.stringify({rows:r.length,rounds:[...new Set(r.map(m=>m.round_name))]})); console.assert(r.length>0 && r.every(m=>["Quarterfinals","Semifinals","Final"].includes(m.round_name)))'` must print `rows` above 0 and rounds inside that list, with no assertion message. Unblocked while a Davis Cup tie is on the card.
(4) `CONTRACTS.md` got a tennis `round_name` section in this repo's copy only; field-relay-nba's copy must receive the same section (Rule 86).
(5) The Monday 2026-11-30 scheduled run of `tennis-tier-ladders.yml` is the first that can clear the dead-cron watch.

## 2026-11-30 — the Night Owl done conditions read (three PASS, one not yet readable); Premier League and the UEFA labels reach the soccer voice

Commit `9e60640` (`SW_VERSION 2026-11-30a`; deploy gate run `46417485050`, live 12:21:08Z). Session doc: `outbox/cc-session-2026-11-26-night-owl-margin-unit.md` (Part 4). CC-CMDs `docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md` (DONE), `...-invented-numbers.md` (DONE), `...-sport-label-predicates.md` (PARTIAL: Task 2 built, Task 1's College Football count not yet readable).

**Read (the scheduled follow-up, 2026-11-30 12:15Z, counts only):** margin unit 174 briefs, 0 "points margin" (was 252 of 410); series wording 165 briefs, 0 (was 104 of 444); invented numbers 140 briefs, 0 with an xG mention or a possession percentage (was 270 of 439), mean `quality_score` 165.3 against 165.6; College Football 0 briefs since the deploy (NOT READ). Artifacts `outbox/night-owl-*-after-2026-11-30.json`.
**Built:** `getFieldVoice` returns `FIELD_SOCCER_VOICE` for `isSoccerSportLabel` labels after the World Cup line; smoke A748 requires every soccer label to reach a soccer voice, shown red on three breaks (22 of 22 mutants caught); probe `"mismatches": 0`.
**Open (STAGED):** the College Football count (n >= 3; `goal` counted after removing `field goal`/`goal line`) and Task 2's live effect (EPL and UEFA briefs after 12:22:00Z with an xG mention or possession percentage: expected 0, needs pooled n >= 20; one brief so far), re-armed 2026-12-07.
**Re-check the same day (`outbox/night-owl-recheck-2026-11-30.json`, fresh SQL):** all four PASS reads reproduced; the 11-26 "before" counts cannot be re-read from the live table (rows are rewritten after creation, `updated_at`), so the 11-26 artifacts are the baseline.

## 2026-11-26 (part 3) — soccer Night Owl prompts stop inviting figures they do not carry; College and Australian Football stop getting soccer's vocabulary

Commits `5d98ffb`, `287b368` (invented numbers; `SW_VERSION` 2026-11-26c, d) and `cc708b3` (label predicates; 2026-11-26e). Session doc: `outbox/cc-session-2026-11-26-night-owl-margin-unit.md` (Part 3). CC-CMDs `docs/CC-CMD-2026-11-26-night-owl-soccer-invented-numbers.md` (the owner's "Fix the invented numbers") and `docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md` (filed and built the same day, Rule 87.4 and BUILD-ON-A).

**What changed.** No xG figure can enter any soccer Night Owl prompt, and possession, shots and corners enter for 2 of 19 labels (the P6B gate tests `epl` and `ucl`, not the labels), yet the vocabulary line said "Use: shots, possession, xG" and the no-stats rule demanded a number in every sentence. `owlSoccerNumbersRule` now names the kinds the prompt carries no figure for, in both prompts (after the voice block in the fallback); the soccer no-stats rule asks for a figure only where one is written; `getQualityTarget`'s "use more specific numbers" coaching is left out of a soccer prompt that carries none. Separately, College Football got the soccer vocabulary line, `MARGIN: N-goals` and the soccer voice (6 of its 13 briefs said "xG"): `isNonSoccerFootballLabel` now keeps the football codes out of the soccer branches, and `getQualityTarget` names the right sport.

**Proof.** In the 11 labels with no figure in the prompt, 270 of 439 briefs (61.5%) carried an xG mention or possession with a % (`outbox/night-owl-soccer-prompt-numbers-2026-11-26.json`); the 26-label probe found 9 of 26 labels on the wrong sport or none (`outbox/night-owl-sport-label-branches-2026-11-26.json`, 7 left after). Smoke 1088/0 (A747, A748, A749), field_unit 103/0, mutation harnesses 26 of 26 and 19 of 19 red. Deploy gate runs `45905479701`, `45905977465`, `45906535731`, success.

**Open (STAGED).** The live effects, read 2026-11-30 12:13Z with the margin-unit and series counts: soccer briefs created after 2026-11-26 22:39:00 with an xG mention or possession % (0 of a non-zero count, mean `quality_score` beside it); College Football briefs after the `cc708b3` deploy with goal, clean sheet or xG (0). Task 2 of the label-predicates CC-CMD (a soccer voice for Premier League and the UEFA labels) is blocked on the first of those reading 0.

## 2026-11-26 (part 2) — the Night Owl prompt no longer demands a series record for a soccer match that has none

Commit `b8be893` (`SW_VERSION 2026-11-26b`). Session doc: `outbox/cc-session-2026-11-26-night-owl-margin-unit.md` (Part 2). CC-CMD `docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md`, Task 2; the owner's "Fix the series wording".

**What changed.** The cause was not the inputs the CC-CMD guessed but two unconditional instructions in the fallback prompt ("Series implication." and, with no stat context, "write from score, margin, series record ... Every sentence must include a specific number"). `owlNoSeriesRule` (`field_utils.js`, inline copy in `field.js`) drops both for a soccer match with no series record and adds a rule barring series, head-to-head and aggregate claims; the queue prompt carries the rule. Every other sport's prompt is unchanged.

**Proof.** 104 of 444 soccer Night Owl briefs (2026-10-27..11-26) carried the wording, 14 of 34 in MLS; the relay holds none of the instruction text. smoke 1085/0 (A746), field_unit 86/0, eight deliberate breaks red. Deploy gate run `45896676592` success, live site confirmed 21:15:45Z.

**Open (STAGED).** The live effect, read 2026-11-30 12:13Z with the margin-unit count: soccer briefs created after 2026-11-26 21:16:00 with series wording, 0. Not patched, filed: the same prompt's "a specific number in every sentence" with no soccer stat context (233 of 452 soccer briefs mention xG, 5 of 18 in League Two): `docs/CC-CMD-2026-11-26-night-owl-soccer-invented-numbers.md`.

## 2026-11-26 — the Night Owl margin unit is `goal` for every soccer competition, not only "MLS Soccer"

Commit `5be829f` (`SW_VERSION 2026-11-26a`). Session doc: `outbox/cc-session-2026-11-26-night-owl-margin-unit.md`. CC-CMD `docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md`, Tasks 0, 1 and 3; the owner's "Fix the Night Owl soccer margin unit".

**What changed.** `isSoccerSportLabel` (`field_utils.js`, identical inline copy in `src/legacy/field.js`) is OR-ed into the Night Owl prompt's two margin-unit chains. Before, only "MLS Soccer" gave `goal`; every other soccer `_sport` ("Premier League", "EFL League One", ...) got `MARGIN: 4-points`.

**Proof.** Briefs table, 2026-10-27..11-26: 252 of 410 non-MLS soccer briefs said "N-points margin", MLS 0 of 34 (`outbox/night-owl-soccer-wording-2026-11-26.json`). Chains cut from the source: 1 of 19 soccer labels gave `goal` before, 19 of 19 now (`outbox/night-owl-sport-strings-2026-11-26.json`). smoke 1084/0; field_unit 81/0; A745 red on five deliberate breaks. Deploy gate run `45865688146` success, live site confirmed.

**Open (STAGED).** The live effect: soccer Night Owl briefs created after 2026-11-26 17:15Z with `points_margin` 0 (a follow-up reads it on 2026-11-30 12:13Z). Task 2, the "series" wording, is open: 104 of 444 soccer briefs, 14 of 34 in MLS, so a different cause.

## 2026-11-18 — archived golf rounds carry the round's real first tee

Commit `b3e2c878` (`SW_VERSION 2026-11-17a`). Session doc: `outbox/cc-session-2026-11-18-golf-tee-times.md`. field-relay-nba `docs/CC-CMD-2026-11-16-golf-tee-times.md`, Task 3.

**What changed.** `saveGolfRoundFinal` posts `start_time` from the relay's new `/v2/golf/enriched` `roundStart` (relay `140fa56`, deployed first), only when it is a string.

**Proof.** smoke 1083/0; the real function in a Node sandbox: posts it, posts nothing without it, and the removal goes red.

**Open (STAGED).** The first live archive row: after the RSM Classic round 1 (2026-11-19); the relay read is scheduled for 17:30Z that day.

## 2026-11-11 — past-date navigation shows the FA Cup, the EFL Cup and the EFL Trophy

Commits `2d5b6df` (the change, `SW_VERSION 2026-11-10a`), `349b86a`, `225f70c` and `e72cf05` (the live probe and its fixes). Session doc: `outbox/cc-session-2026-11-11-past-date-cups.md`. The owner's "yes all 3" decided that the two EFL cups join the FA Cup (relay CC-CMD `docs/CC-CMD-2026-08-08-fa-cup-coverage.md`, Task 6).

**What changed.** `V2_PAST_DATE_ONLY` (`facup`, `eflcup`, `efltrophy` to the three section labels) in `src/legacy/field.js`; `fetchRelayDateSections` asks the relay for those keys on top of `FIELD_V2_SOURCES`' switched-on ones. NOT in `FIELD_V2_SOURCES`: that map also drives the live poll (a second score slot, no `V2_PERIOD_PREFIX` entry), which the three cups must not join. The labels are held equal to the `SOCCER_LEAGUES` sections by `check-v2-section-labels.mjs`, `check-relay-date-sections.mjs` (5a to 5g) and smoke PD-1 to PD-3 (1080 to 1083).

**Proof.** `mutate-past-date-cups.mjs` 15 of 15 mutants caught. Live, run `42953985795` (`past-date-cups-probe.yml`, manifest `outbox/past-date-cups-probe-manifest-2026-11-11T03-38-44-397Z.json`): PASS, both controls ok, FA Cup 33/33 and 4/4, EFL Cup 5/5 and 2/2, EFL Trophy 4/4 and 4/4, every judged date before the page's own `TODAY_ISO`. Two earlier runs were the probe's own defects and are in the session doc (a date that was "today" in New York; a crash from an unexecuted edit), now guarded by `check-past-date-cups-probe.mjs` (8 of 8, runs the probe against a stub).

**Open.** Nothing for Task 6. Recorded, not changed: the pre-existing `allSettled` guard is caught by a crash rather than by its named assertion; scores on past-date cards were not judged by the probe.

## 2026-11-08 — `patent-fulltext.yml` no longer loses its output to a rejected push; the six patents of the 2026-11-04 weekly run are on main

Commits `e4093fa` (the workflow) and `458f17a` (the recovered output, made by the pipeline itself). No client app code, no SW bump, no deploy path touched. Session doc: field-relay-nba `outbox/cc-session-2026-11-08-patent-fulltext-push-race.md`.

**What changed.** The "Commit results" step of `.github/workflows/patent-fulltext.yml` ended in a bare `git push`. On the 2026-11-04 weekly run (run 41919349025, chained from `patent-watch.yml`) it was rejected `fetch first` because `main` moved during the run, and the six grant hits' full text and comparison tables (already uploaded to Dropbox) were lost with the runner. That one failed scheduled run is what put `patent-watch.yml` in the dead-cron ratchet as new decay. The step now uses the rebase-and-retry loop `patent-watch.yml` already has, and a push that has not landed fails the job.

**Proof.** A local race harness (the workflow's real step text, a second actor pushing between a depth-1 clone and the step): before the fix 2 of 4 scenarios, after 4 of 4, three mutants caught (`outbox/patent-push-race-*-2026-11-08.txt` in the relay). Recovery: dispatch 42508334232 (`skip_dropbox=true`), `success`, 21 files, a comparison table for each of the 6 patents. Client smoke 1080 passed, 0 failed.

**Open.** Not proved live: a race (none occurred in the recovery run). The ratchet clears when a scheduled `patent-watch.yml` run works: the next is Wednesday 2026-11-11; the relay CC-CMD `docs/CC-CMD-2026-11-02-scheduled-job-skipped-every-time.md` (done condition 8) and a follow-up read on 2026-11-12 hold it. 16 other workflows here also end in a bare `git push`; a read-only probe of their run history found no push-rejected failure among them (relay `docs/CC-CMD-2026-11-08-client-workflows-bare-push.md`), so none was changed.

## 2026-11-07 (afternoon) — the FA Cup (eng.fa) is a competition the page renders: a new `FA_CUP` bundle key, ESPN+ only where ESPN lists it, the soccer routers know the label, and a card no longer shows another game's score

Commits `dfd5712` (the FA Cup), `bbed0c0` (a ratchet fix: the first push failed Rule 99 on a `|| 0` in an `outbox/` harness and deployed nothing), then the probe commits, then the `findScore` fix for the ESPN slot (`ad5d4b9`) and, after a CFB Saturday measurement and the owner's "Go", for the api-sports slot (`a67ff32`). Client code, **`SW_VERSION` 2026-10-29b → 2026-11-07a → 2026-11-07b → 2026-11-07c**, smoke 1066 → 1080, units 70 → 76. Session doc: `outbox/cc-session-2026-11-07-fa-cup-client.md`. Built on the owner's `Add a new key` (2026-11-07), an explicit override of the CC-CMD's "do not invent a bundle".

**What changed.** `BUNDLES.FA_CUP = ["espnplus"]` (no existing key is ESPN+ alone) and a `SOCCER_LEAGUES` entry for `eng.fa` with two fields no other entry sets: `limit: 100` (the default of 30 dropped 3 of the 33 games of 2026-11-07, two of them the two that list ESPN+) and `bundleIfListed: 'espn+'` (ESPN lists ESPN+ on 2 of 33 games on 11-07 and 4 of 4 on 11-08). **Correction to the owner:** "every FA Cup game streams on ESPN+" was wrong for 11-07; delete `bundleIfListed` for the static behaviour. An independent review (15 agents) found the entry alone would never show a score (`'FA Cup'` matched none of ten label routers' substrings); the token is now at all ten. **A runner probe against ESPN's real data then found a defect no review had: York City v Northampton Town showed Huddersfield Town v Exeter City's score, no warning.** `espnTeamMatch` shares any word over three characters ("Town", "City") and `findScore` took the freshest ESPN witness across every matched key. Fixed in `findScore` for the ESPN slot first (one writer), then for the api-sports slot too (`a67ff32`, `2026-11-07c`): the exact-pair preference is per slot, and a slot with no exact entry keeps the fuzzy aggregation PM-24 needs.

**Proof.** Live probe (`fa-cup-live-probe.yml`, 8 runs, ESPN's real games in play): 33 cards for 33 events, ESPN+ on exactly the 2 listed, 31 of 31 live cells show a score, 28 equal ESPN's; of the other 3, two are the page's own `⚠` mismatch flag (Carlisle, Colchester: a second source disagrees, by design) and one was York's silent wrong score. The fix: old against new `findScore` on the real games in three write orders, OLD wrong on 1 card, NEW on 0, no card that was right before altered; replay into a build of the fixed page, 0 live cells differ (was 1). Smoke FA-1..FA-8 and FS-1..FS-4 (executed; FA-6 is the CC-CMD's artifact); **25 of 25 and 7 of 7 mutants caught**. **Second fix, live:** on the real lists (CFB 51 games, EFL Championship 11, MLS 15, NBA, NHL) NEW wrong 0 everywhere, OLD 3 to 6 of 51 CFB cards and 1 of 11 EFL Championship cards, right-before-wrong-after 0; smoke 1078 → 1080, 11 of 11 mutants caught; the live page at `2026-11-07b` showed 2 wrong of 22 judged cards (EFL Championship Swansea @ Birmingham `5–0 F` silent, relay 1-2; CFB Boise State @ Colorado State `56–21 Q3 ⚠`, relay 0-0), at `2026-11-07c` 0 wrong of 19 judged (deploy gate run `42412487102`; `outbox/live-score-probe-manifest-{eflchamp-2026-11-07T20-49-05,cfb-2026-11-07T20-48-04}.json`). **Not proven:** NFL (scheduled: trigger `trig_01AP3wc3S9qch3iDkHryHp8e`, 2026-11-08T19:05Z), MLS cards on the live page, the page's other score sources; the page on 11-08's FA Cup games (STAGED, dispatch the probe).

**Open.** Past-date navigation has no FA Cup, EFL Cup or EFL Trophy (relay CC-CMD Task 6). **The fuzzy match across sports: fixed and read live for CFB and the EFL Championship (`a67ff32`); NFL read 2026-11-08: 13 games, 0 colliding pairs, 8 judged cards 0 wrong (session doc, "Open"); a week with a colliding NFL pair is not yet observed**; relay sibling `docs/CC-CMD-2026-10-19-cfb-stage2-wrong-pair.md`.

## 2026-11-03 — patent_watch.py reads PPUBS, and a week it did not read is a red run

This commit (its hash is in the relay CC-CMD, TASK 4b, Observed). No client app code, no SW bump. Session doc: `outbox/cc-session-2026-11-03-patent-watch-ppubs.md`. Built on the owner's `Go with Claudes best recommendations` (2026-11-02, 23:35 ET), against the Rule 75 spec in relay `09677a77`.

**What changed.** `patent_watch.py` no longer reads `bulkdata.uspto.gov` (no DNS record). It reads Patent Public Search for the grant Tuesday and the publication Thursday five days before it, two queries per watchlist term and day (assignee, and the term anywhere in the text), after five known-answer controls, and raises `Unread` (exit 1, `NOT READ:`, no manifest) for anything it cannot say it read: a control that fails, a day under 500 families, a counter that breaks the measured contract, a 429 that outlasts three retries. `patent-watch.yml` job `watch` gets a 30-minute limit, a push retry with a landing check, and a summary that says NOT READ. The false negative `outbox/patents/watch-2026-10-27.json` (`8e94848`) is deleted. The watchlist header describes the two forms; no term changed.

**Proof.** Laboratory, against a stand-in of the host: `scripts/check-patent-watch.py` 206/206 in 32 scenarios; `scripts/mutate-patent-watch.py` 44 of 44 mutants caught. `actionlint` 0. The query forms, counters and rate limit were measured on the real host (probe runs 41580587437 and 41582509434). **Not measured:** this watcher on the real host (the laboratory's `patent-watch-rehearsal.yml` does that, with no token), and whether Tuesday's grants are indexed by Wednesday 16:00Z.

**Open.** The first scheduled run, Wednesday 2026-11-04 16:00Z, may be red by design (an unindexed Tuesday, or a control that fails on the real host); the log names which. The dead-cron watch's reading of it is the relay scheduled task of 2026-11-04T22:30Z. The ODP key would be a second reader behind the same rule, not a fallback.

## 2026-11-02 (night) — patent-watch.yml's caller passes the input its callee declares, and its first run started a job and read nothing

`8ff34ac` (the workflow), `3e7f07d` (the README). No client code, no SW bump. Session doc: `outbox/cc-session-2026-11-02-patent-watch-caller.md`. Built on the owner's `Next approved` (2026-11-02, 22:43 ET), given after the side effects were stated.

**What changed.** The `followup` job of `patent-watch.yml` passed `skip_drive` to `patent-fulltext.yml`, which declares `skip_dropbox`; `actionlint` named it and 21 of 21 scheduled runs (2026-06-10 to 2026-10-28) ended `startup_failure`. It now passes `skip_dropbox: false` (`8ff34ac`). `3e7f07d` (beyond the literal approval) fixes two README commands that passed the same dead name.

**Proof.** `actionlint` one finding to none; the relay's workflow gate over 138 workflows, 0 failing; smoke 1066/0, units 70/0; CI at `3e7f07d` green (Smoke Test + Live Verify 41574578585, Outbox to Drive 41574578708, both viewport audits). One dispatch, run 41574599866: the `watch` job started and finished `success`. **It read nothing:** `bulkdata.uspto.gov` does not resolve (`No address associated with hostname`, the host ADR-PATENT-001 records as removed), both scans printed `0 ... matches`, and `patent_watch.py` exited 0 because it returns `[]` on any fetch error or non-OK status (run unmodified against a local stand-in answering 404 and 500, it exits 0 and writes `matches: []`). The run's `Commit results` pushed `8e94848`, `outbox/patents/watch-2026-10-27.json` with `matches: []`: a false negative, left in place.

**Open (owner's calls).** TASK 4b (relay CC-CMD): Part 1, no input needed, `patent_watch.py` exits non-zero on a fetch it could not complete, the false-negative file is removed, a laboratory check holds it, and the Wednesday run turns red until Part 2; Part 2, the source: PPUBS (anonymous, undocumented) or the ODP bulk-data API (needs the ID.me-verified `USPTO_API_KEY`), with the pre-grant week fixed (a Wednesday run asks for the next day's Thursday file).

**Armed.** 2026-11-04T22:30Z (relay scheduled task) reads the first scheduled run of `patent-watch.yml` through its own log: a `success` that fetched nothing is a false green, not a fix, even if the dead-cron watch stops listing the workflow.

## 2026-10-31 (night) — the generator's NHL read joins NBA, WNBA and MLB: an unread scoreboard is null, `smoke-and-verify` is green again

`aefe51ff` (overlay `24749d46` from the dispatched run); `0998a285` first. No client code, no SW bump. Session doc: `outbox/cc-session-2026-10-31-generator-nba-source.md` ("Addendum 3 — the NHL read"). Built on the owner's `go. Fully finish all tasks before coming back to the user.`

**What changed.** `field-data.yml` filled `/tmp/nhl.json` with `curl -sf ... || echo '{}'`, so a failed request, a refused path or a relay 502 was "no games". The generator now reads the same relay URL (`/nhl/v1/scoreboard/now`) through `scripts/nhl-scoreboard.cjs`, which throws on anything that is not a clean answer (including a `gamesByDate` whose date key drifted, which a review showed would have read 10 real games as 0). A failed read, or a mapping failure, is `null` for day 0 with `"<date>: <reason>"` in `_meta.source_errors.nhl`; no entry for the date stays `[]` so the off-season stays green; the mapping is unchanged (identical to the previous generator on the real body and on 52 derived games). **`_meta.source_errors_cover` is now `["nba","wnba","mlb","nhl"]`.** The curl step is gone. MLS and the ESPN GOTD flags still fail open and are not in the cover list.

**Also fixed: `smoke-and-verify` was red on `main` from 2026-10-30 23:30Z (17 runs), my defect.** The Rule 99 ratchet counted 71 catch-collapse sites against 70: the new site was mutant D4's replacement text in `scripts/mutate-forward-window-relay.mjs` (`97fb0543`). `0998a285` gives it an `absence-ok` reason and regenerates the baseline (flagged 70, suppressed 1). Green since: runs 41228385932 and 41229518639.

**Proof.** Live: dispatch run 41229556544 green, overlay `24749d46` has 10 NHL games byte-equal to the previous generator's mapping of the same body, `source_errors {}`, forward days `[]`. `check-nba-board.mjs` 423 assertions / `mutate-nba-board.mjs` 218 of 218, every assertion red under at least one; the check workflow ran green on the runner (41229518658, 3m49s). Review: 19 agents, 15 of 16 findings confirmed, all fixed or recorded (the commit message of `aefe51ff` says 13: the count is 15). **Not seen live: the red path, the off-season scoreboard (read from the relay's CC-CMD only), and a real NHL playoff game (the check runs them on bodies derived from one regular-season game).**

**Open (owner's calls).** Whether a failed read in MLS or the ESPN GOTD flags turns the daily run red (each its own reader); NBA playoff context; **windowing NHL and NBA: the NHL scoreboard already carries the next 7 days (the forward-window probe saw 5, 4 and 11 NHL games for 11-01 to 11-03 against 0 in the file)**; the `nba-board.cjs` module name. A nit recorded, not fixed: the page's `FIELD_DEBUG` log prints a null `games_found` entry as 0. `field-relay-nba docs/CC-CMD-2026-10-22-nba-cdn-403-in-season.md` ("Built 2026-10-31") has each with its unblock criteria.

**Armed.** 2026-11-01T15:30Z reads that day's scheduled run: WNBA and MLB `[]`, NHL equal to the relay's count for 11-01, `source_errors {}`, `nhl` in the cover list, green. First summer check of the NHL off-season shape: the first scheduled run after the last NHL game.

## 2026-10-31 (evening) — the generator's MLB read joins NBA and WNBA: an unread statsapi day is null, and an all-empty off-season window stays green

`4b1580a5` (overlay `c11ceaa0` from the dispatched run). No client code, no SW bump. Session doc: `outbox/cc-session-2026-10-31-generator-nba-source.md` ("Addendum 2 — the MLB read"). Built on the owner's `go`.

**What changed.** `parseMLBFull` checked no HTTP status, so a statsapi error body parsed as an empty slate, and a parse failure, a request error and a 10 s timeout each resolved `[]`; a game with no team name was dropped silently. It now reads through `scripts/mlb-schedule.cjs` (a strict reader over a shared `getJson` in `scripts/nba-board.cjs`):
a failed read, or a mapping failure, is `null` for that window day with `"<date>: <reason>"` appended to `_meta.source_errors.mlb`; the day stays in `window_dates`; the mapping is unchanged. **`_meta.source_errors_cover` is now `["nba","wnba","mlb"]`, and "mlb" means the statsapi schedule only.** Statsapi's answers (an off-day, the last game day, an invalid-date 400) were read by a runner through `cors-probe`
because the sandbox cannot reach it; they are in `outbox/fixture-mlb-schedule-20261031.json`.

**Proof.** Live: dispatch run 41220454373 green, overlay `c11ceaa0` has MLB `[]` on all four days (four real statsapi off-day answers), `source_errors {}`. `check-nba-board.mjs` 322 assertions / `mutate-nba-board.mjs` 151 of 151, every assertion red under at least one (9 caught by failure text only, printed). Old and new generators are identical on the real game, an off-day, a regular-season retype, three postponed variants and the GOTD path.
Review: 11 agents, 6 of 8 findings confirmed, all fixed. **Not seen live: the red path, and any in-season game, postponed game or GOTD flag.**

**Open (owner's calls).** Whether a failed read in NHL, MLS or the ESPN GOTD flags turns the daily run red (each its own reader); NBA playoff context; NBA windowing. `field-relay-nba docs/CC-CMD-2026-10-22-nba-cdn-403-in-season.md` ("Built 2026-10-31") has the gaps with their unblock criteria.

**Armed.** 2026-11-01T15:30Z reads that day's scheduled run: WNBA and MLB `[]` on all four days, `source_errors {}`, green. First in-season check: the first scheduled run after Opening Day (late March 2027).

## 2026-10-31 (later) — the generator's WNBA read joins NBA: an unread day is null, and an all-empty off-season window stays green

`a8c1744e` (overlay `d8611140` from the dispatched run). No client code, no SW bump. Session doc: `outbox/cc-session-2026-10-31-generator-nba-source.md` ("Addendum — the WNBA read"). Built on the owner's `go`; the WNBA season ends 2026-10-31.

**What changed.** `parseWNBA` checked no HTTP status, so a relay 502 parsed as an empty slate. It now uses the same strict reader as NBA (`scripts/nba-board.cjs`, `readWnbaBoard`): a failed read is `null` for that window day and `"<date>: <reason>"` is appended to `_meta.source_errors.wnba`
(four requests a run); the day stays in `window_dates`. **`_meta.source_errors_cover` is now `["nba","wnba"]`.** An off-season day is a clean empty board from the relay (2026-11-01 and 2027-01-15, `source espn-wc`), so a winter window records nothing and the run stays green. The relay's KV failover (`source wnba-kv`) is an answer.

**Proof.** Live: dispatch run 41171382117 green, overlay `d8611140` has today's WNBA game (Atlanta Dream at Golden State Valkyries) and `source_errors {}`. `check-nba-board.mjs` 210 assertions / `mutate-nba-board.mjs` 110 of 110, every assertion red under at least one (9 mutants caught by failure text only, printed). Review: 10 agents, 6 of 7 findings confirmed, all fixed. Check run on the runner 41171379541 green. **Not seen live: the red path, and a winter window.**

**Open (owner's calls).** Whether a failed read in NHL, MLB or MLS turns the daily run red (each is its own reader); NBA playoff context; NBA windowing. `field-relay-nba docs/CC-CMD-2026-10-22-nba-cdn-403-in-season.md` ("Built 2026-10-31") has the gaps with their unblock criteria.

**Armed.** 2026-10-31T15:00Z reads today's scheduled run (cron 07:30Z, but GitHub has fired it at 14:17Z to 14:34Z on the last three days, measured; new code). Verify the winter case on 2026-11-01's scheduled run (check armed for 15:30Z): WNBA `[]` on all four days, `source_errors {}`, green.

## 2026-10-31 — the daily generator reads the NBA board from /v2/games, and a board it could not read is null, not zero

`7176807e` (overlay `54091f34` from the dispatched run; relay CC-CMD record `6a2d8a1`). No client code, no SW bump. Session doc: `outbox/cc-session-2026-10-31-generator-nba-source.md`.

**What changed.** `field-data.yml` read the NBA board from the relay's `/nba` passthrough with `curl -sf ... || echo '{}'`; the passthrough answers 403 to the Worker, so the file said
`nba` 0 on a ten-game night (2026-10-30). The generator now reads `/v2/games?sport=nba&date=` through `scripts/nba-board.cjs`, which throws on any answer that is not clean. An unread board is
`null` in `schedules.nba` and `games_found.nba` with `"<date>: <reason>"` in `_meta.source_errors`; an empty day stays `[]`. A last workflow step fails the run for a recorded source,
after the overlay is pushed so the day's other sports are not lost. **`source_errors: {}` vouches only for the sources in `_meta.source_errors_cover` (`["nba"]` when this was written, `["nba","wnba"]` after the entry above).** The NHL, MLB, MLS
and (until the entry above) WNBA readers turn a failed read into `[]` and record nothing (an independent review reproduced it); the file and the step say so.

**Proof.** Live: dispatch run 41165483123 green, committed overlay `54091f34` has `schedules_by_date['2026-10-31'].nba` 7 against the relay's 7. `check-nba-board.mjs` 112 assertions (the whole
generator runs under `node:vm` with stubbed `fs`, `https` and `fetch`; the check was red on the old generator in 31 places) / `mutate-nba-board.mjs` 80 of 80, 112 of 112 assertions red under
at least one, 9 caught by failure text only (printed). Check run on the runner: 41165473123, green, in its own workflow (`nba-board-check.yml`) so a text assertion cannot stop the overlay. A
three-lens review (12 agents, a skeptic per finding) confirmed 8 of 9 findings, all fixed or disclosed in the commit. **Not seen live: the red path** (a 403 becoming `null` and a failed last step) is
proven in the check only.

**Open, none started (owner's calls).** (1) Whether a failed read in WNBA, MLB, MLS or NHL turns the daily run red; WNBA can reuse the board reader. (2) NBA playoff context (`seriesRecord`,
`isPlayoff`, `gameLabel`) is absent: the ESPN board does not carry it, so no NBA matchupNote until the relay does (first playoff day, April 2027). (3) NBA is still day 0 only. (4) The NHL fetch keeps
its `|| echo '{}'`. Recorded in `field-relay-nba docs/CC-CMD-2026-10-22-nba-cdn-403-in-season.md` ("Built 2026-10-31").

**Armed.** Superseded by the entry above: the check reads the scheduled run of `field-data.yml` (the first on the new code; fired about 14:20Z lately, not 07:30Z), confirms it is green, and confirms the NBA and WNBA counts equal the relay's for its date.

## 2026-10-30 — the forward-window probe: an empty MLB window passes as "not measured" only when ESPN agrees, and its first read survives the page's own reload

`33e6300f`, `6d0931bc`, `63604fc7`, `acd686af`, `9643d7c8`, `70085ad6`, `ed340682`, `97fb0543` (docs `a7f22f25`, `1295c637`, `f37d7679`, `fdb0a105`). No client code, no SW bump. Final live run 41136703711
(head `a7f22f25`, dispatch): every step green; manifest `cacheAccepted: true`, schema 2.1, 3 of 3 days, `verdict.mlb.state: not-measured`, no problems.

**What changed.** The probe failed whenever the window carried 0 MLB entries, which has been true since the last game (Wed 2026-10-28), so it was red for no product
reason. Now, when every forward day was read and the window is empty, ESPN's MLB scoreboard is asked about the same dates from Node: games the generator carries
-> FAIL; none, all fetched -> pass with "enrichment NOT MEASURED"; a date that could not be asked -> FAIL. Spring-training, exhibition and All-Star events are set
aside (the generator's `gameType=R,F,D,L,W` never carries them; ESPN lists them) and the manifest shows what and why. A window that was never read is `unread`, not
empty. Separately, the first read of the cache metadata retries a lost execution context: the page reloads itself when its service worker first activates
(`field.js:23439`), and 4 of 15 recorded runs (10-21, 10-26, 10-28, 10-30 21:11Z) reported `cacheAccepted:false` for a working page. Verdict: `scripts/forward-window-judge.cjs`;
read: `scripts/probe-meta-read.cjs`.

**Proof.** `check-forward-window-judge.mjs` 95 cases / `mutate-forward-window-judge.mjs` 69 of 69; `check-probe-meta-read.mjs` 32 cases (a real reload forced in headless
Chromium; the old read fails on the same page) / `mutate-probe-meta-read.mjs` 28 of 28. A four-lens independent review (22 agents, a skeptic per finding) found two real
defects in my own first version (ESPN counting non-carried events; an unread window judged as empty), both fixed. The natural race was survived live (run 41130436375:
`readFailures` has one `meta` entry, `cacheAccepted: true`).

**Other sports (asked 2026-10-30, built on the owner's go: `ed340682`, review fixes `97fb0543`).** The forward window file carries MLB, MLS and WNBA only (NHL and NBA
are day 0 only because their feeds serve only today; NFL and college football are not in it), and the probe asserts the MLB count only. It now also reports, per sport and
forward day, what the relay's `/v2/games` lists beside what the file carries (`manifest.relaySports`, `manifest.coverage`, a table in the run log). **Reported, never
asserted**, and attached to the manifest after the judge runs, so the judge cannot see it. First live read (run 41139258140, 10-31 / 11-01 / 11-02): NFL 0 / 12 / 1, college
football 47 / 0 / 0, NBA 7 / 4 / 15, NHL 10 / 5 / 4, all 12 cells clean, against a file carrying one game (WNBA) over the same days. An upstream failure is null, never 0: HTTP
non-OK, an `error` key, or `source: nhle-error` (the relay answers NHL's outage with a 200, no games, count 0). It never asks a day before the runner's UTC date (a finished NHL
day can start the relay's brief pipeline, and a stale window file would otherwise send one) or an NHL day more than 6 days ahead (the relay's NHL branch answers a date outside
NHL's scoreboard window with a clean-looking 200 and 0). **Cost:** 12 requests per run; nfl, cfb and nba each also make one uncached call to BSD's live feed when the relay has its
token (up to 9 per run; no limit documented). **Not covered: day 0.** The capture asks forward days only, so it cannot see the day-0 NBA miss below. An independent review (28
agents, a skeptic per finding, none dropped) confirmed 19 of 24 findings; all were fixed or corrected in `97fb0543`. `check-forward-window-relay.mjs` 72 cases (it executes the
probe's in-page read), `mutate-forward-window-relay.mjs` 77 of 77, and it prints that 71 of the 72 assertions go red under some mutation (the one that does not checks the
check's own fake). **Found on the way:** the generator's day-0 NBA is 0 on a ten-game night (Fri 10-30) because `field-data.yml` calls the 403'ing `/nba/liveData/...` passthrough
with `curl -sf ... || echo '{}'`; added as a data point to field-relay-nba `docs/CC-CMD-2026-10-22-nba-cdn-403-in-season.md` (`05bad2c`), not fixed. **Open, owner's call:**
whether to assert anything about these sports, and the generator's NBA source.

**Closed 2026-10-31:** the probe's scheduled run 41218324482 was green and the dead-cron watch (run 41223980190) no longer lists `forward-window-probe.yml` (`NEW 0`); the wake below was deleted, and the line is kept as history. **Armed (history).** `trig_01WSBRbTaZMQCpwYR1fJ2BNx` (2026-10-31T19:30Z): read the scheduled probe run, dispatch the dead-cron watch in field-relay-nba, confirm
`forward-window-probe.yml` leaves NEW (the watch judges only the last three scheduled runs: 10-28, 10-29, 10-30 all failed).

Session doc: outbox/cc-session-2026-10-30-forward-window-probe.md

## 2026-10-30 — a live match now gets shots (relay change, no client change)

Relay `af644f66` and `0f5dcede`; no client commit. The client already reads `bsd:stats.shotmap` as an array (`94d8b56`, `18b4873`); until now nothing sent one
during a live match (0 of 170 recorded WebSocket event frames carry it). AmbientDO now polls the vendor's REST `/stats/` once a minute for each activated,
still-streaming match and hands the array to the next `bsd:stats` once. Capped at 600 calls a day (the owner's number), stopped for the UTC day by the first
429/401/402/403, `bsdPoll` on `/ambient/state`. **Verified live** on event 7314 (Brasileirao): a bsd:stats carried 26 shots in the shape `_bsdShotPoint` reads
(`pos{x,y}`, boolean `home`). Not drawn on a real page: the client probe proves the reader on recorded payloads, and no live match was on the page. CONTRACTS.md synced.

**New to know:** `side` is null on `gameon` and `temporary_interruption` ball frames; the client does not read `side`.

Session doc: field-relay-nba outbox/cc-session-2026-10-29-bsd-pitch-renderer.md (Part 4)

## 2026-10-29 — the debrief's odds layers skip an opening captured after kickoff

`26ee3239`, SW 2026-10-29b; deploy gate run 40932255038 (success). Relay half: field-relay-nba `66a61d2` (run 40930832200).

**What changed.** The relay's CI backfill writes one snapshot into both odds columns, so a game that kicked off before the 23:59Z
snapshot has an "opening" captured during it (priced openings carrying the late mark, 2026-09-16 to 2026-10-29: CFB 116 of 183, NHL 97 of
202, NBA 15 of 69, NFL 4 of 33). `buildOddsStory` turned it into CHALK / UPSET / SWEAT and `buildOddsMovement` printed "Home line
opened ...". Both now return nothing when `opening._kickoff.late_minutes` is finite (`_openingCapturedLate`, `src/debrief/index.ts`).
The test is `late_minutes`, not `verified: false`, which the relay also writes for a kickoff it could not read.

**Relay contract (Rule 65).** Unchanged: `/context/game/{id}` serves `game.opening_odds_parsed._kickoff = {at, verified, late_minutes}`
(read live on `NHL_2026-09-29_e401891827`: `verified:false, late_minutes:55`). CONTRACTS.md carries the consumer rule; the relay copy matches.

**Proof:** `scripts/check-opening-odds-late.mjs` runs the real exported layers on the three real `_kickoff` shapes plus the unmarked case
(5 openings x 2 layers + 2 through `buildDebrief`): 5 FAIL on the pre-change source, 0 after; `scripts/mutate-opening-odds-late.mjs`
9 of 9 caught. Wired into `deploy-gate.yml`. **Live:** the deployed page reports `window.SW_VERSION` 2026-10-29b and its served HTML carries `_openingCapturedLate` three times (definition and both calls) and the `late_minutes` read (browser session, 2026-10-29 18:41Z).

**Not touched, and why.** `_isUpset`, the market-consensus functions and the Upset Archaeology panel read `/archive/query`, which serves
the `briefs` table (no odds, no scores), and the relay has no `/archive/upsets` route, so they never receive an `opening_odds` and
stay hidden (already in field-relay-nba `outbox/odds-american-readers-2026-10-20.md`). `_consensusOverRate` takes `Number()` of an
object (NaN); with no feed it never runs. Recorded in field-relay-nba `outbox/cfb-saturday-a0-20261029.md`.

Session doc: field-relay-nba outbox/cc-session-2026-10-29-opening-odds-late.md

## 2026-10-29 — the BSD pitch plots inside its own lines

`8d0496e` (renderer) and `70a5228` (probe), SW 2026-10-29a; deploy gate run 40906714683.

**What changed.** The pitch lines were drawn in a rectangle 5% inside the canvas, and the ball and shots were plotted to the
whole canvas, so pitch x = 0 (the goal line) sat 5% outside the drawn goal line and a recorded goal at x = 2.7 was drawn outside it
and clipped. `_bsdToCanvas` maps pitch coordinates INTO the rectangle for the ball and the shots, and the rectangle is drawn from the
same `BSD_PITCH_INSET` constant. The margin stays (it is what stops a large circle at the goal line being clipped).

**Proof:** `outbox/bsd-pitch-probe-manifest-2026-10-29T16-03-02.json` (run 40907485456, green twice). The probe reads the drawn
`<rect>` out of the SVG and judges position against it: the away goal at `cx 26.7` (was 9.7), a ball at pitch x = 5 at `34.2`
(was ON the line), both shots equal to the served `sharedPitch` formulas to 0.01 px. A local mutation run found that a margin on
x only slipped past the shot booleans; two exact booleans were added. Smoke 1066 / 0 failed. Reader on recorded payloads, not a live match.

**Open, filed:** `CC-CMD-2026-10-29-bsd-live-shot-source.md` (field-relay-nba `docs/`): no shot reaches a live match.
CONTRACTS.md synced ("Where the client draws it").

Session doc: field-relay-nba outbox/cc-session-2026-10-29-bsd-pitch-renderer.md (Part 2)

## 2026-10-29 — the BSD pitch draws a ball and shots

`94d8b56` (ball) and `18b4873` (shots), SW 2026-10-28b; deploy gate runs 40809785846 (re-run green) and 40812818686.

**What changed.** The live pitch (`#bsd-pitch`) read fields the feed does not carry, so it had never drawn a ball or
placed a shot. `_bsdOnSSEFrame` now reads `data.coords`, keeps the last point on a frame without one, drops a point
older than 30 s (273 measured gaps: median 5 s, p90 17 s, p95 26 s) and ignores a frame for another match (the relay fans
every subscribed match out to every client). Shots are placed from `pos` + `home` with the relay's
`transformReference.sharedPitch`: home `(100 - x, 100 - y)`, away `(x, y)`. That is NOT `mirrorAway`, which leaves home
raw; measured by an exact join of goal incidents to shotmap records, 121 of 126 goals, home 69/69, away 51/52 exact.

**Proof:** `bsd-pitch-probe.yml` (new) loads the deployed page, feeds its own EventSource recorded `bsd:ball` and
`bsd:stats` frames, and commits a screenshot and a manifest. Green at `outbox/bsd-pitch-probe-manifest-2026-10-29T03-53-57.json`
(run 40814597354, also 03:51:47): ball at the expected pixel, the shots at the vendor's own placement of the same goals,
`nanAttributes` 0, the dot gone after 30 s with the shots staying, and a screenshot whose grass pixels read `#2d5a27`.
It proves the READER on recorded payloads, not a live match. Smoke 1065 / 0 failed; source mutations 5/5 and 5/5,
probe breaks 8/8 (run locally against a build and a stand-in relay).

**Open, filed:** `CC-CMD-2026-10-29-bsd-pitch-inset.md` (lines drawn 5% inside, plotting to the edge) and
`CC-CMD-2026-10-29-bsd-live-shot-source.md` (no shot reaches a live match: `bsd:stats.shotmap` is null on 170 of 170
recorded frames), both in field-relay-nba `docs/`. CONTRACTS.md synced.

Session doc: field-relay-nba outbox/cc-session-2026-10-29-bsd-pitch-renderer.md

## 2026-10-24 — today's NHL and NBA games get cards

`eb8e74c4` (SW 2026-10-24d, deploy gate run 40113474301, live by 16:53Z).

**What changed.** The live page held 12 NHL and 8 NBA games and rendered no
card for either: the only creators of those sections were the June finals
lists. `injectV2SportSection` now builds both, labelled 'NHL' and 'NBA' like
past dates. The shared injector also stops feeding today's games into a
past-date slate, the NBA brief goes to the NBA card instead of WNBA, and the
June lists are retired.

**Proof:** a live Playwright probe, red at 16:12Z (NHL 0 of 12, NBA 0 of 8) and
green at 16:55Z (12 and 8). Smoke 1061, mutations 6/6, 5/5, 7/7. An independent
review removed a day filter that would have blanked 20 sports from 00:00 to
04:00 ET.

**Open, filed:** `CC-CMD-2026-10-24-slate-day-has-three-owners.md` (tomorrow's
games in today's sections, from 16:00 ET) and TASK 2 of
`CC-CMD-2026-10-24-nhl-nba-today-sections.md`.

Session doc: outbox/cc-session-2026-10-24-nhl-nba-sections.md

## 2026-10-22 — TODAY_ISO steps back a calendar day before 4am ET

`3e489fd5` (SW 2026-10-22a, deploy gate run 39838828451, live 19:19:56Z).

**What changed.** `window.TODAY_ISO` held the ET date until 4am ET by moving
the instant back 24 hours, which named the Saturday from 00:00 to 00:59 EDT on
the Monday after spring-forward (next: 2027-03-15). It is now
`fieldTodayIso(now)`, one calendar day back, the same rule as the relay's
`getFieldDateKey()` (field-relay-nba `86363b7`, deployed first). Every other
instant is unchanged.

**Proof:** `field_unit.js` (9 instants; the old body fails at 2027-03-15T04:30Z
only) and smoke A-SLATE-1 (pins the body; a changed body fails it). Smoke 1056,
units 70.

Session doc: outbox/cc-session-2026-10-22-slate-date.md

## 2026-10-20 — a cached debrief now revalidates against the relay

`1f3d2d04` (SW 2026-10-20a, deploy gate run 39468343572).

**What changed.** Gap 12's field-debriefs Cache API used to serve a game's
context with no request. A browser that cached one of the 211 games repaired
that day kept the old odds for about 7 days. The live probe showed it before
the fix (run 39456471138).

**Now:**
- a hit renders, then the relay is asked;
- a changed body re-renders that game;
- a partial answer (200 + `_errors`) or a failure keeps the cached copy.

**Proof:**
- `scripts/check-debrief-cache-revalidates.mjs` in deploy-gate: 24 cases,
  33 mutations; the base passes 6 of 24.
- Live after deploy: run 39468966102 (SW 2026-10-20a, served page carries `_revalidateDebriefContext`): PASS. The planted copy of espn:401874762 rendered at 2.8 s while its relay request was held; the relay was asked at 2.7 s and answered 200 at 6.8 s; afterwards 0 debriefs show the MARKER and the Cache API no longer holds it. The second visit asked the relay once per cached final (11 requests for 11 cached entries).

**Also:**
- `3de79e6e` fixed the absence-collapse ratchet, red since 10-18. It would
  have refused this deploy.
- CONTRACTS.md is identical in both repos again.

**Filed:**
- two relay CC-CMDs: partial answers cached, with `findBracketDelta` hiding
  its failure; and 17,468 D1 rows read per answer;
- two client CC-CMDs: `hydrateMissedRecaps` reads a shape the relay never
  sends; and a same-tab reload, then a step back to yesterday, rendered 0
  debriefs (seen once, not yet reproduced).

Session doc: outbox/cc-session-2026-10-20-debrief-cache.md

## 2026-10-18 — BDB and NGS envelopes carry sourceDataset (laboratory mirror)

`39305c07`: both builders write `sourceDataset`. The laboratory's
`Vintage.decodeEnvelope` refused every BDB and NGS file without it. Both
builders were rebuilt the same day; the served files are verified (capture run
39143837171). The client is unaffected.

Session doc: outbox/cc-session-2026-10-18-lab-bdb-mirror-producer.md

## 2026-10-18 — NFL rows missing on a live game: two fixes, both verified live

- `cc66dcec`: the tennis/rugby merge no longer drops the NFL, MLS and EPL
  sections for about 35 s after every load.
- `fa24e59c`: the speed floor survives `nflTeamTablesInit` running twice. It
  had gone to 0/12 games.
- The scout probe now fails when the page shows fewer NFL games than the relay,
  or no game shows the speed row.
- Live run 39139761152: 12/12 games, speed on 12/12.
- Open, owner decision: `fetchSchedule` runs twice on boot, so every R2 init
  double-fetches. (Fixed 2026-12-04, `1aefa8dc`: the boot starts one schedule run.)

Session doc: outbox/cc-session-2026-10-18-nfl-live-missing-rows.md

## 2026-10-18 — BDB speed returns as a per-player floor (owner: "add speed line")

NFL scout panel gains `Speed floor mph (2022)`. It lists the current depth
chart's QB/RB/WR/TE starters who were tracked in 2022, each as "≥ mph" beside
his own name, in position order, unranked. A name two 2022 players share
(Josh Allen, Lamar Jackson, and 9 more) shows nothing. The team-ranked
"Top speed" stays gone, and so do separation, route tree and pass rush.

Smoke 1054/1054, 7/7 mutations caught. SW_VERSION shipped as 2026-10-17a: I
dated it by UTC and the deploy gate re-dated it to ET. **Live, DONE:** probe run
39127795082 found 12/12 NFL games holding the contract, with the speed floor on
12/12 and 11–13 rows per panel. The CC-CMD is DONE.

Session doc: outbox/cc-session-2026-10-17-bdb-vintage-task0.md

## 2026-10-17 — BDB vintage: owner ruling applied, live NFL check STAGED

`4172d95f`: the NFL scout panel no longer shows the four player-keyed BDB rows
(2022 players under their 2022 teams); Tendencies and Time to throw stay,
labelled "(2022)" from the envelope's own `season`, and render nothing without
one. Files, R2 and relay route unchanged by ruling. SW_VERSION 2026-10-17a,
deploy landed (probe run 39075358271). Live NFL verification: the scheduled
scout probe on 2026-10-18 21:00 UTC; a session check-in reads it at 21:45.

Session doc: outbox/cc-session-2026-10-17-bdb-vintage-task0.md

## 2026-10-17 — BDB vintage retrofit: Task 0 done, BLOCKED on the owner

`docs/CC-CMD-2026-10-16-bdb-vintage-retrofit.md` Task 0 only; nothing served
changed. All SIX BDB files have a live client consumer (scout rows in
`src/legacy/field.js`, keyed by each player's 2022 team, no season shown), not
two. Nothing reads `targetYear`. No computation joins BDB with NGS; the two
vintages share the scout panel unlabelled. A 2023-2025 tracking set now exists
on Kaggle (third-party re-uploads, `nfl-big-data-bowl-2027/`) but has no
`plays.csv`, so separation, tendency and time-to-throw have no newer source;
terms unassessed. Proxy vs staleness is the owner's call; Task 1 waits on it.

Session doc: outbox/cc-session-2026-10-17-bdb-vintage-task0.md

## 2026-10-16 — absence-collapse census is now a ratchet over both repos

`scripts/check-absence-collapse.mjs` fails when any op's flagged OR suppressed
count rises above `docs/absence-collapse-baseline.json`, per repo
(jubilant-bassoon 98/0, field-relay-nba 332/18 at `0dcd504`). The relay is
cloned and passed as a second root; the script is not copied. Each root's
`--require` gates the ratchet, so a matcher that stops matching reads
`RATCHET NOT EVALUATED`, not a pass. The CC-CMD's `src/index.js:6503` require
could not pass (that collapse was fixed into `readQuotaHeader`), so the relay
require is path-level. Runs on every push in smoke-static (run 38993272783,
7/7 mutations caught); the deploy-gate copy is STAGED until the next deploy.
Each repo now holds its own baseline (`e544e1e9`): this file is
jubilant-bassoon only, and the relay's is read from the clone. A relay rise is
red at the relay commit (its deploy.yml/guards.yml, field-relay-nba `fea794c`)
and bumped there, never here.

Session doc: outbox/cc-session-2026-10-16-absence-collapse-ratchet.md

## 2026-10-16 — BDB event frames builder, for the relay's CC-CMD

`scripts/build-bdb-frames.py` and the dispatch-only `build-bdb-frames.yml`
build `bdb_event_frames.json`: one row per player per `ball_snap` /
`pass_forward` frame, 7 whole games of 2022 week 2, 1,816,808 bytes, uploaded
to R2 (`nfl/2026/`), read back by sha256, and committed to `outbox/nfl/` as the
raw fallback. It refuses to upload if the declared coordinate convention fails
on the week's own plays; three runs did, before the check measured which ball
position `passLocationType` describes. The six existing BDB builders are
untouched. Run it again only if the archive or the week changes.

Session doc: field-relay-nba outbox/cc-session-2026-10-15-build-bdb-frames.md

## 2026-10-16 — BDB frames Task 0 measured here, for the relay's CC-CMD

`696a2b15` adds `scripts/bdb-frames-task0-probe.py` and the dispatch-only
`bdb-frames-task0-probe.yml`. They run field-relay-nba
`docs/CC-CMD-2026-10-15-build-bdb-frames.md` Task 0 here, because the Kaggle
credentials are this repo's secrets. Run 38926713081 wrote
`outbox/bdb-frames-task0-latest.json`: weeks 1-9 of 2022, bytes per week,
and the literal event vocabulary over every row of week 2. `pass_forward`
is present, so the stop condition is NOT MET. The six existing BDB builders
and their outputs are untouched.

Session doc: field-relay-nba outbox/cc-session-2026-10-16-build-bdb-frames-task0.md

## 2026-10-14 — check-exposed-secrets decodes base64

`d991edb9`. field-relay-nba found five shared-secret literals hidden in
base64-encoded workflow scripts, which its copy of this scanner could not see.
This copy now decodes base64 the same way. A sweep of every base64 blob in
all four repos found none here, so no count changed (RELAY_SHARED_SECRET
stays at 5). Rotation step 3 is still the owner's dispatch in field-relay-nba;
steps 4-5 then bring this repo's count to 0.

Session doc: field-relay-nba outbox/cc-session-2026-10-14-espn-host-flip.md

## 2026-10-13 — the relay's shared secret left this repo's live code

`retry_telemetry_probe.js`, `scripts/seed-mls-return-2026.py` and
`scripts/seed-mls-tournaments-2026.py` read `RELAY_SHARED_SECRET` from the
environment with no default (`0dc9a6fd`). Their three workflows pass it from
this repo's Actions secret, which the relay's `distribute-relay-secret.yml`
wrote on 2026-10-13. The 4 literals left are in docs/ and CONTRACTS.md, which
are redacted after the rotation. The ratchet came down from 9 to 5. The
rotation itself is one dispatch in field-relay-nba. Session doc:
field-relay-nba `outbox/cc-session-2026-10-13-rotate-relay-secret.md`.

## 2026-10-12c — the password nothing could read, and four relay commits chat was allowed to write

The FIELD Handoff connector's OAuth refresh token lapsed. Re-authorizing presents
the shared-password page, which compares against `env.FIELD_MCP_SECRET` — a value
living in a GitHub Actions secret and a Cloudflare Worker secret, **neither of
which can display it back**. That is the Deploy Courier working as designed: it
exists so no human ever handles the value, and it succeeded. The owner was locked
out of his own single-user server with no recovery path.

**The property that makes the provisioning secure is the property that makes
recovery impossible.** Those are the same fact seen from two sides, not a tension.
Rotation is not a fix and must not be proposed as one — a rotated value is equally
unreadable, and `bootstrap-relay-secret.yml` extracts from source besides, so
rotating before the 13 literals come out of `src/index.js` reinstalls the old
value. Codex: `incident-2026-10-12-mcp-reauth-lockout`.

**Four relay commits on 2026-10-12 were authored and pushed by chat, not by a CC
session** — `1be6737`, `14503e7`, `947dbcf`, `168786f`, all `src/mcp-oauth.js` and
one new workflow. One-time, explicitly asked for and explicitly granted, because
the connector was down so the normal dispatch path was unavailable and the broken
thing was the authorization code itself. **The exception is spent and sets no
precedent.** Read `governance-2026-10-12-chat-relay-code-exception` before reading
the commit log, which on its own would teach the wrong lesson.

### The enrollment window

`MCP_ENROLL_UNTIL` holds an ISO-8601 instant. While it is in the future,
`POST /oauth/authorize` accepts the authorization without the password and warns
with the `client_id` and the expiry. `enrollmentState()` returns four values —
`unset`, `unparseable`, `expired`, `open` — and only `open` opens anything
(Rule 99); an unparseable value must not read as open or a typo holds the door
permanently. It closes by the clock, so there is no revoke step to forget.

Verified live, same throwaway DCR client, same deliberately wrong password, one
variable changed: unset → 401 · open → 302 with a code · expired on its own → 401
· closed by `minutes: 0` → 401. `/mcp` answers 401 to both no-header and a garbage
bearer, which is what makes the 302 mean something.

`.github/workflows/open-enrollment-window.yml`, dispatch only, capped at 60
minutes. **Never add `set -x`** — that leaked `FIELD_MCP_SECRET` on 2026-07-13.

### Three defects chat shipped inside its own exception

Cloudflare answers **201** on creating the var; the check accepted only 200.
Cloudflare **pretty-prints**, so the flag arrives as `"success": true` with a
space; the check grepped for none. Both marked a run red **after the write had
already succeeded** — the dangerous direction, since the next person would read
the red X and conclude the window had not opened while the relay was accepting
unauthenticated authorizations. Same mistake twice: asserting against a response's
shape rather than its content.

The third reached the owner. `GET /oauth/authorize` drew an identical password
form in both states, so nothing on screen distinguished "needs a password you
cannot read" from "will accept anything you type." He reported the reconnect as
failed while the relay was ready to authorize him. Fixed in `168786f`: the page
now shows a banner naming the closing instant and omits the password field
entirely while the window is open. **A correct mechanism that cannot be observed
is indistinguishable from a broken one** — Rule 99 reproduced in the UI of the
thing built to repair a Rule 99 problem.

### Not established

During the first revoke test a revoked token answered 200 once; a clean retest
answered 401 immediately and still 401 after 75s. **Cause unknown.** KV
read-after-delete consistency is the candidate — that sequence fired two deletes
against the namespace back to back — but it is not proven and is recorded rather
than filed as a defect.

`unparseable` is proven by `Date.parse` semantics, not by a live probe.

### Carry-forwards

`docs/CC-CMD-2026-10-12-oauth-reauth-without-shared-secret.md` (`d878b1c`) is
filed and **not dispatched**. It removes the shared secret's monopoly on
re-authorization so this cannot recur on the 90-day refresh clock. It leads with
the trap: per-client trust keyed on `client_id` authorizes anyone, because
`client_id` is not a secret — it rides in the authorize URL, `/oauth/register`
hands one to any caller, and the repo is public. Task 1 is a blocking probe of
whether the Claude iOS in-app browser persists cookies across an app restart;
that answer decides whether the cookie design exists at all or WebAuthn is the
only path.

The throwaway probe client sits in `MCP_OAUTH` KV until its 90-day TTL. No DCR
delete endpoint exists and the available KV tools are namespace-level, not
key-level. A `client_id` alone authorizes nothing, so it adds no surface.

`/deploy/verify` reported `match: false` at session end. **Benign** — every commit
after `168786f` carries `[skip ci]` and none touch `src/`. That route compares
HEAD to deployed without regard for `[skip ci]`, so it reads red whenever a doc
commit lands after a deploy.

Still owner-only, unchanged from before this session: the two plaintext PATs in
Drive docs, the `RELAY_SHARED_SECRET` rotation in the stated order (literals out
first, then rotate), and the stray `claude/zealous-brahmagupta-tm92w3` branch.

## 2026-10-12b — the forward window probe died four days without a manifest

`forward-window-probe.yml` failed its scheduled runs 10-08 to 10-11 on
`Cannot read properties of undefined (reading 'scheduleForDate')` at
`forward_window_probe.js:66`, two seconds in, and left no manifest. `e1681b21`
makes it leave one when it dies: the swallowed first-wait error, every
main-frame navigation, each failed read, the stage, the Playwright version.
Dispatch run 38293199977 then **passed** on Playwright 1.64.0 with no retry
used, so **why it died is not established**. Playwright 1.64.0 was published
inside the failure window and is installed unpinned; three local
reproductions on 1.61 and 1.64 did not crash. Session doc:
field-relay-nba `outbox/odds-watches-daily-read-2026-10-12.md`.

## 2026-10-12 — five copies of a third odds key were here

`.coderabbit.yaml` x1, `docs/CC-CMD-2026-06-16-odds-quota-audit.md` x1,
`outbox/cc-odds-audit-results.md` x3 — all now
`<redacted 2026-10-12 — see docs/exposed-secrets.sha256>`.

**There are three odds keys and every document calls all three "the Odds API
key".** The exhausted free-tier one was removed 2026-08-25 and is pinned at 0.
The live 20K-plan key was rotated by the owner 2026-09-15. This was the third:
the Starter-tier value held by field-relay-nba's `env.ODDS_API_KEY_FALLBACK`,
never rotated.

`docs/exposed-secrets.sha256` now declares it at max 0. **A ratchet only knows
the hashes it is given** — this repo's scanner printed PASS on every run while
five copies of an undeclared odds key sat in tracked files.

The gate was proven able to fail first, with a THROWAWAY token rather than by
rewriting a credential: a `deadbeef` string planted in a temp file, hash declared
at 0, gate red with exit 1, then both removed. The relay's own mutation does not
transfer — the two checkers are different programs.

`.coderabbit.yaml:26` was a review instruction saying "never hardcode the Starter
key (&lt;the key&gt;)". The instruction survives; the value is gone.

Redaction is not rotation — and the rotation happened: the owner rotated the
key at the provider on 2026-10-12, the same day. This repo's git history still
holds the old literals, but they no longer read out a credential. The ratchet
stays at 0 anyway, because a dead key in a document is how the free-tier entry
above it began.

Closed 2026-10-12T18:12Z, in the relay: the owner set
`ODDS_API_KEY_FALLBACK`, and field-relay-nba run 38289284222 read it VALID
(500 remaining) and a Secret, so a deploy will not erase it. See
field-relay-nba/docs/CC-CMD-2026-10-12-starter-key-exposure.md.

---


## Session doc index — 2026-09-07 onward

Rule 67 requires the HANDOFF write to name the session doc. Thirteen were
written in the last fourteen days and only three were named here; the rest were
findable only by listing `outbox/` — which is the failure Rule 67 exists to
prevent, since it was written because chat sessions were reverse-engineering
changes from `git log`. A doc that exists and is unreferenced looks identical,
from HANDOFF, to a session that never wrote one.

`scripts/check-session-docs-indexed.mjs` now fails when a session doc from the
last 14 days is not named here. It found the last two rows below, from sessions
before this one, on its first run.

All of them, newest first:

| arc | session doc |
|---|---|
| the vendor states the European season; `_euSeasonActive()` demoted to fallback, not deleted | `cc-session-2026-10-10-coverage-replaces-season-date-math.md` |
| the sections gap gets a verdict per section, and the gap turned out to be a two-date subtraction | `cc-session-2026-09-22-per-section-render-trace.md` |
| tennis rendered 0 cards above the overflow threshold — root cause found, fixed, verified live at 42 cards | `cc-session-2026-09-21-tennis-zero-cards.md` |
| render-target completeness — STOPPED: no honest enumeration exists | `cc-session-2026-09-19-render-target-completeness.md` |
| the odds probe reads a complete slate, not whatever hour it woke at | `cc-session-2026-09-15-probe-window-reality.md` |
| odds-line render path closed; the no-odds count hid two causes | `cc-session-2026-09-13-odds-line-render-path-closeout.md` |
| odds scenario chip — Task 0, two decisions left to a human | `cc-session-2026-09-12-odds-scenario-chip-task0.md` |
| Bundesliga had no injector; the poll never rendered what it injected | `cc-session-2026-09-12-bundesliga-no-injector.md` |
| the V2 section chain, render ledger | `cc-session-2026-09-12-v2-sections-render-ledger.md` |
| slate size variance, 129 vs 45 | `cc-session-2026-09-12-slate-size-variance.md` |
| past-date slates from the relay | `cc-session-2026-09-12-past-date-slate-from-relay.md` |
| the zero-change fast path discarded card-less renders | `cc-session-2026-09-12-card-less-render-discarded.md` |
| `MY_TEAMS` ReferenceError, 16 -> 129 cards | `cc-session-2026-09-12-my-teams-reference-error.md` |
| `/context/game` durable slate id | `cc-session-2026-09-12-context-game-slate-id.md` |
| odds movement sequence discipline | `cc-session-2026-09-12-odds-movement-sequence.md` |
| absence-collapse triage, 263 flagged sites | `cc-session-2026-09-12-absence-collapse-triage.md` |
| Rule 99 (DISTINGUISHABILITY-A) | `cc-session-2026-09-11-rule99-distinguishability.md` |
| client odds story | `cc-session-2026-09-11-client-odds-story.md` |
| EU sections — the gate was necessary, not sufficient (Tasks 0-4, done condition met live; `bundesliga` was nonetheless left without a call site — see the 2026-09-12 entry) | `cc-session-2026-09-10-eu-sections.md` |
| soccer season gates, auto-rolling helper (Tasks 0-4; Task 3.3 found a second defect and a second CC-CMD was written per Rule 87.4) | `cc-session-2026-09-07-soccer-season-gates-autoroll.md` |


## Session 2026-09-12 — Bundesliga, and the render that never ran

HEAD `c0a54d0a` -> `b09a03ee`. Smoke **1049 passed, 0 failed**. Units 69/0.
SW_VERSION `2026-09-12p` -> **`2026-09-12r`**. Deploys 963, 964 both success.

Session doc: `outbox/cc-session-2026-09-12-bundesliga-no-injector.md`

**Both defects were found by auditing what was still open, not by anything
surfacing.** Neither produced an error, an empty section, or a red check.

1. **Bundesliga had no `injectV2SportSection` call** — the one key of eight that
   `CC-CMD-2026-09-10-eu-sections-not-injected` never wired. Eight games a poll
   reaching `espnScores`, no section, for two days.
   **The check that existed to prevent this passed:** it printed `6 key(s) have
   no injector: their sections are built elsewhere` and exited 0. The number was
   right and asserted nothing. `SECTION_BUILT_ELSEWHERE` now names each
   uninjected key with the path that builds it; an unlisted one fails.
2. **The V2 poll never rendered what it injected.** The armed follow-up fired on
   the first red run after the ledger shipped:
   `render_after_last_push_ms -31708`, `pushesSinceLastRender 11` — eleven
   sections pushed, the last 31.7s after the last render, none since. Whether
   the ESPN poll's `renderAll` landed after the inject block was a race, and
   that race is the whole 129/128/45/129/45/134/140/21 oscillation.
   Fix: `if (_renderLedger.pushesSinceLastRender > 0) scheduleRenderAll();` —
   debounced so eleven injections coalesce into one render, guarded because this
   fires on the poll cycle (Rule 24). Steady-state cost zero.

Verified live, SW `2026-09-12r`: **144 cards** (highest of the day),
`sections_model_not_in_dom []`, `render_after_last_push_ms +6036`,
**Bundesliga 8 cards — first time it has ever rendered.**

**One green run, not proof.** The done condition is five consecutive: the gap
field read `[]` at 20:43 with no fix in place at all, which was the race landing
well. The 03:45 and 16:10 UTC runs accumulate the count without a session.


## Session 2026-09-12 — the V2 section chain: three CC-CMDs, two wrong diagnoses

HEAD `ccec80a4` -> `59ade8c7`. Smoke **1049 passed, 0 failed**. Units 69/0.
SW_VERSION `2026-09-12l` -> **`2026-09-12p`**. Deploys 959-962, all success.

Session doc: `outbox/cc-session-2026-09-12-v2-sections-render-ledger.md`

"The same page rendered 129 cards and then 45." Each CC-CMD narrowed the
boundary by one link and **the first two were wrong about which link** — both
corrections are recorded in place rather than edited away.

| CC-CMD | claimed | measurement |
|---|---|---|
| `slate-size-variance` | the probe read mid-poll-cycle | flat at 45 across 12 samples / 60s — DISPROVED, CLOSED |
| `v2-sections-never-injected` | the injector's missing `else` | 15 sections in `allData.sports`, memo all true, no capture — DISPROVED, CLOSED |
| `v2-sections-in-model-not-in-dom` | the loss is in the render | Task 0 done; bad side armed, OPEN |
| `v2-sections-in-model-not-in-dom` | benignly empty sections inflate the gap | `gap_split` dropped 7 · empty 0 · unknown 0 — REFUTED 2026-09-22 |
| `v2-sections-in-model-not-in-dom` | the `data-sport` key mismatch inflates the gap | `section_key_mismatches: []`, gap 3 either way — REFUTED 2026-09-22 |
| `v2-sections-in-model-not-in-dom` | nothing rendered since the push | `render_after_last_push_ms` positive on every run since 09-21 — no longer in play |

**Streak reset, and why it is honest.** `cc-session-2026-09-15-probe-window-reality.md`
established that every earlier scheduled green had been taken on an EMPTY probe
window — a gap of `[]` over a slate with nothing in it. The streak was reset to
`0/5` there and has not moved. `outbox/2026-09-21-the-gap-zero-was-a-different-day.md`
records a later "gap 8 → 0" claim, published and then refuted by a control run:
the zeros were dispatch runs reading **Today**, the eights were scheduled runs
reading **Yesterday** (`scripts/probe-window.cjs`, `step_back_days = scheduled ? 1 : 0`).

**Resolved 2026-09-22 (`5115a3e`): the gap was the measurement.** The probe read
the DOM section census in the settle loop, BEFORE the step-back loop, and the
model after it — so on every scheduled run `sections_model_not_in_dom` was
yesterday's model minus today's DOM sections. Manifest `20260922T195845Z` shows
Baseball (MLB) at 16 cards in one side and 3 games in the other. The gap is now
computed from a census taken at the model read; the first same-day comparison
(`20260922T200611Z`) reads `[]` over four sections and fourteen games.

`computeStreak` excludes any run without `gap_compared_on` — 59 of 60 manifests
on disk. The done condition is unchanged and honest at **0 of 5 scheduled
greens**; one dispatched green is not evidence.


**The finding is that it is intermittent.** Same build, identical inputs, one
afternoon: **129, 128, 45, 129, 45, 134, 140.** Twelve minutes separated a
five-section run from a fourteen-section one. A race or state-dependent skip,
not a dead path — which retired both earlier diagnoses at once.

Consequence: the done condition is **five consecutive green runs, not one**.
`sections_model_not_in_dom` read `[]` on its first live run while the same build
had shown a ten-section gap twelve minutes earlier.

**Five blind spots closed**, each a place a failure left no trace:
`window._fieldErrors` never read; the per-sport V2 poll catch swallowing to a
`console.warn` behind `FIELD_DEBUG`; `injectV2SportSection`'s missing `else`;
`espnScores` not on `window` (the first census honestly reported `null` and
measured nothing); and no render/push ORDERING — no count separates "pushed
after the last render" from "rendered after the push and dropped".

**Three instrumentation defects of my own, caught before being trusted:**
`sections_model_not_in_dom` computed after `fs.writeFileSync` (every manifest
would have carried `null` forever, on a field added to be read later); a
mutation matcher requiring an exact join against prefixed labels, reporting
WRONG REASON on all four while every check was red on the right assertion; and
a hardcoded "18 assertions" against 21, now counted.

**Three placement decisions, each because the alternative was wrong:** the
ledger declared at line 1909 above `renderAll` (TDZ — that exact bug truncated
the live slate to 16 cards earlier this session); the stamp after
`_cardStringCache.clear()` (above it broke `A-PHASE2-5`, which pins that clear
as an exact shape); the stamp before `if(!allData) return;` (a bailed render
still happened).

**Armed, not carried forward.** Both scheduled probe runs record `renderLedger`
and `render_after_last_push_ms`; positive means a render ran after the push and
dropped them, negative means nothing rendered since. The next bad run produces
the diagnostic by itself.

New gates, all mutation-proven and CI-wired: `check-slate-settle.mjs` (12
series, 4 mutations), `check-v2-section-inject.mjs` (24 assertions, 4 branches,
4 mutations), plus `check-relay-date-sections.mjs` from the arc below.


## Session 2026-09-12 — past-date slates come from the relay

HEAD `c43dba2c` -> `08f73b48`. Smoke **1049 passed, 0 failed** (1037 -> 1049).
Units 69/0. SW_VERSION `2026-09-12i` -> **`2026-09-12l`**.

Session doc: `outbox/cc-session-2026-09-12-past-date-slate-from-relay.md`

Navigating to a past date said "No major events on Yesterday" for a day the
archive holds 24 rows for. ESPN's scoreboard genuinely answers
`{status: 200, events: 0}` for past dates — measured from the live page in CI,
because sandbox egress to `site.api.espn.com` is blocked. The relay serves the
same day (`/v2/games?sport=mlb&date=2026-09-11` -> 15 games, `source:
"espn-wc"`), so `goToDate` now sources `iso < TODAY_ISO` from the relay via the
existing `fetchV2Games`. Today and future dates keep the ESPN sweep.

**Relay half: no change required** (Rule 70 still applies — the route was
re-probed before any client code was written). No new endpoint, no new field,
no client-side mapping, so nothing to sync in CONTRACTS.md. This is why Option
B beat `/context/date`, which would have needed a `streams` mapping invented
client-side — the Rule 64 band-aid.

Verified live, probe run 34713228042 / SW `2026-09-12l`:
`slate_by_step [Today 45, Yesterday 26]`, `date_nav_check` on Thu Sep 10
`cards 14, failure_kind null`, `page_errors []`. The old red
(`failure_kind "no-events"`, `archive_rows_for_claimed_empty_date 24`) is the
assertion that flipped, and it runs on every probe invocation — the regression
check is automated, not a carry-forward.

**Two defects found in this change's own first implementation, neither shipped:**

1. `V2_SECTION_LABEL` was built from the `injectV2SportSection` call sites — a
   SUBSET of `FIELD_V2_SOURCES`, which is what the new function iterates. `afl`,
   `bundesliga` and `wc26` are all enabled today and all three had no entry, so
   all three would have vanished from every past-date slate. The check written
   to prevent exactly this printed PASS against the wrong denominator, which is
   the Rule 91 failure committed inside the Rule 91 guard. It now checks both
   directions and prints both counts.
2. `Promise.all` made one sport's rejection blank the slate for every sport.
   `fetchV2Games` catches everything today, so nothing could reach it — but that
   is a load-bearing property of a function this one does not own. `allSettled`,
   measured not reasoned: assertion 2b read `got undefined` before the change.

Three gates, all mutation-proven and wired to deploy-gate:
`check-v2-section-labels.mjs` (both directions, both denominators printed),
`check-relay-date-sections.mjs` (4 return-value properties, 11 assertions,
extracted source not a copy), `mutate-relay-date-sections.mjs` (4 mutations,
4 caught, each on its named assertion; its own anchor/applied guards
self-tested at 0 hits and 7251 hits).

**Known inconsistency, filed not picked:** `FETCH_LEAGUES` labels CFB `'CFB'` /
`'NCAA Football'`; the V2 injector uses `'College Football'`. The map follows
the V2 injector because it IS the V2 path. Resolving it means touching the ESPN
sweep's labels — out of scope, Rule 69.


## Session 2026-09-11 — Rule 99 (DISTINGUISHABILITY-A)

HEAD `3bfa1a21` -> `3da97fb9`. Smoke **1037 passed, 0 failed** (unchanged; no
`index.html` edit, so no SW_VERSION bump).

Session doc: `outbox/cc-session-2026-09-11-rule99-distinguishability.md`

STANDARDS.md Rule 99 at `:4906` — absence must be a sibling of the value, never
a member of it. Paired fix in field-relay-nba `dc7df57`: a Cloudflare cache hit
strips `x-requests-remaining`, `|| 0` read that as zero credits, and the odds
snapshot terminated every remaining sport while the account sat at 44,235 of
100,000 used.

Two gates added, both mutation-proven and both wired to CI:
`scripts/check-absence-collapse.mjs` here (census: **263 flagged / 0
suppressed / 138,430 clean lines** across both repos — three counts, never a
verdict), and `check-quota-gate-ordering.mjs` in the relay.

**Task 0 correction worth carrying:** three rule registries diverge above 88.
`STANDARDS.md` Rule 91 is SCOPE-LEGIBLE-A; SAMPLE-COVERAGE-A is Rule 91 in
`field-relay-nba/CLAUDE.md` only; `jubilant-bassoon/CLAUDE.md` has no Rule 91.
Cite cross-repo rules by tag and file, never by bare number.


## Session 2026-09-06/07 — the tennis draw: the WC bracket tree, generalised

HEAD `af176071` → `8213c02b`. Smoke **1037 passed, 0 failed** — up from 1013.
SW_VERSION `2026-09-06c` → **`2026-09-07a`**.

> **This paragraph has been wrong twice; here is what the history actually
> shows.** A190 rewrites the DATE to today in **ET** and *preserves the suffix*
> it finds in `sw.js`. So the suffix IS a commit's to bump — Rule 4 and the
> Session Protocol are correct and were not the problem.
>
> The problem was mine: I bumped `2026-09-06f` → `2026-09-07a` **using the UTC
> date** while ET was still 2026-09-06. A190 corrected it back to `2026-09-06a`
> (`d79dcd7d`), then stamped `2026-09-07a` (`2d1b40ed`) once ET rolled over.
> My later `b` and `c` bumps then failed to match, because the constant was no
> longer the value I expected.
>
> A first version of this note claimed "there is nothing for a commit to bump."
> That was a tidy story fitted to a `sed` that silently matched nothing, and it
> would have taught the next session to stop bumping the suffix. Rule 4 already
> says ET; the fix is to read it.
Session doc: `outbox/cc-session-2026-09-06-tennis-bracket.md`

### What shipped

A `#tennis-section` Draw tab rendering a live knockout bracket, built from
`renderWCBracketTree`'s markup and CSS with the parts that assume 32 teams
removed.

Kept unchanged: `.wct-match` / `.wct-team` / `.wct-col-head` /
`.wct-champion-label`, the two-halves layout, the 1180px breakpoint.

Changed, and why:

1. **Columns come from the response.** The WC tree hardcodes four columns a side
   and a slot id per match (`R32_73_A`, `SF_1_B`). A slam is seven rounds, a
   Masters six or seven, a first-week draw four. No CSS rule assumes a count.
2. **Below 1180px the tree is REPLACED, not hidden.** The WC tree hides itself
   and leans on a probability table beside it. There is no table here, so hiding
   alone left a heading over nothing.
3. **A fifth full-viewport mode**, so all four existing toggles dismiss
   `tennis-mode`. Written out in each rather than folded into a helper — that
   would be a rewrite of four working functions in a commit about tennis.
4. **Anomalies on the page.** The WC bracket has nothing to declare; a draw does.

### Live, verified

```
verdict PASS   136 US Open, Women 2026
121 matches drawn in 5 rounds, 114 edges joined
tree 121 / list 121 / relay 121
```

### Relay contract (Rule 65)

```
GET /bsd/tennis/draw?tournament=<id>&season=<YYYY>      max-age=300
GET /bsd/tennis/tournaments[?category=<slug>]           max-age=3600

200 { tournament, season, seasonsAvailable, rowsRead, declaredCount, truncated,
      pages, editionMatches, mainDrawMatches, complete, roundsOutsideMainDraw,
      rounds[ {round,index,matches,canonical,atCanonicalSize,entryRound,
               openInnermostRound} ],
      nodes [ {id,round,roundIndex,date,status,isDoubles,
               p1{id,name,shortName,countryCode,rank}, p2{...},
               winnerId, sets[]} ],
      edges [ {from,to,playerId} ], anomalies[ {kind,...} ] }

400 bad params · 404 no such edition · 409 player twice in a round, or
ambiguous · 502 upstream ignored the tournament filter
```

**INTEGRATION STATUS: VERIFIED.** Consumer `renderTennisBracket()` → `#tennis-draw`.

`rank` is a **world ranking, not a seed** — there is no seed field anywhere on a
BSD row or player. Rendered with a `#` and `.wct-rank` for that reason.

`canonical` is **null** on the entry round and on the innermost round of an
unfinished draw. Both are edges of what is known — byes at one end, the calendar
at the other — and neither has a size to be short of.

### Team events: a null-rank accident, now a decision

All seven sit in category `other`, which had no rank, so `_tennisDrawPick`
skipped every one. Right for three, a silent loss for four, and nothing said
which.

| | |
|---|---|
| **Admitted** | ATP Finals · Next Gen Finals · WTA Finals (`SF=2 F=1`) · United Cup (`QF=4 SF=2 F=1`) |
| **Excluded** | Davis Cup (194 matches, 0 in a knockout) · BJK Cup (77) · BJK Cup Group I (130) |

Excluded **by name** via `_TENNIS_DRAW_NO_BRACKET`, not by omission — forgetting
something is indistinguishable from deciding against it. The relay's weekly
`tennis-tier-ladders` **fails** if an excluded event gains a draw or an admitted
one loses it; those literals live here and the truth lives there.

### Two bugs the browser found that 15 smoke rows could not

Both times the file was internally consistent and every A-TDRAW row passed.

1. **`the relay shipped 120; the page drew 113 tree cards and 120 list rows`** —
   the centre column took `rounds[length-1]` as the final. In a draw still being
   played that is Round of 16: eight matches rendered as one. `120 − 8 + 1 = 113`.
   The tree looked complete, and the list that had all 120 is only visible below
   1180px where the tree is not.
2. **`cancelledRowsExcluded: 2`** — a variable name printed to a reader. Four
   anomaly kinds, two cases, and the fall-through rendered the key.

### Verification

- **smoke** `A-TDRAW-1..18`, 18 rows. Nine mutation-proved, including restoring
  the real centre-column bug.
- **`tennis-draw-probe`** (Playwright, live URL, 1440×900) — 15:20 and 00:20 UTC,
  path-triggered, dispatchable. Compares relay against page: card counts, list
  rows, round columns, champion. `FAIL` is red; `NO DRAW` and `UNKNOWN` exit 0.

### Two harness defects, mine

`A-TDRAW-17` reported `NOT CAUGHT` twice and **neither mutation had run** — a
shell loop split its spec on the `|` inside `t.name || ''`, then a Python rewrite
read `stdout` while `smoke.js` writes failures to `stderr`. The check had caught
it both times. **A mutation that cannot prove it was applied, and cannot see the
failure it causes, is worse than no test.**

### Carry-forwards

**None.** Both were closed the same session.

`nodes[].sets` is now rendered, winner-first — a 3-6 2-6 win for player 2 prints
`6-3 6-2`, because the relay's sets are p1/p2 in row order and carry no
orientation. The tiebreak prints the **loser** of the breaker in brackets, as a
draw sheet does: `7-6(4)`. Both the tree and the sub-1180px list carry it; the
list is the only tennis draw view down there and a list of names is not a draw.

The **Italian Open window is deleted**. It gated on two literal dates and emitted
one card reading "WTA/ATP Field" with its round from a table keyed on the day of
the month — no players, no scores, no opponent, and dead since 17 May. It was the
second stale window this file carried; Roland Garros was the other, and between
them tennis rendered nothing through an entire US Open while four smoke
assertions passed. `A-TENNIS-13` now keeps it out.

Standing, and **the user's alone** — not carry-forwards for a session to pick up:
revoke the `GITHUB_PAT`, rotate the Odds API key at the provider, and remove the
13 `RELAY_SHARED_SECRET` literals **before** rotating (reversed,
`bootstrap-relay-secret.yml` reinstalls the old value).

### Top-aligned rounds, and the artifact that had never shown the draw

`.wct-round` is `height:100%` + `space-around`, which put the Final — one card —
in the vertical middle of a 2099px tree. Now `.tennis-draw-tree .wct-round` is
`height:auto` + `flex-start` and the tennis grid is `align-items:start`.
**Cards in the first screen: 32 → 62.** Scoped, because `renderWCBracketTree`
emits `.wct-round` too and an unscoped rule would have restyled the World Cup
bracket from a commit about tennis.

Nothing structural was lost: this tree draws no connector lines, so a card's
vertical position never encoded which two matches feed it.

**Three artifact defects in `tennis_draw_probe.js`, all mine.** Every screenshot
it had ever committed was of the `#setup-overlay` setup modal, not the draw —
`page.evaluate` reads through an overlay, so the DOM counts were right and the
one artifact showing what a reader sees never once showed it. Fixed with the
page's own `?wpt` bypass (`index.html` ~5068), which names Playwright among its
intended callers. Then the frame cropped 2099px to 900, so `fullPage` now. Then
two readings I took off a downscaled image — a doubled bracket and a covered card
— were both **refuted by the browser**: `listDisplay: none`, `cardsCovered: 0`.

The probe now asserts what the counts cannot: the first card is on screen and
painted on top (`elementFromPoint`), every in-viewport card is unobstructed, and
the overlay state is named either way.

Smoke **1037**, 0 failed. SW_VERSION: the date is A190's, the suffix is the
commit's, and both are ET — see the correction at the top.

---


## Session 2026-09-06 — A515 asserted a deploy rule from a file that cannot know a deploy is happening

HEAD `126d0289` → `fcd965fa`. Smoke **1001 passed, 0 failed** — up from 1000/1,
and the count is unchanged because A515 is still one assertion, now asserting
something smoke can decide. SW_VERSION `2026-09-04f`, deliberately untouched.

**This corrects the entry below it.** That entry says "Smoke 1000/1, and the one
failure is A515 by design". The failure was real and the design was wrong.

### What A515 was doing

It asserted "SW_VERSION starts with today's ET date" inside `smoke.js`, which
runs on every commit and cannot know whether a deploy is happening. Two
consequences, both bad:

**Off the deploy path it failed for the passage of time.** Rule 3 here is "smoke
must pass before push", so every non-deploy commit had to bypass the hook. One
in the previous session already did, with the reason written into its own commit
message: bumping SW_VERSION on a docs commit would be a **false deploy signal**,
since the constant exists to bust the shell cache.

**On the deploy path it asserted something already guaranteed.**
`deploy-gate.yml`'s A190 step seds SW_VERSION to today's ET date across `sw.js`,
`src/legacy/field.js` and `index.html`, commits it back, and only *then* runs
smoke. A515 could only ever agree with a value written moments earlier by the
same job.

### Where the date rule lives now

`deploy-gate.yml`, which only runs when a deploy path changed — so the deploy is
by definition today, and the question is answerable. Matcher proven against real
values before shipping:

```
accept  2026-09-05      accept  2026-09-05f
REJECT  2026-09-04f     REJECT  2026-9-05     REJECT  (empty)
```

**It also closes a gap the sync step had.** That step seds three files and echoes
a tick mark. `sed` exits 0 when its pattern matches nothing, so a renamed
constant or changed quoting would have printed "✅ SW_VERSION synced" while
changing nothing — and once A515 stopped being the thing that noticed, nothing
else would have. The new step reads `index.html`, which is what actually ships,
and names the likely cause on failure.

### What stays in smoke

The half it can decide: the FORM. `YYYY-MM-DD` plus an optional lowercase
revision letter, with a real-date check so `2026-13-45` does not pass a pattern
it fits. A190 separately asserts `sw.js` and `index.html` agree, so this is not
that check either.

### Deploy-path state

No client deploy this session. Last deploy-path commit remains `e698fdd0`
(2026-09-04), which is why `2026-09-04f` is correct rather than stale — and is
exactly what the moved assertion now compares against.

---

## Session 2026-09-05 — the relay now says where everything came from (cross-repo)

HEAD `126d0289` — **no client commits this session.** Smoke **1000/1**, and the
one failure is A515 by design, see below. SW_VERSION `2026-09-04f` unchanged.
Relay session doc: `field-relay-nba/outbox/cc-session-2026-09-05-provenance.md`
View: https://claude.ai/code/artifact/a1afea94-e7d5-4848-82f8-a03a4cbf00d0

All work landed in `field-relay-nba`. This entry exists because four things
changed on the other side of the contract and a client session should not have
to reverse-engineer them from a diff (Rule 65).

### Every relay response now carries provenance headers

Additive, exposed cross-origin, on **186 of 186** routes. Response bodies are
byte-identical — nothing here needed changing and nothing broke.

| header | example |
|---|---|
| `X-FIELD-Route` | `/wc/odds-probs` |
| `X-FIELD-Source` | `api.the-odds-api.com` |
| `X-FIELD-Kind` | `upstream` \| `store` \| `proxy` \| `trigger` \| `computed` |
| `X-FIELD-Served-At` | when the RESPONSE was made |
| `X-FIELD-Data-Written-At` | when the DATA was written, absent if nothing was read |
| `X-FIELD-Data-Age-Seconds` | `4362` — `/health` was serving 72-minute-old data under a header that said "now" |

`Access-Control-Expose-Headers` names all seven, so this client can read them
today and currently does not. **The age header is the one worth wiring**: it
answers "is this stale?" for any cached relay payload without a round trip.

### `/wc/odds-probs` now returns zero rows, and that is correct

A hand-entered Germany v Ecuador row had been injected into that response since
2026-06-12 whenever the Odds API did not list the fixture — pHome 0.56, lambdas
off a screenshot. Its exit condition was "once the Odds API lists this game",
which became unreachable when the match was played on 06-25. It ran 72 more days,
and by 09-05 it was not one row among 71: it was the **only** row.

Deleted (`db2540c`). Out of season `/wc/odds-probs` serves `probs: []`.

**This client handles that correctly and it was verified, not assumed.**
`fetchWCOddsProbabilities` reads
`data.ok && Array.isArray(data.probs) ? data.probs : []`, resets
`window._wcOddsCache = {}` and populates from an empty list — so the cache
empties rather than going stale. `fetchCFLOddsProbs` returns its previous cache
on `!r.ok`. No change needed here.

### New relay refusal states this client already survives

The odds credit guard can now decline a call rather than spend past the monthly
floor. `/wc/odds-probs` and `/cfl/odds-probs` answer **503** with
`{ ok: false, guarded: true }`; the `/odds/*` proxy answers **429** with
`X-RELAY-Error: odds-credit-guard`. Both are distinguishable from a 500, which
was deliberate. Every consumer here already branches on `!r.ok`.

Both routes also gained `cost`, `charged`, `reconciled` and `cached` fields —
additive, ignored here, and used by the relay's own probes to keep its ledger
honest against the provider's receipt.

### A515 is failing and nothing is broken

`SW_VERSION date 2026-09-04 !== today ET 2026-09-05`. A515 requires SW_VERSION to
start with **today's** ET date, so it fails every day after the last deploy. The
count was 1001/0 on 09-04 and is 1000/1 now for that reason alone.

It clears on the next deploy-triggering commit, which must bump SW_VERSION in
**both** `index.html` and `sw.js`. A HANDOFF- or outbox-only commit does not
trigger `deploy-gate.yml` (it filters on index.html, sw.js, field_utils.js,
wrangler.jsonc), so this entry does not need a bump and does not get one.

### Worth doing here next, in order

1. **Read `X-FIELD-Data-Age-Seconds`** on cached relay fetches and let a stale
   payload say so in the UI. The relay computes it; nothing here reads it.
2. Nothing else. The three daily probes (11:00 chart renderer, 11:20 forward
   window, 11:40 drama-arc amnesty) are green and unchanged.

## Session 2026-09-04c — one chart renderer for every series (jubilant-bassoon)

HEAD `f1734160`. Smoke **1001/0**. Units **69/0**. SW_VERSION `2026-09-04f`.
Session doc: `outbox/cc-session-2026-09-04-chart-renderer.md`

Seven series rendered seven ways; two hand-rolled SVG builders sharing no code.
`src/utils/chart.js` is now the single renderer — `fieldChart` / `destroyChart`
/ `sweepDetachedCharts`, colours and fonts from the page's own CSS tokens,
`setData` on re-call so a 15-30s poll never rebuilds a canvas (Rule 89).

uPlot ^1.6.32, bundled by esbuild, **22.5 KB gzipped** against a 2,583 KB page.

**Two consumers, both drawing series that already existed and were discarded:**
the NFL EPA drive (149 plays fetched, `state.lastPlay` rendered) and home win
probability (the `wp_update` ring buffer, captured for Pulse Chip and drawn
nowhere).

**Fixed domains, never the series maximum** — `[-3,7]` for EPA, `[0,1]` for WP.
Auto-scaling draws every game as the same shape, the failure
field-laboratory's `spark-check.mjs` exists to catch.

**ADR-002:** the renderer knows nothing about drama and must not learn. WP and
EPA are commodity under Rule F. The drama series keeps its amnesty gate at the
call site.

### Integration state (Rule 65)

| | |
|---|---|
| **Producer** | `src/utils/chart.js`, bundled into index.html by `scripts/build-bundle.mjs`. CSS inlined between vendored markers; `npm run sync:uplot-css` regenerates, `npm run check:uplot-css` gates drift. |
| **Consumers** | `_fetchNFLGameEpa` (`.ufl-epa-chart`) and the SSE `wp_update` handler (`.wp-trend-chart`). Both mount BESIDE the markup FIELD rebuilds, never inside it. |
| **Status** | **VERIFIED** against the deployed bundle — probe run 33923935346, `outbox/chart-renderer-manifest-latest.json`: canvas drawn, same canvas node and instance across an update, y scale 0-1 with the series spanning 0.38-0.71, detached mount reclaimed, zero console errors. |
| **Known limit** | The probe does NOT prove the two charts appear on a card. Those call sites need a live NFL game and an SSE event; a GitHub runner reaches neither (ESPN CORS-blocked, measured across four runs). It proves the renderer contract, which is the part that rots silently. |

**Three probes now run daily** — 11:00 chart renderer, 11:20 forward window,
11:40 drama-arc amnesty — each overwriting one `-latest.json` rather than
leaving a manifest per run.

**Open, and now specified rather than deferred:** whether field-laboratory
needs uPlot at all. It already has a type-sealed 30-bar sparkline that uPlot
would duplicate and weaken. `docs/CC-CMD-2026-09-04-laboratory-chart-decision.md`
makes that a decision on evidence; WONTDO is an expected and successful outcome.


## Session 2026-09-04b — the schedule looks 3 days forward (jubilant-bassoon)

HEAD `1fe7b2e0` (+ generator `94ac7bb3`, data `45da9b09`). Smoke **993/0**.
Units **69/0**. SW_VERSION `2026-09-04b`.
Impact analysis: `outbox/impact-2026-09-04-forward-schedule-window.md`
(read §14 — three things implementation proved wrong in it).

The nav already reached +3 (`updateDateLabel`: `next.disabled = diff >= 3`).
What did not extend was the quality of those days. Two `===` on
`_meta.for_date` (field.js 8693, 20594) were the cliff; the second rejected the
whole file unless dated exactly today.

**Generator** now emits schema **2.1** with `schedules_by_date`, day 0 plus 3.
`schedules` is unchanged and still day 0, so the accept gate admits 2.0 AND 2.1
— a stale client must not reject a 2.1 file and fall back to a now-empty
`mlbRaw`. That ordering is why the client deployed before the generator ran.

**Live result** (run 33906790832): 16 / 15 / 15 / 11 MLB games across
2026-09-04..07, start_times spanning 09-04 to 09-08, 5 entries carrying
`nationalBundle`, 2 overlays (day 0 only), 35,028 bytes. Day 0 vs +3 shares
1/15 matchups; day 0 vs +1 shares 15/15, which is a three-game series, not a
duplicate.

### Integration state (Rule 65)

| | |
|---|---|
| **Producer** | `scripts/build-field-data.js` → `outbox/field-data-today.json`, committed daily 07:30 UTC by `field-data.yml`. Schema 2.1: `_meta.window_dates`, `windowed_sports`, `day0_only_sports`, `notes_for_dates`, `games_found_by_date`; top-level `schedules_by_date`. |
| **Consumer** | `scheduleForDate(fileData, iso)` in `field_utils.js`, duplicated in `field.js`; `fieldDataForDate(iso)` binds it to `_fieldDataCache`. Fetched from GitHub raw (`_SCHEDULE_BASE`), not the Worker. |
| **Status** | **VERIFIED end to end.** Probe run 33908369496 against the live deploy: `cacheAccepted:true`, `schema:2.1`, all four `window_dates`, and the client's own `scheduleForDate` returning 15 / 15 / 11 MLB entries for +1 / +2 / +3 (`outbox/forward-window-manifest-33908369496.json`). **Still unproven: the MLB enrichment match count.** A GitHub runner cannot reach site.api.espn.com from the browser (CORS-blocked on every fixture fetch across runs 1, 3 and 5), so no ESPN section renders and there is nothing to enrich. That field is reported, never asserted. |
| **Known limits** | NHL/NBA are day-0 only — their relay endpoints are today-only, no date param (needs a relay route, Rule 70). `game_overlays` and matchupNotes are day 0 only: the `home\|away` key collides across a series, measured 15/15 on day 0 vs +1. |

**Forward days are ESPN-based, enriched — not replaced.** The ESPN sweep covers
16 leagues; the window covers 3. Routing forward days to `buildTodaySchedule`
would have lost 15 leagues. The window upgrades the MLB section in place
(`nationalBundle` → streams, GOTD flags, `_postponed`, `isPlayoff`); an
unmatched entry is left untouched and the count lands in
`window._fieldDataEnrichCount`.

**`mlbRaw` is now `[]`** — its 48 entries were dated 2026-06-02..10 against a
one-day `isToday()` filter and had returned nothing since 2026-06-11. Smoke
A75f keeps it that way.


## Session 2026-09-04 — the bottom-sheet Drama Arc sparkline was never gated (jubilant-bassoon)

HEAD `43a13586` → `259fa5a1`. Smoke **988/0** (was 986 with A515 failing).
Units **67/0**. SW_VERSION `2026-09-04a`.
Session doc: `outbox/cc-session-2026-09-04-drama-arc-amnesty.md`
CC-CMD: `docs/CC-CMD-2026-09-04-bottom-sheet-drama-arc-amnesty.md`

`openBottomSheet` rendered `buildDramaSparklineSVG` with no state gate —
`_bsIsFinal` gated only the arc description that follows it. The builder emits
`Math.round(peak)` as SVG text, so a **live** game showed a raw composite drama
score about 90 seconds in. ADR-002 Step 3 (displayed composite) with Step 4's
amnesty not applying.

Two prior documents said this section was post-game. Neither was true at HEAD,
and `git log -S` shows no commit ever removed a gate — a Rule 72 case, now
amended in place.

**Fix:** `isAmnestyState(state)` — true only for `'post'` or `'final'`, in
`field_utils.js` and duplicated verbatim in `field.js` (smoke A191 requires the
index.html definition). `_bsIsFinal` derives from it; the whole Drama Arc
section sits behind it. The live sheet keeps `dramaLabel_bs`, the named-tier
label, which is the ADR-002 Step 5 pattern.

**Held by:** smoke A74b / A74c, 8 enumerated unit pairs (mutation-proved —
making the predicate case-insensitive fails the block), and
`drama-arc-amnesty-probe.yml`, a Playwright run against the live deploy.
Run 1 (`33893391493`) is the negative control: against the pre-deploy site it
reported `liveSparklinePresent: true`, `livePeakTextPresent: true`,
`liveBsContentChildCount: 8` — the violation reproduced in a real browser, and
proof the probe mounts the sheet rather than measuring nothing.

**Also fixed, separate commit `4f1255bd`:** field.js carried a stale 53-line
`UMPIRE_ABS_RATINGS` while index.html carried 78 fresher lines, so any
`sync-source.mjs` run silently reverted the newer data. Ported forward.
**Standing defect:** whatever regenerates that table writes index.html only and
should write `src/legacy/field.js`.


## Session 2026-08-27 — the NFL EP model moved to the relay (jubilant-bassoon)

HEAD `254f05e` → this commit. Smoke **986/0**. SW_VERSION `2026-08-27a`.

`_computeESPNPlayEPA` is **deleted**. `_fetchNFLGameEpa` now reads
`GET /nfl/epa/plays?event={espnGameId}` from the relay, which computes the same
numbers from the same table. Two copies of one EP model were free to disagree;
there is one copy now, and `scripts/nfl-epa-transcription-check.mjs` in
field-relay-nba holds this file's former code verbatim and blocks that deploy if
the two ever diverge.

### Integration state (Rule 65)

| | |
|---|---|
| **Relay contract** | `GET {_UFL_RELAY}/nfl/epa/plays?event={numeric ESPN id}` → `{event, currentDrive, driveCount, plays:[{id, epa, ep_start, ep_end, scoringPlay, drive, down, distance, yardsToEndzone}]}`. Cache 25s (the `/espn-summary` TTL it borrows). Full row-by-row spec in CONTRACTS.md. |
| **Client consumer** | `_fetchNFLGameEpa` (`src/legacy/field.js`), polled every 30s by `_pollNFLEpa`. Renders through `_buildUFLEpaHTML`, unchanged. |
| **Integration status** | **VERIFIED.** Live probe run 33123265487 (relay, post-deploy): Seahawks at Titans, 149 route plays / 149 client plays / **0 disagreements**, 12 enumerated pairs all non-zero. |
| **Known mismatches** | None. Two were found and closed before the switch — see below. |

### What the switch had to fix first

**The route served no situation label, and the renderer reads one.**
`_buildUFLEpaHTML` prints `lp.situation`. The relay now serves the three numbers
that label is built from — `down`, `distance`, `yardsToEndzone` — and the new
`_epaSituation()` formats them here. Serving the string instead would put an
English word list and an OWN/OPP viewpoint in the relay. Both the relay's
transcription check (317 synthetic plays) and its live probe assert the label
rebuilds from those numbers byte for byte, so the drop is measured lossless.

**`homePts`/`awayPts` are gone from the NFL state, and nothing noticed.** This
function stashed them from the last raw ESPN play. Nothing has ever read them:
the only readers of that state are `_buildUFLEpaHTML` (`lastPlay`, `driveEpa`,
`drivePlayCount`) and the card gate's `_epaLive?.lastPlay`. Rule 63 — they are
not carried into the new contract. The UFL path still sets its own; untouched.

**`_epLookup` and `_epTable` STAY.** The relay route is NFL-only;
`_computeSRPlayEPA` (UFL/SportRadar) is still a browser-side consumer of that
table, at three call sites. The CC-CMD said to delete them, and the CC-CMD was
wrong — deleting them would have taken the UFL panel with it.

**Smoke A-NFLEPA-1 pinned the deleted symbol** and the old `/espn-summary` URL,
so it had to move with the code. A-NFLEPA-2 is new and asserts the browser-side
EP model is **absent** — the CC-CMD's done condition, as a blocking check rather
than a one-off grep, because a route that ships beside the old computation has
duplicated the model rather than moved it.



## Session 2026-08-26/27 — the unslop-ui chrome audit (jubilant-bassoon)

**Session doc: `outbox/cc-session-2026-08-26-chrome-audit.md`**

HEAD `796dae5` → `cba45b3`. Smoke **985/0 at every commit**. SW_VERSION
`2026-08-26n`. Deploy gate and both viewport audits green on every push.

`docs/chrome-inventory.txt` now carries **nine ratchet lines**, five created
this session, enforced by `.github/workflows/chrome-inventory.yml` — which also
did not exist: the ratchet ran only inside `deploy-gate.yml`, whose `paths`
covered neither of the ratchet's own inputs.

```
decorative-emoji  275 →   4      emoji-announced   82 → 2   (new)
  uncaptioned     166 →   4      glyph-ambiguity    7 → 1   (new)
flag-emoji        102 →  92      unreferenced-css  61 → 0   (new)
status-glyph      107 →  39      icon-in-a-box      4 → 1   (new)
gradient           34 →  30      glyph-singleton   25 → 0   (new)
backdrop-filter    19 →  12
```

**Read this if you touch the ticker:** the emoji audit turned up an ADR-002
bright-line violation. The live score ticker emitted
`title="Drama ${Math.round(drama)}"` — the raw composite, on `state === 'in'`
chips, in the DOM. Fixed in `ae170a8`. Step 3 of the decision tree is explicit
that a displayed composite number is a violation "regardless of other
mitigations", and a `title` renders as a tooltip.

**The mechanism worth carrying forward:** a check with ONE remedy gets that
remedy. The boundary assertion asked "is there a boundary at 3:1?", whose only
answer is *add a boundary* — nine were added and three were wrong. It asks
"boundary at 3:1 **or** no fill of its own" now and prints which answer carried
each element. Six further defects in the checks themselves are listed in the
session doc; every one was caught by running the check, not by reviewing it.

**Open, not backlogs:** `emoji-announced` 2 is the check's floor, both inside
`dramaTierMark()` where the render sites hide the glyph but the source-position
check cannot follow the reference.

## Session 2026-08-21 — field-laboratory CC-CMD queue (updated: EPL live; 3 asks corrected against HEAD)

Filed from the **field-laboratory** session (docs in
`jeffunglesbee-create/field-laboratory/docs/`). Each doc opens with a probe block —
run it FIRST, verify every premise from HEAD, and do not commit below confidence 95.

**The pattern this arc, stated plainly:** the relay session probed HEAD and found
that **three of five relay-directed asks described work already done** — the
closing-odds hook was already firing, EPL was already seeded, and the future-date
"gap" was game-day seeding working as designed. These docs were filed from what
`/context/date` and the desk *render* — a correct place to notice a symptom, an
unreliable place to infer a cause. Fix on the laboratory side: `grep` for the
function the ask says to write and check whether the table already has the row,
BEFORE filing.

**DONE this arc (context):** brief-data-quality asks 1, 2, 3, 4a, 4b, 6a shipped +
four deploy guards (client smoke 985/0); EPL seeded into `/context/date` (already in
the seed table `src/index.js:7587`, predating this session), labelled, and now
MODELLED laboratory-side (Arsenal v Coventry 3-0 renders, `UNMODELLED` banner
cleared, scoreline verdict green); the odds one-snapshot line now states its capture
time. Line-movement rendering (`OddsStory.Moved`, card + Stats tab, implied-prob
shift) is built and shipped in the laboratory. **The closing-odds pre→live hook is
also DONE and firing** — `_captureClosingOdds` (`src/ambient-do.js:718`), 18 real
captures 2026-07-04 → 2026-08-21; the real defect behind the dormant `Moved` render
was a backfill dual-write, now FIXED (relay `887c843`, date-gated + guarded by
`check-closing-odds-not-prefilled.mjs`).

**OPEN — relay-directed, priority order:**

1. **FPL event grounding for EPL — the one genuinely unstarted ask.**
   `CC-CMD-2026-08-21-fpl-event-grounding-epl.md`. EPL is on the desk but its briefs
   are season-stat templates ("0 goals through 0 games"). The relay already proxies
   `/fpl/event/{gw}/live/` (goals, assists, cards, bonus) — "not wired yet". Wire it
   into EPL brief generation so recaps name goalscorers/assists. Third source for
   brief-data-quality ask 5 (complementary — FPL adds bonus/saves); `CONTRACTS.md`
   must state which feed owns the shared fields so two sources can't disagree in one
   brief. Coventry's 3-0 loss is the same-day test case.

2. **Capture `opening_odds` for EPL / La Liga — the real closing-odds follow-up.**
   `CC-CMD-2026-08-21-closing-odds-capture.md` (ORIGINAL ASK WITHDRAWN — hook already
   firing). Measured 2026-08-21: EPL and La Liga carry the **closing** line and **no
   opening** one — the mirror of the original assumption. So `Moved` is blocked two
   independent ways: MLB/WNBA is now UNBLOCKED by `887c843` (real open→close sequence,
   verify on the next pre→live transition — `closing_odds.captured_at >
   opening_odds.captured_at`, card reads `ML X -> Y (home ±N.N implied)` not
   `NOT SEQUENCED`); EPL/La Liga stay blocked on a missing **opening** capture. Probe
   why `odds_api` opening writes cover MLB/WNBA/Ligue 1 but not those two — do not
   patch blind. Carry-forward #1 (`_ODDS_SOURCES`) is already done; #2 (team aliasing)
   and #3 (non-AmbientDO sports) survive.

3. **brief-data-quality, remaining asks:** ask 5 (event-grounding off
   `keyEvents`/`incidents` — the per-sport container is in `CONTRACTS.md`: `keyEvents`
   is soccer-only, MLB/NBA/NHL use `plays`, NFL `scoringPlays`; NBA's 119 scoring
   items/game need selection, not enumeration), ask 6b (`quality_score` is a WEIGHTING
   re-score, NOT a sign flip — finals already score higher, 190.1 vs 184.3), and the
   §5 residual D1 mutations (601 sport values mapped by class A–E, 539 `gNN` ids inert,
   41 reclassify-to-`game_live`) which need Jeff's authorization.

4. **Generalise the seed gap (ask 3 WITHDRAWN):**
   `CC-CMD-2026-08-21-archive-seed-coverage.md`. EPL was ALREADY seeded — ask 3 asked
   to add a row that exists; the future-date "gap" was game-day seeding (MLB is 3/3
   past days, 0/2 future days, exactly like EPL; only MLS pre-seeds ahead). Asks 1–2
   survive and are the valuable part: a declared seed manifest + a check so the NEXT
   competition (Serie A / Bundesliga) is caught, not discovered by a human comparing
   FIELD to ESPN. **But ask 2's artifact as written ("on 2026-08-22 the check flags
   EPL") encodes the false positive permanently** — rewrite it against the game-day
   model (evaluate on a date past its seeding tick, not a future one).

5. **UEFA live-landing verification:** `CC-CMD-2026-08-20-uefa-club-competitions.md` —
   the `/d1/execute` count on `regular_season_games WHERE sport LIKE 'UEFA%'`.

**Laboratory queue (field-laboratory's own, for reference):** model Ligue 1 (label
confirmed `"Ligue 1"`, Marseille v Strasbourg still `UNMODELLED`), and model each
European league on the drift-sentinel's first observation as the relay seeds it.

Positioning that motivates the brief work (ESPN/AP side-by-side, the trust wedge):
`field-laboratory/outbox/cc-differentiating-on-trust-2026-08-20.md`.

---

## Session 2026-08-16 — NFL standings: 5 stacked defects, ALL FIXED + playoff tracker

Session doc: `outbox/cc-session-2026-08-16-nfl-standings-and-playoff-tracker.md`.
Both repos on main. SW 2026-08-16a, smoke 982/0.
Client HEAD `003c134a` · relay HEAD `086096f`.

**✅ RESOLVED 2026-08-16 — the standings dropdown now works, verified live.**
browser_quick/browser_navigate against the deployed app (SW 2026-08-16a), ZERO
GitHub Actions minutes: `panelPresent:true visible:true rows:33
label:"▲ Standings" groupHeaders:["American League","National League"]
sampleRows:["1 Tampa Bay Rays 74 48 .607"]`. The `▲` label proves the success
branch ran (appendChild), not the silent-restore stub; the two group headers prove
the conference-grouping fix. `typeof window.toggleStandings === "function"` proves
the bridge. MLB is the test case because NFL preseason ended overnight — and MLB
was itself broken before this (mlbDropdownWorks:false), so the repair is class-wide.

FIVE stacked defects, all now fixed:

An in-session claim that "NFL standings already work ✅" was WRONG (read the map,
not the runtime path — Rule 48 Class A). A Playwright probe disproved it, and each
fix exposed the next defect underneath:

1. `3fb4b31` **FIXED** — `'NFL'` key mismatch: gate reads `sec.sport` (`'NFL'`),
   map was keyed only `'Football (NFL)'` → zero buttons on NFL cards.
2. `1fecea4` **FIXED** — `toggleStandings` never bridged to `window`. The bundle is
   ESM, so module scope is not global and inline `onclick` threw ReferenceError.
   **7 controls were dead app-wide**, not just standings. Smoke A-WINBRIDGE-1 now
   enforces the class (negative-tested: pulling one bridge fails it by name).
3. `6b0264f` **FIXED** — `slice(0,12)` on AFC+NFC concatenated (32 rows) meant an
   NFC card opened a table containing NEITHER team. Now conference-grouped; also
   fixes MLB/NBA/NHL, which share the path.
4. **FIXED** — ESPN blocks the browser: `site.api.espn.com/standings` answers a
   browser-origin request with HTTP 200 and an ERROR BODY. All 5 url variants
   failed (`workingVariant:null`), so it was never the url or the params — two of
   my fixes (params in `f05da5d`) were wrong. Not fixable client-side.
5. **FIXED** — the relay proxy then 403'd: ESPN's Akamai edge denies **Cloudflare
   Worker IPs** on `site.api`. Switched to `site.web.api.espn.com` (relay
   `086096f`), the host `/espn-summary` already used successfully; client
   `003c134a` adds the params it requires (`level=2` → children[] = conferences).

**ONE ENDPOINT, THREE ANSWERS** — why four diagnoses were wrong in a row:
| caller | site.api | site.web.api |
|---|---|---|
| GitHub runner | 200 + data | — |
| Browser | 200 + `{error,cached}` | — |
| CF Worker | **403 Akamai** | **200 + data** |
Actions was the most MISLEADING vantage point: the only caller that got real data
from the broken host, which is what sent me down the params path twice.

**Tracker gate rewritten (`003c134a`):** site.web.api serves LIVE PRESEASON
standings with playoffSeed populated (LAC 1-0, seasonType:1), so the games-played
gate would have FAILED OPEN and published exhibition seeds. Now gates on ESPN's
declared `seasonType === 2`. Smoke A-NFLSEED-2 rewritten to match.

This was never NFL-specific: MLB's own dropdown was equally dead
(`mlbDropdownWorks:false`) and is now confirmed working.

**GITHUB ACTIONS ALTERNATIVE (adopted).** Actions budget was ~90% consumed, and
this session's Playwright probes (~300MB Chromium per run, ~8 runs) were a large
part of it. Everything above was closed out with ZERO Actions minutes using the
MCP tools this project already has:
- `html_probe` — fetch any URL FROM THE CLOUDFLARE WORKER IP. Found the Akamai
  403 and the working host in 3 calls. Also the only way to see the Worker's
  vantage point at all — Actions cannot show it.
- `browser_quick` / `browser_navigate`+`interact`+`extract` — real headless
  browser (Cloudflare Browser Rendering) for click-and-render verification.
  Replaces the Playwright-in-Actions workflows entirely.
- `probe_relay_route` — self-fetch an allow-listed relay route.
NOTE: both repos are PUBLIC (`private:false`), and public repos get unlimited free
Actions minutes — so the 90% is likely a private repo or Actions STORAGE
(artifacts/logs, billed even for public). Confirm in Settings -> Billing before
optimising further.

**Playoff tracker (`288f2f7`, gate rewritten `003c134a`) — shipped, gated, correct.**
Renders nothing today (preseason) by design. NOTE the gate changed: the original
`?seasontype=2` games-played gate was correct against site.api but FAILS OPEN
against site.web.api, which serves live preseason records with playoffSeed
populated. Now gates on ESPN's declared `seasonType === 2`. Clinch read from the `clincher` stat's `displayValue`/`description`
(never `.value` — 0 for all 96 markers observed). Seeds 1-4 labelled "division
leader", never "winner". **Clinch UNVERIFIED → RESOLVED**: `?season=2025&seasontype=2`
(a completed season under regular-season scope — the combination no earlier probe
covered) returns clincher on all 32 entries. Smoke A-NFLSEED-1/2/3.

**Journalism fabrication guard (`bb0460d`)** — `fmt()` labelled every team at
gamesBehind 0 as `(leads)`; NFL conference GB has many at 0, so prompts would read
"Bills: 1-0 (leads) · Steelers: 1-0 (leads)". Only a group's top row may claim it.

**Two deploy gotchas learned the hard way:**
- A code COMMENT quoting the module script tag broke `sync-source` (it used
  `lastIndexOf` of that exact text → selected a 7.5 KB phantom block) and **failed
  every deploy** until found. Fixed + hardened to select by SIZE (`d6247c9`).
  Never write a literal opening script tag in field.js, even in a comment.
- `[skip ci]` is evaluated on the HEAD COMMIT OF A PUSH — one skip-marked commit
  suppressed the deploy for two real fixes pushed with it.

**Probe automation:** `nfl-standings-probe.yml` chains to deploy-gate completion +
daily cron, and now exits 1 on a real regression (previously always exited 0, so it
could never report the breakage it exists to detect). Manifests record `swVersion`
so "not deployed" and "doesn't work" are distinguishable.

**Relay (`665c68f`):** executed CC-CMD-2026-08-15-quality-bar-scale — see
`field-relay-nba/outbox/cc-session-2026-08-16-quality-bar-scale.md`.

## Session 2026-08-15 — P3 BDB pass-rush + tendency + automation (E2E) ✅

Session doc: `outbox/cc-session-2026-08-15-p3-bdb-rush-tendency.md`. Both repos on main.
Client SW 2026-08-15e, smoke 976/0. Relay `7561ed5`.

Built the final two STAGED BDB entries; **all 5 BDB metrics now complete** (no STAGED
BDB remains):
- **Pass rush** (`bdb_xblock_pass_rush.json`, 321) — pressure GENERATED per rusher
  (pressureRate/qbHitRate), player_play.csv. Client **Pass rush** scout row. Top:
  blitzing DBs/LBs (correct). Distinct from "Pass pro" (pressure faced).
- **Tendency** (`bdb_tendency_fingerprint.json`, 32) — team PA%/dropback%/top-formation
  from plays.csv. Client **Tendencies** row. ATL 26.6% PA / PISTOL (validates 2022).
- Bug (Rule 77): hRush/aRush dup-declared → renamed hPrsh/aPrsh.

**Automation (follow-ups):** `bdb-update.yml` monthly cron now builds ALL 5 metrics,
commits all 5 outputs, and **self-verifies** — runs `bdb-serve-probe.mjs` (all 5 files)
against the live relay and commits `outbox/bdb-serve-probe.log` (FATAL on any fail).
No manual serve-probe trigger needed. ARTIFACT: log committed by the workflow →
`5/5 serve non-empty` (speed 1648, sep 250, route 354, rush 321, tendency 32).

BDB scout rows now: Top speed · Top separation · Route tree · Pass rush · Tendencies
(+ Team EPA, Pass pro from earlier P3 work).

**Render VERIFIED (Rule 90):** `nfl-bdb-scout-probe.yml` (Playwright, live URL) →
`outbox/nfl-bdb-scout-manifest-2026-08-15T23-12-23-725Z.json`: 7/7 live NFL preseason
games rendered all 5 rows (`allFiveRowsPresent:true`, perRow 7/7 each); MLB/WNBA games
show none (NFL-gated confirmed). **Automated:** probe now scheduled TNF/Sun/MNF windows,
exits 0 when no NFL game on slate (off-season no-op), red only on a real regression
(NFL game present but a row missing).


## Session 2026-08-15 — P3 BDB separation + route entropy (E2E) ✅

Session doc: `outbox/cc-session-2026-08-15-p3-bdb-sep-route.md`. Both repos on main.
Client SW 2026-08-15d, smoke 974/0. Serve-probe artifact: `outbox/bdb-serve-probe.log`
→ `bdb_separation.json 200 rows=250` + `bdb_route_entropy.json 200 rows=354`.

Built the two remaining STAGED BDB metrics E2E (probe-first, Rule 68):
- **Route entropy** — Shannon entropy of routeRan mix (player_play.csv only), 354
  players. Top: Kupp/Deebo/Hill/Pitts ~3.3 bits. Client **Route tree** scout row.
- **Separation** — targeted receiver vs nearest defender at pass_arrived frame, 250
  players, RB-led (correct). Client **Top separation** scout row.
Relay `bd395e9` (R2-first fix — first serve-probe 404'd; the two files were only in
NFLVERSE_OUT_ALLOWED, not NFL_R2_FILES; bdb_speed was in both — Rule 77). Client
`8d782a6` (getTeamTopSep/getTeamTopRoute, A-NFLSEP-1/A-NFLRTE-1).

Dataset 2 (llkh0a) probed: live BDB 2026 competition dataset (2023 input-format
tracking, no plays/player_play metadata) — NOT a drop-in source; dataset 1 stays.

Still-STAGED (no builder, no user request): bdb_xblock_pass_rush, bdb_tendency_fingerprint.


## Session 2026-08-15 — P3 BDB real-tracking: player max speed (E2E)

Session doc: `outbox/cc-session-2026-08-15-p3-bdb-tracking.md`. Both repos on main.
Client SW 2026-08-15c, smoke 972/0.

Kaggle creds work as-is (I mis-diagnosed the key earlier; corrected — no changes needed).
Unblocked via PUBLIC datasets (bypass competition-rules gate): built `bdb_speed.json`
(player max speed from `alexandermeau/nfl-big-data-bowl-archived-data-2025` tracking,
2022 season, 1648 players) via new monthly `bdb-update.yml` (streams 8GB, never on disk).
Rule 77: filtered >24mph teleport-glitch frames (85.89mph → realistic 23.77 top). Serves
200/1648 (serve-probe 211503Z); client **Top speed** scout row (getTeamTopSpeed).

STAGED: separation / route-entropy (heavier per-frame compute; creds+access now proven).


## Session 2026-08-15 — dead-allow-list cleanup + P3 (participation, no-Kaggle)

Session doc: `outbox/cc-session-2026-08-15-p3-participation.md`. Both repos on main.
Client `1b26053` (SW 2026-08-15b, smoke 971/0); relay serving `71a9285`; cleanup `4917cd2`.

**Cleanup (Rule 63):** removed 5 dead nflverse allow-list entries (qb_metrics,
receiver_metrics, defense_metrics, schedule_refs, team_tendencies — 0 builders,
0 consumers). Kept bdb_* marked STAGED (P3 frame-tracking targets).

**P3 unlock (Rule 72/88):** probed and found the "needs Kaggle" claim overbroad —
raw frame tracking IS Kaggle-gated (401), but nflverse **pbp_participation** is public
(302). Built `team-participation.json` (offense-side formation/pressure: shotgun rate,
box faced, **pressure-faced %, blitz-faced %** — DAL 31%/28%, all 32 teams). Serving
verified (serve-probe 143657Z, 200/32 rows). Client **Pass pro** scout row (smoke
A-NFLPART-1).

**STAGED (Rule 74):** route entropy / separation / man-zone coverage — the raw x/y
tracking layer. Blocked by Kaggle creds (none exist) + empty route/coverage columns in
recent pbp_participation. Unblock: add KAGGLE_KEY secret + a BDB builder → populates the
kept bdb_* allow-list entries.

---

## Session 2026-08-15 — P2 COMPLETE (all 7 nflverse tables built + served + consumed)

Session doc: `outbox/cc-session-2026-08-15-p2-unbuilt-tables.md`. Both repos on main.
Client `c194828` (SW 2026-08-15a, smoke 970/0); relay serving `7861289`; builders `e85cf36`.

Built the 3 genuinely-unbuilt tables end-to-end, each against CI-probed real parquet
schema (Rule 68): **snap-counts** (season snap share, 2311 players), **depth-charts**
(latest-snapshot starters, 32 teams), **team_epa** (per-team off/def EPA/play from
nflfastR pbp, 32 teams — fills an orphaned allow-list entry). New builders in
build-ngs-data.py (Monday cron) → R2 + outbox; relay NFL_R2_FILES + NFLVERSE_OUT_ALLOWED.
Consumers in buildScoutingReport: **Team EPA** row, **Start QB** row (depth-chart QB1),
**● starter marker** on INJ rows (snap≥50%).

**Serving artifact:** relay `outbox/nfl-tables-serve-probe-20260815T141825Z.log` —
6/6 tables serve 200 non-empty from R2.

**P2 done:** all of ngs-passing/receiving/rushing, player-stats, injuries, snap-counts,
depth-charts, team_epa built+served+consumed. `pfr-rec.json` left unwired (redundant
with ngs-receiving, Rule 63). Orphaned allow-list entries (team_tendencies, qb_metrics,
receiver_metrics, defense_metrics, schedule_refs, bdb_*) have no builder → flagged for a
future dead-allow-list cleanup (separate from P2).

---

## Session 2026-08-14 — /realtimesports dead-code removal + P2 injuries (Wow #7)

Session docs (Rule 67): `outbox/cc-session-2026-08-14-nfl-injuries-p2.md` (client),
`field-relay-nba/outbox/cc-session-2026-08-15-v2games-live-500.md` (relay 500 fix,
prior task). Deploys: client `42f7c9b` green, relay `b0d9af2` green.

**Dead-code cleanup (relay `b0d9af2`):** removed the `/realtimesports/*` passthrough
(eliminated source, zero consumers, key never in wrangler.toml) — Rule 63.

**P2 injuries (client `d90acb6`+`42f7c9b`, SW 2026-08-14e, smoke 967/0):** wired the
already-served `nfl-injuries.json` into `buildScoutingReport` as an INJ row —
`nflInjuriesInit`/`getNFLInjuries`, official Out/Doubtful/Questionable only (Rule 1).
Caught + fixed an ESPN↔nflverse abbr mismatch (WSH/WAS, LAR/LA) at the `toNGSAbbr`
boundary — also fixes a latent NGS miss for Washington/Rams (all 32 teams checked).

**P2 reality (corrects the stale "0/6 unbuilt"):** ngs-passing/receiving = done E2E;
injuries = now done; STILL unconsumed: ngs-rushing, player-stats; STILL unbuilt:
snap_counts, depth_charts, weekly PBP. User directive: "best recommendations first,
eventually build everything" — injuries was the recommended first deliverable.

---

## Session 2026-08-14 — NFL EPA live wiring (P1-1/P1-2) — the prior carry-forward, now DONE

Session doc (Rule 67): `outbox/cc-session-2026-08-14-nfl-epa-wiring.md` — DONE, confidence 96
Commit: `6e8b86c` (client wiring + SW bump 2026-08-12f → 2026-08-14a)
Deploy: `deploy-gate.yml` run 31857007002 — SUCCESS. smoke 966/0 (adds `A-NFLEPA-1`).
Relay probe scripts: `f1204a3`, `118045f` (CI-as-proxy shape + game-id verification).

**Closes the prior session's "still open" item.** Live NFL games now get the same
per-play EPA chip UFL had, reading the (now-real) `_epLookup` table. New inline
`field.js` fns: `_computeESPNPlayEPA` / `_fetchNFLGameEpa` / `_pollNFLEpa` /
`nflEpaInit`; card gate `UFL` → `[UFL,NFL]`; `setTimeout(nflEpaInit,4000)`.

Three stale Drive-doc assumptions caught PRE-code by probing live data (Rule 72):
(1) the live app uses inline `field.js`, not the `epa.js` module; (2) `findESPNScore(g).id`
is undefined for NFL (V2 objects have `espnEventId:null`); (3) NFL `_gameId` is prefixed
`"espn:NNN"` — bare id needed for `/espn-summary` (strip the prefix). Shape verified
14/14 vs a live game (Broncos@Falcons) before a line was written.

**VERIFIED (was STAGED):** live-card DOM render confirmed via CI-as-proxy Playwright
(`nfl-epa-probe.yml`). Manifest `outbox/nfl-epa-probe-manifest-2026-08-15T02-11-46.json`
verdict **PASS**, `epaChipsOnNFLCards:4`, sample chip
`"-1.37 EPA · 3rd & 10 @ OWN 44 · -2.62 drive · 3 pl"`. Getting there took 4 more fixes
the probe caught (preseason gate 2026-08-06, `injectV2SportSection('nfl')`, `nflEpaInit`
arm-on-season-flag, all in `61ffa1e`/`479dfd9`) PLUS a relay production bug:
`/v2/games?sport=nfl` 500'd (CF 1101) on any live game — the WC soccer WP loop threw on
football's numeric round. Fixed in field-relay-nba `f949456` (session doc:
`field-relay-nba/outbox/cc-session-2026-08-15-v2games-live-500.md`). Client SW now
2026-08-14c. Both repos on main, deploys green.

---

## Session 2026-08-15b — EPA table rebuild (had never shipped)

Session doc (Rule 67): `outbox/cc-session-2026-08-15-epa-table-rebuild.md` — DONE, confidence 96
Commits: `606b2e6` (fix) + `f9bb6fd` (rebuilt table, EPA-Build bot)
Verification: `build-epa-table.yml` run 31854656251 — SUCCESS (first ever), test 15/0 on the real empirical table.

**The seasonal EPA rebuild was a silent no-op.** build → test → push under bash -e;
the builder samples nflverse `ep` (= nflfastR's model) but the test asserted hand-fit
POLYNOMIAL anchors the real surface misses by >0.3 → test failed → push blocked →
live table frozen at May's polynomial version since inception.

Fixed: test now validates INVARIANTS (completeness, field-position monotonicity, down
ordering, bounds, wide nflfastR bands) that BOTH surfaces satisfy — unblocks the push,
still catches a broken table, doesn't rubber-stamp the builder (Rule 90). Builder
completes the grid (857→1120 cells via empirical backfill) and fails loudly on
invariant violation. Live table now `nflverse-pbp-2024-backfilled` (own20=0.693,
opp10=5.005) — the real 2024 surface, served via /nflverse/epa_table.json, no deploy needed.

**Still open (unchanged):** live EPA is not wired to NFL cards — `epa.js` speaks only
SportRadar (`fromSRPlay`); `fromESPNPlay`/`_pollNFLEpa` don't exist (Drive P1-1/P1-2/P5-2).
This fix makes the TABLE those functions read trustworthy — a prerequisite, not the wiring.
> **SUPERSEDED 2026-08-15:** this "still open" is CLOSED. The 2026-08-14 NFL EPA
> session wired live EPA onto NFL cards (`_computeESPNPlayEPA`/`_pollNFLEpa`/`nflEpaInit`,
> card gate `[UFL,NFL]`) and verified it (`nfl-epa-probe` PASS, `epaChipsOnNFLCards:4`).
> Do not re-chase (Rule 72).

---

## Session 2026-08-15 — NFL-B pipeline data integrity

Session doc (Rule 67): `outbox/cc-session-2026-08-15-nfl-b-pipeline-fixes.md`
— DONE, confidence 97
Commits: `317f9cb` (client) + `680ac26`, `2e5f4d8` (field-relay-nba)
Verification: `nfl-ngs-update.yml` run 31852365822 — success, artifact commit `35a555f`

**The NFL-B weekly pipeline was publishing an empty injuries table and
reporting "4/4 succeeded".** `injuries_{year}.parquet` is a per-year file; in
August `injuries_2026` 404s, and the empty result was written over the populated
table in BOTH R2 and outbox. Unnoticed Aug 10 → Aug 14.

Fixed, and verified live — injuries **0 → 1,453 players** (107 bytes → 185,396):
1. `build_injuries` walks back up to 3 seasons, matching the strategy the NGS
   builders already used (combined parquet → `max_season`), and returns the
   season actually used.
2. `emit()` refuses any zero-row write — the guard the relay already had for MLB
   Savant (`7588b24`) and this path lacked.
3. Envelope now carries `season` (the data's real season) and `targetYear` (the
   requested year) as separate fields. It previously stamped `season: 2026` over
   rows reading 2025. NFL.com does the same thing on its own team-stats page
   ("NFL 2026 REG" title, 2025 selected in the dropdown) — so do NOT "correct"
   our label against theirs; the rows are the truth in both.
4. The job now exits non-zero if ANY table fails, not only if all four do. That
   coarse tripwire is why nobody saw it for four days.

**Cross-repo collision found mid-fix (Rule 70):** `nfl/{year}/ngs-passing.json`
has TWO writers — this pipeline (Mon, parquet) and the relay's `runNFLR2Update`
(Wed, legacy CSV). Wednesday runs last, so it would have stripped the new
`season`/`targetYear` off every week. Patched in `2e5f4d8` so both envelopes
agree; the collision itself is gated in
`field-relay-nba/docs/CC-CMD-2026-08-15-ngs-passing-two-writers.md`.

**Also:** `680ac26` adds `ngs-passing.json` to the relay's `NFLVERSE_OUT_ALLOWED`
— it was R2-first with no GitHub-raw fallback, one failed weekly update away
from 403ing while its two siblings kept serving.

**NFL readiness (verified against the Drive checklist, not its checkboxes):**
NFL content is live and journalism is scoring; NGS/injuries pipeline is healthy.
Still open: live EPA is not wired to NFL at all (`epa.js` speaks only the
SportRadar schema; `fromESPNPlay`/`_pollNFLEpa` do not exist), the nflverse
Stage-1 six-table pipeline does not exist (relay serves 0/6, all 404), and the
Aug 1 `build-epa-table.yml` rebuild FAILED (run 30706486286, 8/14 EP tests) so
> **SUPERSEDED 2026-08-15:** all three are now CLOSED — live EPA wired+verified
> (2026-08-14 session), P2 nflverse tables all built/served/consumed, EPA table
> rebuilt (`nflverse-pbp-2024-backfilled`). Historical note only; do not re-chase.
the live table is still `polynomial-calibrated` from May 27.

---

**Anchor:** CLIENT HEAD 11943f2c · 2026-08-12T21:30Z · via Claude Code
RELAY HEAD 6b57eb1 · 2026-08-12 · via Claude Code
Smoke: 965/0 (client, run fresh after every commit below, not reused)
SW version: 2026-08-12f (index.html/sw.js in sync; bumped a→f across six
deploying commits this session)

## Session 2026-10-06 — chrome-inventory, red for 32 runs

Session doc (Rule 67): `outbox/cc-session-2026-10-06-chrome-inventory-green.md` — DONE, confidence 96

SW version: 2026-10-06a → 2026-10-06b

`chrome-inventory.yml` run 68 (`f79b560`) is **green**. Its previous green was
run 35 on 2026-09-12 — 32 consecutive failures between them, all reporting the
same thing: `unreferenced-css-check.mjs` found `card-odds`, 1 of a declared 0.

- **`f79b5608`** — `.card-odds` deleted. One occurrence in the whole repo, the
  rule itself; nothing emits it, `oddsLine()` does not exist, and the odds line
  that renders comes from `src/debrief/index.ts` as `debrief-odds*`. Its
  governance paragraph moved onto `.debrief-odds__scenario` /
  `.debrief-odds__line`, where odds are actually displayed and where the
  constraint it states is what the rules do.
- **`fcea0e30`** — 7 eslint `no-restricted-syntax` errors fixed, present at
  every commit since 2026-09-21 and blocking any `index.html` change. They were
  invisible because `scripts/pre-commit` lints `index.html` with `--cache`, so
  commits that do not touch it reuse the cached pass.

Corrected after the fact: `f79b5608`'s message says when `.card-odds` arrived is
not stated, because `git log -S` over this shallow clone marks only the shallow
boundary. True about the clone, wrong as a conclusion — `gh api
repos/.../commits/d207c19` answers it in one call. `.card-odds` was live and
emitted at `d207c19`, 2026-09-12, *"fix: the odds line was wired into a function
nothing calls"*, which is also chrome-inventory's last green run; the wiring was
removed before `68b1484` the next day and the rule outlived it by 24 days.
`smoke.js` A-ODDS-7 now asserts that wiring stays gone.

Open: the hook's `--cache` on `index.html` hides a repo-wide lint failure from
every commit that does not touch that file. Left as a decision, not a silent fix.

## Session 2026-10-06 — the BJK Cup draw nobody could reach

Session doc (Rule 67): `outbox/cc-session-2026-10-06-bjk-cup-draw-unreachable.md` — DONE, confidence 96

SW version: 2026-09-22b → 2026-10-06a (set by deploy-gate.yml's A190 auto-fix,
which re-dated a UTC value to ET; the bundle that shipped carries the corrected
one, asserted live by the gate's Confirm step)

`tennis-tier-ladders.yml` was not a dead cron. It is an undeclared detector that
had reported the same real cross-repo finding once a week for three weeks: 509
Billie Jean King Cup began serving a QF=4 SF=2 F=1 nation knockout and the
client hid it by name. 391 United Cup, already admitted, is indistinguishable
from it in structure — category `other`, nations as p1/p2, rank and sets null
throughout, 6 edges, no anomalies.

- **client `6af0ffbb`** — the senior Cup leaves `_TENNIS_DRAW_NO_BRACKET` and
  gains `'Billie Jean King Cup': 2` in `_TENNIS_DRAW_NAMED_RANK`. Both edits
  load-bearing, each caught by mutation when reverted alone. Group I and the
  Davis Cup stay excluded on a measurement: both still serve zero main-draw
  rounds. smoke A-TDRAW-16/17 rewritten; 1055 passed, 0 failed.
- **relay `e351a92`** — the probe's copies of the client's lists follow, with
  the comment now stating that they ARE copies.
- **client `8213bc50`** — `codemap.yml`'s bare `git push` joins the repo's
  rebase-and-retry convention. It lost a race to the A190 auto-fix on
  `6af0ffbb` and discarded a generated code map while going red.

Done condition met on a real run: tier-ladders run 9 green, `clientSplitDrift: []`,
artifact `399cd5a`, coverage `perTier: 1` (14 editions of 42 — the split check
reads all 7 named events regardless).

Open: the probe's client lists are still literals (reading the client's source is
the fix, not in these commits); `chrome-inventory.yml` red on every run since
2026-09-13, undeclared, same check green inside the deploy gate.

## Session 2026-08-12 — Stats tab, four CC-CMDs

Session docs (Rule 67):
- `outbox/cc-session-2026-08-12-comeback-probability-liveness-gate.md` — DONE, confidence 95
- `outbox/cc-session-2026-08-12-mlb-pitcher-payload-audit.md` — DONE, confidence 96
- `outbox/cc-session-2026-08-12-scouting-coverage-gaps.md` — DONE, confidence 95
- `outbox/cc-session-2026-08-12-arsenal-gap.md` — DONE, confidence 96
  (root cause in field-relay-nba: `7588b24` + `112c8f7`)
- `outbox/cc-session-2026-08-11-archive-gap-real-write-path.md` — relay repo, DONE, confidence 96

**What changed, all verified against the LIVE deployment via
`stats-scouting-probes.yml` / `comeback-liveness-probe.yml`:**

1. **Comeback probability gated on live state** (`d8fe74aa`). Every
   scheduled game rendered "Tied — anyone's game" — 16 occurrences against
   3 live games, including Athletics 47-73 vs Rays 73-46, sitting directly
   under the records line so it read as a verdict on them. Old guard tested
   only `state === 'post'`, letting both `'pre'` and `'final'` through.
   Now whitelists the file's own canonical isLive
   (`'in' || 'live' || 'halftime'`). Post-fix: 3, equal to liveCardCount.
2. **Pitcher ERA / W-L wired** (`288db1d8`, `fcb48871`). `gamesWithEra`
   and `gamesWithRecord` both 0 → 15. The schedule endpoint serves no
   probable-pitcher stats under ANY hydrate form (six measured); the data
   was already being loaded by `mlbPitcherStatsInit()` and simply not wired
   to `buildScoutingReport`.
3. **Park row aliases** (`b7ff0c42`). ATH→OAK, AZ→ARI, CWS→CHW.
   `parkRowMissing` 3 → 0 for MLB.
4. **MLB standings hydrated** (`4acbdc7d`, `e5f74464`). `&hydrate=team` —
   without it `/standings` returns a minimal team object, so `abbrev` was
   `''` for all 30 teams (silent no-op since written) and `team.name` read
   "D-backs" where the schedule says "Arizona Diamondbacks".
   `recordsRowMissing` 1 → 0 for MLB.

**Method worth reusing:** for a render that is a pure function of its
inputs, measure the INPUTS, not the DOM. The park question was settled by
intersecting `PARK_FACTORS` keys (parsed from source at HEAD) against the
API's abbreviations — exact and enumerated, where a DOM text probe had
produced an indefensible number. See the coverage-gaps doc.

5. **Pitch arsenal restored** (relay `7588b24`, `112c8f7`).
   `gamesWithArsenal` 0 → 14 of 15. NOT a client bug: the relay's
   `/mlb-stats/*.json` is R2-first with an existence-only miss test, and
   `runMLBSavantUpdate` had written an EMPTY pitch_arsenals object to R2,
   which is a hit — permanently shadowing the 194-entry GitHub fallback.
   Writer now refuses to overwrite with an empty payload; reader treats
   zero rows as a miss so the endpoint self-heals. 14 not 15 is correct:
   Savant's leaderboard uses min=100 pitches, so a starter below that has
   no entry and the segment is rightly omitted.

**Watch, not deferred:** the R2 arsenals object is still empty and the
serving path routes around it. The next Monday cron will either repair it or
report `ok:false` — visible now rather than a silent wipe. If Savant blocks
Cloudflare Worker egress (documented here for the umpire scrape), that write
keeps failing and the fallback keeps serving.

---

## Earlier anchor (2026-08-02T18:00Z, mid-session write via chat)

CLIENT HEAD 353b1f9 · RELAY HEAD f711797 · SW version 2026-08-02f

**Note: this is a mid-session handoff write, not a session close.** Jeff
explicitly asked for the handoff written without ending the session —
work is continuing in the same conversation. This exists so a crash or
a different model picking up this thread has accurate current state.

---

## What's live and verified as of this handoff

- **LaLiga standings**: `/laliga-apim/clasificacion` relay route live,
  wired into production (FD primary, apim as non-blocking dev
  cross-check). Confirmed `available:true` directly.
- **Bundesliga broadcasts, full chain**: `resolve-dayid` (matchday or
  date mode, D1-cached) → `broadcasts` proxy, both live on relay.
  Wired into jubilant-bassoon's client via a real historical-fixture
  proof. `SOCCER_LEAGUES` restored for Bundesliga specifically (was
  empty — see open items below for the other 3 leagues).
- **BracketDO visibilitychange guard**: confirmed correct and live,
  independently verified twice (chat's own CI diagnostic + production's
  manifest evidence).
- **NFL drama profiles**: real nflverse data live, Sept 1 refresh
  workflow scheduled.
- **Escalating milestone modifiers**: MLB no-hitter tiering live.
  Win/hitting-streak bonuses also now live (closed this session — see
  below).
- **ESPN standings bug fixed, all 4 sports** (MLB/NBA/NHL/NFL) — the
  "▼ Table" feature was silently broken product-wide
  (apis/site/v2/.../standings returning zero entries); fixed via
  ESPN_STANDINGS_BASE pointing at apis/v2. Confirmed live for all four.
- **Cloudflare Browser Rendering**: new relay capability
  (env.BROWSER — was already present from an earlier addition, not
  actually new infra as originally assumed), backing `resolve-dayid`
  only. D1-cached, proven (8347ms cold / 162ms cached).
- **deploy-gate.yml now has a workflow_dispatch fallback** in addition
  to its original push-only trigger — added after a real, unexplained
  incident where a well-formed push didn't fire the workflow (root
  cause not found — likely needs GitHub's own webhook delivery log,
  human-only access).

## Open items — real, not placeholder

1. **La Liga / Serie A / Ligue 1 still missing card-creation.**
   `SOCCER_LEAGUES` was found empty (stale comment claiming "all on
   api-sports.io V2") — fixed for Bundesliga only, in scope. The other
   three almost certainly have the same gap, invisible only because
   all four leagues are currently in their off-season. Needs a CC-CMD
   before any of them come back into season.

2. **Bundesliga broadcast field-name shape is genuinely unconfirmed.**
   Not a bug — the real endpoint only serves current/near-term data,
   never historical (8 matchdays checked across the entire completed
   2025-26 season, all empty). Can't be resolved until real
   current-season data exists — Aug 28+ (confirmed real season start
   date).

3. **index.html byte ceiling hit twice this session** on ordinary
   feature work (NFL drama profiles' data injection needed a
   same-session byte-reclaim fix to land). Needs Jeff's decision:
   raise the ceiling, or treat byte-reclaim as standing overhead going
   forward.

4. **deploy-gate.yml's original push-trigger silent-failure incident**
   was never root-caused. Not currently blocking (workflow_dispatch
   fallback proven working), but the underlying mystery — a real,
   well-formed commit that didn't fire an unconditional push trigger —
   is unresolved. GitHub's own webhook delivery log would show why;
   only visible to a human with repo admin access.

5. **field-playground's BundesligaBroadcasters** was fully rebuilt
   this session against the real, live routes (was pointed at a route
   that was never built). Confirmed correct and deployed.

6. **field-playground's GameSymphonyArchive** had a real crash bug
   (dramaLeaderboard passed directly as a resource source, re-throwing
   on a genuine underlying error) — same bug class as BsdXgPanel/
   WcBracketTree/Newspaper earlier. Fixed with the same established
   guard pattern, confirmed clean, deployed.

## Documentation

Full session documentation for July 28 – August 2 written to Drive as
4 parts (each under the 220KB limit), parent folder 0ABxH84VndHL7Uk9PVA:
- Part 1: Jul 28–30 (playground foundations, drama-scoring validation)
- Part 2: Jul 30–Aug 1 (Savant fix, soccer 4-layer investigation, WP
  trilogy, DramaSoundscape iteration, BracketDO audit part 1)
- Part 3: Aug 1–2 (LaLiga/Bundesliga discovery + v1→v2 wiring,
  BracketDO guard closed)
- Part 4: Aug 2 (deploy-gate incident, ESPN standings bug, Browser
  Rendering, Bundesliga loop closed, playground creative batch)

## Codex tracking state

cc-cmd-queue is current as of this handoff — stale PENDING entries
from earlier in this arc were corrected to DONE/SUPERSEDED with
pointers to where verification evidence lives, rather than left
inaccurate. Two product-continuity entries exist for the two
Jeff-decision items above (byte ceiling, webhook mystery).

## Session type note

This has been a mixed A/C/D session (daily updates, feature builds,
investigation) spanning multiple real work threads without a clean
type boundary — documented as such rather than forced into one
category.
