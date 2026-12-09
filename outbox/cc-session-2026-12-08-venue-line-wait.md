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

## Part 5 (2026-12-09, 00:05Z to about 02:10Z): the smoke reader moves onto the lexer (Task 8: `01fd44a`); `fetchNBALiveBoxscore` stops handing a second caller `null` (`8d76f20`, SW `2026-12-08h`); the NBA box score is read through the client's own path in a live game (proof (ii) met once, proof (i) pending)

### Result

1. **Task 8 of `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` is done** (`01fd44a`, `smoke.js` only). The two identical 22-line copies of the old comment state machine (`blankComments` and `blank`, the readers behind FA-3, FA-4, FA-7, FA-8 and PD-1, PD-2, PD-3) are one helper, `pageWithoutComments`: the chrome ratchet's page router over the lexer, run in a child Node process. Measured first (8.0): with the readers replaced, `node smoke.js index.html` printed the same output as the baseline, line for line (1291 passed, 0 failed, 0 lines of diff). New block A765, 10 assertions: 1301 passed, 0 failed. The laboratory's harness (`51c3a005`): first run 9 of 11 rows as declared, both misses errors in my rows; final run 15 of 15. The pre-push Rule 99 ratchet refused the first version of the commit (two new `|| []` sites, 15 against a baseline of 13); fixed in the code, baseline and hook untouched.
2. **`fetchNBALiveBoxscore` no longer hands a second caller `null`** (`8d76f20`, SW `2026-12-08h`). `readNBALiveBoxscore` (the old body) stamps the 90 s gate when a read starts and fills the cache when it ends; a second caller for the same game inside that gap took the gate's branch and got `_nbaLiveBoxscoreCache[eid] || null`, which was `null`. `fetchCompoundEditorial` (`field.js:27557`) and RAI Tier 0 (`:37097`) each ask for a live game after their own awaits, so they can overlap. The wrapper keeps the read that is out in `_nbaLiveBoxscoreInflight` and gives it to every caller who asks while it is out; the entry is deleted when the read settles; the gate is unchanged. **Shown on the page's own function text only** (A762's sandbox: R11 red before the fix, 1303 passed and 1 failed; R12 and R13 green before and after, as the pins of what the fix must not break); after, 1304 passed, 0 failed. Nobody has seen this race happen in production or in any probe run.
3. **The NBA box score read through the client's own path in a live game: proof (ii) of `field-relay-nba`'s `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` is MET, once.** Laboratory `18cb029a`, workflow run 48197453139 (`nba-client-path-probe.yml`), page SW `2026-12-08g`: ATL–BOS (event 401937079), verdict `PASS — 1 judged game block(s) passed`, 13 of 13 checks. The compound prompt printed `[LEADERS] Tatum 7pts/4reb/2ast (BOS) · Kispert 5pts/2reb/0ast (ATL)` and `[OFFICIALS] Taylor/Ervin/Kogut`. Its own coverage line: 14 page loads; 1 compound prompt of 177 POSTs to the proxy; 1 live NBA game block judged (1 pass, 0 fail) and 1 skipped as not in play (MEM–SA, `pre`); 1 of 1 live NBA games on the board named in a prompt; 1 `/espn-summary` read captured (answered 200); window 420 s. **One game, one moment.** The relay recorded it in `1ff5d9d`.
4. **A second judged moment on the final page (SW `h`) did not come.** Run 48203926137 (laboratory `5a415252`): `NOT JUDGED — a live NBA game was on the board and no compound prompt carried a block for one` (10 page loads, 1 compound prompt of 128 POSTs, 0 of 1 live NBA games named in a prompt, window 1200 s). That is neither a pass nor a fail. What is measured about why is in the laboratory's `outbox/nba-client-path-probe-2026-12-08.md`: a browser context that has made one compound attempt makes no second one on reloads (24 loads over the two live runs, 14 and 10: each run's first load built one compound prompt and no later load did). The PASS run's one prompt (t = 4199 ms) held both NBA games; this run's one prompt (t = 3755 ms) held 2 games, both NHL (`games` 2, `leagues` `{"NHL":2}`), and no NBA block. The cause is read from the source (`journalismCallsToday()` at `field.js:25042`, `_compoundRetryAfter` persisted at `:27615` and read at `:27905`, `initFIELDBrief`'s own brief cache at `:30914`), not yet shown. The instrument now empties page storage at every load (`--clear-storage`, laboratory `6b0fe89a`) so each reload is a first visit; its result is not in this entry.
5. **Proof (i) is still pending** (a Layer 3 job with an NBA final on the board naming `todaysScoreboard_00.json` 0 times, F03 and F10 passing). STAGED below.

### HEAD progression and smoke (client main, UTC)

| commit | UTC | what |
|---|---|---|
| `01fd44a` | 00:19 | `smoke.js` reads the page's comments with the lexer (Task 8); A765; 1291 → 1301 |
| `8d76f20` | 01:09 | `fetchNBALiveBoxscore` single-flight wrapper; SW `2026-12-08h`; A762 R11 to R13, harness rows W1 to W7; 1301 → 1304 |

Every other commit on main between them is a bot commit (current state, codemap) or a `[skip ci]` probe result. Smoke: 1304 passed, 0 failed (`node smoke.js index.html`, read before the `8d76f20` commit; A762 coverage 20 of 20). SW_VERSION: `2026-12-08h` (the ET date is 12-08 until 05:00Z).

### Verified, and what stays STAGED (Rule 74)

- **VERIFIED, `01fd44a`:** four workflows, all `success`: Smoke Test + Live Verify 48195822035, Desktop Chrome Viewport Audit 48195822015, Desktop Safari Viewport Audit 48195822030, Code Map (L3) 48195821987. The Deploy gate does not watch `smoke.js` and did not run.
- **VERIFIED, `8d76f20`:** six workflows, all `success`: Deploy gate 48202435133 (its confirm step: `✅ Deployed 8d76f204355d8a12bf863b246272443b18bc94f2 — live site confirmed serving 2026-12-08h (attempt 2)`, 01:12:31Z), Smoke Test + Live Verify 48202435265, Desktop Chrome 48202435091, Desktop Safari 48202435227, Code Map 48202435081, chrome inventory 48202435311. The Layer 3 job of 48202435265 (job 147961060889, 01:16Z to 01:18Z): 38 pass · 0 fail · 4 skip · 0 flaky, `todaysScoreboard_00.json` named 0 times, F03 and F10 passing. **That is a control, not proof (i):** ATL–BOS was in play and MEM–SA had not started, so no NBA game on the board was final.
- **VERIFIED, the two mutation harnesses re-run on the page with the wrapper.** This repository's `outbox/nba-espn-box-mutation-2026-12-08.mjs` (committed with `8d76f20`; result `outbox/nba-espn-box-mutation-result-single-flight-2026-12-09.{txt,json}`, finished 01:08:20Z, exit 0): 61 smoke rows and 30 unit rows, 91 of 91 anchors unique and applied, every row as declared, including the new rows W1, W2, W3, W5 and W7. The suffix-names harness (field-laboratory `outbox/nba-suffix-names-mutation-2026-12-08.mjs`, re-run in laboratory `2c9890ac`, `nba-suffix-names-mutation-rerun-single-flight-2026-12-09.{txt,json}`): 21 of 21 rows as declared (19 mutants that must turn labels red, 1 equivalent survivor declared, 1 control), anchors found exactly once and applied 20 of 20.
- **STAGED, proof (i).** What: the Layer 3 browser job names the scoreboard route `todaysScoreboard_00.json` 0 times with an NBA game final on the board, F03 and F10 passing. Blocked by: no NBA game final yet tonight at the time of writing (ATL–BOS was in the third quarter at 01:42Z). Unblocked when: ATL–BOS reads `final`, and before 05:00Z, when the ET date rolls and the board changes. Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -a -c todaysScoreboard_00.json` prints `0`, and the same job's F03 and F10 lines are `✓`. The relay CC-CMD carries the same criteria.
- **STAGED, a second judged moment of the compound prompt on SW `h`.** Blocked by: the first-load-only behaviour measured in item 4. Unblocked when: the instrument's `--clear-storage` run (workflow run 48208750410) or the next game's run judges a block. Verify: the laboratory note's staged command, `node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));let loads=0,c=0,nba=0;for(const e of j.events){if(e.kind==="load")loads++;if(e.compound){c++;if(e.leagues&&e.leagues.NBA)nba++}}console.log({clearStorage:j.clearStorage,loads,compound:c,withNbaBlock:nba,verdict:j.verdict})' <the run's json>`.

### Corrections to my own earlier statements (Rule 100)

1. Task 8's text said a `require()` of the lib "needs Node 22.12 or later, which the workflows request (`node-version: '22'`)". Read from the workflows: five run `node smoke.js`; three set Node 22; `deploy-gate.yml` and `update-drama-profiles.yml` set none. The claim was false for the workflow that deploys, which is why the reader is a child process. Corrected in the CC-CMD's Results.
2. The first explanation I gave for the rehearsals that ended NOT JUDGED (laboratory run 48197453139's rehearsals) was the box-score race of item 2. The prompts themselves refuted it: they held no NBA game block at all, and a caller that got `null` loses only the lines the box score adds. The race fix stands as a defect found on the function text, and the commit message says it is not the cause.
3. Two harness rows of Task 8 were errors in my rows, not in the checks (R2 and R9, above); a row declared red `[]` could also pass while `smoke.js` crashed, so every row now has to reach a results line or declare its crash.

### Not verified and not determined (each with the command that would answer)

- Whether browser storage is what keeps a context from building a second compound prompt: read from source, measured as a pattern on 24 loads, not shown by an experiment. The `--clear-storage` run answers it: compound prompts about equal to page loads means yes.
- Whether the single-flight race ever occurred in production: not seen anywhere. No command is cheap; the wrapper makes it moot.
- Which Node `deploy-gate.yml` runs on (`ubuntu-latest`'s default is not read from the workflow): the reader works under a Node that does not detect module syntax in `--eval` (row R0b), so the answer does not change the result.
- The `[ON COURT]` and stint lines: not judged (U0 to U3), the probe says so on its own coverage line.

### Integration state (Rule 65)

1. **Relay contract:** unchanged. `GET /espn-summary/sports/basketball/nba/summary?event=<digits>` (id from `/v2/games`, `espn:<digits>`), served as before.
2. **Client consumers:** `fetchNBALiveBoxscore` (the wrapper) over `readNBALiveBoxscore`, called from `fetchCompoundEditorial` (`field.js:27557`, the NBA games in play in `sections`, at most two) and RAI Tier 0 (`:37097`). `smoke.js` reads the page through `pageWithoutComments`.
3. **Status:** code and mutation VERIFIED; deploys VERIFIED (`8d76f20` live as `2026-12-08h`); the box score in a live prompt VERIFIED once (proof (ii), SW `g`), a repeat on SW `h` and proof (i) STAGED (above).
4. **Known mismatches:** none new. ESPN still supplies no on-court list and no stint figure (Part 3).

### Residuals and owner decisions

The lists of Parts 3 and 4 stand and nothing is added: the stint figure display, Lineup Edge, the 57 glyphs behind the raised ceilings, the pre-push hook and gitignored files, V2 broadcast chips Q1 and the two featured-card questions, and the colour of the win-probability line.

## Part 6 (2026-12-09, about 02:10Z to 04:00Z): proof (i) met; the five pending decisions decided under Rule 42; Lineup Edge filed

HEAD at the start of this part: `b624587b` on origin/main (the build `8d76f20`, SW `2026-12-08h`). No client code changed in this part. Everything below is documents and measurements; the code that follows is each CC-CMD's own task.

### Result

1. **Proof (i) of `field-relay-nba`'s `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, done condition 3 (i), is MET.** Run 48213795300 (`Smoke Test + Live Verify`, head `b624587b`, SW `2026-12-08h`; created 2026-12-09T02:31:35Z), Layer 3 job 147999332996 (log saved as `/tmp/l3-48213795300.log`, 78,887 bytes): `grep -a -c todaysScoreboard_00.json` prints 0; F03 (line 575) and F10 (line 587) read `✓`; the job's closing notice reads `38 pass · 0 fail · 4 skip · 0 flaky`. **What the job log does not show:** the board. That an NBA game was final on it rests on the relay's read of ATL–BOS `final` at about 02:31Z, not on anything in this log.
2. **The five pending decisions are decided** at the owner's order of 2026-12-09 ("Rule 42 for all 5 decisions"), each in the CC-CMD that holds its question, as a pure append: (1) the stint figure is retired, not shown (relay CC-CMD, ADDENDUM 2026-12-09 (later), item 2; the code removal rides with commit 2 or the retire commit after U0 to U3); (2) Lineup Edge gets no paid tier and its quality source is measured first (the same addendum, item 3, and the new CC-CMD below); (3) the five captioned singleton emoji are removed and the three ceilings lowered (`docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md`, "Decision 2026-12-09", Task 10); (4) the Rule 99 ratchet walks the files git tracks (`docs/CC-CMD-2026-12-07-ratchet-before-push.md`, "Decision 2026-12-09", Task 5); (5) the win-probability line has no colour of its own (`docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md`, "Decision 2026-12-09", Task 3 closed). Decisions 3 to 5 are unblocked builds, not started in this part.
3. **Lineup Edge is filed, not built:** `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md`. The owner replied "NBA stats, accept the risk." to the note asking for a stats.nba.com source. Measured: a runner reads stats.nba.com 0 of 6 times (field-laboratory `c13e666a`, run 48217416952); the relay's Worker answered `/nba-stats/leagueLeaders` once (Test W, laboratory `f3953e1f`, run 48218981468); BDL answers zero rows (tier gate). The relay change (`field-relay-nba` `10ea449`, `c3c01d4`) adds one path, `/leaguedashplayerstats`, with a 6 h cache and a gate that pins the allow-list; its deploy (run 48221776651) was still running at the end of this part. **A second finding, from reading plus one live count:** the page's V2 NBA cards never reach `fetchRosterAdvantage`. `injectLineupEdge` takes its id from four sources, none set for a V2 entry (`mapV2ToESPN` returns `espnEventId: null`; `ESPN_SPORTS` has no NBA entry; `data-espnid` has no writer), and returns at L37429. At 2026-12-09T03:45:38Z the one live NBA card on the deployed page (SW `2026-12-08h`) had `.rai-line` count 0. That count is n = 1 and is printed in the session log only. The CC-CMD's Task 5 builds the red-first run that settles it.

### Not built, with the unblock criterion

The Lineup Edge client build (the id path, the source switch, the attribution). Blocked by four gates in that CC-CMD's section 7: the owner's answer on ADR-006 OPEN 1, the stint-figure retire commit, the relay deploy, and rules 2 to 4 of the laboratory's declared rule on the real list. Unblocked when all four are true; verification commands are in that section.

### Integration state (Rule 65)

1. **Relay contract (new, deploy not yet read):** `GET /nba-stats/leaguedashplayerstats?<params>`, an upstream stats.nba.com document passed through, 6 h edge cache, 403 `X-RELAY-Error: path-not-whitelisted` for any other path under `/nba-stats` that is not on the allow-list. Shape UNMEASURED (the `leagueLeaders` answer carries `resultSet`, singular).
2. **Client consumer:** none yet. Task 6 of the CC-CMD adds it.
3. **Status:** proof (i) VERIFIED; Lineup Edge STAGED.
4. **Known mismatches:** the Lineup Edge thresholds (0.5, 2, 4, 8) were written for BDL's figure; whether they fit the new one is the CC-CMD's rule 5.

### Residuals and owner decisions

New: ADR-006 OPEN 1 (the owner's reply, "NBA stats, accept the risk.", is recorded with the NBA.com terms language; whether it stands with clauses (iii) to (vii) in view, and with the narrowing to one path, no R2 and no lineups, is the owner's). The lists of Parts 3 to 5 otherwise stand, minus the five decided above.

## Part 7 (2026-12-09, about 04:50Z to 05:30Z): the five captioned singleton emoji are removed and the three chrome-inventory ceilings are lowered (Task 10: `affa2ece`, SW `2026-12-09a`)

HEAD at the start of this part: `71e82870` on origin/main (my Lineup Edge STOP records), then the CI chore commit `ce597200`. HEAD at the end: `affa2ece` (my commit `50a84e7a` rebased over `ce597200`), then the Code Map refresh `35284db2` and three later probe and state commits.

### Result

1. **Task 10 of `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md` (the build of Task 7's decision) is DONE.** The five captioned singleton emoji (`🔍 ⚡ ❌ ✅ 🔇`) are removed from five strings in `src/legacy/field.js` (lines 31029, 39125, 39276, 39278, 39770; `index.html` by the sync) and `docs/chrome-inventory.txt` is lowered: `decorative-emoji` 9 to 4, `decorative-emoji-labelled` 5 to 0, `glyph-singleton` 5 to 0. SW_VERSION `2026-12-09a`. The site list, the caption reading, the test search and the arithmetic are in that CC-CMD's "Result of Task 10, 2026-12-09".
2. **Measured on `affa2ece`:** `node scripts/check-chrome-inventory.mjs` exits 0 and prints the three lowered counts; `node smoke.js index.html` 1304 passed, 0 failed; `node field_unit.js` 140 passed, 0 failed. **All six workflows on the commit concluded `success`**, read to the end: Deploy gate (fast smoke) 48234439471 (its steps "Chrome inventory (unslop-ui checklist, ratcheted)", "Deploy to Cloudflare Workers" and "Confirm — assert the LIVE site actually serves this deploy" each `success`), Smoke Test + Live Verify 48234439365, chrome inventory 48234439371, Code Map (L3) 48234439364, Desktop Chrome Viewport Audit 48234439375, Desktop Safari Viewport Audit 48234439465.
3. **Rule 90, field-laboratory `ed15c753`:** `outbox/chrome-inventory-ceiling-mutation-2026-12-09.mjs` puts glyphs back in copies of `index.html` and runs the client's own checker: **10 of 10 rows as declared.** The first run was 9 of 10 (kept beside the result): the declared red set for M9 left out `emoji-announced`, which the mutant also turns red. The declaration was wrong and the check was right.

### HEAD progression and smoke (client main, UTC)

`71e82870` (docs) to `ce597200` (CI chore) to `affa2ece` (the build; its Smoke Test run was created at 05:14:05Z) to `35284db2` (Code Map). Smoke at the end: 1304 passed, 0 failed. Laboratory: `45d26727` (the cron sentence in the A3b note corrected) to `ed15c753` (the mutation proof).

### Verified, and what stays STAGED (Rule 74)

Verified: the checker's exit and counts, smoke, units, the mutation rows, the deploy and the live-site confirm step (the sandbox cannot reach `workers.dev`, so the confirm step's `success` is the evidence, not a curl of mine). STAGED: nothing.

### Corrections to my own earlier statements (Rule 100)

1. The Task's text said "SW_VERSION to the next letter"; the ET day had rolled, so the version is `2026-12-09a` (the CC-CMD's Result (e) gives the commits that show the first version of a day is `a`).
2. The mutation harness's declared red set for M9 (above).
3. **A process finding:** `scripts/sync-source.mjs`'s divergence guard refuses a second sync made before the commit, and smoke A190 was red until `index.html` was restored (`git checkout -- index.html`, its diff read first: only the first sync's ten lines) and synced once. Sync once, after the last `field.js` edit.

### Not verified and not determined (each with the command that would answer)

1. How the five lines look on the page: no screenshot was taken. The change deletes characters from five strings and no layout rule is known to depend on them, which is a reading and not a measurement. The command: one Playwright screenshot of the mobile live bar (`renderMobileLiveBar`) and of a vibe-chip row on the deployed page.
2. Adjacent finding, not changed (TOUCH-ONLY-A): smoke A447's second conjunct, `html.includes('⚡')` for the World Cup simultaneous-kickoff banner, is satisfied by the other bolt (`dramaTierMark`) and by comments, before and after; it does not show that the banner carries a bolt. The command: print the banner's built HTML in a vm and look for the glyph.

### Integration state (Rule 65)

1. Relay contract: none (client-only change). 2. Client consumer: the five render sites above. 3. Status: VERIFIED. 4. Known mismatches: none.

### Residuals and owner decisions

Decision 3 of the five is built. The rest stand as in Part 6, plus A447. Unbuilt and unblocked: the Rule 99 ratchet's `git ls-files` walk (`docs/CC-CMD-2026-12-07-ratchet-before-push.md`, Task 5) and the chart CC-CMD's Tasks 0 to 2.

## Part 8 (2026-12-09, about 05:30Z to 06:20Z): the chart-stroke fix lands (Tasks 0, 1 and 2 of `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md`: client `38b2d14a`, `af0f7313`, `3cfcdb1a`, SW `2026-12-09b`)

HEAD at the start of this part: `5238d126` (my Task 10 records) and the bot's state commit `bc816cd6` (05:35:45Z), which is the client the before-log ran against. HEAD at the end: `3cfcdb1a`, then the bot's probe and state commits through `473bc3c9`, then this part's records commit.

### Result

1. **The two uPlot charts no longer reach a canvas with a `var(--…)` stroke.** `src/utils/chart.js` resolves every `colors` entry through `resolveStroke(entry, theme)` (lines 66 to 74; applied at line 152) before uPlot sees it: a literal passes unchanged; nothing, `null` or `''` gives `theme.ink`; `var(--name[, fallback])` reads the page's token, else the written fallback (itself resolved), else `theme.ink`; any other string holding `var(` gives `theme.ink`, never the raw string; a function or gradient passes untouched. The win-probability call (`src/legacy/field.js:28942`) passes no `colors` and draws in the default ink, the owner's decision of 2026-12-09 (Task 3 closed with "none"). The EPA call (`:7346`) keeps `var(--c-nba,#f97316)` and now draws `#f97316`.
2. **All six done conditions of the CC-CMD are met, each with a committed artifact**; the table is in the CC-CMD's "Results 2026-12-09". Before: probe `FAIL` on both call sites, black (0,0,0) on 1844 of 1844 line pixels, the served page carrying 1 `colors:[var(--c-live)]` call site (lab `9b17f25c`, run 48237211994). After: `PASS`, `checked 2 of 2 call sites`, 12 of 12 pairs, 2 of 2 controls, the served page 0 such sites at SW `2026-12-09b` (lab `1e5ee70e`, run 48241162135).
3. **Rule 90, field-laboratory `dcd1d73d`:** 13 of 13 harness rows as declared on the first run, anchors found exactly once and applied 13 of 13, baseline clean. **Pre-fix, `973c200d`:** on a copy of the client whose `chart.js` is `bc816cd6`'s, smoke fails 24 labels and the probe 8, exactly the declared sets.
4. **Task 2 landed (`af0f7313`, `3cfcdb1a`):** the deploy gate now runs the var() gate's mutation harness and then the gate, before the install. Proof: dispatch run 48241333548, both steps `success`, `CONTROL … 0 fatal, 2 silent, exit 0`, J1 to J7 caught, `PASS`.
5. **Every workflow on both pushes concluded `success`** (listed in the CC-CMD): Deploy gate 48240791097, Smoke Test + Live Verify 48240791203, chrome inventory, Code Map (L3) and both viewport audits for `38b2d14a`; the dispatched Deploy gate 48241333548, Smoke Test + Live Verify 48241317437 and both viewport audits for `3cfcdb1a`. The Confirm step read `live site confirmed serving 2026-12-09b (attempt 1)` on both deploy runs.

### HEAD progression and smoke (UTC)

Client: `bc816cd6` (05:35:45Z) to `38b2d14a` (06:03:41Z, Task 1) to `165fffbf` (06:05:03Z, Code Map refresh) to `af0f7313` and `3cfcdb1a` (both 06:07:59Z) to bot probe and state commits `00de87c6` through `473bc3c9` (06:13:40Z). Smoke: 1304 passed at the start (Part 7), **1329 passed, 0 failed** at the end; the 25 added labels are the block A766. field-laboratory: `76f4fd01` (05:34:07Z, Task 0), `9b17f25c` (05:37:03Z, the runner's before-log), `dcd1d73d` (06:01:46Z, harness), `1e5ee70e` (06:08:15Z, after-log), `973c200d` (06:14:18Z, pre-fix run). SW_VERSION `2026-12-09a` to `2026-12-09b`, in `src/legacy/field.js` and `sw.js`.

### What each commit does

- `38b2d14a`: `resolveStroke` and its use in `chart.js`; the win-probability call loses `colors` and gains a three-line comment; `smoke.js` block A766 (cases C1 to C21, the property list P, S1, W1 and a coverage label) over the real text of `chart.js` and `field.js`; SW bump. Smoke 1329/0 on the commit.
- `af0f7313`: `scripts/mutate-js-var-tokens.mjs` read a clean tree as unreadable (below).
- `3cfcdb1a`: two steps in `deploy-gate.yml`, before "Build esbuild bundle".

### Verified, and what stays STAGED (Rule 74)

Verified end to end: the stroke colour read as pixels in a real browser from the client's own bundled module (runner, Chromium 151, uPlot 1.6.32), the served page's two call-site counts, the deploy and its Confirm step, the smoke block and the harness on both the fixed and the pre-fix text. STAGED: nothing.

### Corrections to my own earlier statements (Rule 100)

1. **A harness defect found by running Task 2 as written.** `scripts/mutate-js-var-tokens.mjs` printed `FAIL — the gate's output on the unmutated copy could not be read, so no row means anything.` (exit 1) on a tree whose gate exits 0, because `buckets()` required a line between the fatal and the silent counts. Reproduced on `165fffbf` in a throwaway worktree before writing this. Its header said the gate exited 1 at the time it was written; running Task 2 was the first time I ran it on a tree where the gate exits 0. Fixed in `af0f7313`.
2. **Condition 4 of the CC-CMD cannot be satisfied by its wording** ("prints no `UNRESOLVABLE, no fallback (fatal)` line"): the gate prints that heading with `: 0`. Recorded in the CC-CMD with the reading used; the spec text is mine and is not rewritten.
3. **Plumbing edits to the Rule 90 harness after its red sets were written and before any mutant ran** (the probe-row regex, the probe's working directory, the default job count); disclosed in the harness header. No declared set changed after a mutant had run.

### Not verified and not determined (each with the command that would answer)

1. How the line looks on the product's card: the probe's page background is `#0b0b0b`, not the product's. The command: a Playwright screenshot of a deployed card with a win-probability line and an EPA chart, at a named viewport, committed with a manifest (the client's Rule 90 corollary).
2. WebKit and Firefox: the pixel probe runs Chromium only. The command: the probe's script launched with Playwright's `webkit` and `firefox` on a runner.
3. `fieldChart`'s `setData` path keeps the stroke a chart was mounted with (known; section 5 of the CC-CMD).

### Integration state (Rule 65)

1. Relay contract: none (client-only change). 2. Client consumer: `fieldChart`, two call sites (`src/legacy/field.js:7346` and `:28942`). 3. Status: VERIFIED. 4. Known mismatches: none.

### Residuals and owner decisions

None new from this work. Task 3 stays closed with "none". Unbuilt and unblocked: the retire commit for on-court and the stint figure (U0 holds, U1 fails 49 of 50; relay CC-CMD section 6) and its relay half (check 19's terminal state), then the Rule 99 ratchet's `git ls-files` walk (`docs/CC-CMD-2026-12-07-ratchet-before-push.md`, Task 5).

## Part 9 (2026-12-09, about 06:20Z to 08:20Z): on-court and the stint figure are retired (task R1: `a8ad9a8b`, SW `2026-12-09c`), the served page names 0 of the eight, and my records commit had turned Smoke Test + Live Verify red

HEAD at the start of this part: `7e392f7c` (06:21Z, my Part 8 records). HEAD at the end: `65f801af` (07:11Z) and the bot's probe and state commits through `c50565e3` (07:38Z), then this part's records commit. The spec is the relay's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`, entry "LIVE PROBE RESULT 2026-12-09" (tasks R1 to R3); its results are the entry "RESULTS 2026-12-09" that follows it there.

### Result

1. **The retire landed as `a8ad9a8b`** (2026-12-09T06:56:06Z). It removes `buildNBAOncourtContext` and its caller in the compound prompt, RAI Tier 0 and its blend into the season plus-minus, the keys `oncourt`, `homeOncourt`, `awayOncourt`, `homeStintPM`, `awayStintPM`, `homeStintNet`, `awayStintNet`, `stintLabel` and the `.rai-stint` rule, and the labels `pm30-nba-rai-tier0` and `pm30-nba-rai-stint-blend`. It keeps one thing the CC-CMD's text did not say: Tier 0's first statement, `await fetchNBALiveBoxscore(eidR)`, as a warm-up read in `fetchRosterAdvantage`, because it is the only per-card periodic read that fills the live-box and leaders caches the compound brief's [LEADERS] and [FOUL TROUBLE] lines read (the commit message's reason; A762 S4 pins the statement and R14 executes it in a vm with stubs).
2. **The served page names 0 of the eight identifiers, read by two independent runners.** field-laboratory run 48251398891 (`served-page-names`): HTTP 200, 2146595 bytes, SW_VERSION `2026-12-09c`, total 0 against 43 on the control (the client's `index.html` at `7e392f7c`). The relay's staged verifier, run 48257185486 (relay `a79fe43`): the same 2146595 bytes, counts all 0, and check 19 reads `PASS — retired`.
3. **Proof of the instruments (Rule 90).** field-laboratory `6fa2441f`: 26 of 26 rows as declared (1 control, 17 name rows, 3 warm-up rows, 5 key, CSS and code rows), anchors once and applied 25 of 25. This repo's A762 harness, amended and re-run in `a8ad9a8b` (`outbox/nba-espn-box-mutation-result-retire-oncourt-2026-12-09.{txt,json}`): 61 of 61 smoke rows and 30 of 30 unit rows as declared. The older instruments are listed one by one in field-laboratory `outbox/retire-oncourt-stint-older-instruments-2026-12-09.md`. The four page files of `a8ad9a8b` hash to the sums that note records (sha256[0:16]: `index.html` d452bb0680d60b44, `smoke.js` df255e5963209c8c, `src/legacy/field.js` 8dcc7e3319cdde64, `sw.js` bea2be4d7818ebf5; read 08:05Z).
4. **The deploy:** Deploy gate run 48248647815 `success`; its Confirm step read "live site confirmed serving 2026-12-09c (attempt 1)" at 07:05:15Z.

### HEAD progression and smoke (UTC)

Client: `7e392f7c` (06:21Z) to `a8ad9a8b` (06:56:06Z, task R1) to the bot's Code Map refresh `b800723c` (07:03Z) to `65f801af` (07:11Z, the citation fix below) to the bot's probe and state commits through `c50565e3`. Smoke: 1329 passed at the start (Part 8) and 1329 passed, 0 failed at the retire; the amended smoke on the unretired page read 1326 passed, 2 failed, which is the red the retire turns green. SW_VERSION `2026-12-09b` to `2026-12-09c` (in `src/legacy/field.js` and `sw.js`). field-laboratory: `6fa2441f` (06:54Z), `260dc97d` (07:00Z), `fcd8a4bb` (07:20Z), `9503ce4c` (07:24Z), `fd7f5fd9` (07:34Z), `0b6e9c59` (07:51Z). Relay: `a79fe43` (08:02Z) and the bot's manifest commit `1c32373`.

### What each commit does

- `a8ad9a8b`: the retire above; `smoke.js` (A502 keeps the pins of what is left of PM-30, A762's R1 and R2 lose the retired keys, R14 added, S4 pins the warm-up, S5 is the absence pin: 16 names, comments included, and "oncourt" in any case, 0; A764's N3 retires with the builder), the A762 harness amended, SW bump.
- `65f801af`: one quoted anchor beside a moved-lines citation in `docs/CC-CMD-2026-12-08-chart-stroke-var-unresolved.md`, the 27th bare citation. No page file.
- field-laboratory: `6fa2441f` the retire's harness and the older instruments amended and re-run; `260dc97d` the client-path probe's two sentences ("STAGED" became "retired 2026-12-09"); `fcd8a4bb` and `9503ce4c` the served-page workflow and its run; `fd7f5fd9` the lab's own red, below.
- relay `a79fe43`: check 19's terminal state (the relay CC-CMD's task R2).

### Verified, and what stays STAGED (Rule 74)

Verified end to end: the served page's eight counts (two runners, one served page), the deploy and its Confirm step, smoke on the retired tree (1329 passed, 0 failed) and the harnesses, check 19 reading `PASS — retired` from a dispatched runner. STAGED, nothing new. The Lineup Edge build (its Tasks 5 to 7) stays STAGED behind three gates; its gate 2 (this retire) is met and recorded in section 12 of `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md`.

### Corrections to my own earlier statements (Rule 100)

1. **R1's text called Tier 0 the on-court path only.** Tier 0 also held the warm-up read of `fetchNBALiveBoxscore`; deleting it whole would have emptied the caches the compound brief reads. The commit kept that statement and its message says so; the relay CC-CMD's results entry records the correction.
2. **My records commit turned the client's Smoke Test + Live Verify red, and the retire's push sits inside the red.** `7e392f7c` made the 27th bare citation against a budget of 26; its own run, 48243153262, failed at "Document citations are anchored, not just numbered" at 06:23:25Z. Run 48248647826 on `a8ad9a8b` failed on the same step, and the steps and jobs after it (the credential checks, the Rule 99 ratchet, the push-retry check, live smoke, Layer 1, Layer 3 and the state update) did not run. `65f801af` anchored the citation; run 48250035034 concluded `success` at 07:22:19Z with every job, Layer 3 included, on the same page files (`git diff --stat a8ad9a8b 65f801af -- index.html src sw.js smoke.js field_utils.js` prints nothing). The red lasted from 06:23Z to 07:22Z. **Why it could happen:** neither `scripts/pre-commit` nor `scripts/pre-push` runs `scripts/check-doc-citations.mjs`; it runs only in CI. The finding is appended to `docs/CC-CMD-2026-12-07-ratchet-before-push.md`, the CC-CMD for checks that run only after the push, not filed again.
3. **The laboratory's `verify` was red from `76f4fd01` to `fd7f5fd9`,** my chart-stroke workflow having added one command the no-launch pin did not count (75 against 76). That is the laboratory's record (`outbox/lab-verify-no-launch-pin-2026-12-09.md` and `outbox/lab-verify-no-launch-pin-run-2026-12-09.md` there), named here because it ran across the same stretch.

### Not verified and not determined (each with the command that would answer)

1. **A browser or a service worker holding the older page.** The verdict's own coverage line says so. The command: a Playwright context loaded on the live URL with a service worker registered at SW_VERSION `2026-12-09b`, then a reload, reading `SW_VERSION` after `activate`.
2. **The retired page in a live compound prompt.** R14 runs in a vm with stubs. The NBA client-path probe's rehearsal has not been re-judged on the retired page; its NOT JUDGED cause (NBA game blocks absent from some compound prompts) is open.
3. **How a card looks.** Nothing visible should change: the Lineup Edge CC-CMD's section 5 records the on-court list and the stint keys as STAGED and inert, so the retire removes inert code. No screenshot was taken.

### Integration state (Rule 65)

1. Relay contract: none changed by the retire. The relay's check 19 now reads this repo's served page (`https://jubilant-bassoon.jeffunglesbee.workers.dev/`), a new coupling: if the page cannot be read, the verdict stays at the thresholds' `FAIL` with the reason appended, never `PASS`. 2. Client consumer: `fetchRosterAdvantage` keeps the warm-up read of `fetchNBALiveBoxscore`; the compound brief and Night Owl read the caches it fills. 3. Status: VERIFIED for the served page, the deploy and the harnesses; not measured in a browser. 4. Known mismatches: none.

### Residuals and owner decisions

- **Optional, the owner's:** whether to overrule section 6's "one miss" in the relay CC-CMD. It was applied as written and the retire is served. Overruling would mean restoring the retired code from `7e392f7c`; the relay's check 19 would then read `FAIL` naming the identifiers on the served page until a threshold or `NBA_LIVE_LOGS_FROM` changes.
- Unbuilt and unblocked: the Rule 99 ratchet's `git ls-files` walk (`docs/CC-CMD-2026-12-07-ratchet-before-push.md`, Task 5) and running the citation check before the push (the finding in that CC-CMD). Unchanged and waiting on the owner: the source for Lineup Edge's quality figure and ADR-006 OPEN 1; V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs.


## Part 10 (2026-12-09, about 08:20Z to 09:07Z): the citation check runs in `scripts/pre-push` (Task 6 of `docs/CC-CMD-2026-12-07-ratchet-before-push.md`), proved by four scenarios and ten variants as declared

HEAD at the start of this part: `0c89590b` (08:17:50Z, my Part 9 records). The spec is "Finding 2026-12-09 (about 08:25Z)" in `docs/CC-CMD-2026-12-07-ratchet-before-push.md`; the results are its entry "Results 2026-12-09 ... Task 6 is built" that follows it.

### Result

1. **`scripts/pre-push` runs the CI step's own two commands after the Rule 99 ratchet.** `node scripts/check-doc-citations.mjs --self-test`, then `node scripts/check-doc-citations.mjs`, each refusing the push on a non-zero exit with a message that names the command (the whole-tree refusal also names the CI step "Document citations are anchored, not just numbered"). A refused ratchet exits first. The change to the hook is 25 insertions and 6 deletions (`git diff --stat`), mode still 100755.
2. **Proof: `outbox/pre-push-citation-proof-2026-12-09.txt`** (from `outbox/pre-push-citation-mutation-2026-12-09.mjs`, red sets declared in its header before the first run): `coverage: 4 of 4 scenarios as declared on the hook under test` (C1 clean exits 0 and creates the ref, 35.0 s; C2 over budget exits 1 and the ref is absent, 35.9 s; C3 failing self-test exits 1 without running the walk, 0.4 s; C4 a refused ratchet exits 1 without any citation-check line, 0.4 s) and `coverage: 10 of 10 variants as declared` (nine non-equivalent variants each turned exactly their declared scenarios red, the hook as it was at `0c89590b` among them; the one equivalent variant survived as declared). First run, exit 0, 14 min 9 s.
3. **The ratchet's own harness, run over the new hook (the neighbour proof). `outbox/pre-push-ratchet-mutation-2026-12-08.mjs` copies the working tree's `scripts/pre-push` into its clone, so it ran over the hook with the citation check in it (08:46:12Z to 09:04:49Z, exit 0, 18 min 37 s): `coverage: 4 of 4 scenarios as declared (S1 to S4, the CC-CMD's); 6 of 6 including the hook's own NOTE (S5, S6)` and `coverage: 12 of 12 mutants as declared (0 not applied); 11 of 11 non-equivalent mutants turned exactly their declared scenarios red; 1 equivalent survivor declared`. Output: `outbox/pre-push-ratchet-neighbour-run-2026-12-09.txt`.**
4. **Task 6(c) decided and recorded: the whole-tree run, 35 s a push.** The owner may overrule it in one line; the changed-files mode is the alternative and is not started.
5. **The Finding's open question answered by measurement.** Neither hook runs five of the CI steps of `smoke-static`: the Layer 2 gate (1.0 s), the ruled-out vendor check (0.3 s), the literal-secret check (0.1 s), the push-retry check (1.0 s) and the exposed-credential check (152.2 s, timed while another harness was running). The four cheap ones are Task 7 in the CC-CMD, unblocked and not started.

### HEAD progression and smoke (UTC)

Client: `0c89590b` (08:17:50Z), then the bots' commits, then this part's commit. No page file changed in this part (`git diff --stat 0c89590b -- index.html src sw.js smoke.js field_utils.js` prints nothing before the commit), so SW_VERSION stays `2026-12-09c` and the smoke count stays what the pre-commit hook reads on the tree. The pre-commit hook runs on this commit.

### What each commit does

- This part's commit: `scripts/pre-push` (the citation check), `outbox/pre-push-citation-mutation-2026-12-09.mjs` (the harness), `outbox/pre-push-citation-proof-2026-12-09.txt` (its run), the neighbour proof file (`outbox/pre-push-ratchet-neighbour-run-2026-12-09.txt`), the CC-CMD entry, this part and the HANDOFF entry.

### Verified, and what stays STAGED (Rule 74)

Verified: the four scenarios and ten variants above, on clones pushing to a bare repository; the earlier ratchet harness on the new hook; the walk's reading of untracked files on a fixture (exit 0 on a clean tracked tree, exit 1 with one untracked document carrying one unanchored citation, `git status --porcelain` listing it as `??`); the timings of the five other CI-only steps (all eleven commands exited 0). STAGED: nothing new. Task 7 is recorded as unblocked and not started.

### Corrections to my own earlier statements (Rule 100)

1. **The Finding's Task 6(b) asked for one unanchored citation; the harness adds budget+1.** One citation fails only while the count already equals the budget (26 of 26 on 2026-12-09, measured at 08:51Z). The scenario would pass vacuously, with the hook refusing nothing, the day the count falls below the budget; budget+1 does not depend on today's count. The CC-CMD entry says so.
2. **The Finding's "Not covered" paragraph named three CI-only steps; there are five.** It listed the exposed-credential check, the literal-secret check and the push-retry check, and the measurement found the Layer 2 gate and the ruled-out vendor check as well (read from `smoke-and-verify.yml` and the two hooks' commands, 2026-12-09).

### Not verified and not determined (each with the command that would answer)

1. **The first push of this hook through the real checkout.** It is the push of this commit; its output is not in this part. The command that answers it: read the push's own output, which prints `pre-push: document citations` and the checker's two summaries, or a refusal.
2. **The exposed-credential check's cost with nothing else running.** 152.2 s was measured while the neighbour harness was running. The command: `time node scripts/check-exposed-secrets.mjs` on an idle machine.
3. **A scratch document in the working tree.** The check reads untracked `.md` files (measured on a fixture, not through the hook). The operational rule stands: scratch notes go to the session's scratchpad directory, not into the repository.

### Integration state (Rule 65)

1. Relay contract: none. 2. Client consumer: none; the change is the hook and its records, no page file. 3. Status: VERIFIED on clones for the four scenarios and ten variants and for the old harness's six scenarios; the real checkout's first push is read after this commit. 4. Known mismatches: none.

### Residuals and owner decisions

- **Optional, the owner's:** whether to overrule the whole-tree choice (35 s a push) in favour of a changed-files mode.
- **Unbuilt and unblocked:** Task 7 (the four cheap CI-only steps into the hook; the exposed-credential check's cost is the open choice) and Task 5 (the Rule 99 ratchet reads `git ls-files`; the same question for the citation check). Unchanged and waiting on the owner: the source for Lineup Edge's quality figure and ADR-006 OPEN 1; V2 broadcast chips Q1; the two questions of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`; the 52 status glyphs.
