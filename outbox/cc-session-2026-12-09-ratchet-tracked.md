# CC session 2026-12-09: the Rule 99 ratchet reads the files git tracks — `--tracked` in the hook and in both workflows (task #110, Task 5 of the ratchet-before-push CC-CMD)

**Date:** 2026-12-09 UTC. The proof's first run was 11:03Z, its third (the proof to commit) 11:13Z to 11:17Z, the client commit 11:17Z, the two older hook harnesses over the committed hook 11:18Z to 11:36Z, the first push through the real hook 11:37Z, the runner's ratchet step 11:41Z. **Repos:** jubilant-bassoon (the script, the hook, the two workflows) and field-laboratory (the proof, LAB-FIRST-A). **CC-CMD:** `docs/CC-CMD-2026-12-07-ratchet-before-push.md` ("Decision 2026-12-09" and the "Results 2026-12-09 (about 11:50Z): Task 5 ..." entry it now carries). The decision is the owner's, Rule 42, the fourth of five: the ratchet walks `git ls-files`.

## HEAD progression

| repo | commits | what |
|---|---|---|
| jubilant-bassoon | `31b718cc` (start) to `43c03d89` | `scripts/check-absence-collapse.mjs` `--tracked`; `scripts/pre-push`, `deploy-gate.yml` and `smoke-and-verify.yml` carry it. Committed as `f0d9c141`, rebased over two bot commits (`c5aa91a5`, `03926efe`; neither touches these files; the blobs are the same) and pushed through the real hook. Then this docs commit (the CC-CMD's Results entry, this session doc, HANDOFF, three outputs under `outbox/`). |
| field-laboratory | `3920c823` (start) to `af513769` | the proof harness and its output, the first two runs kept, the 5(c) measurement, the baseline comparison, the scratch-tree demo and its made-to-fail run. Committed as `d560f931`, rebased over bot commits. |
| field-relay-nba | `6849311`, unchanged | read as the second root; not touched |

`SW_VERSION` is `2026-12-09d`, not bumped (`index.html` and `sw.js` unchanged). Smoke: 1329 passed, 0 failed, measured at 11:28Z on the working tree of `f0d9c141` (`smoke.js` is unchanged by this work; a start count was not recorded).

## What each step found

1. **5(c), measured first (Rule 100).** On fresh clones the walk and `git ls-files` select the same files, 313 in the client and 712 in the relay (5,810 and 6,710 files listed), difference empty both ways. The scanner's `--json` record under `--tracked` equals both committed baselines, 444 sites against 444 in 17 groups. No baseline moved. Each measurement carries a control that reads a difference when one is put there (an untracked client file and an ignored relay file; one `|| []` appended to a tracked file).
2. **The option, then the proof.** `--tracked` takes the file list from `git ls-files -z`, applies the walk's three filters, refuses a root git cannot list (no fallback to the walk) and prints per-root coverage. The proof (10 scenarios, 3 walk controls, 7 script mutants and 1 equivalent, 6 self-test mutants, 5 invocation rows, 4 real pushes and 1 hook mutant) is the laboratory's `outbox/ratchet-tracked-proof-2026-12-09.txt`.
3. **The scratch-tree demo.** The 2026-12-08 scenario 2 (a copy of the relay's `src/index.js` in an ignored `src/.mutant-tree-demo/`) exits 0 under `--tracked`. The same script without it exits 1 and prints NO.
4. **The two older hook harnesses** (S1 to S6 with 12 mutants; C1 to C4 with 10 variants) read as declared over the committed hook.
5. **The first push through the real hook** went through, 37.9 s, and the runner's own ratchet step (CI run 48293349681) passed with `--tracked`: seven harness mutants caught, `tracked self-test: 27/27 cases`, `read 313 ... of 5812` and `read 712 ... of 6712`, `ratchet OK`. That push was the clean case: the real trees held no scratch tree at the time.

## Defects in my own work, and how they were found

- **A harness defect, run 1.** SC's setup demanded an empty `git status` in the client clone; a mutant's edit of a tracked script is a status line. The harness aborted before any mutant result. Found by the first run; the log is kept as it was in `outbox/ratchet-tracked-mutation-first-runs-2026-12-09.txt` (laboratory).
- **Version 1 of the script would have gone red in CI.** It ran the new self-test on every invocation, so the CI step's first command (`scripts/mutate-absence-collapse-ratchet.mjs`, which the hook does not run) read `NOT CAUGHT  M3a the walker reads no files`: the self-test answered before `RATCHET NOT EVALUATED` could. Run 2 of the harness had read every row as declared, because none of its rows ran that command. Found by running that command by hand in a throwaway clone before committing. Fixed in version 2; rows SI, SJ and the mutant DM1 are the defect and its absence. This is the Rule 100 premise "the hook and the CI step run the same checks" refuted by one command.
- **The CC-CMD's one-line red sets for T4 to T6** were narrower than the predicates give (T4 also turns SA, SC, SD, SF, SG red; T5 turns SA to SE, SG, SH red; T6 turns all eight red). Corrected in the harness header, with the reason, before its first run.

## Verified end to end, and what is not

VERIFIED (2026-12-09): the scanner under `--tracked` on fresh clones of both committed heads reproduces both baselines (444 of 444 sites); the demo's scenario 2 exits 0 and, without the option, exits 1; every scenario and mutant of the proof reads as declared (coverage lines in the proof's own last lines); the two older hook harnesses pass over the committed hook; the push through the real hook was not refused; the runner ran `--tracked` in `smoke-and-verify.yml` and the step concluded `success`.

STAGED, in Rule 74's form: **`deploy-gate.yml`'s own run of the changed step.** What is staged: the step "Absence-collapse ratchet (Rule 99) — both repos, flagged and suppressed" carries `--tracked` (its text is proven identical to the hook's and to `smoke-and-verify.yml`'s by row I1). What blocks it: the workflow triggers only on a push that changes `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc`, and none has been pushed since. What unblocks it: the next such push (a manual dispatch would deploy production and is not used for this). Verify, after that push: `gh api "repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/deploy-gate.yml/runs?per_page=1" --jq '.workflow_runs[0] | [.id,.conclusion,.head_sha] | @tsv'` names the push; the job's step of that name has `conclusion` `success`; and `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -c -- '--tracked: read'` prints `2` (a log with none means the flag was lost).

UNTESTED: a scratch tree through the real hook in the real working trees (the proof read the same thing with real pushes from clones, rows HK2 and HK3); Windows, submodules, sparse checkouts, a git older than the one here.

## Seen, not touched (Rule 69)

- `scripts/check-doc-citations.mjs` reads untracked `.md` files (measured in the Task 6 entry); whether it should read `git ls-files` too is the owner's, recommendation yes (CC-CMD "Not built", item 1).
- `scripts/mutate-absence-collapse-ratchet.mjs` and the relay's own CI step stay on the default walk (item 2); the former is a CI-only step the hook does not run (item 3).
- The relay's `origin/main` is ahead of the checkout the hook reads (`e4f9c48`, a data commit); the runner's relay clone listed 6,712 files against the checkout's 6,710. Not a defect of this change; the hook compares a checkout at another commit against its own baseline file, as its header says.

## Open

Nothing unowned. Owner decisions, both in the CC-CMD's "Not built": (1) the citation check reading `git ls-files` (recommendation yes); (2) whether the ratchet's own mutation harness runs in the hook, in a clone made for it (added to Task 7's list). Task 7 itself (the four cheap CI-only steps, 2.4 s together) is unblocked and not started.
