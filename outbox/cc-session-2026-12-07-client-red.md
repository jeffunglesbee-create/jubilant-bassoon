# CC session 2026-12-07: the client red fixed (the dead NBA request gated, the broadcast-chip tests on a data-streams oracle, a wait for the card they judge), the Layer 3 engine at revision 5, two proposals held

**Date:** 2026-12-07
**Scope:** jubilant-bassoon: `src/legacy/field.js` (two small changes), `smoke.js`, `field_browser.test.js`, the Layer 3 mutation engine and its proofs, one workflow's labels, docs. field-relay-nba: one CC-CMD update (docs only, `fc4d174`).
**Instruction:** the owner's "Fix the client red" (2026-12-07), on the standing orders "go with the best recommendation and state it", "no fallbacks, only fixes" and BUILD-ON-A. The red: `smoke-and-verify.yml`, job "Browser runtime tests (Playwright)" (Layer 3), red on main since the run created 2026-12-07 00:45Z.

## Result

Run 47846313405 (a push of `389c2ea`, created 14:48:35Z) concluded success: Layer 3 job 146728101727, `25 pass · 0 fail · 12 skip · 0 flaky` (Playwright's own totals `25 expected · 0 unexpected · 12 skipped · 0 flaky`); F03, F04 and F10 pass; the saved log names `todaysScoreboard_00.json` 0 times. The 12 skips are F05, F13, F14, F15, F17, F21 and the six viewport line tests. F05 and F13 skip because they read before the page draws the one card that was given a broadcast bundle; the wait that fixes that is committed in the same push as this file and is NOT yet proven on the deployed page (see "Integration state").

## HEAD progression and smoke

Client start `6f45761`. Commits already on main when this file was written are named by hash; the ones that land with this file are named by path, because a commit's hash is not known until it lands (`git log --format=%h -1 -- <path>`).

| commit or path | what changed |
|---|---|
| `9278e0c` | `src/legacy/field.js` `fetchNBARelayScores` returns after its `RELAY_HEALTHY` check when `FIELD_V2_SOURCES.nba` is on and `FIELD_DEBUG` is off: nothing reads the answer in that state and the request existed only to fail on the relay's 403. Smoke A758 (8 designed cases over the real function text); `outbox/fetch-nba-relay-gate-mutation-2026-12-07.*` (12 of 12 as declared). `SW_VERSION` 2026-12-07b. Removes F03, F04 and F10 from the red. |
| `46fc3a7` | A game card writes `data-streams="N"`, the size of the bundle it was given (`streamBundleSize(g)`), on its root tag. Smoke A759 (12 designed helper cases and the root tag cut from the template); `outbox/stream-bundle-marker-mutation-2026-12-07.*` (15 of 15 as declared). `SW_VERSION` 2026-12-07c. |
| `452165f` | F05 and F13 judge each card by what it was given: `collectStreamCards`, `judgeStreamCards`, and S05, S05b, S06 in `field_browser.test.js`; `outbox/stream-chips-oracle-mutation-2026-12-07.mjs` (revision 1: 32 of 32 runs as declared). |
| `da266cf` | Layer 3 mutation engine revision 5 (F13 under mutation, TESTS 15 to 16; mutant I rebuilt on the marker; S1 to S3 new); the engine's own proof `outbox/layer3-mutation-engine-proof-rev5-2026-12-07.txt` (65 of 65 engine mutants as declared, 45 of 45 self-test checks seen failing); the chip-mutant rig (10 of 10 rows as declared). Turned `Smoke test (static)` red: see "The ratchet". |
| `389c2ea` | The rig no longer defaults its sabotage variable (the Rule 99 ratchet counted one new `|| ''`). |
| `field_browser.test.js`, `outbox/stream-chips-oracle-mutation-2026-12-07.mjs`, `outbox/stream-chips-oracle-mutation-result-2026-12-07-rev2.*` | The carrier wait: `awaitStreamCarrier`, called once by F05 and once by F13 after the ready wait; S06 pins its position and count, S07 runs it against five real pages and two stubbed errors; the harness at revision 2: 48 of 48 runs as declared. |
| `.github/workflows/layer3-mutation.yml` | Names and comments only: 29 runs of 16 tests, the measured 13 min 35 s of the first revision-5 run, the 21-minute worst case with the wait. |
| `docs/CC-CMD-2026-12-07-ratchet-before-push.md`, `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` (new), `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, this file, `HANDOFF.md` | Docs. The ratchet CC-CMD gets its third instance; the V2-chips CC-CMD is new, PROPOSED and HELD for the owner; the masked-reds CC-CMD gets "Status addendum 2026-12-07, part 2" (the per-run table to 14 logs, the carrier wait, the engine's first revision-5 run, Task 12, five corrections). |

Smoke: 1198 at the start (HANDOFF's last figure), 1207 after `9278e0c` (its message: 1205 passed and 2 failed before the fix, 1207 and 0 after), 1221 after `46fc3a7`; `smoke.js` has not changed since, and `node smoke.js index.html` on the committed tree, 2026-12-07, printed `1221 passed, 0 failed`. `SW_VERSION` 2026-12-07a at the start, 2026-12-07c at the end; the commits after `46fc3a7` touch no deploying file (`index.html`, `sw.js`, `field_utils.js`, `wrangler.jsonc`) and bump nothing.

## What was read, and from what

- **The red, per run.** The Layer 3 job logs of 14 runs (the table in the masked-reds CC-CMD, Task 10 and its addenda), read with `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<id>/logs`: F13 failed in 13 of 14, F05 in 11 of 14, F03, F04 and F10 in 5 of 14, and none in the last. Two causes, as the earlier addendum said: the broadcast-chip pair from 00:45Z, the NBA scoreboard trio from 06:09Z.
- **The page, as built.** The handoff browser on the deployed page, about 14:25Z: 13 `.game-card` elements, 12 V2 cards `data-streams` 0 with no chip, one Golf row `data-streams` 3 with three named chips and a `.venue-line`. Polled once a second from navigation: 12 cards at 5.6 s, 13 at 7.6 s, unchanged to 24.6 s.
- **The code.** `_v2SectionGame` sets no `streams`, by design since 2026-09-12 (`docs/CC-CMD-2026-09-12-past-date-slate-from-relay.md`, CLOSED, line 56); `fetchSchedule` (`src/legacy/field.js`, lines 22144 to 22583) sets `window._fieldDataReady` at 22175 and arms the Golf timers at 22445 to 22512 (a 4000 ms timer, then a 300 ms injection); F05 and F13 read at the sentinel + 2000 ms, the six viewport line tests at the sentinel + 3000 ms (`field_browser.test.js:783`).
- **The relay.** `probe_relay_route /v2/games?sport=<s>&date=2026-12-07`, one reading each: nba 4 of 4 games with `streams`, nfl 1 of 1, nhl 0 of 4 (source `nhle`). `probe_relay_route /nba/liveData/scoreboard/todaysScoreboard_00.json`: 403, body `nba returned 403`, at about 14:46Z and 14:51Z.
- **The engine.** Run 47845145291 (dispatch, head `da266cf`, job 146718847303, `failure`): `coverage: 18 of 28 mutants as declared (0 not judged, 0 not applied); control red: none; control skipped: F05 F13 F14 P3-02 P3-04 L1-02 L2-03 L2-04 T2-03` (the full line is in the masked-reds CC-CMD). The previous run, 12-06 22:52Z (47712708586, job 146281866582, `success`): `25 of 25 mutants as declared`, control skipped F14 only.

## Corrections to my own earlier statements (Rule 100: a premise is refuted by one command before it is published)

1. The message of `46fc3a7` says F13 was red in 8 of the 11 runs and that exactly one of the two chip tests was red in each of the last five. The saved logs say 11 of 11 for F13 and two of the five. Recorded in the masked-reds CC-CMD, correction 4. The message is on main and cannot be amended.
2. The message of `452165f` says "red in most main runs". The count is 13 of 14 and 11 of 14 over the logs I saved, which are not every run in the window (correction 5).
3. My first plan for the viewport tests was to build a wait for them in this push. The one command that could refute its premise (a `.venue-line` on the page a few seconds after the sentinel, on a day when their control skipped) showed one observation only (V13's L2-03 in run 47845145291), so Task 12 is conditional on a re-run instead of built.
4. A first iframe-based timeline read 0 cards for 25 s: the framed page does not render. It was discarded and the timeline above comes from a fresh navigation.
5. In `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` the coverage paragraph said "the two dated registry lines" were excluded from the 20 call lines. The command prints 23 lines: 20 calls, one dated registry line (1057) and two comment lines (12743, 20251). Fixed before the file was committed.

## The ratchet (a defect the push found)

The first push of the rig (`da266cf`) turned `Smoke test (static)` red: the Rule 99 ratchet counted one new `|| ''` (10 against a baseline of 9) in a proof script under `outbox/`, the scanner counts `outbox/` too, and Layer 1, live smoke and Layer 3 were skipped. Fixed in `389c2ea`. Reproduced locally with the CI step's own command against a fresh clone of the relay in a directory named `field-relay-nba`, before the fix and after. `scripts/pre-commit` does not run the ratchet, so it is the third push caught only by CI; it is recorded in `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (PROPOSED, HELD for the owner's Q1). Before this push the ratchet was run on the tree that was committed: see the gates below.

## Not verified and not determined (each with the command that would answer it)

- **The carrier wait on the deployed page.** Blocked by: it has not run in a Layer 3 job. Unblocked by: the Layer 3 job of this push. Verify: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | grep -a -E "^(F05|F13):"` prints, for each, `waited N ms (cap 15000 ms) for a card given a broadcast bundle: one is on the page` and then the judge's own line with its denominators (or `none appeared` and a skip line), and the job's summary lists neither as failing. Also read the two tests' printed durations: the worst case of one run (30 s navigation, 20 s ready wait, 2 s, 15 s cap) can pass the 60 s test timeout only if every step is slow at once.
- **The engine on the chip rows with the wait.** The only revision-5 run (47845145291) is of the head before the wait. The re-run armed for 2026-12-08T01:40Z (`trig_01Vvj2ht7MhHGYNxJ5vP4vA8`) is the first with it; it also reads the six viewport tests on a data-bearing evening (Task 12).
- **Why V13's L2-03 was red while V4 to V6 saw no venue line.** A fit with the late Golf row and the 3000 ms read, on one page load of 29 and with no timeline taken in that run: not determined.
- **Whether the green of 23:41Z on 12-06 was a legacy row with a bundle.** The earlier logs record nothing per card; not recoverable.
- **`fetchNBAScoreboard()` on a day with an NBA final or play-by-play.** It reads the same 403 route (`src/legacy/field.js`, about lines 36995 and 43080); F03 and F10 can go red again on such a day. The owner's (a), (b) or (c).

## Integration state (Rule 65)

- **`data-streams` on game cards.** Producer: `streamBundleSize(g)` in `src/legacy/field.js`, written on the card root tag. Consumer: `collectStreamCards` and `judgeStreamCards` in `field_browser.test.js` (F05, F13). Status: VERIFIED on the deployed page (the marker is read in run 47846313405 and by the handoff browser: 12 cards 0, one card 3). Known mismatch: none.
- **The broadcast bundle on V2 cards.** Relay contract: `GET /v2/games?sport=<s>&date=<d>` serves `streams` (`{label, market, type}`) for nba and nfl, nothing for nhl. Client consumer: none by design (`_v2SectionGame`). Status: UNRESOLVED, owner decision. Known mismatch: the page drops what the relay serves; see `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md`.
- **F05 and F13 against the Golf card.** Status: STAGED. What is staged: `awaitStreamCarrier` and its two calls. Blocked by: no deployed Layer 3 job has run it. Unblocked by: the job of this push. Verify: the command under "Not verified" above.
- **NBA scoreboard.** Relay: `GET /nba/liveData/scoreboard/todaysScoreboard_00.json`, 403 (the upstream refusal passed through). Client consumer: `fetchNBAScoreboardViaRelay` through `fetchNBARelayScores` (now gated) and `fetchNBAScoreboard` (not). Status: gated for the scoreboard leg and VERIFIED green on Layer 3; the route itself UNRESOLVED, owner-gated.

## Residuals (each is in a CC-CMD; none was started beyond what is stated)

- Owner decisions, three: Q1 of `docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md` (do V2 cards draw broadcast chips; recommendation (a)); options (a), (b), (c) of `field-relay-nba` `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md`; Q1 of `docs/CC-CMD-2026-12-07-ratchet-before-push.md` (what the hook does without a relay checkout; recommendation: refuse and name the path).
- Task 12 of the masked-reds CC-CMD: conditional on the re-run above.
- When no card ever carries a bundle, F05 and F13 skip: a data-side regression that empties every bundle is not seen by Layer 3 (stated in Task 10).
- The six viewport line tests print no reading of what they found or when (Task 12).

## Gates run on the tree that was committed (2026-12-07)

The numbers are the scripts' own printed lines, not mine.

- `node smoke.js index.html`: `1221 passed, 0 failed`. `node field_unit.js`: `103 passed, 0 failed`. `node field_smoke.js index.html`: exit 0. `scripts/pre-commit` ran at each commit and blocked on none.
- The Rule 99 ratchet, the CI step's own commands against the relay at its origin/main (`fc4d174`), in a directory named `field-relay-nba`: `node scripts/mutate-absence-collapse-ratchet.mjs` printed `all mutations applied and caught; none reported a pass`; `node scripts/check-absence-collapse.mjs . <relay> --require=src/legacy/field.js --require=field-relay-nba/src/index.js --baseline=docs/absence-collapse-baseline.json --baseline=<relay baseline>` printed `ratchet OK`.
- `python3 scripts/check-push-lands.py`: `OK: all 104 push-retry loop(s) verify that the push landed`. `node scripts/check-workflow-dup-keys-logic.mjs`: `8/8 checks passed`; `node scripts/check-workflow-dup-keys.mjs`: `checked 145 file(s) in .github/workflows`.
- `node outbox/layer3-chip-mutants-rig-2026-12-07.mjs`: `10 of 10 rows as declared`, byte for byte the committed result. The oracle harness: `48 of 48 runs`, see above. The doc gates of the static job, each self-test then run, all exit 0, with this file and the other docs staged: `check-ruled-out-terms` (`COVERAGE: 5553 tracked files, 5093 exempt (docs/, outbox/, this file); the other 460 were checked by name and, when text, by content` and PASS), `check-doc-citations` (`PASS  every anchored citation resolves`, `PASS  bare citations do not grow (budget 26)`), `check-exposed-secrets` (PASS), `check-no-literal-secret-writes` (`PASS  no workflow installs a credential from a literal`), `check-session-docs-indexed` (`checked 14 session doc(s) from the last 14 day(s) (of 164 in outbox/ overall) against HANDOFF.md`, PASS). The ratchet was run again with these docs in the tree: `ratchet OK`.

## Reading the landing

No hash is written here for the commits that land with this file. For each path in the HEAD-progression table, `git log --format=%h -1 -- <path>` names its commit, and `git show origin/main:<path> | cmp - <path>` exits 0 when the file on origin/main is byte for byte the file in the working tree.
