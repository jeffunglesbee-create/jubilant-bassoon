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

The relay serves baseball figures before this page is deployed. Against the deployed relay today a baseball game has `statistics: null`, so the page shows no table.

## Verified and not

- The page rows run in a real browser against a mocked relay.
- Not read: a deployed baseball body (the relay change is not deployed) and any MLB game in play (off-season).
