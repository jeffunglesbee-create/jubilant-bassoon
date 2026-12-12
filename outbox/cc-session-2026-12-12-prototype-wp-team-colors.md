# Session 2026-12-12 (client) — Team-colored WP bars, dark-background contrast & live-action momentum coloring

- **Date:** 2026-12-12
- **HEAD progression:** `1ea89c1` → `f78f684` → `8d153c4` → `fd84110` → `ab34924` → `f281213`
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Per-Commit Summary
1. `f78f684` — Added `pickReadableTeamColors(sum)` reading ESPN `color` / `alternateColor` from `/espn-summary` to color Desk WP split bars and team indicator dots.
2. `8d153c4` — Enforced `MIN_LUM = 0.14` against the `#121224` dark background, checked both teams' `alternateColor` on hue clashes (`colorDist < 90`), and added `lightenHex` fallback when both colors are dark.
3. `fd84110` — Extended `pickReadableTeamColors(sum)` to Story Portal `#portalWpChart` and added `pickcenter` implied-probability bar fallback.
4. `ab34924` — Split Story Portal WP line segments across the 50% threshold (`yMid = 35`).
5. `f281213` — Updated Story Portal WP chart to color each segment by **live-action WP shift direction** (`dw = b.wp - a.wp`: `homeColor` when Home gains WP, `awayColor` when Away gains WP, preserving momentum color on flat steps).

## Verification (E2E)
- Deployed via `deploy-gate.yml`.
- Verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype` (`pickReadableTeamColors`, `MIN_LUM = 0.14`, `lightenHex`, `const dw = b.wp - a.wp` present).

## Open Carry-Forwards
- None.
