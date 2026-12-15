# 2026-12-15 — the Desktop Safari Viewport Audit sat queued for 65 minutes (jubilant-bassoon)

Owner: "rule 42 for safari audit, how do we get it moving towards completion". Rule 42 (five-minute novel thinking): stop repeating the approach that has not worked, look at what the system is literally showing.

## What was repeated, and what it showed

Run 49560749915 (push `9ac7e50`, 14:16:30Z): both jobs (`macos-latest`) had no runner and ran zero steps; cancelled at 14:31:31, exactly 15:01 after creation, by `timeout-minutes: 15`. A rerun of the failed jobs sat queued 3 more minutes. A fresh dispatch (49575082540, 15:22:57Z) sat queued 5 more. Waiting and re-running were the same approach three times.
What the system showed (each read, not assumed): the repository is public (`private: false`), so minutes are not the limit; queue waits for this audit earlier today were 2 to 5 s (one 304 s) over six runs; the cancelled jobs carry no annotation and no steps; the audited surface changed only by the deploy gate's one-line `SW_VERSION` sync (`47c698b`), which cannot move viewport geometry.

## What was tried instead

1. Cancelled the stuck run (a run this session started). 2. Added a dispatch-only `runner` input (default `macos-latest`; the push trigger is unchanged; commit `a287137`) and asked for other images as a control against the still-queued `macos-latest` run:
`macos-14` was refused outright, in 1 second, with the annotation `The configuration 'macos-14-arm64-us-default' is not supported`; `macos-15`, `macos-26` and `macos-15-intel` queued like `macos-latest` and were cancelled once `macos-latest` was assigned (they had waited about 1 minute).
3. At ~15:33Z `macos-latest` started assigning runners again with no change of ours: D1 of 49575082540 waited 10 minutes and ran 3; its D3 was cancelled by the 15-minute limit while still unassigned (created 15:22:57, completed 15:38:1x: 15:14 including the queue). The push run 49576593146 (created 15:29:45) got both jobs assigned and passed D1 and D3. D3 of 49575082540 was rerun and passed.

## Result

Audit complete: D1 and D3 `success` on run 49576593146 and on 49575082540 (attempt 2), against the deployed Worker as of 15:30Z to 15:41Z (the site redeployed at 14:12Z by `deploy-gate.yml` run 49559516398).
Cause of the 65 minutes, as far as it is known: a macOS runner pool that stopped assigning for about an hour and then resumed. NOT known: why. Nothing in this repository changed it, and the cause is not claimed to be anything specific.
Cause of the CANCELLATION, known: the job's `timeout-minutes` clock includes the wait for a runner (two jobs cancelled at 15:01 and 15:14 with zero steps).

## Change

`timeout-minutes: 15` becomes 30. 30 is a judgement: the longest measured wait that still ended in a runner is 10 minutes (D1), one job waited more than 15 and its true wait is unknown; a run takes about 3 minutes, so the limit is queue budget. The cost: a run that hangs mid-way is now cancelled after 30 minutes, not 15 (its own steps carry their own waits and one retry, and the job is `continue-on-error`).
The `runner` input stays (default unchanged) so the next stall can be tested against another image in one dispatch; `macos-14` must not be used.

The first commit of this change was refused by the pre-commit smoke gate: A642 (`desktop-safari-audit.yml` job has `continue-on-error: true`) reads the job block with `[\s\S]{0,800}`, and a three-line comment inserted between `desktop-safari:` and that key pushed it past 800 characters (1368 passed, 1 failed). The assertion was left as it is; the note moved to the file header and a one-line comment stayed at the timeout (1369/0).

## Verify

`gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/49576593146/jobs --jq '.jobs[]|"\(.name) \(.conclusion)"'` prints `success` for D1 and D3; the push of this commit starts another run of the audit, which is the check that the edited workflow still runs.
