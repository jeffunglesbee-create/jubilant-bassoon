# 2026-12-25 (ET): the LaLiga probe workflow installs with --ignore-scripts, so its result commit reaches main

Owner, 2026-12-25: "Yes, do both", in answer to a question in the field-relay-nba session that proposed two things: replace the relay's LaLiga key, and change this workflow's install step so its push is no longer refused. This record is the second. The first, and the cause of the LaLiga 401, are in field-relay-nba `docs/CC-CMD-2026-12-25-laliga-apim-key-refused.md` (Task 4 is this).

## What changed
- `.github/workflows/laliga-apim-verify-probe.yml`: the step "Install dependencies" runs `npm ci --ignore-scripts` where it ran `npm ci`, with a five-line comment saying why. One workflow, one flag; the probe's spec and config are untouched. Commit `b3d2836`, on top of `061a55c`.
- `SW_VERSION` unchanged (`2026-12-23a`). No page, relay or served file changed; none of the deploy gate's trigger paths was touched, so nothing deployed.

## Why
- Run 51853052371 (the 2026-12-25 dispatch the owner approved) read the page correctly and its "Push result" step failed three times with `pre-push: REFUSED`; the result commit never reached `main` and the file there still read 2026-08-02.
- Cause: the root `package.json` has `"prepare": "git config core.hooksPath scripts"`, so `npm ci` installs `scripts/pre-push` on the runner, and that hook (added 2026-12-08, `bb7540ca`) refuses any push when no sibling `field-relay-nba` checkout exists. The workflow's earlier runs are all from 2026-08-02, before the hook.
- Shown in a throwaway repository with the same `prepare` script: after `npm ci`, `core.hooksPath` reads `scripts`; after `npm ci --ignore-scripts`, it is empty. Nothing in the probe needs a package script: Playwright's browsers come from the next step.

## Integration state (Rule 65)
- **Relay contract:** none changed. This workflow talks to laliga.com from a runner, not to the relay.
- **Checked locally:** the YAML parses and the install step's `run` reads `npm ci --ignore-scripts`; pre-commit (smoke, units, lint) and pre-push (ratchet, citations, no-BDL) passed on the push of `b3d2836`.
- **VERIFIED live:** `workflow_dispatch` run 51867398293 on `main` at `b3d2836` (started 23:56:39Z): success, every step success including "Push result", whose log reads `b3d2836..13c37da  main -> main`. Commit `13c37da` "laliga-apim-verify result" by LaLiga-Apim-Verify-Probe is on `main`; the result file's `timestamp` is 2026-12-25T23:58:08.382Z (it read 2026-08-02 before). No `pre-push: REFUSED` line in the run's log. That run is a second dispatch, mine, read-only against the page and spending no credits; it was the only way to show the push lands.
- **What the result file holds:** the probe writes the keys it saw, as it was written to in August. Three key-shaped strings, shown by field and the first 8 hex of their sha256 only: `subscriptionKeyInNextData` 8d142746 (not a key; the field is unreliable), `realClasificacionRequestHeaders.ocp-apim-subscription-key` 299dd36b (the probe's own call, the relay's old key), `allApimRequestsSeen[0].url` b154026d (the site's own call, the working key, in the URL). `confirmedKeyStillWorks` is false and `confirmedShapeStatus` is 401: the old key is still refused at 23:58Z. The extraction is unchanged here (Rule 69); its defects are Task 4 of the relay CC-CMD.

## Not done, and why
- **33 other client workflows match both `npm ci|npm install` and `git push` and have not run since 2026-12-08.** With `prepare` unguarded each would fail at its own push when next run; nothing is claimed about them. One guard in `package.json`'s `prepare` for CI would cover all of them. It was not asked for and is the owner's call: it is recorded as a question in the relay CC-CMD, Task 4.

## Correction (2026-12-26 UTC, same session)

The bullet "33 other client workflows match both `npm ci|npm install` and `git push`" above says each would fail at its own push. Counted per job afterwards, only 2 run `prepare` before a commit or push, because `npm install <package>` does not run it. The guard the owner approved landed as `b6d5ca8`. See `outbox/cc-session-2026-12-25-prepare-ci-guard.md`. The bullet stays as written.
