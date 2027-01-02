# The banned-provider guard reaches a named repository by its directory (the app's copy)

Date: 2027-01-02 (UTC). Scope: `scripts/check-no-bdl.mjs`, replaced by the laboratory's new copy, byte for byte. No served
file is changed: `SW_VERSION` is unchanged and this commit starts no deploy.

**HEAD progression:** `6eb9a8ce` → the commit carrying this note.

**State when this was written (05:38 UTC):** committed locally on `main`, not pushed. The push is approved by the owner's
words below and is made after the laboratory's and the relay's.

Owner, 2027-01-02: "Yes to all, for all", the reply to a two-part question of mine whose second part was this fix in the
laboratory, the relay and the app. Then: "All open decision pushes approved".

## Why

The guard's self-test makes scratch repositories in a temporary folder. Run by a commit hook in a linked git worktree, it
ran `git init` and `git add -A` with the hook's `GIT_DIR` and `GIT_INDEX_FILE`, so both commands reached the
repository being committed. Measured in the laboratory on 2027-01-02, in a scratch clone: self-test 40 of 42, `core.bare`
set to true, and a commit that deleted 3,161 files.

Nothing of this was seen in this repository. Its copy changes because the guard is built in the laboratory and the three
copies (laboratory, relay, app) are kept byte-identical. Here `scripts/pre-push` runs the guard, so a push made from a
linked worktree was open to the same defect; that was not measured here.

## What changed

`scripts/check-no-bdl.mjs` is the laboratory's new copy: 31501 bytes, sha256 `9de8c1d997dc0d68fa1476d9d4d4b5f2498616dcca6fbbd8c6909994b0bc5d3d`. Before: 26115 bytes, sha256
`f9541603d072fb757a90818fabd2851d4602feacab9f415e5abf8c35b262909a`, which was the laboratory's previous copy byte for byte.

1. A repository NAMED by its directory (`--root DIR`, a scratch repository of `--self-test`) is reached with every
   `GIT_*` variable removed. A scratch repository also takes no git configuration from outside it.
2. A run with no `--root` keeps the variables git gave it. `scripts/pre-push`, `smoke-and-verify.yml` and
   `deploy-gate.yml` run the guard that way, so what they read is unchanged.

## Checked here

| check | result |
|---|---|
| this copy against the laboratory's | identical (`cmp`) |
| `node scripts/check-no-bdl.mjs --self-test` | 46 of 46 (was 42 of 42) |
| `node scripts/check-no-bdl.mjs` on this repository | PASS, 0 hits; checked 6,847 of 6,847 tracked files, scanned 486 |
| `node smoke.js index.html` before the commit |  ── Results: 1371 passed, 0 failed ──────────────   |
| the commit hook (branch, smoke, units, lint) | passed, or this commit would not exist |

The four new cases are broken on purpose in the laboratory, where the break harness lives (73 of 73 there, seven new
entries). The laboratory's record: `outbox/cc-session-2027-01-02-guard-scratch-repos.md` in `field-laboratory`.

## Verified here, and not

- Verified here: the two commands `scripts/pre-push` and the workflows run (`--self-test`, then the guard), on this tree.
- Not verified until the push: `smoke-and-verify.yml` on a runner with the new copy, and `scripts/pre-push` itself.

## Carry-forwards

None.
