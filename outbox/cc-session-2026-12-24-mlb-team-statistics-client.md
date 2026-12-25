# Baseball team figures: the client's part

Owner ruling, 2026-12-24: "Basics first, advanced metrics available but hidden at first".

## Changed

- `prototype.html`: baseball's figures come in groups, and a name repeats across groups (batting and pitching both have hits). The "Team Box Score" table now reads a row by group and name, under a row naming the group, and shows the basic figures. The 38 advanced figures sit under a closed "Advanced figures (38)" heading. Other sports render as before.
- `scripts/check-prototype-gio.mjs`: one baseball scenario, three rows, five breaks.
- `outbox/fixture-gio-mlb-20261224.json`: the figures of a real final (Brewers at Rays, 2026-10-27, ESPN event 401908045), produced by the relay's Worker (commit `57635da61`) run in Node against ESPN's documents. It is not a deployed body.
- `CONTRACTS.md`: the baseball paragraph, identical to the relay's copy.

## Not changed

`SW_VERSION`: `prototype.html` is not a deploy-trigger path.

## Order

This page goes out before the relay.

- Against the relay as deployed today a baseball game has `statistics: null`, so the new page shows no table, as the old one does.
- The page served today matches figures by name only (the last one wins) and shows the first eight. With the relay first it would show another figure's number. Applied to the test game: runs 3 reads 4, home runs 2 reads 0, walks 4 reads 1. This is the old code applied to the fixture, not a read of the site.
- `prototype.html` is not a deploy-trigger path, so the page goes out by a `deploy-gate.yml` dispatch.

This replaces an earlier line here that put the relay first.

## Verified and not

- The page rows run in a real browser against a mocked relay.
- Not read: a deployed baseball body (the relay change is not deployed) and any MLB game in play (off-season).

## Deployed and read, 2026-12-25

`deploy-gate.yml` run 51708585628, success; the served `/prototype.html` equals the committed file (163,017 bytes). Then the relay was deployed. On the public page, World Series Game 4 (401908045): 21 basic and 38 advanced figures, each equal to the relay's, advanced closed until tapped. `check-prototype-gio.mjs --live`: 8 of 8 rows. Desktop Safari audit run 51708580840 did not run: GitHub gave its macOS jobs no runner.
