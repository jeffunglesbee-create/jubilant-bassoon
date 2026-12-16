# Session 2026-12-16 (client): the Story Portal renders per-side injuries, suspensions and named unavailable players

Rule 67 session doc. Relay record: `field-relay-nba` `outbox/cc-session-2026-12-16-gio-unavailable-players.md` (the route and its contract). **BUILT locally; NOT COMMITTED, NOT PUSHED; `SW_VERSION` unchanged.** Base `d420f17`.

## 1. Contract and consumer (Rule 65)

- **Relay contract:** `GET /v2/gio?sport=&date=&event=` now serves `context.injuriesCount` `{away, home}`, `context.suspensionsCount` `{away, home}` and `context.unavailablePlayers` `{away: [{name, status, reason}], home: [...]}`, all null when BSD listed no usable entry; `provenance.groups.injuries` carries `source`, `lineupStatus`, `beta`, and `uncounted` / `dropped` when positive. `CONTRACTS.md` is byte-identical with the relay's (Rule 86).
- **Client consumer:** `prototype.html` `renderPortalGio`: `Injuries: <away> n · <home> n`, `Suspensions: ...`, `Unavailable · <lineup note>`, one row per player `TEAM · name · status · reason`; every string through `escapeHtml`; the reason is left out when null; the old "Listed Injuries" line shows only when there is no named list. The client assembles nothing.
- **Integration status: STAGED.** Blocked by: the relay's push and deploy. Unblocked when: `deploy.yml` succeeds in the relay for the pushed SHA. Verify: `curl -s "<relay>/v2/gio?sport=<soccer key>&date=<date>&event=<espn id>" | node -e 'const g=JSON.parse(require("fs").readFileSync(0,"utf8")); console.assert("suspensionsCount" in g.context && "unavailablePlayers" in g.context)'` on a game the relay's live verifier reports as carrying a list. **Known mismatch:** none seen. The orientation of the two sides (is `unavailable_players.home` the event's home team) was measured 2026-12-16 by the relay's probe, run 49884303090: HOLDS in the sample (53 of 53 placed entries agree, 0 contradictions, 4 leagues, 21 days; relay session doc section 5).

## 2. Verified here

| claim | artifact |
|---|---|
| the consumer renders the fields and escapes them | `node scripts/check-prototype-gio.mjs`: **29 of 29 rows**; its mutants: **20 of 20 caught** |
| the page still passes | `node smoke.js index.html`: 1369 passed, 0 failed |
| BDL is not back | `node scripts/check-no-bdl.mjs` exit 0 |

NOT verified: the rendered page in a browser against the deployed relay (needs the deploy; Rule 90's CI-as-proxy pattern applies when it exists).

## 3. Order

The relay pushes and deploys first (ATOMIC-A); this commit follows it. The commit touches `prototype.html` and `CONTRACTS.md` only.
