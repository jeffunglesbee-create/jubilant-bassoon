# CC session 2026-12-08: Layer 3 probe B and probe C read against the page and the relay's source: the D3 toggle click was blocked by the first-visit dialog, the relay's contract file was missing both documented 404s, and one third-party 429 has no table entry

**Date:** 2026-12-08 UTC (the artifact reads and the classifier run before 16:00Z; the live reads of the relay through the handoff tool's self-fetch at about 16:10Z; the pushes follow).
**Scope:** jubilant-bassoon and field-relay-nba; documentation and one evidence script only. field-relay-nba: `CONTRACTS.md` (one commit). jubilant-bassoon: `CONTRACTS.md` (the byte-identical copy, one commit), `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (the header Status paragraph and "Status addendum 2026-12-08, part 7"), `outbox/` (the classifier, its output, this document), `HANDOFF.md`. No page source, test, workflow or deploy path changed, so `deploy-gate.yml` does not trigger.
**Instruction:** the owner's "Resume jubilant bassoon activities", under the standing orders: BUILD-ON-A, Rule 100, Rule 90, Rule 91, Rule 73, Rule 60 and 86, "no fallbacks, only fixes", "automate follow-ups", direct commits to main.

## Result

**Both reads of run 47712706148 (`Layer Suites Probe`, 2026-12-06T22:52:13Z, head `cc1aab8b7`) are answered and recorded, and the relay's contract file is corrected in both repos. One finding is new and is the owner's.**

1. **D3's toggle click failed because the first-visit dialog sat on the button.** `outbox/layer3-dom-probe-2026-12-06-47712706148-1.json`, case D3: both pointer clicks timed out on `<div role="dialog" … id="setup-overlay" … aria-label="My Services setup"> intercepts pointer events`; the probe's in-page `.click()` between them flipped the mode (`bodyWfMode: true`, label `WHOLE FIELD`, ambient panel `left: 1060`, `w: 380`). The dialog opens 2.5 s after render while `localStorage.field_setup_done` is unset; `?wpt` sets it, and the three suites that click the toggle load `?wpt`. Not a page defect.
2. **Probe C, judged by the test file's own table: 294 of 297 responses with status >= 400 are accounted for, by 6 of the table's 7 entries.** `outbox/layer3-probe-c-classify-2026-12-08.txt`. The five relay routes (six answers) are `/user/state`, `/fifa-rankings/<club>`, `/archive/upsets`, `/espn-summary/.../soccer/fifa.world/summary` (404 and 400) and `/mls/stats/v1/matches`; the table is in the CC-CMD's part 7. All six relay entries also have a reading from 2026-12-08 (F03 in job 147533106142 for three of them; the handoff tool's self-fetch for the other three).
3. **The relay's `CONTRACTS.md` stated neither entry the table classes `documented`.** `/user/state`'s 404 was absent and its section described event types and a state body the source does not contain; `/fifa-rankings/{team}` was absent. Both are written from the source and the artifacts, and the client copy is byte-identical.
4. **New: a 429 from `live-golf-data.p.rapidapi.com/schedule` ("exceeded the MONTHLY quota … BASIC") is in 26 of 26 f02 loads over six artifacts and in no f03 or f10 load (0 of 35 each).** No table entry names it, F02 judges status >= 500 only so it cannot see it, and F03 and F10 would go red on it if their loads asked. Not built (an entry would be dead code and nothing known tells this 429 from a per-second one); the plan, the relay or the schedule absent is the owner's.

## HEAD progression

- field-relay-nba: `f205b1f64` (first read of the source) → the other session's `5a700171f`, `553733279`, `0aa16d58c` → `c8e9db857` (mine, `CONTRACTS.md`).
- jubilant-bassoon: `bea0e389c` (the Safari item's last commit) → the other session's `75c6b78ee` and three bot state commits (`FIELD-CURRENT-STATE.md` only) → `fd854a671` (the contract copy) → this commit.
- The two contract commits were amended once before their first push, when the live read of `/fifa-rankings/Argentina` was added to the "Verified (Rule 73)" paragraph (the old paragraph said the 200 was read from the source only).

## What was built, per commit

1. field-relay-nba `c8e9db857` (docs): `CONTRACTS.md`. The section `UserDO events` is replaced by `UserDO routes` (init, state, event and every error answer, from `src/user-do.js` and the `/user/` router), a new section `GET /fifa-rankings/{team}`, the "Last synced" line, and a "Correction, 2026-12-08" paragraph that lists what the old section claimed and the source does not contain.
2. jubilant-bassoon `fd854a671` (docs): `CONTRACTS.md`, byte-identical (`cmp`, and `contracts-identity-check.yml` in both repos).
3. jubilant-bassoon, this commit (docs and evidence): part 7 of the CC-CMD, `outbox/layer3-probe-c-classify-2026-12-08.{mjs,txt}`, this document, the HANDOFF entry.

## Slips and corrections (Rule 77)

- The classifier's first run died with `ReferenceError: URL is not defined`: the context it evaluates the test file's text in had no `URL`. The rig's fault, not the table's; fixed by passing `URL` in, then run again.
- A one-liner asked ESPN directly and then read an output file curl had not written, so its "body" column printed an error from `head`. The `http 000` it did print is the result (no route to ESPN from this sandbox), and it is recorded as that.

## Premises, each tried with one command (Rule 100)

| premise | command | result |
|---|---|---|
| the two 404s the table calls documented are in the producer's contract | `git show HEAD~1:CONTRACTS.md \| grep -c -F <string>` in the relay, for `fifa-rankings` and `/user/state` | 0 and 1 (the one line carries a body the source does not return): refuted, written |
| D3's click failed because the toggle is broken | the artifact's `toggle.afterDispatchedClick` | `bodyWfMode: true` after an in-page click: refuted |
| every non-2xx probe C recorded is accounted for | `node outbox/layer3-probe-c-classify-2026-12-08.mjs field_browser.test.js outbox/layer3-attribution-probe-2026-12-06-47712706148-1.json` | 3 of 297 are not (the golf 429): refuted |
| the classifier can fail | the same script's second half: one entry broken, anchor unique and applied | `accounted 294 -> 114; not accounted 3 -> 183; expected rise 180, measured rise 180: CAUGHT` |
| F02 would catch the golf 429 | read F02's own code | it filters `r.status >= 500`: refuted |
| the two `/espn-summary` answers are ESPN's | `curl` to `site.api.espn.com` for both URLs | `http 000` both: NOT SHOWN here; it stands on `relayFetch`'s pass-through (source) and `x-field-source` |
| the 200 shape in the contract (read from the source) is what the relay serves | `probe_relay_route /fifa-rankings/Argentina` | 200 `{"ok":true,"rank":2,"points":1970.37,"team":"Argentina","source":"kv"}`: held, and the contract text now says so |

## Verified (Rule 61, 74)

- **Verified, with the date and method.** 404 `/user/state`: probe artifact 2026-12-06 and Layer 3 job 147533106142 (2026-12-08 14:30Z, 2 responses). 404 `/fifa-rankings/<club>`: the artifact (180 responses, 20 clubs) and the self-fetch of `/fifa-rankings/Arsenal` (2026-12-08, about 16:10Z). 200 `/fifa-rankings/Argentina`: the self-fetch, same time. 404 and 400 `/espn-summary/…`: the artifact and the self-fetch of both URLs, same time. 404 `/archive/upsets` and `/mls/stats/v1/matches`: the artifact and job 147533106142.
- **STAGED: the answers read from the source only.** What: `/user/state` 200, `/user/init`, `/user/event`, and `/fifa-rankings` 400, 500, 502, 503 and `source: "live"`. Blocked by: this sandbox cannot reach the relay, and the handoff tool's allow-list has `/fifa-rankings/*` and `/espn-summary/*` but not `/user/*`; the failure answers need a failing upstream. Unblocked when: a runner step requests the user routes with a test id (it creates one UserDO state, no personal data, and it is a production write, so the owner's call), or the self-fetch's allow-list gains `/user/state`. Verify, from a runner: `U=https://field-relay-nba.jeffunglesbee.workers.dev; ID=contract-check-$(date +%s); curl -s "$U/user/state?userId=$ID" | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); console.assert(d.ok===false && d.error==="not initialized", JSON.stringify(d))'; curl -s -X POST "$U/user/init?userId=$ID" | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); console.assert(d.ok===true && d.created===true && typeof d.syncToken==="string", JSON.stringify(d))'`.
- **After the push (this session, not a carry-forward):** both `contracts-identity-check` runs and the Drive-upload run for this commit are read, and a red that comes from push order (each side checks out the other's public main) is re-dispatched with `workflow_dispatch`. Their outcome is in the final report.

## Coverage (Rule 91)

- Probe B: one run, one case of 7 (D3), two pointer clicks, both blocked; the other six cases click nothing. Its own line: `coverage: 7 of 7 viewport cases completed (none cut short); CDP capture attached in 7 of 7 loads; 6 /fd/ requests seen (0 failed, 5 responded, 1 with no outcome); 0 of 7 loads had a failed /fd/ request`.
- Probe C: one run, 9 of 9 loads, 297 responses with status >= 400, 6 of 7 table entries seen (`github-allowance-spent` is not asked by these loads). Judged in the probe's windows, which are not the tests' windows, and with the stricter rule (every status >= 400) than F02's.
- The golf 429: 26 of 26 f02 loads over 6 artifacts; 0 of 35 f03 and 0 of 35 f10 loads over 9 artifacts; the newest artifact is 2026-12-06.
- Not read: ESPN's own answers; the `/user/*` answers other than the 404; the relay's source other than by name and by the strings quoted in part 7; the production visitor's browser.

## Integration state (Rule 65)

1. **Relay contract.** `GET /user/state?userId=<id of 8 or more characters>`: 404 `{"ok":false,"error":"not initialized"}` (`x-field-source: do:USER_DO`) for a visitor with no state. `GET /fifa-rankings/{team}`: 200 `{ok,rank,points,team,source}`, 404 `{ok:false,error:"team not found in rankings",source,tableSize}`. Both in `CONTRACTS.md`, both copies.
2. **Client consumer.** `fetchUserState` and `fetchTeamRank` in `src/legacy/field.js`: each takes the 404 as a definitive "no value" only on the exact body and treats any other 404 as a failure (`8a819da95`, `3ce42c405`).
3. **Status.** VERIFIED for the answers listed above; STAGED for the rest (the criteria are above).
4. **Known mismatches.** None between the contract file and any answer read. The golf 429 is outside the relay's contract (the page asks the vendor directly).

## Adjacent, seen and not touched (Rule 69)

- `SLASH_GOLF_DAILY_LIMIT` is 60 in `src/legacy/field.js` while the comments beside it say a ceiling of 18 and a free tier of 20 a day; the counter lives in each browser's localStorage, so it cannot bound the key's total use.
- `scripts/layer3-live-probe.mjs` navigates the D3 case to the bare URL, so its toggle clicks meet the dialog. Left as it is: the question the click log was kept for is answered, and a change to it would be a probe change with no question behind it.
- The handoff tool's self-fetch allow-list has no `/user/*`; that is why the `/user/*` answers are STAGED.

## Open carry-forwards (each has a home)

- The golf allowance (the plan, the relay, or the schedule absent): the owner's, listed under "Owner decisions waiting" in part 7 of the CC-CMD.
- The STAGED answers: the criteria and the verify commands are in "Verified" above.
- Nothing else.
