# CC session 2026-12-04: Layers 1, 2 and 3 of "Smoke Test + Live Verify" run, say what they ran, and are shown able to fail

Date 2026-12-03 21:25Z to 2026-12-04 (UTC times below). Branch `main` throughout. Smoke **1156 passed** at the start, **1185 passed, 0 failed** at the end (the pre-commit hook's run at `d0ca528a`); the 29 added assertions are A754 (`1aefa8dc`, 13), A755 (`b3ae3286`, 11) and A756 (`d0ca528a`, 5). `SW_VERSION` 2026-12-03g -> h (`1aefa8dc`) -> 2026-12-04a (`b3ae3286`) -> **2026-12-04b** (`d0ca528a`), index.html and sw.js together each time (re-read equal at the end, below). Companion pointers: the CC-CMD `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, what the first runs of the new tests found `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md`, the scope of the second dormant suite `docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md`, and in `field-relay-nba` the cache-key fix (`docs/CC-CMD-2026-12-04-relayfetch-cache-key.md`, session doc `outbox/cc-session-2026-12-04-relayfetch-cache-key.md`), the dead `relayFetchAwaited` (`docs/CC-CMD-2026-12-04-relayfetch-awaited-dead-code.md`), the Datamuse block (`docs/CC-CMD-2026-12-03-datamuse-blocks-the-worker-egress.md`) and the Courier hop (`docs/CC-CMD-2026-12-03-courier-layer2-hop-1042.md`). The first three commits of this workstream (`3825450c`, `614c5e8c`, `93e38f96`) are in `outbox/cc-session-2026-12-03-safari-audit.md`.

## Result

| layer | before | now |
|---|---|---|
| 1, `viewport_smoke.js` | 38 of 50 failed to launch a browser, 12 did not run, zero assertions ran, step green (`continue-on-error`) | 42 tests run: 41 pass, L2-02 is an expected failure (`test.fail`, the layout call is the owner's, Rule 9). Nine of the 17 `BASE_URL` tests run here; the other eight run in Layer 3 |
| 2, `layer2_review.js` | printed `ERROR` four times and `complete: 0 pass, 0 fail` under a green check | prints the cause (`Proxy 404: error code: 1042`) and, when no review ran, says `did not run: N of N`. The cause is the Courier-to-proxy hop and is the owner's |
| 3, `field_browser.test.js` | 21 tests: 6 failed, 3 skipped, 12 passed; the summary step saw none of them | 35 tests, 31 pass, 4 skip, 0 failed, 0 flaky on the deployed `d0ca528a` (run 47315714674). `bab4b5a5` deleted test S03 with the two OpenF1 table entries it pinned, and the run on it (47318025562, job 144993235389) reads `30 pass · 0 fail · 4 skip · 0 flaky`, equal to Playwright's own totals, with no line of the job log naming openf1 (30 and 0 were declared before the read). Every non-2xx response is named by URL and checked against a dated table; the stale tests assert what the page renders; the windows F02, F03, F04 and F10 wait are printed and pinned |
| `tests/viewport-all.spec.js` (a suite, not a layer; nothing runs it) | 186 tests, two cancelled runs in its life, never to completion | read in full on runners: 164 pass and 22 fail (run 47298183217), 172 / 13 / 1 flaky (run 47303446515), **184 pass, 2 fail, 0 flaky** (run 47309068468). The 2 are `#10` at L2, no two-column grid: the layout is the owner's (Rule 9) |
| the instruments | none had been shown to fail | each carries a mutation table in `outbox/` (counts in the section after the commits). F02, F03, F04, F05, F06, F10 and F14 are shown red on the deployed page: 12 of 12 mutants as declared, run 47290760786. The eight live viewport tests of Layer 3 are shown red by thirteen mutants (V1 to V13, all as declared, run 47324964316), in a run whose own verdict is `failure`: the NHL leaders 403s made F03 red in its control, so the line reads `coverage: 22 of 25 mutants as declared (3 not judged, 0 not applied)` |

Four defects the new tests exposed were fixed: the boot started `fetchSchedule` twice (`1aefa8dc`), an intermittent `/fd/matches` `net::ERR_FAILED` traced to the relay's cache key (relay `9fc814e6`, deployed run 47278096618), `fetchPrerenderedJournalism` read the relay's documented empty answer as a field error (`b3ae3286`, F04), and the F1 live engine sent a request that the vendor refuses in every live window (`d0ca528a`, dormant, F02/F03/F10). Test-side defects of `viewport-all.spec.js` were fixed too (touch contexts, a schedule wait, one stale expectation, the `#1` instrument). Two defects were filed and are the owner's: `/datamuse/words` answers 502 on every call, and the Courier-to-proxy hop. The page probe at the colo where the `/fd/matches` failure was first seen was read: DC3 PASS at IAD (run 47294613974); the mechanism of the old failure is not measured. One new finding is recorded and not fixed: WebKit raised `Old view transition aborted by new view transition.` as an unhandled rejection in one `#1` run (Section 8 of the adjacent-defects CC-CMD).

## HEAD progression (the commits of this workstream after the Safari audit's)

| time (Z) | commit | what |
|---|---|---|
| 12-03 21:25 | `7658cc2e` | Layer 2 prints why a screenshot review ended ERROR, UNKNOWN or SKIP |
| 12-03 21:46 | `07f0319d` | docs: the CC-CMD records the verified Layer 1 launch, Layer 3's counts, Layer 2's cause |
| 12-03 22:12 | `309deb46` | docs: claims about Layer 2's history and the audit's Chrome scoped to what was read |
| 12-03 23:35 | `495696e4` | `layer-suites-probe.yml`: the runner probes that decide how Layers 1 and 3 are rewritten |
| 12-04 00:15 | `479546a7` | Layer 1: nine of the 17 `BASE_URL` tests run locally; L2 layout filed under Rule 9 |
| 12-04 00:16 | `7501d5ae` | mutation proof for those nine: 15 of 15 runs as declared |
| 12-04 00:18 | `e011af80` | the DOM probe records why a click was refused |
| 12-04 00:35 | `db890bbf` | Rule 99 ratchet red on the Layer 1 tooling, fixed by code (the guards it added are mutation-proven) |
| 12-04 00:46 to 01:34 | `5da6d03e`, `1edc6bdd`, `cf3a8cf1`, `41e729f2`, `9f8552a1`, `698f8fd7`, `f14c1925`, `81a308f3` | the live probe records what a non-2xx says, traces `/fd/` requests, and probe D asks OpenF1, GitHub, the MLS API and the relay's `/fd/matches` directly (a 429 is not an answer; paced) |
| 12-04 01:41 | `7e294642` | the probe workflow lands its artifacts or fails (run 47243030377 passed with the artifacts lost) |
| 12-04 02:03 | `5d657b87` | docs: what the per-URL attribution found, filed on the CC-CMDs that cover the code |
| 12-04 02:03 | `946d1193` | Layer 3: names every non-2xx by URL, asserts what the page renders, prints its window; the eight live viewport tests |
| 12-04 03:30 | `68f2cbeb` | CDP capture of a page's requests (`scripts/layer3-cdp-capture.mjs`) |
| 12-04 03:31 | `1aefa8dc` | **the boot starts one schedule run, not two** (A754; `SW_VERSION` h; Deploy gate run 47260037665) |
| 12-04 03:39 | `d5b9ce51` | F03's OpenF1 429 is a table entry, the vendor's limit quoted, the cause marked unmeasured |
| 12-04 03:40 | `41a63707`, `c4adf12b` | the live probe records what Chromium says about every `/fd/` request; the probe workflow runs the capture's self-test |
| 12-04 04:03 | `b3c4cca2`, `71b30fb6` | `openf1-live-measure`: five anonymous questions, 17 scheduled samples over the Abu Dhabi weekend, each classified by the clock it ran on |
| 12-04 06:14 | `5962c368` | Layer 2 says when its reviews did not run |
| 12-04 06:21 | `56903f6a` | the probe takes a `reps` input, so a runner can load F02 five times |
| 12-04 06:25, 06:48 | `f009c822`, `66420f47` | the assertion DC3 of the relay's cache-key CC-CMD stands on, and its C4 floor (first reading kept) |
| 12-04 06:37, 07:02, 07:37 | `090b26fd`, `0befa1cc`, `040157e3` | the Layer 3 mutation harness: built, made to keep why a test is red, and rebuilt to apply each mutant as one init script on the deployed page |
| 12-04 07:51 | `123121c8` | S04 and S04b pin that F02, F03, F04 and F10 print the window they waited |
| 12-04 08:19 | `e672af94` | docs: the boot fix's live effect and the `/fd/matches` investigation through DC3, read at IAD (run 47294613974) |
| 12-04 08:20 | `fb9133e9` | docs: pointer on the 07-12 cliche-freshness CC-CMD: its TASK 1 premise does not hold at HEAD, and TASK 2 cannot measure until the relay route answers |
| 12-04 08:21 | `705b1fd4` | **Layer 3's summary step walks nested suites, classifies by each test's own status and checks its counts against Playwright's**; CI lists every test |
| 12-04 08:30 | `7c46e47b` | `viewport-all-probe.yml`: the whole suite on a runner, per test and per browser, report committed |
| 12-04 08:39 | `b83aa114` | the push-lands gate recognises the byte-for-byte landing check and ignores comments (run 47298178632 had failed on it) |
| 12-04 08:46 | `d4d2cc8a` | the probe installs with `--ignore-scripts` and takes a `grep` input (run 47298183217 had lost its commit step to the developer's pre-commit hook) |
| 12-04 08:56 | `fd4045e9` | docs: the CC-CMD for `tests/viewport-all.spec.js`, the probe's read-back, a pointer from the L2 proposal |
| 12-04 08:57 | `735f298b` | `viewport-all`: the touch tiers get `hasTouch` (18 of the 22 failures of run 47298183217) |
| 12-04 09:01 | `a37b44be` | `viewport-all`: a bounded, measured wait for the relay's schedule; each test records what it saw |
| 12-04 09:06 | `a72e8e97` | `viewport-all`: `#17` expects `--cols` 2 at D1 and 3 at D3 and names a missing list and an unset value apart |
| 12-04 09:35 | `24df4c45` | the viewport-smoke Summary step no longer says Layer 2 is "not yet built" |
| 12-04 09:35 | `e0a64124` | docs: `fieldTodayIso` reads hour "24" on Node 20 (V8 11.3), recorded in Section 6 |
| 12-04 09:35 | `6a0cfcc4`, `5b6b5fe6`, `56c2d51e` | the two engine probes (page error semantics; the Eastern hour string) and the workflow that runs them |
| 12-04 09:35 | `060e033a` | `viewport-tests.yml` timeout 10 -> 25 minutes (the same 186 tests took 11m03s on a runner) |
| 12-04 09:42 | `54ea6611` | `viewport-all` `#1` reads what the page sees of an uncaught error, not Playwright's `pageerror` |
| 12-04 09:54 | `ccc69317` | the recorder mutation harness no longer adds a Rule 99 site (`54ea6611` had turned the static job red) |
| 12-04 10:10 | `b3ae3286` | **`fetchPrerenderedJournalism` takes the relay's empty answer as "no brief now"** (A755; `SW_VERSION` 2026-12-04a; Deploy gate run 47313566753); relay `2b9fd65a` documents the route in CONTRACTS.md |
| 12-04 10:24 | `d0ca528a` | **the F1 live engine is dormant** (`OPENF1_ENGINE_ENABLED = false`; A756; `SW_VERSION` 2026-12-04b; Deploy gate run 47315714666) |
| 12-04 10:39 | `6d20a218`, `bab4b5a5` | docs: the OpenF1 measurement and decision in the adjacent-defects CC-CMD; the two OpenF1 table entries, test S03 and the `ADJACENT` constant deleted (hashes after the rebase of `9e829211` and `6642cc26`) |
| 12-04 11:24 | `6d6a5981` | the Layer 3 mutation harness covers the eight live viewport tests (V1 to V13), with its model-page rig and the engine proof that show its instruments can fail; the workflow's timeout is 45 minutes |
| after 10:45 | the commit that holds this document | session doc, HANDOFF entry, CC-CMD updates |
| after 11:35 | the docs commits that follow it | run 47324964316's result in the masked-reds CC-CMD and here, and Section 7 of the adjacent-defects CC-CMD (found by that run's control) |

Runner-committed artifacts (bot commits `da064f0d`, `ce77a952`, `e85440ab`, `17b181c3`, `72f7f631` and the probe commits before them) carry the evidence the rows above cite; they are not rows of their own.

## What each instrument was shown to do (Rule 90; counts are the files' own coverage lines)

| instrument | result file in `outbox/` | coverage |
|---|---|---|
| Layer 1, the nine tests | `layer1-css-mutation-2026-12-03.log` | 15 of 15 runs (14 mutants, 1 control); anchors unique and applied 17 of 17 |
| Layer 2 closing line | `layer2-closing-line-mutation-result-2026-12-04.txt` | 12 of 12 mutants matched their declared failing set; 23 of 23 assertions turned red by at least one mutant |
| Layer 3 mutation engine | `layer3-mutation-engine-proof-result-2026-12-04.txt` | 23 of 23 engine mutants failed exactly the declared checks; 25 of 29 self-test checks seen failing, the other four named in the file as guarding shape, not an engine function |
| Layer 3 tests on the deployed page | `layer3-mutation-result-2026-12-04-47290760786-1.txt` | 12 of 12 mutants as declared (0 not judged, 0 not applied); F02 F03 F04 F05 F06 F10 F14 each red under at least one |
| observation windows (S04, S04b) | `layer3-window-print-mutation-result-2026-12-04.txt` | 15 of 15 runs (14 mutants, 1 control); one equivalent mutant survives by design |
| CDP capture | `layer3-cdp-capture-mutation-result-2026-12-04.txt`, `-local-mutants-`, `layer3-cdp-probe-wiring-mutants-` | 52 of 52, 8 of 8, 9 of 9 runs as declared |
| OpenF1 429 table entry | `openf1-429-entry-mutation-result-2026-12-04.txt` | 9 of 9 runs (8 mutants, 1 control). The entry, S03 and this table are deleted in `bab4b5a5`; the file stays as the record and is not run again |
| OpenF1 live measurement | `openf1-live-measure-mutation-result-2026-12-04.txt`, `-workflow-proof-` | 24 of 24 and 26 of 26 runs as declared |
| `reps` input | `layer-suites-probe-reps-proof-result-2026-12-04.txt` | 6 of 6 mutants as declared |
| DC3 assertion | `relay-cache-key-dc3-assert-mutation-rev2-result-2026-12-04.txt` | 16 of 16 as declared; each of C1 to C6 failed by at least one scenario |
| boot fix | `boot-one-run-proof-result-2026-12-04.txt`, `boot-one-run-mutation-result-2026-12-04.txt` | 27 loads of bundled pages (9 of 9 old runs twice, 18 of 18 fixed runs once); 13 of 13 runs (12 mutants, 1 control) |
| summary step | `layer3-summary-step-mutation-result-2026-12-04.txt` (first run kept beside it) | 23 baseline assertions hold; 18 of 18 mutants (16 of the step, 2 of the config) turn exactly their declared set red; every assertion red under at least one. Shown on a runner in both directions (next section) |
| push-lands gate | `push-lands-gate-proof-2026-12-04.txt` | 7 new self-test cases, 3 red on the unchanged gate as declared, 19 of 19 after; the gate's mutation harness 12 of 12 caught on its first run; a scratch copy with one byte-for-byte check removed and its comment kept is flagged by the new gate and missed by the old one; real tree 103 guarded, 0 unguarded |
| `viewport-all` read-back | `viewport-all-probe-readback-result-2026-12-04.txt` | 11 assertions hold over a real Playwright report; 11 of 11 mutants (8 of the script, 3 of the workflow text) turned exactly their declared set red on the first run |
| `hasTouch`, the schedule wait, `#17` | the three commit messages (`735f298b`, `a37b44be`, `a72e8e97`) | local proofs on sandbox Chromium against a synthetic page, the real spec text with only its URL rewritten (rewrite asserted unique and applied), expectations declared first. They do not show the real page or WebKit: runs 47303446515 and 47309068468 read those |
| `viewport-all` `#1` recorder | `viewport-all-recorder-mutation-result-2026-12-04.txt` | 28 of 28 cells as declared, 7 of 7 variants, anchors unique and applied 12 of 12. Chromium only |
| engine probes | `engine-pageerror-probe-mutation-result-2026-12-04.txt`, `engine-hour-string-probe-mutation-result-2026-12-04.txt` | 7 of 7 as declared in each; the second one's first run (6 of 7) is kept as `engine-hour-string-probe-mutation-firstrun-2026-12-04.txt` |
| F04 fix | `journalism-null-brief-mutation-result-2026-12-04.txt` | smoke A755 runs the real function over 10 designed cases; 14 of 14 as declared, anchors 13 of 13; the control and every other assertion of smoke.js unchanged |
| OpenF1 dormant flag | `openf1-dormant-mutation-result-2026-12-04.txt`, `openf1-dormant-proof-result-2026-12-04.txt` | smoke A756; control and 9 mutants, 10 of 10 as declared, anchors 9 of 9. Browser proof 4 of 4: one OpenF1 request per load on the page built from `b3ae3286`, none on the working tree's, the ready sentinel reached in 6 of 6 loads |
| Layer 3's eight live viewport tests (P3-01, P3-02, P3-04, L1-02, L2-01, L2-03, L2-04, T2-03) | `layer3-mutation-result-2026-12-04-47324964316-1.txt` and `.json`; the rig: `layer3-viewport-mutants-rig-result-2026-12-04.txt` and three `-sabotage-` files; the engine proof: `layer3-mutation-engine-proof-rev4-firstrun-2026-12-04.txt` | the run: V1 to V13 all as declared, every one of the eight red under at least one; its closing line `coverage: 22 of 25 mutants as declared (3 not judged, 0 not applied)`, verdict `failure` because F03 was red in the control (Section 7 of the adjacent-defects CC-CMD). The rig: 15 of 15 variants as declared, red under 3 of 3 sabotages. The engine proof: 63 of 63 engine mutants, 45 of 45 self-test checks seen failing |

## Verified end to end

Each line says where and when it was read; none is inferred from the table above.

- **Layer 3 on the deployed page after the OpenF1 flag.** Run 47315714674, job 144985166155 (started 10:30Z, browser tests 10:32Z): `31 pass · 0 fail · 4 skip · 0 flaky`; F02 printed 10 of 10 server errors accounted for; F03 and F10 printed no `known non-2xx: openf1-` line. The same run: Layer 1 (job 144983964358) and the static and live smoke jobs success; both Desktop audits (runs 47315714663 and 47315714760) success.
- **The summary step, in both directions, on a runner.** Red: run 47313566949, job 144977601922: `29 pass · 2 fail · 4 skip · 0 flaky; Playwright's own totals 29 expected · 2 unexpected · 4 skipped · 0 flaky`, then `Process completed with exit code 1` (F02 and F03 red inside Practice 1's vendor window). Green: run 47315714674, `31 pass · 0 fail · 4 skip · 0 flaky`, equal to Playwright's own totals.
- **The boot starts one schedule run.** After the `1aefa8dc` deploy (run 47260037665), runs 47261068445, 47282563607 and 47283805542: one `/v1/sessions` request per load in 39 of 39 loads, one `/fd/matches` request in 13 of 13 f02 loads, one in 20 of 21 DOM cases (the 21st recorded none, cause not shown). Method and counts are in Section 1 of the adjacent-defects CC-CMD.
- **The `/fd/matches` cache key.** Relay `9fc814e6`, deployed run 47278096618: DC1 PASS at IAD, SEA, LAX and MSP, DC2 PASS, DC3 PASS at IAD (run 47294613974). Details in the relay's session doc `outbox/cc-session-2026-12-04-relayfetch-cache-key.md`.
- **F04.** The fix deployed with `b3ae3286` (Deploy gate run 47313566753); F04 passed in run 47315714674. That run read a brief that existed, so the empty-answer path is not shown live (below).
- **`viewport-all.spec.js`.** Run 47309068468 (`54ea6611`): 186 tests, 184 pass, 2 fail (`#10` at L2, both browsers), 0 flaky; `#1` passes at 22 of 22. Run 47309072258 (Viewport Tests, same commit, the retry configuration): 183 pass, 2 fail (the same two), 1 flaky: `[webkit]` P1 `#1`, whose first attempt recorded a real unhandled rejection (below).
- **Layer 2.** Prints its cause and `did not run: N of N` (run 47299414431, job 144928719298: `Layer 2 did not run: 4 of 4 reviews errored (Courier OIDC)`, with the Summary step's contradicting line fixed in `24df4c45`). It still cannot run: the Courier hop is the owner's.

## Not shown (each with what blocks it and the command that settles it, Rule 74)

| not shown | blocked by | settled by |
|---|---|---|
| The deployed dormant page INSIDE a vendor running phase | the clock: Practice 2 runs 13:00Z to 14:00Z on 2026-12-04 | dispatch `layer-suites-probe.yml` with `reps` 3 at about 13:10Z; read the committed `outbox/layer3-attribution-probe-<date>-<run>-1.json`; require 0 rows for `api.openf1.org` and `loadsSeen` equal to `loadsTotal` on every row (Task 1(b), adjacent-defects CC-CMD). A reminder is scheduled for 13:10Z |
| The vendor's lead-in and lead-out answers | a sample has to run in those minutes | `node scripts/openf1-live-measure.mjs --summarize` after the samples land (12:37Z lead-in and 14:07Z lead-out are among the 17 entries) |
| Why no scheduled sample of `openf1-live-measure.yml` has run | not diagnosed: at 10:44Z the workflow's run list held two runs, both `workflow_dispatch` (47263799947, 47315958102); the cron entries of 08:52Z, 09:07Z, 09:52Z and 10:37Z had passed; other workflows' schedule events do fire in this repo (for example Deploy Drift Detector, run 47303261656 at 09:05Z) | `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/openf1-live-measure.yml/runs` after the 12:37Z and 13:22Z entries |
| F04's fix under the null answer on the deployed page | the null answer exists only from the 04:00 ET rollover until the first live-hours write (about 09:00Z to 10:00Z) | at 09:30Z on 2026-12-05: `probe_relay_route /journalism/tonight` reads `{"brief":null,"generatedAt":null}`, and a Layer 3 run in the same minutes passes F04 |
| What body F04 received in run 47308003821 | the test does not record it; evidence is the error text, the 09:52Z route probe and a reading of the source | not recoverable; the next null window answers it |
| Why `#4` (`?wpt` modal) was flaky once in WebKit (run 47303446515) | one observation; 0 flaky in run 47309068468 | `gh api -X POST repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/viewport-all-probe.yml/dispatches -f ref=main -f 'inputs[grep]=#4'`, repeated, each report read for `#4` |
| WebKit's unhandled rejection from view transitions | frequency, real-Safari behaviour and the fix are unmeasured | Section 8 of the adjacent-defects CC-CMD and its runner probe |
| The mechanism of the `/fd/matches` failure under the old cache key | DC3 passed at IAD with the fix; the old failure was not reproduced on demand | a second DC3 reading at IAD from `layer-suites-probe.yml` dispatches (each artifact records its colo) |
| Why the mutation harness's first design saw ESPN and `field-claude-proxy` refuse an origin of `http://127.0.0.1` | not measured | not needed while each mutant is one init script on the deployed page |
| Why F10 saw no MLS requests; why the first DOM case of some probe runs records no `/fd/` outcome | not diagnosed | the probe's DOM variant with `reps` 5, read per case |
| Real-device behaviour of the boot change; vendor-call volume after the key change | no device or vendor dashboard here | field reports; the relay's analytics |
| Why F13 flaked once (run 47296927445, job 144921411332) | one observation | the job log's first-attempt message; not read |
| F14's mutants are injected DOM, not a change to the page's own code; F21 is a `test.fixme` | neither was shown beyond that: F14's mutants show the test can fail, F21 was not shown to run | a DOM probe case for each, read per case |
| `fieldTodayIso` on engines older than those measured, and whether the relay's `getFieldDateKey` reads hour 24 on V8 11.3 | no such engine here; the relay function was not read for it | Task 5 of Section 6 (a runner measurement, then the fix) |
| The sibling copies of the push-lands gate in `field-relay-nba` and `field-laboratory` | not read for the comment hole | list each repo's gate scripts, read the one that checks push-retry loops, and run its self-test with a comment that names the check |
| Whether anyone ran `viewport-all.spec.js` by hand | the run list shows two cancelled runs in its life | not knowable from here |
| Why the real index.html never reaches `window._fieldDataReady` in the sandbox | not diagnosed | runner probes read the deployed page instead |
| A Layer 3 mutation run that reads `25 of 25 mutants as declared` with `control red: none` | run 47324964316 read `coverage: 22 of 25 mutants as declared (3 not judged, 0 not applied)`: F03 was red in its control on the NHL leaders 403s (11 of the 12 runs in which F03 was not green name them; the twelfth is mutant D's own declared console error), so B, C and D were not judged | Section 7 of the adjacent-defects CC-CMD, Tasks 7(a) to 7(d): the vendor probe, the client's season derivation, the relay's allow-list, then `layer3-mutation.yml` dispatched again |
| The NHL playoff leaders 403 (a hard-coded season id in the client and a relay allow-list that never held the paths) | Section 7 is written (2026-12-04): measured in runs 47294613974 and 47324964316, with the relay's full history read (0 of 7,890 commits contain `stats-leaders`); Tasks 7(a) to 7(d) are not built | adjacent-defects CC-CMD Task 7; this document's Addendum records each step when it lands |

## Instrument defects found by mutation or by the first run

Each first-run file is kept in `outbox/`; none was overwritten.

| what | how it showed | where it is kept, and what was done |
|---|---|---|
| The summary step reports `success` with failing tests | `outbox/layer3-surface-step-blindspot-2026-12-03.mjs --self-test`: it walks `suites[].specs[]` only, and all 21 tests then sat inside a `describe` | the walk is recursive, classifies by each result's `status` and never by `spec.ok` (true for a skipped and for a flaky test, Playwright 1.61.1), and compares its counts with Playwright's own totals (`705b1fd4`) |
| The mutation harness's control was red on F02, F04 and F10, and the harness did not keep why | run 47284449997 | `0befa1cc` keeps each red test's reason |
| The control stayed red once the reasons were read | run 47286122151: the copy served from `http://127.0.0.1` had its calls to the API hosts blocked by the browser for CORS | `040157e3`: each mutant is one init script on the deployed page, announced by a console line; a test that passed or went red without the announcement is reported NOT APPLIED. Control green in run 47290760786. **Not shown:** why those hosts refuse that origin |
| Two engine checks threw under an edit, which ended the whole self-test with no FAIL line and hid every check after them | engine proof, revision 3, first run: E43 and E51 each declared one failing check and none failed (`layer3-mutation-engine-proof-rev3-firstrun-2026-12-04.txt`) | the wrapper records a throw as a failed check (`threw: ...`) |
| Engine-proof mismatches: E15 (first run), E19 (second run), E6 (revision 2, first run) | the `firstrun`, `secondrun` and `rev2-firstrun` files | each kept; the result file shows 23 of 23 as declared |
| The stub rig's control was red on F10, and mutant I could not turn F05 red because F05 skipped | `layer3-mutation-stub-rig-firstrun-2026-12-04.txt` (mutant D NOT JUDGED, mutant I MISMATCH) | `secondrun`: control green, 12 of 12 as declared |
| The `reps` proof aborted: its control (the unedited step) behaved differently from the declaration in S1, S2 and S8 | `layer-suites-probe-reps-proof-firstrun-2026-12-04.txt` | result file: 6 of 6 mutants as declared |
| The Layer 2 table left five assertions never red | `layer2-closing-line-mutation-firstrun-2026-12-04.txt`: 18 of 23 | two mutants added (L11, L12): 23 of 23 |
| OpenF1 measurement: mutants M7 and M8, and workflow mutant G14 (`git add --all` becomes `git add -u`), did not behave as declared | the `firstrun` files: 22 of 24 and 25 of 26 | result files: 24 of 24 and 26 of 26 |
| S04b counted five calls of the window helper where three exist | the first run of the pin | it counts only the source before the group, minus the declaration (`123121c8`) |
| The DC3 assertion's first C4 required every F02 load to show a responded `/fd/` request | run 47282563607 at LAX: 4 of 5 did (a load whose answer comes after F02's window closes has no outcome) | `66420f47` sets a floor of `max(1, min-reps - 2)` loads; the first reading is kept in `relay-cache-key-dc3-lax-first-reading-2026-12-04.txt`. The first declaration was wrong about the mechanism |
| A boot design that passed its unit assertions and its own mutation harness still ran twice in the browser (3 of 3 loads) | the browser run | discarded; `boot-single-flight-refuted-result-2026-12-04.txt` is kept; the design that shipped is `1aefa8dc` |
| The DC3 verdict for another colo reads "10 of 17 /fd/ requests were not answered at IAD" | hunt run 47293712033 (colo MSP; all six checks PASS) | the count is the requests answered at a colo other than IAD (10); the seven with no outcome are not in it. The wording is ambiguous. The script is unchanged (Rule 69): a wording fix would need its 16-mutant table re-run |
| The pre-commit hook stages `index.html` on every commit (after `sync-source.mjs`, and again after `eslint --fix`) | `scripts/pre-commit`, the two `git add` lines | a working-tree change to `index.html` would ride into an unrelated commit; commits in this session stage explicit paths. Not changed |
| `sync-source.mjs` aborts ("DIRECT EDIT DETECTED") when `index.html` carries an earlier uncommitted sync and `field.js` changes again | met in this session | check that `git diff -U0 index.html` holds only earlier `field.js` content, `git checkout -- index.html`, re-run `node scripts/sync-source.mjs`. Not changed |
| `src/index.js` in the relay reads as binary to `grep` | a count that came back 0 | use `grep -a` |
| `71b30fb6`'s message cites the script's commit as `8110e687`; on main it is `b3c4cca2` | a rebase rewrote the hash | `git log` is the authority |
| The push-lands gate counted three loops as guarded because a comment line names `git merge-base --is-ancestor`, and did not know the byte-for-byte landing check | run 47298178632 (head `7c46e47b`) failed at "Every push-retry loop verifies the push landed" | `b83aa114`: the gate's `LANDED` also recognises `git show` of `origin/main:<file>` piped to `cmp -s` (tied to `origin/main`, so a compare against HEAD does not count), and it searches the text with shell comments removed; 103 loops, 0 unguarded; the self-test total is computed |
| The probe workflow's `npm ci` ran the `prepare` script, which installed the developer's pre-commit hook on the runner; the hook's unit run failed on Node 20 and blocked the commit that carries the report | run 47298183217: the report was read but the commit step failed | `d4d2cc8a`: `--ignore-scripts`. The failing unit was `fieldTodayIso` at 00:30 EST on 2027-01-01 (hour "24" on Node 20, "00" on Node 22): recorded in Section 6 |
| `54ea6611` added a Rule 99 site (`|| []` in `walk`) in a mutation harness | the static job of smoke-and-verify red on runs 47309059917 and 47309065320, so Layers 1 and 3 were skipped on that push | `ccc69317`, by code (no baseline change, no suppression). The pre-commit hook runs smoke, field_smoke, units and lint, not the ratchet. From then on the ratchet ran before every push of a new `.js` or `.mjs`; the OpenF1 harness's quoted catch call (72 against a baseline of 70) was found that way before it was pushed |
| Playwright's WebKit driver reports a page-handled CORS refusal as `pageerror` | `viewport-all` `#1` failed at 11 of 11 WebKit viewports and at none in Chromium (run 47303446515); the engine probe measured it (run 47308016485: controls fired 6 of 6, one `pageerror` per load in 3 of 3 WebKit loads) | `54ea6611`: `#1` reads the page's own `error` and `unhandledrejection` listeners from an init script. Run 47309068468: `#1` passes at 22 of 22 |
| That `#1` recorder then recorded a real unhandled rejection | run 47309072258, job 144959472843: `[webkit]` P1 `#1` flaky; its first attempt's `window.__uncaught` held `{kind:'unhandledrejection', reason:'Old view transition aborted by new view transition.'}`, the retry passed | Section 8 of the adjacent-defects CC-CMD; not fixed here |
| The OpenF1 fix design (a picker for the session query) rested on the premise that a better query would be answered in a live window | the runner sample, run 47315958102 (anonymous, mid-session): 5 of 5 requests answered 401, past sessions included | superseded; the engine is dormant (`d0ca528a`) and the picker is not built. Recorded in Section 1 of the adjacent-defects CC-CMD |

## Decisions taken under the owner's "go with Claude's best recommendations", and what each costs

1. **Relay first when both repos change (Rule 70).** The `/journalism/tonight` section of CONTRACTS.md landed in the relay (`2b9fd65a`) before the client consumer changed (`b3ae3286`, copy replaced byte for byte, `cmp` identical). Cost: two repos, two pushes.
2. **The client takes the relay's documented empty and not-found answers as answers** (`fetchTeamRank` 404, `fetchUserState` 404, `fetchPrerenderedJournalism` empty brief), not as field errors; the relay is unchanged (Rule 60 holds: the relay documents them). Cost: a real fault that looks like the documented answer would be quiet; each guard matches the exact body.
3. **The OpenF1 engine is dormant, not repaired and not deleted** (`d0ca528a`). The vendor refuses every anonymous request in a live window, so no query fixes the page; deleting would lose consumers this session did not read (`window._openF1LiveData`, `field:lead_change`). Cost: no live F1 lead-change events until the owner decides a paid, relay-side route.
4. **Layer 2 is print-only here.** The Courier hop (Cloudflare 1042) is the owner's; the layer now says so in its closing line. Cost: it stays unable to review until that is fixed.
5. **No user-agent override and no route around Datamuse's block** (Rule 45: the terms are the owner's to read). Cost: Datamuse words stay unavailable (502 on every call).
6. **The Rule 45 classifier for ESPN-denied field errors is not built** (the Chrome audit's `#1` classification); the recommendation is recorded. Cost: the Chrome audit's `#1` cannot yet separate environment from defect for those errors.
7. **Known-defect table entries are dated, anchored, host-bare, named in a CC-CMD that contains their id, and carry a stale-detector** when a 2xx can prove them stale; the GitHub entry is evidence-gated. Cost: every entry is a mask over a blocking test, so each needs the paperwork. The two OpenF1 entries were added at 02:03Z (`946d1193`) and 03:39Z (`d5b9ce51`) and deleted at 10:39Z.
8. **Rule 99 is satisfied by code, never by a baseline bump or a suppression** (they also ratchet), including for this session's own two misses.
9. **The two-column layout for L2 stays the owner's (Rule 9); recommendation B** (`outbox/layout-proposal-l2-two-column-2026-12-03.md`, "Recommendation"). Cost: `viewport-all` `#10` at L2 stays red (2 of 186).
10. **`viewport-all.spec.js` is kept and fixed, not wired.** Recommendation: run it after a deploy through `workflow_run` plus dispatch, not on push (11 minutes of runner per run). The timeout is 25 minutes, not the CC-CMD's 20, because the newer measurement is 11m03s.
11. **Eight live viewport tests were ported into Layer 3 with a device scale factor of 3 for P3-01.** Cost: eight more tests in a live suite that can flake.
12. **The boot change's trade-off.** The kick no longer starts a run of its own, so when the boot run rejects there is no second run to succeed where it failed (the snapshot still paints, because `_fieldDataReady` stays unset). Whether the second run was ever intended is not known.

## For the owner

1. **The Courier-to-proxy hop (Layer 2).** Relay `2418ed83` and `docs/CC-CMD-2026-12-03-courier-layer2-hop-1042.md` in the relay: a flag or service binding, and the spend.
2. **Datamuse (Rule 45).** Which source, or none. `docs/CC-CMD-2026-12-03-datamuse-blocks-the-worker-egress.md`.
3. **A paid, relay-side OpenF1 route (spend; Rule 45 for the vendor's "non-commercial" wording, not assessed).** Recommendation: keep the engine dormant until you decide.
4. **The L2 two-column layout (Rule 9).** Recommendation B.
5. **Wire or retire `viewport-all.spec.js`.** Recommendation: keep, fix, run after deploy.
6. **Dropping `continue-on-error` on Layer 3's test step** (Task 8 of the masked-reds CC-CMD): the step now exits 1 on a failing test, so the job goes red when a failure stands.
7. **The MLS source-precedence product decision;** the conditional injuries relay route, the NBA CDN direction and the Rule 45 classifier; `/archive/upsets` build-or-remove (recommendation: build); the KV-per-source caching decision for the other `relayFetch` callers.
8. **Rule 76 chain collapse and the "request ORIGIN" comment corrections** (listed in the relay's CC-CMDs).

## Rule 65: integration state

| contract | relay | client consumer | status | known mismatches |
|---|---|---|---|---|
| `GET /journalism/tonight` | `2b9fd65a`, CONTRACTS.md section: `200 {brief, generatedAt}`, and `200 {brief:null, generatedAt:null}` from the 04:00 ET rollover until the first live-hours write; KV key `journalism:<getFieldDateKey()>`, `expirationTtl` 86400, route cache budget 900 s | `fetchPrerenderedJournalism` (`b3ae3286`): the empty answer returns null, records no field error and is not cached; every other 200 without a brief, every non-2xx and every non-JSON body is still recorded | VERIFIED live as green (brief present); the empty-answer path is UNTESTED live (next window above) | none known; CONTRACTS.md identical in both repos (`cmp`) |
| `/fd/matches` | cache key fixed (`9fc814e6`, run 47278096618) | the page's `/fd/` requests, unchanged | VERIFIED: DC1 at four colos, DC2, DC3 at IAD | mechanism of the old failure not measured |
| OpenF1 | none: the page called the vendor directly, which was the defect | `startOpenF1Engine` returns first while `OPENF1_ENGINE_ENABLED` is false | VERIFIED outside a running phase (run 47315714674); the running phase is UNTESTED (13:10Z) | the engine's consumers (`window._openF1LiveData`, `field:lead_change`) get nothing while dormant |
| Layer 3's known-response table | n/a | `KNOWN_RESPONSES`: 8 entries after the deletion | S02 prints `8 of 8 KNOWN_RESPONSES entries checked, 0 problem(s)` locally | none |

## Manifest (Rule 87.5)

- Client commits of this session after the Safari audit's: the table above. The last code commits: `b3ae3286` (F04), `d0ca528a` (OpenF1 dormant), `bab4b5a5` (table entries and S03 deleted). Relay: `9fc814e6` (the cache-key fix), `cf3e9928` (DC3 read at IAD, the CC-CMD marked DONE), `2b9fd65a` (the CONTRACTS section), `2418ed83` (the Courier hop CC-CMD).
- Deploy runs: Deploy gate 47260037665 (`1aefa8dc`), 47313566753 (`b3ae3286`), 47315714666 (`d0ca528a`, Confirm step green, `SW_VERSION` 2026-12-04b live). `6d20a218` and `bab4b5a5` touch no deploy-trigger path; no Deploy gate run was started for them.
- `SW_VERSION` re-read at the end (2026-12-04 11:05Z, `b757a64f` checked out): `sw.js` line 14 and `index.html` both `2026-12-04b`.
- Done-condition probe output: Layer 3 on the deployed page `31 pass · 0 fail · 4 skip · 0 flaky` equal to Playwright's own totals (run 47315714674, job 144985166155); on `bab4b5a5` `30 pass · 0 fail · 4 skip · 0 flaky` (run 47318025562, job 144993235389; Layer 1 job 144991797131 and both Desktop audits, runs 47318025538 and 47318025612, success). `viewport-all` 184 / 2 / 0 (run 47309068468).
- Genuine residual (not deferred work): the 13:10Z in-window check is a scheduled task with its command above; the next F04 null window is 2026-12-05 09:30Z with its command above; Datamuse and the Courier hop are the owner's. The NHL leaders 403 and the view-transition rejection are filed as tasks and are written up in the Addendum below when they land.

## Addendum

(Written when these land, each with its CC-CMD already filed or named: the `fieldTodayIso` fix (adjacent-defects CC-CMD, Section 6, Task 5); the view-transition probe and fix (Section 8); the NHL leaders fix (Section 7, written, Tasks 7(a) to 7(d) unbuilt). The mutant proof for the eight live viewport tests has landed and is recorded in the tables above.)
