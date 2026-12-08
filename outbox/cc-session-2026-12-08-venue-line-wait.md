# CC session 2026-12-08: the evening engine re-run read, the venue-line wait built (Task 12) and proven on the deployed page

**Date:** 2026-12-08 UTC (the evening of 2026-12-07 ET, 9:20 PM to about 10 PM)
**Scope:** jubilant-bassoon: `field_browser.test.js` (one helper, one call, one new no-network test group holding S09 and S10), one mutation harness and its kept results, docs. No page code, no deploying file, no `SW_VERSION` change (2026-12-07c).
**Instruction:** the scheduled re-run this session armed on 2026-12-07 (`trig_01Vvj2ht7MhHGYNxJ5vP4vA8`, fired 2026-12-08T01:40:35Z; its stored prompt is the Rule 87.3 refuting run written in Task 12 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`), under the owner's standing orders (BUILD-ON-A, Rule 100, Rule 90, "no fallbacks, only fixes", direct commits to `main`). The earlier part of this session is `outbox/cc-session-2026-12-07-client-red.md`.

## Result

**Task 12 is built and closed: the venue wait is proven offline, on the deployed page and under mutation. The engine's own coverage line reads 22 of 28 because six drama and combined mutants hit an extra red, F03 on the NBA scoreboard route's 403, which is the owner's held decision and not the wait.**

1. **The engine's first evening run read 23 of 28.** Run 47964627537 (dispatch, head `a896e0c`, job 147135323302, 01:41:14Z to 01:54:48Z, conclusion `failure`), read from the committed `outbox/layer3-mutation-result-2026-12-08-47964627537-1.txt`:
   `coverage: 23 of 28 mutants as declared (0 not judged, 0 not applied); control red: none; control skipped: F14; tests shown red by at least one as-declared mutant: F02 F03 F04 F05 F06 F10 F13 F14 P3-01 P3-04 L1-02 L2-01 L2-04 T2-03 of F02 F03 F04 F05 F06 F10 F13 F14 P3-01 P3-02 P3-04 L1-02 L2-01 L2-03 L2-04 T2-03`.
   Recomputed from its `.json` (`scratchpad/recompute-engine-and-probe.mjs`, output kept): the control passed P3-02 and L2-03; all 28 mutant runs, the no-op N0 among them, skipped both; V7 to V11 (the drama mutants) were judged as declared; V4, V5, V6, V12 and V13 were MISMATCH, each because P3-02 or L2-03 was among its declared red tests and had skipped.
2. **The same evening's timing probe says why.** Run 47964631214 (dispatched in the same minute, `success`, manifest `outbox/card-data-timing-2026-12-08T0142Z-47964631214-1.json`, `coverage: 5 of 5 loads observed; patterns: chips-after-cards 5`). Recomputed from `timeline.firstSeen` and `changes` (the probe samples every 250 ms): in 5 of 5 loads the page had 12 cards, 7 drama lines and 0 venue lines at the first card + 3000 ms, which is where `expectLineShown` reads; the venue line, the Golf card's (`Hero World Challenge`, `data-streams` 3), was first seen 1527, 270, 520, 520 and 519 ms after that read; the final state in all five was 13 cards, 3 chips, 1 venue line, 11 drama lines.
3. **The rule's wording and what I did with it.** The rule written for this evening said to build the wait if the venue mutants stayed MISMATCH "with P3-02 or L2-03 skipped in the control". The control did not skip them; every mutant run did. What the rule was written to detect (a read that falls before the line) is shown by N0, an unmodified page that skipped both tests, and by the probe, so I built on that and said so in the commit message. Stated here as a departure from the rule's letter.
4. **Built (`ba73536`, pushed 02:18Z).** `awaitVenueLine(page, id, capMs)` waits at most `VENUE_LINE_WAIT_MS` (15000 ms) for a `.venue-line` to exist, not to be shown, and prints `<id>: waited N ms (cap M ms) for a .venue-line: one is on the page | none appeared`. `expectLineShown` calls it for `.venue-line` only, between `awaitReady(page, 3000)` and `linesAt`. A line that exists and is hidden still fails (the judge's rule); a page that never draws one still skips, after the cap. `field_browser.test.js` +109 lines, no line removed.
5. **Proven offline, with a harness that failed first.** S09 (five real pages by `setContent` and two stubbed errors) and S10 (the wiring read from the file's own source) pass; `outbox/venue-line-wait-mutation-2026-12-08.mjs` breaks each rule on purpose: `coverage: 29 of 29 runs (28 mutants, 1 control); anchors unique and applied: 28 of 28; 29 of 29 behaved exactly as declared; 25 of 25 non-equivalent mutants turned exactly their declared rows red; 3 equivalent survivors declared; each row shown red by at least one as-declared mutant: Q01 true, Q02 true, Q03 true, Q04 true, Q05 true, Q06 true, Q07 true, X01 true, X02 true, X03 true, X04 true, X05 true, X06 true`. Its first two runs mismatched and are kept next to the final one (below).
6. **Proven on the deployed page.** Run 47969794732 (push of `ba73536`, created 02:18:59Z, `completed/success`: static job 147152688640, live smoke 147154526760, Layer 1 147154526798, Layer 3 147155559496, the bot's state commit 147156584543). The Layer 3 job (02:25:11Z to 02:27:23Z), read with the documented command (`gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147155559496/logs | sed -E 's/^[^ ]+Z //' | grep -a -E "^(P3-02|L2-03):"`), prints two lines:
   `P3-02: waited 540 ms (cap 15000 ms) for a .venue-line: one is on the page`
   `L2-03: waited 164 ms (cap 15000 ms) for a .venue-line: one is on the page`
   and P3-02 and L2-03 each **passed** (6.7 s and 5.6 s) where they skipped in Layer 3 jobs 146773639324, 146775964240 and 146878846057, and in 28 of the engine's 29 runs of this evening (the control, which passed them, was the one run whose page had the line at the read). All six viewport line tests passed. Totals: `37 pass · 0 fail · 4 skip · 0 flaky; Playwright's own totals 37 expected · 0 unexpected · 4 skipped · 0 flaky`; the four skips are F14, F15, F17 and F21; S08, S09 and S10 print their lines and pass; F05 and F13 still wait for their carrier (`waited 1876 ms` and `waited 1620 ms`) and judge `1 of 13 cards were given a bundle and drew 3 chips; 12 were given none`; the dead NBA route is named 0 times; 0 log lines start with a red mark. The two waits (540 ms and 164 ms) fall in the range the probe measured (270 to 1527 ms, sampled every 250 ms), one below its minimum: the probe's loads ran one at a time and Layer 3's run four at once.
7. **The engine's re-run on the wait read 22 of 28; the venue mutants are judged.** Run 47969956584 (dispatch 02:20:09Z, head `ba73536`, job 147153253155, 02:20:13Z to 02:35:35Z, conclusion `failure`; the result is committed by the workflow's bot as `ba9a016`: `outbox/layer3-mutation-result-2026-12-08-47969956584-1.{txt,json}`). The coverage line, verbatim:
   `coverage: 22 of 28 mutants as declared (0 not judged, 0 not applied); control red: none; control skipped: F14; tests shown red by at least one as-declared mutant: F02 F03 F04 F05 F06 F10 F13 F14 P3-01 P3-02 P3-04 L1-02 L2-01 L2-03 L2-04 T2-03 of F02 F03 F04 F05 F06 F10 F13 F14 P3-01 P3-02 P3-04 L1-02 L2-01 L2-03 L2-04 T2-03`.
   - **What the wait changed.** The control passed P3-02 and L2-03 again and so did every run that does not hide a venue line; V4 (P3-02, L2-03), V5 (P3-02) and V6 (L2-03) are now `as declared`, and V12 and V13 are red on P3-02 and L2-03 as declared. The list of tests shown red by an as-declared mutant went from 14 of 16 (no P3-02, no L2-03) to 16 of 16.
   - **The six misses, investigated (Rule 77).** V8, V9, V10, V11, V12 and V13 each differ from their declared set by one extra red, F03 (V10 also F10), and by nothing missing (the command and its output are under "The reading, reproducible" below). In each, the reason is `Non-2xx responses no KNOWN_RESPONSES entry accounts for … ["403 https://field-relay-nba.jeffunglesbee.workers.dev/nba/liveData/scoreboard/todaysScoreboard_00.json"]`. That is the held NBA route (`field-relay-nba` `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, "the direction is the owner's"), and that CC-CMD predicted it: "a day that reaches one of them can turn F03 or F10 red again with the same 403". Measured at about 02:37Z with `probe_relay_route`: `/v2/games?sport=nba&date=2026-12-07` listed IND–MIA `final` and TOR–CHA (Q4), CHI–BKN (Q3) and NO–GS (Q3) `live`; `/nba/liveData/scoreboard/todaysScoreboard_00.json` answered 403 `nba returned 403`. `fetchNBAScoreboard()` (`src/legacy/field.js` line 36838) is not gated, is called from `fetchNBAPBP` (36995) and from the post-game box-score trigger (43080), and `RELAY_BASE` (15555) and `NBA_CDN_RELAY` (17046) are the same string; F03 runs without `?debug=1`, where the A758 gate is in force, so by elimination the reader is `fetchNBAScoreboard()`. Not shown: the moment the page first called it (the engine prints each verdict at the end, with no per-run time) and which of the two paths fired.
   - **With the undeclared F03 and F10 reds set aside, 28 of 28 mutant runs match their declared sets.** That is my recomputation and not the engine's verdict, and it re-declares nothing: the engine's line above stands as printed.
   - **Time.** Job 15 min 22 s against the previous run's 13 min 34 s; the mutation step 12 min 58 s against 11 min 25 s. The workflow's comment ("21 minutes worst case", timeout 45 minutes) holds on a day with a venue line; a no-line day is not measured.
   - **No second re-run.** Two retries were allowed in the window; one was used. A third full run (about 15 minutes) while an NBA game is live or final would show F03 again, and a clean 28 of 28 needs a window with a venue line and no NBA final or live game, neither of which I control. The owner's (a), (b) or (c) removes the second condition.

### The reading, reproducible (Rule 89)

Observed red set against each mutant's declared set, from the committed `.json`; it prints a row only where they differ. On the first evening run (47964627537) and then on the re-run (47969956584), run from the repo root, 2026-12-08:

```
for N in 47964627537 47969956584; do node -e 'const E=JSON.parse(require("fs").readFileSync("outbox/layer3-mutation-result-2026-12-08-"+process.argv[1]+"-1.json","utf8"));for(const r of E.rows.slice(1)){const red=Object.entries(r.statuses).filter(([k,v])=>v!=="passed"&&v!=="skipped").map(([k])=>k);const x=red.filter(k=>!r.declared.includes(k)),m=r.declared.filter(k=>!red.includes(k));if(x.length||m.length)console.log(process.argv[1],r.id,"extra:",x.join(" ")||"-","missing:",m.join(" ")||"-")}' $N; done
```

```
47964627537 V4 extra: - missing: P3-02 L2-03
47964627537 V5 extra: - missing: P3-02
47964627537 V6 extra: - missing: L2-03
47964627537 V12 extra: - missing: P3-02 L2-03
47964627537 V13 extra: - missing: P3-02 L2-03
47969956584 V8 extra: F03 missing: -
47969956584 V9 extra: F03 missing: -
47969956584 V10 extra: F03 F10 missing: -
47969956584 V11 extra: F03 missing: -
47969956584 V12 extra: F03 missing: -
47969956584 V13 extra: F03 missing: -
```

(The five rows of the first run are the venue tests skipping; the six of the re-run are the NBA route's 403. Not one row is a missing red in the re-run.)

## HEAD progression and smoke

Client start of this part: `a896e0c` (the head the engine run read). Between it and my commit, two bot commits landed: `ff08454` (the timing probe's manifest) and `c1ce8f3` (the engine's result).

| commit or path | what changed |
|---|---|
| `ba73536` | `field_browser.test.js` (`awaitVenueLine`, its call in `expectLineShown`, S09, S10); `outbox/venue-line-wait-mutation-2026-12-08.mjs`; its results (final, run 2 as `-run2.txt/.json`, run 1 as `-run1-partial.txt`). 7 files, 1517 insertions. |
| `ef6d8c0` | the bot's `FIELD-CURRENT-STATE.md` line after the push (not mine). |
| `ba9a016` | the workflow's bot commits the re-run's result, `outbox/layer3-mutation-result-2026-12-08-47969956584-1.{txt,json}` (not mine). |
| `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, this file, `HANDOFF.md` | Docs: the masked-reds CC-CMD gets "Status addendum 2026-12-08, part 4" and its Status line a dated update; HANDOFF a new entry. |
| field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` | One docs commit in that repo (path-named; see "Reading the landing"): an addendum with tonight's measurement of the held route, written under BUILD-ON-A. |

Smoke: `1221 passed, 0 failed` (`node smoke.js index.html`, 2026-12-08; `smoke.js` last changed in `46fc3a7`, so the figure is the one of 2026-12-07). `SW_VERSION` 2026-12-07c at the start and at the end; no commit of this part touches `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc`.

## What was read, and from what

- **The trigger's stored prompt** (the turn that fired it): fetch and rebase, dispatch the engine, dispatch the probe in the same minute, read the committed result, quote the `coverage:` line verbatim, decide (a), (b) or (c). Branch (b) applied with the departure stated in Result 3.
- **The two committed artifacts**, recomputed with one script whose output is kept (`recompute-engine-and-probe.out` in the scratchpad): the counts in Result 1 and 2. A first draft of that script read the manifest's `changes` as arrays and threw; the manifest's entries are objects (`t`, `cards`, `chips`, `chipsNamed`, `venueLines`, `dramaLines`, `ready`) and `timeline.firstSeen` holds the first-seen times, which is what the figures above use.
- **The code that reads.** `expectLineShown` calls `cardsRendered` (first `.game-card`, 15 s cap) and then `awaitReady(page, 3000)`; so the read is the first card + 3000 ms, not the sentinel + 3000 ms (corrected in item 6 of the masked-reds addendum's corrections list on 2026-12-07). `awaitStreamCarrier` is the model for the new helper.
- **The harnesses that read the test file as text.** Eight earlier ones (`layer3-cdp-probe-wiring-proof`, `layer3-chip-mutants-rig`, `layer3-surface-step-blindspot`, `layer3-viewport-mutants-rig`, `layer3-window-print-mutation`, `openf1-429-entry-mutation`, `stream-chips-oracle-mutation`, `viewport-line-reading-mutation`). Seven mutate the test file by anchors and each aborts with exit 2 when an anchor does not occur exactly once (read in each file today: `grep -n -i -E "abort|not once|exactly once|!== 1"`); the eighth, `layer3-surface-step-blindspot-2026-12-03.mjs`, reads the workflow's step and throws on its own anchor.

## Corrections to my own earlier statements (Rule 100)

1. **"Drama lines on 11 of 13 cards at the first card"** was a figure I held for part of this turn and did not publish (`git grep` found it in no file). Recomputed from the manifest: 7 drama lines at the first card and at the read (12 cards), 11 after the Golf card arrived (13 cards). The 11 is the final count, not the count at the read.
2. **Harness run 1** (stopped after 5 of 27 mutants): H1, H2, H3 and H5 mismatched by naming Q07 as well as their own rows. My row parser read the whole Playwright error message, which carries a code frame, and the frame shows the line that pushes Q07. It now reads only diff lines that start a received entry. The harness was the defect; no declared set changed. Files kept: `outbox/venue-line-wait-mutation-result-2026-12-08-run1-partial.txt`.
3. **Harness run 2** (27 of 28): T14 (default cap 1000) turned nothing red, because S10 pinned the constant and not the default parameter that its row X06 says it pins: the test was weaker than its own row. And no mutant turned Q06 red. Fixed: X06 also reads the signature; S09's `run` records a wait that throws as a row; H11 added and declared before run 3. Files kept: `-run2.txt`, `-run2.json`.
4. **An anchor collision in another harness.** I first wrote the helper by copying `awaitStreamCarrier`'s lines; three anchors of `stream-chips-oracle-mutation-2026-12-07.mjs` (`wRethrow`, `wFound`, `wClock`) then matched twice. Found by a one-off check of each harness's literals against the old and new test file, before any run, not by running them. The helper's variable names were changed (`began`, `appeared`, `err`, `capMs`); the check then found 0 collisions in the eight harnesses, and the stream-chips harness rerun printed its committed rev2 result (48 of 48). The check is a scratch script and is not committed (not tested by a failing mutant, so not offered as a gate); a collision is loud at the next re-run of a harness, not silent, because each aborts on it.
5. **My own premise for the cost on a no-line day.** The commit message says each of the two venue tests waits the cap, about 15 s, in parallel, against the 60 s test timeout, "an estimate until a no-line day runs it". It is still an estimate; this evening had a Golf row.

## Not verified and not determined (each with the command that would answer)

- **The `none appeared` path on a deployed page.** S07 (F05/F13's wait) and S09 run it offline; no deployed page has run it for either wait. Unblock: a Layer 3 job on a day with no venue line anywhere (no Golf row); verify with the documented read, expecting `P3-02: waited 15xxx ms (cap 15000 ms) for a .venue-line: none appeared`, a skip, and a test time near 22 s.
- **What a no-line day costs the engine.** Each of its 29 runs would add up to the cap to the two venue tests; the workflow's comment says 21 minutes worst case and its timeout is 45 minutes. The measured run of this evening is in Result 7.
- **Whether the page hides a venue line at any viewport.** That is what V4, V5, V6, V12 and V13 ask, and Result 7 is their first reading.
- **Why L2-03 was red in V13 of run 47845145291.** Still a fit to five probe loads (item 6 of the masked-reds addendum's corrections list); the V13 row in Result 7 is the next reading of it.

## Integration state (Rule 65)

- **`.venue-line` on game cards.** Producer: the Golf legacy row, drawn after the data-ready sentinel (the timer block of `fetchSchedule` in `src/legacy/field.js`; per the probe the first chip, the first named chip and the `.venue-line` appear together). Consumer: `awaitVenueLine` and `expectLineShown` in `field_browser.test.js` (P3-02 and L2-03). Status: VERIFIED on the deployed page (job 147155559496, Result 6). Known mismatch: none. No relay contract is involved.
- **The wait helper.** Producer: `awaitVenueLine`; consumer: `expectLineShown` only (S10 row X04 pins one caller). Status: VERIFIED offline (S09, S10, harness 29 of 29) and on the deployed page.

## Residuals

- **Observation, not changed (Rule 69):** `.github/workflows/layer3-mutation.yml` lines 62, 63 and 72 commit the engine's results as `Layer Suites Probe` with the message `layer suites probe result` and the skip directive (copied from `layer-suites-probe.yml`, line 104); `git log --author "Layer Suites Probe"` therefore lists both workflows' results. Cosmetic; find the engine's by path.
- **The workflow's own comment** (`layer3-mutation.yml`, "29 runs of 16 tests", the 21-minute worst case) was written before this wait existed; Result 7 has the measured time.
- **No gate runs the harnesses that read the test file** after a change to it; the cost of that is a harness aborting at its next run (exit 2), not a false pass. Not filed or built.
- Owner decisions, three, unchanged: Q1 of `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` (recommendation (a)); options (a), (b), (c) of the relay's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`; Q1 of `docs/CC-CMD-2026-12-07-ratchet-before-push.md`. Two more from the featured-card session: Q1 and Q2 of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`.

## Gates run on the tree that was committed (2026-12-08)

The numbers are the scripts' own printed lines, not mine.

- `node smoke.js index.html`: `1221 passed, 0 failed`. `node field_unit.js`: `103 passed, 0 failed`. `node field_smoke.js index.html`: exit 0.
- The doc gates of the static job, each self-test then run, all exit 0, with this file and the other docs staged: `check-ruled-out-terms` (`COVERAGE: 5590 tracked files, 5128 exempt (docs/, outbox/, this file); the other 462 were checked by name and, when text, by content` and PASS), `check-doc-citations` (`PASS  every anchored citation resolves`, `PASS  bare citations do not grow (budget 26)`), `check-exposed-secrets` (PASS), `check-no-literal-secret-writes` (`146 workflow(s) scanned`, `PASS  no workflow installs a credential from a literal`), `check-session-docs-indexed` (`checked 17 session doc(s) from the last 14 day(s) (of 167 in outbox/ overall) against HANDOFF.md`, PASS).
- The Rule 99 ratchet, the CI step's own commands against the relay at its origin/main (`9f2c29d`), in a directory named `field-relay-nba`: `node scripts/mutate-absence-collapse-ratchet.mjs` printed `all mutations applied and caught; none reported a pass`; `node scripts/check-absence-collapse.mjs . <relay> --require=src/legacy/field.js --require=field-relay-nba/src/index.js --baseline=docs/absence-collapse-baseline.json --baseline=<relay baseline>` printed `ratchet OK`.
- This part's own harness, `outbox/venue-line-wait-mutation-2026-12-08.mjs`, was run from the repo root before `ba73536` was committed: `29 of 29 runs as declared` (its committed result). The one-off anchor check over the eight earlier harnesses printed `0 were unique before and are not now` for each of the eight.

## Reading the landing

No hash is written here for the commits that land with this file. For each path in the HEAD-progression table, `git log --format=%h -1 -- <path>` names its commit, and `git show origin/main:<path> | cmp - <path>` exits 0 when the file on origin/main is byte for byte the file in the working tree.

## Part 2 (2026-12-08, from the 05:10Z control to the clean-window push): the NBA scoreboard route's history measured, the control read, recommendation (c) withdrawn

**Date:** 2026-12-08 UTC, about 03:00Z to 14:30Z (the night and morning of 2026-12-07 and 2026-12-08, ET)
**Scope:** docs in this repo (this part, part 6 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, one HANDOFF entry). Elsewhere: field-relay-nba docs (`900e71c`, `36a8bc2`) and field-laboratory outbox evidence (`aff2072e`, `bc59fce1`, `5e67f27d`). No page code, no deploying file, no `SW_VERSION` change (2026-12-07c).
**Instruction:** "Fix the client red" (built and proven on 2026-12-07, recorded in `2e6ee66`), under the owner's standing orders (BUILD-ON-A, "Automate follow-ups", Rule 87.3, Rule 100, Rule 91). Two stored follow-ups ran in this window. `trig_01XDS7CyYEgi3vWEkhw6JZcZ` fired at 2026-12-08T05:10:28Z and produced the control of part 5. `trig_01TrDRFR47rEZBgA6KMFjCfw` was stored at 05:51Z for 09:20Z and fired at 09:20:28Z; it reached this session at 14:07:37Z after the worker restarted, and ran after the owner's message "Retry", which I read as "run the missed follow-up".

### Result

1. **The control of part 5 was red, with no game live.** Run 47992500873 (head `d3ee7b1`, docs only), Layer 3 job 147230562162: `35 passed`, `2 failed` (F03, F10), `4 skipped`; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147230562162/logs | grep -a -c todaysScoreboard_00.json` prints 8. VERIFIED from the job log. The follow-up's stated condition was "no NBA game live or final" and its pre-check tested `live` only; four finals were on the board.
2. **What asks, and how often.** `checkForNewFinals()` sends one `fetchNBAScoreboard()` per newly final NBA game, and `fetchNBARelayScores` adds one on builds without `9278e0c`; the count fits all 7 Layer 3 jobs that name the route (field-laboratory `outbox/nba-scoreboard-route-series-2026-12-08-layer3-entries.txt`, regenerated by the `-layer3-entries.sh` beside it). VERIFIED by code enumeration, the counts and a headless-browser burst (4 requests 1 to 2 ms apart). Not captured: the stack of any request (unblock: a runner page with a one-line wrapper that logs `new Error().stack` inside `fetchNBAScoreboard()`, on a day with a newly final NBA game; not built, because the owner's choice among (a), (b) and (c) decides whether those callers stay).
3. **The route's status over time.** PROBE A in the relay's `deploy.yml` read 403 on 21 readings (2026-11-23T03:23:50Z to 2026-12-01T14:05:13Z), 200 on 22 of 22 (2026-12-01T19:05:39Z to 2026-12-07T04:08:02Z, 5 d 9 h) and 403 from 2026-12-07T05:27:03Z on, the last window by four kinds of reader. Coverage: the newest 60 of 1,173 completed `deploy.yml` runs, 44 with a PROBE A line (field-laboratory `bc59fce1`). VERIFIED for those runs; why the route changes state is not determined.
4. **Recommendation (c) withdrawn, (b) labelled.** Part 5 and the HANDOFF said (c) on the premise that the route is dead; the series refutes the premise. One final game's ESPN summary (event 401937103) carried quarter scores that sum to the final and per-player points, rebounds and assists for both teams (field-laboratory `5e67f27d`). VERIFIED for that game. The choice stays the owner's; the relay CC-CMD's Status is unchanged.
5. **The clean-window control is this part's own push.** Board read at 14:08Z: two NBA games, both `pre`. STAGED until its Layer 3 job is read; the result is appended to part 6. Unblock: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<id>/logs | grep -a -c todaysScoreboard_00.json`, expecting 0, with F03 and F10 passing.

### HEAD progression and smoke

| repo | progression |
|---|---|
| jubilant-bassoon | `d3ee7b1` (the docs push of part 5, 05:12:35Z, the control) to `188cee9` at 14:08Z (four runner probe commits between, all outbox files), then this part's push (no hash written; see "Reading the landing" above) |
| field-relay-nba | `900e71c` (TASK 0 addendum), `78cefc1`, `36a8bc2` (05:55:51Z, "UPDATE 2026-12-08 (later still)": 50 lines added, none deleted; Repo guards run 47998102375 `success`), then `d9183a9` at 14:08Z (runner commits between) |
| field-laboratory | `aff2072e` (TASK 0 proof), `bc59fce1` (8 files: the route series and the Layer 3 entries), `5e67f27d` (ESPN's final-game summary), then `2339cc18` at 14:08Z (runner commits between) |

Smoke: `1221 passed, 0 failed` (`node smoke.js index.html`, 2026-12-08, run before the commit). `SW_VERSION` 2026-12-07c at the start and at the end; no commit of this part touches `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc`.

### Corrections to my own earlier statements (Rule 100)

1. **"Every reading of the scoreboard or standings route is a 403"** (the relay CC-CMD's entry of 2026-12-08, and the HANDOFF's "dark today") described a snapshot. The 2026-12-03 reading was the standings route, and the scoreboard route answered 200 on 22 of 22 readings between 2026-12-01 and 2026-12-07.
2. **"My recommendation is (c)"** (part 5, HANDOFF "2026-12-08 (ET)"): withdrawn, as above.
3. **"F03 and F10 run without `?debug=1`"** (part 5): F10 loads `LIVE_URL + '?debug=1'` (`field_browser.test.js` line 516). The gate is `FIELD_DEBUG` in localStorage, which neither test sets. The conclusion drawn from it stands.
4. **The follow-up's expectation "green when no NBA game is live or final"**: its pre-check tested `live` only, and the case that ran was no game live with four finals.

### Not verified and not determined (each with the command that would answer)

- **Why the route changes state.** Each relay deploy and each `scoreboard-probe.yml` run adds one reading; the cause is not shown by any of them.
- **Whether the 02:25Z push run 47969794732 (games live, green) made no request or got a 200.** Its Layer 3 job log, read with the documented command, would show the entries; it was not read for this part.
- **Whether a push made with no NBA game final or live is green.** Result 5.
- **ESPN's fields for overtime, live play for both teams, on-court flags and stint plus-minus.** Unblock: the read-only probes that a build of (b) starts with, `probe_relay_route` on `/espn-summary/sports/basketball/nba/summary?event=<id>` for an overtime game and a live game.
- **What a user's browser outside the four reader kinds gets.** No command from a runner answers it.

### Integration state (Rule 65)

- **The NBA CDN scoreboard route** (relay `/nba/liveData/scoreboard/todaysScoreboard_00.json`; client consumer `fetchNBAScoreboard()`, called from `fetchNBAPBP` and `checkForNewFinals()`). Status: 200 in some windows and 403 in others, so UNVERIFIED as a stable contract; the choice among (a), (b) and (c) is the owner's. Known mismatch: none in field names.
- **The relay's `/espn-summary` route** (client readers `fetchESPNWinProb`, `fetchRosterAdvantage` and the Night Owl leaders). Status: VERIFIED for one final game's fields; STAGED for the open fields above.

### Residuals

- Owner decisions, unchanged in number: options (a), (b) and (c) of the relay's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, with (b) now labelled as the recommendation; Q1 of `docs/CC-CMD-2026-12-07-ratchet-before-push.md`; Q1 of `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` (recommendation (a)); Q1 and Q2 of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` (recommendations (a), (a)).
- Until the NBA choice is made, a Layer 3 job or engine run made while an NBA game is final or live can be red on F03 or F10 for the same 403.

### Gates run on the tree that was committed (2026-12-08, Part 2)

The numbers are the scripts' own printed lines, not mine.

- `node smoke.js index.html`: `1221 passed, 0 failed`. `node field_unit.js`: `103 passed, 0 failed`. `node field_smoke.js index.html`: exit 0.
- The doc gates of the static job, each self-test then run, all exit 0, with this part and the other two docs edited: `check-ruled-out-terms` (`COVERAGE: 5605 tracked files, 5143 exempt (docs/, outbox/, this file); the other 462 were checked by name and, when text, by content` and `PASS: nothing in this repository outside its records mentions Whoop.`), `check-doc-citations` (`PASS  bare citations do not grow (budget 26)`), `check-exposed-secrets` (PASS), `check-no-literal-secret-writes` (`146 workflow(s) scanned`, PASS), `check-session-docs-indexed` (`checked 17 session doc(s) from the last 14 day(s) (of 167 in outbox/ overall) against HANDOFF.md`, PASS).
- The Rule 99 ratchet, the CI step's own commands against the relay at its origin/main (`d9183a9`), in a directory named `field-relay-nba`: `node scripts/mutate-absence-collapse-ratchet.mjs` printed `all mutations applied and caught; none reported a pass`; `node scripts/check-absence-collapse.mjs . <relay> --require=src/legacy/field.js --require=field-relay-nba/src/index.js --baseline=docs/absence-collapse-baseline.json --baseline=<relay baseline>` printed `ratchet OK`.

### Part 2, result 5 read (appended after the push, about 14:40Z)

Run 48079618983 (the push of the commit that carries this part) concluded `success`. Its Layer 3 job 147533106142 (14:30:38Z to 14:36:18Z): `35 passed (53.4s)`, 0 failed, `6 skipped`; `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147533106142/logs | grep -a -c todaysScoreboard_00.json` prints 0; F03 (5.6 s) and F10 (2.1 s) passed. So result 5 above is VERIFIED: a push made with no NBA game final or live is green, with the route answering 403 when read about two minutes after the job. Coverage: one job of one push. Part 6 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` holds the full reading.

The same job also shows, for the first time on a deployed page, the path that "Not verified and not determined" in Part 1 listed: P3-02 `waited 15003 ms (cap 15000 ms) for a .venue-line: none appeared` and L2-03 `waited 15004 ms (cap 15000 ms) for a .venue-line: none appeared`, both skipped, on a page with 30 cards and no venue line. The estimate in Corrections item 5 of Part 1 (each of the two tests waits the cap, about 15 s, in parallel) now has a measured case: 15 s each. Not shown: why no card carried a venue line that morning.

## Part 3 (2026-12-08, 16:51Z to about 21:05Z): the NBA box score moved to ESPN's summary (`4d56897`), the chrome inventory's comment scanner replaced (`d39eb4a`), the NBA suffix names fixed (`41fe774`), and what each proof does not show

**Scope:** jubilant-bassoon `src/legacy/field.js` and its synced `index.html`, `field_utils.js`, `sw.js`, `smoke.js`, `field_unit.js`, `scripts/check-chrome-inventory.mjs`, `docs/chrome-inventory.txt`, outbox harnesses and results, docs. field-laboratory: outbox proofs only. No relay code in this part; the relay's own work of the same evening (the executor for the two STAGED rows) has its own session doc in field-relay-nba.
**Instruction:** the owner's "B" (option (b) of field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`), then "go with best recommendations for nba route choice" (about 16:10Z). The suffix names and the chrome inventory were found by this build and are in scope under BUILD-ON-A and "filing is not the work".

### Result

1. **(b) is built.** `4d56897` (16:59Z, SW `2026-12-08e`). The client takes the NBA event id from the game (`_gameId`, then `_id`, `espn:<digits>`) and reads the box score from the relay's existing `/espn-summary/sports/basketball/nba/summary?event=<id>` through one reader (`fetchNBAEspnSummary`) and one shaper (`shapeNBAEspnBox`, the same text in `field_utils.js` and the page; A762/H1 compares them). No relay change and no fallback. Eleven names are retired and none is left on the page (A762/S1); `todaysScoreboard_00.json` is read in one place (A762/S2). Smoke went from 1252 passed (measured on an export of the parent `2af8772`, 21:0xZ) to 1275 passed, 0 failed (A491 retired, A762 added with 24 assertions); units 140 passed; the Rule 90 harness `outbox/nba-espn-box-mutation-2026-12-08.mjs` 86 of 86 rows as declared. What ESPN cannot supply stays STAGED: on-court players and the stint figure (thresholds U0 to U3, relay CC-CMD section 6).
2. **The deploy gate went red on `4d56897`**, run 48112791769, step 27 (the chrome inventory), on glyphs the commit did not add. `bodyOf` removed block comments with a regex that paired the first `/*` it met with the next `*/` anywhere after it, so a `/*` inside a `//` comment (`// BDL /bdl/* relay`) opened a span that closed up to 258,734 characters later. Measured 2026-12-08: 41 matches in the page body, four over 10,000 characters, longest real comment 863. The commit deleted two comments that had each opened one, so a different set of regions was swallowed. Fix `d39eb4a` (19:12Z): the script finds comments by lexing, throws instead of guessing, and fails any comment over 10,000 characters. Proof is in field-laboratory (`2474be32`: agreement with espree and `@babel/parser` on 1,365 of 1,365 texts, 52 mutations of the script each caught as declared). Deploy gate run 48139395818 `success` on `d39eb4a`, live SW `2026-12-08e` read in `1dc353c`. **`docs/chrome-inventory.txt` was RAISED on four lines** (decorative-emoji 4 to 9, decorative-emoji-labelled 0 to 5, status-glyph 39 to 91, glyph-singleton 0 to 5): 57 glyphs that were on the page and invisible to the ratchet. The file says so at its top. Whether to reduce them is the owner's.
3. **Suffix names.** The NBA display consumers took the last space-separated token (behaviour `4d56897` did not change, as the relay CC-CMD's section 7 had said), so "Tim Hardaway Jr." reached the model as "Jr." (3 of the 28 athletes in the real summary). CC-CMD `docs/CC-CMD-2026-12-08-nba-suffix-names-last-token.md` (`1fc2104`); fix `41fe774` (20:35Z, SW `2026-12-08g`): six expressions call `lastNameOf` (MLBKEY-002), which was not edited. Smoke 1291 passed, 0 failed (A764 N1 to N5; on the unfixed text 1287 passed, 4 failed, as declared); A762 harness 86 of 86; laboratory harness 21 of 21 (`6a6a9237`). Deploy gate run 48155581705 `success`; the other five workflows on that commit concluded `success` too (conclusions only).
4. **The pre-push ratchet reads gitignored scratch trees.** Reproduced on clones (laboratory `f6956ecd`, exit codes 0, 1, 0; its self-test reads NO and exits 1) and recorded in `docs/CC-CMD-2026-12-07-ratchet-before-push.md`. The refusal text of the push that met it was not kept. Nothing was changed; the question is the owner's.

### HEAD progression and smoke (client main, UTC)

| commit | time | what | smoke |
|---|---|---|---|
| `2af8772` | 16:51 | start (a state commit) | 1252 passed, 0 failed (measured) |
| `4d56897` | 16:59 | NBA box score through ESPN's summary, SW `2026-12-08e` | 1275 passed, 0 failed |
| `d39eb4a` | 19:12 | the chrome inventory finds comments by lexing; four ceilings raised | not restated; the gate that runs the inventory passed (run 48139395818) |
| `1dc353c` | 19:16 | docs: the inventory CC-CMD Results | docs |
| `1fc2104` | 20:05 | docs: CC-CMD for the suffix names | docs |
| `41fe774` | 20:35 | the suffix fix, SW `2026-12-08g` | 1291 passed, 0 failed |
| `7ecd4e1`, `029dc76` | about 21:00 | docs: suffix CC-CMD results; the ratchet finding | docs |

`2026-12-08f` (`3bfc0b4`) is another session's. The SW went `e`, `f`, `g` in that order on main.

### Verified, and what stays STAGED (Rule 74: each with its unblock and its verify command)

- **VERIFIED:** the page's own function text over the real final 401937103 (IND 138, MIA 110) and over designed cases (A762, A764); 86 of 86 and 21 of 21 mutation rows; the deploy gate and the served `sw.js`; the relay route answering 200 with `boxscore.teams` only before a game (probed 16:53Z), the case A762/R7 runs.
- **STAGED, proof (i):** a Layer 3 job with NBA finals on the board that names `todaysScoreboard_00.json` 0 times with F03 and F10 passing. Blocked by: no NBA game final on the board yet. Unblocked when ATL-BOS (event 401937079, tip 2026-12-09T00:00Z) is final and before 05:00Z, when the ET date rolls. Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -a -c todaysScoreboard_00.json` prints 0 on a run created in that window. Armed: `trig_01EVqxzs1HmyBobdj9K9mox9` (02:40Z).
- **STAGED, proof (ii):** a live game's per-player lines read through the client's own path, committed as a probe log. Blocked by: no live game, and by the design question whether the deployed page exposes what the client stored to a browser script (the first probe, in field-laboratory). Verify: the committed log shows per-player lines from the page, not from the relay.
- **STAGED, live semantics:** ESPN's `status.period`, `displayClock` and `athletes[].active` in a live game. Armed: `trig_01McmDrmpWgk6gR8TJtiJWSt` (00:20Z) and the 02:40Z trigger dispatch `nba-espn-box-probe.yml` in live mode; each run commits `outbox/nba-espn-box-probe-live-<UTC>.txt`.
- **STAGED, suffixed names live:** section 7.5 of the suffix CC-CMD. Blocked by: occurrence of a game with a suffixed top-three scorer or foul-trouble starter. Verify: the stored brief's `[NBA BOX]` line contains `<Surname> Jr.` and no standalone `Jr.`.

### Corrections to my own earlier statements (Rule 100)

1. The relay CC-CMD's section 7 said a shared last-name helper was separate work. It exists (`lastNameOf`, pinned by `MLBKEY-002` and `SCOUT-ARSENAL-1`); one grep refutes it. Corrected by append in that file.
2. The suffix CC-CMD said the probe's name table showed the unsuffixed names agreeing. The table lists the three suffixed names only; A764/N4 carries the 28-of-31 claim. Corrected in its section 8.
3. After the first edit for the suffix fix, four A762 rows went red (`R2`, `R4`, `F1`, `F4`): A762's sandbox lacked `lastNameOf` and its token set, so the builders threw into their own `try`/`catch`. That was the existing check working, not a defect of the fix; the two pieces are now in A762's `nbxPieces`.

### Not verified and not determined (each with the command that would answer)

- Whether `4d56897` removed the NBA 403 from Layer 3: proof (i) above.
- Lineup Edge: the BDL season-averages route is tier-gated (`x-relay-tier-gated: 1`, `tier_required: GOAT`, measured 2026-12-08T19:58:11Z), so the line cannot draw whatever the id path is; a V2 NBA card may also never reach `injectLineupEdge`. Command: count `.rai-line` on a live NBA card tonight.
- Other uses of the last-token expression: at `41fe774`, 10 of `split(' ').slice(-1)[0]` and 30 of `split(' ').pop()` in `field.js`; which take a person's name was not examined.
- Quarter scores: `homeLinescores` and `awayLinescores` are written to `_nbaBoxscoreCache` and have no reader (relay CC-CMD section 4 table); not carried.

### Integration state (Rule 65)

1. **Relay contract:** `GET /espn-summary/sports/basketball/nba/summary?event=<digits>`, an existing route, unchanged; response fields per the relay CC-CMD's section 4 table.
2. **Client consumer:** `fetchNBAEspnSummary` and `shapeNBAEspnBox`; the builders that feed the prompt call `lastNameOf` for every name.
3. **Status:** code and mutation VERIFIED, deployed VERIFIED, a live game's lines STAGED (above).
4. **Known mismatches:** ESPN supplies no on-court list and no stint figure; `active` and the clock fields are unverified in play.

### Residuals and owner decisions

Stint figure display (recommendation: do not show it). Lineup Edge revival (needs the provider's GOAT tier and a V2 id path). The chrome inventory's raised ceilings (5 captioned emoji, 91 status glyphs). Whether the pre-push hook should ignore what git ignores. V2 broadcast chips Q1 and the two featured-card questions stay held.

## Part 4 (2026-12-08, 23:00Z to about 00:05Z): the chrome inventory's scanner is a shared module and two more gates read through it (Task 6: `3a73fa6`, `bd5db43`, `de5e71f`); the repaired var() gate's one finding is a chart that draws black, filed as its own CC-CMD

### Result

1. **Task 6 of `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` is done**, in three commits of one concern each, the mutation rows written and run red against the old code before any gate changed. `3a73fa6` moves the lexing scanner to `scripts/lib/js-comments.mjs` (the laboratory's oracle: 1,380 of 1,380 texts, 0 mismatches; its harness: 52 of 52 as declared, now over two targets). `bd5db43` puts `check-v2-section-labels.mjs` on it: before, L6 (comments the block already allows) was a FALSE ALARM and L7 (an unterminated string) NOT CAUGHT; after, 7 of 7, and the gate's output on today's tree is the same 482 bytes. `de5e71f` puts `check-js-var-tokens.mjs` on it and retires its line-start prose filter: before, J1, J5, J6 and J7 NOT CAUGHT and J2 a FALSE ALARM; after, 7 of 7. Its harness is a step of `token-resolution-probe.yml`; on a runner (run 48187740522) that step is `success` and the gate step fails only on the one real finding.
2. **That finding is more than it looks.** The gate exits 1 on `--c-live` at `field.js:28941` (`colors: ['var(--c-live)']`, the win-probability trend chart). Measured: a canvas does not resolve `var()`, so both `fieldChart` callers draw black, the EPA chart's `var(--c-nba,#f97316)` included, although `--c-nba` is defined: 606 of 606 opaque pixels (0,0,0) in Chromium 157 with uPlot 1.6.32, against a literal-colour control that reads (249,115,22). Filed as `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md`. It honours the 2026-08-09 audit's ruling (`outbox/cc-session-2026-08-09-phantom-css-token-audit.md`, Task 2 stop-list) that `--c-live` is not repointed at `--live`.
3. **The same old state machine is in `smoke.js` twice** (`blankComments` at `:8357`, `blank` at `:8540`, identical bodies, both over the whole page). Task 8 of the chrome CC-CMD, measure first.

### HEAD progression and smoke (client main, UTC)

| commit | UTC | what |
|---|---|---|
| `400f9be` | 22:59 | start of this part (a bot commit) |
| `3a73fa6` | 23:11 | the scanner moves to `scripts/lib/js-comments.mjs`; `chrome-inventory.yml` now also triggers on it |
| `bd5db43` | 23:25 | `check-v2-section-labels.mjs` on the scanner; harness rows L6, L7 |
| `de5e71f` | 23:31 | `check-js-var-tokens.mjs` on the scanner; new `mutate-js-var-tokens.mjs`; one workflow step |

Smoke: 1291 passed, 0 failed before and after (`node smoke.js index.html`, 3 s, read at `de5e71f`); no page, `sw.js`, `smoke.js` or test file changed in this part (`git diff --stat 400f9be..de5e71f`: 10 files, all under `scripts/`, `.github/workflows/`, `docs/chrome-inventory.txt` and the bot's current-state file). SW_VERSION not touched (2026-12-08g stands).

### Verified, and what stays STAGED (Rule 74)

- **VERIFIED:** the three gates' outputs on today's tree (above); the harnesses 7 of 7 each; the consumers of the v2 gate re-run (`mutate-past-date-cups.mjs` 15 of 15, `mutate-relay-date-sections.mjs` 4 of 4); the local mirror of the deploy gate (23 of 26 steps run, 23 of 23 passing after one re-run of a step my mirror's own clone target had broken); the new harness step on a runner (run 48187740522). Workflows on `bd5db43`: Smoke Test + Live Verify 48187084288, Desktop Chrome 48187084170, Desktop Safari 48187084276, all `success`. On `de5e71f`: Smoke Test + Live Verify 48187659956, Desktop Chrome 48187659871, Desktop Safari 48187659872, all `success`.
- **STAGED, the v2 labels gate and its harness on a runner.** Blocked by: they run only in `deploy-gate.yml` (one step runs `check-v2-section-labels.mjs` then `mutate-v2-section-labels.mjs`), whose paths a scripts-only push does not match. Unblocked when: a push touching `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc` (the chart CC-CMD's Task 1 push is one). Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/<id>/jobs --jq '.jobs[].steps[] | select(.name|test("section label")) | [.name,.conclusion]|@tsv'`.
- **STAGED, `check-js-var-tokens` exiting 0.** Blocked by: `--c-live` (chart CC-CMD Task 1(c)). Unblocked when that lands. Verify: `node scripts/check-js-var-tokens.mjs; echo $?` prints `0` and no `UNRESOLVABLE, no fallback (fatal)` line.

### Corrections to my own earlier statements (Rule 100)

1. The laboratory's running note gave a cause for the misread at lines 1337 and 6010 that I had not measured. The phase diagnostic (`chrome-inventory-task6-phase-2026-12-08.{mjs,txt}`) measured it: the apostrophe in `/'/g` at `field.js:883` opens a "string" and the old machine stays out of phase for 1,829 of 43,430 lines in 22 stretches. The note's row was rewritten to that and committed (`bbe9da3e`).
2. The local mirror of the deploy gate printed one failed step (the Rule 99 ratchet, exit 128). It was my mirror's own clone target (`/tmp/field-relay-nba`, left by an earlier run), not the tree: that step's own commands with a fresh `RUNNER_TEMP` printed `ratchet OK`.
3. The chart probe's first run read 0 opaque pixels in all four rows, the literal-colour control included, because uPlot draws in a microtask after construction. The control showed the instrument void before any row was read; the read now waits.

### Not verified and not determined (each with the command that would answer)

- Whether WebKit and Firefox also ignore a `var()` canvas stroke (expected from the canvas specification, not measured): the `engine-probes.yml` workflow can carry a stroke check.
- Whether the served page carries `colors: ['var(--c-live)']` (the sandbox's proxy refuses `workers.dev`: `CONNECT tunnel failed, response 403`): chart CC-CMD Task 0, from a runner.
- How the black line looks on the product's card: unmeasured.
- Which `smoke.js` assertions would change if its two copies of the old machine moved onto the lexer: Task 8.0, `node smoke.js index.html` in a copy.
- Whether `require()` of the ESM lib works for `smoke.js` on CI's Node 22 and prints a warning: unmeasured (local 22.23.5).

### Integration state (Rule 65)

1. **Relay contract:** none touched.
2. **Client consumers of `scripts/lib/js-comments.mjs`:** `check-chrome-inventory.mjs`, `check-v2-section-labels.mjs`, `check-js-var-tokens.mjs`, `mutate-js-var-tokens.mjs`, and, from field-laboratory, the oracle and harness by path.
3. **Status:** VERIFIED locally and, for the var-tokens harness, on a runner; the v2 harness on a runner is STAGED (above).
4. **Known mismatches:** the comment above `smoke.js`'s FA block still names `scripts/check-js-var-tokens.mjs` as the source of the state machine it copies; no longer true after `de5e71f`.

### Residuals and owner decisions

The colour of the win-probability line, if not the default ink (chart CC-CMD Task 3; recommendation: none until a token with that meaning exists). The earlier owner decisions of Part 3 stand: the stint figure, Lineup Edge, the 57 glyphs behind the raised ceilings, the pre-push hook and gitignored files, V2 broadcast chips Q1 and the two featured-card questions.
