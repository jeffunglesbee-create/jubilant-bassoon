# CC-CMD 2026-12-07: V2 cards draw no broadcast chips, and the relay already serves the data for the ESPN-sourced sports

**Date:** 2026-12-07
**Branch:** main. Commit directly; no feature branch, no PR.
**Repos:** jubilant-bassoon (the card), field-relay-nba (read only here; changed only under Q1 answer (b)).
**Type:** product decision, then a data-contract build. Rules 60 (relay owns the contract), 64 (band-aid), 69 (touch only), 89, 90, 91, 100.
**Status:** PROPOSED, HELD for the owner's answer to Q1. Nothing is built. Whether a card shows who is broadcasting is a product decision, and the shipped design since 2026-09-12 is that it does not (see the first row below).
**Origin:** `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, Task 10 ("Status addendum 2026-12-07, part 2"). Task 10 found that the broadcast-chip tests F05 and F13 were red because no card on the page had a chip to count; the tests were changed to judge a card only against what it was given (`data-streams`, jubilant-bassoon `46fc3a7`), and the question of whether V2 cards should be given anything is this file's. Rule 87.4: the deferred half of that CC-CMD is written here, not left as a carry-forward.

## What each claim rests on (Rule 100: the premise, the one command that could refute it, the result)

| premise | the one command | result (2026-12-07) |
|---|---|---|
| A V2 card is built without `streams` | `grep -n -A12 "^function _v2SectionGame" src/legacy/field.js` | the returned object has `home, away, _id, league, _sport, _section, start_time, state, confirmed, round, homeCuratedRank, awayCuratedRank`: no `streams` (HEAD `389c2ea`, lines 16291 to 16303) |
| That is the shipped design, not a new regression | `grep -n "no \`streams\`" docs/CC-CMD-2026-09-12-past-date-slate-from-relay.md`, and `sed -n '16286,16289p' src/legacy/field.js` | the CC-CMD (CLOSED 2026-09-12), line 56: "It sets **no `streams`** — injected sections render without stream chips today, which is the shipped behaviour for CFB, NFL, WNBA, MLS and eleven more. So there is no `resolveBundle` mapping to invent, and no Rule 64 band-aid". The code says the same above `_v2SectionGame` (HEAD `389c2ea`, lines 16286 to 16289): "No `streams`: injected sections have never carried them ... Keeping it that way means no resolveBundle mapping has to be invented here, which is what made /context/date the wrong source." This file asks the owner to revisit that, and does not undo it |
| The deployed page draws no chip on a V2 card | the handoff browser on the deployed page, `[...document.querySelectorAll('.game-card')].map(c => [c.dataset.streams, c.querySelectorAll('.stream-chip').length])` | 13 cards at about 14:25Z: 12 V2 cards read `["0", 0]`; one legacy schedule row (Golf) read `["3", 3]` with chips NBC, Golf Chnl, Peacock |
| The relay serves `streams` for NBA | `probe_relay_route /v2/games?sport=nba&date=2026-12-07` | 4 games, 4 with a non-empty `streams` array of `{label, market, type}` (NBCSN, Peacock, DAZN IND; NBA League Pass; DAZN (YES); GCSEN, Pelicans.com), source `espn-wc` |
| ...for NFL | `probe_relay_route /v2/games?sport=nfl&date=2026-12-07` | 1 game, with `broadcasts: ["ESPN","ABC"]` and `streams` (ESPN, ABC), source `espn-wc` |
| ...and not for NHL | `probe_relay_route /v2/games?sport=nhl&date=2026-12-07` | 4 games, none with `streams` or `broadcasts`, source `nhle` |
| The client's V2 mapper reads none of it | `sed -n '16079,16287p' src/legacy/field.js \| grep -c -i -E "streams\|broadcast"` (from `function mapV2ToESPN` to the line before the comment above `_v2SectionGame`) | 0. The one match in lines 16079 to 16290 is the comment at line 16288 quoted in the row above |

**Coverage (Rule 91): 3 sports of the 20 `injectV2SportSection('<key>', ...)` call lines at HEAD `389c2ea`, one date, one reading each, 9 games.** The count of 20 is what `grep -n "injectV2SportSection('" src/legacy/field.js` leaves after its 23 printed lines lose one dated registry line (1057, whose trailing comment names the call) and two comment lines (12743 and 20251); the 20 are lines 16651 to 16763. The code comment at line 16239 says "nineteen" call sites; it is not reconciled here. The probe tool prints the whole body and cannot loop, so the other seventeen sports are Task 0 below. Nothing here says what the other seventeen serve.

## Q1, the owner's: do V2 cards draw broadcast chips?

- **(a) Yes, from what the relay already serves, mapped in the client's existing V2 normaliser (`mapV2ToESPN`). Recommended.** The relay owns the contract (Rule 60) and has already put the label, the market and the type on the row; turning `label` into the provider a chip names is presentation, and `mapV2ToESPN` is where every other V2 field is already turned into the page's shape, so this adds a field to a mapper that exists and adds no second layer. NHL (source `nhle`) stays chip-less until the relay has data for it; the page then shows chips for the sports that have them and says nothing for those that do not, which is what F05 and F13 now judge (a card given a bundle must draw it). Ask first: how `chipHTML` keys a stream (the SR registry) against the relay's `label` strings, because an unknown label draws nothing, silently (`streamsHTMLCapped`).
- (b) Yes, and the relay adds a source for the sports with none (NHL first). A relay change in `field-relay-nba` with its own CC-CMD, deployed before any client read (Rule 70).
- (c) No. The 2026-09-12 design stands. Then F05 and F13 skip on every day on which no legacy row carries a bundle, and the follow-up is to say so in their titles, not to leave "broadcast chips on game cards" over a test that cannot fire.

## Tasks (after Q1 is answered; the text is written for (a))

0. **Census first (Rule 87.1, Rule 91).** For each of the 20 sport keys in the `injectV2SportSection('<key>', ...)` call lines (`grep -n "injectV2SportSection('" src/legacy/field.js`, lines 16651 to 16763 at `389c2ea`; the registry line and the two comment lines excluded), `GET /v2/games?sport=<key>&date=<today ET>` from a runner, and print per key: games, games with a non-empty `streams`, games with `broadcasts`, the `source`, and the distinct `label` values. Commit `outbox/v2-streams-census-<date>.json`; its coverage line reads `N of 20 sports`. The result decides which sports (a) covers on day one.
1. **Probe `chipHTML`'s input (Rule 68):** run `git grep -n "function chipHTML\|const SR\b\|SR\[" src/legacy/field.js` and print the SR keys against the census's labels; list the labels with no SR key. The unmapped labels are either added to SR in the same change or named as not drawn.
2. **Build:** `mapV2ToESPN` threads `streams`; `_v2SectionGame` and the section injector carry it to the card; no other function changes (Rule 69). Smoke assertions over the real function text, mutation first (Rule 90).
3. **The tests need no change.** F05 and F13 already judge `data-streams` against the chips drawn; the proof is their own printed line on the deployed page.
4. **Outbox manifest last (Rule 87.5).**

## Done condition (Rule 89: each names the artifact that proves it)

1. `outbox/v2-streams-census-<date>.json` prints `N of 20 sports`, with the games-with-streams count per sport.
2. In the Layer 3 job log of the push, `grep -a "^F05:"` prints a line that reads `K of M cards were given a bundle and drew C chips`, where K is at least the number of V2 cards of the ESPN-sourced sports on that day (the line carries both counts), and the job lists neither F05 nor F13.
3. A smoke assertion over the real `mapV2ToESPN` text fails with the `streams` line removed.

## Not to do

- No chip on a card the page was not given a bundle for, and no fabricated provider: a game with no relay `streams` draws nothing (DO NOT INVENT).
- No change to F05 or F13 to make them pass; they are the instrument that shows whether this worked.
- No change to `fetchNBARelayScores` or the NBA 403 CC-CMDs: that is a different reader and a different owner decision.
- No broadcast chip may be a watch recommendation (ADR-002, RUWT): a chip names where a game is shown, nothing more.
