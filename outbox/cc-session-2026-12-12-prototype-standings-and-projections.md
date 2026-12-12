# Session 2026-12-12 (client) — Standings (Conferences/Divisions/Races) & Live Playoff Bracket Projections

- **Date:** 2026-12-12
- **HEAD progression:** `bc8b571` → `d66c1b1` → `c52e3ce` → `48c8efe`
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Per-Commit Summary
1. `d66c1b1` — Renamed tab to `Standings & Groups`, added `Playoff Race` vs `Divisions` (`?level=3`) toggle, rendered all conferences side-by-side, sorted by `playoffSeed`, and added race/cutline badges (`Playoffs`, `Play-In`, NFL clinchers `z`/`y`/`x`/`e`, UCL `R16 Direct`/`Playoff`/`Elim`, EPL/LaLiga European/Relegation notes).
2. `c52e3ce` — Upgraded `Projections` with `loadProjections()` computing live NBA Round 1 + Play-In, NHL Round 1, NFL Wild Card + `#1` Bye, and UCL R16/Playoff brackets from live standings.
3. `48c8efe` — Replaced the ambiguous `Playing Today ↗` header button in `bracketMatchCard` with sport-scoped (`g.sport === sportKey`) per-team chips showing exact opponent and clock/score.

## Verification (E2E)
- Deployed via `deploy-gate.yml`.
- Verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype` (`getCutlineBadge`, `renderStandingsTable`, `loadProjections`, `bracketTeamTodayChip` present).

## Open Carry-Forwards
- Wire Web Push (`/push/subscribe`), `BracketDO` (`/wc/bracket`), and remaining NFL/Soccer/MLB deep stats.
