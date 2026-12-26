# 2026-12-25 (ET): the client's `prepare` script installs the git hooks only when `CI` is unset

Owner, 2026-12-26 01:17Z (the evening of 2026-12-25 ET): "Yes". The question was mine, from the field-relay-nba session: "Want me to change the `prepare` script in the client's `package.json` so it installs the pre-push hook only when the `CI` variable is unset, and push that one line to the client's main? It would cover the 33 other workflows that run `npm ci` and push." Its last sentence was wrong (see "Correction"). The change is the one the owner approved.

## HEAD progression
- `fa49df4`: client `main` when this started (the deploy bot's "update current state" commit on top of my `5490a5f`).
- `b6d5ca8`: the change, pushed about 02:08Z.
- `0474d66`: the result commit of the one probe run I dispatched to prove it (below).
- The commit that carries this file and its evidence log.

## What changed
- `package.json`: `"prepare": "git config core.hooksPath scripts"` became `"prepare": "[ -n \"$CI\" ] || git config core.hooksPath scripts"`. One line, one revertable commit. Pre-commit (smoke structural and per-day, units, lint, uPlot CSS and generated-artifact checks) and pre-push (ratchet, citations, no-BDL) both passed. `SW_VERSION` unchanged (`2026-12-23a`); no deploy-gate trigger path was touched, so nothing deployed.
- Nothing else. The four workflows that carry `--ignore-scripts` for this cause are untouched (Rule 69). The flag is now redundant in them and harmless; removing it would be its own change.
- Rule 13, who runs the string: `npm ci` and a bare `npm install` run `prepare`; nothing reads the string. The runners that do that and then commit or push are the 2 jobs below. A laptop or a cloud session has `CI` unset and still gets the hooks, and `.claude/hooks/session-start.sh` runs `npm install --silent` and then `bash scripts/setup.sh`, which sets the path itself whatever `CI` says. `STANDARDS.md` describes the local setup and stays accurate.

## Correction: 2 jobs were exposed, not 33
- What I wrote here and in the relay on 2026-12-25 was "33 other client workflows match both `npm ci|npm install` and `git push` ... With `prepare` unguarded each would fail at its own push when next run". It came from a per-file text match: 55 files match the two patterns, 22 have a run since the hook, 33 do not. A file that says "npm install" does not run `prepare`.
- One command refutes it (Rule 100): in a throwaway repository with the old script, `npm ci` and a bare `npm install` set `core.hooksPath` to `scripts`; `npm install <package>`, `npm install --no-save <package>`, a global install, and either form with `--ignore-scripts` leave it empty (evidence log, section B, npm 10.9.9).
- Counted per job over 154 workflow files (all parsed, `run:` blocks only; section A): 53 jobs install and then commit or push in the same job. 2 install with a plain `npm ci` (`bundesliga-bapi-verify-probe.yml` and `bundesliga-matchday-url-decisive.yml`, both dispatch-only, last run 2026-08-02, so both are among the 33); 47 install a named package, so `prepare` does not run; 4 install with `--ignore-scripts` (`engine-probes.yml`, `laliga-apim-verify-probe.yml`, the `live` job of `prototype-gio-check.yml`, `viewport-all-probe.yml`).
- A second instrument kept on purpose (section A2): a per-file grep finds 6 files with a plain install line. `prototype-gio-check.yml` is one of them and looks exposed per file; per job its `rows` job installs plainly and pushes nothing, and its `live` job, which pushes, installs with `--ignore-scripts`.
- The CC-CMD of 2026-12-04 (`viewport-all-spec-never-runs`, item 5) says "of the 48 workflow jobs that install and commit, 47 run lifecycle scripts". That counted jobs without the flag, not jobs where `prepare` runs. It stays as recorded; the Finding added to `docs/CC-CMD-2026-12-07-ratchet-before-push.md` says so.

## Why the guard, with 2 jobs and not 33
- The cause has been met four times, each fixed in one workflow by remembering the flag: `viewport-all-probe.yml` (2026-12-04; the pre-commit hook's unit run failed on the runner's Node 20 and blocked the commit that carried the report), `engine-probes.yml` (written the same day with the flag and a comment citing that loss), the `live` job of `prototype-gio-check.yml` (2026-12-15; whether it had lost a result was not read) and `laliga-apim-verify-probe.yml` (2026-12-25; run 51853052371, the pre-push hook refused the result push three times). Two jobs now wait for their next dispatch with the same defect, and so does the next workflow that copies a plain `npm ci`.
- The "Not to do" list of `docs/CC-CMD-2026-12-07-ratchet-before-push.md` says "a push from a runner has no hook and needs none". That is true of a runner that does not run `prepare`, and false of one that does. The guard makes it true of every runner. The hooks, their refusals and the owner's Q1 (a) are untouched: a checkout where the hook is installed still refuses a push with no relay sibling.

## Proof
- **Local, the committed tree (evidence log section C, 7 of 7 arms as expected).** One `npm ci` per arm on a copy of the real lockfile and one variant of the real `package.json`. Old script under `CI=true`: the hook path is `scripts` (the defect, reproduced). New script under `CI=true`: unset, exit 0. New script with `CI` unset: `scripts`, exit 0. New script with `CI` set but empty: `scripts`, exit 0. Three mutants of the new script are each caught by those arms: `&&` for `||` installs the hooks only under CI and fails the install locally; `-z` for `-n` with `||` inverts the test; `-z` with `&&` fails the install under CI.
- **On a runner, one dispatch: run 51881884952.** `bundesliga-matchday-url-decisive.yml` on `main` at `b6d5ca8`, dispatched 02:08:40Z, success in 90 seconds, every step success including "Install dependencies" (a plain `npm ci`) and "Push result" (a commit and a push). Its job log holds 0 lines of `pre-push: REFUSED` and 0 hook banners; the step printed `[main 0474d66]`, and `0474d66` (author `Bundesliga-Matchday-URL-Decisive-Probe`, one file, the result) is on `main` after `b6d5ca8` (section D). The red it replaces has the same shape: run 51853052371, a plain `npm ci`, then 3 refusals and 1 banner of each hook marker in its log (section D2).
- **That dispatch was not asked for.** The owner approved the one-line change. The probe is dispatch-only, reads public bundesliga.com pages, uses no secret and no credit, deploys nothing and commits its own result file, as it does on every run. I made it because "a runner runs a plain `npm ci` and its push lands" is a fact about a runner, and the local arms set `CI` by hand. What the retest itself found was not read; it is outside this change.

## What is not proven (Rule 91, the denominators)
- One runner run on one workflow. The other plain job, `bundesliga-bapi-verify-probe.yml`, has the same install step and was not dispatched.
- That GitHub sets `CI` is shown by the runner arm (the hook did not run and the push landed), not by reading its documentation.
- The runner's npm version was not read. The local arms ran npm 10.9.9 on Node 22, which the runner workflows also use.
- Windows `cmd` is untested. The guard is POSIX `sh` syntax, like the hooks (`#!/bin/sh`) and `scripts/setup.sh`; npm runs `prepare` under `sh` on Linux and macOS.
- `CI=false` or `CI=0` counts as set: the test is on a non-empty value, and GitHub sets `true`.
- The scan reads the `run:` blocks of 154 workflow files. It does not read composite actions, reusable workflows or scripts a workflow calls; `git grep` of `scripts`, `tests` and `*.sh` finds one real `npm install` call, in the session-start hook above.

## Slips found while doing it
1. My first mutant arm expected the `&&` mutant to fail the install under CI. `[ -n "$CI" ] && ...` runs the command only under CI: a sign flip, not a failing install. The arm printed FAIL on my own wrong expectation; I rebuilt it as three mutants and the rule that each must be caught by the real arms.
2. I dated the pre-push hook from `git log` in a shallow clone (219 commits) and got 2026-12-21. The API gives 2026-12-08 (`bb7540ca`). In a shallow clone `git log --diff-filter=A` and `git log -S` name the oldest visible commit. Caught before any record used it.
3. The commit message of `b6d5ca8` says three workflows carry `--ignore-scripts` for this cause. The scan finds four: `engine-probes.yml` was missed because the same shallow-clone search was blind to it. The commit is pushed and stands; this line is the correction.
4. The 33 (above), published in the relay's HANDOFF, CC-CMD and session doc and in this repository's HANDOFF and earlier session doc before the one command that refutes it was run (the corollary of Rule 100).

## Integration state (Rule 65)
- Relay contract: none; the relay is untouched. Client consumer: `npm ci` and `npm install` on any machine. A runner (`CI` set) skips the hooks; a laptop or cloud session (`CI` unset) installs them.
- VERIFIED: the local arms and the runner dispatch above. STAGED: nothing. Known mismatches: none open.

## CI on the two pushes (read 2026-12-26, 02:20Z to 02:35Z)
- **`b6d5ca8` (`package.json`, one line): 4 of 4 runs success.** Smoke Test + Live Verify 51881810525 (Playwright job 160405082324: 37 passed, `Region: westus`), Desktop Chrome Viewport Audit 51881810523, Desktop Safari Viewport Audit 51881810532 (run-level conclusion success; its jobs were not read), and my one dispatch, 51881884952.
- **`f48cd3a` (records: HANDOFF, one CC-CMD, `outbox/`): FIELD Outbox to Drive 51882822266 success; Smoke Test + Live Verify 51882822278 failure.** The red job is "Browser runtime tests (Playwright)" (160408427041, `Region: westus2`): F10 failed on the first try and the retry, 36 other tests passed; the `Smoke test (static)`, `Smoke test (live)` and `Viewport geometric invariant tests (Layer 1)` jobs concluded success, and `Daily compliance check` and `Update FIELD current state in repo` were skipped. The cause is the recorded one, not this change: the debug panel's request to `api.github.com` was refused by the local-network check because the runner's lookup answered `127.0.0.2`; the browser's own record names `api.github.com` as BLOCKED-LNA in 6 lines and `raw.githubusercontent.com` as ALLOWED in 6. The passing job of `b6d5ca8` printed 0 of the first and 6 of the second, and its lookup answered a non-loopback address. No `deploy-gate.yml` run exists since 01:30Z, so both jobs loaded the same page.
- **Recorded, not fixed.** The occurrence is added to `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (addendum of 2026-12-26) with the pass-and-fail comparison. The F10 direction stays the owner's, held since part 19 of that CC-CMD (Rule 69). I did not re-run the failed job: the signature matches the recorded occurrences, and the F10 direction is the owner's.
- **Not read.** Nothing was read from the runs after 02:35Z; a later push to this repository starts another smoke run that can meet the same runner fault.

## Nothing deferred (Rule 87.4)
Nothing is open from this change. The relay's `docs/CC-CMD-2026-12-25-laliga-apim-key-refused.md` keeps its time-gated done-condition items 2 and 3, each read by a check-in already set.

Evidence: `outbox/prepare-ci-guard-2026-12-25.log` (the scan and its source, the npm matrix, the 7 arms and their source, the runner reading). The commit message of `b6d5ca8` summarises the same measurements.
