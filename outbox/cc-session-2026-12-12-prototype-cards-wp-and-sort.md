# Session 2026-12-12 (client) — Card WP/odds split bars, factual briefs, `Scenario:` callouts & `SPORT_PRIORITY` sort

- **Date:** 2026-12-12
- **HEAD progression:** `8403f9b` → `26e74fa` → `c199542`
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Per-Commit Summary
1. `26e74fa` — Added `hydrateCardTelemetry()` to populate live Win Probability / `pickcenter` implied-probability split bars on visible cards, plus 1–2 line factual briefs, `Scenario:` callouts (man advantage, stoppage time, shootout, cup/playoff round), and `Open Story Portal / WP Arc` + `Watch (...)` action footers.
2. `c199542` — Added overarching `SPORT_PRIORITY` sort tier (`state` → `dialLevel` → `SPORT_PRIORITY` → `start` time) so major pro leagues stay ahead of high-volume CBB slates within each lifecycle bucket.

## Verification (E2E)
- Deployed via `deploy-gate.yml`.
- Verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype` (`hydrateCardTelemetry`, `Open Story Portal / WP Arc`, `Scenario:`, `SPORT_PRIORITY` present).

## Open Carry-Forwards
- Differentiate Conference Playoff Races, Divisions, and Tournament Groups in Standings, and wire live Playoff Bracket Projections.
