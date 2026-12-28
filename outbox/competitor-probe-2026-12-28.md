# Competitor Metrics Probe — 2026-12-28

Probes public HTML of competitor pages and FIELD relay endpoints for advanced metric terms.
Paywalled probes: skipped (run with --include-paywalled to include)

## Summary
| | Count |
|---|---|
| Found on competitor | 13 |
| Not found on competitor | 24 |
| Blocked / bot-gated | 14 |
| Skipped (paywall) | 6 |
| Gap metrics (on competitor, not in FIELD relay) | 5 |

## Results by metric

### 🚨 Pythagorean Record / Expected Record
**FIELD relay:** `not built` — not-built
> Not yet built. Could be derived from /v2/games win/loss data.

| Site | Result | Terms matched |
|---|---|---|
| FanGraphs Standings | blocked:HTTP 404 | — |
| Baseball Reference Standings | found | `pythagorean`, `pythag` |
| ESPN MLB Standings | not-found | — |
| ESPN NBA Standings | not-found | — |

### 🚨 Leverage Index (live / in-game)
**FIELD relay:** `not built` — not-built
> Not yet built. Requires RE matrix + live state; no relay endpoint.

| Site | Result | Terms matched |
|---|---|---|
| FanGraphs Glossary | found | `leverage index`, `high leverage`, `leverage` |
| FanGraphs Live Scoreboard | found | `leverage index`, `leverage` |
| Baseball Reference Play Index | found | `leverage index`, `leverage` |
| ESPN Gamecast | not-found | — |

### 🚨 Run Expectancy / RE24 (live)
**FIELD relay:** `not built` — not-built
> Not yet built. Savant pipeline has expected_stats.json but not RE24.

| Site | Result | Terms matched |
|---|---|---|
| FanGraphs | found | `run expectancy` |
| Baseball Savant | not-found | — |
| Baseball Reference | found | `run expectancy` |

### ⚠️ Stuff+
**FIELD relay:** `/mlb-stats/pitch_arsenals.json` — ok (99588 bytes)
> Relay serves Savant pitch arsenal data (pitch mix, velo, spin, movement). Stuff+ itself is FanGraphs-licensed — relay has related pitch quality data.

| Site | Result | Terms matched |
|---|---|---|
| FanGraphs Pitching | found | `stuff+` |
| Baseball Savant | not-found | — |
| ESPN Stats | not-found | — |

### ⚠️ Barrel Rate
**FIELD relay:** `/mlb-stats/expected_stats.json` — ok (45218 bytes)
> Relay serves Savant expected stats including barrel data (barrel%, xBA, xSLG, xwOBA).

| Site | Result | Terms matched |
|---|---|---|
| Baseball Savant | not-found | — |
| FanGraphs | found | `barrel%` |
| ESPN | not-found | — |

### ✅ Field Tilt / Territory Control (soccer)
**FIELD relay:** `/soccer-fbref/mls.json` — ok (480 bytes)
> Relay serves FBref squad possession stats including territorial data. Field tilt term itself not labeled but possession zone data present.

| Site | Result | Terms matched |
|---|---|---|
| FBref Match | blocked:HTTP 403 | — |
| Sofascore | blocked:HTTP 403 | — |
| ESPN Soccer | not-found | — |
| Opta / Stats Perform | blocked:HTTP 403 | — |

### ✅ PPDA (Passes Allowed Per Defensive Action)
**FIELD relay:** `/soccer-fbref/mls.json` — ok (480 bytes)
> Relay serves FBref squad stats (possession table includes press stats). PPDA not explicitly labeled but pressing data is present.

| Site | Result | Terms matched |
|---|---|---|
| FBref | blocked:HTTP 403 | — |
| Understat | not-found | — |
| ESPN Soccer Stats | not-found | — |

### ✅ Post-Shot xG
**FIELD relay:** `/soccer/xg` — error:HTTP 400
> Relay serves per-game xG from ESPN Core API. WC2026 + premium leagues verified. Returns _hasXG:false when not available.

| Site | Result | Terms matched |
|---|---|---|
| FBref Keepers | blocked:HTTP 403 | — |
| Understat | not-found | — |
| ESPN | not-found | — |

### ✅ Zone Entry Differential (hockey)
**FIELD relay:** `not built` — not-built
> Not yet built. Natural Stat Trick tracks this but no relay endpoint.

| Site | Result | Terms matched |
|---|---|---|
| Natural Stat Trick | blocked:HTTP 403 | — |
| MoneyPuck | not-found | — |
| ESPN NHL Stats | not-found | — |

### 🚨 Transition Frequency / Fast Break Points (basketball)
**FIELD relay:** `not built` — not-built
> Not yet built. NBA.com hustle stats blocked by bot-gate in Workers; no relay endpoint.

| Site | Result | Terms matched |
|---|---|---|
| NBA.com Advanced Stats | blocked:HTTP 403 | — |
| Cleaning the Glass | skipped-paywall | — |
| ESPN NBA Stats | found | `transition` |

### ✅ Points Per Possession by Half (basketball)
**FIELD relay:** `not built` — not-built
> Not yet built. No relay endpoint for per-half PPP splits.

| Site | Result | Terms matched |
|---|---|---|
| Cleaning the Glass | skipped-paywall | — |
| NBA.com Tracking | blocked:HTTP 403 | — |
| ESPN | not-found | — |

### ⚠️ Air Yards vs YAC split (NFL)
**FIELD relay:** `/nflverse/ngs-receiving.json` — ok (54063 bytes)
> Relay serves NFL Next Gen Stats receiving data (air yards, YAC, separation) from nflverse R2 pipeline.

| Site | Result | Terms matched |
|---|---|---|
| NFL Next Gen Stats | found | `yac` |
| PFF | skipped-paywall | — |
| ESPN NFL Stats | found | `yards after catch`, `yac` |

### ✅ Success Rate (NFL)
**FIELD relay:** `/nflverse/player-stats.json` — ok (103947 bytes)
> Relay serves nflverse player stats including EPA/play from which success rate is derivable.

| Site | Result | Terms matched |
|---|---|---|
| Football Outsiders | blocked:HTTP 404 | — |
| PFF | skipped-paywall | — |
| ESPN | not-found | — |

### ✅ Pressure Rate / QB Pressure (NFL)
**FIELD relay:** `/nflverse/ngs-passing.json` — ok (16956 bytes)
> Relay serves NFL Next Gen Stats passing data including time to throw and pressure metrics.

| Site | Result | Terms matched |
|---|---|---|
| PFF | skipped-paywall | — |
| NFL Next Gen Stats | not-found | — |
| ESPN | not-found | — |

### 🚨 Schedule-Adjusted Record / SOS-corrected W-L
**FIELD relay:** `not built` — not-built
> Not yet built. Requires SOS data + standings computation; no relay endpoint.

| Site | Result | Terms matched |
|---|---|---|
| ESPN Power Index | not-found | — |
| FanGraphs Standings | blocked:HTTP 404 | — |
| Baseball Reference | found | `strength of schedule` |

### ✅ Breakeven Pace (games needed at X win-rate to hit target)
**FIELD relay:** `not built` — not-built
> Not yet built. Novel FIELD metric — no competitor serves this, no relay endpoint yet.

| Site | Result | Terms matched |
|---|---|---|
| FanGraphs Standings | blocked:HTTP 404 | — |
| ESPN Playoffs Picture | not-found | — |
| Baseball Reference | not-found | — |

### ✅ Clutch Net Rating (NBA)
**FIELD relay:** `/nba-clutch/clutch_regular.json` — ok (4750 bytes)
> Relay serves NBA.com clutch stats (last 5 min, within 5 pts) from R2 pipeline. Regular season and playoffs available.

| Site | Result | Terms matched |
|---|---|---|
| NBA.com Clutch Stats | blocked:HTTP 403 | — |
| Cleaning the Glass | skipped-paywall | — |
| ESPN | not-found | — |

### ⚠️ GSAx — Goals Saved Above Expected (NHL)
**FIELD relay:** `/nhl-gsax/regular.json` — ok (12783 bytes)
> Relay serves MoneyPuck GSAX from R2 pipeline. Regular season and playoffs available.

| Site | Result | Terms matched |
|---|---|---|
| Natural Stat Trick | blocked:HTTP 403 | — |
| MoneyPuck | found | `goals saved above expected` |
| ESPN NHL Stats | not-found | — |

---
*Generated by scripts/probe-competitors.mjs. Claims about metric uniqueness must cite a run of this probe, not training-data assumptions.*