# CC session 2026-12-08: the skipped view transition's AbortError is handled by name at the one call site (task #93, Task 6(b) of the adjacent-defects CC-CMD)

**Date:** 2026-12-08 UTC (fix commit `3bfc0b408` pushed before 19:24:57Z; its push-triggered runs started 19:24:57Z; deploy gate finished 19:27:29Z).
**Scope:** jubilant-bassoon only. `src/legacy/field.js` (one handler, one comment), `index.html` (generated from it by `scripts/sync-source.mjs`), `sw.js` and the two `SW_VERSION` lines, `smoke.js` (assertion A763), `outbox/` (the mutation harness and its results), `docs/` (one CC-CMD), HANDOFF.md. No relay file changed by this work; one relay CC-CMD was filed (below).
**Instruction:** the owner's "Resume jubilant bassoon activities", under the standing orders: BUILD-ON-A, Rule 100, Rule 90, Rule 91, Rule 99, "no fallbacks, only fixes", "automate follow-ups".
**CC-CMD:** `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md`, Section 8 and Task 6(b). No new jubilant-bassoon CC-CMD was filed (BUILD-ON-A).

## Result

**`scheduleRenderAll` now handles the one rejection a skipped view transition raises, and no other.** The handler is `vt.ready.catch((e) => { if (!e || e.name !== 'AbortError') throw e; });` on the object `document.startViewTransition(doRender)` returns. An `AbortError` on `ready` is the specified result of a transition a newer call superseded; both renders still run (probe control C7, 17 of 17 two-call cases per engine, in the 6(a) session document). Every other error is rethrown, so it is still an unhandled rejection and still visible. The handler is not an empty catch.

1. **Smoke:** 1285 passed, 0 failed with the fix. The same `smoke.js` run against the page as it was before the fix (`index.html` of `be56a28d9`) printed 3 failed: `A763/A1`, `A763/A2`, `A763/A3` (the AbortError in the WebKit, Chromium and Firefox texts).
2. **Rule 90, the harness `outbox/view-transition-fix-mutation-2026-12-08.mjs`:** 13 of 13 runs as declared (one control, eleven mutants that must turn rows red, one equivalent survivor declared), anchors unique and applied 12 of 12, on the first run and again after the harness was corrected (below). Results: `outbox/view-transition-fix-mutation-result-2026-12-08.txt` and `.json`; the first run is kept as `-firstrun-`.
3. **Deploy:** `Deploy gate (fast smoke)` run 48141767585 on `3bfc0b408`: `success` (19:24:57Z to 19:27:29Z).
4. **Served page, read after the deploy:** `/sw.js` reads `const SW_VERSION = '2026-12-08f';`; the served page source contains the handler text once, and `startViewTransition(` appears at one call site. (`scheduleRenderAll` is not a global on the deployed page, which is bundled; the served text was read, not the function called.)

## HEAD progression

| step | commit | what |
|---|---|---|
| start | `be56a28d9` | the 6(a) docs commit (the probe's result recorded) |
| incoming | `e74016588` | the automated current-state commit, taken in by the pull before the push |
| D1 | `3bfc0b408` (committed locally as `715344be3`, rebased by a pull to `5dc78f5d6`, then amended once into `3bfc0b408` when the ratchet block below was fixed) | fix: the handler, A763, the harness and its four result files, `SW_VERSION` 2026-12-08e to 2026-12-08f in `field.js`, `index.html` and `sw.js`. 9 files. Pre-commit (branch, SW sync, smoke, per-day smoke, units, lint) and pre-push (Rule 99 ratchet over both repos) passed |
| incoming | `6e06720b5`, `d82ecfdc0`, `e7cdffbc4` | automated commits (codemap, a probe's results), taken in before this commit |
| D2 | this commit | docs: the CC-CMD record, this document, the HANDOFF entry |

`git branch --show-current` read `main` after the push of D1.

## What was built

- `src/legacy/field.js`, `scheduleRenderAll`: the handler above and a comment citing the runner artifact of 2026-12-08 and the CC-CMD section. `doRender`, the render-signature gate and the 150 ms debounce are untouched. The call site is the only `startViewTransition` call in the served code.
- `smoke.js`, block A763 (inserted before the final results line): nine cases run in a child node process over real function text cut from `index.html` between unique anchors (the A750 idiom), with stubs through `vm`, observing `process.on('unhandledRejection')`. A1 to A3: `ready` rejects an AbortError in the three engines' texts, no unhandled rejection wanted. B1 to B3: `ready` rejects a TypeError, an InvalidStateError DOMException, `undefined`: exactly one unhandled rejection carrying that reason wanted. C1: `ready` fulfils. D1: reduced motion, `startViewTransition` not called. D2: no `startViewTransition` at all. Every case: the update ran once. Plus a coverage assertion that prints `executed N of M` (Rule 91).
- `outbox/view-transition-fix-mutation-2026-12-08.mjs`: Z0 (control), M1 handler removed, M2 an empty handler, M3 name check removed, M4 rethrow removed, M5 the `!e` guard removed, M6 the handler on `finished` instead of `ready`, M7 matched by WebKit's message instead of the name, M8 every `...Error` swallowed, M9 the update callback emptied, M10 the reduced-motion gate removed, M11 the feature test removed, E1 equivalent (braces around the throw). Each runs `node smoke.js` over a COPY of `index.html`, compares the failed ids with the declared set, and aborts unless every anchor is unique and applied. The declarations are written in the file's header before its first run, and M1 equals the page before this fix.

## Two blocks met on the way, both fixed by code

1. **Rule 99 ratchet, `catch-collapse 71 > 70`, blocked the first push.** M2's replacement text quoted an empty `catch` in a string, and the ratchet's regex reads that as the collapse it describes. Not baselined and not bypassed: M2's replacement is now derived from the page's own handler text by removing its body, with a guard that aborts if the derived text still contains `throw e` or is not a `vt.ready.catch(` call. The first run's outputs were saved as `-firstrun-` files, the harness was re-run (13 of 13 again), the unpushed commit was amended, and the push passed.
2. **`scripts/sync-source.mjs` printed "DIRECT EDIT DETECTED" after the `SW_VERSION` bump.** Investigated first: `git diff index.html` showed only my own earlier generated lines, nothing else. Fix: `git checkout -- index.html`, then `node scripts/sync-source.mjs`, which passed. The guard was not bypassed.

## Premises, each tried with one command (Rule 100)

| premise | the one command | what it said |
|---|---|---|
| a handler on `finished` would do (the CC-CMD's earlier "whichever") | harness M6 | A1 to A3 red: `ready`'s own rejection stays unhandled. REFUTED |
| an empty handler is as good | harness M2 | B1 to B3 red: every other fault would disappear. REFUTED |
| matching WebKit's message is as good as the name | harness M7 | A2 and A3 red: Chromium's and Firefox's texts differ. REFUTED |
| A763 can fail at all | the same `smoke.js` over the pre-fix page | 3 failed: A1, A2, A3 |
| the harness's own anchors apply | the harness's uniqueness guard | 12 of 12 unique and applied; it aborts otherwise (exit 3) |
| `scheduleRenderAll` can be called on the deployed page | `page.evaluate` on the live page | `scheduleRenderAll is not defined`: the page is bundled. REFUTED; the served text was read instead |
| the red Layer 3 run on this commit comes from the fix | `grep` of job 147749306993's log for the failing URL | F02 and F03 name POSTs to the relay's `/signal/crunch/uefa%20champions%20league/401915372` and `.../401915290`, "No 'Access-Control-Allow-Origin' header", the same request as the two earlier red runs, whose heads are two docs commits that predate this fix. REFUTED |
| the deployed page serves 2026-12-08f with the handler | the served `/` and `/sw.js` | `SW_VERSION` `2026-12-08f`; the handler text once; one `startViewTransition(` call site |

## Verified, and not shown

**Verified:** the fix against nine cases in a child process over the page's real function text; the pre-fix page red on exactly the three AbortError cases; 13 of 13 mutation runs as declared; smoke 1285 passed, 0 failed; the deploy gate `success`; the served `SW_VERSION` and handler.
**Not shown (Rule 61):**
- That a real engine's skipped transition ran through the handler at runtime on the deployed page. The probe (6(a)) shows the engines raise the rejection on `ready`; A763 shows the page's handler absorbs a stub that raises it. The two have not met in one browser.
- That the page reaches that window on a real load (its second call comes 150 ms or more after the first; the one observation is 1 WebKit `#1` in 22, run 47309072258).
- Real Safari. Playwright's WebKit 26.5 is not Safari.
- A hidden document's `ready` behaviour (the probe ran visible pages).
- Non-AbortError rejections of `ready` stay unhandled by design, as before.
- `Smoke Test + Live Verify` run 48141767465 on this commit finished `failure`: 34 pass, 2 fail, 6 skip, 0 flaky; the two are F02 and F03 (the premise table above). Layer 1, static and live smoke in that run passed. Not a pass of Layer 3.
- `Desktop Safari Viewport Audit` run 48141767618 was `queued` at 19:36Z, never started (the macOS runner starvation recorded in the Safari CC-CMD). `Desktop Chrome Viewport Audit` run 48141767514: `success`.

## The red this work met and did not cause

Three consecutive `Smoke Test + Live Verify` runs ended `failure` on F02 and F03: 48140263652 (head `1dc353c84`), 48140408611 (head `be56a28d9`), 48141767465 (this commit). The two runs before them (48137787969, 48139331563) passed. The failing request is the page's POST to the relay's `/signal/crunch/:sport/:gameId`, which the page sends while a game satisfies its CRUNCH TIME condition and it has no open WebSocket; the relay's answer carries no `Access-Control-Allow-Origin`. That is a relay defect (the three GameDO HTTP routes return the Durable Object's `Response` unmodified, and the Durable Object sets no CORS header), filed as `docs/CC-CMD-2026-12-08-gamedo-http-routes-carry-no-cors.md` in field-relay-nba at `4956a94c6`, with the fix design and a baseline-then-after runner probe. Neither a client workaround (`no-cors`) nor an `EXPECTED_CONSOLE_PATTERNS` entry was added (Rules 60 and 64).

## Open

- **The relay CC-CMD above is filed, and its Tasks 2 to 4 were not built in this commit.** Its build has its own relay commit and its own relay session document.
- **Task 6(c), STAGED (Rule 74).** *What:* three dispatches of `viewport-all-probe.yml` with `grep` `#1`, 33 WebKit `#1` runs, 0 flaky. *Blocked by:* a cost the owner has complained about, and weak evidence at the frequency seen (a persistent 4.5% rate gives 0 of 33 about 22% of the time, so 0 of 33 does not show the window closed). *Unblocked when:* the owner accepts about three more runner jobs. *Verify:* `gh workflow run viewport-all-probe.yml -f grep='#1'` three times, then read each run's artifact for `#1` rows and count WebKit runs and any flaky entries; the printed coverage line states the denominator.

## Judgments made in this session, stated so they can be overruled

1. **6(b) was built and pushed without a check-in.** It is Task 6(b) of a CC-CMD whose Status named it unblocked, it is one commit, and its cost was the push-triggered runs only. No workflow was dispatched by hand.
2. **6(c) was not started.** It is three runner jobs and weak evidence; it waits for the owner (above).
3. **The first red Layer 3 run was classified before the third.** The first two were read from their job logs and traced to the relay's response; the third run on this commit was read the same way instead of assumed to repeat them.
4. **A harness mutant's replacement text was derived rather than quoted**, so the ratchet's baseline did not move (Rule 99: the count of flagged sites stays at 70).

## Integration state (Rule 65)

1. **Relay contract:** none changed by this work. The related relay contract is `POST /signal/crunch/:sport/:gameId` (and `/pin/game/...`, `/unpin/game/...`): response header `Access-Control-Allow-Origin: *` is missing today; the fix is in the relay CC-CMD.
2. **Client consumer:** `scheduleRenderAll` in `src/legacy/field.js`, the one `startViewTransition` call; input is the page's render closure `doRender`, output is the returned `ViewTransition` whose `ready` is handled by name.
3. **Integration status:** the fix is VERIFIED by smoke on the page's own function text and by the mutation table, and DEPLOYED (served `SW_VERSION` 2026-12-08f). Reaching the window on a real load and a real engine's runtime path are UNTESTED.
4. **Known mismatches:** none new.
