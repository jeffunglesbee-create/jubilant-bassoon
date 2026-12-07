# CC-CMD 2026-12-07: the page hides the featured card's drama line at every viewport, and Right Now, the reason its comment gives, is displayed at only some of them

**Date:** 2026-12-07
**Branch:** main. Commit directly; no feature branch, no PR.
**Repos:** jubilant-bassoon (the page's CSS, `index.html` lines 906 and 907, and lines 1364 and 1365; the Layer 3 tests, already changed). Nothing in field-relay-nba.
**Type:** product decision (what a viewer sees at a viewport), then a CSS edit. Rules 69, 89, 90, 91 and 100, and STANDARDS Rule 29 (`docs/VIEWPORT-V4-SPEC.md`: no new breakpoint behaviour without the spec; the spec has no entry for Right Now or for the `rn-featured` class, and its "featured" lines at 48, 77, 80, 82 and 96 are card tiering, a different thing).
**Status:** PROPOSED, HELD for the owner's answers to Q1 and Q2. The page's CSS is unchanged. The test side is BUILT in the commit that cites this file, and it holds under every answer to Q1 (see "What is built").
**Origin:** Layer 3 of "Smoke Test + Live Verify", run 47880807725 (push `b331d0135`, 2026-12-07, 17:44Z, job 146848842840): P3-04, L1-02, L2-04 and T2-03 red on the first attempt and on retry #1, each with `1 .card-drama-line element(s) exist and none is shown at this viewport`. `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` ("Status addendum 2026-12-07, part 3") holds the test side. BUILD-ON-A: that CC-CMD is the one that owns the four tests; this file holds only the two questions that are the owner's, and nothing in it undoes a ruling or a hold of that CC-CMD.

## What each claim rests on (Rule 100: the premise, the one command that could refute it, the result)

| premise | the one command | result (2026-12-07, UTC) |
|---|---|---|
| The page carried one drama line, and it was hidden | the handoff browser on the deployed page, `evaluate` listing every `.card-drama-line` with its computed `display`, its height and its card's class | 17:50:44Z, 1280x800, DPR 1: 13 cards, 1 featured, 1 line, `display:none`, height 0, on a card whose class list holds `rn-featured` (a live Serie A match) |
| What hides it is the class `rn-featured` | the same `evaluate`: read the line, take `rn-featured` off its card, read again, put it back | 17:51:19Z: `none` at 0 px; `block` at 14.875 px with the class off; `none` again with it back |
| The rule has no media query and the class is put on every Right Now card at every viewport | `sed -n '906,907p' index.html`, and `grep -n "rn-featured" index.html src/legacy/field.js` | `.game-card.rn-featured{opacity:.65;}` and `.game-card.rn-featured .card-drama-line{display:none;}`, from `7ae58c8bd` (2026-05-30, "PWA-A + MOBILE-INTEL-A"); the comment above them at line 905 reads "Featured card de-emphasis: already shown in Right Now". The class is removed from every card and added to each Right Now card in `src/legacy/field.js` lines 804 and 807 (`index.html` 5871 and 5874), with no viewport test |
| Right Now is displayed at only some viewports | the deployed stylesheet's own rules read through `document.styleSheets` (17:51Z), and `sed -n '871,923p' index.html` | `#field-right-now` is `display:none` by default; `block` at `(max-width:600px) and (orientation:portrait)`; `none` at `(orientation:landscape) and (max-width:699px)`; `block` with `padding:.3rem .75rem` at `(orientation:landscape) and (min-width:700px) and (max-width:819px)`; `none !important` at `(min-width:820px)`. Four body modes also hide it (`wc-mode`, `pickem-mode`, `stats-mode`, `tennis-mode`, lines 2784, 2826, 2876 and 2894) |
| So at the four viewports of the Layer 3 tests the line is hidden where Right Now is not shown | four iframes of the deployed page in one browser, each at a test viewport, `evaluate` reading the same things in each (17:54:01Z) | P3 414x896: Right Now `block`; L1 667x375, L2 932x430 and T2 1180x820: Right Now `none`. In all four: 13 cards, 1 featured card, 1 drama line, on the featured card, `display:none`, height 0 |
| The featured card is dimmed at a viewport where Right Now is not displayed | `evaluate` reading `getComputedStyle(card).opacity` of the featured card and of the others (18:12:32Z, 1280x800) | Right Now `none`; the featured card reads `0.65`; the 12 other cards read `1` or `0` (the zeros were not examined) |
| What the line says is what Right Now already shows | `evaluate` reading the text of `#field-right-now` and of the hidden line (18:12:09Z; the featured game had changed to a live NHL game) | line `Islanders 0–0 Avalanche · underway · P1 17:42`; Right Now `RIGHT NOW LIVEColorado Avalanche 0 · New York Islanders 0`. The teams and the score are in both; the period and the clock are in the line only, of these two. The card's own pill and wrap were not read |
| It was seen before and not raised | `grep -n "rn-featured" outbox/cc-session-2026-12-03-thread-in-sheet.md` | line 67: a census "read the drama line as hidden only because that card carried `rn-featured`", and left it |
| Two `.card-drama-line` rules are not applied by the browser | `evaluate` counting `CSSMediaRule`s whose `media.mediaText` is `not all` (probe 1 below), on the deployed page (about 18:07Z, HeadlessChrome 152) and on the source file through `file://` (between 18:06Z and 18:08Z, Chromium 158.0.8127.36, network aborted) | both: 2 of 111 media rules, both `.card-drama-line`, one stylesheet unreadable (cross-origin). They are `index.html` lines 1364 (`@media(orientation:landscape)and(max-height:430px){.card-drama-line{font-size:.63rem;}}`) and 1365 (`@media(min-width:820px)and(orientation:landscape){.card-drama-line{font-size:.64rem;white-space:normal;max-height:2.8em;}}`), both from `daadc804a` (2026-05-24, "DRAMA-LINE-A") by `git log -S`. The 17:51Z read of the deployed rules had already listed both as `not all`; it was not called out then |
| The cause is the missing whitespace around `and` | `new CSSStyleSheet()` with the same two queries written with and without spaces, printing `media.mediaText` (probe 2 below) | without spaces: `not all` twice. With spaces: `(orientation: landscape) and (max-height: 430px)` and `(min-width: 820px) and (orientation: landscape)` |

**Coverage (Rule 91): one slate (13 cards, one of them featured at a time), 17:44Z to 18:12Z, two featured games (Serie A at 17:50Z to 17:54Z, NHL at 18:12Z), four viewports read as iframes of one HeadlessChrome 152 at DPR 1 (the test's P3 runs at DPR 3, which sets `data-phone-tier`; the two readings were not compared), the `not all` count in two Chromium builds, Right Now's text once.** Not read: the red run's own DOM (the artifact zip is behind `productionresultssa8.blob.core.windows.net`, which the sandbox proxy refuses; the job log's failure messages and a reading of the deployed page ten minutes later match each other and the signature is not read from that run); whether game cards are shown in the four body modes; the card's pill and wrap; Safari and Firefox, for the featured rule and for the `not all` claim; any other slate. In the four iframes the page's `ready` flag read false while 13 cards were drawn, and the line's text had moved from `1H 19'` (17:50Z) to `1H 23'` (17:54Z), so live updates were running.

## What is built (test side only; the page is untouched)

`field_browser.test.js`: `linesAt` leaves the featured card's drama line out of both counts and reports it as `featured`; `judgeLines` (pure) turns a reading into skip, fail or pass and the sentence a job log prints; `expectLineShown` prints that sentence whenever a featured line was left out. The tests never ask for a featured line to be shown, so they hold whichever way Q1 goes. S08 (no network; designed pages built from `index.html`'s own `<style>`): 8 designed pages read through the real `linesAt` predicate, 7 designed readings judged and printed, and the page's own featured rule checked first.

Artifacts: `outbox/viewport-line-reading-mutation-2026-12-07.mjs`, with `-result-2026-12-07.json` and `.txt`: `coverage: 17 of 17 runs (16 mutants, 1 control); anchors unique and applied: 16 of 16; 17 of 17 behaved exactly as declared; 13 of 13 non-equivalent mutants turned exactly their declared rows red; 3 equivalent survivors declared`; a sabotaged copy of the harness exits 1 with a MISMATCH on its one sabotaged mutant (L2) only. Regression: the V1 to V13 rig `coverage: 15 of 15 variants as declared`; the engine's `--self-test` `all checks passed`; the chip-oracle harness `coverage: 48 of 48 runs (47 mutants, 1 control); anchors unique and applied: 47 of 47; 48 of 48 behaved exactly as declared`.

Not covered by S08, stated so it is not inferred: the three glue lines of `expectLineShown` (they need a live page; the engine's V7 to V13 on a day with a drama line on an unfeatured card are their proof, which the 2026-12-08 01:40Z re-run can give); and a page that features every card that has a line, which only the printed count shows (no test goes red on it).

## Q1, the owner's: what should the featured rule do where Right Now is not displayed?

- **(a) Scope both rules to the windows where Right Now is displayed. Recommended.** `@media (max-width:600px) and (orientation:portrait),(orientation:landscape) and (min-width:700px) and (max-width:819px){.game-card.rn-featured{opacity:.65;}.game-card.rn-featured .card-drama-line{display:none;}}`. Where Right Now is not shown (L1, L2, T2, desktop, portrait 601 to 819 px) a featured card looks like any other card, with its line; at P3 and in the 700 to 819 landscape window nothing changes. It is the smallest change that makes the rule say what its own comment says, and nothing is newly hidden anywhere. Ask first: the four body modes that also hide Right Now (whether game cards show in them was not read), and the spec (STANDARDS Rule 29), which is silent.
- **(b) Scope only the line's hide; leave the 0.65 dimming everywhere.** For an owner who wants the featured game dimmed on every viewport.
- **(c) Leave both as they are.** The four tests stay as built. The page's featured game is then dimmed and has no line at every viewport but P3 and the 700 to 819 landscape window.
- Whether the line should also show at P3 depends on whether the card's own pill and wrap already carry the period and the clock (the 2026-12-03 session doc, line 67, says an NBA card shows the score in three or four places); that was not read, so it is not an option here.

## Q2, the owner's: the two media queries that parse as `not all`

They do not apply in the two Chromium builds read (152 and 158); the page has had them since `daadc804a`, and this file does not claim what a browser of 2026-05-24 did. Making them apply changes the drama line at landscape widths of 820 px and up (wraps to two lines, `max-height:2.8em`) and at landscape heights up to 430 px (a smaller font), which no viewer has seen.

- **(a) Add the spaces around `and`, after a before-and-after render. Recommended.** Render a card that carries a line at L2 (932x430) and T2 (1180x820), as shipped and with the two queries written with spaces, commit the four screenshots, then edit. The rules were written to apply; the owner sees both renderings first because the fix is a visible change on desktop.
- (b) Delete the two rules. The shipped look stays.
- (c) Leave them. A rule that never applies stays in the file.

## Probe block (Rule 87.1; run first, from this file's text, not from memory)

```
git log --oneline -5 && sed -n '905,923p;1364,1365p' index.html
```

Probe 1, in the handoff browser's `evaluate` or any console on the deployed page (it prints its own coverage: `mediaRules` read, `unreadable` sheets; on 2026-12-07 it read `{"mediaRules":111,"notAll":[[".card-drama-line"],[".card-drama-line"]],"unreadable":1}`):

```
(() => { const o = { mediaRules: 0, notAll: [], unreadable: 0 }; const walk = (rules) => { for (const r of Array.from(rules)) { if (r.media) { o.mediaRules++; if (r.media.mediaText === 'not all') o.notAll.push(Array.from(r.cssRules).map((x) => x.selectorText)); } if (r.cssRules) walk(r.cssRules); } }; Array.from(document.styleSheets).forEach((s) => { try { walk(s.cssRules); } catch (e) { o.unreadable++; } }); return JSON.stringify(o); })()
```

Probe 2 (it printed `["not all","(orientation: landscape) and (max-height: 430px)"]` on 2026-12-07):

```
(() => { const read = (q) => { const s = new CSSStyleSheet(); s.replaceSync('@media' + q + '{.x{font-size:1px;}}'); const r = s.cssRules[0]; return r ? r.media.mediaText : '(rule dropped)'; }; return JSON.stringify([read('(orientation:landscape)and(max-height:430px)'), read(' (orientation:landscape) and (max-height:430px)')]); })()
```

## Tasks (after Q1 and Q2 are answered; the text is written for (a) and (a))

1. **Q1 build.** Wrap the two rules at `index.html` lines 906 and 907 as under (a) (CSS is edited in `index.html` directly; `scripts/sync-source.mjs` guards the script block only). Bump `SW_VERSION` in `index.html` and `sw.js` together. Add a smoke assertion over the real text of `index.html` that the two rules sit inside the Right Now windows, mutated first (Rule 90): with the wrapper removed it must go red.
2. **S08 follows the answer.** Its row P01 reads the page's own stylesheet at 1280x720 and asserts a featured line is `display:none`; under (a) or (b) it goes red and says what to update. Replace it with four rows at P3, L1, L2 and T2 (a featured line is `display:none` at P3 and shown at the other three), and extend `outbox/viewport-line-reading-mutation-2026-12-07.mjs` with the mutants that turn exactly those rows red (the wrapper removed; one window wrong). Its result file's closing line must read `behaved exactly as declared` for every run.
3. **Q2 build.** Render first, commit the four screenshots, then add the spaces. Add S09 to `field_browser.test.js`: no media rule of `index.html`'s stylesheet reads `not all`; its first run must be red on the two lines (that is its proof, Rule 90), then green after the edit.
4. **Deployed proof (Rule 90, rendering: CI-as-proxy).** A runner reads the deployed page at the four viewports and commits a manifest with boolean fields (`featuredLineShown` per viewport, `notAllRules` as a count) to `outbox/`, in the pattern of `ambient-skeleton-probe.yml`. When no card on the page carries a line at that time, the manifest says so and the task is run again on the next slate that has one (the 2026-12-08 evening NBA and NHL slate qualifies).
5. **Outbox manifest last (Rule 87.5):** the commit, the deploy run, the manifest's fields and any residual.

## Done condition (Rule 89: each names the artifact that proves it)

1. **Built now:** `outbox/viewport-line-reading-mutation-result-2026-12-07.txt` ends `17 of 17 behaved exactly as declared`, and the push's Layer 3 job lists none of P3-04, L1-02, L2-04 and T2-03 as failed: `gh api repos/jeffunglesbee-create/jubilant-bassoon/actions/jobs/<job id>/logs | sed -E 's/^[^ ]+Z //' | grep -a -E "^(P3-04|L1-02|L2-04|T2-03):"` prints one line for each of them that left a featured line out of its count, and that line contains `(1 on the featured card, which the page hides at every viewport, not counted)`. **Met** on run 47889076426 (job 146878846057): none of the four failed and each printed the line. That page also carried a line on an unfeatured card, so the run does not show the case that was red; "Status addendum 2026-12-07, part 3" of the masked-reds CC-CMD says what it does and does not show.
2. **After Q1 (a):** the committed manifest of Task 4 reads `featuredLineShown: false` at P3 and `true` at L1, L2 and T2, and S08's four rows are green with their harness's closing line as declared.
3. **After Q2 (a):** S09 is green, the manifest's `notAllRules` is `0`, and probe 1 prints `"notAll":[]`.

## Not to do

- No change to the page's CSS from this file before the owner answers (Rule 69). The featured rule and the two `not all` rules are the only things here that a viewer would see change.
- No change to the four tests to make a featured line count: they hold under every answer, and a test that required a featured line to be shown would contradict the page as shipped.
- No change to the Right Now windows, to `selectRightNowGames` or to the way `rn-featured` is chosen.
- No inference from this slate to others: two featured games, one hour.
