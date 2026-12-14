# CC session 2026-12-14 (ET): prototype conformance, Task 2 deployed and re-probed live; the live probe found focus lost at the next re-render; follow-up committed, not deployed

CC-CMD: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, Task 2 (spec row 29, defect D10), done condition items 1 and 4. Owner words: "go" at 18:00 ET on 2026-12-13 (Task 2 only); "Go" at 07:34 ET on 2026-12-14 answering "say 'go' and I dispatch the deploy, compare hashes and run both probes live"; "Index it for them (Recommended)" when asked how to clear the one remaining hold (the question was put at 07:36 ET and answered at about 09:27 ET). Branch `main`, no PR. Previous record: `outbox/cc-session-2026-12-13-prototype-conformance.md`.

## 1. Result

- **Deployed.** `deploy-gate.yml` run `49309778645` (workflow_dispatch on `4f0b146`, created 09:30:53 ET, finished 09:34:12 ET) passed 34 of 34 steps. The live `/prototype` is sha256 `886086d3f412f2c66adb88629f5e1272e4d8a4810ad13b0405f3eb279f820845`, 150,169 bytes, equal to the repo file at that commit (read 09:34:30 ET). Four `prototype.html` commits shipped: `33e78ce` and `b937993` (the NFL playoff-projections session's) and `544782c` and `54b0ab9` (Task 2).
- **The live re-probe did not meet done condition item 1 reliably.** The gating focus paths read 4 of 6, then 6 of 6, then 6 of 6 on the live page (09:34:58, 09:37:30 and 09:38:13 ET); the same bytes served from a local file read 5 of 6 (09:38:56). The other 11 additional paths read 11 of 11 every time, and the 14 other-opener paths read 14 of 14.
- **Cause (section 5).** `closePortal` restores focus once. Any later render of the surface the opener sits in replaces the node and focus falls to `BODY`. Live, one atomic evaluate per trial: 10 of 10 trials ended on `BODY` (card pill after `renderCards()` and after `renderAll()`, detail button, Amnesty button, Picks button, at 1280x900 and 390x844); the 4 control trials kept focus; a focused pill lost focus at the first sample after the 20 s poll's `renderAll()`.
- **Follow-up committed and pushed, NOT deployed:** `0221b33`, `prototype.html` only, 14 lines added, none removed (section 6). On a scratch copy it reads 14 of 14 on the same trials, mutation 7 of 7 runs as expected, focus probe 6 of 6 and 11 of 11, other openers 14 of 14, 36 of 36 close paths on the opener. It waits for the owner's word (section 8).
- **Done condition now:** item 1 is not met on the live build (the follow-up is not live). Item 4 held at 09:34:30 ET, when the last prototype commit was `54b0ab9`; with `0221b33` it is open again until the second dispatch (live `886086d3…`, repo `6547c715…`, read 10:07 ET).

## 2. Timeline (ET)

| time | event |
|---|---|
| 07:34 | owner: "Go" |
| 07:36 | question to the owner on the HANDOFF-index hold (`check-session-docs-indexed` failed on another session's doc) |
| about 09:27 | owner: "Index it for them (Recommended)"; holds re-verified 09:27 to 09:28 (the relay routes answered 200; no HANDOFF entry for the NFL session's doc on main or on any remote branch) |
| 09:30 | `4f0b146` pushed: HANDOFF entry naming the NFL session's doc; `check-session-docs-indexed`, `check-doc-citations` (budget 26) and the NO-BDL-A guard passed |
| 09:30:53 | `gh workflow run deploy-gate.yml --ref main` (run `49309778645`) |
| 09:32:11 | the gate's bot commit `4d9b0a1` (SW_VERSION sync, section 3) |
| 09:34:12 | run finished, success |
| 09:34:30 | live `/prototype` hash equals the repo file |
| 09:34:58 | focus probe, live, run 1: gating 4 of 6 |
| 09:36:32 | other-opener probe, live: 14 of 14 |
| 09:37:30, 09:38:13 | focus probe, live, runs 2 and 3: gating 6 of 6 each |
| 09:38:56 | focus probe, the same bytes through a route: gating 5 of 6 |
| 09:41 | 36-path diagnostic, live: 32 on the opener, 4 elsewhere |
| 09:44 to 09:46 | `renderCards()` caller records, live (section 5.2) |
| 09:50:45 | deterministic rebuild probe, live, with the 26 s poll run (section 5.3) |
| 09:53:39 to 09:55:56 | candidate probe, then the mutation run |
| 09:56 to 09:59 | regression probes on the candidate |
| 10:00:55 | `0221b33` committed (pre-commit: smoke, units, lint passed) |
| 10:01:54 | `0221b33` pushed (pre-push: ratchet, NO-BDL-A guard, doc citations passed) |
| 10:04 | Escape-while-closed side-effect probe (section 5.4) |

## 3. The deploy

- Run `49309778645`, all 34 steps success, including [7] the Rule 99 ratchet, [8] the NO-BDL-A guard, [15] "Every recent session doc is named in HANDOFF", [33] "Deploy to Cloudflare Workers" and [34] "Confirm — assert the LIVE site actually serves this deploy".
- The gate's step 3 committed `4d9b0a1` (author "Deploy-Gate", 09:32:11 ET), which changes `SW_VERSION` in `index.html`, `src/legacy/field.js` and `sw.js` from `2026-12-13c` to `2026-12-14c` (1 line each). The live `/sw.js` reads `2026-12-14c` and so does the repo (read 10:07 ET). That commit carries the skip directive, so no second run started.
- **Correction to my own entries.** The HANDOFF entries `4f0b146` and earlier said `SW_VERSION` unchanged. That described the commits; the deploy changed the value. The HANDOFF entry that carries this doc says so.
- Not mine and not read: the relay's separate `verify` job on its run `49183905891` is red at step 16 (archived-game dates), unchanged since 2026-12-13.

## 4. The live re-probe (Chrome 158.0.8127.107 via Playwright 1.66.0; viewports 1280x900 and 390x844)

Every run's page-served bytes were `886086d3…`, 150,169 bytes, at both viewports (read by the page's own fetch of its URL).

| run | at (ET) | source | gating focus paths | additional paths | other openers |
|---|---|---|---|---|---|
| focus 1 | 09:34:58 | live | **4 of 6** (desktop `keyboardOpen` and `mouseOpen` ended on `BODY`) | 11 of 11 | |
| other openers | 09:36:32 | live | | | 14 of 14 (0 failing, 0 skipped) |
| focus 2 | 09:37:30 | live | 6 of 6 | 11 of 11 | |
| focus 3 | 09:38:13 | live | 6 of 6 | 11 of 11 | |
| focus, same bytes | 09:38:56 | local file served at the live URL | **5 of 6** (mobile `keyboardOpen` ended on `BODY`) | 11 of 11 | |

Also recorded in every focus run: an opener whose card is no longer rendered leaves focus on `BODY` (by design, no fallback), 2 of 2 viewports. The bracket team chip is not measured.

## 5. Diagnosis (Rule 77: investigated before explaining)

### 5.1 The 36-path diagnostic, live (09:41 ET)
Six fresh page loads per viewport, three paths each (`keyboardOpen`, `mouseOpen`, `closeButton`), focus sampled at 0, 50, 150, 300 and 600 ms after the close, every `renderCards()` call and every grid mutation timed. 36 paths opened, 0 not opened. **32 ended on the opener, 4 on `BODY`.** In all 36 the first sample after the close read the opener: the restore worked every time. The 4 failures (desktop round 1 `keyboardOpen`, mobile round 1 `keyboardOpen`, mobile round 4 `closeButton`, mobile round 6 `keyboardOpen`) saw 7, 7, 15 and 6 `renderCards()` calls in the 600 ms after the close, at page ages 4.1, 4.1, 8.6 and 4.2 s; a later call replaced the focused node. The 32 others saw exactly one call, the render that `closePortal` itself runs. All 36 paths started 3.8 to 9.0 s after page load, inside or just after the load-time cascade, so the 4-of-36 rate describes that window and not later use.

### 5.2 Who calls `renderCards()` after load (live, 09:44 to 09:46 ET, GET only)
Two loads watched for 16 s: 11 calls each, between 1.6 and 4.5 s (load 1) and 2.1 and 3.9 s (load 2) of page age; one from `renderAll`, ten from `hydrateCardTelemetry`. One load watched for 48 s: 13 calls: 11 between 2.1 and 6.2 s, then one at 21.2 s and one at 41.4 s (both from `renderAll`, the 20 s poll). Source: `hydrateCardTelemetry(games)` fetches up to 8 games' ESPN summaries through the relay and calls `renderCards()` when any returned a win-probability triple; `renderCards()` ends by calling `hydrateCardTelemetry(filtered)` again. The loop ends when no candidate is left. The poll is `setInterval(() => { if (!document.hidden && state.date === getTodayET()) fetchLiveSlate(); }, 20000)`, and a finished slate read calls `renderAll()`.
`renderCards()` already keeps focus for the card header: it reads `document.activeElement?.dataset?.cardId` first and focuses the rebuilt `[data-card-id]` afterwards. Nothing did that for the opener buttons, which carry `data-portal-opener`, not `data-card-id`.

### 5.3 The deterministic measurement, live (09:50:45 ET; `probe-task2-rebuild.cjs`)
After the load-time cascade settled (no render call for 2.5 s), one synchronous `page.evaluate` per trial: focus the control, call the surface's own render function once, read what holds focus. No timer can run in between and nothing is retried.

| trial (render function called) | 1280x900 | 390x844 |
|---|---|---|
| card pill (`renderCards`) | `BODY` | `BODY` |
| card pill (`renderAll`, what the poll calls) | `BODY` | `BODY` |
| detail button in an expanded card (`renderCards`) | `BODY` | `BODY` |
| Amnesty button (`renderJournalAmnesty`) | `BODY` | `BODY` |
| Picks "Portal" button (`renderPicksSurface`) | `BODY` | `BODY` |
| control: card header `[data-card-id]` (`renderCards`) | kept | kept |
| control: banner button `#otwPortalBtn` (`renderOTW`) | kept (node not replaced) | kept (node not replaced) |

**Coverage: 14 of 14 trials measured, 0 skipped; 10 lost focus, 4 kept it.** The old node was detached by the render in 12 of 14 (all but the banner button). Poll exposure (desktop, one run): a pill focused at page age 11.7 s; `renderAll()` ran at 21,443 ms; the first sample after it (21,470 ms) read `BODY`; focus was not on the pill when the 26 s watch ended. The sampler's resolution is 50 ms, so the loss happened within 27 ms of the call, not at a known instant.

### 5.4 A side effect of the same cause (live and candidate, 10:04 ET; `probe-task2-escape-closed.cjs`)
`document.addEventListener('keydown', …)` calls `closePortal()` on every Escape, portal open or not, and `closePortal()` calls `renderCards()`. With the portal closed and a pill focused, one real Escape press: live, focus went to `BODY` in 2 of 2 viewports; the candidate keeps it in 2 of 2. Control (the search box, 2 of 2 viewports): stays focused on both builds.

## 6. The follow-up, `0221b33`

`prototype.html`, 14 lines added, 0 removed. A helper pair, `portalOpenerFocusKey()` (reads `document.activeElement?.dataset?.portalOpener`) and `restorePortalOpenerFocus(key)` (focuses the rebuilt `[data-portal-opener="<key>"]` with `preventScroll`), called by the three renders that hold keyed openers: `renderCards` (next to its existing `data-card-id` restore), `renderPicksSurface` and `renderJournalAmnesty`. `closePortal`, `openStoryPortal` and what each render rebuilds are unchanged. Rule 13 review: the three renderers have 20 call sites (their definitions excluded), none edited. While the portal is open focus sits in the dialog, which has no `data-portal-opener`, so no render takes focus from it.

**Why I committed it without a fresh word.** The Task 2 approval and the CC-CMD's own artifact (`focus.*` begins with `BUTTON` on the live build) cover making the fix hold; the CC-CMD's method was "focus the rebuilt control for that id", and this applies it to later re-renders. The deploy stays gated: `prototype.html` is not a deploy trigger path, and only a manual dispatch publishes it. `git revert 0221b33` undoes it in one step. This is my call under the Task 2 approval, and the owner can reverse it.

**Not covered, pre-existing, not part of Task 2:** the other controls inside the grid (the Watch links, the "Show all" button) are replaced by the same render, so by code reading they lose focus at a re-render as they did before; I did not measure them. Only the keyed Story Portal openers are covered.

## 7. What the follow-up was tested with (scratch copy served at the live URL through a route; the repo file is byte-identical to it, sha256 `6547c71567d2a8110386563b6a5b215bc5d8eaa3790670a911dc1bedcaa6e24f`)

| check | live before | candidate |
|---|---|---|
| deterministic rebuild trials (14) | 4 kept, 10 lost | **14 kept** |
| poll exposure, desktop, 26 s | focus lost 27 ms after the poll render | `renderAll()` at 20,493 ms, focus still on the pill at 26 s |
| mutation (Rule 90), 1280x900, 7 trials per run | | **7 of 7 runs as expected**: the unmutated control lost nothing; each of six mutants lost exactly the trials its removed part covers; every anchor asserted unique and applied before the run |
| focus probe, gating | 4, 6, 6 of 6 | 6 of 6 |
| focus probe, additional | 11 of 11 | 11 of 11 |
| other openers | 14 of 14 | 14 of 14 |
| 36 close paths, final focus | 32 on the opener | 36 on the opener (a race, so this is corroboration; section 5.3 is the proof) |
| Escape with the portal closed, pill focused | `BODY` 2 of 2 | opener 2 of 2 |

The mutants: M1 `renderCards` restore removed (3 trials lost), M2 Picks restore removed (1), M3 Amnesty restore removed (1), M4 key capture returns null (5), M5 selector misspelled (5), M6 the focus call removed (5). Mutation ran on the desktop viewport only.

## 8. STAGED: the second dispatch (Rule 74)

- **What is staged:** `prototype.html` at `0221b33` on `main`, not served. The live file is `886086d3…`.
- **What blocks it:** the owner's word. `gh workflow run deploy-gate.yml --ref main` deploys main HEAD, so read `git log --format=%h 4f0b146..origin/main -- prototype.html index.html sw.js field_utils.js wrangler.jsonc` first. At 10:07 ET (read from the clock) the commits after `4f0b146` that touch those five files are `4d9b0a1` (the gate's SW_VERSION sync) and `0221b33`; anything else needs a look before the dispatch.
- **Verify, from a directory holding the committed scripts renamed `.cjs` (`probe-focus-script.txt` is `probe-task2-focus.cjs`, `probe-other-openers-script.txt` is `probe-task2-other-openers.cjs`, `rebuild-probe-script.txt` is `probe-task2-rebuild.cjs`, `escape-closed-script.txt` is `probe-task2-escape-closed.cjs`), with the environment of section 5 of `outbox/cc-session-2026-12-13-prototype-conformance.md` and `HTML_FILE` unset (= the live page):**
```
gh workflow run deploy-gate.yml --ref main            # then: gh run watch <id> --exit-status
curl -s https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype | sha256sum    # must equal: sha256sum prototype.html
POLL=1 node probe-task2-rebuild.cjs rebuild-live-after.json   # expect COVERAGE focusKept 14 of trialsMeasured 14, pollExposure.focusStillOnPillAtEnd true (and renderAllCalls non-empty; if empty, no poll tick fell in the window: run again)
node probe-task2-focus.cjs focus-live-after.json              # expect summary.gate "6 of 6", additional "11 of 11"; run it three times, all three must read 6 of 6
node probe-task2-other-openers.cjs other-live-after.json      # expect 14 paths, failing [], skipped []
node probe-task2-escape-closed.cjs escape-live-after.json     # expect focus stayed on the control in 4 of 4
```
- **Unblocked when:** the owner says go. The done condition then closes on those outputs plus the run id and the hash line.

## 9. Not measured

Safari, Firefox and any real device (every run is Chrome 158 on Linux). The bracket team chip. The NFL section as rendered on the live page. Mutation on the mobile viewport. The poll exposure ran once, on desktop. The live runs depend on whichever slate ESPN returned at that minute (80 cards rendered in every focus and rebuild run); a quiet slate changes how many renders the load-time cascade makes.

## 10. Not touched

The relay; `scripts/render-check.mjs`; `scripts/brief-phase-live-check.mjs`; the two laboratory weather CC-CMDs; `docs/CC-CMD-2026-11-10-live-chip-refused-payload.md`; Tasks 1, 3 and 4 and their rulings; another session's next-goal grader and ESPN reference-grade files; no probe tolerance, retry or verdict was changed to make a number pass. Branch `main` (`git branch --show-current`).

## 11. Evidence

All under `outbox/`, prefix `prototype-conformance-2026-12-13-task2-` (the CC-CMD's Task 2 family): `focus-live-after-run1.json`, `-run2.json`, `-run3.json`; `focus-live-bytes-local-run.json`; `other-live-after.json`; `diag-live-before-followup.json`; `render-callers-load.json`; `render-callers-48s.json`; `rebuild-live-before.json`; `rebuild-candidate.json`; `rebuild-mutation-result.json`; `focus-candidate.json`; `other-candidate.json`; `diag-candidate.json`; `escape-closed-live.json`; `escape-closed-candidate.json`. Scripts as `.txt`: `rebuild-probe-script`, `diag-focus-race-script`, `render-callers-script`, `rebuild-mutate-script`, `followup-apply-script`, `escape-closed-script`. The earlier scripts are from the 2026-12-13 record: `probe-focus-script`, `probe-other-openers-script`, `probe-cause-script`, `mutate-script`.
