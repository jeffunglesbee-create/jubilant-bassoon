# CC-CMD 2026-12-13 — NFL playoff probabilities & interactive scenario explorer in `prototype.html`

**Date:** 2026-12-13
**Branch:** main — commit directly, no feature branch, no PR
**Repo:** jubilant-bassoon (`prototype.html` only; `index.html` and `sw.js` untouched). Producer: `field-relay-nba`, `docs/CC-CMD-2026-12-13-nfl-playoff-projections.md`.
**Status:** BUILT LOCAL 2026-12-13 (uncommitted/undeployed).
**Origin:** Owner, 2026-12-13: **"we want it all concerning nfl playoff percentages and scenarios"**.

## Changes (`prototype.html`)

- Extended `loadProjections('football/nfl')` to fetch `${RELAY_BASE}/nfl/projections` and `${RELAY_BASE}/nfl/scenarios?team=<focusTeam>` alongside the Wild Card / Top Seed bracket cards.
- Rendered side-by-side **AFC** and **NFC Playoff Odds** tables (`Rec`, `Avg W`, `PO%`, `Div%`, `#1%`) labelled with `pr.method` and `pr.simulations`.
- Rendered an interactive **Playoff Leverage & Scenarios** table with:
  - 32-team focus selector (`#nflScenTeamSel`, default `WSH`),
  - Click-to-lock outcome buttons (`[data-lock-ev]`, `[data-lock-win]`) passing `?locks=eventId:winnerAbbr,...` to both `/nfl/projections` and `/nfl/scenarios`,
  - Lock reset button (`#nflScenResetBtn`).

## Verification

- Extracted `<script>` from `prototype.html` and verified with `node --check`: **PASS** (`prototype.html JS syntax OK`).
- **Not verified:** Live browser rendering against deployed `field-relay-nba` `/nfl/projections` and `/nfl/scenarios` endpoints.

## Manifest

- Source: `prototype.html`
- Session doc: `outbox/cc-session-2026-12-13-prototype-nfl-playoff-projections.md`
