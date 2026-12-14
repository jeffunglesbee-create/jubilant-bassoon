# CC-CMD 2026-12-14: `prototype.html` `GIO v1` Consumer & Baseline Fixes

**Status:** BUILT (local, ready for commit/push).
**Related open CC-CMD:** `docs/CC-CMD-2026-12-12-prototype-conformance.md` (covers Task 4 / D11 NBA Divisions record).

## 1. Scope (`jubilant-bassoon/prototype.html` & `CONTRACTS.md`)
1. **`CONTRACTS.md`:** Synced `field.gio.v1` contract with `field-relay-nba/CONTRACTS.md`.
2. **`#portalGioBox` (`openStoryPortal`):** Coordinated `/espn-summary` and `/context/game/{id}` into a unified factual Game Intelligence block with explicit `context: ok | not_archived | unavailable` and `summary: ok | unavailable` provenance.
3. **`UserDO` (`fetchUserState`):** Call `POST /user/init` on `404 not initialized` and read `st.picks` (`totalMade`, `totalCorrect`, `accuracyRate`) per `CONTRACTS.md`.
4. **`timedJson` (`fetchAllData`):** Return `{ ok, status, data }` instead of silently masking failures as `{ games: [] }`; surface `state.failedSports` in `#pollDot` / `#pollLabel`.
5. **NBA `level=3` standings (D11, `renderStandingsTable`):** Fall back from `overall`/`total`/`Division Standings` to `wins`-`losses` when `overall` is absent.

## 2. Verification Commands
```bash
node -e 'const fs=require("fs"),m=fs.readFileSync("prototype.html","utf8").match(/<script>([\s\S]*?)<\/script>/);fs.writeFileSync("/tmp/p.js",m[1]);' && node --check /tmp/p.js && rm -f /tmp/p.js
node smoke.js index.html
node scripts/check-no-bdl.mjs
```
