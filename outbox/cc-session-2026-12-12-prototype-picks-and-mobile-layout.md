# Session 2026-12-12 (client) — Dedicated `Picks` surface & mobile layout responsiveness

- **Date:** 2026-12-12
- **HEAD progression:** `7864517` → `6df756c` → `98496c1`
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Per-Commit Summary
1. `6df756c` — Added dedicated `Picks` surface tab (`#surface-picks`), clickable header `Picks: N` pill, and `My Picks (N)` filter chip on Desk alongside the existing inline `Pick winner:` buttons on pre-game cards.
2. `98496c1` — Eliminated mobile horizontal scrolling and team/stream name truncation by wrapping surface tabs, Desk filter chips, and sport pills (`flex-wrap`), removing `truncate` / `max-w-*` caps on OTW, game cards, and Picks rows, and using single-column `Compact` layout on `<640px`.

## Verification (E2E)
- Deployed via `deploy-gate.yml`.
- Verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype` (`surface-picks`, `My Picks`, `renderPicksSurface`, `overflow-x-hidden`, `leading-snug break-words` present).

## Open Carry-Forwards
- Surface WP/implied-probability split bars and factual briefs directly on Desk cards.
