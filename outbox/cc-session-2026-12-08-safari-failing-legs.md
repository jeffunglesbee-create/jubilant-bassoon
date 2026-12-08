# CC session 2026-12-08: the 42 Desktop Safari legs that ran and failed, each classified from its own job log (task #47)

**Date:** 2026-12-08 UTC (the final read at 16:45:35Z; earlier drafts of the same read earlier that day).
**Scope:** jubilant-bassoon only. `outbox/` (the classifier and its output), `docs/` (one addendum in each of two CC-CMDs), HANDOFF.md. No workflow, test, page, `sw.js` or relay file changed. `SW_VERSION` unchanged (2026-12-08d). This task dispatched and re-ran no workflow; every read was `gh api` REST.
**Instruction:** the owner's "Resume jubilant bassoon activities" (after "All tasks with jubilant bassoon to be stopped for now, find a stopping point please"), under the standing orders: BUILD-ON-A, Rule 100, Rule 90, Rule 91, "no fallbacks, only fixes", "automate follow-ups".

## Result

**All 42 legs that ran and failed have a named cause, read from the leg's own job log. One read that waits for a clock window is staged and armed (below). Nothing else is open from this work except the owner's Task 3 (CC-CMD `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md`).**

1. **Accounting.** 84 runs of `desktop-safari-audit.yml` created 2026-12-03T00:00Z to 2026-12-08T16:00Z hold 168 desktop-safari legs: 108 success, 42 failure, 18 never started (all 18 `cancelled`, runner name empty, 0 steps: the starved legs of sections 1 to 3 of that CC-CMD). Coverage line, verbatim from `outbox/safari-legs-classify-2026-12-08.txt`: `coverage: 84 runs listed, 84 read (0 unreadable); 168 desktop-safari legs listed, 150 started (steps > 0), 18 never started; 150 logs read (0 missing, 0 fetch failures); 1 logs with no attempt block; 191 attempt blocks, 191 parsed, 0 not`.
2. **The four causes. 42 = 29 + 1 + 8 + 4.**

| legs | started (UTC) | the leg's last try shows | class | ended by |
|---|---|---|---|---|
| 29 (D1 15, D3 14) | 2026-12-03 00:23:35Z to 16:12:45Z | the harness threw before its first assertion: `Cannot read properties of undefined (reading 'bind')` | stale toolchain on the test side | `0d38b3694` (2026-12-03T18:31:12Z). 0 of the 15 distinct heads these legs ran on contain it; the first leg to pass after, job 144528720367 at 19:18:05Z, ran on `8d2e2e8d9`, which does |
| 1 (D3, job 144591825831) | 2026-12-03 20:56:20Z | the install step failed before any assertion: `npm error code EIDLETIMEOUT`, idle timeout reaching `registry.npmjs.org:443` | the runner's connection to the npm registry | nothing to fix; 0 of the other 149 legs that started failed at install |
| 8 (D1 4, D3 4) | 2026-12-04 09:06:49Z to 09:42:47Z | `#1 no uncaught JS errors`, in both tries of each leg: `journalism:prerendered-fetch: relay 200 but no usable data.brief`, SW `2026-12-03h` | app defect: the page recorded the relay's documented empty answer as a field error (the entry of Layer 3's F04, task #88) | `b3ae3286f` (2026-12-04T10:10:55Z, SW `2026-12-04a`) |
| 4 (D1 2, D3 2) | 2026-12-07 07:12:47Z to 09:07:10Z | `#1`: `scores:fetch-nba-relay: RELAY scoreboard 403` (SW `2026-12-06a` and `2026-12-07a`) | upstream refusal that reaches the page through the relay's NBA scoreboard route | not by a page change; the route is the relay CC-CMD's, and the owner chose (b) |

3. **Only `#1` ever failed.** Of 133 attempt blocks that printed a total, 25 carry a failed assertion and all 25 are `#1`. The other 58 blocks are the two tries of each of the 29 crash legs, which printed no total.
4. **One failure a retry masked.** Job 144551305488 (run 47189661123, D3, 2026-12-03T19:51:55Z): try 1 recorded `scores:fetch-v2-games: bundesliga 2026-12-03: HTTP 502`; try 2 passed. **Its cause was not read, so no class is given.**
5. **The passing leg on each side of every cause** (printed by the script, so each time bound is an artifact): crash group, last pass before none in the window, first pass after job 144528720367 (19:18:05Z); install, 20:54:30Z job 144586421461 and 21:01:33Z job 144586421966; journalism, 2026-12-04T08:46:31Z job 144930408304 and 10:16:33Z job 144974767857; NBA 403, 2026-12-07T00:49:41Z job 146320976349 and 14:14:45Z job 146695876166. All 19 legs that started after the last NBA failure passed `#1`, 10 of them on 2026-12-08.
6. **The journalism fix read on the legs, by the SW_VERSION each leg printed** (section "the journalism fix read on the legs" of the output): `2026-12-03h` 32 legs, 8 failed (09:06:49Z to 09:42:47Z) and 24 passed (03:39:25Z to 08:46:31Z), 8 legs carry the entry; `2026-12-04a` on, 41 legs, 4 failed (all the NBA 403), 0 carry the entry. Two of the 41 started inside the empty-answer window by the clock: jobs 146515967794 and 146515967005, 2026-12-07 at 09:02:11Z and 09:07:10Z, SW `2026-12-07a`. Both recorded the NBA 403 and no journalism entry. **That is an observation, not proof:** the relay's answer for them is in no log.

## HEAD progression

| step | commit | what |
|---|---|---|
| start | `1ffb4af47` | local `main` at the last status check (the other session's featured-line probe result) |
| incoming | `a7b72c0b2` | one commit by the other session (the deployed read of Q3 (b)), found by `git fetch` before the commit; taken in by `git pull --rebase origin main` |
| D1 | this commit | docs: the classifier and its output, the addendum in the Safari CC-CMD, part 9 in the masked-reds CC-CMD, this document, the HANDOFF entry |

The pre-commit hook ran branch, SW sync, structural smoke, per-day smoke, units and lint on the commit; `git branch --show-current` read `main` after the push.

## What was built

- `outbox/safari-legs-classify-2026-12-08.mjs` (289 lines). It lists the audit's runs through the API, reads every run's jobs, fetches the log of every leg that started, parses each `Attempt N` block (the JSON object `tests/desktop-safari-viewport.js` prints) and prints: the coverage line (Rule 91), the causes of the failing legs and of the retry-masked attempts, what started after each cause was last seen, the passing leg on each side of every cause, the per-version section, a cross-check of the harness's own counters and its mutant, and a listing of every failing leg. It exits 1 when either self-check is red. Rule 99 scan: flagged 0.
- `outbox/safari-legs-classify-2026-12-08.txt`: its output (107 lines).
- An addendum to `docs/CC-CMD-2026-12-08-safari-audit-leg-never-runs.md` (pure append; the Status paragraph gained one appended sentence) and part 9 appended to `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` (Task 11's entry as the Safari legs recorded it, with the brackets).

## Premises, each tried with one command (Rule 100)

| premise | the command | result |
|---|---|---|
| the 29 crash legs ended at `0d38b3694` | `git merge-base --is-ancestor 0d38b3694 <head>` over the 15 crash heads and the first pass after | 0 of 15 contain it; the first pass after contains it. Held |
| `b3ae3286f` shipped as SW `2026-12-04a` | `git show b3ae3286f:sw.js` and its parent | `2026-12-04a`; the parent `2026-12-03h`. Held |
| the 18 legs that never started are the starved legs | group the legs with 0 steps by conclusion and runner name | 18 of 18 `cancelled` with an empty runner name. Held |
| the 8 legs that started after the census pin all passed | count legs with steps > 0 by start time against 14:20Z | 8, all success; 142 at or before = 100 success + 42 failure. Held |
| 19 legs after the last NBA failure, all passing, 10 on 2026-12-08 | the same count at 09:07:10Z | 19 success, 10 on 2026-12-08. Held |
| the per-version figures of the CC-CMD addendum are in the committed output | `grep` the `.txt` for them | **Refuted:** the first output carried the SW only for the failing groups. The section was added and the figures reproduced |
| the draft's passing-leg job ids were in the output | `grep` the `.txt` | **Refuted:** the section "the passing leg on each side of every cause" was added |
| the journalism cross-check can fail | three breaks of a copy (the id test inverted, the entry test inverted, the mutant reading `#1` like the control) | exit 1 and `NOT CAUGHT` each time; the control exits 0 |
| a prefix test on the entry's `fn` matters | a fourth break (`startsWith` to `endsWith`) | stayed green: the entry's `fn` equals the needle exactly, so the two are equivalent here. The test was made an exact match, then the three breaks above were run |

## Verified, and what is not shown (Rule 61, 74)

- **Verified:** the classification of the 42 legs, from 150 logs and 191 parsed attempt blocks, with the harness's own cross-check (133 of 133) and its mutant (`agree 133 -> 0 of 133`, `CAUGHT`). Reproduce: `node outbox/safari-legs-classify-2026-12-08.mjs --since=2026-12-03T00:00:00Z --until=2026-12-08T16:00:00Z --cache=<dir>` (it fetches what the cache lacks through `gh api`).
- **Not shown:** the relay's answer in any of the 8 journalism legs and the 2 post-fix legs of 2026-12-07 (it is in no log); the cause of the one 502 and of the npm timeout; the 18 never-started legs (no log exists); why the NBA route answered 403 and then 200; the window before 2026-12-03 and the earlier sampled runs of section 5 of the CC-CMD.
- **STAGED: the null-window read of the fixed page** (task #88's residual): see the next section; armed as `trig_01MmBZziJWDieiSzFrupcUtY`.

## Open: the null-window read

**STAGED (Rule 74), task #88's residual.**

- *What is staged:* F04 (`window._fieldErrors` empty at data-ready plus 2000 ms) passing, with 0 entries, in a Layer 3 attempt whose page load happens while the relay answers `GET /journalism/tonight` with `{"brief":null,"generatedAt":null}`.
- *What is already shown:* the code path, under smoke A755 and the mutation harness of `b3ae3286f` (`outbox/journalism-null-brief-mutation-result-2026-12-04.txt`: 14 variants, 1 control and 13 mutants, 14 of 14 as declared); F04 passing in the push runs after the fix (run 47313566949 job 144977601922 printed 0 entries, and run 47315714674 per `outbox/cc-session-2026-12-04-layer1-layer3.md`); 0 of 41 Safari legs at SW `2026-12-04a` or later recorded the entry; and the two post-fix legs of 2026-12-07 at 09:02Z and 09:07Z, which started inside the window by the clock and recorded no journalism entry (the relay's answer for them is in no log).
- *Blocked by:* the empty answer exists only from 09:00Z (04:00 ET in winter) until the first live-hours cycle writes the key, about 10:00Z to 10:15Z; no workflow of this repo loads the page with Playwright in that window (`grep -E "cron:" .github/workflows/*.yml` puts the nearest at 11:00Z).
- *Unblocked when:* a Layer 3 attempt runs in the window while the relay reads null.
- *Armed:* `trig_01MmBZziJWDieiSzFrupcUtY` fires into this session at 2026-12-09T09:35Z and costs one ubuntu job. Its message carries these commands:
  1. Read the relay with the handoff tool's `probe_relay_route` on `/journalism/tonight`; write down the UTC time and the body.
  2. If the body is the null one: `gh api 'repos/jeffunglesbee-create/jubilant-bassoon/actions/workflows/smoke-and-verify.yml/runs?branch=main&event=push&status=completed&per_page=5'`, take the newest run, `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/runs/<run id>/jobs`, take the job named "Browser runtime tests (Playwright)", and re-run only it: `gh api -X POST repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/rerun`.
  3. When the new attempt completes (about 3 minutes): `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<new job id>/logs | grep -a -E 'F04'`, then read the relay again.
- *Done condition (an artifact):* F04 passed with 0 entries in the new attempt AND the relay answered `{"brief":null,"generatedAt":null}` both before the re-run started and after it ended. If the answer was a brief, the window is over: re-arm for the next day, until 2026-12-20, then report to the owner that it stays unobserved. If F04 fails, read the entries it prints first (Rule 77).

## Observed, not mine

The relay's `Repo guards` is red on `main` since the other session's `0aa16d58c` (a docs commit): run 48101668857, and again on `c8e9db857` (run 48104711895). Lines 314 and 315 of the relay's `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` carry `**STAGED**` without the `(verifier: <id> @ relay/staged-verification.yml)` tag that `scripts/staged-verifier-check.mjs` requires; read on `origin/main` at 16:46Z, still untagged. The same command is a step of the relay's `deploy.yml`. The other session ("Next to score", `session_01CggeNYeRY9ownjnFMvd6sS`, running at 16:36Z) was messaged earlier; I did not edit its document. Unblock: it tags both with ids from `scripts/staged-verdicts.mjs`.

## Integration state (Rule 65)

No relay contract and no client consumer changed. The audit's workflow, tests and page are as before. The classifier reads the job logs through the API and writes nothing to the repository by itself.

## Open, owned by someone else

Nothing unowned beyond the staged read above. The owner's: Task 3 of the Safari CC-CMD (options a to e), the NBA route (b) (the relay CC-CMD's session), whether to pause this repo's three scheduled tasks (unanswered).
