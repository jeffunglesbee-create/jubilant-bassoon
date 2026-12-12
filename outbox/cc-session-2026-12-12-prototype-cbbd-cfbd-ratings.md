# Session 2026-12-12 (client) — Adapt `prototype.html` for CBBD adjusted ratings & CFBD 6-file ratings

- **Date:** 2026-12-12
- **HEAD progression:** `cf1f8a5` → (this commit)
- **Scope:** `prototype.html` only; `index.html` and `sw.js` untouched.

## Summary of Changes
1. **Desk card summaries (`classifyGame()`):**
   - **CBB:** Reads `side.cbbd.adjusted.rankings.net` (fallback `side.cbbd.netRank`) and surfaces `Net #A vs #H` in `microText`.
   - **CFB:** Reads `side.cfbd.ratings.sp.ranking` (fallback `side.cfbd.spRank`) and surfaces `SP+ #A vs #H` in `microText`.
2. **Story Portal tables (`openStoryPortal()`):**
   - **CBB (`CBBD Adjusted Ratings`):** Compares Away vs. Home `conference`, `netRating` + `rankings.net`, `offensiveRating` + `rankings.offense`, and `defensiveRating` + `rankings.defense`.
   - **CFB (`CFBD Ratings`):** Compares Away vs. Home canonical `cfbd.conference` and all six models (`elo`, `sp`, `fpi` + SOR, `srs` guarded for `null` on Charlotte/Troy, `core`, `wepa`), while preserving the `mlb` Statcast branch.

## Verification
- Probed live `/v2/games?sport=cbb&date=2026-12-12` and `/v2/games?sport=cfb&date=2026-12-12` before writing code.
- Deployed via `deploy-gate.yml` and verified live at `https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype`.
