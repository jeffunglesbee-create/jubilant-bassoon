# NFL Next Gen Stats (NGS) & Live Coordinate Sources

**Date:** 2026-12-20  
**Verified on:** GitHub Actions `ubuntu-latest` (`field-relay-nba`) during live NFL Week 15 (`ATL @ WSH`, ESPN ID `401873127`, Halftime at `2026-12-20T19:20:41Z`)  
**Evidence artifacts (`field-relay-nba`):**
- Run [`50668837948`](https://github.com/jeffunglesbee-create/field-relay-nba/actions/runs/50668837948) → `outbox/nfl-coord-sources-probe-2026-12-20T19-20-41-017Z.json`
- Run [`50669163871`](https://github.com/jeffunglesbee-create/field-relay-nba/actions/runs/50669163871) → `outbox/nfl-ngs-followup-probe-2026-12-20T19-23-38-836Z.json`
- Mirror doc: `field-relay-nba/docs/NGS-SOURCES-2026-12-20.md`

---

## 1. Key Correction to June 2026 Drive Docs

The June 11, 2026 Drive investigation (`FIELD — NFL-B NGS Pipeline`) tested `nextgenstats.nfl.com/api/prod/...` and concluded all direct NGS endpoints were OAuth-gated (`401`/`403`). Live runner probes on **2026-12-20** confirm:

- **`/api/prod/v1/stats/passing`** → **HTTP 403** (still blocked).
- **`/api/content/microsite/chart`** → **HTTP 200** (open with `Referer: https://nextgenstats.nfl.com/`, no OAuth). Serves **Week 15, 2026** pass, route, and carry chart metadata + `1200×1200` JPEG URLs.
- **`/api/statboard/{passing,rushing,receiving}`** → **HTTP 200** (open with `Referer`, no OAuth). Serves live **2026** season and `week=15` completed-game metrics.

---

## 2. Live Probe Matrix (2026-12-20T19:20–19:23Z)

| Endpoint | HTTP | Bytes | Coordinates / Key Findings |
|---|---:|---:|---|
| `nextgenstats.nfl.com/api/content/microsite/chart?season=2026&seasonType=REG&week=15&type=pass` | **200** | 18,033 | **6 QB pass charts** from the **3 completed Week 15 games** (`2026121700`, `2026121900`, `2026121901`: Purdy, Herbert, Williams, Allen, Darnold, Milton III). In-progress Sunday `ATL @ WSH` absent (`hasAtlWas: false`). |
| `nextgenstats.nfl.com/api/content/microsite/chart?season=2026&seasonType=REG&week=15&type=route` | **200** | 16,607 | Completed Week 15 WR/TE route charts (e.g., Jaxon Smith-Njigba). `hasAtlWas: false`. |
| `nextgenstats.nfl.com/api/content/microsite/chart?season=2026&seasonType=REG&week=15&type=carry` | **200** | 16,577 | Completed Week 15 RB carry charts (e.g., Zach Charbonnet, Saquon Barkley, Kyle Monangai, James Cook). `hasAtlWas: false`. |
| `nextgenstats.nfl.com/api/content/microsite/chart?season=2025&seasonType=REG&type=pass` | **200** | 18,005 | Historical chart archive accessible (sample: 2025 W18 Aaron Rodgers). |
| `nextgenstats.nfl.com/api/statboard/passing?season=2026&seasonType=REG` | **200** | 44,764 | **36 QBs**. Includes `completionPercentageAboveExpectation`, `expectedCompletionPercentage`, `avgTimeToThrow`, `avgIntendedAirYards`, `avgCompletedAirYards`, `avgAirDistance`, `maxAirDistance`, `avgAirYardsToSticks`, `aggressiveness`. |
| `nextgenstats.nfl.com/api/statboard/passing?season=2026&seasonType=REG&week=15` | **200** | — | **9 QBs** from completed Week 15 games (`hasAtlWas: false`). |
| `nextgenstats.nfl.com/api/statboard/rushing?season=2026&seasonType=REG` | **200** | 44,009 | **47 RBs**. Includes `efficiency`, `percentAttemptsGteEightDefenders`, `avgTimeToLos`, `expectedRushYards`, `rushYardsOverExpected`, `rushYardsOverExpectedPerAtt`, `rushPctOverExpected`. |
| `nextgenstats.nfl.com/api/statboard/receiving?season=2026&seasonType=REG` | **200** | 108,821 | **117 WRs/TEs**. Includes `avgCushion`, `avgSeparation`, `avgIntendedAirYards`, `percentShareOfIntendedAirYards`, `catchPercentage`, `avgYAC`, `avgExpectedYAC`, `avgYACAboveExpectation`. |
| `nextgenstats.nfl.com/api/prod/v1/stats/passing?season=2026&seasonType=REG` | **403** | 23 | Blocked (legacy OAuth-gated endpoint). |
| `site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=401873127` | **200** | — | **1D only** — `start`/`end` have `{down, distance, yardLine, yardsToEndzone}`. No lateral `(x, y)` coordinates. |
| `sports.core.api.espn.com/v2/sports/football/leagues/nfl/events/401873127/competitions/401873127/plays?limit=15` | **200** | — | **1D only** — `85` plays; adds `probability`, `participants`, `wallclock`. No lateral `(x, y)`. |
| `graphite.sports.yahoo.com/v1/query/shangrila/leagueGameIds?league=nfl` | **200** | 1,125 | Returns `data.leagues[0]` with `currentWeek: 15` and `games`. Unprobed for play coords. |
| `api.nfl.com/football/v2/games/current` | **401** | 434 | Auth required. |
| `api.nfl.com/v1/reroute` | **404** | 0 | Not found. |
| `api.foxsports.com/bifrost/v1/nfl/scoreboard` | **401** | 205 | Auth required. |
| `sports.cbsimg.net/images/football/nfl/scoreboard.json` | **403** | 490 | `AccessDenied`. |

### Implementation Gotchas
1. **Protocol-relative image URLs:** Chart image URLs omit `https:`, e.g. `//charts-cdn-b.nextgenstats.nfl.com/static-charts/1200/pass-chart_DAR466141_2026-REG-15_1797728762187.jpeg`. Prepend `https:` before fetching.
2. **Required headers:** Send `Referer: https://nextgenstats.nfl.com/` and `Origin: https://nextgenstats.nfl.com`.
3. **Join keys:** Every statboard row exposes `player.{gsisId, esbId, gsisItId, smartId}` for direct joins to `nflverse`.
4. **Timing:** Both `microsite/chart` and `statboard/*?week=15` publish **post-game** (completed Thu/Sat games live by Sunday morning; in-progress Sunday games are not yet present).

---

## 3. Existing Pipeline & Legitimacy Notes

- **Pipeline in this repo (`jubilant-bassoon`):**
  - `scripts/build-ngs-data.py` + `.github/workflows/nfl-ngs-update.yml` (Mon 07:00 UTC → ~8-day lag for Sunday games; nflverse updates Tuesday night). Moving cron to **Wed 09:00 UTC** cuts lag to 1–2 days.
  - Historical BDB tracking (`scripts/build-bdb-frames.py` → `bdb_event_frames.json`).
- **External extractor:** [`next-gen-scrapy`](https://pypi.org/project/next-gen-scrapy/) (v0.7.0, Dec 2026) extracts `(x_coord, y_coord)` yards from `microsite/chart` `1200×1200` JPEGs matched to `nflverse` PBP.
- **Legitimacy (`docs/data-sourcing-legitimacy-2026-05-29.md`):**
  - **nflverse parquets:** **GREEN** (CC-BY 4.0 w/ attribution). FTN charting subset is **CC-BY-SA 4.0**.
  - **Big Data Bowl (Kaggle):** **YELLOW** (commercial ungranted).
  - **Direct `nextgenstats.nfl.com` scraping (`microsite/chart`, `next-gen-scrapy`):** **YELLOW → RED** (no automated-access grant in NFL.com ToS; research/prototype use only unless licensed).
  - **True live 10 Hz `(x, y)`:** Enterprise **Genius Sports / NFL Next Gen Stats** only.
