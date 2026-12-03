# Session 2026-12-02 (ET): the V2 poll's date, and the verification of the UI-fixes handoff

**Task:** the owner pasted a handoff for four commits (`064e2fc`, `eed8bf8`, `821eab4`, `2adc6af`, SW 2026-12-02a, deploy gate runs 47002882863, 47004590233, 47010547139) and then said "go" to a fix this session proposed after verifying it. This is the Rule 67 record.

## HEAD progression
`2adc6af` (the handoff's head) -> bot and other-session commits (`5c06669`, then `5c1e83b perf(boot)`, which landed while this session was working and rebased in without a conflict) -> **`2e8d8ce`** `fix(calendar): the V2 poll asks for the slate day from the clock, and utcDate is the UTC date again` (Deploy gate run **47013206107**, success, including its new step 23 and "Confirm — assert the LIVE site actually serves this deploy").

## Smoke
Start (origin/main `5c06669`, this session's clone): smoke 1123 passed, 0 failed; field_unit 103/0; field_smoke `Failures: 0` (it prints to `/tmp/field_smoke.log`, not the terminal); `check:html-block` pass. End (rebased tree, `2e8d8ce`): smoke 1123/0, field_unit 103/0, `check-field-dates-to-query` 17/17. `SW_VERSION` 2026-12-02a -> **2026-12-02b** in `index.html`, `src/legacy/field.js` and `sw.js`.

## The handoff's claims, checked (Rule 72)
- **Held:** the four commits exist and touch the files it names; the three Deploy gate runs are `success` on `eed8bf8`, `821eab4`, `2adc6af`; smoke, units, field_smoke and the html-block check reproduce; `#otw-banner`, the `homeFirst` score order in `buildCardTimeDisplay`, `PL_FINAL_DAY_DATE`, `isSoccerSportLabel`, the chip widths and the `fieldDatesToQuery` change are at origin/main as described.
- **Not held, `821eab4`:** it made `fieldDatesToQuery` read `TODAY_ISO` and return the ET date as `utcDate`. Run with the real functions under a fake clock: (a) a tab loaded 15:00 ET Dec 2 still polled Dec 2 at 11:00 ET Dec 3, because `TODAY_ISO` is assigned once at load; (b) `fetchV2AllScores` compares a final game's UTC start date to `utcDate`, so an 8pm ET game (UTC date Dec 3) that went final at 22:30 ET was dropped until midnight ET (the same in EDT). Smoke A580/A581 only check that `fieldNowET` is called, so nothing was red.
- **Process gaps in the four commits, not fixable in history:** none bumped `SW_VERSION` (the deploy gate's A190 auto-fix, `122fd1f`, synced it once; after `821eab4` and `2adc6af` it stayed 2026-12-02a); `eed8bf8` bundles seven changes and `2adc6af` six (one concern per commit); no session doc or HANDOFF entry existed for any of them.
- **Not checked:** the live visuals (this sandbox cannot reach workers.dev) and the screenshot probe against the new head; the open NBA THREAD-box consolidation is unbuilt.

## What was built (one fix commit, `2e8d8ce`)
- `src/legacy/field.js` (and `index.html` by sync): `fieldDatesToQuery` takes the slate day from `fieldTodayIso(new Date())` on every call and returns the real UTC date as `utcDate`. Single-day mode (one date, no tomorrow) is kept as `821eab4` intended; `fieldNowET` is still called.
- `scripts/check-field-dates-to-query.mjs`: 17 assertions at 9 distinct fake clock instants (EST and EDT), the functions and the guard's three source lines extracted from `field.js` (exactly-one-match before any case; the guard is captured by shape so an edit to its condition goes red on an assertion). Red against `821eab4`'s code: 5 of 17 (the long tab, `utcDate` twice, the guard twice). Green after the fix.
- `scripts/mutate-field-dates-to-query.mjs`: 6 mutations, each anchor unique and the replacement confirmed in `index.html`, each caught by its intended assertion: D1 slate day from `TODAY_ISO` again, D2 `utcDate` the ET date again, D3 the ET calendar date as the slate day, D4 tomorrow added back, D5 the guard dropped, D6 the guard narrowed to the slate day. The first run of the harness found a defect in the check itself (D5 and D6 stopped it at extraction, not on an assertion); fixed before the push, same commit.
- `.github/workflows/deploy-gate.yml`: both scripts run in a step beside the v2-section check.

## Verified end to end versus staged
- **Verified:** the check is red on the regression and green on the fix; all six mutations are caught; the Deploy gate ran the new step on a runner and deployed; the deploy's own "assert the LIVE site actually serves this deploy" step passed.
- **STAGED, not seen live:** that a real tab left open across 04:00 ET now follows the day, and that a real evening final is no longer dropped. Blocked by: no probe that holds a browser tab across 04:00 ET, and this sandbox cannot reach the live site. Unblocked when: the field-laboratory `client-sections-probe` is run at 05:00Z and 17:00Z on the live URL (the CC-CMD's done condition 4). Verify: that manifest shows cards for every sport that has games on the slate day.
- `Smoke Test + Live Verify` #3007 and `Desktop Safari Viewport Audit` #830 were still running when this record was written; their result is not asserted here.

## Carry-forwards (also in the CC-CMD)
`docs/CC-CMD-2026-10-24-slate-day-has-three-owners.md`, TASK 1: `TODAY_ISO` is still assigned once at load; the midnight watcher still keys on the local date and rebuilds against the old `TODAY_ISO`; `injectV2SportSection` still has no day filter. The first bullet of TASK 1 (the poll asks for the slate day) is done here. The AFL source comment still says it relies on the "after 4pm ET add tomorrow" step that `821eab4` removed; AFL is off-season, so it is named here and not changed.
