# CC-CMD 2026-12-07: the Rule 99 ratchet runs before the push, not after it

**Date:** 2026-12-07
**Branch:** main. Commit directly; no feature branch, no PR.
**Repos:** jubilant-bassoon (the hook). field-relay-nba is read by the hook and not changed.
**Type:** tooling, a local gate. Rules 39 (infrastructure change protocol), 90 (mutate first), 99 (the ratchet).
**Status:** BUILT 2026-12-08 under Q1 (a), the owner's order of 2026-12-08 ("Take my recommendations on the held decisions"). `scripts/pre-push` runs the ratchet with the CI step's own invocation and refuses the push, naming the path, when `../field-relay-nba` is not a checkout. Proof: `outbox/pre-push-ratchet-proof-2026-12-08.txt` (4 of 4 scenarios and 12 of 12 mutants as declared, every scenario a real `git push` to a bare repository), harness `outbox/pre-push-ratchet-mutation-2026-12-08.mjs`, and the first run kept as `outbox/pre-push-ratchet-mutation-first-run-2026-12-08.txt` (S2's fixture line was one the ratchet correctly calls clean, so S2 failed in the control and in every mutant; the line was fixed to one with an outside read beside the collapse, and the declared mutant sets were not touched after that run. Before it, S5 and S6 were added to the declared sets of H1, H2, H4 and H5 on re-reading their predicates). A second run of the committed hook is kept as `outbox/pre-push-ratchet-mutation-tracked-hook-run-2026-12-08.txt` (5 of 12 mutants as declared: once the hook is committed the clone tracks it and `git status` counted each mutated copy, so S5's "1 changed file(s)" read 2; harness fixed, no declared set changed). The hook also refused the first push of its own harness (`RATCHET FAILED: jubilant-bassoon flagged [|| []] 14 > baseline 13`, the harness's fixture line), which is the first real catch. Two things the proof does not show: S2's pushed ref is NEW, so the artifact is "ref absent after" and not "the same SHA before and after"; and the hook checks the working tree, not the pushed commit (it prints a NOTE when they differ).
**Origin:** the owner's order of 2026-12-07 to go with the best recommendations. This is one of them, written as a proposal because it gates every push and needs a relay checkout beside this one.

## Why

Three pushes went red on the Rule 99 ratchet only after they landed (the third added 2026-12-07 14:50Z, under BUILD-ON-A: found by content in this CC-CMD, not filed again). The step is "Absence-collapse ratchet (Rule 99) — mutations, then both repos", in job "Smoke test (static)" of `smoke-and-verify.yml`:

- `8f9fe137` (2026-12-03 20:10Z): run 47193055397, that step failed.
- `54ea6611` (2026-12-04 09:42Z): runs 47309059917 and 47309065320, that step failed. Fixed by code in `ccc69317` (HANDOFF.md, "Seen, not touched").
- `da266cf` (2026-12-07 14:41Z): run 47844975799, job 146718243665, that step failed with `RATCHET FAILED: jubilant-bassoon flagged [|| ''] 10 > baseline 9`. One new site, `const SABOTAGE = process.env.RIG_SABOTAGE || '';`, in `outbox/layer3-chip-mutants-rig-2026-12-07.mjs`: a proof script, not served code, so the scanner counts files under `outbox/` too. The step before it passed and the step after it ("Every push-retry loop verifies the push landed") was skipped, as were Layer 1, Smoke test (live) and Layer 3, so the push also withheld the Layer 3 result it was written to produce. Fixed by code in `389c2ea` (the variable stays undefined when unset). Reproduced on the machine before the fix, with the CI step's own command against a fresh `git clone --depth 1` of the relay placed in a directory named `field-relay-nba` (the `--require` path names that directory): exit 1 with the same line before the edit, exit 0 after, and `scripts/mutate-absence-collapse-ratchet.mjs` plus the three `check-push-lands` commands pass. In the job log the failing step ran 2.5 s (14:44:56 to 14:44:59, clone included), after about 3 minutes of earlier steps.

`scripts/pre-commit` does not run the ratchet, so none of the three pushes could have been stopped on the machine that made it. HANDOFF.md records the gap and this CC-CMD is the one that proposes closing it; the third instance is a session's own proof script, which the hook would have refused under any answer to Q1 whenever the relay checkout is beside this one (Q1 only decides what happens when it is not).

**BUILD-ON-A, searched 2026-12-07 by content.** `git grep -n -i "pre-push\|before push\|pre-commit" -- 'docs/CC-CMD-*.md'`, filtered for `ratchet`, `absence-collapse` and `rule 99`, matches one line, in `docs/CC-CMD-2026-12-03-chrome-audit-espn-denial.md`: a build instruction to run the pre-commit hook and the deploy gate's steps by hand on the clean committed tree before a push, citing "the 2026-12-03 ratchet incidents". It builds no hook, and nothing in it is undone by this file. `docs/CC-CMD-2026-10-16-absence-collapse-ratchet.md` (DONE 2026-10-17) defines the ratchet; its constraints bind this proposal and are repeated under "Not to do".

## What each claim rests on (Rule 100: the premise, the one command that could refute it, the result)

| premise | the one command | result |
|---|---|---|
| The hook does not run the ratchet today | `grep -c "check-absence-collapse" scripts/pre-commit` | 0 (2026-12-07) |
| The ratchet is cheap enough to run on every push | `time node scripts/check-absence-collapse.mjs . ../field-relay-nba --require=src/legacy/field.js --require=field-relay-nba/src/index.js --baseline=docs/absence-collapse-baseline.json --baseline=../field-relay-nba/docs/absence-collapse-baseline.json` | exit 0, `ratchet OK`, real time 1.2 s (2026-12-07, sibling relay checkout at its origin/main) |
| A file `scripts/pre-push` would be read wherever `scripts/pre-commit` is | `grep -n hooksPath package.json scripts/setup.sh` | the `prepare` script and `scripts/setup.sh` both run `git config core.hooksPath scripts`, and `git config core.hooksPath` prints `scripts` in this sandbox |
| No such hook exists yet | `ls scripts/pre-push` | not run: the proposal's first task runs it before anything is written |

## What it would be

`scripts/pre-push` (git's own hook name), `#!/bin/sh`. It runs once per `git push`, not once per commit, because the ratchet is a statement about what is about to leave the machine. It runs the same invocation as the CI step, with the relay root taken from the sibling checkout:

```
node scripts/check-absence-collapse.mjs . ../field-relay-nba \
  --require=src/legacy/field.js --require=field-relay-nba/src/index.js \
  --baseline=docs/absence-collapse-baseline.json \
  --baseline=../field-relay-nba/docs/absence-collapse-baseline.json
```

The exit status passes through. The hook prints the relay path it used. `git push --no-verify` is the bypass, as `git commit --no-verify` is for the pre-commit hook. A relay checkout at another commit than its origin/main is compared against its own baseline file, as the CI step compares its clone against its own; a relay checkout over its own baseline blocks a client push, the same coupling the CI step has.

## Q1, the owner's: what does the hook do when `../field-relay-nba` is not a checkout?

- **(a) Refuse the push and name the missing path. Recommended.** A check that could not run must not read as a pass: the CI step's comment draws the same line for a matcher that stopped matching ("NOT EVALUATED", not OK), and the standing order is no fallbacks. Every session this repo is worked from has both repos side by side (`/home/user/jubilant-bassoon` and `/home/user/field-relay-nba` here).
- (b) Clone the relay's main shallowly into a temporary directory, as the CI step does. Puts a network call and a clone on every push and fails offline.
- (c) Skip with a warning. A fallback: it passes in exactly the case it cannot evaluate.

## Tasks (after Q1 is answered; the text below is written for (a))

1. **Probe block first (Rule 87.1).** Run the four commands in the table above and `git log --oneline -5`; write the build against what they print.
2. **Build `scripts/pre-push`** as above, mode 100755, with the missing-path refusal.
3. **Mutation table, declared before the first run (Rule 90).** `outbox/pre-push-ratchet-mutation-<date>.mjs` applies each mutant to a copy of the hook, asserts its anchor is unique and applied, and runs four scenarios against a throwaway clone and a throwaway relay copy: S1 clean trees, expect exit 0; S2 one added `|| []` in the client's `src/legacy/field.js` above baseline, expect non-zero and the ratchet's rise line; S3 the relay path missing, expect non-zero and the path named; S4 a copy of `src/legacy/field.js` with its matched pattern removed so `--require` misses, expect non-zero and "NOT EVALUATED". Mutants: the relay root dropped from the invocation; `--require=field-relay-nba/src/index.js` dropped; the exit status swallowed; the relay baseline dropped; the sibling path pointed at the wrong directory. Each mutant must turn at least one scenario's declared result, and the table prints `coverage: N of N mutants as declared (0 not applied)`.
4. **Execute in the session (Rule 87.3).** A real `git push` from a throwaway clone with `core.hooksPath` set to its `scripts`, to a local bare repository: S1 moves the bare repository's ref, S2 leaves it unchanged. Commit the printed output under `outbox/pre-push-ratchet-proof-<date>.txt`.
5. **Outbox manifest last (Rule 87.5):** the commit hash, the proof file, and the done-condition probe output.

## Done condition (Rule 89: each names the artifact that proves it)

1. `outbox/pre-push-ratchet-proof-<date>.txt` prints `coverage: 4 of 4 scenarios as declared` and the mutation table's `coverage: N of N mutants as declared (0 not applied)`.
2. In that file, the push of a commit that adds one `|| []` over baseline exits non-zero, and `git -C <bare> rev-parse HEAD` is equal before and after; the push of a clean commit exits 0 and the ref moves.
3. `git ls-files --stage scripts/pre-push` prints mode `100755`.

## Not to do

- No change to `scripts/check-absence-collapse.mjs`, `docs/absence-collapse-baseline.json`, the relay's baseline or the CI step. The 2026-10-16 constraints stand: no matcher change while baselining, no mass-suppress, `--require` in the same invocation as the ratchet, one baseline per repo.
- No change to `scripts/pre-commit`. A per-commit run of a two-repo check is the wrong cadence.
- No clone at push time unless Q1 is answered (b), and no skip-with-warning unless it is answered (c).
- A push from a runner (the bots that commit `outbox/` files) has no hook and needs none: they change no source.

## Finding 2026-12-08 (evening): the hook's walk reads gitignored scratch trees; reproduced, not changed

Pure append, under BUILD-ON-A: found by content (the hook, the walk, the symptom) in this CC-CMD, so it is added here and not filed again. Status above is unchanged.

**What happened.** The push of `1fc2104` (the suffix-name CC-CMD, 2026-12-08, evening) was refused by `scripts/pre-push` while mutation scratch trees existed under `/home/user/field-relay-nba/src/`, and went through, with no bypass, once they were removed. **The refusal text of that push was not kept.** What follows is therefore the mechanism, measured separately on clones; it is not a reading of the original output (Rule 100).

**The mechanism, read, then measured.**
- `scripts/check-absence-collapse.mjs`: `walk()` (lines 107 to 118) lists directories with `readdirSync` and skips only the names in `SKIP_DIRS` (line 97: `node_modules`, `.git`, `build`, `public`, `dist`, `obj`, `bin`, `.wrangler`; applied at line 111). `grep -c -i gitignore scripts/check-absence-collapse.mjs` prints 0, so what git ignores is still read.
- The relay's `.gitignore` line 13 is `.mutant-*`. A scratch tree named that way inside the relay is invisible to `git status` and visible to the ratchet. A runner never sees one (a fresh clone has none), so CI cannot reproduce a refusal that comes from one.
- Reproduction, laboratory `f6956ecd`, `outbox/ratchet-scratch-tree-demo-2026-12-08.{sh,txt}`, on throwaway clones of client `41fe774` and relay `4956a94`, with the invocation copied from `scripts/pre-push` lines 36 to 39 (the hook itself was not run): (1) clean clones: exit 0; (2) a copy of the relay's `src/index.js` placed at `src/.mutant-tree-demo/index.js`, the relay's `git status` empty before and after creating it: `RATCHET FAILED: field-relay-nba suppressed [?? 0] 2 > baseline 1`, exit 1; (3) the copy removed, nothing else changed: exit 0.
- The check was made to fail on purpose: `outbox/ratchet-scratch-tree-demo-selftest-2026-12-08.txt` runs the same script with `SCRATCH_NAME=node_modules`, a name the walk skips; scenario 2 then exits 0, the script prints "NO (exit codes 0 0 0)" and exits 1.
- Coverage (Rule 91): 3 scenarios, one invocation each, on clones. One scratch-tree shape and one baseline site were tried; whether other shapes (a tree in the client, a tree named other than `.mutant-*`) behave the same follows from the walk's code and was not run.

**Operational rule, in force now (no code changed).** A script that builds a scratch tree runs in a clone under `/tmp`, never inside `/home/user/jubilant-bassoon` or `/home/user/field-relay-nba` while a push may happen.

**Not built, with the unblock criterion (Rule 74).** No change to the scanner, the baselines or the hook: the 2026-10-16 constraints above stand (no matcher change while baselining), and `walk()` is the CI step's code as well. **Owner decision:** should the hook (or the walk) ignore what git ignores? My recommendation is yes. This CC-CMD's own premise is that the ratchet is a statement about what is about to leave the machine, and a gitignored file never leaves it. It needs its own mutation table (Rule 90: a gitignored tree is skipped, a tracked file in the same directory is still read, a tracked file whose directory name matches an ignore pattern is still read) and a re-measure of both baselines before anything lands. Unblocked when the owner says so. Until then the operational rule above is the whole mitigation, and its cost is one refused push for a session that forgets it.

## Decision 2026-12-09 (Rule 42, at the owner's order for all five pending decisions): the ratchet walks the files git tracks

Pure append. Nothing above is rewritten. The owner's question in "Finding 2026-12-08 (evening)" ("should the hook (or the walk) ignore what git ignores?") is decided as the recommendation there states: **the ratchet reads `git ls-files`, not the directory tree.** The premise is the CC-CMD's own: the ratchet is a statement about what is about to leave the machine, and a gitignored file never does. The operational rule in that Finding (scratch trees in a clone under `/tmp`) stays until the build below lands.

**Task 5 (unblocked, not started).** (a) A `--tracked` option in `scripts/check-absence-collapse.mjs`: each root's file list comes from `git -C <root> ls-files -z`, and the default behaviour for other callers is unchanged. (b) The three invocations pass it: `scripts/pre-push` line 36, `deploy-gate.yml` line 195 and `smoke-and-verify.yml` line 126 (read 2026-12-09). They must stay the same invocation apart from the roots' paths. (c) **Measure first (Rule 100):** on a fresh clone of each repo, is the file set the walk reads equal to `git ls-files`? Print `walk` count and `ls-files` count and the difference by name. If they differ, the baselines are re-measured before anything lands, as the Finding says. (d) The mutation table, red sets declared before the first run, anchors unique and applied (Rule 90): **T1** a gitignored tree holding a violation is skipped (the laboratory's `outbox/ratchet-scratch-tree-demo-2026-12-08.sh` scenario 2 exits 0 with `--tracked`); **T2** a tracked file with a violation in the same directory as an ignored tree is still read (exit 1); **T3** a tracked file inside a directory whose name matches an ignore pattern is still read (force-added; exit 1); **T4** the option is accepted and ignored, so the walk is used: T1 turns red; **T5** `ls-files` replaced by `ls-files --others`: T2 turns red; **T6** both roots read the first root's file list: the second root's scenario turns red. Each mutant must turn exactly its declared rows. (e) The coverage line prints in the run's own output (Rule 91): `read N tracked files of M under <root>` for each root. Done when: the demo scenario 2 exits 0, T1 to T6 each turn exactly their declared set, `node scripts/check-absence-collapse.mjs --tracked` on both repos reproduces both baselines (or the re-measured ones are committed with the difference named), and the next push through the hook is not refused by a scratch tree.

## Finding 2026-12-09 (about 08:25Z): the citation ratchet is also a check that runs only after the push, and a docs commit of mine turned the client red for 59 minutes through it

Pure append. Nothing above is rewritten. BUILD-ON-A: this is the CC-CMD for checks that run in CI and not before the push, so the finding is added here and not filed again.

**What happened, each line with the command that read it.** My records commit `7e392f7c` (2026-12-09T06:21Z, the chart-stroke CC-CMD's Results) made the 27th bare citation against a budget of 26. Smoke Test + Live Verify run 48243153262 failed on it at the step "Document citations are anchored, not just numbered" (`gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/48243153262/jobs`, started 06:21:52Z, updated 06:23:25Z). The retire commit `a8ad9a8b` was pushed on top at 06:56Z and run 48248647826 failed on the same step, with the steps and jobs after it skipped. `65f801af` (07:11Z) anchored the citation, and run 48250035034 concluded `success` at 07:22:19Z. The client's Smoke Test + Live Verify was red from 06:23Z to 07:22Z.

**The premise, refuted by one command each (Rule 100).**

- *Do the hooks run the citation check?* `grep -n -E 'citation|doc-cit' scripts/pre-commit scripts/pre-push` prints nothing. `scripts/pre-push` runs the Rule 99 ratchet only; `scripts/pre-commit` runs the structural and per-day smoke, the units, lint, the uPlot CSS check and the HTML-block check.
- *Where does CI run it?* `grep -n "check-doc-citations" .github/workflows/*.yml` prints `smoke-and-verify.yml` lines 77 and 78: `node scripts/check-doc-citations.mjs --self-test`, then `node scripts/check-doc-citations.mjs`. No other workflow runs it.
- *What does it cost to run before the push?* Measured 2026-12-09 on this checkout (`outbox/` holds 4,459 top-level entries and 1.3 GB by `du -sh`): the self-test 0.04 s, the real run 33.96 s and 34.04 s on two further runs (34.29 s on the first). The cost is the walk of the tree, so it is steady, not a cold-cache effect.

**Task 6 (unblocked; not started at the time of this entry).** (a) `scripts/pre-push` also runs the CI step's own two commands, after the Rule 99 ratchet, and refuses the push when either exits non-zero, naming the check in its message, as the ratchet's refusal does. (b) Mutation first (Rule 90): a scratch clone in which a document gains one unanchored `smoke.js:<n>` citation must make the hook exit non-zero before the change and name the step, and exit 0 on the clean clone; the harness asserts its anchor is unique and applied, as `outbox/pre-push-ratchet-mutation-2026-12-08.mjs` does for the ratchet. (c) The cost is 34 s per push, and that is the open choice: run the whole-tree check as CI does (my recommendation: it is the CI step's own invocation, which keeps the hook a copy of the CI step and nothing more), or give the checker a mode that reads only the files the push changes (a new matcher scope, so its own mutation table and a measurement that it agrees with the whole-tree run). Without Task 6 the same red can recur on any docs commit.

**Not covered:** other CI-only steps of `smoke-and-verify.yml` (the exposed-credential check, the literal-secret check, the push-retry check) were not measured against the hooks in this finding. They sit after the failed step in `smoke-and-verify.yml`, so run 48248647826 skipped them, and whether the hooks cover them is open.
