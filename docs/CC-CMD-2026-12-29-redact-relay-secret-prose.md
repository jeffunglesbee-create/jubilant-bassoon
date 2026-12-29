# Claude Code Command — redact the old relay shared secret from this repo's documents

**Date:** 2026-12-29
**Repo:** jubilant-bassoon
**Branch:** main — commit directly, do not create a feature branch or PR
**Type:** B (credential exposure)
**Confidence gate:** >= 95 before any commit
**Status:** DONE 2026-12-29 — 5 copies redacted in 3 files; the allowance went from 5 to 0.

Filed on the instruction of field-relay-nba `docs/CC-CMD-2026-10-18-redact-shared-secret-prose.md`: this repo's exposure is its own
work order. The value was rotated first (field-relay-nba run 52474078796), so what is removed here is dead. Git history still holds it.

## Task

Replace every copy of the old value with the placeholder, keeping the sentence around it. Lower its allowance in
`docs/exposed-secrets.sha256` to 0 in the same commit and add the new value's fingerprint at 0. `CONTRACTS.md` must stay identical to
the relay's.

## Done condition

`node scripts/check-exposed-secrets.mjs` reads `at most 0 occurrence(s)` for both relay-secret entries; `CONTRACTS.md` compares equal to
field-relay-nba's; `node smoke.js index.html` reports 0 failed.
