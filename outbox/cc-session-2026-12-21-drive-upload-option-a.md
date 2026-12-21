# CC session 2026-12-21: option A for the Drive upload of the client repository, a revised outbox doc reaches Drive as a second file titled with the commit

**Date:** 2026-12-21 (ET). **Repo:** jubilant-bassoon, `main`, direct commits, no PR. **HANDOFF entry:** 2026-12-21 (ET, part 4). The earlier work of the day is in Parts 8 and 9 of `outbox/cc-session-2026-11-26-night-owl-margin-unit.md`; the finding this part acts on (Drive held the 2026-11-26 version of that doc) is recorded there and in HANDOFF part 3.
**Owner's word:** "Yes", to my question "Want me to apply option A to the upload workflow in jubilant-bassoon (select added and modified outbox docs, and tag a revised doc's Drive title with the commit, the form you chose for the relay)? At the pace of the last three weeks, 65 modifications counted, that adds about 3 Drive files a day." That covers the edit of `.github/workflows/drive-upload-outbox.yml` and nothing else: not the Apps Script, not its secrets, not the relay's workflow, not any dispatch.
**HEAD progression:** `1a3382b7` (origin/main when the work began, after `5dea975b` and three bot commits) to `170c4d96` (the workflow) to `4a33e8c9` (the simulation, harness and log) to the records commit that carries this doc.
**`SW_VERSION`:** unchanged (2026-12-17b). **Smoke:** `node smoke.js index.html` 1371 passed, 0 failed, read at the end of the build; the pre-commit hook (smoke, per-day smoke, units, lint, uPlot check, generated-block check, ESLint) passed on both code-side commits. No served file changed, and `deploy-gate.yml` triggers only on `index.html`, `sw.js`, `field_utils.js` and `wrangler.jsonc` (read from the parsed YAML), so no deploy started.
**BUILD-ON-A:** no CC-CMD was filed. The defect is the subject of field-relay-nba `docs/CC-CMD-2026-12-05-revised-outbox-docs-never-reach-drive.md` (Status DONE 2026-12-15, option A chosen and built for the relay as `223a3420`); its Task 3 holds the options, the built form and the limits. Its header scopes it to the relay, so this repository's copy was a gap in it. The relay CC-CMD gets an addendum after the live read (Part 5 of this doc names it when it is done).

## Part 1: what was built

One file, `.github/workflows/drive-upload-outbox.yml`, +25 lines and -1 (blob `add961df` before, `75af9be7` after):

| where | change |
|---|---|
| header | a "FIX (2026-12-21)" paragraph beside the 2026-06-17 one: cause, the choice, the form, the limits |
| step "Find new outbox .md files", push path with a real BEFORE | `--diff-filter=A` becomes `--diff-filter=AM`; a second command writes the modified docs to `/tmp/revised.txt` (`--diff-filter=M`, `2>/dev/null \|\| true`) |
| step "Upload to Drive via Apps Script", per file | one line: a file named in `/tmp/revised.txt` gets ` — rev ${GITHUB_SHA:0:7}` appended to its title |

The first-push path (all-zero BEFORE) and the dispatch path write no revised list, so they keep plain titles. The Apps Script, the payload keys, the folder id and the secrets are untouched. The three command lines are the relay's (`223a3420`): the select line and the revised-list line are identical to the relay's by `grep -F`, and the tag line occurs once in each file, byte for byte (`grep -cxF` printed 1 and 1).

## Part 2: premises tried before building (Rule 100)

| premise | command or read | result |
|---|---|---|
| the upload step runs on added docs only, so an edit-only push uploads nothing | the unchanged blob run through the harness; and four live runs of 2026-12-21 (50801323757, 50803531617, 50843952299, 50847277793) | harness row "edit-only push" on the old blob: `found=False new=[]`; the four runs: select step success, upload step not run, run `success` |
| no automated writer rewrites an outbox `.md` | `git log --since=2026-12-01 --diff-filter=M --name-only -- 'outbox/*.md'` | 67 commit-file pairs in 67 commits, 22 docs; every author is `FIELD CI` (the sessions' shared identity); subjects `docs` 61, `fix` 3, `ci` 2, `feat` 1, and the six that are not `docs` are session commits that also edit a session doc. `patent-fetch` modifies only `.log` files (4 modifications) and its `.md` pairs are adds |
| no renames, no deletes | `--diff-filter=R` and `D` over the same pathspec and window | 0 and 0; adds 71 |
| how often a doc is revised | the same log by commit date (UTC) | 11 of 19 days had one or more, at most 12 in a day (2026-12-08); 67 over 21 days is 3.2 a day. One push uploads a doc once however many of its commits edited it, so the extra copies are at most 67, not more |
| nothing else consumes this workflow file | `git grep -n "drive-upload-outbox"` outside `docs/`, `outbox/` and `HANDOFF.md` | one hit, its own first line. The gates that read workflows are listed in Part 3 |
| nested docs follow the same rule | `git ls-files 'outbox/*.md'` and the harness's old-blob row | 474 tracked under the pathspec, 426 top level and 48 nested (`apisports`, `fixtures`, `patents`); the old blob selected a nested added doc; since 2026-12-01 nested docs have 10 adds and no modifications |
| the runner runs these steps under `bash -e` | the job log of dispatch run 50851633685, read with `gh api` | both steps print `shell: /usr/bin/bash -e {0}` |
| the relay's form works on a runner | **inherited** from the relay CC-CMD's Result of 2026-12-15 (runs 49564311634 and 49564565632); not re-run here (Rule 72) | this repository's own live proof is Part 4 |

**Coverage (Rule 91).** The clone is shallow: 1577 commits visible, the oldest dated 2026-11-19, so the window since 2026-12-01 lies inside what is visible. The counts say nothing about before 2026-11-19. The offer quoted 65 modifications, which is the count as of `9ce5b936` (read by limiting the same command to commits at or before that time); it counts 66 after `0901fd49` and 67 after `df63aad1`, two more edits of the Night Owl doc, both today, so 67 now.

## Part 3: proof before the push

`outbox/drive-upload-select-sim-2026-12-21.py` runs the real select step and the real upload step against a scratch git repository (six commits) with a local HTTP server standing in for the Apps Script; the method is the relay's `sim_drive_select.py`, adapted. The log is `outbox/drive-upload-select-sim-2026-12-21.log`, with the times from `date -u`.

- **Before the change** (blob `add961df`): 14 of 24 rows pass, 10 fail. The failures are the rows that need a modified doc: the range push selects 4 of 8, the revised list is absent, the titles carry no tag, and the edit-only push selects nothing.
- **After** (blob `75af9be7`): 24 of 24 under `bash -e`, 24 of 24 under `bash --noprofile --norc -eo pipefail`.
- **Mutants:** 16 of 16 red, each anchor asserted unique and applied. M14 (the revised list appended to instead of written) was first NOT CAUGHT; it differs from the real line only when `/tmp/revised.txt` already exists, which a fresh hosted machine never has. A row on a dirty `/tmp` now exercises the one environment where the two differ, and is labelled as not the runner's condition.
- **Gates run locally on the edited tree**, all exit 0: `check-workflow-dup-keys.mjs` (154 workflow files), `check-no-literal-secret-writes.mjs` (self-test and scan), `check-ruled-out-terms.mjs` (self-test 13 of 13 and scan), `check-exposed-secrets.mjs` (self-test, the 20 mutants caught 20 of 20, and the scan), `check-no-bdl.mjs` (self-test 42 of 42, 0 hits), `check-push-lands.py` (self-test, mutations, 112 loops all guarded), `check-doc-citations.mjs` (budget 26 held). The exposed-credential scan took about four and a half minutes on this machine; the runner's step took 2 min 47 s on the last green run (50852622994), and this push's run gives the next measure.
- **Not simulated:** GitHub's `paths:` filter, the real Apps Script and Drive, the runner image and its locale, a force push (an unreachable BEFORE behaves as before).

## Part 4: the live proof (the commands and the done condition; the result is Part 5)

**What is staged:** this workflow's own behaviour on a runner. **Blocked by:** nothing but the push. **Unblocked when:** the push containing the three commits lands and its "FIELD Outbox to Drive" run completes. That push adds this doc and edits the Night Owl session doc, so one run exercises both title forms.

**Done condition (artifacts):**

1. The run's job log, read with `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs`, holds `Found 2 new file(s):` naming `outbox/cc-session-2026-11-26-night-owl-margin-unit.md` and this file, two `OK ... -> Drive doc <id>` lines and `Results: 2 uploaded, 0 failed`; the step "Upload to Drive via Apps Script" is `success`, not skipped.
2. A Drive search for this doc's title lists exactly one file, with the plain title and a `fileSize` equal to `git cat-file -s <head>:outbox/cc-session-2026-12-21-drive-upload-option-a.md`.
3. A Drive search for the Night Owl doc's title lists three files: the 2026-11-26 one (4,325 bytes), the dispatch one (34,688 bytes), and a new one whose title ends ` — rev <first 7 of the pushed head>` and whose `fileSize` equals `git cat-file -s <head>:outbox/cc-session-2026-11-26-night-owl-margin-unit.md`.

A second push then edits only this doc (it adds Part 5), which exercises the edit-only path (the defect itself) a second time. Part 5 holds push 1's result and the expectation for push 2; push 2's own result goes in HANDOFF part 4, which is not mirrored, so the Drive copy of this doc is revised once.

## Part 5: the live result of push 1 (read 2026-12-21, 18:00Z to 18:02Z)

Push 1 was `fb391fa1..f46311be`: my three commits and a merge of the bot commit `fb391fa1`, which had landed meanwhile and added two outbox docs of its own. The merge keeps `170c4d96` and `4a33e8c9`, which this doc and the simulation log cite by SHA; a rebase would have renamed them (Errors, below).

| done-condition item | read with | result |
|---|---|---|
| 1. the run | run 50863764504 "FIELD Outbox to Drive", created 17:58:16Z, `completed success`; its job log, `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/156992214265/logs` | step 3 printed `Found 2 new file(s):`; step 4 ran (`success`, not skipped) under `shell: /usr/bin/bash -e {0}`; the log shows `BEFORE="fb391fa1…"`, so the range held my changes and not the bot's two docs; two lines `OK … -> Drive doc …` (the Night Owl doc to `17btgo-bC-190C4EQQ4-O7Lq_Pfj8JrGi`, this doc to `1jn3sKDUUChjScXMTMvAfByK3Y8oWR4NC`) and `Results: 2 uploaded, 0 failed` |
| 2. this doc's title in Drive | `search_files`, `title contains 'CC session 2026-12-21: option A for the Drive upload'` | one file with exactly this doc's title and no tag: created 18:00:24Z, `fileSize` 12248; `git cat-file -s f46311be491eeb11c32e87b632a5752ec772fa90:outbox/cc-session-2026-12-21-drive-upload-option-a.md` prints 12248 |
| 3. the Night Owl doc's title in Drive | `search_files`, `title contains 'the Night Owl margin unit is'` | three files: 4,325 bytes (2026-11-26), 34,688 bytes (the dispatch of 16:57Z) and `17btgo-bC-190C4EQQ4-O7Lq_Pfj8JrGi`, created 18:00:21Z, 35,363 bytes, whose title ends ` — rev f46311b`, the first 7 of the pushed head; `git cat-file -s f46311be491eeb11c32e87b632a5752ec772fa90:outbox/cc-session-2026-11-26-night-owl-margin-unit.md` prints 35363 |

Part 4's done condition holds on all three items. Coverage: 2 of 2 selected docs uploaded and read back in Drive, each by one title search. The first search also listed other docs whose titles share words with this one, among them the relay's proof of 2026-12-15 (a file titled `… — rev da24b41`, 9,354 bytes, in the same Drive folder by `parentId`); that file is the relay's, listed here and not re-verified.

**Not in this doc:** the Smoke Test + Live Verify run 50863764405 for the same push (including the duration of its exposed-credential step against the 2 min 47 s of run 50852622994), the two viewport audits, and the second push. They are recorded in HANDOFF part 4, which is not mirrored to Drive; recording them here would add another Drive copy of this doc for each edit.

**Push 2 (edit-only), the motivating case:** the edit that adds this Part 5 changes only this doc and HANDOFF, so the select step is expected to find one modified doc and no added one: `Found 1 new file(s):` naming this doc, `Results: 1 uploaded, 0 failed`, and a second Drive file for this doc titled `… — rev <first 7 of that push's head>` with `fileSize` equal to `git cat-file -s <head>:outbox/cc-session-2026-12-21-drive-upload-option-a.md`. The workflow before the change found nothing on such a push (four live runs earlier today and the harness row). The result is in HANDOFF part 4.

## Limits accepted with the choice, each with its remedy

1. **Every revision is a new file.** The Apps Script only creates, and the connector reports `canTrash` false for what it made, so older copies stay. The tag tells them apart. Measured pace: at most 67 extra copies in 21 days, about 3 a day, at most 12 on a day.
2. **The tag is the pushed head**, not necessarily the commit that edited the doc. One push that edits a doc in several commits uploads it once.
3. **No schedule and no ledger here**, so an upload that failed, or a commit that carried the skip directive, is not retried. Remedy: dispatch with `file_pattern` set to the doc's basename; that upload has a plain title, beside the older copies.
4. **A doc whose first upload failed** and that is edited later reaches Drive only as a tagged revision.

## Not changed

The Apps Script and its secrets (option B, one file per doc by updating in place, needs the owner to edit the script and was not chosen); the relay's workflow; the Status of the relay CC-CMD; every other workflow in this repository.

## Errors found and fixed, matter-of-fact

- **M14 was not caught on the first harness run** (13 of 14 mutants red). The mutant appends to the revised list instead of writing it, which differs from the real line only when `/tmp/revised.txt` already exists; a fresh hosted runner never has it. Fixed by a labelled row on a dirty `/tmp`, plus M15 (the range starts at `HEAD~1`, the 2026-06-17 bug the workflow's first FIX paragraph describes) and M16 (the tag takes characters 1 to 7). Result: 24 of 24 rows, 16 of 16 mutants. The log header says the dirty-`/tmp` row is not the runner's condition.
- **The explanation of 65 versus 67 was first written wrong.** I wrote "three more edits of the Night Owl doc landed after the count" into the session doc and HANDOFF from memory of the earlier count. Before the commit I ran the same count limited by commit time: 65 at `9ce5b936`, 66 at `0901fd49`, 67 at `df63aad1`. It is two edits, and both records now say so.
- **A rebase of the three unpushed commits onto the bot commit renamed them** (`170c4d96` to `6af14b18`, `4a33e8c9` to `2141bcc6`, `5bbb4d02` to `b73f33de`), while this doc, HANDOFF, the Night Owl doc and the simulation log cite the old names. I saw it in the `git log` that followed the rebase, before any push. The rebase was undone with `git reset --hard 5bbb4d02` on a clean tree (the three commits were unpushed and all still existed), and `origin/main` was merged instead (`f46311be`), which keeps every cited SHA.
- A Python syntax check ran against a mistyped path (`optA-client/optA-client/...`). The patch had applied; the re-run against the right path passed.
- The workflow duplicate-key gate's exit code was first read through a pipe to `tail`, which reports tail's status. Re-run without the pipe: exit 0, "no duplicate keys in 154 workflow file(s)".
- One scratch output went to `/tmp/dupkeys.out`, outside the scratchpad. It was deleted in the same minute and nothing was staged.
- The exposed-credential scan outran the 120-second tool timeout. I ran it in the background and read it to the end: exit 0, `at most 0`. It took about 4.5 minutes here against 2 min 47 s on the runner's last green run (50852622994, step 10); I did not establish why, and this push's own Smoke run gives the next runner measure (read after the push, Part 5).
