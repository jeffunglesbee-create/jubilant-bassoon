# Session Record: Prototype Soccer 3-Way WP (Includes Draws)

- **Date**: 2026-12-13 (ET)
- **Scope**: `prototype.html` only (`index.html` and `sw.js` untouched)
- **Commit**: `ee3d98c` (`7500c42` pre-rebase)
- **Deploy**: `deploy-gate.yml` run `49119117263`

## Changes
1. **3-Way Win Probability Helper (`computeWpTriple`, `SOCCER_SPORTS`)**:
   - Added `SOCCER_SPORTS` (`epl`, `laliga`, `seriea`, `bundesliga`, `ligue1`, `mls`, `ucl`, `facup`, `eflcup`).
   - Reads `tiePercentage` / `awayWinPercentage` / `homeWinPercentage` from `sum.winprobability` when present for soccer.
   - Falls back to 3-way moneyline normalization (`awayTeamOdds.moneyLine`, `drawOdds.moneyLine`, `homeTeamOdds.moneyLine`) from `sum.pickcenter[0]`, ensuring `awayPct + drawPct + homePct === 100`.
2. **Card Split Bar (`renderCards`)**:
   - Renders a middle slate-gray (`#7e7ea0`) Draw segment and `Draw X%` label between Away and Home when `drawPct > 0`.
3. **Story Portal (`openStoryPortal`)**:
   - Displays `Draw X%` in `#portalWpText` alongside Away and Home percentages and renders the 3-segment SVG bar when falling back to `pickcenter` odds.

## Verification
- Verified EPL `pickcenter[0].drawOdds.moneyLine` shape against live `/espn-summary/sports/soccer/eng.1/summary`.
- Inline `<script>` syntax check passed (`Syntax check OK`).
