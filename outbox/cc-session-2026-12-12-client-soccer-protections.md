# Session 2026-12-12 (ET): the client's soccer path gets the runner's tally guard and 7-day window (Task 5, option (b))

Owner, 2026-12-12: "runner's protections". Relay CC-CMD: `field-relay-nba` `docs/CC-CMD-2026-12-11-soccer-classifier-and-goal-tally-guard.md`, Task 5. This repository's CC-CMD: `docs/CC-CMD-2026-07-02-drama-backfill-client.md` (addendum 2026-12-12). The laboratory's record, with the proof and its defects: `outbox/cc-session-2026-12-12-client-soccer-protections-lab.md` there.

HEAD progression: `b509f7dd0` (pulled) to `52a50568b` (the change, rebased once over two CI result commits). Smoke: 1325 passed, 0 failed with the change (one assertion added, DRAMA-BACKFILL-004). SW_VERSION `2026-12-12a` to `2026-12-12b`, both `src/legacy/field.js` (synced into `index.html`) and `sw.js`.

## Commit

`52a50568b fix(drama-backfill): the client's soccer path gets the runner's tally guard and 7-day window (SW 2026-12-12b)`: `src/legacy/field.js` (+28/-2), `index.html` (its sync), `sw.js` (the version), `smoke.js` (+12). One concern.

- `fetchSoccerHistoricalStates` takes the archive row's final and returns `[]` on a differing last state. Strict equality, no coercion.
- `_backfillOneDramaGame` skips a non-MLB row dated before today's UTC day minus 7, before any read.
- Callers (Rule 13, read at HEAD): `fetchSoccerHistoricalStates` has one (`_backfillOneDramaGame`), `_backfillOneDramaGame` has one (`runDramaBackfillDiscovery`, fire-and-forget, once per page boot, 20 rows). The reader's own `catch` returns `[]`, as before.
- Two parts of the first design were removed after a mutation could not fail on them (Rule 90, Rule 63): an `Number.isInteger` check (strict `!==` against an integer count already refuses null, string, fraction and absent) and a truncation to the UTC day inside the cutoff (`.slice(0, 10)` of the shifted date is the same date).
- `sync-source.mjs` blocked a second sync after I edited `field.js` again (SW bump): `index.html` was by then neither the committed block nor `field.js`. The fix is `git checkout -- index.html` and one sync with every `field.js` edit in place, not the guard bypassed.

## Verified

- Laboratory proof: 51 fixtures (18 red on the text before), 38 of 38 breaks caught.
- `smoke.js` DRAMA-BACKFILL-004: 5 of 5 breaks caught in a copy of `index.html`, control 1325/0. The harness's first version read the wrong stream (smoke prints a failing assertion on stderr) and reported 0 of 5; kept as a defect in the lab doc.
- Deploy: deploy-gate run 49012831195 `success`, Confirm step `live site confirmed serving 2026-12-12b (attempt 1)`.
- The served page carries the guard: laboratory run 49013881361, `checked 5 of 5 guard tokens`, SW_VERSION `2026-12-12b`, 2,100,798 bytes.
- 2,325 of 2,325 scored soccer finals: class all `agree`, refused 0, 0 would be written with a differing final.

## Not verified (Rule 74, with unblock criteria)

- That the client refuses a differing final **on real data**: none of the 2,325 differs. Unblocked when a game whose key events miss a goal reaches the NULL queue and a visitor loads the page; verify with D1 `field-archive`: `SELECT sport, COUNT(*) FROM regular_season_games WHERE drama_arc LIKE '{%' GROUP BY sport` still returns no soccer row (it returned no row of any sport on 2026-12-11 and on 2026-12-12), and re-run `client-soccer-reader-comparison.yml` in the laboratory: a `refused` above 0 with `would write a differing final for 0` is the guard working on real data.
- Layer 3 F03/F10 request counts after the window: not measured; entries `drama-backfill-non-soccer-404` and `drama-backfill-non-numeric-id-400` stay.
- D-1 and D-2 of the 2026-12-04 addendum: open, owner-unchanged.
- The runner's protections include no cap on the key-event span; the 17,397-state La Liga game (event 401882849) would still be written if its final agrees. The owner did not choose a cap.

## Integration state (Rule 65)

RELAY CONTRACT: `GET /archive/drama-missing?limit=20` rows `id, sport, date, home, away, home_score, away_score, espn_event_id` (unchanged); `POST /archive/drama` write-once (unchanged). CLIENT CONSUMER: `_backfillOneDramaGame(g)`. STATUS: VERIFIED for the served text and the fixtures, UNTESTED for a refusal on real data. KNOWN MISMATCHES: none new.
