# CC-CMD 2026-12-03: one score/clock block on live cards of the other sports

**Status:** PARTLY BUILT 2026-12-15. Task 1 is ruled (below), NHL and NFL (and CFB, see its RULING line) are built as commit C, and what the rulings hold back is in `docs/CC-CMD-2026-12-15-live-card-one-block-held-sports.md` (soccer, MLB, the screen-reader clock). Filed 2026-12-03 because commit B of the THREAD work (`outbox/cc-session-2026-12-03-thread-in-sheet.md`, "Commit B") built the owner's simplified prototype for live NBA cards only, and Rule 87.4 forbids leaving the rest as a carry-forward without a CC-CMD. BUILD-ON-A: searched `docs/CC-CMD-*.md` for `buildSafeScoreWrap`, `score-block`, `score-period`, `buildCardTimeDisplay`; the hits (`CC-CMD-2026-07-20-score-wrap-dirty-check.md`, `...-solid-3-score-overlay-respec.md`, `...-per-card-render-isolation.md`) concern rebuild cost and a Solid overlay, not which block owns the score. The dirty check is preserved by commit B and is now cheaper for NBA (the wrap no longer changes on a clock tick). Nothing here undoes or works around a ruling or hold.

**Scope:** `jubilant-bassoon` only: `src/legacy/field.js` (`liveNbaScoreInPill`, `buildSafeScoreWrap`, `buildCardTimeDisplay`, `buildDramaLineTiers`' live branch, the `.game-time` patch in `renderESPNScores`), `index.html` (`.gt-clock` CSS), `smoke.js` (GAME-PILL-1..4), `outbox/live-card-pill-harness-2026-12-03.cjs`. Out of scope: the story tape, final cards, the 2-column app shell in the prototype (CLAUDE.md Rule 9).

## What commit B did, and what it did not
- Live NBA card (`classifySport(...).isNBA`, which also matches WNBA labels): the top-right pill reads `2–3 Q1` plus a separate `.gt-clock` span (`11:13`); `.score-wrap` keeps only the status line (`Pistons lead Grizzlies`) and situation HTML. The drama line's live text leaves period and clock out for the same cards.
- Every other live card (NHL, MLB, NFL, soccer, tennis, AFL, ...) still shows the score in the wrap (`.score-block` with `.score-period`) AND in the pill: the same duplication the owner's handoff described, unchanged.

## Task 1. Owner ruling (the block). RULED 2026-12-15
The 2026-12-03 close of commit B asked this question and **did not state a recommendation**; the owner's reply on 2026-12-15 was "go with your recommendation on the other sports", so the recommendation is stated here, with what it rests on, and the RULING lines below are that recommendation adopted by that message.

**Measured 2026-12-15** (`outbox/live-card-sport-probe-2026-12-15.txt`; the real client, the relay mocked with frames shaped by the relay's adapters at `90c122e` because no game of any sport was live, so this is the client's behavior on those shapes and not a live capture). What a live card showed before commit C:
| card | pill | `.score-wrap` | drama line |
|---|---|---|---|
| NHL, 2nd period, 12:30 | `0–1 P2` | `1–0` · `P2 12:30` · `Bruins lead Leafs` | `P2 12:30` |
| NHL, overtime (relay `periodNum` 4, label `OT`) | `2–2 P4` | `2–2` · `OT 3:05` · `Tied at 2` | `P4 3:05` |
| NFL, 4th quarter, 7:42 | `20–17 Q4` | `20–17` · `Q4 7:42` · `Chiefs lead Bills` | `Q4 7:42` |
| NFL, overtime (relay label `Q5`) | `24–24 Q5` | `24–24` · `OT 4:11` · `Tied at 24` | `Q5 4:11` |
| soccer, 2nd half, 63' | `1–2 '2` | `2–1` · `2H 63'` · no status line | `2H 63'` |
So the pill was wrong in overtime for NHL and NFL (the wrap already said `OT`), and wrong in two ways for soccer (below). The NFL down-and-distance badge is a separate `.situation-badge` element (`buildSituationBadge`, built beside the wrap), not part of `.score-block`, so the score row leaving the wrap does not touch it.

- RULING NHL: **YES, built (commit C).** Same structure as NBA (period + a `mm:ss` clock). The pill takes its label from `espnPeriodLabel('P', n, clock)`, which also fixes `P4` to `OT` in the pill and in the drama line. Shootout reads as the wrap read it (`espnPeriodLabel` has no shootout branch: period 5 reads `2OT`); not changed here and not worse.
- RULING NFL: **YES, built (commit C).** Same structure (`Q1`-`Q4`, then `OT` from relay `Q5`, plus a clock). Halftime reads `Q2 0:00` in the pill exactly as it did in the wrap; not changed here.
- RULING CFB (college football): **YES, built (commit C), with its own rows.** Not asked in the original question; it follows from the code. `injectV2SportSection('cfb', 'College Football')` gives the section the label "College Football", `classifySport`'s `isNFL` is true for any label holding "football" and not "afl", and the relay serves `cfb` through the same adapter as `nfl` (`adaptESPNFootball(ev, sport)`: `Q#` label, ESPN `displayClock`). So the NFL ruling already reached it; it is therefore ruled and measured, not left to the label regex: harness row group 6c (live, clock tick, score change, overtime, final; red on the pre-change build, green after) and smoke GAME-PILL-5/C15.
- RULING soccer: **NOT YET.** The pill is the only place the score would live, and today it reads `1–2 '2` for a home 2, away 1 match at 63': the period is `'2`, not the minute, and the order is away–home because `homeFirst` reads `eData._sport`, which the pill's score object does not carry (measured by instrumenting a scratch build). Moving the only score into that pill would make the card worse, and fixing the pill changes every soccer final too (`${a}–${h} F`), which this CC-CMD's own "Not to do" excludes. It is built in the second CC-CMD with the four questions and my answer to each: `docs/CC-CMD-2026-12-15-live-card-one-block-held-sports.md`.
- RULING MLB: **NOT YET.** Off season, so no live card exists to measure (the relay returned `games:[]` for `/v2/games?sport=mlb` on 2026-12-15), the section is built outside the V2 injector, and the diamond lives in the wrap. Unblock: `/v2/games?sport=mlb` returns a live game (Task 3 of the second CC-CMD).
- RULING AFL, CFL, tennis, golf, cricket, rugby, WC26: **NO.** No period-plus-clock block of this shape (sets, rounds, overs; WC26 is soccer and follows soccer). The predicate excludes CFL and AFL by name, because `classifySport`'s `isNFL` is true for any label holding "football" and not "afl" (smoke GAME-PILL-5/C9 and C10 run that on the real `classifySport`).
- RULING WNBA and NCAA basketball: **already matched** by commit B, with no row of their own: `isNBA` is true for any label holding "nba" or "basketball". WNBA is off season. The 2026-12-15 probe saw V2 polls for `wnba` and no poll for a college-basketball key, so what feeds an NCAA basketball card is unmeasured here; if its live frame is not period-plus-clock shaped, the pill would misread it. Unmeasured, stated as such; a harness row is the first step if a live NCAA basketball card is ever on the slate.

Original question, kept for the record:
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

## Task 2b. The story-tape moment also carries a score. RULED 2026-12-15
- RULING story tape: **leave the moments as they are.** A moment is a dated record ("Pistons 3–2 Grizzlies · underway" is the score at that moment), not a second scoreboard; it stays true after the score moves, which a live block cannot. The change would be in the moment builder, which this CC-CMD's "Not to do" excludes. Reopen if the owner wants moments without scores.

Original question, kept for the record:

On a live NBA card the tape's first moment reads `Pistons 3–2 Grizzlies · underway`. `buildStoryTape` renders `_storyMoments[gameId]`, a list of dated moments, so the score in it is the score at that moment, not a second scoreboard; commit B left it. Ask the owner in Task 1 whether moments may name the score, and record the answer. If not, the change is in the moment builder, not the tape.

## Task 3. Accessibility decision, recorded either way. RULED 2026-12-15
- RULING screen reader: **(a) accept.** The clock stays in an `aria-hidden` span, so the `aria-live="polite"` pill announces score and period changes and not every poll's clock. The committed assertions on that markup are smoke GAME-PILL-3 (the span is created with `aria-hidden="true"`, outside the flash key) and harness row `N.1` ("one `.gt-clock` span, aria-hidden="true"") for NBA, NHL, NFL and CFB. (b), a visually hidden sibling, is not built because this session has no screen reader to run it against, and an untested accessibility change is worse than a stated gap; it has a trap (the wrap's dirty check would turn every poll into a rebuild) and is Task 4 of the second CC-CMD with its unblock criterion and artifact.

Original question, kept for the record:

Commit B puts the clock in an `aria-hidden` span so the `aria-live="polite"` pill is not re-announced on every poll. The cost: a screen-reader user can no longer read the clock on demand (it used to be in `.score-wrap > .score-period`, which is not a live region). Pick one and record it here: (a) accept; (b) put the clock in a non-live element reachable by reading (a visually hidden sibling), which must not re-introduce a per-poll wrap rebuild; (c) restore it to the live region and accept the announcements. The check must be a committed assertion on the chosen markup, not a description.

## Done condition
`outbox/live-card-pill-harness-*.cjs` prints `PASS` with one row group per ruled sport, run on the built page, and the same run on the commit before the sport's change shows those rows red; `node smoke.js index.html` shows the widened GAME-PILL assertions green and every mutant of them red.

## Not to do
No change to the story tape (`buildStoryTape`), to final cards, or to the prototype's app shell. No relay change.
