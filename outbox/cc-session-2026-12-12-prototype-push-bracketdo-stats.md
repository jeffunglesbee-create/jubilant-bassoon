# Session 2026-12-12 (client) — Web Push, `BracketDO` archive, and `nflverse` / `soccer-fbref` / `mlb-stats`

- **Date:** 2026-12-12
- **HEAD progression:** `60f5597` → `f5520f3`
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Per-Commit Summary
1. `f5520f3` — Wired Web Push subscription (`enablePushAlerts()` registering `/sw.js`, `VAPID_PUBLIC_KEY`, `POST /push/subscribe`) via header `Alerts` button, added `BracketDO Archive (/wc/bracket)` to `Projections`, and added NFL Next Gen Passing (`/nflverse/ngs-passing.json`), Soccer FBref xG (`/soccer-fbref/{epl,mls}.json`), and MLB Savant Statcast (`/mlb-stats/expected_stats.json`) to Story Portal.

## Verification (E2E)
- Deployed via `deploy-gate.yml`.
- Verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype` (`/push/subscribe`, `/wc/bracket`, `nflverse/ngs-passing`, `soccer-fbref`, `mlb-stats/expected_stats` present).

## Open Carry-Forwards
- Match WP split bars and Story Portal WP chart to team colors with dark-background contrast guards.
