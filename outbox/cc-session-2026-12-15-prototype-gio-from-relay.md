# 2026-12-15 — the Story Portal's Game Intelligence block renders the relay's `field.gio.v1` (jubilant-bassoon `prototype.html`)

Owner, 2026-12-15, answering the two open questions of the `field.gio.v1` work: "Besides the text" (the brief's type is carried beside `context.brief`) and "Serve from the relay" (the client gets the object from the relay).
CC-CMD: `docs/CC-CMD-2026-12-14-prototype-gio-and-baseline.md` ("Update 2026-12-15"; BUILD-ON-A: added there, nothing new filed). Relay record: field-relay-nba `outbox/cc-session-2026-12-15-gio-brief-type.md`.
Order of work (ATOMIC-A): relay first (`135c502`, deploy run 49519220661, `success`, 197 of 197 steps), read on the deployed Worker (field-laboratory run 49525786640), then this client change.

## Done condition (set before building)

`outbox/prototype-gio-live-401910098-<UTC>.txt`, written by a runner that opens this page against the real relay, ends `check-prototype-gio --live: 8 of 8 rows pass`:
the block quotes the served 510-character brief exactly, names it `Brief · game brief`, and shows the served sources line.

## Premises, each with the one command that tested it

| premise | command | result |
|---|---|---|
| The relay serves a brief type the page can show | field-laboratory `v2-gio-capture` run 49525786640 | `briefType "game_brief"`, 510 chars, `/v2/gio` and `/context/game` agree (`TWO ROUTES AGREE ON THE BRIEF: true`) |
| The page's `g.sport` and `state.date` are the keys `/v2/gio` takes | `sed -n 770,800p prototype.html` (the slate is fetched `/v2/games?sport=${sport}&date=${date}`), the relay's `V2_LEAGUES` keys, `handleV2GioRoute` (it calls `handleV2Games` with the same two params) | all 16 `SPORTS_TO_FETCH` keys are `V2_LEAGUES` keys; the date is the slate's |
| `prototype.html` is the only client GIO consumer | `grep -l "updatePortalGio\|Game Intelligence" *.html src/legacy/*.js` | `prototype.html` only |
| `prototype.html` is not auto-deployed | `awk '/^on:/,/^jobs:/' .github/workflows/deploy-gate.yml` | paths are `index.html`, `sw.js`, `field_utils.js`, `wrangler.jsonc`; a `prototype.html` push does not trigger it |
| the client's old block had the `archive.briefs` and `note` defects | read `updatePortalGio` at the parent commit; `/context/game` capture `data/context-game-NBA_2026-12-13_e401910098.json` in the laboratory | `archive.gameBriefs` is the served key; `note` is a label |

## What changed

- `prototype.html`: `gioParts` and `updatePortalGio` (client-side assembly from `/context/game` and `/espn-summary`) are replaced by `renderPortalGio`, which renders `GET /v2/gio?sport=&date=&event=` as served. Named failures: non-200 (`relay answered <status>`), a body that is not JSON, another `schema`, an unreachable relay, a game with no `espnEventId`.
  `renderPortalGio` returns when the portal has moved to another game (`_activePortalId !== id`); the old block had no such guard. The `/espn-summary` fetch keeps the chart and colours; the `/context/game` fetch keeps the odds, note and crew box.
- `scripts/check-prototype-gio.mjs` (new): a real browser, the page from `file://`, the relay mocked (the real `/v2/games` capture `outbox/fixture-nba-board-20261031.json`; the served `field.gio.v1` shape from the laboratory's capture, `briefType` added as CONTRACTS.md specifies;
  `/context/game` and `/espn-summary` answer a poison string the block must not show). 18 rows over 9 scenarios. `--mutate`: 10 mutants, each declared red set required.
  `--live`: the same page against the real relay on a runner, evidence to `outbox/prototype-gio-live-*`.
- `.github/workflows/prototype-gio-check.yml` (new): `rows` on a push that touches the page or the check; `live` on dispatch with `live=true`.
- `CONTRACTS.md`: the consumer line (byte-identical with field-relay-nba, Rule 86).
- LAB-FIRST-A: the check lives here because it tests this repository's page and cannot live anywhere else; no new computation was added to the client (the opposite: the client's assembly was removed).

## Failed on purpose (Rule 90)

Mocked rows: 18 of 18 pass. Mutants, each applied once with its anchor asserted unique: M1 wrong brief key, M2 type label dropped, M3 wrong date, M4 injuries away only, M5 a failed response hides the block,
M6 any schema accepted, M7 sources line fixed to `ok`, M8 a row taken from another route, M9 a body that is not JSON not named, M10 a game with no event id shows nothing: 10 of 10 caught by their declared rows.
Two defects in the apparatus were found and fixed on the way: the first run showed G1 red because the logged query had lost its `?` (a checker defect, not the page's), and M7 first SURVIVED because the degraded scenario held `slate: ok`,
so a mutant that fixed `slate` to `ok` was indistinguishable (the scenario now uses `slate: unavailable`, `context: not_archived`, `summary: unavailable`, the values CONTRACTS.md allows; before that it held a value, `not_found`, the contract does not list).
Two silent cases the first draft of the page had (a 200 whose body is not JSON; a game with no `espnEventId`) were found by reading the diff, then given a scenario and a mutant each.

## Verified here

`node --check` on the script block; `node smoke.js index.html` 1369 passed, 0 failed; `check-prototype-gio` 18 of 18 and `--mutate` 10 of 10; `check-no-bdl` PASS (0 hits); `actionlint` and `yaml.safe_load` on the workflow.
Not run here: the live row (the sandbox cannot reach `*.workers.dev`; a deliberate run here fails with named red rows, `1 of 4 rows pass`, and writes its evidence file).

## Integration status (Rule 65)

RELAY CONTRACT: `GET /v2/gio?sport=&date=&event=` → `field.gio.v1` (CONTRACTS.md, "field.gio.v1"); 200 `application/json`, `cache-control: public, max-age=300`; 400/404/502 `{ ok:false, error }`.
CLIENT CONSUMER: `renderPortalGio` in `openStoryPortal` (`prototype.html`), render target `#portalGioBox`.
INTEGRATION STATUS: relay VERIFIED on the deployed Worker; the page against a mocked relay VERIFIED; the page against the deployed relay: see the live run below.
KNOWN MISMATCHES: none found. `injuriesCount` is `{ away, home }`; the block shows the sum.

## STAGED (Rule 74)

What: the new block on the live site. Blocked by: `prototype.html` is served only by a `deploy-gate.yml` dispatch, and no dispatch was made (a publish, not authorised). Unblocked when: the owner dispatches `deploy-gate.yml`.
Verify after: `prototype-gio-check.yml` dispatched with `live=true` reads the repository's page, not the deployed one, so the deployed page is read by loading the site's `/prototype.html`
and `grep -c "v2/gio"` on it (expect 1 or more).
