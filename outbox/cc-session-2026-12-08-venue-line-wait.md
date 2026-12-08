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
