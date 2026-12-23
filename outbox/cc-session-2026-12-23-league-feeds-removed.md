# 2026-12-23 (ET): the three dead league feed addresses are removed

Owner, 2026-12-23: "Yes" to removing them and pushing to `main`, which deploys.

## What changed
- `src/legacy/field.js`: `LEAGUE_RSS` keeps only Baseball (mlb.com). The Basketball, Hockey and Football rows are gone, so `fetchLeagueRSS` returns null for those sports without a request.
- `SW_VERSION` `2026-12-17b` -> `2026-12-23a` (`sw.js`, `src/legacy/field.js`, `index.html` by sync). On top of `c64df276`.

## Why
- Probe run 51324771461 (field-relay-nba `rss-feed-probe.yml`), one GitHub runner, the relay's label and a browser's: nfl.com and nba.com answered 404 with either, nhl.com redirected to `/errors/not-found`, and mlb.com served 25 items. 8 requests.
- One web search per league found no official league-wide replacement. One team feed tried (nba.com/celtics/rss.xml through the relay) answered 403.
- What a viewer loses: nothing seen since at least 2026-05-30, when the relay's `/rss-proxy` began throwing on every request.
- The client smoke run 51235564126 (attempt 2) failed only F03, on the nfl.com 404.

## Integration state (Rule 65)
- **Relay contract:** `GET /rss-proxy?url=<feed>`, unchanged.
- **Client consumer:** `fetchLeagueRSS` (called by `fetchGameNotes` when a game has no other note).
- **Checked locally:** `node smoke.js index.html` 1371 passed, 0 failed; the table's lookup gives a request for Baseball only.
- **STAGED** (the deployed read). Blocked by: the deploy. Unblocked when: the deploy gate succeeds. Verify: the served `sw.js` reads `2026-12-23a`, the served page holds none of the three addresses, and F03 in the push's smoke run passes on that version.

## Not done
- Headlines for NFL, NBA and NHL from another source (ESPN's news list is one). Not decided.
