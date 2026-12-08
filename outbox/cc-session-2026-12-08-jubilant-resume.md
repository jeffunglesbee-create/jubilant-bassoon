# Session 2026-12-08: resume of the jubilant-bassoon work, the five held decisions taken as recommended

Rule 67 session document. Date 2026-12-08 (UTC, 14:08Z to the time of the last commit below). Repo: jubilant-bassoon, branch `main`, every push direct to `main`.

**The order.** The owner said "Resume jubilant bassoon activities" and, asked which to resume, answered "Take my recommendations on the held decisions". That covers the recommendation each held CC-CMD stated when it was answered. It does not cover a recommendation that was changed or withdrawn afterwards: see #57.

## HEAD progression, smoke, SW_VERSION

| | |
|---|---|
| first commit of the window | `45fd900b` (14:22Z) |
| last commit before this document | `e00c72a8` (15:11Z) |
| smoke | 1227 passed, 0 failed after A760 (the featured work); 1252 passed, 0 failed after A761 (+25) |
| SW_VERSION | `2026-12-07c` before the window; `45fd900b` set `2026-12-08a`; `b` arrived in index.html with `7743d7d5` (swept in by the pre-commit hook) and in sw.js and field.js with `779a2fd4`; `e00c72a8` set `2026-12-08c`. index.html, sw.js and `src/legacy/field.js` agree at `e00c72a8` |

## What was built, per item

1. **Featured card Q1 (a)** (`docs/CC-CMD-2026-12-07-featured-card-drama-line.md`). `45fd900b`: the featured card's two rules apply only in Right Now's two windows. Smoke A760 reads both window lists from the page and requires them equal. Mutation: `outbox/featured-scope-mutation-result-2026-12-08.txt`, 17 of 17 runs as declared (14 mutants, 2 equivalent survivors, 1 control), 16 of 16 anchors applied. S08 (Layer 3 file, designed pages built from the page's own `<style>`) now reads the line at 11 viewports: `outbox/viewport-line-reading-mutation-result-2026-12-08.txt`, 28 of 28 as declared. The FIRST run of that harness was 27 of 28 and is kept (`-first-run.json`): L3 had declared the line hidden at 1280x720 and Q1 (a) shows it there, so the accidental agreement that made L3 red moved from K03 to K02. Investigated, re-derived row by row, re-run.
2. **Featured card Q2 (a).** `7743d7d5` (render) and `779a2fd4` (fix): the two `@media(...)and(...)` queries Chromium reads as `not all` now have spaces. Before and after at L2 and T2: `outbox/featured-q2-render-*-2026-12-08.png`. S11: 9 of 9 (`outbox/media-not-all-mutation-result-2026-12-08.txt`). The first render was unusable (the line was placed in the 3px grid column and measured 3px wide); the script now refuses a line under 200px.
3. **Deployed proof of 1 and 2.** `24caa2c9`, workflow `featured-line-probe.yml`, run 48083083215 (`success`), manifest `outbox/featured-line-probe-manifest-20261208T143650Z.json`: on the deployed page at SW `2026-12-08b`, the featured card's drama line is hidden at P3 and shown at L1, L2 and T2; no `@media` rule reads `not all` at any of the four. Coverage: one slate, 29 cards, one featured card with a line, one browser build, four viewports. The four body modes that also hide Right Now (wc, pickem, stats, tennis) were not exercised.
4. **Ratchet before the push, Q1 (a)** (`docs/CC-CMD-2026-12-07-ratchet-before-push.md`). `bb7540ca` (hook, harness, first run, tracked-hook run) and `89201c05` (proof). `scripts/pre-push` runs the CI step's invocation and refuses, naming the path, when `../field-relay-nba` is not a checkout. Proof `outbox/pre-push-ratchet-proof-2026-12-08.txt`: 4 of 4 scenarios as declared (S1 clean exit 0 and the ref moves, S2 one added `|| []` exit 1 and the ref stays absent, S3 relay path missing `REFUSED`, S4 `--require` misses `NOT EVALUATED`) plus the NOTE's two, every one a real `git push` to a bare repository; 12 of 12 mutants as declared (11 non-equivalent, 1 equivalent). `git ls-files --stage scripts/pre-push` prints `100755`. Two earlier runs are kept: S2's fixture line had no outside read beside the collapse so the ratchet correctly called it clean (`-first-run`), and once the hook is tracked each mutant dirties the clone so S5 read two changed files (`-tracked-hook-run`).
5. **V2 cards draw broadcast chips, Q1 (a)** (`docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md`). `957624e8` (census tooling) and `e00c72a8` (build). `v2StreamsToBundle` (new), `mapV2ToESPN`, `_v2SectionGame` and `injectV2SportSection` change; the past-date caller does not. Smoke A761: 25 assertions over the real text of six pieces. Mutation `outbox/v2-chips-mutation-result-2026-12-08.txt`: 13 of 13 runs as declared (11 mutants, 1 equivalent, 1 control), 12 of 12 anchors applied; the first run (10 of 13) is kept.
6. **NBA scoreboard readers: not built.** The relay CC-CMD's recommendation (c) was withdrawn upstream (part 6 of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`: the route answered 200 on 22 of 22 readings from 2026-12-01 to 2026-12-07 and 403 before and after); its replacement, (b), is labelled there as a recommendation and "the choice among (a), (b) and (c) stays the owner's". The owner's order was given before that, to a recommendation that no longer stands, so nothing was built and nothing in either CC-CMD was changed.

## Findings

- **The pre-push hook's first catch was its own harness.** The first push of the hook's harness was refused: `RATCHET FAILED: jubilant-bassoon flagged [|| []] 14 > baseline 13`, the new site being the harness's fixture line (the ratchet scans `outbox/`). Run by hand before a commit, the same hook then caught `v2cRun.error || ''` in `smoke.js`. Both fixed by code (the fixture is assembled from parts; the detail is a ternary). The pre-commit hook does not run the ratchet, which is the gap this hook closes.
- **The pre-commit hook stages `index.html`** (`scripts/pre-commit` lines 49 and 67, `git add index.html`), so an index.html edit made for another commit is swept into whatever commit runs next. It put the CSS fix and SW `b` into the "docs" render commit `7743d7d5` while sw.js and field.js were still `a`; fixed forward in `779a2fd4`, history not rewritten.
- **The dimming rule does nothing on an animated card (new owner question Q3 in the featured CC-CMD).** `.game-card{animation:fadeIn .3s ease both}` ends at `opacity:1` and its fill beats `.rn-featured{opacity:.65}`. Deployed page, P3: computed opacity `"1"`; handoff browser: 1 with the animation, 0.65 with `animation:none`. Not read: a card that has not played the animation. The rule predates this work.
- **A vacuous pass found by a mutant.** V11 of the A761 harness (a crash in `_v2SectionGame`) left I2 and I4 green because the injector swallows the throw and leaves the old row, which is exactly what those two expect. The injector cases now also want 0 swallowed errors.
- **Declaration slips, stated.** The A761 harness's first declared sets omitted the coverage line from the three mutants that make a case throw (V4, V6, V11), although the assertion's own text says a throw turns it red; corrected after the first run and recorded in the harness header. The pre-push harness's declared sets omitted S5 and S6 from four mutants; found by re-reading the predicates before the first run.

## Verified end to end, and what is not

| item | status | the proof, or what remains |
|---|---|---|
| featured Q1 and Q2 | VERIFIED on the deployed page | run 48083083215, manifest above; four body modes not exercised |
| pre-push hook | VERIFIED | real pushes to a bare repository (proof file) and this window's own pushes after the hook existed (`bb7540ca` blocked once as above, then `89201c05`, `957624e8` and `e00c72a8` each printed `ratchet OK`); the hook is read from `core.hooksPath` = `scripts` |
| V2 chips, the code | VERIFIED under smoke and mutation | A761, 13 of 13 |
| V2 chips, the census (CC-CMD Task 0, Done condition 1) | VERIFIED | run 48088965488 `success`; `outbox/v2-streams-census-2026-12-08.json`: `20 of 20 sports answered`, one date; 14 of 29 games carry a bundle; 3 distinct labels, 2 equal an SR name (`Paramount+`, `Prime Video`), `ERADM` none |
| V2 chips on the deployed page | VERIFIED, one reading | handoff browser ~15:40Z at 1280 px, `/sw.js` reads `2026-12-08c`: 30 cards, the 14 V2 cards the census counts each given 1 and each drew 1 named chip (Prime Video 2, Paramount+ 12), Golf given 3 and drew 3, no card marked 0 drew a chip. Not read: any other viewport, a second load |
| F05 and F13 in the Layer 3 log (Done condition 2) | VERIFIED | run 48090634030 (`success`), Layer 3 job 147585408539 `36 pass · 0 fail · 6 skip · 0 flaky`, printing `F05: 14 of 29 cards were given a bundle and drew 14 chips; 15 were given none; every card given a bundle has a named chip` and `F13: 14 of 29 cards were given a bundle and drew 14 chips; 15 were given none`; both tests passed and the six skips are F14, F15, F17, F21, P3-02 and L2-03. K is 14, the number of V2 games the census found with a label that resolves. Read 2026-12-08 15:56Z, one job of one push. Reproduce: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/147585408539/logs \| sed -E 's/^[^ ]+Z //' \| grep -a '^F05:'`. The follow-up was the scheduled task `trig_01LqXuibxMW8zC8syFkGHyvL`, fired and spent. |

## Not covered by this window

- V2 cards on a PAST-date slate (`fetchRelayDateSections`) still draw no chip: the function is unchanged on purpose.
- 6 of 12 labels the relay served on 2026-12-07 resolve to an SR name; the other six (`DAZN IND`, `DAZN (YES)`, `NBA League Pass`, `GCSEN`, `Pelicans.com`, `ESPN Deportes`) draw nothing. Whether near names (`DAZN IND` against `DAZN`) may be treated as the same is the owner's, not a lookup.
- `g.streams` is read at about 40 places; V2-sourced games now count in the service-coverage and tonight-services counts and in the free/OTA badges. Read, not run, beyond A761.
- Owner decisions still waiting: Q3 of the featured CC-CMD; the NBA route's (a), (b) or (c); the CollegeFootballData.com vendor questions (Rule 45, human); the Standings `L5`; the 14-shard mutation re-record.

Session doc: this file.

## Part 2 (2026-12-08, 16:10Z onward): the owner's three rulings

The order: "Delete the dead .65 dimming rule, go with best recommendations for nba route choice, DAZN has various regional contracts as well as the streaming service so they are not the same." Part 1 above is unchanged.

| ruling | what was done | status, and the proof |
|---|---|---|
| Q3 (b): delete the dead dimming rule | `6d08c51d`, SW `2026-12-08d`: the rule is out of the CSS, the comment says why, A760's R and O changed | smoke 1252 passed, 0 failed; mutation `outbox/featured-dimming-removed-mutation-result-2026-12-08.txt`, 19 of 19 as declared (first run kept, and the run on the unedited page that aborts); the S08 harness lost its E3 anchor and re-ran 27 of 27. Deployed: PENDING: the deployed read (computed opacity and the line at the probe's four viewports, SW 2026-12-08d, and the deployed CSS holding the class once). The deploy gate of 6d08c51d (run 48105387405) was in_progress at 16:26Z; the poll that waits for it is armed in this session and fills this line. |
| NBA route: best recommendation | NOT built here. field-relay-nba `docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md` already records "DECISION 2026-12-08: the owner chose (b)" (`c998d04`) and the build plan (`0aa16d5`), and the session that wrote them ("Next to score") was running. Messaged twice: the order matches its decision; take SW `2026-12-08e`, `d` is on main | NOTHING BUILT from this session (BUILD-ON-A). F03, F04 and F10 are as part 6 of the masked-reds CC-CMD left them until its commit 1 deploys; part 8 of that CC-CMD records the hand-off |
| DAZN regional contracts are not the DAZN service | no code change: SR stays an exact-display-name lookup | `outbox/v2-near-name-mutation-2026-12-08.mjs`: 7 of 7 as declared on the first run and on the final tree; A761/B11 is red under 3 of 5 mutants (starts-with, contains, regional-suffix strip) |

**Findings.**
- **A check that had only ever passed.** A761/B11 asserts the near-name ruling, and no mutant of the V2 chips harness turned it red (V3 turns only B8, on case); the padding half of B8 had no mutant either. Found by reading the harness before relying on the assertion; closed by the near-name harness (N1 to N5), whose declared sets came from the lookup's text, SR's key order and the case labels before the first run.
- **An inherited claim was stale.** This session's own record said the NBA choice was "the owner's, still open" (read 14:08Z, part 6 of the masked-reds CC-CMD). The relay CC-CMD recorded the choice at 14:55Z and a build plan at 16:05Z, written by another running session. The owner's new order named no repo, so the Status and DECISION entries of the CC-CMD it points to were read before anything was built, and nothing was. Task #57's subject ("(b) is not approved") was wrong and is corrected.
- **Two harnesses anchored on the deleted rule** (the S08 viewport harness, through E3 and W1's wrapper text; the Q1 A760 harness, through its wrapper). Found by grep before the edit. The first is fixed and re-run; the second aborts on its first anchor by design.
- **The sync guard fired on my own earlier sync** (the field.js comment added, synced, then dropped, leaving index.html's script block different from both field.js and the last commit). Fixed by restoring index.html and re-applying the CSS edit; no bypass. The comment was dropped so the window keeps ONE deploy-triggering commit and one SW bump; the ruling lives in the harness, the existing B11 and the docs.

**Not covered (Rule 91).** The NBA build (not mine); the look at any viewport other than the four of the deployed probe, in one reading each; the four body modes (wc, pickem, stats, tennis); a card that has not played the entrance animation (it can no longer show `.65`: nothing sets it).

Session doc: this file.
