// The JavaScript comment scanner, shared by the client's gates.
//
// It was written inside scripts/check-chrome-inventory.mjs on 2026-12-08 and moved here the same day
// (docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md, Task 6), so that the other gates that read
// JavaScript can stop carrying a hand-written comment stripper of their own. MOVED, NOT REWRITTEN: the code
// below is the code field-laboratory's parity oracle and Rule 90 harness were run against.
//
// NO IMPORTS, NO DEPENDENCIES. deploy-gate.yml runs the chrome inventory before `npm ci`, and this file is
// part of that step. The scanner's self-test is the self-test of scripts/check-chrome-inventory.mjs
// (`node scripts/check-chrome-inventory.mjs --self-test`), and .github/workflows/chrome-inventory.yml runs
// it when this file changes.

// ── comments, found by lexing ────────────────────────────────────────────────

/// A COMMENT IS A LEXICAL FACT, so it is found by LEXING, not by pairing
/// delimiters.
///
/// The stripper this replaces was three regexes and a line filter, and its block
/// rule — `/\/\*[\s\S]*?\*\//g` — pairs the first `/*` it meets with the next
/// `*/` ANYWHERE after it. It cannot tell a `/*` that opens a comment from one
/// inside a `//` comment, a string or a regular expression, and this page is
/// full of the first of those: `// BDL /bdl/* relay`, `// Relay live — /atp/*
/// route`, `// Source: api-web.nhle.com via /nhl/* relay route`. Each opened a
/// "block comment" that closed 53,401 to 258,734 characters later, in an
/// unrelated `/* … */` further down, and everything between — real code, with
/// real glyphs in it — was deleted before anything was counted.
///
/// That stays invisible while the swallowed regions stay the same. It stopped
/// on 2026-12-08: the commit that moved the NBA box score to ESPN deleted two
/// comments (`// NBA CDN live data relay — /nba/* route …` and `// NBA CDN
/// activation: add /nba-live/* route …`) that had each opened one of those
/// spans, five became four, a different set of regions was swallowed, and the
/// ratchet went red on glyphs no commit had added: decorative emoji 8 over 4,
/// status glyphs 49 over 39. Counted by the scanner below, the parent and that
/// commit hold the same glyphs on every line. On that day the page held 91 status
/// glyphs where this file had been declaring 39 — it was blind to 52 of them, and
/// WHICH 52 depended on where the comments happened to pair.
///
/// So: walk the source once, and let a string, a template literal, a regular
/// expression and a comment each consume exactly what is theirs. `//` inside a
/// string is text. `/*` inside a regex class is text. `/*` inside a `//`
/// comment is part of that comment.
///
/// WHAT THE CHARACTERS ALONE CANNOT DECIDE is whether a `/` divides or opens a
/// regular expression. This uses the previous-token rule with the two
/// refinements that matter (`if (x) /re/`, and a block `}` against an object
/// `}`), and the claim that it is right rests on a measurement, not on the rule:
/// field-laboratory's outbox/chrome-inventory-lexer-oracle-2026-12-08.mjs compares
/// every comment this finds in every JavaScript, TypeScript and JSX source of the
/// three repositories, and in every <script> block of their pages, with the ones
/// espree and @babel/parser find — start and end offsets, not counts — and prints
/// how many texts and comments it compared and how many differ. Its output is
/// committed beside it as chrome-inventory-lexer-oracle-result-2026-12-08.txt; the
/// figures are not repeated here, because this file is one of the texts compared
/// and a count written into it is stale the moment it is written. The Rule 90
/// harness, chrome-inventory-lexer-mutation-2026-12-08.mjs, breaks this file and
/// scripts/check-chrome-inventory.mjs in copies, one defect per copy, and asks the
/// self-test (which lives in that script), the oracle and three live-run fixtures
/// to notice. Its first run missed four of the defects, which is
/// why four of the checks in the self-test of scripts/check-chrome-inventory.mjs hold the cases they do. Known limits: a
/// TypeScript non-null assertion in front of a division (`x! / y`) reads as the
/// start of a regex, and `<!--` as a one-line comment in a classic script is not
/// recognised.
///
/// WHEN IT CANNOT LEX, IT THROWS. An unterminated string, regex or comment, an
/// unbalanced bracket, input that ends inside a `${ }` — each means it lost sync,
/// and a measuring tool that guesses past that is the defect this exists to
/// remove. `jsx` turns on element parsing for `.jsx`/`.tsx` sources, where an
/// apostrophe in element text is not a string.
export class CommentScanError extends Error {
  constructor(what, src, at, where = '') {
    const line = src.slice(0, at).split('\n').length
    const near = src.slice(Math.max(0, at - 30), at + 50).replace(/\s+/g, ' ')
    super(`${where ? where + ': ' : ''}${what} at offset ${at} (line ${line}), near «${near}»`)
    this.name = 'CommentScanError'
  }
}

const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'])
const BLOCK_AFTER_WORD = new Set(['else', 'try', 'finally', 'do'])
const CONTROL_WORD = new Set(['if', 'while', 'for', 'with'])
const isSpace = c => c === 32 || (c >= 9 && c <= 13) || c === 0xA0 || c === 0xFEFF || c === 0x1680 ||
  (c >= 0x2000 && c <= 0x200A) || c === 0x2028 || c === 0x2029 || c === 0x202F || c === 0x205F || c === 0x3000
const isLineEnd = c => c === 10 || c === 13 || c === 0x2028 || c === 0x2029
const isDigit = c => c >= 48 && c <= 57
const isWordStart = c => (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 36 || c === 95 || c === 35 || (c > 127 && !isSpace(c))
const isWordPart = c => isWordStart(c) || isDigit(c)

/// Every comment in `src` as `[start, end)`, in source order.
export function jsCommentRanges(src, { jsx = false, where = '', stats = null } = {}) {
  const n = src.length
  const ranges = []
  let i = 0
  const code = k => src.charCodeAt(k)
  const fail = (what, at = i) => { throw new CommentScanError(what, src, Math.min(at, n), where) }

  const lineComment = () => { const s = i; i += 2; while (i < n && !isLineEnd(code(i))) i++; ranges.push([s, i]) }
  const blockComment = () => {
    const e = src.indexOf('*/', i + 2)
    if (e < 0) fail('unterminated block comment')
    ranges.push([i, e + 2]); i = e + 2
  }
  const scanString = q => {
    const s = i++
    for (;;) {
      if (i >= n) fail('unterminated string', s)
      const c = code(i)
      if (c === q) { i++; return }
      if (c === 92) { i += code(i + 1) === 13 && code(i + 2) === 10 ? 3 : 2; continue }
      if (c === 10 || c === 13) fail('unterminated string', s)
      i++
    }
  }
  const scanRegex = () => {
    const s = i++
    let inClass = false
    for (;;) {
      if (i >= n || isLineEnd(code(i))) fail('unterminated regular expression', s)
      const c = code(i)
      if (c === 92) { i += 2; continue }
      if (c === 91) inClass = true
      else if (c === 93) inClass = false
      else if (c === 47 && !inClass) { i++; break }
      i++
    }
    while (i < n && isWordPart(code(i))) i++                 // the flags
  }
  const scanNumber = () => {
    let dot = false
    if (code(i) === 46) { dot = true; i++ }
    while (i < n) {
      const c = code(i)
      if (isWordPart(c)) i++
      else if (c === 46 && !dot) { dot = true; i++ }
      else break
    }
  }
  const scanTemplate = () => {                               // i is just past the opening backtick
    const s = i - 1
    for (;;) {
      if (i >= n) fail('unterminated template literal', s)
      const c = code(i)
      if (c === 96) { i++; return }
      if (c === 92) { i += 2; continue }
      if (c === 36 && code(i + 1) === 123) { i += 2; scanCode(true); continue }
      i++
    }
  }
  const skipTagTrivia = () => {                              // whitespace and comments between the parts of a JSX tag
    for (;;) {
      const c = code(i)
      if (isSpace(c)) i++
      else if (c === 47 && code(i + 1) === 47) lineComment()
      else if (c === 47 && code(i + 1) === 42) blockComment()
      else return
    }
  }
  const scanJsx = () => {                                    // i is at the `<` that opens an element or a fragment
    const s = i++
    skipTagTrivia()
    if (code(i) !== 62) {                                    // an element: a name, then attributes
      while (i < n && (isWordPart(code(i)) || code(i) === 46 || code(i) === 58 || code(i) === 45)) i++
      for (;;) {
        skipTagTrivia()
        if (i >= n) fail('unterminated JSX tag', s)
        const c = code(i)
        if (c === 47 && code(i + 1) === 62) { i += 2; return }                    // />
        if (c === 62) break                                                        // >
        if (c === 123) { i++; scanCode(true); continue }                           // {...spread}
        if (!(isWordStart(c) || c === 45)) fail('unexpected character in a JSX tag')
        while (i < n && (isWordPart(code(i)) || code(i) === 45 || code(i) === 58)) i++
        skipTagTrivia()
        if (code(i) !== 61) continue                                               // a bare attribute
        i++
        skipTagTrivia()
        const v = code(i)
        if (v === 34 || v === 39) {                                                // a JSX string takes no escapes
          const e = src.indexOf(src[i], i + 1)
          if (e < 0) fail('unterminated JSX attribute string')
          i = e + 1
        } else if (v === 123) { i++; scanCode(true) }
        else if (v === 60) scanJsx()
        else fail('unexpected JSX attribute value')
      }
    }
    i++                                                      // the `>` that ends the opening tag
    for (;;) {                                               // children: text, {expressions}, elements, then </…>
      while (i < n && code(i) !== 60 && code(i) !== 123) i++
      if (i >= n) fail('unterminated JSX element', s)
      if (code(i) === 123) { i++; scanCode(true); continue }
      if (code(i + 1) === 47) {
        const e = src.indexOf('>', i)
        if (e < 0) fail('unterminated JSX closing tag')
        i = e + 1
        return
      }
      scanJsx()
    }
  }

  /// One nesting level: the top, a `${ … }` substitution, or a JSX `{ … }`.
  /// Returns just past the `}` that closes a nested level.
  const scanCode = nested => {
    const open = []                                          // `(` `[` `{`, with what the next `/` needs once it closes
    let pk = 'S', pt = '', pf = false                        // previous token: kind, text, flag
    //   S start   P punctuator   W word   N a value (number, string, template, regex, `]`, JSX, ++/--)
    //   )  pf: closes the `(` of if/while/for/with    }  pf: closes a block rather than an object
    //   W  pf: a property name (after `.`), so never a keyword
    const regexOk = () => pk === 'S' || pk === 'P' || (pk === 'W' && !pf && REGEX_AFTER_WORD.has(pt)) || ((pk === ')' || pk === '}') && pf)
    for (;;) {
      if (i >= n) {
        if (nested) fail('input ends inside a ${ } substitution or a JSX { } container')
        if (open.length) fail(`input ends with ${open.length} unclosed bracket(s)`)
        return
      }
      const c = code(i)
      if (isSpace(c)) { i++; continue }
      if (c === 47) {
        const d = code(i + 1)
        if (d === 47) { lineComment(); continue }
        if (d === 42) { blockComment(); continue }
        if (regexOk()) { scanRegex(); pk = 'N'; continue }
        i += d === 61 ? 2 : 1; pk = 'P'; pt = '/'; pf = false; continue
      }
      if (c === 34 || c === 39) { scanString(c); pk = 'N'; continue }
      if (c === 96) { i++; scanTemplate(); pk = 'N'; continue }
      if (isDigit(c) || (c === 46 && isDigit(code(i + 1)))) { scanNumber(); pk = 'N'; continue }
      if (isWordStart(c)) {
        const s = i++
        while (i < n && isWordPart(code(i))) i++
        pf = pk === 'P' && (pt === '.' || pt === '?.')
        pk = 'W'; pt = src.slice(s, i)
        continue
      }
      switch (c) {
        case 40: open.push({ ch: 40, f: pk === 'W' && !pf && CONTROL_WORD.has(pt) }); i++; pk = 'P'; pt = '('; pf = false; break
        case 41: { const o = open.pop(); if (!o || o.ch !== 40) fail('unbalanced ")"'); i++; pk = ')'; pf = o.f; break }
        case 91: open.push({ ch: 91, f: false }); i++; pk = 'P'; pt = '['; pf = false; break
        case 93: { const o = open.pop(); if (!o || o.ch !== 91) fail('unbalanced "]"'); i++; pk = 'N'; break }
        case 123: {
          const block = pk === 'S' || pk === ')' || pk === '}' ||
            (pk === 'P' && (pt === '=>' || pt === ';' || pt === '{')) ||
            (pk === 'W' && !pf && (BLOCK_AFTER_WORD.has(pt) || !REGEX_AFTER_WORD.has(pt)))
          open.push({ ch: 123, f: block }); i++; pk = 'P'; pt = '{'; pf = false; break
        }
        case 125: {
          const o = open.pop()
          if (!o && nested) { i++; return }
          if (!o || o.ch !== 123) fail('unbalanced "}"')
          i++; pk = '}'; pf = o.f; break
        }
        case 60:
          if (jsx && regexOk() && (isWordStart(code(i + 1)) || code(i + 1) === 62)) { scanJsx(); pk = 'N'; break }
          i++; pk = 'P'; pt = '<'; pf = false; break
        case 61: if (code(i + 1) === 62) { i += 2; pt = '=>' } else { i++; pt = '=' } pk = 'P'; pf = false; break
        case 43: case 45:
          if (code(i + 1) === c) { i += 2; pk = 'N' } else { i++; pk = 'P'; pt = String.fromCharCode(c); pf = false }
          break
        case 63: if (code(i + 1) === 46 && !isDigit(code(i + 2))) { i += 2; pt = '?.' } else { i++; pt = '?' } pk = 'P'; pf = false; break
        case 46: if (code(i + 1) === 46 && code(i + 2) === 46) { i += 3; pt = '...' } else { i++; pt = '.' } pk = 'P'; pf = false; break
        default: i++; pk = 'P'; pt = String.fromCharCode(c); pf = false
      }
    }
  }

  if (code(0) === 35 && code(1) === 33) while (i < n && !isLineEnd(code(i))) i++      // a hashbang line
  scanCode(false)
  if (stats) for (const [a, b] of ranges) {
    stats.comments++; stats.chars += b - a
    if (b - a > stats.longest) stats.longest = b - a
  }
  return ranges
}

/// `src` with each comment replaced by one space — a space and not nothing, so
/// `a/* c */b` does not become the single word `ab`.
export function stripJsComments(src, opts) {
  let out = '', p = 0
  for (const [a, b] of jsCommentRanges(src, opts)) { out += src.slice(p, a) + ' '; p = b }
  return out + src.slice(p)
}

/// The longest comment ever found on this page is 863 characters. A "comment"
/// ten times that is the scanner having lost its place, not a comment, and this
/// is the line that turns the 2026-12-08 failure — 258,734 characters deleted
/// without a word — into a red run that says so.
export const MAX_COMMENT_CHARS = 10000
export function commentSanity(stats, max = MAX_COMMENT_CHARS) {
  return stats.longest > max
    ? `the longest comment removed is ${stats.longest} characters, over the ${max} limit. A real comment that long can raise MAX_COMMENT_CHARS in scripts/lib/js-comments.mjs; anything else means the scanner lost sync and swallowed code.`
    : null
}
