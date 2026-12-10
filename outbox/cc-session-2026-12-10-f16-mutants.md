# Session 2026-12-10 — F16 mutants (Layer 3 mutation harness): V14 and V15 declared before the first run, shown on a model page, then on a runner; and the one row of that run that read MISMATCH (G), measured (owner order: "build the F16 mutants")

**Repo:** jubilant-bassoon · **Branch:** main · **Scope:** f16-mutants
**Spec:** none filed. BUILD-ON-A: the covering CC-CMD is `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, found by content (`F16`, `layer3-mutation`, `V13`, `bs-teams` over `docs/` and `outbox/`, 2026-12-10). Its Status line (PARTIAL) and rulings were read: nothing rules, holds or voids this work, and its part 14, item 6, and Part 5 (first row) of `outbox/cc-session-2026-12-10-f16-dialog-race.md` name exactly this work with its unblock criteria. `docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md` (Status OPEN) was read and holds nothing against re-running the harness. A content search for the arb mutants (`mutant G`, `row G`, `arb(`), re-run at `69cb00bb` (the commit before this session's records), matched no Markdown file in `docs/` or `outbox/`; across every tracked file type in those two folders it matched only the harness, where the `arb` helper line is the only line naming an interval and no comment beside it speaks to its timing. (The first run of this search, during the session, covered Markdown files only; this wording replaces the one pushed in `6e1c1e2c`. Drive's copy, created from `6e1c1e2c` (30860 bytes, equal to that blob), keeps the earlier wording: the push path uploads added files only, and revision delivery is a held owner decision.) Part 16, appended with this session, records the result.
**Order (direct, 2026-12-10), verbatim:** "build the F16 mutants". It is the go-ahead for the one next step offered at the end of the F16 dialog session: add two mutants after V13 (the sheet never gets `.open`; `.bs-teams` stays empty), declare each red for F16 only before the first run, and dispatch `layer3-mutation.yml`.
**What the order does not cover, and was not done:** no change to the served page (no `src/legacy/field.js` edit, no service-worker bump, no deploy: `deploy-gate.yml` fires on `index.html`, `sw.js`, `field_utils.js` and `wrangler.jsonc`, and none was touched); no change to any test but one comment line in F16's block; no change to how the engine judges a mutant (it still judges which tests are red, not which assertion failed: Part 4, first row); no change to the "Commit results" step of the workflow (the self-test compares it with the proven copy). The harness's `arb` helper, which builds mutants G, H, J and K, was not changed (Part 3b).
**SW_VERSION:** `2026-12-10a`, unchanged in `index.html` and `sw.js` (read 21:15Z). `node smoke.js index.html`: 1324 passed, 0 failed (read 21:15Z with every commit of this session in the tree; no served file changed).
**Other repositories' records:** none. Nothing in field-relay-nba or field-laboratory changed. LAB-FIRST-A: this harness reads the client's own test file and its `LAYER3_MUTANT` hook and runs against the client's deployed page, so the client is the only place it can live (the chip and viewport rigs are here for the same reason).

## HEAD progression (jubilant-bassoon, origin/main; committer time, UTC; bot commits that only refresh or deliver a generated file are marked)

| commit | time (2026-12-10) | what |
|---|---|---|
| `69cb00bb` | 19:12Z | origin/main when this order arrived (bot: `FIELD-CURRENT-STATE.md` refreshed from `67c585a`) |
| `e410d965` | 20:28Z | **test:** F16 joins the mutation harness, V14 and V15, the rig and its results, the engine proof's revision 6 |
| `515d7de1` | 20:39Z | bot: `FIELD-CURRENT-STATE.md` refreshed from `e410d96` |
| `a117283f` | 20:50Z | bot ("Layer Suites Probe"): the runner run's result files, `outbox/layer3-mutation-result-2026-12-10-48640514657-1.{txt,json}` |
| `e30efb38` | 21:08Z | **test:** the probe for row G (script, model-page rig, workflow); no harness or served file touched |
| `0f698a2b` | 21:17Z | bot ("Layer Suites Probe"): the probe's result files, `outbox/layer3-arb-race-probe-result-2026-12-10-48648182317-1.{txt,json}` |
| (this commit) | | **docs:** this document, the result reader with its two outputs, `HANDOFF.md` part 15, the CC-CMD's part 16 |

## What was built, per commit

**`e410d965`** (10 files, +1365 −7).

- `outbox/layer3-mutation-2026-12-03.mjs` (revision 6): `TESTS` 16 to 17 (F16 after F14); two mutants after V13, each `red: ['F16']`, declared in the file's header before the first run, from what the page does. **V14**: a MutationObserver on class attributes takes `open` off `#bottom-sheet` in the microtask after the page adds it, so F16's polling read never sees it and F16 fails at its FIRST assertion (`Bottom sheet did not open after card tap`). **V15**: a MutationObserver on child lists and text empties every `.bs-teams` in the microtask after the page writes it, so the sheet opens and F16 fails at its SECOND assertion (`Bottom sheet .bs-teams is empty`). The mechanism is V1's and V2's: the page's value is rewritten in the microtask after its write, and the test's read is a separate task. Data-only change to the engine, the precedent being F13 in revision 5.
- `outbox/layer3-mutation-engine-proof-2026-12-04.mjs` (revision 6): E75 and E76 anchor on the `TESTS` line, which F16 was inserted into, so their `from` and `to` moved with it; their declared failing checks are unchanged. No entry was added: the two guards F16's declarations depend on are the ones E75 ('every test under mutation is declared red by at least one mutant') and E72 ('ids are unique and every declared red test is one of the tests under mutation') already break, and both iterate `TESTS`. Result: `outbox/layer3-mutation-engine-proof-rev6-2026-12-10.{txt,json}`, **65 of 65 engine mutants failed exactly the declared checks; 45 of 45 self-test checks were seen failing at least once**; the control passes 45 of 45.
- `outbox/layer3-f16-mutants-rig-2026-12-10.mjs` and its result and sabotage files (Part 2).
- `.github/workflows/layer3-mutation.yml`: the run count in the timeout comment (31 runs of 17 tests), the step name (twenty-nine), and the header's test list (F13 and F16 were missing from it; revision 5 had left F13 out). The "Commit results" step is untouched.
- `field_browser.test.js`: one comment line in F16's block pointing at the harness. No assertion changed.

**`e30efb38`** (2 files, +558): `outbox/layer3-arb-race-probe-2026-12-10.mjs` (451 lines) and `.github/workflows/layer3-arb-race-probe.yml` (107 lines). Part 3b.

**This commit** (docs; no page, test, workflow or harness file): this document; `outbox/layer3-f16-mutants-read-2026-12-10.mjs` (the result reader: 17 checks, with a `--self-test`) and its two outputs, `outbox/layer3-f16-mutants-read-result-2026-12-10.txt` and `outbox/layer3-f16-mutants-read-selftest-2026-12-10.txt`; `HANDOFF.md` (part 15); `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (part 16, a pure append: its Status line is unchanged).

## Part 1 — premises and declarations (Rule 100: each premise, the one command that would refute it, and what it said)

| premise the design rests on | the command | result (2026-12-10) |
|---|---|---|
| the page adds the sheet's `open` class in exactly one place, and removes it in exactly one | `grep -n` over `src/legacy/field.js` for `getEl('bottom-sheet')`, `getElementById('bottom-sheet')`, `_bsEl2` and `bottom-sheet` | one `classList.add('open')` on the sheet (in `openBottomSheet`), one `classList.remove('open')` (in `closeBottomSheet`); the health panel reads the class with `classList.contains('open')` and writes nothing |
| `.bs-teams` has one writer | `grep -n "bs-teams" src/legacy/field.js` | one: the `content.innerHTML` template of `openBottomSheet` |
| `#bottom-sheet` carries no class that V14's `contains('open')` could confuse | `grep -n 'id="bottom-sheet"' index.html` | `class="bottom-sheet"` |
| the harness registers its hook for F16 | the test file's `beforeEach` under `LAYER3_MUTANT` registers for every test, and F16 is selected by the `--grep` the engine builds from `TESTS` | held by construction, and shown by the self-test's coupling check, by the rig (the announcement printed once per arm) and by the runner (`announced.F16` names the mutant in V14 and V15, and every one of the 17 tests announced it) |
| a microtask rewrite hides a value from `toHaveClass`'s polling read | shown, not read | the rig (V14: red at the first assertion with the real `expect`); the runner (Part 3) |
| F16 skips on a page with no `.game-card` | the test body | yes: `test.skip(true, …)`. On a no-card day both mutants would read MISMATCH and the coverage line would name F16. It did not skip in any row of the run |
| every other mutant leaves F16 green | not known until run | answered by the run: F16 `passed` in all 28 other rows (Part 3) |

**Declared before the first run** (and committed with it, in the harness header): V14 red `['F16']` at assertion 1; V15 red `['F16']` at assertion 2; every other run leaves F16 green; the control and N0 leave F16 green.

## Part 2 — shown on a model page, before the runner (the rig)

`outbox/layer3-f16-mutants-rig-2026-12-10.mjs` runs F16's own body (cut from `field_browser.test.js` between anchors, run with the real `expect`) on a model page built from the page's own code: the `?wpt` bypass, `getEl`, `isAmnestyState`, `_bsFocusFirst`, `openBottomSheet` and the card tap delegation, each cut from `src/legacy/field.js` between anchors (every anchor must occur exactly once or the rig aborts), and the sheet markup cut from `index.html`. Twelve names the cut code reads from the rest of the page are stubbed with the smallest values that let the branch this data takes run (listed in the result's coverage line); fourteen more are referenced by branches this data does not take (a final game, a thread card, a period, a PL id, a brief text) and are left undefined, so a reached one would be a page error.

Clean run, `outbox/layer3-f16-mutants-rig-result-2026-12-10.{txt,json}`: **4 of 4 arms as declared**, one model page, F16 only. The page starts with a closed, empty sheet, two cards and no `field_setup_done` (read in a context of its own, on the address without `?wpt`).

| arm | F16 | announced | sheet after F16 | after a second open of the page's own function (own task) |
|---|---|---|---|---|
| control | passed | 0 | open, `Away @ Home` | open, `Second Away @ Second Home` |
| N0 | passed | 1 | same | same |
| V14 | red at `Bottom sheet did not open after card tap …` | 1 | not open, `Away @ Home` | not open, `Second Away @ Second Home` |
| V15 | red at `Bottom sheet .bs-teams is empty — sheet opened but not populated` | 1 | open, empty | open, empty |

Each arm also requires no page error and one served request (the model document) with none aborted. The rig printed `page requests: 1 served, 0 aborted` for every arm. During the first run the sandbox's agent proxy reported three refused connections (two to the live origin, one to a Google host); the later runs' output carried no such note. They were not the page's requests (counted), and the rows contain only text the model page can produce. Their cause is not established.

**The rig failed on purpose** (`outbox/layer3-f16-mutants-rig-sabotage-2026-12-10.txt`; each must exit 1 with a MISMATCH row naming what failed):

| sabotage | what it models | exit | the row |
|---|---|---|---|
| `V14:V15` | V15's snippet under V14's id and declared set (the engine could not tell: both declare `['F16']`) | 1 | V14 MISMATCH: F16 red at the `.bs-teams` message; FAILED: message, sheet after F16, sheet after a second open |
| `V15:V14` | the same the other way round | 1 | V15 MISMATCH, same three checks |
| `V14=void 0;` | an applied mutant that changes nothing | 1 | V14 MISMATCH: F16 passed (declared red); FAILED four checks |
| `V15+=throw 1;` | an effect with no announcement | 1 | V15 MISMATCH: announced 0, page error 1 |
| `RIG_SABOTAGE=` (set, empty) | a mistyped sabotage | 2 | ABORT, none run |

Also run: the harness self-test (`node outbox/layer3-mutation-2026-12-03.mjs --self-test`): all checks passed; the workflow file parses (`timeout-minutes` 45).

## Part 3 — the runner run (layer3-mutation.yml, the deployed page)

**Run 48640514657**, `workflow_dispatch`, head `e410d965`, job `mutate` (149488503355). The page was read once at the start: `https://jubilant-bassoon.jeffunglesbee.workers.dev`, 2,100,330 bytes, sha256 prefix `182126a05c92b13f` (the file's `page` field). 31 Playwright runs (a control, N0 and 29 mutants), one per row, `--retries=0`, 17 tests each.

**Timing, read from the API (this is the workflow comment's extrapolation, measured once):** job 20:29:25Z to 20:50:12Z, **20 min 47 s**; checkout 2 min 7 s; Chromium install 37 s; step 8 "Mutation run" 20:32:13Z to 20:50:05Z, **17 min 52 s**; step 9 "Commit results" 5 s. The workflow's comment extrapolated 15 to 30 minutes against `timeout-minutes: 45`: not contradicted (n = 1: one runner, one evening).

**Conclusion `failure`, and why:** step 8 concluded `failure`; the file's own `ok` is `false` and `coverage` reads `29 of 30 mutants as declared (0 not judged, 0 not applied); control red: none; control skipped: F14; tests shown red by at least one as-declared mutant: [all 17 tests, F16 among them]`. The one row that is not as declared is **G** (an F06 mutant, nothing to do with F16): Part 3b. "Commit results" succeeded, so the files are committed (`a117283f`).

**What the order promised, read from the file** (`outbox/layer3-f16-mutants-read-2026-12-10.mjs` reads it: 17 checks, each naming the field it reads; its output is `outbox/layer3-f16-mutants-read-result-2026-12-10.txt`, **ALL 17 F16 CHECKS PASS**):

| row | F16 | any other red test | `reasons.F16` begins |
|---|---|---|---|
| control | passed | none (F14 skipped) | |
| N0 | passed | none | |
| **V14** | **red**, as declared | none | `Error: Bottom sheet did not open after card tap — card-body[data-open] pointer events may not be wired`, then `expect(locator).toHaveClass(expected) failed`, `Locator: locator('#bottom-sheet')`, `Expected pattern: /open/`, `Received string:  "bottom-sheet"`, `Timeout: 4000ms` |
| **V15** | **red**, as declared | none | `Error: Bottom sheet .bs-teams is empty — sheet opened but not populated`, then `expect(received).toBeGreaterThan(expected)`, `Expected: > 0`, `Received:   0` |
| the other 28 rows | `passed` in 28 of 28 | | |

V14 failed at F16's first assertion and V15 at its second, each with the message the mutant was built for. V14's `Received string: "bottom-sheet"` is the sheet's class attribute with no `open` after the page added it: the removal in the next microtask, read from the deployed page. Both announced themselves in all 17 tests (`announced.F16` names the mutant). The harness cannot tell V14 from V15 by its own judgment (both declare `['F16']`); the two reasons above are what separates them, and they were read by hand and by the reader script (Part 4, first row).

**Everything else read as declared.** The control and N0: no red test. A to F, H to K, S1 to S3 and V1 to V13: red exactly the declared set each time (V8 to V13 no longer show the extra F03 red the NBA 403 produced: this is the first engine run since `4d56897`, which landed at 16:59Z on 2026-12-08, after the previous run 47969956584 of 02:20Z that day; no result file exists between them). F14 was skipped in every row except J and K, the two mutants that write a free row of their own, so there was no free game that evening.

**Push runs of `e410d965` (the same commit, the repository's own workflows):** Smoke Test + Live Verify 48640485619 `success`; its Layer 3 job (149493010440) printed `38 pass · 0 fail · 4 skip · 0 flaky` with Playwright's own totals `38 expected · 0 unexpected · 4 skipped · 0 flaky`, and `F16 — Game card tap opens bottom sheet (5.2s)` passing; Desktop Chrome Viewport Audit 48640485628 `success`; Desktop Safari Viewport Audit 48640485671 `success`. This is the unmutated F16, green beside its two red mutants.

**The reader's own record (Rule 90, and a count of its defects).** The first version, scratch and not committed, had three defects, all in the measuring apparatus: (1) it compared the bare message against Playwright's reason text, which starts `Error: `, so its two "starts with" checks failed on the real file (the two FAIL lines of its first read); (2) the "not the other mutant's" check could not fail for any recorded reason, since a reason beginning `Error: ` never begins with a bare message (the old logic returned true for both mutants on a copy with the two reasons swapped); (3) four of its checks had no variant that failed them, which its own coverage property reported (13 of 17 seen failing) and which four mirror variants closed. The committed reader's `--self-test` runs the real file (17 of 17 pass) and sixteen edited copies in memory, each failing exactly the declared checks, each required to change the copy, and every one of the 17 checks seen failing at least once: `outbox/layer3-f16-mutants-read-selftest-2026-12-10.txt`, all checks passed. None of this touched the result; the file read as declared in both forms.

## Part 3b — row G: what is read, the probe, and its result

**What the run recorded.** G (F06: `#field-arb` shown with a row and no header; declared red `['F06']`) read **MISMATCH** in run 48640514657: F06 `passed`, the Playwright run's exit code for the row 0, no reason recorded, and `announced.F06` is `["G"]`, so the mutant's script ran in F06's page and announced itself (the row is a MISMATCH, not "not applied"). G read as declared in all 8 earlier committed results (runs 47284449997, 47286122151, 47290760786 and 47324964316 of 2026-12-04; 47712708586 of 12-06; 47845145291 of 12-07; 47964627537 and 47969956584 of 12-08), and H, built by the same helper, read as declared in this run (F06 red, exit 1).

**Read before the probe (2026-12-10, one command each).** F06's block in `field_browser.test.js`, the helper `arb` and `awaitReady` are byte-identical between `ba735363` (the head of the last run that read G as declared) and `e410d965` (`awaitReady`'s text has the same md5, `26a6275ffc7fa95eef7db292935cd9a4`, in both). The page's only writer of `#field-arb` is `renderArbitrageBar()`, which hides the bar when no game is free and no service is set and otherwise shows it with its own header and rows. The job log holds the harness's summary rows only, so F06's own console line under G is recorded nowhere. F14 was skipped in every row but J and K, so no game was free that evening and the page's own bar was hidden (an inference from F14's skip condition; F06 passes a hidden bar).

**The hypothesis, declared before any measurement and untested then.** G is `setInterval(..., 50)`: it re-writes the bar every 50 ms. The page writes the bar too. A page write followed by F06's read, with no tick of G between them, shows F06 the page's bar, and a hidden bar passes F06. A restore in the microtask after the page's write (the pattern V1, V2, V14 and V15 use) leaves no such window. Rule 100: not a finding until a command has tried to refute it.

**The probe** (`outbox/layer3-arb-race-probe-2026-12-10.mjs`, workflow `layer3-arb-race-probe.yml`, commit `e30efb38`). Its header, written before any run, lists premises P1 to P6 with the command that tests each and the four outcomes its `judge` computes (NOT JUDGED, NOT SUPPORTED, ESTABLISHED, CONSISTENT NOT OBSERVED) with their thresholds. P1 and P2 were run first (8 of 8 as declared; the diff and md5 against `ba735363`). Then:

- `--self-test`: 31 checks, including a case table that tells the right `judge` from six wrong ones (one that ignores the explanation, one that ignores the observer arm, one that trusts a recorder that saw nothing, one that reads only the G arm for reachability, one that accepts few loads, one that ignores load errors).
- `--rig` on a model page built from the page's own `renderArbitrageBar` (control, G and G2, 40 reads each). On the runner: G passes F06 in 40 of 40 reads, every read inside a recorded window (window median 31.4 ms, maximum 49.6); G2 in 0 of 40 (window maximum 0.1 ms). Three rig sabotages (the interval used as the observer, an observer that restores late, a recorder switched off) each exited 1, as required.
- The deployed page: F06's own sequence replicated in a script (a fresh Desktop Chrome context per load, the arm's init scripts, `goto` with `domcontentloaded`, `_fieldDataReady`, 2000 ms, then F06's read), a recorder (a MutationObserver installed first) logging each change of `#field-arb`'s state on the page's clock, and a WINDOW defined as the span from a page write to the next mutant state. G is byte-identical to the harness's G at `e410d965` (pinned by the self-test); G2 is the same bar restored by an observer. 70 loads one at a time (G 40, G2 30) and 16 batches of four loads at once (G 48, G2 16), the arms interleaved in a seeded order: 134 loads.

**Run 48648182317** (`workflow_dispatch`, head `e30efb38`, job 149516024767, created 21:09:44Z; the measuring step 21:12:09Z to 21:17:18Z, 5 min 9 s; the last step committed the result at 21:17:18Z as bot commit `0f698a2b`, and its landing check read "2 of 2 artifact files are on origin/main byte for byte"). Conclusion `success`. Read in the job log: the self-test passed all 31 checks, the rig read 3 of 3 arms as declared, and the three sabotages exited 1, 1 and 1.

**Result, verbatim** (`outbox/layer3-arb-race-probe-result-2026-12-10-48648182317-1.txt`): `verdict: CONSISTENT, NOT OBSERVED: no load passed under G or G2; a page write came within 200 ms before the read in 0 G and 1 G2 loads: the window is reachable and this run did not fall in it`. Its coverage line: `134 loads read of 134 (G 88, G2 46), one runner, one evening, the arms interleaved in a seeded order; F06's sequence replicated in a script, not the test file; 4 concurrent loads in one browser approximate the config's four workers; the page's behaviour on another evening is not shown`.

| arm | loads | F06 would pass | page writes (windows) per load | window ms, median and maximum | a page write within 200 ms before the read |
|---|---|---|---|---|---|
| G, one at a time | 40 | 0 | 2 to 3 | 32.5 and 280.8 | 0 loads |
| G, four at a time | 48 | 0 | 2 to 3 | 72.3 and 644.2 | 0 loads |
| G2, one at a time | 30 | 0 | 2 to 3 | 0.1 and 0.2 | 1 load |
| G2, four at a time | 16 | 0 | 2 to 3 | 0.1 and 0.3 | 0 loads |

**A computation over the committed rows** (not part of the probe's verdict; from `rows.seq` and `rows.par` in the result's JSON: per load, the read time `tRead` minus the `start` of the last window that began before the read). In the G arm the last page write came a median 921 ms (one at a time) and 635 ms (four at a time) before the read, the nearest 358 ms and 306 ms; the G2 arm's nearest were 174 ms and 368 ms. The last page write sat 0.97 to 1.64 s (one at a time) and 1.09 to 1.70 s (four at a time) after `_fieldDataReady`, and F06 reads 2.0 s after it. G's longest windows were 281 ms (it ended 545 ms before its load's read) and 644 ms (it ended 382 ms before its load's read).

**What this shows.** (1) The instrument's window is real on the deployed page: every G load had two or three page writes, each followed by a stretch in which `#field-arb` did not show G's bar (median 32 ms alone and 72 ms with four loads sharing a browser, up to 281 ms and 644 ms), where the observer's stretch is 0.1 to 0.3 ms. (2) F06 under G read G's bar in 88 of 88 loads and under G2 in 46 of 46: neither arm missed on this runner and evening. (3) The page's last write sat 0.3 to 1.0 s before F06's read here, so a read inside a window needs a later page write or a longer window than these 134 loads had.

**What it does not show (Rule 91).** That the MISMATCH of run 48640514657 was this race. The window was reachable and was not observed, which is the verdict `CONSISTENT, NOT OBSERVED` and not a finding. Not reproduced: the real job's load (four workers sharing the runner across 17 tests, F06 among them); another evening (the page writes the bar from the day's games, and none was free on this one); a second runner. Of 9 engine runs, 1 read G as a MISMATCH (11% on n = 1), which 88 G loads with no miss neither confirm nor exclude.

**Rig note.** In the local runs of this session's rig the sandbox's agent proxy printed an `[agent-proxy]` note of three refused connections to the live origin, matching the three arms (one context navigation each); the runner's log has no such note. The rig's page requests were counted (1 served, 0 aborted per arm). The cause is not established; one candidate is a browser preconnect.

**Consequence recorded, and what was not done.** The cause of row G's one MISMATCH is **not established**. The `arb` helper, and with it G, H, J and K, was **not changed**, and no harness, test or workflow file was touched after `e30efb38`. The reason is the rule the probe declared before it ran: a cause not shown at 95% or better is reported as it is, and a change made on it could not be told from chance by the next run (one run, one row per mutant). The candidate fix is recorded so it is not re-derived: replace the interval in `arb` with the observer form, the text of the probe's `arbObserver` (`ARB_G2`: it applies the bar, captures the page's own serialization of it once, and restores in the microtask after any write to a style or a child list). Its windows measured 0.1 to 0.3 ms against medians of 32 and 72 ms and maxima of 281 and 644 ms for the interval. H, J and K share the helper and its exposure; the probe measured G and G2 only. Part 4 has the triggers.

## Part 4 — not established, and what would settle each (Rule 74)

| open item | blocked by | unblocked when | command that settles it |
|---|---|---|---|
| the engine does not enforce WHICH assertion failed: V14 and V15 share one declared set, so a swapped pair reads as declared (the `V14:V15` sabotage is exactly that, and the rig, not the engine, caught it). The reason is pinned in the rig and read by the reader script from the runner row | not built (touch-only: this order was two mutants) | a session adds an optional `why` per mutant (a prefix the row's `reasons` entry must start with), a pure helper, self-test checks, and engine-proof entries that break each; estimate 60 to 90 minutes plus one runner run of 15 to 30 | the engine proof reads the new check red for a swapped `why`, and `node outbox/layer3-mutation-2026-12-03.mjs --self-test` passes; the next runner row for V14 and V15 carries `why` as read |
| a day with no `.game-card` makes F16 skip, so V14 and V15 would read MISMATCH and the coverage line would name F16 (the same exposure as F05 and F14) | data, not code | any run on a day that has cards (every F16 run of 2026-12-10 had them) | read the row: F16 `red` under V14 and V15, not `skipped`; `node outbox/layer3-f16-mutants-read-2026-12-10.mjs <result.json>` |
| the model page is not the deployed page (the sheet's stylesheet, the thread section, the final-state branch and the page's other timers are not in it) | by design | the runner row of Part 3 is the deployed-page proof, and it read as declared | the row's `reasons.F16` for V14 and V15 |
| the cause of row G's one MISMATCH (G read as declared in 8 of 8 earlier results; the probe read CONSISTENT, NOT OBSERVED with 0 misses in 88 G loads) | the window is reachable (up to 644 ms measured) and was not hit on one runner and one evening; the failing run recorded no per-test output | any of: G reads MISMATCH in a second engine run (then it reproduces: read that row and run the probe the same day); the probe is dispatched on an evening with a free game (the page's own bar is then shown and written more often); an engine run records F06's console output per mutant (nothing records it today) | `gh workflow run layer3-arb-race-probe.yml`, then read the committed result's `verdict:` line: `ESTABLISHED` means apply the candidate fix (Part 3b) and re-run `layer3-mutation.yml` for 30 of 30 |
| H, J and K build their bar with the same interval helper and share G's exposure; the probe measured G and G2 only | not measured | the helper is replaced by the observer form (after ESTABLISHED, or with the next engine change so one runner run proves both) | the next engine run's rows for G, H, J and K; `node outbox/layer3-f16-mutants-read-2026-12-10.mjs <result.json>` prints every row that is not as declared on its last lines |
| `scripts/check-probe-wpt.mjs` scans root `*_probe.js` only, so a Layer 3 test that clicks without `?wpt` is not caught; F12, F15 and F19 wait for a selector only; the false delegation comment in `src/legacy/field.js`; the natural-race sample is one runner | unchanged by this session | as in Part 5 of `outbox/cc-session-2026-12-10-f16-dialog-race.md` | as there |

The first row of Part 5 of the F16 dialog session's document (F16 has no mutant) is **superseded by this session**: V14 and V15 exist, and Part 3 is their runner read. That document is left as recorded.

## Part 5 — state at the end of this session

- **origin/main before this commit:** `0f698a2b`; branch `main`; the working tree held only this commit's files.
- **Verified, and how far.** V14 and V15 on a runner, as declared (run 48640514657: one run, one runner, one evening); F16 `passed` in the control, in N0 and in 28 other rows. On a model page: 4 of 4 arms and five sabotages as declared. The engine proof: 65 of 65 mutants, 45 of 45 checks seen failing. The result reader: 17 of 17 checks on the real file, and its self-test (sixteen edited copies, 17 of 17 checks seen failing). The push runs of `e410d965` and `e30efb38` ran Layer 3 with F16 unmutated and passing.
- **Not established.** Row G's cause (Part 3b, Part 4). Nothing is STAGED: no feature waits on a deploy, and no client or relay consumer is involved.
- **CI of this session's pushes.** `e410d965`: Smoke Test + Live Verify 48640485619 `success` (Layer 3 `38 pass · 0 fail · 4 skip · 0 flaky`), Desktop Chrome 48640485628 `success`, Desktop Safari 48640485671 `success`. `e30efb38`: Smoke Test + Live Verify 48648171931 `success` (job 149520594506: Layer 3 `38 pass · 0 fail · 4 skip · 0 flaky`, Playwright's own totals `38 expected · 0 unexpected · 4 skipped · 0 flaky`, F16 passing in 4.5 s), Desktop Chrome 48648171985 `success`, Desktop Safari 48648171906 `success` (both legs and the summary job, read 21:22Z). The probe's result commit `0f698a2b` carries the skip directive and has 0 workflow runs for its SHA, read from the API.
- **Estimates against measurement.** The workflow comment's 15 to 30 minutes for the engine against 17 min 52 s for its step. My estimate for the probe's measuring step was 11 to 16 minutes and it took 5 min 9 s.
- **No follow-up armed.** A second engine run, or a repeat of the probe, would leave the cause open in either outcome (n = 2), so neither is a done condition for it; Part 4 lists the events that would settle it. The next dispatch of `layer3-mutation.yml` for any reason reads G at no extra cost: run the reader on its result.
- **Next, if the owner wants it:** nothing is owed on the order. The one open build is the candidate fix for G, H, J and K, which waits for its trigger in Part 4.
