# Session 2026-12-10 — the client stops using Slash Golf (owner order: "Remove it, push to main")

**Repo:** jubilant-bassoon · **Branch:** main · **Scope:** slash-golf-out-client
**Spec:** none filed. The question, the recommendation and the work list are in the client's `HANDOFF.md`, part 10 (2026-12-09 ET). BUILD-ON-A: ten files under `docs/` name the engine (found by content, not by title). Eight are older records of other work (`CC-CMD-2026-07-04-cfl-live-scoreboard-wire`, `2026-07-15-golf-rankings`, `2026-07-15-never-adopted-utilities-disposal`, `2026-07-15-orphan-cleanup-dead`, `2026-07-15-string-referenced-verify`, `2026-07-18-esbuild-phase3e`, `2026-07-18-esbuild-phase3f` and `TYPED-RESULT-MIGRATION-QUEUE.md`); none holds the engine in place or says it must stay. `2026-07-15-golf-rankings` built the rankings wiring this removal undoes, and `2026-07-18-esbuild-phase3e` and `-phase3f` record the earlier extraction of `golfRoundLabel` into `src/utils/sport-format.js`, which this removal deletes with its only caller; those two are history and stay as recorded. The other two (`CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` and `CC-CMD-2026-12-09-lineup-edge-quality-signal.md`) already carried the owner's answer. The three that this work changes carry an appended note: the masked-reds CC-CMD (status addendum, part 13), the Lineup Edge CC-CMD (section 17) and the golf-rankings CC-CMD (a status note). Nothing was filed again.
**Order (direct, 2026-12-10), verbatim:** "Remove it, push to main". It answers this session's question whether to remove the Slash Golf engine and its key literal from `src/legacy/field.js` and the served `index.html`, update its smoke assertions, `CODE_MAP.json` and `STANDARDS.md` mentions, bump the service-worker version and push to main. Earlier, to whether `SLASH_GOLF_KEY` was live (2026-12-09, evening ET): "slash golf is not live".
**What the order does not cover, and was not done:** no standing ban of the provider, no guard, no entry in `scripts/check-ruled-out-terms.mjs` (it is whoop-only) or in `docs/exposed-secrets.sha256`, no change in the relay or the laboratory, no cleanup code for the visitors' `localStorage` keys (TOUCH-ONLY-A), no Drive upload dispatch. `NO-BDL-A` names one provider and is not extended.
**SW_VERSION:** `2026-12-09f` before; `2026-12-10a` in `8fa46fd1` (the first bump of 2026-12-10 ET). The served page and `/sw.js` both read `2026-12-10a` (the browser read below).
**Other repositories' records:** none. Nothing in field-relay-nba or field-laboratory changed.

## HEAD progression (jubilant-bassoon, origin/main; bot commits that only refresh a generated file are marked)

| commit | time (2026-12-10) | what |
|---|---|---|
| `ed8203c4` | 11:14Z | origin/main when the removal began: the page before it, and the positive control of every count below |
| `8fa46fd1` | 13:38Z | **fix:** the client stops using Slash Golf and drops its key literal (SW `2026-12-10a`) |
| `10b540f0` | 13:45Z | bot: `CODE_MAP.json` refreshed from `8fa46fd1` by `codemap.yml` |
| (this commit) | | **docs:** this document, the mutation proof and its output, `HANDOFF.md` part 11, three CC-CMD appends |

## What was built, per commit

**`8fa46fd1`**: five files, 62 insertions and 920 deletions. `src/legacy/field.js` +19 −433 (`index.html` follows by `scripts/sync-source.mjs`; its CSS was edited by hand, 22 insertions and 450 deletions in all); `smoke.js` +20 −21; `src/utils/sport-format.js` −15; `sw.js` ±1.

- **Removed from `src/legacy/field.js`:** six constants (the key literal, the host, the base URL, the organisation id, the cache object and its TTL); the whole engine section, which held fourteen functions (`slashGolfHeaders`, `slashGolfReqCount`, `slashGolfBumpCount`, `slashGolfBudgetOk`, `slashGolfFetch`, `fetchSlashGolfSchedule`, `fetchSlashGolfLeaderboard`, `fetchSlashGolfRankings`, `buildGolfLeaderNote`, `buildGolfTop10HTML`, `getActiveTournaments`, `findLeaderWorldRank`, `injectSlashGolfLeaderNotes`, `slashGolfPrefetchAll`) and two bindings (`SLASH_GOLF_DAILY_LIMIT`, `_slashGolf429Until`); the `setTimeout(slashGolfPrefetchAll, 3500)` that armed it on every load. The script asserted that exact function list before it deleted anything.
- **Removed from `index.html` by hand:** the strip's CSS (`.golf-leaderboard`, nine `.golf-lb-*` rules and the small-screen media line). The `.pga-card` header comment now describes what the rules still draw. `.golf-pack-chip` and `.cut-line-badge` stay: other code still emits them.
- **Removed from `src/utils/sport-format.js`:** `golfRoundLabel` and its export. Its one caller was the engine's injector.
- **Changed, not removed:** `injectPGALeaderboard` lost the branch that placed its block after the engine's strip (`.golf-leaderboard`, which nothing draws any more) and keeps `.stream-row` first, then `.card-body`. Comments that described the engine as a live source (V2_LEAGUES, the schedule-builder enrichment note, the ESPN PGA header, the `loadPGASlate` docblock, the golf-section comment, the compound retry-after comment) were reworded or cut; "ESPN enriched is the PRIMARY Golf section creator." stays because `A649` pins that sentence.
- **Kept on purpose:** the PGA leaderboard that the page serves, which never came from this engine (`loadPGASlate` → `renderPGALeaderboard` → `injectPGALeaderboard`, the ESPN enriched path); `.leader-chip`, `.round-badge` and `leaderNote`, which other renderers share.
- **`smoke.js`:** `A-GOLFRANK-1` and `A-GOLFRANK-2` (they pinned the engine's rankings wiring) are gone; `A-SLASHGOLF-GONE` is new and fails on the vendor host, a `SLASH_GOLF_` name, a RapidAPI header, an engine function declaration, the prefetch timer or the strip's classes; `A647` is retargeted to `injectPGALeaderboard`'s remaining placement; the messages and comments of `A644`, `A645`, `A647` and `A649` were reworded. The negative assertion on the dead `buildSlashGolfGamesForToday` stays. 1325 passed to 1324 passed, 0 failed.
- **Not edited, against what this session proposed:** `CODE_MAP.json` (generated; `10b540f0` refreshed it, and none of ten engine names remains in it), `STANDARDS.md` (three lines) and `CLAUDE.md` (one line, the Rule 63 case study). Those lines are the incident record of `buildSlashGolfGamesForToday`, a different function removed long ago; they are history and stay as recorded. The question named "`STANDARDS.md` mentions"; this is the one place where the work differs from it.
- **Left as recorded:** one dated note above `fdFetchStandings` that quotes a queue entry ("add backoff like slashGolfFetch"), in `src/legacy/field.js` and its `index.html` mirror. It quotes a record and edits nothing about behaviour.

## Verified, and where (Rule 91: each line says what it covered)

Before the edit (Rule 87 and Rule 100, one command per premise):

- **Callers.** `git grep` of each helper, class and storage name: `buildGolfLeaderNote`, `buildGolfTop10HTML`, `getActiveTournaments`, `findLeaderWorldRank`, `slashGolfTournId`, `golf-leaderboard`, `golf-lb-` had no caller outside the engine; `golfRoundLabel` had one, the injector; `.leader-chip`, `.round-badge` and `leaderNote` have other emitters and stay.
- **What the engine requested.** One organisation only: `SLASH_GOLF_ORG = "1"` (PGA Tour), used by `/schedule`, `/leaderboard` and `/rankings`. The old comments said otherwise (see Findings).
- **The key literal.** Read from `ed8203c4:src/legacy/field.js` into a shell variable, length 50, never printed. Tracked occurrences: 2 at `ed8203c4` (`index.html`, `src/legacy/field.js`); 0 at `8fa46fd1`; 0 in a `git grep` of the tracked tree at `10b540f0`.

On the edited tree, before the commit (each over the whole page or tree it names):

- `node smoke.js index.html` 1324 passed, 0 failed; `field_unit.js` 140 passed, 0 failed; `field_smoke.js` exit 0; `layer2_gate.js --self-test` 28 of 28.
- Chrome inventory 0 patterns above the declared count; unreferenced CSS 0 failing; `check-no-bdl.mjs` 0 hits; `check-ruled-out-terms.mjs`, `check-exposed-secrets.mjs`, `check-render-reaches-dom.mjs` and `check-v2-section-labels.mjs` PASS.
- ESLint with the project config over the page before and after: 0 errors in both, 0 messages introduced, none dropped but three `no-undef` messages (`'TODAY_ISO' is not defined`) that were the engine's own uses of a window property, so they were never runtime errors. Counts of `no-undef` messages: 103 before, 100 after.
- The deploy gate's own check list, 32 commands, run in a scratch worktree at `8fa46fd1`: all exit 0 (the one command that rewrites `index.html` in place, `build-bundle.mjs`, was run only on scratch copies).
- The esbuild bundle built from scratch copies: the new tree exits 0 and the bundled page holds 0 of `live-golf-data`, `SLASH_GOLF`, `rapidapi`, `slashGolfPrefetchAll`, `golf-leaderboard` and `golfRoundLabel`; the old tree (`ed8203c4`, the positive control) exits 0 and holds 2, 14, 4, 2, 6 and 2.

**Rule 90, committed:** `outbox/slash-golf-removal-mutation-2026-12-10.mjs` runs the repository's own `smoke.js` over scratch copies of the page and compares the assertions that went red with the ones declared in the script before the run. Its output is `outbox/slash-golf-removal-mutation-2026-12-10.txt`, run at `8fa46fd1` with `smoke.js` and `sw.js` on disk equal to that commit's (the script refuses otherwise; sha256 of the four files are in the output): 10 smoke runs, 10 of 10 as declared, verdict PASS. The control (the page as committed) is 1324 passed, 0 failed. Seven single-clause mutants of the new page (`live-golf-data`, `SLASH_GOLF_KEY`, `x-rapidapi-host`, `function slashGolfProbe(){}`, the prefetch timer, `.golf-leaderboard{}`, `.golf-lb-score{}`) each turn red exactly `A-SLASHGOLF-GONE` (1323 passed, 1 failed). `sr.after` changed to `sr.before` in the injector turns red exactly `A647`. The page before the removal, judged by the new `smoke.js`, is red on exactly `A190` (it names SW `2026-12-09f` against the new `sw.js`, a known reason) and `A-SLASHGOLF-GONE`.

Push gates (`8fa46fd1`): pre-commit "Branch + smoke + units + lint passed"; pre-push "PASS bare citations do not grow (budget 26)", the absence-collapse ratchet and the NO-BDL guard passed.

CI on `8fa46fd1` (created 13:44:06Z):

| run | name | result |
|---|---|---|
| 48559552623 | Deploy gate (fast smoke) | success, 13:47:05Z. Steps: "SW_VERSION is dated today (ET)", "Fast smoke", "Build esbuild bundle", "Strip comments for deploy", "Deploy to Cloudflare Workers" and "Confirm — assert the LIVE site actually serves this deploy" are each `success` |
| 48559552611 | chrome inventory | success |
| 48559552762 | Code Map (L3) | success; bot commit `10b540f0` |
| 48559552563 | Desktop Chrome Viewport Audit | success |
| 48559552619 | Desktop Safari Viewport Audit | success (run last updated 13:52:29Z; the D1 and D3 legs and the summary job `success`) |
| 48559552678 | Smoke Test + Live Verify | success, 13:53:46Z. Static job 13:47:29Z (its steps "No tracked file uses the provider the owner banned (NO-BDL-A)" and the absence-collapse ratchet are `success`); live smoke 13:48:00Z; Layer 1 13:49:46Z; Layer 3 ("Browser runtime tests (Playwright)") 13:52:28Z with `38 pass · 0 fail · 4 skip · 0 flaky` and 0 mentions of the vendor host in its 79,034-byte log; "Update FIELD current state in repo" 13:53:45Z |

All six runs on the full SHA `8fa46fd188a4d2a201359ebdd131a8cfb8c0e0cb` are `success` (read from the list of runs for that SHA at 13:55Z). The records commit's own runs are not read here.

**Served page, read from the deployed site by a headless browser (the FIELD handoff browser, one load of one URL: navigated at 13:48:00Z, the page source fetched at 13:49:19Z, the token counts read between the two; the times are the saved results' own epoch stamps).** The page's own `fetch(location.href, {cache: 'no-store'})` returned HTTP 200 and 2,100,330 characters; the DOM after load held 2,405,209 characters; `/sw.js` returned HTTP 200 and 16,514 characters. For each of the three texts the count of each of eleven tokens (case-insensitive: `live-golf-data`, `slash_golf_`, `rapidapi`, `slashgolfprefetchall`, `golf-leaderboard`, `golf-lb-`, `golfroundlabel`, `fetchslashgolf`, `injectslashgolf`, `buildgolftop10html`, `findleaderworldrank`) is 0: 33 counts, all 0. Controls that must be above 0 and are: in the fetched source `pga-leaderboard-block` 2, `loadPGASlate` 4, `injectPGALeaderboard` 4, `renderPGALeaderboard` 2. `SW_VERSION` reads `2026-12-10a` in the page and in `/sw.js`. The key literal, read as above and matched with a fixed-string search against the saved fetched source: 0 occurrences in the served page; 1 each in `git show ed8203c4:index.html` and `git show ed8203c4:src/legacy/field.js` (the positive controls of that search).

## Findings made on the way

- **The old comments overstated the engine.** Four comments said the engine covered LIV, DP World, LPGA and Champions Tour (one read "SlashGolf coexists as the source for LIV / DP World / LPGA / Champions Tour"). The code requested one organisation, `orgId` 1, the PGA Tour, in all three of its calls, so it never asked for the other four tours. The comments went with the engine.
- **The prefetch armed a request on every load that could not matter.** Part 10 of `HANDOFF.md` records the mechanics and the 26 captured 429s; that account is not repeated here.
- **The 2026-07-15 rankings wiring is undone.** `CC-CMD-2026-07-15-golf-rankings` surfaced `fetchSlashGolfRankings`, and `A-GOLFRANK-1` and `A-GOLFRANK-2` pinned it. Both went with the engine; the CC-CMD carries a status note so a later session does not rebuild from it.

## Not done, and not measured

- **The key is not revoked.** The literal is out of the served page and out of the tracked tree (2 occurrences to 0), but it stays in the public git history of this repository, so removing it from the tree does not retire it. Revoking it at the provider (RapidAPI) is the only way to retire it, and it is the owner's action. The owner said the plan is not live, which makes it low-stakes; it is still the one step that finishes the job.
- **Visitors who still hold the previous page.** The service worker serves a cached page until it updates; how many visitors that is, and for how long, was not measured. A browser that loaded the new page for the first time (the read above) shows the new deploy.
- **The vendor's answer today.** No request from this session went to the vendor. The newest capture from before the removal is 2026-12-06.
- **Orphan `localStorage` keys.** `sg_req` and `field_sg_*` remain in the browsers of past visitors. No cleanup code was added: nothing reads them, and a cleanup would be new code for a removal (TOUCH-ONLY-A).
- **The records commit's own CI** is not recorded here; it carries no served file.
- **Two comments** that quote dated records and one `STANDARDS.md` / `CLAUDE.md` incident record still contain the engine's function names, as above.

## Part 2 — the behaviour read: `layer-suites-probe.yml` on the deployed page after the removal (run 48560628276, dispatched 13:49:47Z with `reps` 3, `success`)

The capture is `outbox/layer3-attribution-probe-2026-12-10-48560628276-1.json`, committed by the workflow's own step (bot commit `layer suites probe result`). The probe loads the deployed page in a fresh browser context (no service worker, a first visit) and records every console error, every failed request and every non-2xx response with its URL. It does not record 2xx responses. Its own coverage line: "9 of 9 page loads completed (3 each of f02, f03, f10 asked for); CDP capture attached in 9 of 9 loads".

| | loads | loads that named `live-golf-data.p.rapidapi.com` | entries naming it |
|---|---|---|---|
| before the removal, the nine committed captures of 2026-12-03 to 2026-12-06 (six of them hold `f02` loads), `f02` (waits 4000 ms after data-ready) | 26 of 26 ok | 26 | 26 responses, all HTTP 429 to `/schedule`, and 26 console errors |
| before, `f03` (waits 3000 ms) | 35 of 35 ok | 0 | 0 |
| before, `f10` (waits 500 ms) | 35 of 35 ok | 0 | 0 |
| **after, this run, `f02`** | 3 of 3 ok | **0** | **0** responses, 0 failed requests, 0 console errors |
| after, `f03` | 3 of 3 ok | 0 | 0 |
| after, `f10` | 3 of 3 ok | 0 | 0 |

What the table covers: 9 loads of the deployed page on 2026-12-10 (Probe C ran 13:55:28Z to 13:56:01Z) against 96 earlier loads from the same instrument; the instrument saw the call on 26 of 26 `f02` loads before and 0 of 3 after, so the absence is read by a probe that is known to see the call (the positive control is the "before" rows). Why only `f02` saw it before: the removed prefetch fired about 3.5 seconds after data-ready, which is after the `f03` and `f10` buffers close. What it does not cover: a 2xx answer from the vendor would not be recorded by this probe, which is why the served-text read in Part 1 is the proof that the page cannot make the call (0 of 33 token counts, and 0 occurrences of the key). Three loads per variant is the standing `reps` value; the vendor line is the only control, because the slate differs between 2026-12-06 and 2026-12-10, so the relay's non-2xx totals per load (35.0 then 6.0 for `f02`) are not comparable between the dates.

The only host with non-2xx responses in this capture is the relay's, 42 of 42. Its four paths that answer 404 here (`/espn-summary/sports/soccer/fifa.world`, `/user/state`, `/mls/stats/v1/matches`, `/archive/upsets`) answered 404 in the 2026-12-06 capture too. This commit touched none of them.

The masked-reds CC-CMD's "seventh row" (the 429 from the vendor's `/schedule`) therefore no longer occurs: its status addendum, part 13, says so and what stays open.

## Part 3 — the key is revoked (owner: "Revoked today", 2026-12-10)

The owner reported the Slash Golf key revoked at the vendor, in this session on 2026-12-10, after the report that revoking it was the one step left. This supersedes the first bullet under "Not done, and not measured" ("The key is not revoked"), which stays as written for its time. The source is the owner's report alone; nothing in this repository shows the vendor's side, so what follows is what was read around it, and what could not be read.

Read around the report, all read-only, each with its coverage (Rule 91):

- **Where else the literal sits.** The 50-character token was read from `ed8203c4:src/legacy/field.js` into a shell variable (never printed, never written to a file) and matched as a fixed string with `git grep -F -l -f`. Result: 0 tracked files at `origin/main` of the client (`1ffb2da4`), relay (`8c936be`), laboratory (`de561351`) and playground (`862197f`), and 0 in the local Tonight checkout (`b90f9f0`). The control found it in 2 files at `ed8203c4`, so the matcher can find it. Covers tracked files at those five tips. Does not cover git history of the other four repositories, untracked files, or Tonight's remote tip.
- **Who could still call the vendor.** No workflow file in the five local checkouts references a secret named for golf or RapidAPI (`git grep -c -i -E 'secrets\.[A-Z_]*(RAPID|SLASH|GOLF)[A-Z_]*' -- .github`: 0 files in each; the `secrets.NAME` form only). Outside the client, no non-record file at the tips above names the vendor, its host, its header or `SLASH_GOLF` (relay 0, laboratory 0, playground 0, Tonight 0); the name appears only in record files (`docs/`, `outbox/`, `HANDOFF.md`, `CLAUDE.md`: relay 4, laboratory 3, playground 1, Tonight 0). In the client, 16 lines in 4 files remain: 11 in `smoke.js` (8 in the removal's own block `A-SLASHGOLF-GONE`, 2 in the standing assertion that dead functions stay out, which names `buildSlashGolfGamesForToday`, and 1 in the message of an older golf-wiring assertion), 3 in `STANDARDS.md` (the incident note on that long-removed function), and 1 each in `src/legacy/field.js` and its `index.html` mirror (one dated comment quoting a queue entry). None calls the host. Does not cover the Actions and Cloudflare secret stores, which hold names this check cannot see.
- **Whether the repository is public.** `gh api repos/jeffunglesbee-create/jubilant-bassoon --jq .private` answered `false` (`visibility` `public`) on 2026-12-10. That is why the literal in history, 2 files at `ed8203c4` (the removal's parent), counted as exposed until the key was revoked.

The vendor's answer to the old key was tried and could not be read. At 16:59:07Z the session sent the engine's own request (`GET https://live-golf-data.p.rapidapi.com/schedule?orgId=1&year=2026`, with the headers `x-rapidapi-host` and `Content-Type: application/json`) twice, once without a key header and once with `x-rapidapi-key` set from the same shell variable. Both ended in `curl: (56) CONNECT tunnel failed, response 403` with `http=000`, and the agent proxy reported `connect_rejected, HTTP 403 (this session's network settings don't allow this host)` twice. The tunnel failed before any request was made, so the vendor saw nothing and the key was not sent. "What the vendor answers today" therefore stays not measured; the newest read of it is the 2026-12-06 capture, an HTTP 429 to `/schedule`.

To measure it: send that request, without a key and then with the old key, from a network that reaches the host. Read the key from `ed8203c4:src/legacy/field.js` at run time and never print or write it (`curl -K -` takes the header from standard input; on a GitHub Actions runner, register the value with `::add-mask::` first). The no-key answer is the baseline for how a refusal reads. A 429 (the monthly quota, as before) or a 200 means the vendor still accepts the key; a 401 or 403 means read the message, because "not subscribed" would mean the key still exists on the vendor's side. This was not built as a workflow. The owner reported the revocation, the measurement would check that report and not the removal, and it would put the vendor's host back into a repository that has just stopped using it; whether to run it is the owner's call.

## Part 4 — the vendor's answer to the old key, measured from a runner: it still accepts the key (owner: "yes", 2026-12-10; appended; nothing above this heading is edited)

Part 3 left the measurement as the owner's call. The owner answered "yes" to running it, once, from a GitHub runner. LAB-FIRST-A put the build in the laboratory, which also keeps the vendor's host out of this repository. Nothing in this repository changed for it.

**Result.** Laboratory run 48671484561 (head `8b2e410a`, `success`, 2026-12-10 about 23:22Z); artifact `outbox/slash-golf-key-check-20261210T232200Z.json` in the laboratory, committed by the run as `90331285`. The engine's own request, `GET https://live-golf-data.p.rapidapi.com/schedule?orgId=1&year=2026`:

| request | HTTP | body | message |
|---|---|---|---|
| no key header | 401 | JSON object, 108 bytes | `Invalid API key. Go to https://docs.rapidapi.com/docs/keys-and-key-rotation for more info.` |
| the old key (`x-rapidapi-key`) | 200 | JSON object, 16,089 bytes | none; `x-ratelimit-requests-limit` 250 with 249 remaining, `x-ratelimit-scorecards-limit` 20 with 20 remaining |

By the rule Part 3 wrote down ("a 429 or a 200 means the vendor still accepts the key"), the verdict is: **the vendor still accepts the old key.** The no-key 401 is the baseline for how a refusal reads on this host, and the old key did not read like it.

**This contradicts the owner's report recorded in Part 3, in section 18 of the lineup-edge CC-CMD and in `HANDOFF.md` part 12** ("Revoked today"), which took the revocation on the owner's word alone. Those records stay as written for their time; this Part supersedes the claim that the step is closed. Why the vendor serves the key is not established. A revocation not yet applied at the vendor, a different key revoked than the one in the removed source, and a revocation in another account are the candidates; none was probed, so none is claimed.

**What stays true and what changed.** The served page cannot call the vendor (Part 1: 0 of 33 token counts, 0 occurrences of the key; Part 2: 0 of 3 loads). What changed is that the key in the public history of this repository (`ed8203c4:src/legacy/field.js`, one definition line, 50 characters) is a working credential today, which Part 3 had counted as retired. Only revoking or regenerating it at the vendor retires it. That is the owner's step and nothing here can do it.

**Coverage (Rule 91).** Two requests, one runner, one reading each, one endpoint (`/schedule`), one key; the vendor was asked nothing else. It does not show whether the key works on other endpoints, whether the vendor will still accept it later, or which account holds it. The key was read at run time from the public history, registered with `::add-mask::` before first use, sent only as a header, and the run aborts if the key reaches the artifact; after the run the key's text was searched for in every file the work added and is in none. The check's self-test (20 of 20) and its mutation harness (13 of 13 as declared, anchors 12 of 12) are in the laboratory (`outbox/slash-golf-key-check-2026-12-10.mjs`, `outbox/slash-golf-key-check-mutation-2026-12-10.mjs`); the laboratory's record, with how to run it again after the owner revokes, is `outbox/cc-session-2026-12-10-slash-golf-key-check-lab.md` there. The one-shot workflow was deleted after the run.
