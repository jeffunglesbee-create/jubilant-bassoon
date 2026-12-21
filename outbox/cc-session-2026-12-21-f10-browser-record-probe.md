# CC session 2026-12-21 (part 6): Chrome's own record of the debug panel's two requests is built, run on a runner and read; the armed 12-26 read now reads it

**Date:** 2026-12-21 (ET). **Repo:** jubilant-bassoon, `main`, direct commits, no PR. **HANDOFF entry:** 2026-12-21 (ET, part 6). Part 5 of the same day is `outbox/cc-session-2026-12-21-f10-loopback-census.md`; this part builds on its Part 6 (STAGED) and does not edit it (each edit of an outbox doc adds a Drive copy).
**Owner's word:** "Yes", to this question: "Want me to add option 1: a new probe script under `scripts/` in jubilant-bassoon, two diagnostic steps in its `smoke-and-verify.yml` pushed to main, and an amendment to my armed 12-26 read (`trig_01BBxY7sVZNA6zpkveL1N6cS`) so it prints the new lines?" That is this scope and nothing wider. The five options came from the owner's earlier "What novel suggestions are there? What rule 42 suggestions are there?"; options 2 to 5 are held (Part 7).
**HEAD progression:** `8833312e` to `2145e6e1` (the probe, pushed `8833312e..2145e6e1`; two files, 872 insertions) to five commits that landed after it and are not mine (`b82c5af0`, a `CONTRACTS.md` copy from the relay's `/bsd/events/{id}/metadata` section; `40081e91` and `b8ad84eb`, from the tennis probe and the deploy bot; two merge commits `2d8f97d3` and `b6ac53f7`), fast-forwarded before this commit, to the records commit that carries this doc.
**`SW_VERSION`:** unchanged (2026-12-17b). **Smoke:** `node smoke.js index.html` 1371 passed, 0 failed before the code commit. The pre-commit hook (branch, smoke, units, lint) and the pre-push hook (Rule 99 ratchet, NO-BDL guard, citation check) passed on the code commit, without `--no-verify`. `deploy-gate.yml` triggers only on `index.html`, `sw.js`, `field_utils.js` and `wrangler.jsonc`, none of which changed, so nothing deployed.
**BUILD-ON-A:** no CC-CMD was filed. Part 19 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (appended, Status unchanged) holds the finding and the reading guide. Parts 17 and 18 and the stored prompt of the armed read were read first; nothing in them is undone: F10's assertions, the test file, the test step, the surface step and the two resolver steps are unchanged.

## Part 1: why this was built

Part 18's resolver steps print what the runner's resolver answers for `api.github.com`. They do not print what Chrome did with it. Hypothesis (ii) of part 18 (the resolver answers a public address and Chromium classifies the connection differently) cannot be read from a resolver answer at all, and hypothesis (i) can be read only at one remove: the two steps bracket the browser's own lookup and do not equal it. Chrome keeps a record of its own lookups, connections and Local Network Access checks (the NetLog). The probe reads it for the two requests the debug panel makes.

## Part 2: premises tried before building (Rule 100)

All measured on 2026-12-21 unless stated.

| premise | command or read | result |
|---|---|---|
| `GET https://api.github.com/rate_limit` can stand in for the panel's runs request and is free | three consecutive `curl` reads through the sandbox proxy; the page's own fetch on the runner | each curl printed `X-Ratelimit-Remaining: 14985`, `X-Ratelimit-Used: 15`, resource `core`, so the call is not counted (that is the sandbox's authenticated allowance, not the runner's). On the runner the page's cross-origin, unauthenticated fetch answered 200 and read `limit=60 remaining=41` three times in the before step and `remaining=39` three times in the after step (`used` and `resource` are not exposed to the page): constant inside a step, so the probe's own calls are not counted. The drop of 2 between the steps is consistent with the browser tests' own counted calls; that was not measured |
| a cross-origin `HEAD` of the raw `smoke.js` URL reads a status from a page | `curl -I` of that URL | HTTP/2 200, `access-control-allow-origin: *`, `content-length: 884662`, `content-type: text/plain; charset=utf-8` |
| the NetLog names the Local Network Access check and its address-space verdict | real logs from Chrome 157 (headless shell in the sandbox) and Chrome 161.0.8219.4 (runner) | the probe's order line (its own labels) reads `TCP_CONNECT.end < SSL_CONNECT.end < DELEGATE_CONNECTED < LNA_CHECK` for an https request, with `LNA_PERMISSION` after the check when it is blocked. Blocked: result `lna-permission-required`, permission `denied`, net error -385 `ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`. Allowed: `allowed-no-less-public` |
| a request's outcome is the first non-zero net error in its chain | the same logs, on a healthy `HEAD` | **refuted**: a healthy `HEAD` carries a benign -2 on `HTTP_CACHE_OPEN_OR_CREATE_ENTRY`, and a certificate job can end -202 on a connection that is then used. The outcome is the net error on the request's `REQUEST_ALIVE` end (Part 8, error 1) |
| `--no-proxy-server` keeps this headless Chrome off the sandbox's proxy | the rehearsal under `http_proxy` | **refuted**: the flag is ignored here; `--proxy-server=direct://` works (Part 8, error 2) |
| the Playwright the runner installs is the one tested here | package versions | no. Scratch install of `@playwright/test` 1.63.0 here (self-test 26/26, rehearsal PASS); the runner installs it unpinned and the probe's header printed 1.66.1. The 12-12 note `outbox/cc-session-2026-12-12-pl-verify-label-collision.md` records that the workflow installs it unpinned and does not print the version; the probe's header now prints it |
| Chrome on the runner honours the rehearsal's override | the first runner run (Part 5) | yes: Chrome 161.0.8219.4 read the forced loopback answer as BLOCKED-LNA and the control as ALLOWED |

## Part 3: what was built (`2145e6e1`, one `ci:` commit, reverts alone)

- **`scripts/browser-lookup-probe.cjs`** (new, 850 lines, CommonJS, reads `@playwright/test`'s `chromium` export). Modes: `--self-test` (26 designed NetLog cases through the judge), `--rehearse` (a local server answered through a forced `MAP host 127.0.0.1` override plus a control: proves the probe can read a block on the machine it runs on), `--live` (three fresh Chrome browsers per run, the default Playwright launch plus NetLog flags; the document is `LIVE_URL`, parsed from `field_browser.test.js`; each browser asks the page for `GET https://api.github.com/rate_limit` and `HEAD` of the raw `smoke.js` URL), `--label=`, `--samples=` (default 3). Per request it prints one `VERDICT` line (`ALLOWED`, `BLOCKED-LNA`, `OTHER-ERROR`, `NO-REQUEST`, `NO-CHECK-EVENT` or `LNA-UNEXPECTED`) with `resource=`, `client=`, `result=`, `permission=`, `net_error=`, `connect=` (the address Chrome connected to), `tried=`, `transport=` and `overrides=`, followed by an event order line and the resolver events. NetLog capture mode is `Default`; the probe prints a whitelist of event parameters only (no headers, cookies or environment). It writes one temporary NetLog directory and removes it. It exits 1 only when its own proof or probe fails.
- **`smoke-and-verify.yml`** (+22 lines): two steps in the job "Browser runtime tests (Playwright)", both `continue-on-error: true` and `timeout-minutes: 4`. Step 6, before the browser tests: `node scripts/browser-lookup-probe.cjs --self-test --rehearse --live --label=before --samples=3`. Step 9, after them, `if: ${{ !cancelled() }}`: `node scripts/browser-lookup-probe.cjs --live --label=after --samples=3`. The job now has 12 steps.
- **Coverage, printed by the probe itself (Rule 91):** `3 fresh browser(s) x 2 hosts = 6 request(s), one per host per browser, started by this step (before); the HEAD of smoke.js stands in for the panel's GET. The browser that runs the tests is NOT instrumented and the panel's own requests are not observed.` The probe does not load `?debug=1`. A stand-in request answers whether Chrome, on that runner at that moment, classifies `api.github.com` as loopback; it does not observe the test's own request.
- **Not built, by decision:** retries, fallbacks, a raw NetLog upload, a second probe of the panel's real request. The live samples use the default launch so they resemble the test browser; the rehearsal forces direct connections.

## Part 4: what proves it

- **Self-test:** 26 designed logs, 26 of 26 locally at the committed file (S1 to S20, with S4b, S8b, S17a to S17d and S19b). By case: a blocked and an allowed fetch (S1, S2); a fetch through a loopback proxy (S3); no request for the URL, and a request with another method (S4, S4b); two matching requests (S5); a log without constants (S6); the `LIVE_URL` reader (S7); the order line (S8, S8b); an unknown check result reading LNA-UNEXPECTED, never ALLOWED (S9); a refused connection (S10); a finished request with no check event (S11); the LNA net error alone (S12); a header in an event's parameters never printed (S13); the listener filter, the panel-hosts line and the page line (S14 to S16); the rehearsal judge's four conditions (S17a to S17d); resolver-event selection by host (S18); a `HEAD` whose cache lookup ended -2 (S19); a certificate job that ended -202 on a connection that was used (S19b); an unfinished request (S20).
- **Mutation (Rule 90), red sets declared before each run, anchors asserted unique and applied.** Run 1: 34 mutants, 33 as declared, 1 deviation (M20). Run 2, after the terminal-outcome rule and three new cases (S19, S19b, S20): 39 mutants applied and run, **38 as declared, 1 deviation (M20)**. M20 replaces the resolver-line filter with one that keeps every event whose own parameters name the host, whatever its source; it went red on {S13, S18} against the declared {S18}. Re-run on a scratch copy of the committed file when this doc was checked: self-test 24/26, S13 failing with "the secret reached the output" (the request's own START_JOB parameters, which carry the fixture's header, now print) and S18 failing on an extra line. A declaration miss, not an instrument defect: the declared set was not edited afterwards. The numbers are labels (the run lists every mutant that ran):

```
M0    {}                                          identity: no change
M1    {S1,S2,S3,S17a}                             resource space read from a wrong key
M2    {S1,S2,S3,S5,S8,S8b,S17a,S17d,S19,S19b,S20} the chain walk does not expand the dependencies it finds
M3    {S1,S17a}                                   permission requests are not collected
M4    {S12}                                       the LNA net-error name no longer blocks
M5    {S2,S3,S5,S17a,S19,S19b,S20}                allowed means exactly "allowed"
M6    {S9}                                        an unknown check result reads ALLOWED
M7    {S8,S8b}                                    the order line sorts by label name, not by file position
M8    {S7}                                        LIVE_URL regex demands single spaces
M9    {S13}                                       the event listing prints every param, not the whitelist
M10   {S6}                                        a log without constants is not refused by name
M10b  {S6}                                        a log without the phase constants is accepted
M11   {S4b}                                       requests are matched without their method
M12   {S10}                                       a missing check event outranks a net error
M13   {S2}                                        an ALLOWED request also prints the detail block
M14   {S14}                                       the listener filter loses its end anchor
M15   {S16}                                       the page line drops the allowance
M16   {S17c}                                      the rehearsal judge stops checking the client space
M17   {S17a}                                      the rehearsal judge expects BLOCKED-LNA in both directions
M18   {S1}                                        the addresses Chrome tried are not collected
M19   {S1}                                        transport_info leaves the printed whitelist
M20   declared {S18}, observed {S13,S18}          resolver lines keep only the events that name the host  <- DEVIATES
M21   {S4,S4b}                                    the count of the host's other requests is always 0
M22   {S7}                                        LIVE_URL is no longer checked to be a URL
M23   TIMEOUT                                     the chain walk forgets what it has visited (a cycle never ends)
M26   {S1,S3}                                     the transport prints the whole info string, not its type
M31   {S1}                                        the check events leave the detail listing
M32   {S17b}                                       the rehearsal judge accepts a blocked override whose page fetch succeeded
M33   {S17b}                                       the rehearsal judge stops checking the control's page status
M34   {S17d}                                       the rehearsal judge stops checking where Chrome connected
M35   {S17d}                                       the rehearsal judge reads a log with no request as if it had a chain
M36   {S15}                                        the panel-hosts line never warns
M37   {S16}                                        the page line has no branch for a throw
M38   {S19,S19b}                                   the request's error is the first non-zero net_error anywhere in its chain (the old rule)
M39   {S20}                                        an unfinished request prints net_error=0
M40   {S1,S2,S10,S19,S19b}                         a request whose REQUEST_ALIVE ended is never marked finished
M41   {S1,S10,S12}                                 the net error name is never looked up in the log's constants
M42   {S1,S10,S12}                                 the request's error is read from a wrong key of the end event
M43   {S20}                                        REQUEST_ALIVE's begin counts as its end
```

  Every row except M20 observed exactly the declared set. The harness is not committed (it needs this session's scratch tree and a Playwright shim); this table is the record.
- **Rehearsal:** `rehearsal: PASS (override read BLOCKED-LNA with resource=loopback, control read ALLOWED)` with no proxy variable set, with `http_proxy` set, and with `http_proxy` and `https_proxy` set (after the `--proxy-server=direct://` fix). Real `@playwright/test` 1.63.0 in a scratch install: self-test 26/26, rehearsal PASS, exit 0.
- **Guards:** Rule 99 ratchet with the pre-push invocation, exit 0 (1181 files across two roots); its positive control, an injected `|| ''` in a scratch copy, was flagged. `node scripts/check-no-bdl.mjs`: PASS, 0 hits in 6526 tracked files; the script names neither the provider nor a key. `check-workflow-dup-keys.mjs`: no duplicate keys in 154 workflow files (it does not validate expressions); the YAML parses to the 12 steps with the flags above; no actionlint is installed here, so none was run.

## Part 5: the first run on a runner (read 2026-12-21, about 22:20Z)

- **Run:** Smoke Test + Live Verify 50909335673 (push, head `2145e6e1`, created 22:00:15Z), concluded `success`, every job success. Playwright job 157153335396: **AWS us-west-2** (header: `Region: us-west-2`, `Cloud: AWS`; the four failing jobs ran in region westus2, and the headers of the two westus2 jobs read here, failing job 153020806588 and passing job 157017139246, say `Cloud: Azure`; the other two failing jobs' headers were not read), image ubuntu-26.04 20261214.36.1, started 22:06:11Z, Node v22.24.0, `@playwright/test` 1.66.1, Chrome 161.0.8219.4. 37 passed (52.1 s); F10 passed in 2.2 s. **This job did not have the F10 failure and ran on a different cloud and region from the four that did, so it shows that the probe works on a runner, not what a westus2 runner does.**
- **Before step** (22:07:52.9 to 22:07:55.6Z, 2.7 s): `self-test: 26/26`, `rehearsal: PASS`, `proof: self-test=26/26 rehearsal=PASS`. The REHEARSE override read `BLOCKED-LNA resource=loopback client=public result=lna-permission-required permission=denied net_error=-385 ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS` with `connect=127.0.0.1`; the control read `ALLOWED resource=loopback client=loopback result=allowed-no-less-public`. `document: https://jubilant-bassoon.jeffunglesbee.workers.dev (LIVE_URL in field_browser.test.js)`; `panel source src/legacy/field.js names https://api.github.com/ in 1 place(s) and https://raw.githubusercontent.com/ in 2 place(s)`; `listeners on :80/:443: none` (in both steps). Six live verdicts, all `ALLOWED resource=public client=public result=allowed-no-less-public permission=none net_error=0 transport=kDirect overrides=none`: `api.github.com GET` with `connect=20.29.134.17:443` and `tried=20.29.134.17:443` in all three samples; `raw.githubusercontent.com HEAD` with `connect` in 185.199.108.133 to 185.199.111.133 on :443. The page's fetch of the rate-limit URL answered 200 after 47 to 49 ms with `limit=60 remaining=41`.
- **After step** (22:08:48.3 to 22:08:50.2Z, 1.9 s): `proof: self-test=not run rehearsal=not run`, six verdicts, all ALLOWED, the page's fetch 200 after 49 to 50 ms with `remaining=39`.
- **Totals:** 12 of 12 live verdicts ALLOWED; cost about 2.7 s plus 1.9 s per Playwright job; the step does not change the job's conclusion (`continue-on-error`).
- **Other workflows on `2145e6e1`:** Desktop Chrome Viewport Audit 50909335615 success; Desktop Safari Viewport Audit 50909335748 `failure`, which is not this work (Part 9).

## Part 6: the armed 12-26 read, amended (trigger `trig_01BBxY7sVZNA6zpkveL1N6cS`, `updated_at` 2026-12-21T22:19:59Z)

- **What changed.** The name now says "resolver and browser-probe lines". The prompt carries a reader (`read-new-runs.sh` v2, 110 lines, sha256 `b938fe64a75c6e984cd7889795dde919f435e51db5b19909b8cde257bfa3661b`) that the future session writes from a quoted heredoc, hashes, and runs in `--control` mode before reading anything. The census row now carries `run attempt job conclusion started region image f10-loopback-lines resolver-lines probe-steps proof allowed blocked other`; a hit is a job with the F10 loopback error **or** a probe BLOCKED-LNA verdict; a hit prints its resolver block, the probe's proof lines and the probe's live blocks. The judge has the reading guide of part 19 (a blocked verdict whose `connect=` is in 127.0.0.0/8 or ::1 supports (i); one whose `connect=` is public supports (ii), with `tried=`, `transport=` and `overrides=` quoted; all verdicts ALLOWED in a failing job means "not the runner's lookup path at the probe's times, specific to the test browser or to timing", nothing wider). The record is part N, N = 1 + the highest part in the CC-CMD (20 now). The since-time stays 2026-12-21T18:27:00Z, so jobs from before the probe print `probe-steps 0`.
- **Tested before it was stored.** (a) Control mode, 7 checks, all OK on real logs: job 153020806588 prints 8 loopback lines; job 157153335396 reads 2 probe steps, proof `self-test=26/26_rehearsal=PASS`, 12 allowed, 0 blocked, 0 other; its REHEARSE line that says BLOCKED-LNA is present and not counted as a live verdict; a copy of that log with one verdict flipped to BLOCKED-LNA reads 11 and 1 and prints that line once in the hit block; the probe's own console line for `https://api.github.com/rate_limit` and a non-loopback fetch error on the runs URL are not counted as F10's (job 153020806588 itself holds one non-loopback error on a `repos/` URL, which is why the loopback anchor matters: 9 lines without it, 8 with it). (b) Mutation, red sets declared in the harness header before its first run: **15 of 15 caught as declared, 0 deviations, 0 not applied**:

```
C1 [control] {probe console}                      F10PAT loses its repos/ anchor
C2 [control] {flipped fixture, probe parse}       BLOCKED-LNA counted on any line, not only live VERDICT lines
C3 [control] {flipped fixture, probe parse}       ALLOWED counted only at sample 1/3
C4 [control] {flipped fixture, probe parse}       probe steps counted only for label=before
C5 [control] {hit block}                          hit block keeps 3 lines of the live block
C6 [control] {hit block}                          hit block looks for format=2
C7 [control] {f10 detection, other cors}          F10PAT loses its loopback anchor
C8 [control] {flipped fixture, probe parse}       resolver lines counted on any api.github.com line
M1 [main]    {E7}                                 hit selection drops the probe's BLOCKED-LNA jobs
M2 [main]    {E3, E4}                             the census counts skipped jobs as jobs that ran
M3 [main]    {E2, E3, E4}                         only attempt 1 of each run is read
M4 [main]    {E9}                                 the listing stops after page 1
M5 [main]    {E2, E3, E4}                         the log-unavailable branch removed
M6 [main]    {E4}                                 the probe-lines count reads the resolver column
M8 [main]    {E2}                                 the skipped branch removed
```

  The main path ran against a fake `gh` serving real logs and fixtures (6 runs, 7 attempt rows: success, failure, skipped, no Playwright job, log unavailable, a second attempt; plus a 103-run paging fixture), with every expected row and count recomputed in node from the fixture logs (a second implementation of the counts, by the same author). (c) The real API, twice: from 2026-12-21T22:00:00Z it listed 1 run and printed the proof job's row as expected (`us-west-2`, `20261214.36.1`, loopback 0, resolver lines 2, probe steps 2, proof `self-test=26/26_rehearsal=PASS`, 12 allowed, 0 blocked, 0 other, started 22:06:11Z, which also proves the jobs call's `started_at` field); from 2026-12-21T18:27:00Z it listed 5 runs, 4 Playwright jobs that ran, 1 skipped, loopback 0, probe lines in 1 of 4, 12 allowed, 0 blocked, 0 other. (d) The stored text: the script decoded from the server's read-back of the prompt has the same sha256 as the tested file.
- **Not covered (Rule 91):** no real hit job exists yet, so the hit-block printing is proved on a flipped fixture, not on a real failure; the `created` filter of the listing was exercised only by the two real-API reads; the fake `gh` cannot test a jq expression (the real-API reads did); the future session's `gh` authentication is assumed, and so is the retention of the two control jobs' logs: control mode fetches jobs 153020806588 and 157153335396 from the API when it runs (both fetched on 2026-12-21 when the controls were run; 5 days later is assumed, and a missing log makes the control fail, which stops the read before any census); the reader and the harness are not committed (the prompt carries the reader; this table is the record of the harness).

## Part 7: STAGED (Rule 74): the cause of the loopback classification, and any fix

- **What is staged:** why those VMs classify a request to `api.github.com` as loopback: (i) Chrome connected to a loopback address; (ii) Chrome connected to a public address and classified it differently. A BLOCKED-LNA verdict's `connect=` and `tried=` tell them apart.
- **Blocked by:** no job with the condition has run the probe. The one job that ran it (AWS us-west-2) had 12 of 12 verdicts ALLOWED. The condition occurred in 4 of 103 jobs that ran (about one job in 26); how soon the next one arrives is not predicted here.
- **Unblocked when:** a Playwright job's log carries the F10 loopback error together with probe lines, or the probe itself reads BLOCKED-LNA. The armed read fires at 2026-12-26T04:41Z and records whichever it finds, including the null result with its denominators.
- **Verify:** `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -n 'VERDICT'` and the same with `grep -n -A12 'api.github.com ->'`. The `proof:` line must read `self-test=26/26 rehearsal=PASS`, or the job's probe lines are not trusted. A `BLOCKED-LNA` line with `resource=loopback` and `connect=` beginning `127.` or `::1` supports (i); with a public `connect=` it supports (ii). All verdicts ALLOWED in a job whose F10 failed says only that the runner's lookup path was not blocked at the probe's times.
- **The probe's limits:** it does not observe the browser that runs the tests, and a request made later, in a different browser state, can differ.
- **Removal:** the two steps cost about 2.7 s and 1.9 s per Playwright job and 119 and 45 log lines (counted between step group headers in job 157153335396, each step's echoed command included). Remove them when the cause is established and F10 is fixed, or when the owner says so.
- **Held for the owner (not done):** option 2 (a hermetic F10 plus a separate non-blocking reach probe), option 3 (stop the debug panel's GitHub fetch at open), option 4 (pin Playwright: `npm ci` with a chosen lock version, so the runner's Chrome stops floating; the probe now prints the version it got), option 5 (a precondition judge for F10). Each changes what a blocking test asserts or what the page does. A dispatch-only matrix of runners was not run.

## Part 8: errors found and fixed, matter-of-fact

1. **The first reading rule misread healthy requests.** "The first non-zero net error in the request's chain" read every healthy `HEAD` as OTHER-ERROR (the benign -2) and a certificate job's -202 on a used connection as an error. Found only by running the live path on real Chrome; fixed with the `REQUEST_ALIVE`-end rule and an `unfinished` word; fixtures S10 and S18 were reshaped to the real shapes; S19, S19b and S20 were added (26 cases).
2. **The rehearsal's proxy flag was ignored.** `--no-proxy-server` did nothing in this headless shell when `https_proxy` was set, so the rehearsal read the request as proxied and failed. Fixed with `--proxy-server=direct://`; PASS under all three proxy conditions.
3. **M20's declaration was wrong, not the instrument** (Part 4).
4. **My first ratchet run had no root arguments;** it printed usage and the `exit=0` came from `tail`. Re-run with the pre-push invocation: exit 0.
5. **The reader's placeholder rows had 15 columns where real rows have 14,** so the rows for skipped, no-Playwright-job and log-unavailable attempts did not line up with the real rows' columns. Found by counting fields; fixed in the three placeholder lines before the end-to-end test and the mutation harness relied on them.
6. **A wrong statement of mine in this session's transcript.** After the first end-to-end run of the reader's main path I wrote that its output matched "every number I declared before running". No numbers had been written down before that run. Remedy: the main-path expectations were recomputed in node from the fixture logs (checks E1 to E9 of the harness), and the 15 mutants' red sets were declared in the harness header before its first run.
7. **A claim of mine about this repo's workflows, found while checking this doc.** I had noted that a docs-only push does not run Smoke here. `smoke-and-verify.yml` ignores only `outbox/field-data-*.json` and `scripts/sport-meta.json` on push, so the records push starts a full Smoke run; the lab's workflow is the one that ignores `docs/**`, `outbox/**` and `**/*.md`. That run is read after the push.

## Part 9: also read, and not caused by this work

Desktop Safari Viewport Audit run 50909335748 (push, head `2145e6e1`, created 22:00:15Z) concluded `failure`: both legs, D1 (job 157149684511) and D3 (job 157149685445), ended `cancelled` at 22:15:16Z, 15 min 01 s after creation, with the annotation `The job was not acquired by Runner of type hosted even after multiple attempts`. The `summary` job (157159352316) concluded `success` and named both: `legs listed by the jobs API: 2; asserted: 0; not run: 2`. The commit changed `smoke-and-verify.yml` and one script, neither of which the audit reads. Recorded as the addendum of 2026-12-21, about 22:30Z, in `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` (the day's third lost-leg run: 3 of the 4 audit runs created from 15:52Z on 2026-12-21, and 3 of the 10 created since 2026-12-18); Task 3 there stays the owner's.

## Not changed

F10's assertions, `field_browser.test.js`, `playwright.config.js`, the test step, the surface step and the job's outputs; `scripts/print-resolver-answers.sh` and its two steps; the page and `sw.js`; `drive-upload-outbox.yml`; the Safari audit workflow and its timeout; the earlier session docs of the day; the other armed tasks; every item on HANDOFF's held list.
