# CC-CMD 2026-12-15: one score/clock block on live cards, the held sports (soccer, MLB) and the screen-reader clock

**Status:** PARTLY BUILT. Task 1 answered and Task 2 built on 2026-12-15 (ET 12-14), commits `566a124` and `9131d55`, Deploy gate run `49461194277` serving SW `2026-12-14e`; a live soccer card on the deployed site is STAGED (session doc `outbox/cc-session-2026-12-03-thread-in-sheet.md`, section "Commit D"). Task 3 (MLB) and Task 4 (screen-reader clock) remain open as written below. Filed 2026-12-15 as the second CC-CMD that Rule 87.4 requires of `docs/CC-CMD-2026-12-03-live-card-one-block-other-sports.md` (its RULING lines, written the same day on the owner's "go with your recommendation on the other sports"). That file's NHL, NFL and CFB rulings are built (commit C). This file holds what it ruled "not yet", each with what blocks it, what unblocks it and the command that proves it.

**BUILD-ON-A search (2026-12-15, by content):** `grep -ln "homeFirst\|buildCardTimeDisplay" docs/CC-CMD-*.md` returned `2026-07-11-per-card-render-isolation`, `2026-07-18-debrief-phase2-schedule-compound` and `2026-12-03-live-card-one-block-other-sports`. The first two mention the function only as a call-chain name (per-card render isolation; a schedule-compound refactor that "requires explicit authorization" and is unrelated to the pill's text). Neither holds a ruling or a hold on the pill's period label or score order. `eed8bf8` (2026-12-03, subject "soccer score order & ticker", empty body) is the commit that introduced `homeFirst`; it is the only statement of intent for soccer's order and Task 1 reads it as such. Nothing here undoes or works around a ruling or a hold.

**Scope:** `jubilant-bassoon` only: `src/legacy/field.js` (`buildCardTimeDisplay`, `liveScoreInPill`, `buildSafeScoreWrap`, the `.game-time` patch in `renderESPNScores`), `smoke.js` (GAME-PILL-5), `outbox/live-card-pill-harness-2026-12-03.cjs`, `outbox/live-card-sport-probe-2026-12-15.cjs`. Out of scope: the story tape, the app shell, any relay change (the relay's soccer frame is read, not changed).

## Probe block (run first, Rule 87.1; every value below was read on 2026-12-15 at client `3191806` and must be re-read at HEAD)
```
git log --oneline -5
grep -n "function liveScoreInPill\|function buildCardTimeDisplay\|function isSoccerSportLabel" src/legacy/field.js
grep -n "const homeFirst" src/legacy/field.js
# what each held sport shows today (real client, mocked relay, frames shaped by the relay adapters): committed output
cat outbox/live-card-sport-probe-2026-12-15.txt
# the relay's live soccer frame: periodNum 1/2/3/5 derived from elapsed, periodLabel `${elapsed}'`, clock = ESPN displayClock ("63'", "90'+4'")
grep -n "const periodLabel = state !== 'live' ? '' : \`\${elapsed}'\`" ../field-relay-nba/src/index.js
```

## What the probe measured (artifact: `outbox/live-card-sport-probe-2026-12-15.txt`; relay mocked from adapter source, because no game of any sport was live on 2026-12-15)
| card | pill (top right) | `.score-wrap` |
|---|---|---|
| soccer, Arsenal (home) 2, Chelsea (away) 1, 63' | `1–2 '2` | `2–1` · `2H 63'` · no status line |
| soccer, half time (relay `isHalftime`) | `0–0 '1` | `0–0` · `1H 45'` |
| soccer, stoppage `90'+4'` | `1–1 '2` | `1–1` · `2H 90'+4'` |

Two defects sit in the soccer pill today, and the one-block change would promote both from "a duplicate" to "the only score on the card":
1. **The period reads `'2`.** `buildCardTimeDisplay` builds `${prefix}${period}`, and soccer's prefix is `'`. The minute (`63'`) is in `eData.clock` and is not shown in the pill.
2. **The order is away–home although the code intends home–away.** `homeFirst` is `isSoccerSportLabel(eData?._sport || '')`. Measured by instrumenting a scratch build: on the pill's path `eData` carries the keys `state, period, clock, detail, homeScore, awayScore, homeName, awayName, home, away, periodPrefix, ts, sources, confidence, mismatch, _pm24_matched`, and no `_sport` (`findScore` returns the source-tagged witness, which has none). So `homeFirst` was false for every card in the run, soccer included. The wrap shows `2–1`; the pill shows `1–2`.

## Task 1. Owner questions (each has a recommendation; "go with your recommendation" answers all four)
- **Q1. Soccer pill order.** Recommendation: home–away on live and final, the order `homeFirst` and `eed8bf8` intend. Derive it from `classifySport(...).isSoccer` (`periodPrefix === "'"` is its own first test) and pass it in `opts`, not from `eData._sport`, which is absent on this path.
- **Q2. Soccer pill text.** Recommendation: `2–1 2H` with the minute in the `.gt-clock` span (`63'`, `90'+4'`), the half from the same expression `computeGameNarrative` uses (`${half}`), so the pill carries what the wrap's `2H 63'` carries today. Half time: `HT` from the relay's `situation.isHalftime`, with no minute.
- **Q3. Final soccer cards.** Q1 changes the final pill's order too (`${a}–${h} F`). Recommendation: yes, in the same commit as the live change, because a score that flips order at the final whistle is worse than either order. This is a visible change to every soccer final and needs the owner's word, which is why it is a question and not a task step.
- **Q4. The empty wrap.** Soccer's wrap has no status line, so with the score row gone `.score-wrap` holds nothing. Recommendation: let it collapse (the card gets shorter, as the NBA card did by 18 px), and measure the card height before and after at 1440 and 390.

- **ANSWER Q1 (2026-12-15, owner: "go with Claude's best recommendations").** As recommended: home–away on live and final. The order comes from `classifySport(...).isSoccer`, passed in `opts.homeFirst` by both callers (`livePillOpts`).
- **ANSWER Q2 (2026-12-15, same words).** As recommended, with one correction found by measurement (Rule 100). The pill reads `2–1 2H` with the minute in the `.gt-clock` span (`63'`, `90'+4'`); extra time reads `ET` and the minute, a shootout reads `PEN` with no minute. The recommendation said HT would come "from the relay's `situation.isHalftime`". That premise was refuted by one instrumented probe: the pill's score object (the `findScore` witness) carries no `situation` and no `_sport`. The flag is now carried through the V2 witness as the boolean `isHalftime` and read only while `period === 1`, so a flag the relay left set cannot turn the second half into `HT`. Half time reads `2–2 HT` with no minute (the real half-time body has clock `45'+3'`, which is stoppage, not a minute to show).
- **ANSWER Q3 (2026-12-15, same words).** Yes. The final soccer pill is home–away in the same push (`2–1 F`; it read `1–2 F` beside a wrap that read `2–1 Final`). The wrap of a final card keeps its score row.
- **ANSWER Q4 (2026-12-15, same words), corrected.** The recommendation said "let it collapse". The wrap's content does go (no score row, no period label, no status line: `wrapHTML` is empty), but the box does not measure under 24 px, because `grid-row:3` is held at `minmax(1.5rem,auto)` on every live and final card by PM-26-C2, the layout-shift guard, so the wrap is stretched to that floor. That floor stays: the final card puts the score row back in the same row, and removing the floor would shift the card at the final whistle. Measured card height (same mocked frame, Arsenal 2–1 Chelsea at 63'): 1440 px 272 → 240 (−32 px), 390 px 270 → 266 (−4 px). The harness check is "no taller than the 24 px reservation" (it was 25 px at 1440 and 28 px at 390 with the score row).

Unblocked: the four answers are written under this heading. Verify: `grep -c "^- \*\*ANSWER" docs/CC-CMD-2026-12-15-live-card-one-block-held-sports.md` prints 4.

## Task 2. Build soccer (after Task 1), two commits
1. **Prerequisite commit: the soccer pill, live and final.** `buildCardTimeDisplay` takes `opts.homeFirst` and `opts.periodLabel` from its two callers (the poll patch has `_sc`; the first-render caller at the `.game-time` template builds `classifySport(g, _ed)` for it). Done when `outbox/live-card-sport-probe-2026-12-15.txt`, re-run, prints the soccer pill as `2–1 2H` + clock `63'`, `0–0 HT`, `1–1 2H` + clock `90'+4'`.
2. **Feature commit: soccer joins `liveScoreInPill`.** Widen the predicate with `sc.isSoccer`, drop the `!sc.isSoccer` exclusion and flip GAME-PILL-5/C11 and C12 from `want: false` to `want: true`. The wrap's score row goes; the drama line stops repeating `2H 63'`.

Every sport added needs its own harness row group (live, minute change, score change, extra time (relay `periodNum` 3), shootout (`periodNum` 5, `isShootout`), final) and its own mutant, run first on the pre-change build to show red (Rule 90). Row 7 of the harness (the live Premier League control) is replaced by the new group, not deleted.

## Task 3. MLB, when a live game exists
Blocked by: MLB is off season (read 2026-12-15 via `probe_relay_route`: `/v2/games?sport=mlb` returned `games:[]`), so the baseball card cannot be observed. Its section is built outside the V2 injector (`scripts/check-v2-section-labels.mjs`, `SECTION_BUILT_ELSEWHERE.mlb`: "FETCH_LEAGUES / the ESPN fixture sweep builds Baseball (MLB)"), and the diamond (`sitHTML`, `.baseball-sit`) lives in the wrap. Both facts are read from source; how that card behaves live is a question for a live card.
Unblocked when `/v2/games?sport=mlb` returns a game with `state:"live"`:
```
curl -s "https://field-relay-nba.jeffunglesbee.workers.dev/v2/games?sport=mlb" | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8"));const l=d.games.filter(g=>g.state==="live");console.log(l.length);process.exit(l.length?0:1)'
```
(or `probe_relay_route` with route `/v2/games?sport=mlb` where the sandbox blocks `*.workers.dev`). Then: run `outbox/live-card-sport-probe-2026-12-15.cjs` with a live MLB frame captured from that route, read what the pill and wrap show, and rule from the measurement. The wrap's label for baseball is `Inn N` with no clock (`espnPeriodLabel('T', n, '')`); the pill today builds `${prefix}${period}` (`T3`). So the questions are whether the pill takes `Inn N` through `opts.periodLabel` as NHL and NFL do, and whether the pill alone carries enough once the score row leaves, with the diamond still in the wrap.

## Task 4. The screen-reader clock (the other half of Task 3 of the 12-03 file)
Commit B and commit C put the clock in an `aria-hidden` span so the `aria-live="polite"` pill is not re-announced every poll; the cost is that a screen-reader user cannot read the clock on demand. The 12-03 file records decision (a), accept. Reopen it when the owner or an assistive-technology user asks, or when a real screen-reader run (VoiceOver on iOS Safari; this session had none) can be committed as the artifact. Option (b), a visually hidden sibling that is not in a live region, has one trap: the wrap's dirty check compares the built HTML against the DOM, so a clock text written into the wrap would make every poll a rebuild. The sibling must live outside `.score-wrap` and be updated by a `textContent` write in the poll patch. Done when a harness row shows the sibling's text equal to the clock after a tick, the `.score-wrap` node identity unchanged across the tick, and the sibling outside every `[aria-live]` ancestor.

## Not to do
No relay change. No change to the story tape. No sport widened without its own harness rows and mutants. No soccer change that does not state, in the same commit, what it does to the final pill (Q3).
