# Session 2026-12-29: the archive write routes take the relay secret (app side)

Owner, 2026-12-29, to the six-hour plan: "Yes to all". Relay record: field-relay-nba `outbox/cc-session-2026-12-29-write-gate.md`.

## Changed

- `c41cd2ee`: the served page no longer posts golf round and playoff rows. A browser cannot hold the secret, so the relay's
  15-minute cycle writes the same rows. `SW_VERSION` 2026-12-29a. New smoke assertion A661 (fails on the old page).
- `c47e5bf5`: `CONTRACTS.md`, byte-identical to the relay's copy.
- `fbf5f9e5`: the daily tournament seed run now fails when a write is refused. Checked with a stand-in relay: accepted exits 0,
  refused exits 1; the previous script exited 0 in both.

## Verified here

Smoke, units and lint passed in the pre-commit hook.

## Not verified here

The deployed page, and the first scheduled seed run after the relay deploys.
