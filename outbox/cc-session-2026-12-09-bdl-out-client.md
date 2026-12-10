# Session 2026-12-09 — the client stops using BallDontLie (owner order NO-BDL-A)

**Repo:** jubilant-bassoon · **Branch:** main · **Scope:** bdl-out-client
**Spec:** `docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md`: section 13 (the order, the footprint, the order of work, the done condition) and section 14 (what was read against each line of that done condition).
**Order (direct, 2026-12-09, standing, all repositories), verbatim:** "Bdl api key has been invalid for around six months" and "Or to put it more directly, don't use BDL for any process, item or feature". The key is dead on the owner's word. It was not tried: no request from this session used it, and no runner request reached the relay's `/bdl` before the route was removed.
**Scope decision, verbatim:** mid-turn the owner wrote "Don't dump things in tonight. If this BDL project isn't working, stop working." This session stopped and offered three finishes; the owner answered "Minimal": read the relay deploy once, fix the three `CONTRACTS.md` lines in both repositories, delete two Tonight probe files and add nothing else there, push what was local, and commit no guard anywhere. Items 1 and 5 of section 13's done condition (the guard and its mutation harness) are therefore not adopted; section 14 says so line by line.
**SW_VERSION:** `2026-12-09d` before; `2026-12-09e` in `b1332c63`; `2026-12-09f` in `a90e3850`. The served `index.html` and `/sw.js` read `2026-12-09f` (census run 48355967212).
**Other repositories' records:** field-relay-nba `outbox/cc-session-2026-12-09-bdl-out-relay.md`; field-laboratory `outbox/cc-session-2026-12-09-bdl-out-lab.md`.

## HEAD progression (jubilant-bassoon, origin/main; bot commits interleave and are left out)

| commit | time (2026-12-09) | what |
|---|---|---|
| `30162ad6` | 13:00Z | origin/main when the removal began: the page before it, and the census's control |
| `b1332c63` | 14:25Z | **fix:** the client stops using BallDontLie (SW `2026-12-09e`) |
| `8f2cf02b` | 14:25Z | **fix:** `indexreview.html` removed (it was served) |
| `9646f865` | 14:26Z | **ci:** the standings probe observes two sources, not three |
| `0cf90b8e` | 14:27Z | **ci:** the exposed-secrets registry pins the removed key at zero, with the mutation proof |
| `51499557` | 14:29Z | **docs:** two script comments stop naming the provider |
| `5550d4a0` | 14:38Z | **ci:** the absence-collapse baseline drops the removed call site (catch-collapse 70 to 69) |
| `a90e3850` | 14:41Z | **fix:** 13 CSS classes only the removed badges drew (SW `2026-12-09f`) |
| `c8b81fc4`, `8a33f8ed` | 14:49Z | **docs:** NO-BDL-A in CLAUDE.md; 12 records that name removed code now point at the removal |
| `cd97d880`, `4a0c6ce3`, `bf9c3851` | 16:13Z | **docs:** STANDARDS.md; a finding in the ratchet CC-CMD; section 13 of the Lineup Edge CC-CMD |
| `478cbd45` | 16:53Z | **docs:** CONTRACTS.md, three lines, byte-identical with the relay's `7c0b87b` |
| (this commit) | | **docs:** this document, the HANDOFF entry, section 14 |

## What was built, per commit

**`b1332c63`**: `src/legacy/field.js` +52 −617 (`index.html` follows by `scripts/sync-source.mjs`). Removed: the milestone engine, player context and recent form, the injury engine, the standings tertiary source of `fetchNBAStandingsParsed`, their constants, two `FIELD_FEATURES` entries and the key literal. `fetchNBAStandingsParsed` keeps two sources (the relay's `/espn-standings` route, then `fetchNBAStandingsViaRelay`). The in-memory cache `fetchESPNAthleteStats` shared with the removed code is renamed `_espnAthleteStatCache`. Lineup Edge's `qMap` is an empty object literal that Task 6 fills; that task stays STAGED and nothing here builds toward it. `smoke.js` 1329 to 1325 passed, 0 failed (the removed assertions left with the code); new: A752/S pins the two-source chain by text, A767 executes `fetchESPNAthleteStats` and its cache over the real text. `field_smoke.js` 86 to 83 PASS, 0 FAIL (A53, A76 and A78 tested removed functions). `field_unit.js` 140, unchanged. Left on purpose: the journalism prompt's example tag `[MILESTONE: X needs 5 points for 1000]`; the code that emitted it is gone and a prompt change is its own decision.
**`8f2cf02b`**: `indexreview.html` answered HTTP 200 with 1,145,358 bytes (the committed file's size) to a runner at 14:12:42Z (laboratory `probe-url` run 48321070246), and `.assetsignore` does not list it. It carried the whole old engine and one copy of the key literal (found by its SHA-256; the value was not printed), and nothing references it. The two 2026-08-09 records that call it "not served" stay as recorded.
**`9646f865`**: `scripts/standings-source-probe.mjs` observes two sources; `summarize` now throws on a source it has no reader for. The self-test gains a header check of its own on load 1's ESPN answer: 13 checks over 4 fixture loads, 13 passed. `outbox/standings-probe-mutation-2026-12-09.mjs` is the successor of the 2026-12-03 harness (which stays as the record of its run): 44 runs, 39 mutants and 5 controls, 44 of 44 as declared, anchors unique and applied 41 of 41.
**`0cf90b8e`**: `docs/exposed-secrets.sha256` gains the key at max 0 (a hash; the value is never written). Measured at `30162ad6` with the scanner's own `digestsIn`, counts only: one line each in `src/legacy/field.js`, `index.html` and `indexreview.html`, none elsewhere. `outbox/provider-removal-mutation-2026-12-09.mjs`: 13 of 13 runs as declared (A767 against 8 mutants and a control; the registry entry against four scratch trees).
**`51499557`**: `scripts/lib/js-comments.mjs` and `scripts/audit-prompt-tag-array.js` each lose one comment line that named the provider. After it, of 461 tracked files checked (left out: `docs/`, `outbox/`, markdown, `package-lock.json`), only `CODE_MAP.json` matched, and `codemap.yml` regenerates it.
**`5550d4a0`**: the pre-push ratchet reported "below baseline: ... [catch-collapse] 69 < 70 - lower it". The 70th entry was `if (hasNBA) fetchBDLSeasonAverages()` with an empty catch, removed with the function. The baseline was regenerated with the tool's own instruction; the diff against the committed one is the written date, the head and that one entry. `outbox/absence-baseline-lower-proof-2026-12-09.mjs`: 6 of 6 checks as declared, 4 ratchet runs, the planted file restored byte for byte.
**`a90e3850`**: the chrome inventory workflow failed on the push of `51499557` (run 48325081863, step "Classes the stylesheet defines that nothing emits": 13 of 0). The 13 classes (`.injury-intel`, `.ii-badge`, `.ii-out`, `.ii-doubtful`, `.ii-gtd`, `.ii-text`, `.inj-row`, `.inj-chip`, `.inj-out`, `.inj-q`, `.inj-d`, `.inj-player`, `.inj-status`) had three emitters at `30162ad6`: `assessInjuryPriceImpact`, `bdlInjuryBadge` and `injectBdlInjuryBadges`, all removed in `b1332c63`. 15 CSS lines deleted, 0 added; `.situation-badge` sits between two of them, is referenced, and stays. The gate read red on the unfixed text and green on the fix (unreferenced 13 to 0; 1116 to 1103 classes). **This red was mine**, and no hook runs the chrome inventory; `4a0c6ce3` records that as a finding (1.2 s for its two commands; not built; Task 7 of the ratchet CC-CMD stays held).
**`c8b81fc4`, `8a33f8ed`, `cd97d880`, `bf9c3851`, `478cbd45`**: CLAUDE.md carries NO-BDL-A next to LAB-FIRST-A. Twelve records that describe or queue work on the removed code get one blockquote each at the end (+2 lines, 0 deletions per file; no Status, ruling or hold changed), chosen by searching `docs/` for each of the 54 names the removal deleted. STANDARDS.md loses two present-tense claims (which secrets the relay uses; the instruction row for the milestone tag, now struck through). Section 13 is appended. `CONTRACTS.md` loses three lines that named `/bdl` as the shape the `/cbbd` section differs from.

## Verified, and where (Rule 91: each line says what it covered)

| what | where | result |
|---|---|---|
| `node smoke.js index.html` | here, HEAD `9a9a7952` | `1325 passed, 0 failed` |
| `field_smoke.js`, `field_unit.js` | here, at `b1332c63` (its message) | 83 PASS, 0 FAIL; 140 passed |
| the three harnesses above (A767 and the registry; the standings probe; the baseline) | here | 13 of 13; 44 of 44; 6 of 6, each as declared |
| workflows with head `51499557` (the commits from `b1332c63` on have no run of their own) | runner | Code Map (L3) 48325081988, Deploy gate (fast smoke) 48325081876, Desktop Chrome Viewport Audit 48325081711 and Smoke Test + Live Verify 48325082001 `success`. chrome inventory 48325081863 `failure` (mine, above). Desktop Safari Viewport Audit 48325081891 `failure`: its annotation reads "The job was not acquired by Runner of type hosted even after multiple attempts"; no step of the D1 job ran, the D3 and summary jobs succeeded; the next push's run is `success` |
| workflows with head `a90e3850` (`5550d4a0` has no run with it as head) | runner | all six `success`: 48327402994, 48327402990, 48327403444, 48327402949, 48327403048, 48327402956 |
| Layer 3 before and after | runner, the Browser runtime tests job | before, run 48295739195 on `ac4f409f`: 36 pass, 0 fail, 6 skip, 0 flaky. After, run 48327403048 on `a90e3850`: 38 pass, 0 fail, 4 skip, 0 flaky. Both total 42 tests; which two moved from skip to pass was not examined |
| served text, first read | runner, laboratory census run 48333072741 (client `a90e3850`) | `FAIL` on one served file: `CONTRACTS.md` named the route (3 route, 3 identifier hits). Every other row as designed |
| the deploy that ships the corrected `CONTRACTS.md` | runner, `deploy-gate.yml` dispatched, run 48355047144 on `478cbd45`, 16:54:56Z to 16:57:59Z | `success`. The workflow fires only on `index.html`, `sw.js`, `field_utils.js` and `wrangler.jsonc`; a `CONTRACTS.md` commit does not deploy |
| served text, second read | runner, laboratory census run 48355967212 (client `478cbd45`), evidence `outbox/served-text-census-20261209T170139Z.txt` in field-laboratory | `PASS`: 5832 tracked paths read (200 x 77, 404 x 5761) and the root document; SW `2026-12-09f` matched; 78 served bodies counted 0 in host, route, constant and identifier classes, `index.html`, `sw.js`, `field_utils.js` and `CONTRACTS.md` among them; `/indexreview.html` 404; secret scan PASS with the key's entry at 0. Controls: the page before the removal (`30162ad6`) reads host 6, route 3, constant 35, identifier 195, and the scan FAILs on it |
| contracts identity | runner | client run 48354950223 `success`; relay run 48354811725 `failure` (a transient: its client checkout began at 16:53:54Z, the client copy landed at 16:54:25Z), dispatched again as run 48355360038 `success` |
| `GET /bdl/nba/v1/players` on the deployed relay | runner, laboratory `probe-url` run 48355961515 | HTTP 403, 16 bytes, body `Path not allowed`. That workflow prints no headers; the relay's session doc says where `X-RELAY-Error` comes from |

The census's own "not covered" line, kept here because it is the denominator: a response to a crawler user agent (the Worker rewrites HTML for those); a copy an installed browser or its service worker still holds; a file the site serves that is neither a tracked path nor referenced by the root document; any host other than the one read; the meaning of a binary body.

## Findings made on the way

- `indexreview.html` was a served file, and the two records that said otherwise were wrong; it is gone (`8f2cf02b`) and answers 404 (census).
- `docs/exposed-secrets.sha256` never registered this key; it does now, at 0.
- `deploy-gate.yml` does not fire on a `CONTRACTS.md` change, and the Worker serves that file. A contract edit in this repository reaches the served copy only after the next deploy or a dispatch. The first census caught it; the dispatch above fixed it. Whether the path list should include `CONTRACTS.md` is the owner's call; not changed.
- `SLASH_GOLF_KEY` (the golf provider's key) is assigned a quoted literal in `src/legacy/field.js` and is sent as the `x-rapidapi-key` header in the same file, so the served `index.html` carries it too. Neither repository's `docs/exposed-secrets.sha256` has an entry for it. Whether it is live is the owner's to say. It is outside NO-BDL-A and was not touched; the value is not written here.

## Not done, and not measured

- The guard (`scripts/check-no-bdl.mjs`) and its mutation harness (`scripts/mutate-no-bdl.mjs`): designed in section 13, prototyped in a session's working tree, committed nowhere (owner: "Minimal"). Items 1 and 5 of the done condition are not met, and nothing in any repository fails if the provider's use returns.
- A browser still holding the earlier page through its service worker: not measured (the census reads the network).
- Whether the relay Worker has a `BDL_API_KEY` secret set outside the repository: not measured; the owner's to delete if it is there.
- The playground's captured `/health` fixture still lists the route's name; not touched.
- The Lineup Edge holds are unchanged: gate 1 unanswered, Tasks 5 to 7 STAGED, and this work builds nothing toward them.

## Part 2 — one item measured after the first push (17:22Z)

Supersedes the third bullet of "Not done, and not measured" above, which is left as it was written.

- The relay Worker's secret store was read by the relay's existing dispatch-only `worker-secret-names.yml`, run 48360717380 (names and types only, never a value): `BDL_API_KEY` is PRESENT on `field-relay-nba` and ABSENT on `field-claude-proxy`. The relay's `outbox/worker-secret-names-2026-12-09T1722.log` is the artifact, and its `HANDOFF.md` and session doc Part 2 carry the record.
- Coverage: one name on two Workers. The value is never returned, so whether the bound value is the dead key is not known. Nothing in the relay reads the binding.
- Not deleted: it changes the production secret store and is the owner's call. This repository's code did not touch it.

## Part 3 — the owner's reply, "Delete it, commit the guard": the secret is deleted and the guard is committed (2026-12-09 evening ET; 2026-12-10, the first run at 00:09Z)

Supersedes the guard bullet of "Not done, and not measured" and the "Not deleted" bullet of Part 2, which are left as they were written. This repository's code did not change; what changed is the guard, its wiring, and the records. The full record of the secret is in the relay's `outbox/cc-session-2026-12-09-bdl-out-relay.md` and the laboratory's `outbox/cc-session-2026-12-09-bdl-out-lab.md` (Part 6).

- **The secret.** The relay's one-shot workflow (run 48437073217) listed 22 names, found `BDL_API_KEY` PRESENT, sent one delete (HTTP 200, success) and listed 21 with it ABSENT; verdict RETIRED. `worker-secret-names.yml` run 48437162708 reads it ABSENT on `field-relay-nba` (21 names) and on `field-claude-proxy` (5). `/health` answered 200 afterwards.
- **The guard, in this repository.** `scripts/check-no-bdl.mjs`, byte-identical with the laboratory's (26115 bytes, sha256 `f9541603d072fb757a90818fabd2851d4602feacab9f415e5abf8c35b262909a`, laboratory commit `81b8b653`; `cmp` against it printed nothing). Wired in `scripts/pre-push` (behind the Rule 99 ratchet, before the citation walk), as a step of `smoke-and-verify.yml` and as a step of `deploy-gate.yml`, each `node scripts/check-no-bdl.mjs --self-test && node scripts/check-no-bdl.mjs`.
- **Printed, on this repository's tree with the copy and its wiring in the index (section 14 of the CC-CMD, done-condition item 1):** `self-test: 42/42`, `coverage: checked 5842 of 5842 tracked files: scanned 471, not scanned by name 5371 (CLAUDE.md 1, HANDOFF.md 1, docs/ 652, outbox/ 4716, the guard and its harness 1), binary and not read 0, unreadable 0`, `verdict: PASS: 0 hits`. The same file on `30162ad6`: `verdict: FAIL: 628 hits in 12 files (word 180, route 18, const 78, ident 333, host 19)`, `checked 5817 of 5817 tracked files`. The laboratory's `outbox/no-bdl-guard-runs-2026-12-10b.txt` holds both runs. Its harness, `scripts/mutate-no-bdl.mjs`, prints `66 of 66 mutations caught` (laboratory `outbox/no-bdl-guard-harness-2026-12-10b.txt`).
- **Dry run of the whole `scripts/pre-push` before the commit, twice.** First with the first bytes of the check: it stopped at the Rule 99 ratchet (`RATCHET FAILED: jubilant-bassoon flagged [|| ''] 10 > baseline 9`, new site a fixture line in the check's self-test). Then with the corrected bytes: ratchet passes, the guard prints PASS with 0 hits, the citation check passes (`bare citations do not grow (budget 26)`), exit 0, 29 s. Nothing was suppressed and no baseline was bumped.
- **Not verified yet.** (1) CI on the push that carries this part: appended below when read. (2) The `deploy-gate.yml` step: that workflow fires only on a push that touches `index.html`, `sw.js`, `field_utils.js` or `wrangler.jsonc`, so it is STAGED; the unblock criteria and the verify command are in section 14 of the CC-CMD. (3) The playground carries no copy (no `CLAUDE.md`; its `vite.config.js` mock of `/health` still lists the provider's name).
- **Integration status (Rule 65).** No relay contract and no served file changed, so there is no integration to verify. `SW_VERSION` is unchanged (`2026-12-09f`).
