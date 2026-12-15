# CC-CMD 2026-12-14: `prototype.html` `GIO v1` Consumer & Baseline Fixes

**Status:** BUILT (local, ready for commit/push). **Item 2 SUPERSEDED 2026-12-15** by the owner's ruling "Serve from the relay": see "Update 2026-12-15" at the end. Items 1, 3, 4 and 5 are unchanged.
**Related open CC-CMD:** `docs/CC-CMD-2026-12-12-prototype-conformance.md` (covers Task 4 / D11 NBA Divisions record).

## 1. Scope (`jubilant-bassoon/prototype.html` & `CONTRACTS.md`)
1. **`CONTRACTS.md`:** Synced `field.gio.v1` contract with `field-relay-nba/CONTRACTS.md`.
2. **`#portalGioBox` (`openStoryPortal`):** Coordinated `/espn-summary` and `/context/game/{id}` into a unified factual Game Intelligence block with explicit `context: ok | not_archived | unavailable` and `summary: ok | unavailable` provenance.
3. **`UserDO` (`fetchUserState`):** Call `POST /user/init` on `404 not initialized` and read `st.picks` (`totalMade`, `totalCorrect`, `accuracyRate`) per `CONTRACTS.md`.
4. **`timedJson` (`fetchAllData`):** Return `{ ok, status, data }` instead of silently masking failures as `{ games: [] }`; surface `state.failedSports` in `#pollDot` / `#pollLabel`.
5. **NBA `level=3` standings (D11, `renderStandingsTable`):** Fall back from `overall`/`total`/`Division Standings` to `wins`-`losses` when `overall` is absent.

## 2. Verification Commands
```bash
node -e 'const fs=require("fs"),m=fs.readFileSync("prototype.html","utf8").match(/<script>([\s\S]*?)<\/script>/);fs.writeFileSync("/tmp/p.js",m[1]);' && node --check /tmp/p.js && rm -f /tmp/p.js
node smoke.js index.html
node scripts/check-no-bdl.mjs
```

## Update 2026-12-15 (added to this CC-CMD, BUILD-ON-A; session doc `outbox/cc-session-2026-12-15-prototype-gio-from-relay.md`)

**Ruling.** The owner, asked how the client gets a `field.gio.v1`: "Serve from the relay." (and, asked which brief type `context.brief` carries: "Besides the text".)
The relay has served the object since 2026-12-15 03:50Z (`GET /v2/gio?sport=&date=&event=`, field-relay-nba `docs/CC-CMD-2026-12-14-v2-gio-route.md`); it now also serves `context.briefType`
(deployed in run 49519220661, read on the Worker by field-laboratory run 49525786640: 510-character `game_brief`, `briefType` `"game_brief"`, `/v2/gio` and `/context/game` agree).

**Item 2 as built on 2026-12-14 is replaced.** `openStoryPortal` assembled the block in the page from `/context/game/{id}` and `/espn-summary` and carried two defects the laboratory's assembler also had:
it read `archive.briefs` (that key is the shape of `/context/date`; `/context/game` serves `archive.gameBriefs`, so the stored brief never showed) and it fell back to the game row's `note`
(an event or venue label, 14 to 23 characters on NBA rows, not a brief). Neither is fixed in the page, because the page no longer assembles anything: `renderPortalGio` renders the served object.

**Built (prototype.html).** The block reads `GET /v2/gio?sport=<g.sport>&date=<state.date>&event=<g.espnEventId>` and shows venue, the brief with its type (`Brief · game brief`), series, injuries (away plus home)
and the `provenance.sources` line as served. A non-200, a body that is not JSON, another `schema`, a failed fetch and a game with no `espnEventId` are each a named line in the block. The `/espn-summary`
fetch stays for the win-probability chart and team colours, and the `/context/game` fetch stays for the odds, note and crew box; neither feeds the Game Intelligence block any more.

**Held by** `scripts/check-prototype-gio.mjs` (browser, mocked relay: the real `/v2/games` capture `outbox/fixture-nba-board-20261031.json`, the served `field.gio.v1` shape; `/context/game` and `/espn-summary`
answer a poison string the block must not show): 18 rows over 9 scenarios; `--mutate` 10 of 10 mutants caught by their declared rows. `.github/workflows/prototype-gio-check.yml` runs it on a push that touches the page
or the check, and its `live` job (dispatch, `live=true`) runs the same page against the deployed relay and commits the evidence to `outbox/prototype-gio-live-*`.

**Verify (VERIFY-ARTIFACT-A).** `grep -n "v2/gio" prototype.html` prints the call; `node scripts/check-prototype-gio.mjs --mutate` ends `10 of 10 mutants caught by their declared rows` and `PASS`;
`outbox/prototype-gio-live-401910098-<UTC>.txt` ends `check-prototype-gio --live: 8 of 8 rows pass`.

**Deployed 2026-12-15** on the owner's "yes" (`prototype.html` is served only by a `deploy-gate.yml` dispatch): run 49559516398 `success`; `prototype-gio-check` run 49560762812 (`deployed` job) read the site's `/prototype.html`, byte-identical to the repository page, 5 of 5 rows (`outbox/prototype-deployed-20261215T141809Z.txt`).
