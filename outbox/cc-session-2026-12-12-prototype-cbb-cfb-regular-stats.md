# Session Record: Prototype CBB & CFB Regular Stats + Card Ranks

- **Date**: 2026-12-12 (ET)
- **Scope**: `prototype.html` only (`index.html` and `sw.js` untouched)

## Changes
1. **Card `curatedRank` badges (`prototype.html`)**:
   - Render `#rank` in gold (`#e8c97a`) before `away.name` and `home.name` on game cards when `curatedRank` is present.
2. **Story Portal Regular Stats (`openStoryPortal()` in `prototype.html`)**:
   - **Records**: Parse `sum.header.competitions[0].competitors` for overall and conference (`vsconf`) records plus rank.
   - **Team Box Score**: Render an Away vs. Home `Team Box Score` table from `sum.boxscore.teams` (CBB: FG, 3PT, FT, Reb/Off, Ast/TO, Stl/Blk, Paint/FB, Largest Lead; CFB: Total Yds, Pass Yds, Rush Yds, 1st Downs, 3rd Down, Turnovers, Penalties, Possession; fallback for other sports).
   - **Full Stat Leaders**: Expand `sum.leaders` to show all available categories per team (e.g., Points/Rebounds/Assists for CBB; Passing/Rushing/Receiving/Sacks/Tackles for CFB) instead of only the first category.
   - **CFB Scoring Plays**: Render `sum.scoringPlays` (quarter, clock, team, play description, running score) for CFB games.
   - Cleared `portalLeadersBox` synchronously when opening the modal so async `/espn-summary` and vendor context blocks append cleanly without racing.
