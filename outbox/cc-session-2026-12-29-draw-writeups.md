# Session 2026-12-29 (ET) — write-ups no longer name a winner on a level score

Owner, 2026-12-30 UTC: "All please", to the offer "change the app so a drawn match is no longer written up as a home win" (157 stored night write-ups had been counted doing so).

## Three causes, all in `src/legacy/field.js`
1. The two night prompts and the recap capsule prompt named the home side when the score was level.
2. The fixed-text recap, the Night Owl card and the Last Night bar took `computeGameNarrative`'s `leaderName` as the winner. For soccer that is always the home
   side, so an away win was printed as a home win too ("Arsenal defeated Chelsea 0–2" for MLS, La Liga, Bundesliga, EFL Championship labels).
3. The score story told the night prompt "wire-to-wire" about a drawn match (home led 2–0, ended 2–2).

## What changed
One function, `finalResult` (in `field_utils.js`, copied into `field.js` per smoke A191), used by every write-up above and by "Since you were last here".
A level score now reads "X and Y finished level, 1–1.", and the prompts are told neither side won. Home wins and non-soccer results read as before.
Baseball level scores keep their own branch (it names the home side), since a baseball game cannot end level and such a score is a stale one.

## Verified
- `scripts/check-draw-writeups.mjs --mutate`: 20 of 20 pass, 9 of 9 mutations caught; on the old source 4 of 20 pass. Added to `deploy-gate.yml`.
- `smoke.js` 1371 of 1371, `field_unit.js` 146 of 146, `field_smoke.js` green. `SW_VERSION` 2026-12-29b.
- After the push: deploy gate run 52664721567 passed, including its assertion that the live site serves `SW_VERSION` 2026-12-29b; Smoke Test + Live Verify run
  52664721588 passed (02:52Z, 2026-12-30).
- Not verified here: a served page showing a real drawn match after the deploy.

## Not changed
The 157 stored night write-ups (not approved).
