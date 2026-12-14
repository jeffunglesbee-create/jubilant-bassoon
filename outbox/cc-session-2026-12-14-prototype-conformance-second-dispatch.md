# CC session 2026-12-14 (ET), second dispatch: the Task 2 follow-up is deployed and the live re-probe reads focus kept on the opener

Supersedes the status "follow-up committed, not deployed" in `outbox/cc-session-2026-12-14-prototype-conformance-deploy.md`. CC-CMD: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, Task 2. Owner approval: "Go" (Mon 2026-12-14 12:19 ET), the answer to my last report's line "Say "go" and I dispatch deploy-gate for `0221b33`, compare the hashes and run the four probes live, about 15 minutes." Tasks 1, 3 and 4 are not approved and were not started. No `prototype.html` change in this stretch: its last commit is `0221b33`.

## 1. Result

- **Deployed.** `deploy-gate.yml` run `49346486595` (`workflow_dispatch` on `4b03679`, created 12:20:48 ET, success at 12:23:58 ET, 3 min 10 s, all 34 named steps success) published `0221b33`. The live `/prototype` hash equals the repo file's and the tested candidate's: `6547c71567d2a8110386563b6a5b215bc5d8eaa3790670a911dc1bedcaa6e24f`, 151,111 bytes, read at 12:24:13 ET and again at 12:35:36 ET. `SW_VERSION` stayed `2026-12-14c`, so the gate's sync step committed nothing; the live `/sw.js` equals the repo's.
- **Live focus, Chrome 158, both viewports.** The committed `probe-current` script, run unchanged against the live page at 12:31:42 ET, reads `focus.keyboardOpen.afterEscape`, `focus.mouseOpen.afterEscape` and `focus.closeButton.afterClick` as `BUTTON "LIVE↗"`. The focus probe reads 6 of 6 gating paths and 11 of 11 additional paths in each of three runs. The rebuild probe reads 12 of 12 measured trials with focus kept, and the pill kept focus through the 20 s slate poll's `renderAll()`. Escape with the portal closed leaves focus on the control, 4 of 4. Before the follow-up the live page read 10 of 10 openers on `BODY` after a render of their surface, and Escape with the portal closed dropped a focused pill to `BODY` in 2 of 2 trials (first session doc, sections 5 and 7).
- **Done condition (CC-CMD section 10).** Item 4 is met: run `49346486595`, hash above, after the last prototype commit `0221b33`. Item 1 is met for its Task 2 part (all three `focus.*` fields begin with `BUTTON`) and for `scrollW` equals `vw` at 390 (390 and 390). Its sticky bound belongs to Task 1 and waits for ruling R6: the capture records `stickyDesktop` and `mobile.sticky` and this doc does not evaluate them. Items 2, 3 and 5 belong to Tasks 4, 3 and 5.
- **Skips, with a measured cause.** 2 of the 14 rebuild trials and 4 of the 14 other-opener paths are Amnesty paths and did not run: today's slate had 0 finished games of 37 at 12:35:05 ET, and the page's own Amnesty text reads "No completed games on this date yet (pick yesterday in the date bar to browse full Amnesty Zone)." Section 5 measures the Amnesty paths on 2026-12-13 instead.

## 2. Timeline (ET; run times from GitHub, probe times are each capture's own start time)

| time | event |
|---|---|
| 12:19 | owner: "Go" |
| 12:19 to 12:20:47 | state re-verified after the 2 h pause: `main` had moved from `372be15` to `4b03679` in 5 commits (one documentation commit, `9df813b`, and four bot commits: three current-state updates and one probe result); the live file was still `886086d3…`; no deploy-gate run since 09:30:53; no deploy hold in the new commits' wording |
| 12:20:47 | `gh workflow run deploy-gate.yml --ref main`, once |
| 12:23:58 | run `49346486595` success |
| 12:24:13 | live `/prototype` hash equals the repo file's |
| 12:24:24 | rebuild probe, with a 26 s watch of the slate poll |
| 12:25:08 | Escape with the portal closed |
| 12:25:21 | other-opener probe |
| 12:26:19, 12:27:01, 12:27:43 | focus probe, three runs |
| 12:29:29, 12:29:51 | date-switched Amnesty probe: the pre-follow-up file, then the live page |
| 12:31:42 | the committed `probe-current` script on the live page |
| 12:35:05 | today's slate: finished games and Amnesty openers |
| 12:35:36 | live hash and live `/sw.js` read again, both equal to the repo |

## 3. The deploy

- The run's named steps are identical, name for name, to the first run's (`49309778645`): 34 named steps each, 36 entries in the API list when the runner's Set up job and Complete job are counted. Steps read: [3] Sync SW_VERSION to deploy date, [7] Absence-collapse ratchet (Rule 99), [8] the provider guard, [15] Every recent session doc is named in HANDOFF, [28] Chrome inventory (unslop-ui checklist, ratcheted), [33] Deploy to Cloudflare Workers, [34] Confirm — assert the LIVE site actually serves this deploy. All success.
- Files the gate watches that changed since the first run's dispatch base `4f0b146`: `0221b33` (`prototype.html`) and the first run's own sync commit `4d9b0a1` (09:32:11). `prototype.html` is not a push trigger path, so only a dispatch publishes it. No other deploy-gate run exists after `49346486595`, so the hash reads at 12:24:13 and 12:35:36 bracket every probe below.

## 4. Live probes (Chrome 158.0.8127.107, 1280x900 and 390x844; a local Tailwind stand-in for the CDN this sandbox cannot reach; the app's writes aborted)

| probe | at (ET) | result | coverage |
|---|---|---|---|
| `probe-current` (committed script) | 12:31:42 | `focus` fields all `BUTTON "LIVE↗"` (keyboard open, mouse open, close button); `activeWhileOpen` `BUTTON#closePortalBtn`; `mobile.scrollW` 390, `vw` 390 | 3 focus paths at 1280x900; `scrollW` once at 390x844 |
| focus probe, 3 runs | 12:26:19, 12:27:01, 12:27:43 | gating 6 of 6 in every run; additional 11 of 11 in every run; an opener whose card is no longer rendered leaves focus on `BODY`, by design, no fallback | 3 runs x 2 viewports; the page-served bytes were `6547c715…`, 151,111 in all 6 loads |
| rebuild probe | 12:24:24 | 12 of 12 measured trials kept focus. 10 of them replaced the focused node (card pill after `renderCards` and after `renderAll`, detail button, Picks button, card header, at both viewports); the OTW banner button is not replaced by `renderOTW` (2 trials) | 14 possible, 12 measured, 2 skipped (Amnesty) |
| slate poll watch (desktop) | 12:24:24 | pill `pill:espn:401922235` focused at page age 8,982 ms; the poll's `renderAll()` ran at 21,190 ms and `renderCards()` at 21,191 ms; the pill held focus when the 26,000 ms watch ended; `focusLostAtPageAgeMs` null | 1 poll render in the window; mobile not watched |
| Escape, portal closed | 12:25:08 | focus stayed on the control: 4 of 4 | 4 trials: the pill and the search box at each viewport |
| other openers | 12:25:21 | 10 of 10 measured paths return focus to the opener (Picks, Picks after `renderAll`, OTW banner, OTW banner after `renderAll`, card pill after `renderAll`, at both viewports); failing none | 10 measured, 4 skipped (Amnesty open, Amnesty open after `renderAll`, at both viewports); the bracket team chip is not measured |
| Amnesty, date-switched, live page | 12:29:51 | focus ended on the Amnesty opener in 8 of 8 | 4 trials x 2 viewports, page switched to 2026-12-13 |
| Amnesty, date-switched, pre-follow-up file | 12:29:29 | focus ended on the Amnesty opener in 4 of 8: `rebuildWhileFocused` and `rebuildAfterClose` ended on `BODY` at both viewports | same 8 trials, the file `886086d3…` served at the live URL through a route |
| today's slate | 12:35:05 | 0 finished games of 37 on 2026-12-14; 0 Amnesty openers after switching to the Journal tab (waited up to 10 s) | 1 page load at 1280x900 |

Page errors 0 in every capture. Console errors: 1 per viewport in each focus run ("Failed to load resource: the server responded with a status of 404 ()"), 2 per viewport in the rebuild run (not itemised in that capture). The resource is not identified and the errors are not part of Task 2. The rebuild and other-opener probes each aborted `POST /user/event` (once per viewport); the other captures aborted nothing.

## 5. The Amnesty paths

The Amnesty opener renders only for a date with finished games. The standard probes found none on today's slate, so their Amnesty trials were skipped, not passed. The supplementary probe (`...-amnesty-date-script.txt`) switches the page to 2026-12-13 through `window.setSlateDate`, the call the date bar makes, then measures four trials per viewport on the first Amnesty button: `rebuildWhileFocused` (one `renderJournalAmnesty()` while the button holds focus), `keyboardOpenThenEscape`, `renderAllWhileOpen` (a `renderAll()` while the portal is open) and `rebuildAfterClose`. The page held 78 finished games and 12 Amnesty buttons at both viewports.

- Live: 8 of 8 trials end with focus on the Amnesty opener (`amnesty:espn:401873119`); the two rebuild trials replaced the node and focus followed it.
- The probe can fail: the pre-follow-up file reads 4 of 8 on the same trials, with both rebuild trial types on `BODY` at both viewports.
- A different page state: the 20 s poll does not run for a date other than today, so this supplements the standard probes and does not replace them. The live capture does not carry the page-served hash; the live page's identity rests on the reads at 12:24:13 and 12:35:36.

## 6. Coverage (Rule 91) and what was not measured

- Probes run: rebuild 12 of 14 trials, other openers 10 of 14 paths, focus 6 of 6 gating and 11 of 11 additional in three runs, Escape 4 of 4, Amnesty (date-switched) 8 of 8, `probe-current` focus 3 of 3. Viewports: 1280x900 and 390x844 only.
- Not measured: Safari, Firefox and any real device; the bracket team chip; the other controls inside the card grid (Watch links, "Show all"), which lose focus on a re-render by code reading and are not part of Task 2; mutation on the mobile viewport; Amnesty in the standard page state (today's date with at least one finished game); the NFL section on the live page; the poll watch on mobile; the 404 behind the console error.
- To measure the Amnesty paths in the standard state once a finished game is on the slate (Rule 74): run the committed `probe-other-openers-script.txt` and `rebuild-probe-script.txt` renamed `.cjs` in the environment of section 8 of the first session doc; expect other openers 14 paths measured, none failing, none skipped, and the rebuild probe 14 of 14 measured with focus kept.

## 7. Not touched

Tasks 1, 3 and 4; `scripts/render-check.mjs` and `scripts/brief-phase-live-check.mjs` (no tolerance, retry, verdict or attribution change); the relay; the two laboratory weather CC-CMDs; owner rulings R1 to R8 stay open. No fallback was added to the product.

## 8. Evidence

All under `outbox/`, prefix `prototype-conformance-2026-12-13-task2-second-dispatch-`: `focus-run1.json`, `focus-run2.json`, `focus-run3.json`, `rebuild.json`, `escape-closed.json`, `other-openers.json`, `probe-current.json`, `amnesty-date-live.json`, `amnesty-date-before-followup-file.json`, `amnesty-date-script.txt`, `today-slate.json`, `today-slate-script.txt`. The four probes that ran against the live page are byte-identical to their committed copies (`cmp`, 4 of 4): `...-task2-probe-focus-script.txt`, `...-task2-rebuild-probe-script.txt`, `...-task2-escape-closed-script.txt`, `...-task2-probe-other-openers-script.txt`; `probe-current` was run from `prototype-conformance-2026-12-13-probe-current-script.txt`. Every capture carries its own coverage line.
