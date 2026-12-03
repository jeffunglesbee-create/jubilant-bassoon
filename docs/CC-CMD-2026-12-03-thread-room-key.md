# CC-CMD 2026-12-03: the THREAD room key must be one stable key per game, the same for every user

**Status:** OPEN. Filed from the independent review of `df5a9f5`-era thread-in-sheet work (`outbox/cc-session-2026-12-03-thread-in-sheet.md`). BUILD-ON-A: searched `docs/CC-CMD-*.md` for `thread` and `ordinal`; nothing covers the room key. This CC-CMD does not undo or work around any ruling or hold.

**Scope:** `jubilant-bassoon` only (`src/legacy/field.js`, `smoke.js`, a runner probe). The relay accepts any `/ws/game/:sport/:gameId` (`field-relay-nba` `src/index.js`, `idFromName(`${sport}:${gameId}`)`); no relay change. Out of scope: the thread UI, the 280-character and 30 s rules, `GameSocket`, the relay.

## What is wrong (read from source, 2026-12-03)
1. The thread opens `/ws/game/<card data-sport>/<card data-gameid>`. `data-sport` is the section label (`NBA`, `Premier League`, `NHL Playoffs`); the live-score poll opens `/ws/game/<lowercased sport>/<espn game id>` for the same game. `idFromName` is case-sensitive, so these are different Durable Objects, and the thread's DO never polls facts (`SPORT_TO_V2` in `game-do.js` has lowercase keys only).
2. For cards built by the schedule path the `data-gameid` is `"g" + (++_gid)`, a render-order ordinal (`field.js` `buildDateSchedule` ~line 3411, `renderAll` ~line 8477; the comment at ~line 11227 says so itself: "a RENDER-ORDER ORDINAL ... not an external id"). Two users get the same room for a game only if their render orders happen to agree. MLB (`MLB_<home>_<away>_<date>`) and V2-injected cards (relay id) are stable.

Premise 2 is **not yet verified for the live NBA card on the deployed page**; it is the first task.

## Probe block (run first; Rule 87.1)
```
git log --oneline -5
grep -n '"g"+(++_gid)\|g._id="g"' src/legacy/field.js
grep -n "idFromName(\`\${sport}:\${gameId}\`)" /home/user/field-relay-nba/src/index.js   # case-sensitive room key
```

## Tasks
1. **Measure on the deployed page (runner, not the sandbox).** A workflow, triggered by an `outbox/.trigger-*` push per Rule 90 (VERIFY-ARTIFACT-A), loads the live site with `?wpt` during a window that has a live NBA, NHL or MLB game and writes `outbox/thread-room-key-manifest-<ts>.json` with, for every live card: `sport` (section label), `gameid` (`data-gameid`), `matchesOrdinal` (`/^g\d+$/`), `hasThreadBtn`, and the two socket paths the page itself opens (read from a recorded `WebSocket` constructor: the poll's and, after a tap on the card's Thread button, the thread's). Coverage printed in the manifest (Rule 91): `cards: N of N live cards on the page`.
2. **Decide from the manifest, not from this document.** If any live card has `matchesOrdinal: true`, the thread room is per-user for that card: make the thread use the poll's own key, `${_gSport}:${_gId}` (lowercased sport, ESPN game id, the expression at `renderESPNScores` ~line 21588), so every user reaches the same room and the second socket per game disappears. If no live card matches, record that and close this CC-CMD with the manifest as the artifact; change nothing.
3. **If task 2 builds:** `buildThreadSectionHTML`, `_wireThreadSection`, `_threadSend` and `_threadSock` take the key from one helper that both the poll and the thread call (one definition, two callers); `_threadRelease` no longer needs the lowercase guard because the socket is the poll's. Add a smoke assertion that the thread's key expression is that helper's, with a mutant that restores `card.dataset.sport` (red), and extend `outbox/thread-sheet-harness-2026-12-03.cjs` so it asserts exactly one `/ws/game/nba/<id>` socket exists after opening the Thread section.
4. Outbox manifest last (Rule 87.5): commit hash, run id of the task 1 workflow, the manifest, the done-condition output.

## Done condition (a probe output, not "deployed")
`outbox/thread-room-key-manifest-*.json` exists and, for every live card it lists, `threadPath === pollPath` and `matchesOrdinal === false`; or it lists a card with `matchesOrdinal: true` and the fix commit's manifest from the next live window shows none.

## Not to do
No relay change; no change to the thread's rules; no migration of existing notes (they live 4 hours in D1 keyed by `game_id`, and a room change simply starts a new room).
