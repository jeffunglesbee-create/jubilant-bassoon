# Session Record: Diagnosis — NFL Missing from Circadian Preview & Slate Brief

- **Date**: 2026-12-13 (ET)
- **Kind**: Read-only investigation (`field-relay-nba` untouched; no deploy)
- **Live Observations (2026-12-13 ~14:19 UTC / 09:19 ET)**:
  - `GET /v2/games?sport=nfl&date=2026-12-13`: **13 NFL games** (`KC @ CIN`, etc., all `pre`).
  - `GET /circadian/preview/2026-12-13`: mentions only NBA (`Celtics @ Nets`, `Kings @ Pelicans`). Zero NFL mentions.
  - `GET /journalism/tonight` (`generatedAt: 1797171323004` = `2026-12-13T14:15:23.004Z`, `gameCount: 93`): covers 6 NBA games, 4 NHL games, and 1 EPL line (`Arsenal lead Bournemouth 1-0`). Zero NFL mentions.

## Root Causes

1. **Circadian Preview (`field-relay-nba/src/analytics-engine.js`)**:
   - `PHASE9_SPORTS` (`line 38`) is hardcoded to `['nba', 'nhl', 'mlb', 'wnba', 'wc26']`. **`'nfl'` is omitted**, even though `'NFL'` (`football/nfl`) is defined in `SPORT_CONFIG` (`line 53`).
   - `runPhase10APreview` (`line 1676`) builds `schedule = games.slice(0, 16)` in `PHASE9_SPORTS` order (NBA first), so a large NBA/NHL slate would also crowd out NFL unless sampled across sports.

2. **Slate Brief (`field-relay-nba/src/index.js`, `handleJournalismCycle`)**:
   - `NFL` is present in `LEAGUES` (`line 8900`), so the 13 NFL games are included in `gameCount: 93`, but `NFL` sits at position ~21 (after `NBA`, `NHL`, `MLB`, `WNBA`, and 15 soccer leagues).
   - `buildPrompt()` (`lines 9818–9845`) passes all 93 `gameLines` in `LEAGUES` order alongside `voiceExemplarBlock` (recent briefs from non-NFL days) with no multi-sport coverage rule. The model exhausts its prose budget on NBA, NHL, and EPL before reaching NFL at the bottom of `TONIGHT'S GAMES:`.

## Changes Needed (in `field-relay-nba`)
1. **`src/analytics-engine.js`**:
   - Add `'nfl'` to `PHASE9_SPORTS` (`line 38`).
   - Replace `games.slice(0, 16)` in `runPhase10APreview` (`line 1676`) with a round-robin / per-sport balanced sample so every active sport on the slate is represented in the 16-game preview prompt.
2. **`src/index.js` (`handleJournalismCycle`)**:
   - Move `{sport:'football', league:'nfl', label:'NFL'}` near the top of `LEAGUES` (alongside `NBA`/`NHL`/`MLB`) and/or sort/group `gameLines` with a per-league summary header.
   - Add an explicit multi-league coverage instruction in `buildPrompt()` so active major leagues (such as a 13-game NFL Sunday) are represented in `/journalism/tonight` rather than crowded out by NBA/NHL.
