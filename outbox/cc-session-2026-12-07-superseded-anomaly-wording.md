# 2026-12-07: client words for the relay's `supersededScheduledRowsExcluded` anomaly

HEAD before: 2b6f13f. Smoke 1198/0 before and after. SW_VERSION 2026-12-06a -> 2026-12-07a (index.html and sw.js).

Change (one concern): `src/legacy/field.js` (anomaly renderer, was line ~33241) gains a case for `supersededScheduledRowsExcluded`, text
"N scheduled fixture(s) excluded — BSD still lists each beside a match for the same two players in the same round that has been played."
`index.html` is synced by `scripts/sync-source.mjs`. `smoke.js` A-TDRAW-15 now pins the fifth kind.
Before this the page read `supersededScheduledRowsExcluded: 4` (measured by reading the else branch, 2026-12-07).

Mutation (Rule 90): replacing the case with another string turned A-TDRAW-15 red (1197/1); restored, 1198/0.
VERIFIED: smoke, the mutation. STAGED / not verified live: the deployed page showing the sentence for a draw that carries the anomaly.
Unblock: a draw with the anomaly is served (216, 915 and 367 carried it on 2026-12-03; none now). Verify when one appears:
`curl -s $RELAY/bsd/tennis/draw?tournament=<id> | node -e 'console.assert(JSON.parse(require("fs").readFileSync(0,"utf8")).anomalies.some(a=>a.kind==="supersededScheduledRowsExcluded"))'`, then open `/?draw=<id>` and read `.tdt-anomaly`.
Session doc for the relay side: field-relay-nba `outbox/cc-session-2026-12-03-tennis-draw-twins.md`.
