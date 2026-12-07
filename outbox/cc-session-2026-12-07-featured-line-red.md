# CC session 2026-12-07 (ET, part 6): the four viewport drama-line tests that went red on a featured card

Date: 2026-12-07. `SW_VERSION` unchanged (2026-12-07c): the commits below touch no deploy-trigger path (`git diff --name-only b331d0135 HEAD`, taken before this file's commit, lists `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`, `field_browser.test.js` and three files under `outbox/`). Authority: the standing order to fix reds by code (Rule 77), and the owner's "Yes" earlier today to Task 10's probe. The page's CSS is not changed here: whether a featured card's line should show is the owner's. Spec: `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` (new, PROPOSED, held) and "Status addendum 2026-12-07, part 3" of `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`.

HEAD progression (client `main`): `b331d0135`, then `9e3ccc92b` (the CC-CMD), `55d8c0e0a` (the fix), then the docs commit that carries this file (its hash is not written here, because it lands after this text). Smoke at HEAD: `1221 passed, 0 failed` (run at about 18:20Z). The count at the start of the session was not taken; no page code changed in it.

## What was built

| commit | what |
|---|---|
| `9e3ccc92b` | `docs/CC-CMD-2026-12-07-featured-card-drama-line.md`: Q1 (the featured rule at `index.html` lines 906 and 907) and Q2 (two media queries at lines 1364 and 1365 that the browser reads as `not all`), each claim with the one command that could refute it and its result |
| `55d8c0e0a` | `field_browser.test.js` (`linesAt` and `judgeLines` at module level, the tail of `expectLineShown`, the header comment, S08), `outbox/viewport-line-reading-mutation-2026-12-07.mjs` (the Rule 90 harness) and its result as `.json` and `.txt` |

## Cause, in the order it was read (Rule 77)

1. Job 146848842840 of run 47880807725 (Layer 3, push `b331d0135`, 17:44Z): P3-04, L1-02, L2-04 and T2-03 each `1 .card-drama-line element(s) exist and none is shown at this viewport`, on the first attempt and on retry #1. The four Layer 3 jobs before it skipped them.
2. The run's artifact zip (screenshots, trace) could not be fetched: `gh api .../artifacts/16087961980/zip` was refused by the sandbox proxy for `productionresultssa8.blob.core.windows.net` (the file was 0 bytes). Not routed around; the job log and the deployed page were read instead.
3. The deployed page through the handoff browser (17:50Z to 17:54Z): one drama line, on the live Serie A card that Right Now had featured, `display:none` at 0 px at P3, L1, L2 and T2. Taking `rn-featured` off the card made it `display:block` at 14.875 px; putting it back hid it again.
4. `index.html` line 907 is the rule, from `7ae58c8bd` (2026-05-30), with no media query; `#field-right-now` is displayed at P3 and not at L1, L2 or T2. The tests' design ignored the rule.
5. That is a test-assumption gap and a product question, not a regression: the page behaves as written. The tests were changed; the page was not.

## Rule 90: the mutation proof

`node outbox/viewport-line-reading-mutation-2026-12-07.mjs --chromium /opt/pw-browsers/chromium --json-out <path>` (a scratch copy of the test file; anchors asserted unique and applied; the declared sets were written before the first run): `coverage: 17 of 17 runs (16 mutants, 1 control); anchors unique and applied: 16 of 16; 17 of 17 behaved exactly as declared; 13 of 13 non-equivalent mutants turned exactly their declared rows red; 3 equivalent survivors declared`. Six mutants of `linesAt` (L1 to L6), six of `judgeLines` and the printed line (J1 to J6), one of the page's own stylesheet (P1); the equivalents are E1 (`total === 0` to `total <= 0`), E2 (the precondition's trigger off) and N0 (a no-op), each declared as surviving before the run. A sabotaged copy (L2 declared as K08 instead of K07) exits 1 with a MISMATCH on L2 only.

Regression on the same tree: the V1 to V13 rig `coverage: 15 of 15 variants as declared`; `node outbox/layer3-mutation-2026-12-03.mjs --self-test` `all checks passed`; the chip-oracle harness `coverage: 48 of 48 runs (47 mutants, 1 control); anchors unique and applied: 47 of 47; 48 of 48 behaved exactly as declared; ... each shown red by at least one as-declared mutant: S05 true, S05b true, S06 true, S07 true`.

**A defect of mine, found by the chip-oracle harness:** S08 first read `index.html` in the `describe` body, which Playwright runs for every `-g` filter, so a scratch copy without `index.html` failed to load and the chip harness printed `0 tests ran` for its control and for every mutant. The read now happens inside S08's body (with a comment saying why). The S08 harness's first run preceded that fix; its committed result is identical to the second run's (`diff` empty). The 0-test output was kept as `chips-after-collection-time-read-DEFECT.txt` in the session scratchpad, which is not committed.

## Rule 100: premises, each with the command that tried to refute it

| premise | the one command | result |
|---|---|---|
| The exclusion cannot hide a real viewport failure | S08 row K03 (`total 1, shown 0, featured 1`: an unfeatured line that is hidden, beside a featured one) and the V1 to V13 rig | K03 judges `fail`; the rig reads 15 of 15 as declared, so a mutant that hides an unfeatured line at a width still turns its test red |
| The venue tests are unaffected | `grep -n "rn-featured" index.html src/legacy/field.js`, and mutant L2 (the exclusion applied to every selector) | `rn-featured` has two CSS rules (906 and 907), neither names `.venue-line`; L2 turns K07 red |
| The two `not all` rules are `not all` because `and` has no whitespace around it | a `CSSStyleSheet` built with the same two queries with and without spaces, printing `media.mediaText` | without: `not all` twice; with: `(orientation: landscape) and (max-height: 430px)` and `(min-width: 820px) and (orientation: landscape)` (Chromium 158.0.8127.36; Safari and Firefox not read) |
| The remote browser keeps its page between calls | an `evaluate` at 18:09Z in the session that had loaded the deployed page at 18:07Z | it read `about:blank`: the session had lost its page. **Retracted:** one four-iframe measurement ran on a blank page and timed out at 60 s; nothing from it is used. Each measurement in the CC-CMD returned page data (13 cards, class lists, the deployed `href`), which a blank page cannot |

## Runner result

Run 47889076426 (push `55d8c0e0a`, 18:18Z) concluded `success`. Its Layer 3 job (146878846057, "Browser runtime tests (Playwright)", 18:25:24Z to 18:27:50Z) read `33 pass · 0 fail · 6 skip · 0 flaky; Playwright's own totals 33 expected · 0 unexpected · 6 skipped · 0 flaky`. P3-04, L1-02, L2-04 and T2-03 each passed and each printed `1 of 1 .card-drama-line element(s) are shown at this viewport (1 on the featured card, which the page hides at every viewport, not counted)` (`gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/146878846057/logs | sed -E 's/^[^ ]+Z //' | grep -a -E "^(P3-04|L1-02|L2-04|T2-03):"`). The six skips are F14, F15, F17, F21, P3-02 and L2-03 (four data-dependent F tests and the two venue tests; their reasons are not printed, which is Task 12's). **What this run shows, and what it does not:** the page then carried two drama lines, one on an unfeatured card (shown at all four viewports) and one on the featured card (left out of the count and printed). The old reading would also have passed on that page, because a shown line existed, so this run shows the print path and the pass path of `expectLineShown` and no case in which the exclusion decides the verdict. The case that was red, where the featured card's line is the only one, is proven offline by S08 (its row K01 judges skip and prints the sentence) and by the harness above; on a runner it will be shown only by a later push made while the page carries just that line. Done condition 1 of `docs/CC-CMD-2026-12-07-featured-card-drama-line.md` is met as written (none of the four failed, and the line printed) and means no more than that. The Desktop Chrome Viewport Audit of the same push (47889076530) concluded `success`; the Desktop Safari Viewport Audit (47889076377) was still queued at 18:30Z and is not read here.

## Integration state (Rule 65)

- **Relay contract:** none; the relay is not touched.
- **Client consumer:** `expectLineShown` in `field_browser.test.js` reads `.card-drama-line` and `.venue-line` from the deployed page; the sentence it prints is `<test id>: <reading>` and only when a featured line was left out.
- **Status:** the test side is VERIFIED locally (S08, its harness, the rig, the engine self-test, the chip harness) and on the runner (below). The page's featured rule is UNCHANGED and HELD for Q1; the two `not all` rules are UNCHANGED and HELD for Q2.
- **Known mismatches:** none in a contract. One unlike pair, stated: the CC-CMD's per-viewport reads ran at DPR 1 and the test's P3 runs at DPR 3; they were not compared.

## Not shown, and not done

- The three glue lines of `expectLineShown` need a live page. Their proof is the Layer 3 job log of a push made while a featured line is on the page (the runner result above says whether that was the case for this push) and the engine's V7 to V13 on a slate with a drama line on an unfeatured card.
- The red run's own DOM was never read (item 2 above). The signature matches; it is not read from that run.
- Safari and Firefox: not read for the featured rule or for `not all`.
- Q1 and Q2 are not decided and not built; no screenshots were taken. Both are in the CC-CMD as Tasks with their artifacts.
- Part 5's open items are unchanged: the ESPN `{error,cached}` bodies in the timing probe and why 12 of 12 V2 cards show no venue line.
- "Schedule it" (an earlier message today) is satisfied by `trig_01Vvj2ht7MhHGYNxJ5vP4vA8` (the other session's, 2026-12-08T01:40Z, which dispatches the engine and the timing probe); a duplicate I created earlier in the day was deleted.
