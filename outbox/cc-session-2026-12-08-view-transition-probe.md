# CC session 2026-12-08: the skipped view transition, measured in WebKit, Chromium and Firefox on a runner (task #93, Task 6(a) of the adjacent-defects CC-CMD)

**Date:** 2026-12-08 UTC (probe commit `56768684d` at 19:04:35Z; runner run dispatched 19:04:51Z, job 19:04:57Z to 19:11:29Z; artifact commit `5e7bfb8a0` at 19:11:23Z).
**Scope:** jubilant-bassoon only. `scripts/` (the probe), `outbox/` (its mutation harness and evidence), `.github/workflows/engine-probes.yml` (one step), `docs/` (one addendum in one CC-CMD), HANDOFF.md. No page, `sw.js`, test or relay file changed by this work; `SW_VERSION` was not touched. The fix at the call site (Task 6(b)) is NOT in this commit.
**Instruction:** the owner's "Resume jubilant bassoon activities" (after "All tasks with jubilant bassoon to be stopped for now, find a stopping point please"), under the standing orders: BUILD-ON-A, Rule 100, Rule 90, Rule 91, "no fallbacks, only fixes", "automate follow-ups".
**CC-CMD:** `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md`, Section 8 and Task 6(a). No new CC-CMD was filed (BUILD-ON-A): the work belongs to that one.

## Result

**On a runner, all three engines reject the same promise, `ready`, when a second `startViewTransition` lands before the first's `ready` settles; one handler on `ready` is enough. The probe does not show that the page's own scheduler reaches that window on a real load.**

1. **Coverage line, verbatim from the committed artifact** (`outbox/engine-view-transition-probe-2026-12-08-48137799579-1.txt`): `coverage: 69 loopback runs (23 cases x 3 engines: webkit, chromium, firefox); engines read 3 of 3 (webkit, chromium, firefox); startViewTransition present in 3 of those (webkit, chromium, firefox); engines that did not launch 0; controls fired 33 of 33`, then `VALID: every control fired in every engine`. Versions: WebKit 26.5, Chromium 149.0.7827.55, Firefox 151.0, Playwright 1.61.1.
2. **The rejecting promise.** At `gap0` (two calls in one task): `T1.ready` rejects with `AbortError` in all three; `T1.finished` and `T1.updateCallbackDone` fulfil; the page's listener sees one `unhandledrejection` and the identity match names `T1.ready`. WebKit's message is `Old view transition aborted by new view transition.`, the page's own text from run 47309072258. Chromium: `Transition was skipped`. Firefox: `Skipped ViewTransition due to another transition starting`.
3. **One handler is enough, and it must be on `ready`** (E6 as declared): with a handler on only `ready`, 0 events in each engine; on only `finished`, 1; on only `updateCallbackDone`, 1.
4. **Both renders still happen.** Control C7 held in all 17 two-call cases per engine: the skipped transition's update callback ran. Only the animation is skipped.
5. **The window is narrow.** At `gap200`, `T1.ready` had fulfilled 9 ms (WebKit), 20 ms (Chromium) and 10 ms (Firefox) after the call, and nothing rejects. In `busy`, `T1.ready` settled 57 ms (WebKit), 1 ms (Chromium) and 17 ms (Firefox) before the second call, and nothing rejects.
6. **The page's own gap is 150 ms or more** (read from source): `scheduleRenderAll` nulls `_renderAllPending` first thing in its timer callback, so a second call comes from a timer armed after the first call. So `gap0` is not a timing the page can produce; the page reaches the rejection only when `T1.ready` is still pending 150 ms or more after the call. The served code has one `startViewTransition` call.

## HEAD progression

| step | commit | what |
|---|---|---|
| start | `b42e6231d` | the last commit of the previous task (the Chrome legs' classification) |
| incoming | `c477090ff` | the automated current-state commit; taken in by `git pull --rebase origin main` before the push |
| D1 | `56768684d` (committed as `53baaa029`, rebased) | ci: the probe, its mutation harness and evidence, the `engine-probes.yml` step. Pre-commit (branch, SW sync, smoke, per-day smoke, units, lint) and pre-push (Rule 99 ratchet over both repos) passed |
| runner | `5e7bfb8a0` | `engine probes result`, committed by the workflow: `outbox/engine-view-transition-probe-2026-12-08-48137799579-1.json` and `.txt` (the step's byte-for-byte landing check passed) |
| D2 | this commit | docs: the CC-CMD addendum (Section 8, Status, Task 6, Done condition), this document, the HANDOFF entry |

`git branch --show-current` read `main` after each push.

## What was built

- `scripts/engine-view-transition-probe.mjs` (330 lines). Loopback pages in fresh contexts, one engine after another. 23 cases per engine: a quiet page and three instrument controls (an uncaught throw, an unhandled rejection, an attribution stand-in), then the page's own call reproduced: `single` (one `startViewTransition`), `gap0` (two calls in the same task), `gap200`, `busy` (the first update callback holds the main thread for 300 ms and the second call is a 100 ms timer set beside it, so it runs the moment the callback returns) and `gap1500` (the first transition has finished: checked, not assumed). Each is run with the returned object dropped (the page's own pattern), with a handler on all three promises (`ready`, `finished`, `updateCallbackDone`) and, for the three overlapping timings, with a handler on exactly one of them. The page's own `unhandledrejection` listener matches each event to the promise it came from by identity (`e.promise === T1.ready`), so a row prints which promise rejected and not only that something did. Controls C0 to C8; an engine with a control that did not fire is not read (its rows stay in the JSON) and the run exits 2, while the other engines are still judged. Expectations E3 to E7 are in its header, declared before the first run (E7 after the first local run, with its provenance); a difference from one prints `DIFFERS` and is a finding. The coverage line is in its own output (Rule 91).
- `outbox/engine-view-transition-probe-mutation-2026-12-08.mjs` (Rule 90): the probe as committed and nine mutants of its page side and controls in the sandbox's Chromium (M1 to M9), the verdict over eight modelled engines through `--from-rows` (scenarios A to H: an engine that rejects `finished` and not `ready`, one that also rejects at gap0, one where a single handler is not enough, a rejection named TypeError, a row that never reached its done marker, a transition that finished late, events that name no promise), and seven mutants of the verdict (V1 to V7), each run over the scenario that exposes it. Every anchor is asserted unique and applied before a result is printed.
- `outbox/engine-view-transition-probe-mutation-result-2026-12-08.txt` and `.json`: the run after the correction below, 25 of 25 as declared. Beside them, kept: `-firstrun-` (the first partial run: V5 MISMATCH), `-firstrun-2-` (the first complete run: 24 of 25, M6 MISMATCH), `engine-view-transition-probe-local-1-` and `-local-2-` (the probe's first local runs in the sandbox's Chromium, 18 and 23 cases).
- `.github/workflows/engine-probes.yml`: a third step, `if: always()` like the second (so a failed earlier probe does not hide it), and the two artifact names in the commit step's list. The step's byte-for-byte landing check already reads every file it commits.

## Premises, each tried with one command (Rule 100)

| premise | the one command | what it said |
|---|---|---|
| Task 6(a) is owner-gated (my own earlier status) | `grep -n 'Unblocked by: nothing' docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` | prints Task 6's line: (a) is unblocked. The hold was mine, on cost. REFUTED |
| the rejection is on `finished` or `updateCallbackDone` (the CC-CMD said "whichever") | the runner probe, `gap0:all` rows | `ready` in all three engines; the other two fulfil. Named |
| Chromium and Firefox differ from WebKit by design (the CC-CMD's hypothesis) | the same rows | the same promise and the same error name in all three; they differ in timing. REFUTED |
| a second call 200 ms later also rejects (declared E3 and E4) | `gap200:all` and `gap200:dropped` rows | `T1.ready` fulfilled at 9, 20, 10 ms; 0 events. REFUTED |
| Chromium never fires (declared E5) | `gap0:dropped` for Chromium | 1 event, naming `T1.ready`. REFUTED |
| the blocked-callback timing puts the second call before `ready` (declared E7, written after the first local run) | `busy:all` rows | `ready` settled 57, 1 and 17 ms before the second call; 0 events. REFUTED on this run |
| the page can issue two calls inside one `ready` window | `grep -n "_renderAllPending" src/legacy/field.js`, then reading `scheduleRenderAll` | the timer callback nulls the handle first, so a second call is a new timer of 150 ms or more; reachable only when `ready` is delayed that long. NOT SHOWN on a real load |
| M6's declaration (`E6 DIFFERS`) was right | the session transcript's line order | the declaration predated the per-engine validity rule; M6 had not run since. The probe was right, the declaration moved, with a note in the file |
| the probe's coverage line equals the literal the CC-CMD's Done condition named | the last lines of the artifact | `engines read 3 of 3`, not `coverage: 3 of 3 engines ran`. The Done condition's clause is reworded to what the probe prints |
| Drive uploads an edited session doc | `grep -n "diff-filter" .github/workflows/drive-upload-outbox.yml` | `--diff-filter=A`: on a push only ADDED files go up. An edit to an existing `outbox/*.md` never reaches Drive. Each session doc must be a new file |

## Verified, and not shown

**Verified:** the probe on a runner in three engines with every control fired (33 of 33); the rejecting promise by name; the one-handler claim in each engine; the probe's own mutation proof (25 of 25 as declared, after one declaration moved with its history kept); the workflow step's byte-for-byte artifact landing; the Desktop Chrome and Desktop Safari viewport audits on `56768684d` (runs 48137787635 and 48137787768: both `success`).
**Not shown (Rule 61):**
- That the page's scheduler reaches the window on a real load. The one observation is 1 WebKit `#1` in 22 (run 47309072258), with WebKit's own message and one call site in the served code.
- That Playwright's WebKit 26.5 is Safari.
- Variance: one runner run per engine. Every timing in the rows is a single sample.
- What a user sees. Nothing was observed by a user.
- `Smoke Test + Live Verify` run 48137787969 on `56768684d` was still `in_progress` when this was written; its conclusion is not read here.

## Open

- **Task 6(b), the fix at the call site: unblocked, not in this commit.** It handles `AbortError` on `ready` by name and rethrows anything else, with a smoke assertion that runs the real scheduler against a stub transition and Rule 90 mutants. It has its own commit and its own session document (the Drive upload takes added files only).
- **Task 6(c), STAGED.** *What:* three dispatches of `viewport-all-probe.yml` after 6(b) deploys, `grep` `#1`, 33 WebKit `#1` runs with 0 flaky. *Blocked by:* 6(b) not yet deployed, and a cost the owner has complained about before. *Unblocked when:* 6(b) is live and the owner accepts about three more runner jobs. *Verify:* `gh workflow run viewport-all-probe.yml -f grep='#1'` three times, then read each committed report for `#1` WebKit rows with `status` `flaky` or `failed`. The evidence is weak at the frequency seen (1 in 22): if the true rate stays 4.5 percent, the chance of 0 in 33 is about 0.22, so a clean read does not prove the fix.

## Judgments made in this session, stated so they can be overruled

1. **Task #93 was not owner-gated.** My earlier status called it held for the owner. The CC-CMD says otherwise: Task 6(a), "Unblocked by: nothing". The hold was my own, on cost: it needs one runner job with three browsers installed. I read "Resume jubilant bassoon activities" and BUILD-ON-A ("build what is unblocked") as lifting it for part (a). Part (b) deploys the page and part (c) is three more runner dispatches; neither is started in this commit.
2. **Placement, against LAB-FIRST-A.** The probe lives in this repo, not in field-laboratory. LAB-FIRST-A (2026-10-18) sends new computation, proofs and metrics to the laboratory. The CC-CMD that owns the task was filed on 2026-12-04, after that order, and it names this repo's `scripts/` and `engine-probes.yml` as the place; the two sibling probes it is modelled on (`engine-pageerror-probe.mjs`, `engine-hour-string-probe.mjs`) are in the same workflow. BUILD-ON-A says to add to the open CC-CMD, and that CC-CMD fixes the place. The script imports only `node:` modules and `playwright`, so moving it is mechanical if the owner reads LAB-FIRST-A the other way.
3. **Scope and cost.** One dispatch of `engine-probes.yml` (it installs WebKit, Chromium and Firefox with their system dependencies on one ubuntu job): 6 min 32 s of job time, read from the run's job record. Its artifact commit. No other workflow was dispatched by this work; the push of the probe commit started the repo's own push-triggered runs. The Dec 4 complaint was cost and scope widening without a check-in; this is reported here and in the final answer, not hidden.
4. **A declaration was changed after a run.** M6 of the mutation table (see "Premises"). The probe was not touched; the declaration moved, with the note and the first run's output kept in the commit that carries it.

## Observed, not mine

- The Drive push path takes added files only (premise table, last row). Anything that edits an existing `outbox/*.md` after its first commit never reaches Drive on push; only the 07:00 UTC ledger sweep or a manual dispatch would. I did not change the workflow (the owner's; not in this task's scope).

## Integration state (Rule 65)

1. **Relay contract:** none. No relay route, field or cache was involved.
2. **Client consumer:** none changed. The consumer in question is `scheduleRenderAll` in `src/legacy/field.js` (one `startViewTransition` call, the returned object dropped).
3. **Integration status:** the measurement is VERIFIED for the three engines on one runner run. The fix is not built. The page's own reaching of the window is UNTESTED.
4. **Known mismatches:** the CC-CMD's literal `coverage: 3 of 3 engines ran` against the probe's `engines read 3 of 3` (reworded in the CC-CMD).
