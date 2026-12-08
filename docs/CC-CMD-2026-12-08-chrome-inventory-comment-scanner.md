# CC-CMD 2026-12-08: The chrome inventory's comment stripper pairs a `/*` inside a `//` comment with a `*/` up to 258,734 characters later, so its counts were never the page's

**Status:** IN PROGRESS 2026-12-08. Tasks 1 to 5 are DONE: landed as `d39eb4a`, the Deploy gate run 48139395818 concluded `success`, and the live site serves SW `2026-12-08e` (Results below). Task 6 (two other gates with the same defect) is OPEN and unblocked; Task 7 is the owner's. The Status stays IN PROGRESS until Task 6 lands.

**Scope:** `jubilant-bassoon`: `scripts/check-chrome-inventory.mjs`, `docs/chrome-inventory.txt`, and this document. The proof apparatus is in `field-laboratory`'s `outbox/` (LAB-FIRST-A, direct owner order 2026-10-18): `chrome-inventory-lexer-oracle-2026-12-08.mjs`, `chrome-inventory-lexer-mutation-2026-12-08.mjs`, `chrome-inventory-old-swallow-2026-12-08.mjs` (how far the old rule reached, premise 2 below) and `chrome-inventory-new-fixtures-2026-12-08.mjs` (the four fixtures added after the first mutation run, judged by espree), each with its committed output. Not touched: the page, `src/legacy/field.js`, every other gate.

**Existing CC-CMDs searched by content before filing (BUILD-ON-A, 2026-12-08):** `grep -rIl -i -E "check-chrome-inventory|chrome-inventory|comment[- ]strip|stripComments|strip.?comments|blank-comments"` over `docs/` and `outbox/` of all three repositories.

- **This repository:** no CC-CMD covers this script's stripper. Two session docs do: `outbox/cc-session-2026-08-26-chrome-audit.md` (where `bodyOf` first stripped comments, and the strip was made "conservative on purpose": only a line whose trimmed start is `//` or `*`, plus `/* … */` blocks, because a naive `//` strip eats every `https://`) and `outbox/cc-session-2026-10-06-chrome-inventory-green.md` (no ruling on the stripper). Neither holds a ruling or a hold this change undoes: the conservative rule is KEPT for markup (`stripMarkup`), because markup is not JavaScript, and replaced only for the bodies of JavaScript `<script>` elements and the bundled sources, where it was never able to be right. The self-test that a URL is not eaten (`a URL is NOT eaten by the line-comment rule`) is untouched and still passes.
- **`field-relay-nba`:** `docs/CC-CMD-2026-10-29-imports-check-comment-stripper.md` (DONE) is the same defect class in `scripts/check-imports-resolve.mjs`: `/*` inside a `//` comment opens a block that swallows what follows. It built `scripts/lib/blank-comments.mjs`. That module is not reusable here, for two reasons read from its own contract: it blanks strings as well as comments, and this counter must KEEP strings, since a glyph in a string is the thing counted; and it lives in another repository, which this gate cannot import from. `docs/CC-CMD-2026-10-18-odds-gate-reads-wrapper-bodies.md` asks for a string-aware stripper in `scripts/check-odds-calls-guarded.mjs`: a third instance, a different script. This document adds a fourth and does not rewrite either.
- **`field-laboratory`:** nothing outside this session's own files.

---

## 1. What is wrong (measured 2026-12-08)

**The Deploy gate failed on `4d56897` at step 27, the chrome inventory, on glyphs that commit did not add.** Run 48112791769 (job 147642122588, push, 2026-12-08T16:59:42Z), read from the job log:

```
FAIL  decorative-emoji             8  — declared at most 4
FAIL  decorative-emoji-labelled    4  — declared at most 0
FAIL  status-glyph                49  — declared at most 39
FAIL  glyph-singleton              4  — declared at most 0
FAIL  4 pattern(s) above their declared count
```

**The counter deleted code before it counted.** `bodyOf` removed block comments with `/\/\*[\s\S]*?\*\//g`, which pairs the first `/*` it meets with the next `*/` anywhere after it. A `/*` inside a `//` comment is not the start of a block comment, but the regex cannot tell. This page is full of them: `// BDL /bdl/* relay — …` (`src/legacy/field.js:1184`), `// Relay live — /atp/* route added to field-relay-nba` (`:14913`), `// Source: api-web.nhle.com via /nhl/* relay route` (`:17666`). Each opens a "block comment" that closes in an unrelated `/* … */` further down, and everything between (code, strings, glyphs) is deleted before anything is counted.

Measured by field-laboratory's `outbox/chrome-inventory-old-swallow-2026-12-08.mjs` (the old rule, run on the body of each version of the page; the real comment lengths are from espree); its output is committed beside it as `chrome-inventory-old-swallow-2026-12-08.txt`:

| page | matches of the old block rule in the body | characters it removed | matches over 10,000 characters | the longest real comment |
|---|---|---|---|---|
| `2af8772` (parent) | 41 | 1,008,038 | 5: 258,734, 247,142, 225,071, 216,186, 53,401 | 863 |
| `4d56897` | 41 | 730,626 | 4: 258,734, 225,071, 185,871, 53,401 | 863 |

`4d56897` deleted two NBA CDN comments (`// NBA CDN live data relay — /nba/* route …`, `// NBA CDN activation: add /nba-live/* route …`) that had each opened one of those spans. Five spans became four, a different set of regions was swallowed, and glyphs that had been invisible became visible. The page did not change. **The old numbers were never the page's: they were the page minus whichever regions the comments happened to pair across.**

**Counted exactly, the parent and `4d56897` are identical on every line** (`node scripts/check-chrome-inventory.mjs`, run in a worktree of each):

```
decorative-emoji 9 · decorative-emoji-labelled 5 · decorative-emoji-alone 4 · flag-emoji 92 · status-glyph 91 ·
gradient 30 · gradient-text 6 · backdrop-filter 12 · coloured-shadow 10 · keyframes 25 · icon-in-a-box 1 ·
emoji-announced 2 · glyph-ambiguity 1 · glyph-singleton 5
```

Declared before this change: 4 / 0 / 4 / 92 / 39 / 30 / 6 / 12 / 10 / 25 / 1 / 2 / 1 / 0. Four lines differ: **57 glyphs, 52 status glyphs and 5 captioned emoji, were on the page the whole time and invisible to the ratchet.** The five are 🔍 ⚡ ❌ ✅ 🔇 (`singletonGlyphs`, each used once, which is why `glyph-singleton` moves with the labelled count).

## 2. Premises, each with the one command that tried to refute it (Rule 100)

| premise | command | result |
|---|---|---|
| `4d56897` added the glyphs | run the NEW script in a worktree of `2af8772` and in the tree of `4d56897`, compare | **refuted**: identical on all 14 lines (above). The commit added none |
| the old rule really deletes real code, not just a few characters | the old regex over the body of each version, longest match vs longest real comment (espree) | held: 4 to 5 matches over 10,000 characters against a real longest of 863 |
| a dependency-free fix is required | `grep -n "check-chrome-inventory\|npm ci" .github/workflows/deploy-gate.yml` | held: step 27 (`node scripts/check-chrome-inventory.mjs --self-test && node scripts/check-chrome-inventory.mjs`, line 408) runs BEFORE `npm ci` (line 412), and its own comment says "needs no install". The scanner imports only `node:` modules |
| the scanner's previous-token rule for regex versus division is right | the parity oracle: every comment it finds, against espree and `@babel/parser`, start and end offsets | held: 0 mismatches over 1,365 of 1,365 texts, 96,869 comments, 28.5 MB (coverage below) |
| the checks can fail | the Rule 90 harness: 52 mutations in copies of the script | held after repair: **46 of 50 as declared on the first run, 52 of 52 on the last** (below) |
| "84 status glyphs and 4 decorative", the figure I had while diagnosing this | the live run: it prints 91 and 9 | **refuted**: the helper that produced 84 omitted the `\u{…}` and `\uXXXX` decoding `bodyOf` applies, and 12 glyphs on the page are written as escapes. The figure was in an uncommitted draft of the scanner's comment and is corrected there; it never reached a commit |
| the oracle's statement "every JavaScript file of this repository" | read what it walks | **refuted** in the draft: it walks all three repositories and every `<script>` block of their pages. The comment in the script now says so |

## 3. Tasks

1. **DONE: the scanner** (`jsCommentRanges`, `stripJsComments`, `stripPageComments`, `commentSanity`, `CommentScanError`). Comments are found by lexing: a string, a template literal (recursively), a regular expression and a comment each consume exactly what is theirs; `/` is a regex or a division by the previous token (with the two refinements that matter, `if (x) /re/` and a block `}` against an object `}`); JSX elements are parsed for `.jsx`/`.tsx`; it THROWS (`CommentScanError`, naming the source) on an unterminated string, regex, comment or template and on an unbalanced bracket, and the live run turns that into a red `FAIL … lost sync`. `bodyOf` makes one left-to-right pass over the page (`<!-- … -->`, then each `<script>`: JavaScript to the scanner, anything else to the markup rule), so a `<!--` inside a script string is not an HTML comment and a `<script>` inside an HTML comment is not a script. Bundled `.ts`/`.tsx`/`.jsx` sources go through the same scanner. A comment longer than `MAX_COMMENT_CHARS` (10,000) fails the run by itself: that single line would have caught this on the day it began.
2. **DONE: the self-test**, 100 checks (it was 61, counted by `node scripts/check-chrome-inventory.mjs --self-test | grep -c '^PASS  '` in a worktree of the parent, which prints one more line for the summary: 62 then, 101 now). The incident is a check, with the legacy stripper kept inside the test so the check can be seen to fail; the fixtures are chosen so the WRONG reading throws or differs; a check whose subject throws reads as a failing check with the reason.
3. **DONE: the parity oracle** (field-laboratory, `outbox/chrome-inventory-lexer-oracle-2026-12-08.mjs`). Result committed beside it. **Its own page-block extraction was wrong on one page and was fixed, red first.** The final run reported one text it could not parse, `field-laboratory/index.html <script #7>` (`Unexpected token not`): an HTML comment there mentions `<script type="module">`, and the extraction, a plain `<script …>…</script>` match, took everything from that mention to the next real `</script>` as one block. It now reads comments and scripts in one left-to-right pass, the way the scanner's page router does, and a built-in check on a three-script test page runs before every comparison: it printed `FAIL … starting " mention -->\n<"` against the old extraction and `PASS … starting "var a = 1 // c"` against the new one.
4. **DONE: the Rule 90 harness** (field-laboratory, `outbox/chrome-inventory-lexer-mutation-2026-12-08.mjs`). 52 mutations, each in a copy; the red sets were declared before the first run; anchors asserted unique, applied and parsing before anything runs; the first run's output is committed beside the final one. **The first run missed four**, and each miss was a real weak spot, repaired in the script's self-test rather than in the harness:
   - M45 *a number is not a value*: the oracle caught it on 42 real texts, the self-test did not. The fixture divided twice, and a regex reading of two slashes reads the same. Now `n = 1.5 / 2 + "http://x" // c`.
   - M50 *a `{` after `=>` is an object*: nothing caught it, neither the self-test nor the 1,363 real texts the oracle read that day. Three arms of the block rule (`=>`, `;`, `{`) shared no fixture. Now one check holds all three, and M56 and M57 were added so each arm is shown failing.
   - M17 *a template substitution is read as text*: the "templates nest" fixture read the same either way. Now a comment after the inner template inside the outer substitution.
   - M39 *a hashbang line is read as code*: no check existed. Now `#!/usr/bin/env node 'x`, where the quote is an unterminated string if the line is read as code.
   One prediction in the harness's own header was wrong, and it is left standing and corrected below it: I expected M25 (*an extra body ignores its `jsx` flag*) to survive. It did not: read without JSX, `/b>` opens a regex that never ends, so the fixture throws.
5. **DONE: re-baseline and land it.** `docs/chrome-inventory.txt` is raised on four lines (4→9, 0→5, 39→91, 0→5) with the reason written at the top of that file and under each line. **This is an admission, and it is flagged to the owner, not hidden in a diff.** Landed as `d39eb4a` after a fast-forward onto `origin/main`, the whole local gate set (`mirror-gate.mjs` with `RUNNER_TEMP=/tmp`: 23 of 26 steps run, 23 passed) and one commit. A push touching only `scripts/` and `docs/` does not trigger `deploy-gate.yml` (its paths are `index.html`, `sw.js`, `field_utils.js`, `wrangler.jsonc`), so it was dispatched on `main` by hand and its run read (Results).
6. **OPEN, unblocked, its own commits: the same defect in two other client gates.** Census (`grep -rIn -F '\*[\s\S]*?\*'` over `scripts/`, `smoke.js`, `field_*.js`, `.github/` and `src/legacy/`, run 2026-12-08 on `c477090`): seven lines hold the block-comment regex. Four are CSS (`styleBlockOf` in this script, `unreferenced-css-check.mjs:92`, `derive-touched-selectors.mjs:45`, `smoke.js:3263`) and are not this class, since CSS has no `//` comment. Two are in this script: the markup rule kept on purpose (`stripMarkup`) and the legacy copy inside the self-test. **One is a JavaScript reader with the defect:** `scripts/check-v2-section-labels.mjs:44` (`.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')`, over the `FIELD_V2_SOURCES` object of `field.js`, where a `// /v2/*` comment would swallow keys, and a URL would be cut). **A second has it without the regex, so the grep cannot find it and it was found by reading:** `scripts/check-js-var-tokens.mjs` (a state machine that is not regex-aware, with an `isProseLine` backstop). Each moves onto `stripJsComments`, as its own commit, with a mutation that fails first. Doing it means the scanner leaves `check-chrome-inventory.mjs` for `scripts/lib/js-comments.mjs` (there is no `scripts/lib/` here yet; the relay has the precedent), so the oracle's `--module` and the harness's anchors move with it in the same change.
7. **THE OWNER'S, not built: should the glyphs be reduced?** The ratchet now sees 5 captioned emoji and 91 status glyphs it could not see. Whether to remove or replace them is a design decision under the unslop-ui checklist and is not made here. The ceilings sit at what is on the page, so no new one gets in unseen.

## 4. Done condition (artifacts, Rule 89)

1. `node scripts/check-chrome-inventory.mjs --self-test` prints `PASS  chrome inventory self-test: 0 failing`, preceded by 100 `PASS` lines.
2. `node scripts/check-chrome-inventory.mjs` exits 0 and prints `ok` on all 14 lines at 9 / 5 / 4 / 92 / 91 / 30 / 6 / 12 / 10 / 25 / 1 / 2 / 1 / 5, none marked `← lower this`, then `PASS  0 pattern(s) above their declared count`.
3. The Deploy gate on `main` for the landing commit (or a `workflow_dispatch` of it on `main`) concludes `success` and its step 27 ("Chrome inventory (unslop-ui checklist, ratcheted)") concludes `success`; the run id and the step's own log lines are written under Results.
4. In field-laboratory: `chrome-inventory-lexer-oracle-result-2026-12-08.txt` ends `PASS  scanner agrees with the parsers on 1365 of 1365 texts`, and `chrome-inventory-lexer-mutation-result-2026-12-08.txt` ends `RESULT  52 of 52 mutants as declared; anchors unique and applied 52 of 52; baseline clean`. The harness result records the script's sha256 (`fb06e1d5c870b685…`); `sha256sum scripts/check-chrome-inventory.mjs` of the landed file must begin with the same 16 characters.
5. `4d56897`'s deploy is read: the Deploy gate's later steps run for it (this is what the original change, the NBA box score from ESPN, was waiting on).

## 5. Not covered (Rule 91) and not to do

- **Coverage of the oracle:** compared 1,365 texts of 1,365, in 1,366 candidate files of the three repositories (7 of them HTML, holding 6 JavaScript `<script>` blocks): 1,363 parsed by espree and 2 TypeScript files by `@babel/parser`. The count is what the committed result printed on 2026-12-08 and moves with the repositories; it is not a standing claim. Earlier in the session the same run printed 1,363 of 1,364 and listed `field-laboratory/index.html <script #7>` as not parseable; that was the oracle's own extraction (Task 3), not the scanner.
- **Coverage of the harness:** 52 mutations, one per decision the scanner makes that I could name. It is not exhaustive and does not claim to be; four were found missing on the first run, which is the evidence that the first list was not complete either.
- **Known limits of the scanner**, stated in its own comment: a TypeScript non-null assertion before a division (`x! / y`) reads as the start of a regex, and `<!--` as a one-line comment in a classic script is not recognised. Neither occurs in the 28.5 MB the oracle read.
- **Equivalent mutant considered and dropped:** removing the `if (nested) fail(…)` end-of-input guard changes only which message a `${` left open produces, because the enclosing template then fails on the same input.
- **Not to do:** do not lower the declared numbers by deleting glyphs to make the old ceilings fit (the ceilings were wrong, not the page); do not raise `MAX_COMMENT_CHARS` without reading why the comment is that long.

## Results

**2026-12-08, Tasks 1 to 5.** Client `d39eb4a`; field-laboratory evidence `2474be32`.

- **Deploy gate, `workflow_dispatch` on `main` at `d39eb4a`: run 48139395818, `success`** (job 147736567611, started 2026-12-08T19:12:57Z). Step 27, "Chrome inventory (unslop-ui checklist, ratcheted)", `success`; its own lines, copied from the job log:

  ```
  PASS  chrome inventory self-test: 0 failing
    unslop-ui checklist, counted in index.html + 4 bundled source file(s)
    comments removed by the scanner: 11804 (782324 characters, longest 1270)
    ok    decorative-emoji      9  of 9
    ok    decorative-emoji-labelled    5  of 5
    ok    decorative-emoji-alone    4  of 4
    ok    flag-emoji           92  of 92
    ok    status-glyph         91  of 91
    ok    gradient             30  of 30
    ok    gradient-text         6  of 6
    ok    backdrop-filter      12  of 12
    ok    coloured-shadow      10  of 10
    ok    keyframes            25  of 25
    ok    icon-in-a-box         1  of 1
    ok    emoji-announced       2  of 2
    ok    glyph-ambiguity       1  of 1
    ok    glyph-singleton       5  of 5
  PASS  0 pattern(s) above their declared count
  ```

  Step 30, "Deploy to Cloudflare Workers", `success`. Step 31, "Confirm — assert the LIVE site actually serves this deploy": `✅ Deployed d39eb4a9e2fc5abf919f1f383c822bf92a0afb0c — live site confirmed serving 2026-12-08e (attempt 1)`. So `4d56897` (the NBA box score read from ESPN's summary through the relay, SW `2026-12-08e`) is live. Its own Deploy gate had been red since 16:59Z because step 27 stops everything after it; nothing about the page changed between.
- The push-triggered `chrome inventory` workflow, run 48139331562, `success`.
- Local gates before the push: `--self-test` 0 failing; the live run exit 0 at 9 / 5 / 4 / 92 / 91 / 30 / 6 / 12 / 10 / 25 / 1 / 2 / 1 / 5; `mirror-gate.mjs` 23 of 26 steps run, 23 passed, 0 failed (the 3 not run write to the repo or need a secret); the pre-commit hook (smoke, per-day invariants, units, ESLint on errors, uPlot CSS drift, generated-artifact check); the pre-push Rule 99 ratchet.
- **The scanner's text on `main` is the text the harness was run against:** the harness result records script sha256 `fb06e1d5c870b685…`, and `sha256sum scripts/check-chrome-inventory.mjs` at `d39eb4a` begins `fb06e1d5c870b685`.
- Oracle against the merged trees afterwards (two files from another session's `5676868` and `5e7bfb8` had joined the corpus): 1,367 of 1,367 texts, 96,982 comments, 0 mismatches, run uncommitted. The committed result is the one beside the harness run (1,365 of 1,365): the count moves with the repositories, as the oracle's coverage line says.

**Open after this entry:** Task 6, and Task 7 (the owner's).
