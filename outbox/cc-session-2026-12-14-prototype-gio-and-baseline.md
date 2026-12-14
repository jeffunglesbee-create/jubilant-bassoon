# CC-Session 2026-12-14: `prototype.html` `GIO v1` Consumer & Baseline Fixes (`jubilant-bassoon`)

## Before-Session State
- **HEAD:** `71d95f1` (`forward window probe result`)
- **Known gaps in `prototype.html`:**
  1. No `field.gio.v1` Story Portal coordination (`#portalGioBox`).
  2. `fetchUserState()` never called `POST /user/init` on 404 and read `st.stats` instead of `st.picks`.
  3. `timedJson()` masked failed `/v2/games` fetches as `{ games: [] }`.
  4. `renderStandingsTable()` printed `—` for NBA `level=3` divisions (missing `overall`, had `wins`/`losses`, D11).

## Changes Made
1. Synced `CONTRACTS.md` with `field-relay-nba/CONTRACTS.md` (`field.gio.v1`).
2. Added `#portalGioBox` and `updatePortalGio()` in `prototype.html`.
3. Updated `fetchUserState()` to call `POST /user/init` on 404 and normalize `st.picks`.
4. Updated `timedJson()` and `fetchAllData()` to track `state.failedSports` and surface unavailable feeds in `#pollLabel`.
5. Updated `renderStandingsTable()` to fall back to `wins`-`losses` when `overall`/`total` is absent.
6. Filed `docs/CC-CMD-2026-12-14-prototype-gio-and-baseline.md`.

## After-Session Verification
- `prototype.html` extracted `<script>` `node --check` → PASS
- `node smoke.js index.html` → `1333 passed, 0 failed`
- `node scripts/check-no-bdl.mjs` → `PASS: 0 hits`

## Open Carry-Forwards
- Live browser verification of `#portalGioBox`, `UserDO` init, and NBA `level=3` standings on a runner or deployed preview.
- Commit and push changes to `main`.
