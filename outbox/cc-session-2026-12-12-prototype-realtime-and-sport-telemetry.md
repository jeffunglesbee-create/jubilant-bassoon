# Session 2026-12-12 (client) — Real-time DOs (`AmbientDO`, `GameDO`, `UserDO`) & sport-native telemetry

- **Date:** 2026-12-12
- **HEAD progression:** `e1cc2cd` → `833f129` → `83d6dda`
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Per-Commit Summary
1. `833f129` — Wired `AmbientDO` SSE (`/live/ambient`) into the Ambient Panel status badge, `GameDO` WebSocket (`/ws/game/:sport/:id`) into live Story Portals (with clean teardown on close), NHL Shots on Goal (`/nhl/v1/score/now`), LaLiga APIM (`/laliga-apim/clasificacion`) with ESPN fallback, Open-Meteo Air Quality (`us_aqi`), and Debrief `note`/`crew` fields.
2. `83d6dda` — Wired `UserDO` Pick'em (`/user/state` + `/user/event` `pick_made` and `watch_open`), Pipeline B Watch deep links (`resolveWatchUrl`), FPL top form (`/fpl/bootstrap-static`), NBA/NHL ESPN injuries, NBA Clutch (`/nba-clutch/clutch_playoffs.json`), and NHL Goalie GSAx (`/nhl-gsax/playoffs.json`).

## Verification (E2E)
- Deployed via `deploy-gate.yml`.
- Verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype` (`live/ambient`, `ws/game`, `nhl/v1/score/now`, `air-quality-api`, `/user/state`, `fpl/bootstrap-static`, `nba-clutch`, `nhl-gsax`, `injuries`, `resolveWatchUrl` present).

## Open Carry-Forwards
- Surface Picks in a dedicated tab/filter in addition to inline pre-game card buttons.
