# CC-CMD 2026-12-08: Two uPlot charts are handed `var(--…)` as a stroke, which a canvas cannot resolve, so both draw in the canvas default, black

**Status:** OPEN 2026-12-08. Filed from Task 6 of `docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md`, where the repaired `scripts/check-js-var-tokens.mjs` reported `--c-live` as its one fatal reference. Tasks 0 and 1 are unblocked and are built next; Task 2 waits on Task 1 landing; Task 3 is the owner's.

**Scope:** `jubilant-bassoon`: `src/utils/chart.js` (`fieldChart`), the two call sites in `src/legacy/field.js` (`:7346`, `:28939`), `smoke.js`, SW_VERSION in `src/legacy/field.js` and `sw.js`, and, in Task 2 only, `.github/workflows/deploy-gate.yml`. The proof apparatus goes in `field-laboratory`'s `outbox/` (LAB-FIRST-A, direct owner order 2026-10-18). Not touched: `--c-live` as a CSS token (`index.html:1619`, the golf under-par colour), any other chart, uPlot itself, any colour token's value.

**Existing CC-CMDs and session docs searched by content before filing (BUILD-ON-A, 2026-12-08):** `grep -rIl -E "fieldChart|c-live|strokeStyle|stroke: *colors|canvas.*var\(" docs outbox`, over all three repositories, then each hit read for a ruling or a hold.

- **`outbox/cc-session-2026-08-09-phantom-css-token-audit.md`, Task 2 stop-list** holds one: `--c-live` (1 use, `.golf-lb-score.lb-under`) was "handed back, not guessed": *"under-par is not 'live'. The token name is already wrong there; repointing at `--live` would launder the error."* **Honoured:** nothing here repoints `--c-live` at `--live` or at any other token, and nothing defines it. The audit's count of 1 was the CSS use; the chart is a second, in JavaScript, which that audit's sweep could not see (its own `jsInlineStyleSitesNotCovered`). Task 1(c) removes the chart's reference and leaves the colour to the owner (Task 3).
- **`outbox/cc-session-2026-09-04-chart-renderer.md`** built `fieldChart`; its probe asserts mount, canvas count, aria label and instance reuse. No ruling on colour, no hold on `chart.js`.
- **`docs/CC-CMD-2026-08-09-ufl-epa-inline-token.md`** is the sibling class: an undefined `var(--green)` / `var(--red)` in `_buildUFLEpaHTML`. Its scope is that function only ("do not touch other `var(--green)`/`var(--red)` sites") and its Task 2 says "Do NOT ship a new token without sign-off". Nothing here ships a token. The mechanism differs: there an undefined token is dropped at computed-value time; here a `var()` is handed to a canvas, where even a defined token cannot resolve.
- **`docs/CC-CMD-2026-09-04-laboratory-chart-decision.md`** is about the laboratory's own chart. No hold on the client's `chart.js`.
- **`field-relay-nba`, `field-laboratory`:** no hit.

---

## 1. What is wrong (measured 2026-12-08)

`fieldChart` (`src/utils/chart.js:120`) sets `stroke: colors[i - 1] || theme.ink` and nothing between `const colors = opts.colors || []` (line 101) and `new uPlot(config, data, el)` (line 143) changes it. uPlot keeps a string `stroke` as given (`s.stroke = fnOrSelf(s.stroke || null)`, `uPlot.esm.js:3637`) and draws with `ctx.strokeStyle = stroke` (`:3945`). A canvas does not resolve CSS custom properties: a string it cannot parse as a colour is ignored and the previous value stays. Both callers pass a `var()` (the only two `fieldChart(` callers in `src/legacy/field.js`):

| call site | `colors` | token |
|---|---|---|
| `src/legacy/field.js:7346`, the EPA drive chart (smoke A75h, A75i) | `['var(--c-nba,#f97316)']` | `--c-nba:#f97316`, `index.html:76` |
| `src/legacy/field.js:28939`, the win-probability trend chart (A75k, A75l) | `['var(--c-live)']` | defined nowhere: `grep -n -- '--c-live' index.html src/legacy/field.js` finds only `index.html:1619` (CSS, with a `#f87171` fallback), its own copy of the call site at `index.html:34011`, and `field.js:28941` |

Measured by a scratch script (not committed; Task 0 commits its replacement): Chromium 157.0.8103.78 headless through Playwright, uPlot 1.6.32 from this repository's `node_modules`, one 200×40 chart per row (line width 3, data alternating 0.1 and 0.9), a page with `:root{--c-nba:#f97316}`; the opaque pixels (alpha ≥ 250) of each canvas, counted by colour:

| stroke given | opaque pixels | by colour |
|---|---|---|
| `var(--c-nba,#f97316)` | 606 | 606 × (0,0,0) |
| `var(--c-live)` | 606 | 606 × (0,0,0) |
| `#f97316` (control: a literal) | 606 | 570 × (249,115,22), 36 × (249,114,21) |
| `getComputedStyle(documentElement).getPropertyValue('--c-nba').trim()` (control: what `chart.js`'s own `token()` reads) | 606 | 570 × (249,115,22), 36 × (249,114,21) |

On the canvas API alone: after `ctx.strokeStyle = '#123456'`, assigning `var(--known)`, `var(--missing,#f97316)` and `var(--missing)` each left `'#123456'`.

**So a defined token does not work either.** `--c-nba` is orange everywhere in the page and black in its own chart. The gate's finding on `--c-live` is true, and repointing it would change nothing: the EPA chart, whose token exists and has a fallback, draws the same black.

**The instrument was void on its first run, and the control showed it.** Read in the same turn as construction, all four rows, the literal included, returned 0 opaque pixels: uPlot commits its draw in a queued microtask. The read now waits 400 ms. A probe whose positive control cannot show the colour proves nothing about the other rows.

## 2. Premises, each with the one command that tried to refute it (Rule 100)

| premise | command | result |
|---|---|---|
| a defined token resolves in a canvas stroke | the pixel probe, row 1 | **refuted**: 606 black pixels |
| `--c-live` can be fixed by pointing it somewhere that exists | read the 2026-08-09 stop-list; run the probe on row 1, whose token exists | **refuted twice**: ruled "would launder the error", and a token that exists still draws black |
| the call sites reach the canvas unchanged | read `chart.js` 96–145 and uPlot at `:3637`, `:3945`, `:4261` | held |
| the pixel probe can see a colour at all | the literal and resolved-token controls | held after the wait was added (above); void before |
| the served page carries these two strings | `curl https://jubilant-bassoon.jeffunglesbee.workers.dev/` from this sandbox | **not measured**: `CONNECT tunnel failed, response 403` (the sandbox proxy does not allow `workers.dev`). The deploy gate builds the served page from these sources. Task 0 measures it on a runner |
| the same in WebKit and Firefox | none run | **not measured**. The canvas specification ignores a colour it cannot parse, so the same is expected |
| how the black line looks on the card | none run | **not measured**: the probe's page background is `#0b0b0b`, not the product's |

## 3. Tasks

0. **Probe, in field-laboratory (LAB-FIRST-A), red first.** `outbox/chart-stroke-probe-2026-12-08.mjs` bundles the REAL `src/utils/chart.js` of a client checkout with that checkout's own esbuild, mounts it in a page that defines `--c-nba`, calls `fieldChart` with each call site's own `colors` array copied from the source by the script (not retyped), reads the line's pixels after the draw has committed, and judges: a line is correct when its dominant colour equals what the page's own token resolves to (`--c-nba`) or, where nothing resolves, the module default (`--white`). It prints `checked N of N call sites` (Rule 91) and a positive control that must read its literal colour or the run is void. A dispatch-only workflow, `chart-stroke-probe.yml` (the `nba-client-path-probe.yml` shape), also fetches the served page from the runner and counts the two call-site strings with a pattern that tolerates the bundler's quote style and spacing (esbuild prints double quotes; the source has single), `colors:\s*\[\s*["']var\(--c-live\)["']\s*\]` and the `--c-nba` one, where the `--c-nba` count is the control and must be at least 1 or the count is void, then commits the log. **Expected today: FAIL on both call sites.** That log is the before-result.
1. **The fix, client.** (a) `fieldChart` resolves each `colors` entry before it reaches uPlot, with the page's tokens, never handing a `var(` string to a canvas: `var(--name)` and `var(--name, fallback)` are read with the module's own `token()` (the fallback is the written one, else `theme.ink`); a literal colour passes unchanged; nothing and the empty string give `theme.ink`; a `var(` string it cannot parse gives `theme.ink`, never the raw string. (b) A smoke block (next free `A7xx`) over the real text of `chart.js`, and a Rule 90 harness in the laboratory that breaks `chart.js` in copies (the resolution removed; the token read replaced by the fallback; the fallback ignored; the raw string let through for an unparseable `var(`) and must see Task 0's probe go red on each, anchors unique and applied, red sets declared before the run. (c) At `field.js:28939`, delete the `colors` option so the line draws in the module's default ink. Not a repoint, not a definition. (d) SW_VERSION bumped in `src/legacy/field.js` and `sw.js`, because `chart.js` alone triggers no deploy (`deploy-gate.yml` runs on `index.html`, `sw.js`, `field_utils.js`, `wrangler.jsonc`). Enumerated pairs the probe or the smoke block must show (Rule 89): `var(--c-nba,#f97316)` with `--c-nba:#f97316` gives `#f97316`; the same with `--c-nba:#00ff00` gives `#00ff00` (the token, not the fallback); the same with `--c-nba` unset gives `#f97316`; `var(--c-live)` unset with no fallback gives the `--white` value; `#abcdef` and `rgb(1,2,3)` pass unchanged; `''` and `undefined` give `theme.ink`; a detached document gives the fallback.
2. **Wire the repaired gate into the deploy gate**, after Task 1 has landed and `node scripts/check-js-var-tokens.mjs` exits 0 (`--accent` ×2 stay silent: they have fallbacks). Two steps next to step 27, before `npm ci`: `node scripts/mutate-js-var-tokens.mjs` then `node scripts/check-js-var-tokens.mjs`, both dependency-free. Its only caller today is `token-resolution-probe.yml`, a manual workflow last run 2026-08-09, so the gate has been red unseen. Its inputs are `src/legacy/field.js` and `index.html`; `index.html` is in `deploy-gate.yml`'s paths and the pre-commit hook syncs it with `field.js`, so the trigger covers the inputs. A workflow-only push does not run `deploy-gate.yml`, so the step is proven by the Task 1 push or a dispatch.
3. **THE OWNER'S, not built: which colour the win-probability line should be**, if not the default ink. Colours here carry reserved meanings (Rule 37) and the 2026-08-09 audit refused to guess this token once. Recommendation: none until a token with that meaning exists.
4. **Outbox manifest, last:** commit hashes, the before and after probe logs, the deploy run id, `grep -c` of the two strings on the served page, any residual.

## 4. Done condition (artifacts, Rule 89)

1. A committed before-log from a runner, `outbox/chart-stroke-probe-<UTC>.txt` in field-laboratory, ending `FAIL` and naming both call sites, and an after-log ending `PASS` with `checked 2 of 2 call sites` and the positive control read.
2. The Rule 90 harness result committed beside the probe: every row red as declared, none `NOT CAUGHT`, anchors unique and applied, baseline clean.
3. `node smoke.js index.html` prints 0 failed; the smoke block fails on the pre-fix `chart.js`.
4. `node scripts/check-js-var-tokens.mjs; echo $?` prints `0`, and prints no `UNRESOLVABLE, no fallback (fatal)` line.
5. The Deploy gate for the landing commit concludes `success`, and its step "Confirm — assert the LIVE site actually serves this deploy" names the new SW_VERSION.
6. The after-log's served-page lines: the `--c-live` call-site pattern counts 0 (the before-log: 1) and the `--c-nba` control counts at least 1 in both.

## 5. Not covered (Rule 91) and not to do

- **Not measured:** WebKit, Firefox, and the product page's own card behind the line (whether the black stroke is visible there is unmeasured). The pixel probe checks 2 of 2 `fieldChart` call sites in `src/legacy/field.js`; a third caller added later is not covered until the probe's count moves.
- **Known and unchanged:** `fieldChart`'s update path calls `setData` and keeps the stroke it was mounted with, so a theme change between data updates does not repaint a line. Its axes and grid have the same property today. Resolving at draw time (a function `stroke`) would fix both and is a design change, not this one.
- **Not to do:** do not repoint `--c-live` at `--live` or any token, do not define it, and do not touch its CSS use at `index.html:1619` (the 2026-08-09 ruling). Do not give the win-probability line a sport or status colour without the owner (Task 3). Do not add a fallback chain at the call site (Rule 76); the resolution belongs in `chart.js`, once.

## Results

No task is built yet. One correction to the measurement note in section 1, recorded 2026-12-09:

- **The scratch script is committed after all, and on two engines.** Section 1 says "Measured by a scratch script (not committed; Task 0 commits its replacement)". It was committed six minutes after this CC-CMD was filed (`45aaed6`, 2026-12-08T23:52:31Z), in field-laboratory: `outbox/chart-stroke-scratch-probe-2026-12-08.cjs` with its outputs, `chart-stroke-scratch-probe-2026-12-08.txt` (HeadlessChrome/153.0.0.0) and `chart-stroke-scratch-probe-2026-12-08-second-engine.txt` (HeadlessChrome/157.0.8103.78, the engine section 1 names), both uPlot 1.6.32, commit `52ce1adc` (2026-12-08T23:58:41Z). Both engines print the same four rows: `var(--c-nba,#f97316)` as written at `field.js:7347` and `var(--c-live)` as written at `field.js:28941` each 606 opaque pixels, 606 of them (0,0,0); the literal `#f97316` control and the token-read-first control each 570 pixels of (249,115,22) and 36 of (249,114,21). Last line of both: `RESULT  both var() strokes draw in the canvas default, (0,0,0); the two controls draw (249,115,22)`. This does not replace Task 0, which commits a probe that bundles the real `src/utils/chart.js` and reads the served page; it moves "not committed" to "committed, as a scratch measurement".

## Decision 2026-12-09 (Rule 42, at the owner's order for all five pending decisions): Task 3 is closed with "none"

Pure append. Nothing above is rewritten. The owner asked on 2026-12-09 for Rule 42 on the five pending decisions; this is the fifth. **The win-probability line has no colour of its own: it draws in the module's default ink, `theme.ink`, until a token with that meaning exists.** That is the recommendation Task 3 already carried, now decided. What follows from it:

- **Task 1 no longer waits on anything.** Its (c), deleting the `colors` option at `src/legacy/field.js:28939`, is the decision's whole code effect there. Its (a) and (b), the resolution of `var(` strings inside `fieldChart` and the smoke block over the real text of `chart.js`, are unchanged: the EPA chart's `var(--c-nba,#f97316)` still needs them, and the fix there must not depend on the other call site being deleted.
- **Still honoured:** the 2026-08-09 audit's ruling on `--c-live` (not repointed at `--live` or any token, not defined, its CSS use at `index.html:1619` untouched). No sport or status colour is given to the line; Rule 37 reserves those meanings.
- **Task 2 follows Task 1** as written: after `node scripts/check-js-var-tokens.mjs` exits 0.
- **Build order, with the artifact each step ends in (Rule 89).** Task 0 first (a laboratory probe and a dispatch-only workflow, red first: its before-result is committed and must read FAIL on both call sites), then Task 1, then Task 2. Not started as of this entry.
