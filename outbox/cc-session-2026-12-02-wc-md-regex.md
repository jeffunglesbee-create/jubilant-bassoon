# Session 2026-12-02 (ET): the World Cup line on Scout's Pick, a regex changed inside a move

**Task:** the owner's "fix the MD regex", the open item left by this session's verification of the `b072af9` handoff.

## What was wrong
`b072af9` (the Newspaper-to-Journal and FIELD Desk change) moved Scout's Pick to the lead card of `renderFieldDesk` and, inside the moved block, changed the "Advancement on the line" test from `/MD[23]/` to `/MD[23] /` (a trailing space). The handoff did not mention it. The client's own World Cup league strings end at the token: all 23 `league:"..."` literals in `src/legacy/field.js` that carry an MD token read `FIFA World Cup 2026 — Group X · MD3`. The changed regex matched **0 of 23**, so the line could never appear for any of them. (An earlier note in this repository's HANDOFF called this "a league string ending in `MD3` would lose" the line and "dormant"; the measurement is stronger: it was every string the client holds. It is still dormant outside a World Cup.) The three other uses of the token in the client (`/MD3/`, `/MD2/`, `/MD[23]/` in the rank and stakes code) were not touched.

## What was changed (one commit)
- `src/legacy/field.js` (and `index.html` by sync): the regex is `/MD[23]/` again, as before `b072af9`. `SW_VERSION` 2026-12-02d -> 2026-12-02e.
- `scripts/check-scouts-pick-wc-line.mjs`: the regex literal is extracted from `field.js` (exactly one match before any case runs) and evaluated against every real `league:"..."` literal with an MD token (counted and printed: 23) and six designed cases whose answers were worked out by hand (an MD3 and an MD2 string, a token with text after it, MD1, a string with no matchday token, a non-World-Cup league). **Red against `b072af9`'s regex: 4 of 7** (the 23 real strings rejected, the MD3 and MD2 designed cases rejected). Green after.
- `scripts/mutate-scouts-pick-wc-line.mjs`: 4 mutations, each anchor unique, each caught by its intended assertion: W1 the trailing space back (`b072af9`'s state), W2 only `/MD3/`, W3 anchored at the end, W4 accepts any league.
- `.github/workflows/deploy-gate.yml`: both scripts run in a step beside the ambient-panel check.

## Verified, and what is not
- **Verified:** the check is red on the regression and green on the fix; all four mutations are caught; the local gate (smoke 1123/0, field_unit 103/0, field_smoke `Failures: 0`, `check:html-block`) passes; the Deploy gate result is recorded in the HANDOFF entry.
- **Not verified:** what string the live relay serves for a future World Cup. The 23 strings are the client's own hardcoded fixture data, which also carry no MD2 string, so the MD2 case is a designed one. Which games the Scout's Pick lead card shows on a World Cup day (`isWCGame`, `buildSlateScoutsPick`) is outside this change.

## Still open from the `b072af9` handoff
None of its three commits bumped `SW_VERSION` or had a session doc (recorded in `outbox/cc-session-2026-12-02-ambient-first-render.md`); the NBA live-card duplication and inline THREAD box are unbuilt.
