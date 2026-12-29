# 2026-12-29 — the old relay shared secret is redacted from this repo's documents

**Work order:** `docs/CC-CMD-2026-12-29-redact-relay-secret-prose.md`. **SW_VERSION:** unchanged (no deploy-triggering file changed).

5 copies on 5 lines in 3 markdown files (`CONTRACTS.md` and two files under `docs/`) replaced with the placeholder. The old value's
allowance went from 5 to 0 and the new value's fingerprint was added at 0. `CONTRACTS.md` is identical to field-relay-nba's.

The rotation itself: field-relay-nba `outbox/cc-session-2026-12-29-rotation-done-redaction.md`.

This stops a dead value spreading; the rotation is what ended the exposure. Git history still holds the old value. `CONTRACTS.md` is
served as a site file, so the deployed app may show the old copy until its next deploy (read from config, not fetched).

Done condition, measured: both relay-secret entries read `at most 0 occurrence(s)`; `CONTRACTS.md` compares equal to the relay's; the
commit hook passed smoke, units and lint. Commit: `409f0fe4`. Session commits are now `Claude <noreply@anthropic.com>` (owner, 2026-12-29).

