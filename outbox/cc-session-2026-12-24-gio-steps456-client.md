# Session 2026-12-24: the Story Portal reads the newer `field.gio.v1` facts

**Asked:** owner, "Yes to all, for all": build steps 4, 5 and 6 of field-laboratory `docs/GIO-GAMELINE-FIELD-CONTRACT-2026-12-22.md` locally.

## `prototype.html`, Game Intelligence block

- **Team Box Score** is read from `competitors.*.statistics` (was built from ESPN's summary). Same choice of figures. Before the start there is no table now; it used to show season figures under that heading. Needs the relay to serve the field, so **the relay deploys first**.
- **New rows:** occasion (note, round), status (with the time it was read while in play), period scores, down and distance or outs, last play, goals, red cards, probable starters, records and rank. All of these are served today.
- **The "Records:" line built from ESPN's summary is gone**, so records appear once.
- Not moved: "Stat Leaders" still comes from ESPN's summary, because `leaders[]` carries raw category names (`passingYards`) and the summary carries labels.

## Verified

`check-prototype-gio.mjs`: 50 of 50 rows, 42 of 42 breaks caught. `--live` against the deployed relay, 2026-12-24 about 01:11Z: NBA 401910172 at half time and college football 401874413 in the fourth quarter, 8 of 8 rows each. Not verified: the page as the site serves it (nothing is pushed or deployed).

## Pushed and deployed (2026-12-24, owner "Yes")

`main` `0934a510`, after the relay served the new field. `deploy-gate.yml` run 51512684361 succeeded at 04:54Z. The served `/prototype.html` is byte for byte the repository's (161,246 bytes, SHA-256 `e7ebfa06…0e6b`). Read on the live site: NBA 401910172 (final) showed status, period scores, records, venue, brief, series, injuries and the box score; college football 401874414 (fourth quarter) showed all eight curated figures by name, with the time it was read.
