# Session 2026-12-18 (client): the drama backfill asks the relay for the sports it can rebuild, and refuses a game whose events span more than 6 hours

Rule 67 session doc. Owner decision: 2026-12-17, "2b" of "1a. 2b. 3b." (keep the client's backfill and finish it). Relay record: `field-relay-nba` `docs/CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard.md`, sections "Rulings of 2026-12-17" and "Built 2026-12-17 (2b and 3b)". Laboratory record: `field-laboratory` `outbox/cc-session-2026-12-18-lab-client-reader-span.md`. This repository's CC-CMD: `docs/CC-CMD-2026-07-02-drama-backfill-client.md`, `ADDENDUM 2026-12-18`. **BUILT and DEPLOYED, and read live for what it covers; one reading waits (section 4).** `SW_VERSION` `2026-12-17b`. Base `135b967d`.

## 1. HEAD progression

| commit | UTC | SW | what | smoke |
|---|---|---|---|---|
| `135b967d` | 2026-12-17 20:34 | `2026-12-15e` | base (the parent of `b97ef091`; a bot commit) | 1369 passed, 0 failed |
| `b97ef091` | 2026-12-18 00:33 | `2026-12-17a` | the span cap: `fetchSoccerHistoricalStates` returns no states when the kept key events' wallclocks span more than 6 hours, after the tally comparison | 1370 |
| `314413f4` | 2026-12-18 00:48 | unchanged | `CONTRACTS.md` synced from the relay (the sport filter's section); docs only | |
| `ca75405e` | 2026-12-18 01:43 | `2026-12-17b` | the routing: `DRAMA_BACKFILL_SPORTS` (MLB and 19 soccer labels), the discovery request with `sport=`, the unknown-sport guard in `_backfillOneDramaGame`, and the two `KNOWN_RESPONSES` entries deleted from `field_browser.test.js` | 1371 |
| the commit that adds this file | | unchanged | docs: the CC-CMD addendum, two cross-reference notes, this doc, the HANDOFF entry | 1371 passed, 0 failed (read again 2026-12-18) |

The relay deployed first (ATOMIC-A): Deploy RELAY Worker run 50195268335, head `1c59cda`, `success` at 2026-12-18 01:23Z, before `ca75405e`.

## 2. Contract and consumer (Rule 65)

- **Relay contract:** `GET https://field-relay-nba.jeffunglesbee.workers.dev/archive/drama-missing?limit=N&sport=A,B` (relay code `88ef266`). The answer is `{ok: true, games: [...]}`, unchanged. `sport` is optional: exact labels of `regular_season_games.sport`; the cap (the smaller of N and 20) is applied after the filter. HTTP 400 when `sport` is given more than once, holds more than 40 labels, or holds an empty, space-padded or over-64-character label; a label repeated inside the list is accepted (200). TTL: none; the route sends no `cache-control` header (read 2026-12-18 03:19Z, `x-field-source: d1:ARCHIVE_DB`).
- **Client consumer:** `runDramaBackfillDiscovery` in `src/legacy/field.js` asks for `limit=20&sport=<the 20 labels of DRAMA_BACKFILL_SPORTS, comma-joined and URL-encoded>`, takes `games.slice(0, 20)` and calls `_backfillOneDramaGame(g)` on each. `_backfillOneDramaGame` refuses a sport that is not on the list (`captureFieldError('archive:drama-backfill-unknown-sport', …, false)`, no read), sends MLB to `fetchMLBHistoricalStates`, and sends every other listed row to `fetchSoccerHistoricalStates(g.espn_event_id, undefined, { home: g.home_score, away: g.away_score })` (default slug `fifa.world`; the tally guard, the 7-day window and the 6-hour span cap apply).
- **Integration status:** VERIFIED for the request text on the served page, the relay's answer to it (0 rows) and no `espn-summary` response with a status of 400 or more across 9 of 9 loads while 5 rows of sports outside the list were listed. NOT JUDGED for a row of a listed sport, end to end (section 4).
- **Known mismatch:** the `CONTRACTS.md` "Consumers" bullet for this route (byte-identical in both repositories) still says the client sends `?limit=20` with no `sport`. It is rewritten with the relay's records in the relay repository first, then synced here (Rule 86).

## 3. Verified here

| claim | artifact |
|---|---|
| the served page carries the request, the guard and the version | a same-origin `fetch('/')` in a headless browser, 2026-12-18 between 03:10Z and 03:12Z: 2,105,230 characters; `SW_VERSION = "2026-12-17b"`; `archive/drama-missing` once, reading `` `${relayBase}/archive/drama-missing?limit=20&sport=${encodeURIComponent(DRAMA_BACKFILL_SPORTS.join(","))}` ``; `archive:drama-backfill-unknown-sport` once; `DRAMA_BACKFILL_SPORTS` 3 times |
| the page no longer sends rows of other sports to the soccer summary path | attribution run 50213702155 (03:00:03Z to 03:06:58Z): `espn-summary` appears 0 times in the job log and in 0 of the artifact's 30 failing responses, 9 of 9 loads; the unfiltered list held the same 5 NHL and NBA rows at 03:00:01Z, about every 25 s to 03:07:16Z, and at 03:09:49Z; the client's own request returned 0 rows at the first and last read. The 2026-12-10 artifact (run 48560628276) shows 2 such 404s a load in all 9 loads |
| the relay's filter answers on rows | laboratory probe at 03:03Z: `checked 26 of 26 cases: 26 PASS`, row level judged on 5 rows of 2 sports (laboratory commit `37d4ccea`) |
| the deploys | gate 50193501413 (`live site confirmed serving 2026-12-17a (attempt 2)`), gate 50203615646 (`live site confirmed serving 2026-12-17b (attempt 2)`) |
| the tests | `node smoke.js index.html`: 1371 passed, 0 failed; DRAMA-BACKFILL-003, -005, -006; the cap's text broken 5 ways and the routing's 12 ways in copies, each turning exactly the declared assertion red (5 of 5, 12 of 12); laboratory `check-client-soccer-reader.mjs` 104 of 104 |
| F03 and F10 without the two entries | smoke run 50203615601, Playwright job 154833779851: F03 6.4 s and F10 2.7 s passed, no `drama-backfill-*` among the known non-2xx lines, `38 pass · 0 fail · 4 skip · 0 flaky` |
| the list is held to the relay's tables | laboratory `check-client-drama-sports.mjs` (commit `b4288add`): `19 are on the list, 0 left out by name, 0 neither`, verdict PASS |

NOT verified: a row of a listed sport through the path on the deployed page (none has been NULL at any read); the filter's cap with 20 or more rows; that the page sent the filtered request in those 9 loads is read from the served text, not from the run, whose artifact lists failing responses only.

## 4. Waiting (Rule 74)

Waiting: the first NULL final of a listed sport. Blocked by: none exists (0 rows at 03:00:01Z and 03:09:49Z on 2026-12-18). Unblocked when the command in `docs/CC-CMD-2026-07-02-drama-backfill-client.md` (`ADDENDUM 2026-12-18`, "Waiting") prints 1 or more; it was run as written at 03:19Z and printed `rows the client is given: 0`. Then dispatch `layer-suites-probe.yml` on `main` and read the artifact for an `espn-summary` row with a status of 400 or more; the write itself is read by the owner's scheduled task of the relay CC-CMD's 3b, which counts `drama_arc LIKE '{%'`.

## 5. What this session did not do

No D4 work and no write, reset or rescore in D1 (1a). The league is not passed to `fetchSoccerHistoricalStates` (the relay CC-CMD's D2, on a measurement). The client path is not retired and Task 4's paging route is not built (3b holds; the scheduled read is the owner's).

## 6. Carry-forwards

None deferred. Waiting: section 4. One F10 failure (smoke run 50195811789, attempt 1) is recorded with a re-open step in `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, part 17. The `CONTRACTS.md` bullet: section 2.
