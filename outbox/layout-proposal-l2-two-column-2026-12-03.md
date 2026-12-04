# Layout proposal: two columns for the card list on a sideways phone (L2)

**Status: OWNER DECISION NEEDED.** Rule 9 (a change from single column to multi-column is a layout change and is not made without explicit approval). Nothing in the app was changed. Filed 2026-12-03 from `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md` Task 2, where test L2-02 of `viewport_smoke.js` turned out to assert something the page does not do.

## The question

`docs/VIEWPORT-V4-SPEC.md` gives the L2 band ("Landscape Wide", 700-819px) a "2-col grid". The page shows one column there, and in every width from 700 to 1199px. Is single column the intent, or is the two-column list the intent and the CSS that should give it dead?

## Evidence (measured 2026-12-03, Chromium, local `index.html`, no page JavaScript, two cards in `.games-list`; scratch probe, output pasted here)

| viewport | ambient panel | `.games-list` | card width | two cards side by side |
|---|---|---|---|---|
| 699x375 | none | `display:flex` (column) | 659 | no |
| 700x375 | none | `display:flex` | 660 | no |
| 780x375 | none | `display:flex` | 740 | no |
| 819x375 | none | `display:flex` | 779 | no |
| 820x375 | flex (380px, fixed right) | `display:block`, `grid-template-columns: repeat(2, 1fr)` declared | 390 | no |
| 949x400 | flex | `display:block`, `repeat(2, 1fr)` declared | 495 | no |
| 950x400 | flex | `display:block`, `1fr 1fr` declared | 496 | no |
| 1200x800 (ESSENTIALS) | none | `display:grid`, two 563px tracks | 563 | yes |

The grid-template values in the 820-950 rows are declared and inert: the element is `display:block`.

## What the sources say

1. **The tier rule is dead.** `index.html` has `[data-phone-tier="phone-landscape-wide"] .sport-section-games{display:grid; grid-template-columns:1fr 1fr}`. Nothing creates `.sport-section-games`. Across every tracked file the name appears in that CSS rule and its copy in `indexreview.html`, in a prose quote of the rule in `outbox/viewport-audit.md`, and as a selector with a `.games-list` fallback in `tests/viewport-all.spec.js`; a search of `src/` and `index.html` for any dynamic construction of a `sport-section-` class name found none (the one creation site, in `src/legacy/field.js`, builds `.sport-section`). The list the page builds is `.games-list`. Whether this is a rename casualty I do not know; the history is not available to this session.
2. **Two more two-column rules are overridden.** The 820-1199px block declares `.games-list{display:grid; grid-template-columns:repeat(2,1fr)}`, and the 950-1199px block declares `display:grid !important; grid-template-columns:1fr 1fr`. A later 820-1199px block sets `.games-list{display:block !important}`, whose comment reads "Suppress 768-900px 2-col game grid: 430px left pane too narrow for 2 cols". It wins by source order across the whole 820-1199 range, including 950-1199, where the comment above the 950 rule says two columns are wanted. The suppression comment names 768-900px; the media query it sits in covers 820-1199px.
3. `getPhoneCapability()` returns `phone-landscape-wide` for any viewport wider than 700px and at most 500px tall in landscape, so the tier covers both the 700-819px band (no panel) and wider phones (panel on, 540px left pane at 932px).

## Options

- **A. Single column below 1200px stays.** No layout change. Delete the dead tier rule, correct the spec row, and make L2-02 assert one column. Smallest change; leaves a 700-819px landscape phone with one 660-780px-wide card per row.
- **B. Two columns in the 700-819px landscape band only** (a rule on `.games-list` for that width and orientation, not on the tier attribute and not on `.sport-section-games`). It matches the spec row in the one band where the spec's premise holds (no right panel, full-width list: ~330-390px per column, above the 300px floor `A05` asserts for cards). The 820-1199px bucket keeps its deliberate single column. L2-02 then moves to a viewport inside the band (for example 780x375) and loses its `test.fail`.
- **C. Also two columns at 950-1199px** (remove the later `display:block !important` for that range). The left pane there is 560-809px, so 270-400px per column: below the 300px floor at the low end.

## Recommendation (the owner asked for Claude's best recommendation to be stated)

**B.** It is the only option that delivers the spec's L2 row where its premise holds, it leaves the iPad bucket's suppression untouched, and the whole change is one rule in one width band. Not verified: how cards with long team names or live-score blocks look at ~330-390px wide on a real device; Layer 1 measures geometry with a synthetic card.

## What the test does until this is decided

`L2-02` in `viewport_smoke.js` asserts the spec's behaviour (the second card level with the first, to its right) at 932x430 with the tier attribute set, and is annotated `test.fail`: it runs every time, so it cannot rot, and the day the layout changes it reports an unexpected pass and the annotation has to be removed. `outbox/layer1-css-mutation-2026-12-03.mjs` shows the assertion goes from failing to passing when the 820-1199px suppression is replaced by a two-column rule (mutants M-T2b and M-S1), so it can pass and is not vacuous. Its first version was flaky against that page (5 passes in 8 isolated runs): the cards were measured part-way through their 0.3s `fadeIn` entry, so two cards that sat level differed in top by up to 2px, the edge of the test's tolerance. It now waits for the cards' own animations to finish (`settleCards`) and passed 12 of 12 isolated runs against the two-column page. M-S1 against M-S2 differ in exactly that wait (with a 60px entry offset so the difference is not a coin flip), which is what separates a pass from a fail there.

## What each answer changes

| answer | app | `viewport_smoke.js` | spec |
|---|---|---|---|
| A | delete the dead `.sport-section-games` rule | L2-02 asserts one column; remove `test.fail` | edit the L2 row |
| B | one new rule for 700-819px landscape | L2-02 moves to 780x375; remove `test.fail` | none |
| C | B plus remove the 950-1199px suppression | L2-02 as B, plus a 1100x700 assertion | none |

## A second consumer of the same question (added 2026-12-04)

`tests/viewport-all.spec.js` assertion #10 ("L2 renders 2-col grid", 780x420) reads `gridTemplateColumns` of `.sport-section-games, .games-list` and fails in both of its browsers with `Expected: >= 2`, `Received: 0` (run 47298183217, `outbox/viewport-all-probe-readback-47298183217-2026-12-04.txt`). That suite has never run to completion before; its other failures and what is wired to run it are in `docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md` (Task 5 there points here and files nothing new). The answer changes #10 as follows, and nothing else in this proposal:

| answer | `viewport-all.spec.js` #10 |
|---|---|
| A | assert one column, or drop the assertion, in the same change that edits the spec row |
| B | passes as written once `.games-list` resolves to two tracks at 780x420 (to be read from the next full probe, not assumed) |
| C | as B at 780x420 |

The Status of this proposal is unchanged: OWNER DECISION NEEDED.
