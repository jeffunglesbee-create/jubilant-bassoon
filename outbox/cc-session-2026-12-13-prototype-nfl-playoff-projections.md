# Session 2026-12-13 (client) — NFL Playoff Probabilities & Interactive Scenarios in `prototype.html`

- **Date:** 2026-12-13
- **Scope:** `prototype.html` only (`index.html` and `sw.js` untouched).

## Summary of Changes
1. Extended `loadProjections('football/nfl')` in `prototype.html` to fetch `${RELAY_BASE}/nfl/projections` and `${RELAY_BASE}/nfl/scenarios?team=...` alongside the Wild Card / Top Seed bracket cards.
2. Rendered side-by-side AFC and NFC Playoff Odds tables (`Rec`, `Avg W`, `PO%`, `Div%`, `#1%`) and an interactive Playoff Leverage & Scenarios table with a 32-team selector (default `WSH`), click-to-lock game outcomes (`?locks=eventId:abbr`), and a lock reset button.

## What Was Verified
- Extracted `<script>` from `prototype.html` and verified with `node --check`: `prototype.html JS syntax OK`.

## What Was Not Verified
- Live browser rendering against deployed `field-relay-nba` `/nfl/projections` and `/nfl/scenarios` endpoints.
