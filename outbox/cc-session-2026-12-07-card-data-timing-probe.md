# CC session 2026-12-07 (ET, part 4): Task 10, the card-data timing probe

Date: 2026-12-07. `SW_VERSION` unchanged (2026-12-07c, the other session's): none of the three commits below touches `index.html`, `src/legacy/field.js`, `sw.js`, `field_utils.js` or `wrangler.jsonc` (read from `git show --stat` of each). Authority: the owner's "Yes" to "I build Task 10's runner probe (about 20 minutes) and add the drama and venue lines to what it times". Spec: Task 10 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`; its Result paragraph is there (BUILD-ON-A: added to the open CC-CMD, no new CC-CMD filed). Branch: `main` throughout (`git branch --show-current` read `main`).

HEAD progression (client `main`): 490f11777 (the parent of the first commit), then 275425568, daccd0150, cac871372 (the runner's manifest), then the docs commit that carries this file (its hash is not written here, because it lands after this text).

## What was built

| commit | what |
|---|---|
| 275425568 | `scripts/card-data-timing-probe.mjs` (the probe; sha256 starts 67f60b38bfe95fbb), `outbox/card-data-timing-probe-mutation-2026-12-07.mjs` (its Rule 90 harness; 3f08e862909b0391) and the evidence of five mutation runs, each as .txt and .json |
| daccd0150 | `.github/workflows/card-data-timing-probe.yml`, `workflow_dispatch` only |
| cac871372 | the runner's own commit of the manifest `outbox/card-data-timing-2026-12-07T1530Z-47854575646-1.json` |
| the docs commit | Task 10's Result in the masked-reds CC-CMD, this session doc, the HANDOFF entry |

**The probe.** One run is ten controls, then N loads (the workflow passes 5) of the deployed page, one fresh Desktop Chrome context per load (`devices['Desktop Chrome']`, as `playwright.config.js`), 25 s each, one load at a time. Per load it records:

- a 250 ms timeline of five counts (game cards, all `.stream-chip`, `.game-card .stream-chip` with a name, `.venue-line`, `.card-drama-line`) and the page's `_fieldDataReady` flag; drama lines are counted for presence and their text is never read;
- every card as the page left it: sport, `data-gameid`, home, away, its `data-streams` marker, each chip's name, whether it has a venue line and a drama line;
- every `/v2/games` response the page fetched (games, which key carries a broadcast value, found by pattern and not assumed, and how many rows carry one) and every ESPN scoreboard response; every non-2xx and failed request from the relay and ESPN hosts; a path histogram of the other relay and ESPN routes; uncaught page errors;
- the join of relay rows to cards (by `data-gameid` first, else exact home and away names) and the six counts the Layer 3 judge tells apart over the markers.

The coverage line is part of the output and of the manifest: `coverage: X of N loads observed; patterns: ...`. Exit codes: 0 every load observed, 1 the self-test or a control failed (the page is not touched), 2 a load was not observed.

**The ten controls** run first, against the probe's own fixture server, and a control that disagrees ends the run: with-cards; chips-late (a chip 2.5 s after its card, which is what tells late from absent); no-chips; empty-chip (a chip with no name); chip-outside-card (F13 counts it, F05 does not); marker-oddities (one card of every marker kind); no-cards; blocked (a blocked main thread, so slow sampling is not read as absence); with-network (relay and ESPN answers including a 403 and an aborted request); refused (a closed port). The runner's manifest records 49 checks over the ten.

## Rule 90: the mutation proof, five runs

Declared outcomes were written from the mechanism before each run. The closing line of each, as printed (`outbox/card-data-timing-probe-mutation-<n>run-2026-12-07.txt`; the canonical json is the fifth run's):

| run | mutants run | behaved exactly as declared | self-test checks and controls |
|---|---|---|---|
| first | 63 of 63 (0 not applied) | 62 of 63 (B21) | 38 and 9 |
| second | 70 of 70 (0 not applied) | 70 of 70 | 42 and 9 |
| third | 100 of 100 (0 not applied) | 98 of 100 (M10, M11) | 48 and 9 |
| fourth | 100 of 100 (0 not applied) | 100 of 100 | 48 and 9 |
| fifth, the shipped code | 123 of 123 (0 not applied) | 123 of 123, one of them a declared survivor | 50 and 10 |

The fifth run's own closing line: `coverage: 123 of 123 mutants run (all), plus 1 baseline; anchors unique and applied: 123 of 123 (0 not applied); 123 of 123 behaved exactly as declared (1 of them declared survivors: no assertion can see them); each run executed the 50 self-test checks and the 10 controls, and the main-path mutants also the three whole-probe runs`.

Defects found, each in the instrument and none in the page:

1. **B21 (first run).** Declared: one red control, with-network. Observed: `controls [] exit 1 (0 ran)`. Investigated (Rule 77): the with-network check read `j.games[0].matchedBy` of an empty join, the TypeError rejected the controls' `Promise.all`, and the process ended in a stack trace with the other eight results unprinted. Fixed by code: `evaluateChecks` (pure) turns a throwing check into one red row naming the exception; self-test T39 to T42 pin it; mutants P23 to P29 break it; B30 is B21 plus the controls calling each check directly, which must reproduce the crash and so proves the wiring. B28 of the first run edited an inline line that `evaluateChecks` replaced; the same edit sits at its new place as P26 and B28 is retired. The second run's first attempt aborted at that anchor (`ABORT: B28: anchor occurs 0 times`, exit 2, nothing run).
2. **M10 and M11 (third run).** The declaration was wrong, not the code: the mechanism left out the gate that stops a run on a red control. G03 and G04 replaced them and were declared before the fourth run.
3. **Chip name.** `named` was computed from `textContent`, which includes the tooltip span `chipHTML` appends, so a chip with no name but a tooltip read as named. The name is now the chip's first direct non-blank text node, which is what `chipHTML` writes first. Pinned by the empty-chip and with-cards controls and by B45 to B47.
4. **The line's three bundle numbers (fifth run).** On the fixture they read 1, 0 and 0, so a wrong-field print would have hidden behind two zeros; found by reading the harness against the new code, before any run. Fixed by code: the with-cards fixture's second card carries marker `1` (a bundle of 1 that drew no chip), the numbers read 2, 1 and 0, and M13 and M14 mutate the line. One pair, `chips on no card` and `media cards`, is 0 and 0 there and cannot be separated: M15 is a declared survivor, the first in this harness, counted in the coverage line so it cannot be read as caught. The controls and the manifest's own fields carry each value; the printed pair is a convenience view.
5. **P43 (fifth run, before any mutant ran).** Its anchor `typeof c.dataStreams === 'string'` occurs twice (`markerFacts` and `cardLines`); the harness printed `ABORT: P43: anchor occurs 2 times` and exited 2 with nothing run. The anchor is now the whole `const marked = ...` statement.
6. **Edits after a run, disclosed.** The harness's header comment (comment text only) was edited after the fourth run; the fifth run is the run of the harness as it stands. One patch script aborted on its own assertion before writing, so the harness file was unchanged. A baseline check that printed `controls 0 ... exit 1` ran without `PW_CHROMIUM_EXECUTABLE`, so no browser launched; the real baseline read AS-DECLARED.

## Rule 100: premises, each with the command that tried to refute it

| premise | the command | result |
|---|---|---|
| The relay stopped sending broadcasts (Task 10's first reading) | the probe's join over the page's own `/v2/games` responses (manifest `relayJoin.summary`) | Refuted: 8 of the day's 12 relay rows carry a value; the 4 NHL rows carry no such key |
| The page draws chips on V2 cards from the relay's `streams` | the `data-streams` marker and chips read on every card (manifest `cards`) | Refuted: marker 0 on 12 of 12 V2 cards, 0 chips on the 8 whose rows carry a value |
| F05 looks 2000 ms after the `_fieldDataReady` sentinel (the CC-CMD's own earlier paragraph) | `git show 452165ff1^:field_browser.test.js`, F05 with `awaitReady` and `cardsRendered` | Refuted: F05 waits for a card first, so its look is 2000 ms after the first card (the sentinel was already true). The viewport tests are the same, 3000 ms after a card (`expectLineShown`). The Result's margins were recomputed on that basis before it was written; the plan to quote the sentinel-based numbers was dropped. The same premise sits in the carrier-wait section of the other session's addendum ("about 2.3 to 2.5 s"); recomputed from the manifest's change points, the wait after F05's buffer is 0.52 to 1.53 s, recorded as item 6 of that addendum's corrections list |
| The red began at the UTC date boundary (green 23:41Z, red 00:45Z) | read `fieldTodayIso` | The page's slate date `TODAY_ISO` is the ET day with a 4 AM cut, so it does not move at 00:00Z. Scope: other date computations in the page were not read, so this is not published as a finding either way |
| No request to the NBA route at 15:30Z means Task 11's 403 stopped | `git log -S"asked only when something reads the answer" -- src/legacy/field.js`; `gh api` on the `deploy-gate.yml` runs; the marker on all 13 cards | Refuted: 9278e0c58 (14:09Z) stops the request; run 47838564949 deployed it (success 14:11Z) and run 47840938593 deployed the later 46fc3a715 (success 14:23Z), whose marker the 13 cards carry |
| The 14 relay rows with no card are tonight's missing cards | the join rows by sport, and the page's `/v2/games` requests by date | Refuted: 14 rows are 7 MLS games of 2026-12-02, 12-05 and 12-06, each fetched twice; tonight is 12 rows and 13 cards |
| The six viewport tests skip for a layout reason | read `expectLineShown` and its Group 3 comment | Refuted: they skip when no such line exists at their look ("data, not layout") |
| `chips-after-cards` means chips arrive late on the cards that have them | the per-card rows in the manifest | Refuted: the only chips are on the 13th card; `pattern` is F13's page-wide view |
| The ESPN scoreboard bodies are the service worker's offline stub | NOT run. The command that would: a probe that prints `response.fromServiceWorker()` and the body for the 13 ESPN responses | Untested, so reported only as "not investigated" (the key set equals the stub's) |

## Runner result

Run 47854575646 succeeded; the runner committed the manifest in cac871372 (1 of 1 artifact files on main byte for byte). Coverage: 10 of 10 controls, 5 of 5 loads observed, one hour (15:30Z on Monday 2026-12-07, 10:30 ET), loads in sequence. Figures, identical in all five loads: 13 cards (12 V2 and the golf card); 12 relay rows for the day, 8 carrying a broadcast value; 0 of those 8 render a chip; the only chips (3) are on the golf card, which has no relay row; `data-streams` is 0 on 12 of 13 cards; `_fieldDataReady` first true at 1620 to 2010 ms, first card at 2575 to 3914 ms, first chip and venue line at 5899 to 6432 ms; no drama line at any sample. Task 10's Result paragraph carries the decision (the data support "the tests assume games with broadcasts exist", narrowed to "some card carries a chip when they look"; they do not support "the relay stopped sending" or "the page stopped rendering" as a change) and the limits.

## Integration state (Rule 65)

- **Relay contract.** `GET /v2/games?sport=<sport>&date=<YYYY-MM-DD>` answers `{sport, date, games, count, source}`; each game carries `streams` (`label`, `market`, `type`) on NBA, Serie A, La Liga, NFL and MLS rows at 2026-12-07 15:30Z; the NFL row also carries `broadcasts`; the NHL rows carry neither key (verified 2026-12-07 by the page's own requests on a runner, Monday before any game; other hours unread). TTL not read in this session.
- **Client consumer.** `_v2SectionGame` sets no `streams`, so a V2 card draws no chip; `streamBundleSize` writes `data-streams` on the card root (46fc3a715); chips are drawn from a game object's `streams`, which only legacy rows (the golf card) carry.
- **Integration status.** Relay to page: VERIFIED at 15:30Z (the manifest: 8 relay rows with a value, 0 chips on their cards). Chips on V2 cards: NOT BUILT, an owner decision named in the message of 46fc3a715.
- **Known mismatches.** The relay serves `streams` on 8 of 12 rows and the page renders 0 of 8, by design; NHL rows carry no broadcast key.
- Nothing is STAGED by this session: the probe has its consumer (the workflow) and the harness is a proof file.

## Not shown, and not done

1. The evening sample (live games). At 10:30 ET no game was live, so this sample shows a drama line at no sample and a venue line only on the golf card. To settle it (what carried a chip at 23:41Z on 2026-12-06 is not recoverable: the earlier Layer 3 logs record nothing per card): `gh workflow run card-data-timing-probe.yml` at the hour of the re-run the other session armed (`trig_01Vvj2ht7MhHGYNxJ5vP4vA8`, 2026-12-08T01:40Z), then read `changes` and `cards` in the new manifest; it times the venue and drama lines card by card, which is Task 12's premise. One run of about 2.5 minutes. Scheduled by the other session's re-run trigger `trig_01Vvj2ht7MhHGYNxJ5vP4vA8` (2026-12-08T01:40Z; its step 2b dispatches this workflow in the same minute and records the manifest; read back with `get_trigger`). At the owner's word ("Schedule it") this session first created a second one-shot, `trig_01HkxU2kkC9VKvVCNGV56vrm` (17:32Z), then found on pulling that f8d4a218d (16:26Z) had already put the dispatch into the other trigger, and deleted it before it fired (BUILD-ON-A): one dispatch is scheduled, not two. A dispatch of this workflow with an invalid ref answered 422 "No ref found" and not 403, so permission looked present; the real dispatch is unproven until it runs.
2. The ESPN `{error, cached}` bodies (13 of 13): whether the page was served the service worker's offline stub, and why a fetch would throw on a runner. Not investigated.
3. The revised F05 and F13 (452165ff1, with the carrier wait of defdeac99) on the live page: not run by this session. Read afterwards from the first two deployed Layer 3 jobs that ran them (jobs 146773639324 and 146775964240, runs 47859318664 and 47860278876), after the corrected range of 0.52 to 1.53 s had been pushed in c3fdd10cb: F05 waited 1056 and 1097 ms, F13 1462 and 1598 ms; all four below the 2.3 to 2.5 s of the sentinel-based reading, three inside the range and one 73 ms above its top. The same two jobs skipped all six viewport line tests (28 pass, 0 fail, 10 skip, 0 flaky in each); the skip reasons are not printed, so whether a venue line existed seconds later in those pages is not read.
4. That the page drops the relay's `streams` on ingestion rests on the source comment and 46fc3a715's message; the manifest shows the effect only.
5. Task 11's own paragraph in the CC-CMD predates 9278e0c58 and still says no change to `fetchNBARelayScores`; the other session's addendum supersedes it (item 2 of its corrections list), and the Result's route paragraph states only what this probe saw (0 requests in 5 of 5 loads, the effect of that gate). Task 11's paragraph was not edited here.

Another session landed 9278e0c58, 46fc3a715, 452165ff1, da266cf2c and 389c2ea44 on the same CC-CMD's tests while this one ran, then 767e4e15d (its addendum, which armed the 2026-12-08T01:40Z re-run) and 5ee89f802 (which folded this probe's manifest into the masked-reds and V2-chips CC-CMDs). Their messages were read before the Result was written (BUILD-ON-A) and are cited there. The push of this session's docs commit was rejected behind 5ee89f802 and the rebase conflicted on HANDOFF.md only, resolved by keeping both entries (this one renumbered part 5). Reconciled against their addendum: the Result's Timing and Task 11 paragraphs were corrected or shortened, and item 6 was appended to the corrections list of their addendum (the read moments of F05, F13 and the viewport tests are measured from the first card, not from the sentinel). No existing sentence of theirs was changed; item 6 is the only text added inside their addendum.
