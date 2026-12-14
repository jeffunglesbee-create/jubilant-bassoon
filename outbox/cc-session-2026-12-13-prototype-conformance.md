# CC session 2026-12-13 (ET): prototype conformance, Task 2 (focus returns to the control that opened the Story Portal)

CC-CMD: `docs/CC-CMD-2026-12-12-prototype-conformance.md`, Task 2 (spec row 29, defect D10). Owner word: "go" at 18:00 ET, approving the plan "one commit to `prototype.html`, a manual deploy-gate dispatch, a re-probe, about 20 minutes". Branch `main`, no PR.

## 1. Result

- **Code: done and pushed.** Two commits to `prototype.html` only: `544782c` (18:17 ET) and `54b0ab9` (18:39 ET). `index.html`, `sw.js` and `wrangler.jsonc` are untouched.
- **Measured, Chrome 158.0.8127.107, 1280x900 and 390x844.** The CC-CMD's three gating paths (`keyboardOpen`, `mouseOpen`, `closeButton`): 0 of 6 before, 6 of 6 after. The 11 additional paths: 4 before, 11 after. Seven other-opener paths at two viewports (14 paths): 8 of 14 before, 14 of 14 after. Five mutants, each removing one piece of the fix, each turn red exactly where expected.
- **Deploy: NOT done.** The live `/prototype` is still sha256 `964c4d703c636bc7ed6e506023ef130b647bbc6f2b031409814e2a8abd1395a3`, 142,692 bytes (commit `7bd5796`), read again at 18:44 ET. The plan's step 2 and 3 (dispatch, live re-probe) are STAGED, section 8. Two conditions hold the dispatch and neither is mine to clear: the relay's NFL routes answer 403, and `deploy-gate.yml` fails its HANDOFF-index step on another session's doc.
- **Scope note.** The approved plan said one commit. The second commit exists because a probe I wrote after reading the code showed the same defect on two more openers (section 4). It is one concern and reverts on its own.

## 2. HEAD progression

`b937993` (other session, 18:08) -> `544782c` (18:17) -> `28a37af` (bot, current-state, 18:29) -> `54b0ab9` (18:39) -> this docs commit.

Smoke: `node smoke.js index.html` read 1333 passed, 0 failed at 18:41 ET (index.html is not in either commit; the pre-commit hook ran smoke, units and lint on both and passed). CI on `544782c`: Smoke Test + Live Verify `49177852498` success, Desktop Chrome Viewport Audit `49177852401` success, Desktop Safari Viewport Audit `49177852524` success. CI on `54b0ab9`: see section 9. SW_VERSION: not changed by me (`sw.js` reads `2026-12-13c`); the deploy gate has its own sync step.

Before my commits, CI on the other session's `b937993` was red: `Smoke test (static)` step 13, the Rule 99 ratchet, "field-relay-nba flagged [|| ''] 57 > baseline 56", the new site being `const locksRaw = url.searchParams.get('locks') || ''` in the relay's `src/index.js` (run `49176863950`). The relay's `789497f` (18:19) removed it. I ran the gate's exact ratchet command against a fresh clone of relay main at 18:21 ET: exit 0, "ratchet OK".

## 3. The cause, measured (this corrects the CC-CMD's sentence)

The CC-CMD said `closePortal` calls `renderCards()` and then tests `document.contains(_portalTriggerEl)`. That is true, and it is the second rebuild. The first is `openStoryPortal`'s own `renderCards()` (it draws the highlight ring). The opener is already detached before the portal is on screen.

`probe-task2-cause` (Chrome, 1280x900; the pill focused and pressed with Enter):

| build | renderCards() calls between keypress and read | stored opener is a pill | stored opener `isConnected` | key | control with that key in the document |
|---|---|---|---|---|---|
| live page (`964c4d70`) | 1 | yes | false | not in this build | n/a |
| unmodified file (`c2daa520`, HEAD `b937993`) | 1 | yes | false | not in this build | n/a |
| commit `54b0ab9` file (`886086d3`) | 1 | yes | false | `pill:espn:401920352` | true |

Before the keypress the pill was focused and connected in all three. The fix does not keep the element; it keeps an identity and finds the rebuilt control.

## 4. What changed

`544782c` (+10, -5, 5 hunks; `outbox/prototype-conformance-2026-12-13-task2-fix-commit1.diff`):
- the card pill and the card's "Open Story Portal / WP Arc" button carry `data-portal-opener="pill:<game id>"` and `"detail:<game id>"`;
- `openStoryPortal` records `_portalOpenerKey` from the focused control's `data-portal-opener`, next to the existing `_portalTriggerEl`;
- `closePortal` focuses `document.querySelector('[data-portal-opener="<key>"]')` (key through `CSS.escape`), or, for an opener with no key, the stored element if it is still in the document.

`54b0ab9` (+3, -3, 3 hunks; `...-fix-commit2.diff`): the Picks "Portal" button (`picks:<id>`) and the Amnesty "Open Debrief & Odds Story" button (`amnesty:<id>`) get the same key, and `closePortal`'s comment is reworded. Reason, found by reading `fetchLiveSlate` and then measured: the slate poll calls `renderAll()` after every read (a timer runs it every 20 s while the page shows today), and `renderAll()` rebuilds the Picks and Journal surfaces. A Portal button there is a new element once a poll lands while the portal is open. At `544782c` the other-openers probe read 10 of 14, with the four failures exactly `amnestyOpenAfterRenderAll` and `picksOpenAfterRenderAll` at both viewports (focus fell to `BODY`). Real polls were seen: `cardPillAfterRenderAll` needed a second try at both viewports because one ran during the first.

Not changed: what `renderCards()` builds (two data attributes added), the OTW banner (its element persists; it read fine after `renderAll()`), the bracket team chips (`bracketTeamTodayChip`, not measured).

Callers, read from source at `54b0ab9` (Rules 13 and 24). `closePortal`: the backdrop's `onclick`, the close button's listener, and a document-level `keydown` listener that runs it on every Escape, portal open or not (`escapeWhileClosed` measures that nothing moves focus then). `openStoryPortal`: `renderPicksSurface`, `renderOTW`, `renderCards` (the pill and the detail button), `renderJournalAmnesty`, `bracketTeamTodayChip`. Frequency: `renderCards()` has 15 call sites (the 20 s poll through `renderAll()`, filters, search, density, card toggles); the fix adds none, and the lookup runs once per close.

## 5. Measurements

Probe scripts: `...-probe-focus-script.txt` (the CC-CMD's paths plus 8 more), `...-probe-other-openers-script.txt`, `...-probe-cause-script.txt`. Every run served the file under test at the live URL through a route (or the live page itself), aborted the app's own writes (`/user/event`, `/user/init`, `/push/subscribe`; the aborted list in each result is `POST /user/event` or empty, nothing reached production), used a normal Chrome user agent, and read 0 page errors. Console errors: 1 in the focus-probe runs, 6 in the other-openers runs (a 404 and blocked-host loads; identical on the live page, so not from either commit).

| build | focus probe, gating | focus probe, additional | other openers | other-openers failures |
|---|---|---|---|---|
| live page before deploy, `964c4d70`, 142,692 B | 0 of 6 | 4 of 11 | 8 of 14 | amnesty, picks and card pill after `renderAll()`, both viewports |
| unmodified file, `c2daa520`, 149,457 B | 0 of 6 | 4 of 11 | 8 of 14 | same six |
| `544782c`, `447850558e31`, 150,032 B | 6 of 6 | 11 of 11 | 10 of 14 | amnesty and picks after `renderAll()`, both viewports |
| `54b0ab9`, `886086d3f412`, 150,169 B | 6 of 6 | 11 of 11 | 14 of 14 | none |

Every returned focus on the two green builds is a BUTTON in the opener's own container whose `onclick` names the opener's game id (`gameIdOfActive == openerGameId`; third card, not the first; the detail button reads `Open Story Portal`).

When the opener's card is no longer rendered (a filter hides it while the portal is open), nothing can receive focus by key: `cardNotRendered` records `BODY` at both viewports. No fallback was added (owner: "no fallbacks, only fixes"). Escape with the portal closed does not move focus (`escapeWhileClosed`, 2 of 2).

Coverage (Rule 91): focus probe 19 paths over 2 viewports (6 gating, 11 additional, 2 recorded; 80 cards rendered at each viewport); other-openers probe 14 paths over 2 viewports, 0 skipped; not measured: the bracket team chip. Tailwind stand-in: `tailwindcss` 3.4.17 over `@tailwind base; @tailwind components; @tailwind utilities;`, `--content prototype.html`, output sha256 `3e405431d5b5769923bd7f907db5b46b1355c3eccae24aad1345ae3ee7a0b69e`, identical for all four prototype copies above. Layout is approximate; focus does not depend on it.

## 6. Mutation (Rule 90)

`...-mutate-script.txt` runs the unmutated file through both probes first (green: focus 6 of 6, other openers 14 of 14), then applies five mutants to scratch copies. For each it asserts that the anchor occurs exactly once, the mutant differs, the anchor is gone, and the mutant's inline script passes `node --check`; otherwise exit 2 with no verdict. Output: `...-mutation-output.txt`, `...-mutation-result.json`.

| mutant | removes | probe | result |
|---|---|---|---|
| M1 | the new `closePortal` block (the old one restored; the CC-CMD's own mutation) | focus | 0 of 6 gating |
| M2 | the pill's key | focus | 0 of 6 |
| M3 | the key capture in `openStoryPortal` | focus | 0 of 6 |
| M4 | the Amnesty key | other openers | 12 of 14; failing exactly `amnestyOpenAfterRenderAll` at both viewports |
| M5 | the Picks key | other openers | 12 of 14; failing exactly `picksOpenAfterRenderAll` at both viewports |

5 of 5 caught exactly where expected. (An earlier run of M1 to M3 against the first commit's file read 0 of 6 each; the harness was then extended for M4 and M5 and everything was re-run on the final file. The earlier outputs are not committed.)

## 7. Not measured

- Safari, Firefox, any real device. Chrome only. `openStoryPortal` reads `document.activeElement`. Browsers differ on whether a mouse click focuses a button; where it does not, a mouse or tap open captures `BODY` and no key, and focus stays on `BODY` as it did before the fix. A keyboard open focuses the button first. Neither statement is measured here. A WebKit run would follow the pattern of `desktop-safari-audit.yml` on a runner; it costs Actions minutes and waits for the owner's word.
- The bracket team chip as an opener.
- A deploy: every number above is from a local file served at the live URL or from the pre-deploy live page.

## 8. STAGED: the deploy and the live re-probe (Rule 74)

What is staged: `prototype.html` at `54b0ab9`, on `main`, not served. `gh workflow run deploy-gate.yml --ref main` deploys main HEAD, so it also publishes the other session's `33e78ce` and `b937993` (the NFL playoff odds in Projections, which fetch `/nfl/projections` and `/nfl/scenarios` from the relay). ATOMIC-A (Rule 70): a client change that depends on an undeployed relay change is not deployed. I did not dispatch.

What blocks it (read 18:34 to 18:41 ET):
1. **The relay routes answer 403** (`Path not allowed`) for `/nfl/projections` and `/nfl/scenarios?team=WSH`. The relay's "Deploy RELAY Worker" runs for `84d9091` (`49175711080`) and `29a23e4` (`49176864502`) both failed at step 57, "No new bare empty catch", before the deploy step (159). I reproduced the step against relay main `789497f` in a scratch clone: 113 against a baseline of 112, exit 1. The one new site is `} catch (_) {}` in `readNflR2OrGithub` (relay `src/index.js`), added by `84d9091`. The run for `789497f` (`49177986586`) failed at the same step at 18:46 ET (log line: "bare empty catches ROSE: 113 against a baseline of 112"). At 18:46:50 ET relay main's newest commit was a bot commit to an outbox log, `src` had not changed since `789497f`, and no relay deploy run was in flight. **Updated 18:59 ET:** ten seconds after that read, relay commit `97b7873` ("Log R2 read error instead of bare empty catch in /nfl/projections", `src/index.js` +1 −1, 18:47:00 ET) replaced that `catch (_) {}` with `catch (err) { console.error('[NFL-PROJ] R2 read failed:', file, err?.message || err); }`. Its deploy run `49180813980` started 18:47:04 ET and is in progress: step 29 has run since 18:49:35 ET, step 57 is pending, and both routes still answer 403 (read 18:59 ET). I ran step 57's command against relay `97b7873d` in the scratch clone: exit 0, `bare 112`, "bare holds at the baseline of 112". That predicts step 57 passes. The run's own step 57 and every step after it are unread, and the deploy is step 159. Evidence: `...-relay-gate-reproduction.txt` (addendum 18:59 ET). The relay is not mine; I changed nothing there.
2. **`deploy-gate.yml` step "Every recent session doc is named in HANDOFF"** (line 287) fails on `outbox/cc-session-2026-12-13-prototype-nfl-playoff-projections.md`, which no HANDOFF entry names. Only the deploy gate runs this check. Not mine to write, and I did not name it in my entry, because the check exists to make each session index its own doc.

**Updated 20:25 ET (the second and final check-in).** Blocker 1 cleared: both routes answer 200. Relay run `49183905891` (`fd8cfae`) deployed (deploy job success, step 159 "Deploy to Cloudflare Workers"; its separate `verify` job is red at step 16, a check named for archived-game dates, which I did not read further). The live responses carry every field the client reads: 268 of 268 assertions on 32 of 32 teams and the one scenarios response for WSH, and the assertion failed on all 3 mutants (script and output in `...-task2-relay-shape-assert-script.txt` and `...-task2-relay-ready-check.txt`). The gate's own ratchet and no-BDL commands pass against relay main `570612d`. Blocker 2 is open: `check-session-docs-indexed` still fails on `cc-session-2026-12-13-prototype-nfl-playoff-projections.md`. Nothing was dispatched, and no further check-in is scheduled. The live `/prototype` is still `964c4d70…`; four `prototype.html` commits wait (`33e78ce`, `b937993`, `544782c`, `54b0ab9`).

Unblocked when both print as follows:
```
curl -s -o /dev/null -w '%{http_code}\n' https://field-relay-nba.jeffunglesbee.workers.dev/nfl/projections          # 200
curl -s -o /dev/null -w '%{http_code}\n' 'https://field-relay-nba.jeffunglesbee.workers.dev/nfl/scenarios?team=WSH' # 200
node scripts/check-session-docs-indexed.mjs                                                                         # PASS
```
Then, with `git log --format=%h 54b0ab9..origin/main` read first for new client commits that depend on undeployed relay work:
```
gh workflow run deploy-gate.yml --ref main      # then: gh run watch <id> --exit-status
curl -s https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype | sha256sum   # must equal: sha256sum prototype.html
# probes, from a directory holding the three scripts renamed .cjs, with the env of section 5 and HTML_FILE unset (= the live page):
node probe-task2-focus.cjs live-after.json            # expect summary.gate "6 of 6", additional "11 of 11"
node probe-task2-other-openers.cjs other-live.json    # expect summary.measured "14 of 14"
```
Run as written, a result other than those is a failure to investigate, not to explain (Rule 77). The two scheduled check-ins named in the HANDOFF entry (19:35 and 20:22 ET) have run without dispatching; the dispatch now waits on the HANDOFF-index check and the owner's word.

## 9. CI on 54b0ab9

Read at 18:51 ET. Desktop Chrome Viewport Audit `49180112176` success. Desktop Safari Viewport Audit `49180112168` success. Smoke Test + Live Verify `49180112146` completed success, 5 jobs run and 0 failed steps in each: Smoke test (static) 18 steps, Smoke test (live) 8, Viewport geometric invariant tests (Layer 1) 14, Browser runtime tests (Playwright) 13, Update FIELD current state in repo 6; Daily compliance check was skipped by its own condition. The bot then committed `4f99434`, the current-state update for `54b0ab9`.

These runs test `index.html`, which this change does not touch. They show the two commits broke nothing in the served app. They do not measure `prototype.html`: no CI job reads it, and the measurements for it are the probes in section 5.

## 10. Not touched

Tasks 1, 3 and 4 of the CC-CMD; `scripts/render-check.mjs`; the relay; any lab workflow; the Drive copy of the 12-12 session doc; memory.
