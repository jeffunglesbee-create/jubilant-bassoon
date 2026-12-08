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
