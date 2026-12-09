# CC session 2026-12-09: the fixed page read three times inside the relay's empty-brief window — F04 passed with 0 entries in 3 of 3 attempts, 4 of 4 relay reads null (task #88's residual)

**Date:** 2026-12-09 UTC, 09:35Z to 09:46Z. **Repo:** jubilant-bassoon, HEAD `ae8e71fdb` for the whole session (no page file changed, `SW_VERSION` unchanged at `2026-12-09c`). **Armed by:** `trig_01MmBZziJWDieiSzFrupcUtY`, set 2026-12-08 under the owner's standing order "automate follow-ups"; fired 09:35:29Z. **Cost:** three ubuntu re-runs of one job, nothing else dispatched.

Staged item this closes: `outbox/cc-session-2026-12-08-safari-failing-legs.md`, section "Open: the null-window read" (Rule 74: what is staged, what blocks it, what unblocks it, and the commands are all in that section).

## Result

The done condition, as written in that section (Rule 89): F04 passed with 0 entries in each of three attempts, AND the relay answered `{"brief":null,"generatedAt":null}` in a read before the first attempt, after each attempt ended and before the next began. **Met: 3 of 3 attempts, 4 of 4 reads.**

| step | UTC | what |
|---|---|---|
| read 1 | about 09:36Z (after 09:35:42, before 09:36:10) | `GET /journalism/tonight` through the handoff tool's `probe_relay_route`: 200, 33 bytes, `{"brief":null,"generatedAt":null}` |
| attempt 1 | dispatched 09:36:41Z | re-run of job `148182255825` (run `48268061659`, `ae8e71fdb`); new job `148193752915`, 09:36:46Z to 09:39:06Z; log line `2026-12-09T09:38:28Z F04: window._fieldErrors read at data-ready + 2000 ms: 0 entries`, then `✓ F04 — window._fieldErrors empty after full load (4.6s)` |
| read 2 | about 09:39:20Z | same body |
| attempt 2 | dispatched 09:39:29Z | re-run of `148193752915`; new job `148195413847`, 09:39:35Z to 09:41:35Z; `09:40:59Z F04 ... 0 entries`, `✓ ... (4.3s)` |
| read 3 | about 09:41:50Z | same body |
| attempt 3 | dispatched 09:41:57Z | re-run of `148195413847`; new job `148196886860`, 09:42:03Z to 09:44:41Z; `09:44:03Z F04 ... 0 entries`, `✓ ... (4.4s)` |
| read 4 | about 09:44:52Z | same body |

The read times are approximate (about 10 s): the tool returns no timestamp, so each is bounded by the clock of the command run in the same step. The three F04 lines are in the job logs, read through `gh api .../actions/jobs/<id>/logs`.

One earlier run is NOT counted. Job `148182255825` (09:17:18Z to 09:19:28Z, before this session read the relay) also printed `F04 ... 0 entries` at 09:18:53Z, but no relay read brackets it, so it is not an observation of the null window.

## What this shows and what it does not

- **Shows:** on the deployed page, three loads in a row, minutes apart, with the relay reading null before and after each, recorded no journalism entry in `window._fieldErrors`. That matches the code path already proven by smoke A755 and the mutation harness of `b3ae3286f` (14 of 14 variants as declared).
- **Does not show that the three are independent.** Same page build, same slate, same runner image, 2 to 5 minutes apart. The "1 time in 64" figure in the staged section assumed independence and is not shown. On the pre-fix page, 2 of the 8 Chrome legs inside the window passed anyway; three passes in a row without the fix is not impossible, only less likely. This is corroboration, not a proof of the fix; the mutation harness is the proof.
- **Does not show what the page itself received.** The relay was read by the handoff tool's self-fetch from the relay worker, not by the page. The Layer 3 log does not record the page's own response to `/journalism/tonight`, and I did not check whether the relay's answer to the page's fetch can differ from the answer to the tool's. The reads before and after each attempt are the bracket; a change between them inside an attempt is not excluded.
- **Chromium only.** The job runs `npx playwright test field_browser.test.js` on Chromium; no WebKit or Firefox leg was read in this window.
- **The served page's `SW_VERSION` was not read in this window.** The tests load `LIVE_URL`, the deployed page; the checkout's `sw.js` reads `2026-12-09c` and the HANDOFF says the deployed version is unchanged, which is later than `2026-12-04a`. I did not fetch the served `sw.js` (the sandbox cannot reach `workers.dev`).

## Rule 100: premises, and the one command for each

| premise | command | result |
|---|---|---|
| the window is open at 09:35Z | `probe_relay_route /journalism/tonight` | **held**: null body, 200 |
| the newest completed push run has the job to re-run | `gh api .../smoke-and-verify.yml/runs?branch=main&event=push&status=completed&per_page=5`, then its `/jobs` | **held**: run `48268061659`, job `148182255825` "Browser runtime tests (Playwright)", conclusion `failure` (not F04: see below) |
| the re-run job is the one the armed message described, not a stale view | `.../runs/48268061659/jobs?filter=latest` after each dispatch | **held**: a new job id each time (`148193752915`, `148195413847`, `148196886860`), `started_at` after the dispatch |
| the run's red is not F04 | `grep -a F04` and `grep -a '✘'` on each log | **held**: F04 `0 entries` in all four; the red is F03 (below) |

## Observed, not part of #88: F03 is red on main on two ESPN logo 404s

The same job fails F03 ("no unexpected console errors after load; every non-2xx response is accounted for") in every run read today, and passes F04 in the same run. Each log prints the same two responses, retried once with the same result:

- `404 https://a.espncdn.com/i/teamlogos/soccer/500/77.png`
- `404 https://a.espncdn.com/i/teamlogos/soccer/500/3843.png`

Read in four jobs: `148182255825` (09:18Z), `148193752915` (09:38Z), `148195413847` (09:40Z), `148196886860` (09:44Z). The workflow step carries `continue-on-error: true`, so the run's conclusion is `failure` on the job and the push run was `failure` before this session touched it (run `48268061659`, created 09:10:44Z).

Not investigated beyond the log, on purpose (the armed read was bounded and said to dispatch nothing else): what team ids 77 and 3843 are, where the page builds those URLs, whether `onerror` hides them, and whether ESPN's CDN really lacks those two images today. `grep -n teamlogos field_browser.test.js` finds no `KNOWN_RESPONSES` entry and `grep -rln "teamlogos/soccer" docs/` finds no CC-CMD naming them, so nothing existing covers this (BUILD-ON-A). The earlier push runs today were `success` at 08:18Z (`0c89590b6`) and 07:12Z (`65f801afc`) and `failure` at 07:02Z and 06:21Z; I did not read why those failed, so I do not say it is the same cause.

## Integration state (Rule 65)

No relay contract and no client consumer changed. The relay route read is `GET /journalism/tonight` (200, `{"brief":null,"generatedAt":null}` from the 04:00 ET rollover until the first live-hours cycle). Consumer: `src/legacy/field.js`'s prerendered-fetch path, which records `journalism:prerendered-fetch` when it throws on a null brief (fixed in `b3ae3286f`). Status: VERIFIED for the Chromium Layer 3 leg on the deployed page, three times; UNTESTED on WebKit and Firefox in this window.

## Open

Nothing unowned from this task. The residual in the Safari audit's section is closed by this read. The F03 logo 404s above are a red on main with no CC-CMD; they need an owner's call on whether to classify them (a `KNOWN_RESPONSES` entry needs evidence, and the cause is unread; whether anything about ESPN's images needs the owner's Rule 45 review is not something I assessed) or fix them at their source. The owner's items from before are unchanged: Task 3 of the Safari CC-CMD (options a to e), the NBA route (b), whether to pause this repo's three scheduled tasks.

**Update 2026-12-09, later:** the F03 logo 404s named above were two of 200 wrong ids in `SOCCER_ESPNID`. They are fixed at the source and proven on the deployed page: `docs/CC-CMD-2026-12-09-soccer-logo-ids.md`, session doc `outbox/cc-session-2026-12-09-soccer-logo-ids.md`.
