# CC-CMD 2026-12-03: one score/clock block on live cards of the other sports

**Status:** OPEN, blocked on one owner ruling (Task 1). Filed because commit B of the THREAD work (`outbox/cc-session-2026-12-03-thread-in-sheet.md`, "Commit B") built the owner's simplified prototype for live NBA cards only, and Rule 87.4 forbids leaving the rest as a carry-forward without a CC-CMD. BUILD-ON-A: searched `docs/CC-CMD-*.md` for `buildSafeScoreWrap`, `score-block`, `score-period`, `buildCardTimeDisplay`; the hits (`CC-CMD-2026-07-20-score-wrap-dirty-check.md`, `...-solid-3-score-overlay-respec.md`, `...-per-card-render-isolation.md`) concern rebuild cost and a Solid overlay, not which block owns the score. The dirty check is preserved by commit B and is now cheaper for NBA (the wrap no longer changes on a clock tick). Nothing here undoes or works around a ruling or hold.

**Scope:** `jubilant-bassoon` only: `src/legacy/field.js` (`liveNbaScoreInPill`, `buildSafeScoreWrap`, `buildCardTimeDisplay`, `buildDramaLineTiers`' live branch, the `.game-time` patch in `renderESPNScores`), `index.html` (`.gt-clock` CSS), `smoke.js` (GAME-PILL-1..4), `outbox/live-card-pill-harness-2026-12-03.cjs`. Out of scope: the story tape, final cards, the 2-column app shell in the prototype (CLAUDE.md Rule 9).

## What commit B did, and what it did not
- Live NBA card (`classifySport(...).isNBA`, which also matches WNBA labels): the top-right pill reads `2–3 Q1` plus a separate `.gt-clock` span (`11:13`); `.score-wrap` keeps only the status line (`Pistons lead Grizzlies`) and situation HTML. The drama line's live text leaves period and clock out for the same cards.
- Every other live card (NHL, MLB, NFL, soccer, tennis, AFL, ...) still shows the score in the wrap (`.score-block` with `.score-period`) AND in the pill: the same duplication the owner's handoff described, unchanged.

## Task 1. Owner ruling (the block)
The prototype (`docs/field_simplified_prototype.html`) shows live NBA only. Ask whether the one-block rule extends to: NHL (pill `P2` must become `P2`/`OT` through `espnPeriodLabel`), MLB (`Inn 5` plus the baseball-sit diamond, which lives in the wrap), NFL (`Q4`/`OT`, down-and-distance badge), soccer (home-first order and a minute, `63'`, not a clock), others. Record the ruling in this file, per sport, before any code.

Unblocks when: the ruling is written under this heading. Verify the unblock: `grep -n "RULING" docs/CC-CMD-2026-12-03-live-card-one-block-other-sports.md` returns a line per sport.

## Task 2. Build per sport ruled "yes" (probe first, Rule 87.1)
```
git log --oneline -5
grep -n "function liveNbaScoreInPill\|function buildSafeScoreWrap\|function buildCardTimeDisplay" src/legacy/field.js
grep -n "_pillOwnsScore" src/legacy/field.js
grep -n "liveNbaScoreInPill" src/legacy/field.js   # two callers at commit B: renderESPNScores (its result feeds the wrap call and the pill patch) and buildDramaLineTiers
```
Widen `liveNbaScoreInPill` (rename it, update the call sites and GAME-PILL-1..4 together) rather than adding a second predicate. Every sport added needs its own row in the harness (a live card, a clock tick, a score change, an overtime/extra state, a final) and its own mutant, run first on the pre-change build to show red (Rule 90). Soccer's minute is not `fmtESPNClock` text; read `computeGameNarrative`'s soccer branch before writing it (`${half} ${min}`).

## Task 2b. The story-tape moment also carries a score
On a live NBA card the tape's first moment reads `Pistons 3–2 Grizzlies · underway`. `buildStoryTape` renders `_storyMoments[gameId]`, a list of dated moments, so the score in it is the score at that moment, not a second scoreboard; commit B left it. Ask the owner in Task 1 whether moments may name the score, and record the answer. If not, the change is in the moment builder, not the tape.

## Task 3. Accessibility decision, recorded either way
Commit B puts the clock in an `aria-hidden` span so the `aria-live="polite"` pill is not re-announced on every poll. The cost: a screen-reader user can no longer read the clock on demand (it used to be in `.score-wrap > .score-period`, which is not a live region). Pick one and record it here: (a) accept; (b) put the clock in a non-live element reachable by reading (a visually hidden sibling), which must not re-introduce a per-poll wrap rebuild; (c) restore it to the live region and accept the announcements. The check must be a committed assertion on the chosen markup, not a description.

## Done condition
`outbox/live-card-pill-harness-*.cjs` prints `PASS` with one row group per ruled sport, run on the built page, and the same run on the commit before the sport's change shows those rows red; `node smoke.js index.html` shows the widened GAME-PILL assertions green and every mutant of them red.

## Not to do
No change to the story tape (`buildStoryTape`), to final cards, or to the prototype's app shell. No relay change.
