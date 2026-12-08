#!/usr/bin/env node
// The unslop-ui checklist, counted and ratcheted. Not banned.
//
// WHY A RATCHET AND NOT A BAN
//
// field-laboratory ran the `unslop-ui` skill against its own page on 2026-08-26
// and found five defects. This repository was audited the same night and the
// numbers are a different order of magnitude:
//
//   decorative emoji        289   (79 distinct, plus 102 flags and 107 status glyphs)
//   linear/radial-gradient   34
//   backdrop-filter          14
//   gradient text             4
//   coloured box-shadow      10 of 23
//   @keyframes               25
//
// A check demanding zero would be red from the moment it shipped, and a red
// check nobody can make green is a check that gets deleted — the same reasoning
// `docs/exposed-secrets.sha256` states for the shared secret it cannot yet
// remove. So this records what is here and fails only on GROWTH.
//
// AND SEVERAL OF THESE ARE DEFENSIBLE, which is the other half of why it does
// not ban. All fourteen `backdrop-filter` uses are on overlay surfaces —
// `.controls`, `.bottom-sheet`, `.mv-panel`, `#field-attention-bar`, `.legend`,
// `.pin-widget` — where a blur says "content is passing underneath", which is a
// real platform idiom rather than decoration. The 102 regional-indicator flags
// carry country identity in a global sports app. Neither is a defect this file
// should assert away; both are choices whose COUNT should be visible.
//
// What is not defensible is growth nobody noticed. That is what this stops.
//
// Usage:  node scripts/check-chrome-inventory.mjs [--self-test]

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const IS_MAIN = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
const SELF_TEST = IS_MAIN && process.argv.includes('--self-test')

const INVENTORY = 'docs/chrome-inventory.txt'

/// The stylesheet, which is everything between the first <style> and its close.
/// Counting gradients across the whole file would sweep up the JS that writes
/// them into inline styles, and those are a different question.
export function styleBlockOf(html) {
  const i = html.indexOf('<style>')
  const j = html.indexOf('</style>', i)
  if (i < 0 || j < 0) return ''
  // COMMENTS STRIPPED, and the reason is a real miscount. Deleting three
  // `linear-gradient` underlines on 2026-08-26 dropped the count by two,
  // because the comment written where they had been says the word
  // `linear-gradient` while explaining their removal. The counter was measuring
  // MENTIONS, so documenting a deletion partly undid it, and a commented-out
  // rule would have counted as a live one. The laboratory's own CSS parser
  // strips comments for the same reason, in the same words.
  return html.slice(i + 7, j).replace(/\/\*[\s\S]*?\*\//g, '')
}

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
/// harness, chrome-inventory-lexer-mutation-2026-12-08.mjs, breaks this file in
/// copies, one defect per copy, and asks the self-test, the oracle and three
/// live-run fixtures to notice. Its first run missed four of the defects, which is
/// why four of the checks below hold the cases they do. Known limits: a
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
    ? `the longest comment removed is ${stats.longest} characters, over the ${max} limit. A real comment that long can raise MAX_COMMENT_CHARS in scripts/check-chrome-inventory.mjs; anything else means the scanner lost sync and swallowed code.`
    : null
}

/// MARKUP KEEPS THE RULE IT ALWAYS HAD: text between elements is not JavaScript,
/// so only `/* … */` blocks and a line whose TRIMMED START is `//` or `*` go. A
/// naive `//` strip would eat every `https://` in the file, which is the kind of
/// over-reach this whole audit has been undoing. An HTML comment goes wherever it
/// opens outside a script — including one that wraps a whole `<script>`.
const stripMarkup = t => t
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .split('\n').filter(l => !/^\s*(\/\/|\*(?!\/))/.test(l)).join('\n')

const JS_TYPE = /^(?:|module|(?:text|application)\/(?:x-)?(?:java|ecma)script|text\/(?:jscript|livescript))$/i
const isJsScript = open => {
  const m = open.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i)
  return JS_TYPE.test(m ? (m[1] ?? m[2] ?? m[3]).trim() : '')
}
const PAGE_TOKEN = /<!--[\s\S]*?-->|(<script\b[^>]*>)([\s\S]*?)(<\/script\s*>)/gi

/// A page's comments: HTML comments and markup by the markup rule, the body of
/// every JavaScript `<script>` by the scanner. One pass, left to right, so a
/// `<!--` inside a script string is not an HTML comment and a `<script>` inside
/// an HTML comment is not a script — the two things the old order got wrong.
export function stripPageComments(text, stats = null) {
  let out = '', pos = 0
  for (const m of text.matchAll(PAGE_TOKEN)) {
    out += stripMarkup(text.slice(pos, m.index))
    out += m[1] === undefined ? ' '
      : m[1] + (isJsScript(m[1])
        ? stripJsComments(m[2], { stats, where: `the <script> element at body offset ${m.index}` })
        : stripMarkup(m[2])) + m[3]
    pos = m.index + m[0].length
  }
  return out + stripMarkup(text.slice(pos))
}

/// The body, for anything about rendered content rather than rules.
///
/// UNICODE ESCAPES ARE DECODED FIRST, and that is not cosmetic. `SPORT_META`
/// held eight sport emoji written as `\u{1F3C0}` rather than as characters, and
/// every count in this file walked straight past them — sixteen glyphs the
/// ratchet could not see. A number that can be grown by choosing a different
/// spelling of the same character is not a ratchet.
///
/// Both forms are decoded. Anything outside the emoji ranges is unaffected,
/// because the counters filter on codepoint afterwards regardless.
/// COMMENTS ARE STRIPPED HERE FOR THE REASON THEY ARE STRIPPED FROM THE
/// STYLESHEET: a counter that reads prose ABOUT the page is measuring mentions.
/// `styleBlockOf` learned this when deleting three gradient underlines dropped
/// the gradient count by two — the comment explaining the deletion says
/// `linear-gradient`. The body had the same exposure and 20 instances of it: a
/// comment naming a pictograph it is explaining the removal of counted as a
/// pictograph on the page.
///
/// Until 2026-12-08 this was conservative on purpose — only a line whose trimmed
/// start was `//` or `*`, plus `/* ... */` blocks — because a naive `//` strip
/// eats every `https://`. That is still the rule for MARKUP (`stripMarkup`). It
/// was never a rule that could be applied to JavaScript, and applying it there
/// is what swallowed up to 258,734 characters at a time: every `<script>` body
/// now goes to the scanner above, which knows a URL in a string from a comment,
/// so a trailing `code(); // ✓ done` stops counting too, which the line rule
/// could not do without eating every `https://`.
export function bodyOf(html, stats = null) {
  const i = html.indexOf('<body')
  if (i < 0) return ''
  return stripPageComments(html.slice(i), stats).replace(/\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})/g,
    (m, a, b) => { const cp = parseInt(a || b, 16)
                   return cp > 0x10FFFF ? m : String.fromCodePoint(cp) })
}

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/gu
const FLAG = c => { const p = c.codePointAt(0); return p >= 0x1F1E6 && p <= 0x1F1FF }
const STATUS = new Set(['✓', '✕', '✔', '✖', '⚠', '★', '☆'])

/// The delimiters that bound a literal. `<` and `>` end an HTML text node; the
/// three quote characters end a JS string; `{` and `}` end a template segment,
/// which is the conservative call — `${x}` might interpolate a label or might
/// interpolate a score, so it is not counted as a label either way.
const DELIM = /[<>`'"\n{}]/

/// The literal an emoji sits inside, which is the unit the redundancy test needs.
export function spanAround(s, i) {
  let a = i; while (a > 0 && !DELIM.test(s[a - 1])) a--
  let b = i; while (b < s.length && !DELIM.test(s[b])) b++
  return s.slice(a, b)
}

/// THE SIBLING-ELEMENT CASE, which the literal rule alone could not see.
///
/// `<span class="desk-card-label-icon">📋</span>FIELD Brief` puts the pictograph
/// in its own element and the label in the next one. By the literal rule the
/// glyph is ALONE — nothing in `📋` is a word — and the note on
/// docs/chrome-inventory.txt said so out loud: "SOURCE ADJACENCY, NOT RENDERED".
/// That under-claim was deliberate and it was also wrong about fifteen real
/// cases across three named icon slots.
///
/// This closes it WITHOUT reaching into JavaScript, where a forward scan would
/// hit identifiers and call almost everything labelled. It fires only when the
/// emoji's literal is a genuine HTML text node — bounded by `>` and `<` — and
/// then walks forward past at most three tags and whitespace-only nodes looking
/// for the first real text. That is the DOM's own definition of "the next thing
/// a reader sees", not a proximity guess.
export function labelledBySibling(body, i) {
  // The emoji's own text node must be delimited by tags on both sides.
  let a = i; while (a > 0 && body[a-1] !== '>' && body[a-1] !== '<') a--
  if (a === 0 || body[a-1] !== '>') return false
  let b = i; while (b < body.length && body[b] !== '<' && body[b] !== '>') b++
  if (b >= body.length || body[b] !== '<') return false
  let k = b, tags = 0
  while (k < body.length && tags <= 3) {
    if (body[k] === '<') {                       // skip a tag
      const close = body.indexOf('>', k)
      if (close < 0) return false
      k = close + 1; tags++
      continue
    }
    const next = body.indexOf('<', k)
    const text = body.slice(k, next < 0 ? body.length : next)
    if (text.trim()) return /[A-Za-z]{3,}/.test(text)   // first real text decides
    if (next < 0) return false
    k = next
  }
  return false
}

/// Split, because these are three different findings wearing one character class.
/// A country flag beside a fixture is data; `📺` in a tinted box is decoration;
/// `✓` standing in for a checkmark icon is somewhere between.
///
/// AND THE DECORATIVE CLASS SPLITS AGAIN, which is the point of this function.
/// The unslop-ui checklist states its own test for an icon: "Remove all
/// decorative icons. Does the UI lose any information?" That was read as a
/// judgement call for weeks and so nothing happened to a count of 288. It is a
/// string operation. An emoji whose own literal also contains a word cannot be
/// carrying information that word does not already carry — `📰 Desk` loses
/// nothing when the pictograph goes, and the check can say so without an
/// opinion. An emoji standing alone in its literal might be load-bearing, so it
/// is counted separately and left to a human.
///
/// WHAT THIS MEASURES IS SOURCE ADJACENCY, NOT RENDERED ADJACENCY. A sport-icon
/// map value (`{ nba: '🏀' }`) is alone in its literal and may still be rendered
/// beside a label. That direction is deliberate: the labelled count is the one
/// used to justify deletions, so it under-claims rather than over-claims.
export function emojiCensus(body) {
  const out = { flags: 0, status: 0, decorative: 0, labelled: 0, alone: 0, distinct: new Set() }
  for (const m of body.matchAll(EMOJI)) {
    const c = m[0]
    if (FLAG(c)) out.flags++
    else if (STATUS.has(c)) out.status++
    else {
      out.decorative++; out.distinct.add(c)
      if (/[A-Za-z]{3,}/.test(spanAround(body, m.index)) || labelledBySibling(body, m.index)) out.labelled++
      else out.alone++
    }
  }
  return out
}

/// WHAT A SCREEN READER SAYS, which is a sharper question than "is this slop".
///
/// Every check above asks some form of "does this look like decoration", and
/// each one had to be argued into a measurement. The accessibility tree asks a
/// different question with a built-in answer: what does this element ANNOUNCE?
///
/// A captioned emoji announces nothing extra — the label speaks. An uncaptioned
/// one with no `aria-hidden` IS its own accessible name, so the page says "fire"
/// where a sighted reader sees a tier marker, and "blue circle" where the source
/// data said `tier === 'elite'`.
///
/// Two remedies, no taste involved: give it a real text alternative (which makes
/// it captioned, and then usually deletable), or hide it from the tree.
///
/// The lookback is bounded and deliberately crude — the nearest opening tag
/// within 200 characters. A wider window would start crediting an `aria-hidden`
/// on an unrelated ancestor, which is the direction that produces a false green.
export function announcedEmoji(body) {
  const out = []
  for (const m of body.matchAll(EMOJI)) {
    const c = m[0]
    if (FLAG(c) || STATUS.has(c)) continue
    if (/[A-Za-z]{3,}/.test(spanAround(body, m.index)) || labelledBySibling(body, m.index)) continue
    const back = body.slice(Math.max(0, m.index - 200), m.index)
    const tag = back.lastIndexOf('<')
    const attrs = tag < 0 ? '' : back.slice(tag)
    // AN aria-label ON THE ELEMENT IS THE STRONGEST REMEDY, not a missing one.
    // It REPLACES the accessible name outright, so an icon-only button reading
    // `<button aria-label="Pin game to widget" ...>[pushpin]</button>` announces
    // the sentence, never the glyph. The first version of this check credited
    // only aria-hidden and flagged four such buttons — the pin, star, calendar
    // and share controls — which are the best-behaved elements on the page.
    // `title` counts for the same reason: it is the fallback accessible name
    // when nothing else supplies one.
    if (/aria-hidden\s*=\s*["']?true/.test(attrs) || /role\s*=\s*["']?presentation/.test(attrs)
        || /aria-label\s*=\s*["'][^"']{2,}/.test(attrs) || /title\s*=\s*["'][^"']{2,}/.test(attrs)) continue
    out.push(c)
  }
  return out
}

/// The nearest identifier a glyph is assigned to, which is the closest thing to
/// "what this one means" available without running the page.
const CONTEXT_OF = (body, i) => {
  const back = body.slice(Math.max(0, i - 300), i)
  const m = [...back.matchAll(/([A-Za-z_]\w{2,})\s*[:=]/g)].pop()
  return m ? m[1] : '(bare)'
}

/// ONE GLYPH, MANY MEANINGS — the mirror of the test that ended SPORT_ICONS.
///
/// That map died because one glyph covered many KEYS: four English competitions
/// shared a flag, so it could not discriminate between the chips it labelled.
/// This is the same test pointed the other way. A glyph used in seven unrelated
/// contexts means seven things, which is none of them.
///
/// Counted only over UNCAPTIONED glyphs. A captioned one takes its meaning from
/// the words beside it, so reuse there is not ambiguity.
export function glyphContexts(body) {
  const by = new Map()
  for (const m of body.matchAll(EMOJI)) {
    const c = m[0]
    if (FLAG(c) || STATUS.has(c)) continue
    if (/[A-Za-z]{3,}/.test(spanAround(body, m.index)) || labelledBySibling(body, m.index)) continue
    if (!by.has(c)) by.set(c, new Set())
    by.get(c).add(CONTEXT_OF(body, m.index))
  }
  return by
}
/// A GLYPH USED EXACTLY ONCE IS A WORD INVENTED FOR ONE SENTENCE.
///
/// The 146 captioned emoji are not defects by any test in this file — each has
/// its words beside it, which is the checklist's own bar. But 55 distinct
/// glyphs is a vocabulary, and 25 of them appear a single time. A reader cannot
/// learn a symbol they will see once, so a singleton is carrying no meaning the
/// caption is not already carrying, and it is the half of the 146 with an
/// argument behind it rather than a taste behind it.
///
/// Counted over CAPTIONED glyphs only — the uncaptioned ones are the
/// emoji-announced line's business, and counting them twice would make two
/// lines move for one edit.
export function singletonGlyphs(body) {
  const freq = new Map()
  for (const m of body.matchAll(EMOJI)) {
    const c = m[0]
    if (FLAG(c) || STATUS.has(c)) continue
    if (!(/[A-Za-z]{3,}/.test(spanAround(body, m.index)) || labelledBySibling(body, m.index))) continue
    freq.set(c, (freq.get(c) || 0) + 1)
  }
  return [...freq].filter(([, n]) => n === 1).map(([c]) => c)
}

export const worstGlyphAmbiguity = body =>
  [...glyphContexts(body).values()].reduce((n, s) => Math.max(n, s.size), 0)

/// A shadow is "coloured" when its colour is a hex or an rgb(a) whose channels
/// are not all near-zero. A black shadow at low alpha is elevation; a violet one
/// is decoration, and the checklist names exactly that difference.
export function colouredShadows(css) {
  let n = 0
  for (const m of css.matchAll(/box-shadow:([^;}]*)/g)) {
    const v = m[1]
    if (/#[0-9a-f]{3,8}/i.test(v)) { n++; continue }
    for (const c of v.matchAll(/rgba?\(([^)]*)\)/g)) {
      const [r, g, b] = c[1].split(',').map(Number)
      if ([r, g, b].some(x => x > 40)) { n++; break }
    }
  }
  return n
}

/// CHECKLIST ITEM 2, MADE MECHANICAL. "NEVER wrap icons in a colored
/// rounded-square/circle container unless it is an avatar or app icon."
///
/// The shape is specific enough to detect: a small square box (both dimensions
/// set, within 4px of each other, at most 56px), a corner radius, a real fill,
/// and flex centring. `.media-icon`, `.s-icon`, `.field-desk-icon` and
/// `.streaming-icon` all matched — four instances of one pattern, each holding a
/// pictograph immediately beside its own text label.
///
/// A FILL THAT IS `none` IS NOT A COLOURED BOX, and the first version of this
/// missed that: `/background/` matches `background:none`, so `.date-nav-btn` —
/// a bordered `<` control with no fill at all — read as a violation. The
/// checklist says "colored", and an unfilled control is not the pattern.
///
/// The avatar carve-out is the checklist's own and is NOT applied by name here.
/// `.team-logo-txt` is a 22px circle holding a team's initials when its logo
/// image fails to load, which is exactly an avatar — so it is COUNTED, and the
/// declared maximum in the inventory says so in words. An allowlist keyed on a
/// class name would hide the next one that quietly joined it.
export function iconBoxes(css) {
  const out = []
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].replace(/\s+/g, ' ').trim(), b = m[2]
    const w = /(?:^|;)\s*width:\s*(\d+)px/.exec(b), h = /(?:^|;)\s*height:\s*(\d+)px/.exec(b)
    if (!w || !h) continue
    const W = +w[1], H = +h[1]
    if (W > 56 || H > 56 || Math.abs(W - H) > 4) continue
    if (!/border-radius/.test(b)) continue
    const fill = /(?:^|;)\s*background(?:-color|-image)?:\s*([^;]+)/.exec(b)
    if (!fill || /^\s*(none|transparent|inherit|initial)\s*$/.test(fill[1])) continue
    if (!/align-items:\s*center/.test(b) && !/justify-content:\s*center/.test(b)) continue
    out.push(sel)
  }
  return out
}

/// THE FILES esbuild BUNDLES THAT index.html DOES NOT CONTAIN.
///
/// Every count in this file read index.html alone until 2026-08-27, which meant
/// `src/solid/ambient-island.jsx` and `src/debrief/index.ts` were invisible to
/// all of them — bundled into the deploy, emitting chrome onto the page, and
/// covered by no line here. `unreferenced-css-check.mjs` had already learned
/// this the hard way: scanning index.html alone reported 105 dead classes, 52
/// of which those two files emit.
///
/// The gap was stated in docs/chrome-inventory.txt rather than closed, and four
/// captioned glyphs in the JSX were swept by hand-running the tool. Stating a
/// gap is not closing it, so this closes it.
///
/// Read as EXTRA BODY, not as extra markup: these files carry no <style> block,
/// so the CSS counters are unaffected and only the glyph counts move.
export function bundledSources(root = 'src') {
  const out = []
  const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name)
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'legacy') walk(p); continue }
    if (/\.(jsx|tsx|ts)$/.test(e.name)) out.push(p)
  } }
  try { walk(root) } catch { /* no src/ — the counters still work on the page alone */ }
  return out
}

/// An extra body is a string (JavaScript or TypeScript source) or
/// `{ text, jsx, name }`. It is read by the same scanner as a page script, so a
/// source it cannot lex throws and says which one, rather than being counted on
/// a guess.
export function countsFor(html, extraBodies = [], stats = null) {
  const css = styleBlockOf(html)
  // `src/legacy/field.js` is deliberately NOT in the extra list: sync-source
  // writes it into index.html's script block verbatim, so counting it again
  // would double every glyph in the largest file in the repo.
  const strip = e => typeof e === 'string'
    ? stripJsComments(e, { stats })
    : stripJsComments(e.text, { jsx: !!e.jsx, where: e.name, stats })
  const body = bodyOf(html, stats) + extraBodies.map(e => '\n' + strip(e)).join('')
  const e = emojiCensus(body)
  const n = (re, s) => (s.match(re) || []).length
  return {
    'decorative-emoji': e.decorative,
    'decorative-emoji-labelled': e.labelled,
    'decorative-emoji-alone': e.alone,
    'flag-emoji': e.flags,
    'status-glyph': e.status,
    'gradient': n(/linear-gradient|radial-gradient/g, css),
    'gradient-text': n(/background-clip:\s*text|-webkit-background-clip/g, css),
    'backdrop-filter': n(/backdrop-filter/g, css),
    'coloured-shadow': colouredShadows(css),
    'keyframes': n(/@keyframes/g, css),
    'icon-in-a-box': iconBoxes(css).length,
    'emoji-announced': announcedEmoji(body).length,
    'glyph-ambiguity': worstGlyphAmbiguity(body),
    'glyph-singleton': singletonGlyphs(body).length,
  }
}

/// `<max> <name>`, comments and blanks ignored. Same shape as
/// docs/exposed-secrets.sha256, deliberately — one ratchet format in this repo.
export function parseInventory(text) {
  const out = new Map()
  for (const line of text.split('\n')) {
    const t = line.replace(/#.*$/, '').trim()
    if (!t) continue
    const [max, name] = t.split(/\s+/)
    if (name) out.set(name, Number(max))
  }
  return out
}

// ── self-test ───────────────────────────────────────────────────────────────

if (SELF_TEST) {
  let failed = 0
  // `okOrFn` is a value or a function returning one. A function is run here, so
  // a check whose subject THROWS reads as a failing check with the reason, not as
  // a self-test that dies without saying which assertion it was in.
  const check = (label, okOrFn, detail = '') => {
    let ok
    try { ok = typeof okOrFn === 'function' ? okOrFn() : okOrFn }
    catch (e) { ok = false; detail = `threw ${e.name}: ${e.message}${detail ? ' — ' + detail : ''}` }
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok || !detail ? '' : `\n      → ${detail}`}`)
    if (!ok) failed++
  }

  check('styleBlockOf reads only the stylesheet',
    styleBlockOf('<style>.a{color:red}</style><body>linear-gradient</body>') === '.a{color:red}',
    'body content would be counted as CSS')
  // ── escapes are the same character ────────────────────────────────────────
  check('a braced unicode escape decodes before counting',
    bodyOf('<body>\\u{1F3C0}</body>') === '<body>\u{1F3C0}</body>',
    'SPORT_META spelled eight sport emoji this way and no counter saw them')
  check('a four-digit escape decodes too',
    bodyOf('<body>\\u26BE</body>') === '<body>\u26BE</body>')
  check('a line comment naming a glyph is not a glyph on the page',
    emojiCensus(bodyOf('<body>\n  // the 📰 Desk icon was deleted here\n</body>')).decorative === 0,
    'prose about a deletion counted as the thing deleted — the gradient bug, in the body')
  check('a block comment is stripped too',
    emojiCensus(bodyOf('<body>/* 📰 gone */</body>')).decorative === 0)
  check('an HTML comment is stripped',
    emojiCensus(bodyOf('<body><!-- 📰 gone --></body>')).decorative === 0)
  check('a URL is NOT eaten by the line-comment rule',
    bodyOf('<body>const u = "https://example.com/\u{1F4F0}"</body>').includes('https://example.com'),
    'a naive // strip would delete every URL in the file')
  check('real code on the page still counts',
    emojiCensus(bodyOf('<body><span>📰 Desk</span></body>')).decorative === 1)
  check('plain text is untouched',
    bodyOf('<body>plain text</body>') === '<body>plain text</body>')
  check('an out-of-range escape is left as written, not thrown on',
    bodyOf('<body>\\u{110000}</body>') === '<body>\\u{110000}</body>')
  check('and the census then COUNTS the decoded glyph',
    emojiCensus(bodyOf('<body>\\u{1F3C0}</body>')).decorative === 1,
    'decoding without counting would be a no-op')

  check('a file with no stylesheet yields empty, not the whole document',
    styleBlockOf('<body>x</body>') === '')
  check('a commented-out rule is not counted as a live one',
    styleBlockOf('<style>/* a{background:linear-gradient(red,blue)} */ b{color:red}</style>')
      .includes('linear-gradient') === false,
    'prose about a gradient would count as a gradient')
  check('...and prose ABOUT a deletion does not resurrect the count',
    countsFor('<style>/* linear-gradient underlines deleted */ a{color:red}</style><body></body>')
      .gradient === 0)

  const e = emojiCensus('<body>📺 ⚽ 🇪🇸 ✓ ✓ ⚠</body>')
  check('a flag is counted as a flag, not decoration', e.flags === 2 && e.decorative === 2,
    JSON.stringify({ flags: e.flags, decorative: e.decorative }))
  check('a status glyph is its own category', e.status === 3, String(e.status))
  check('plain prose counts nothing', emojiCensus('Rockies @ Diamondbacks 4-1').decorative === 0)

  // The labelled/alone split. Each of these fails if the span rule is wrong,
  // which is the only reason to write them — a classifier that cannot be made
  // to answer "alone" proves nothing when it answers "labelled".
  const lab = emojiCensus(`<body><a>📰 Desk</a></body>`)
  check('an emoji beside a word in its own literal is labelled',
    lab.labelled === 1 && lab.alone === 0, JSON.stringify({ l: lab.labelled, a: lab.alone }))
  const al = emojiCensus('<body><span>📰</span></body>')
  check('...and the same emoji alone in its literal is not',
    al.labelled === 0 && al.alone === 1, JSON.stringify({ l: al.labelled, a: al.alone }))
  // THIS CASE USED TO ASSERT THE OPPOSITE and failed the moment the sibling
  // rule shipped — correctly, because it was encoding the deliberate
  // under-claim rather than a property worth keeping. It conflated two facts.
  // They are tested separately now, and both still hold.
  check('the LITERAL rule still does not leak across a tag boundary',
    (() => { const h = '<body><span>📰</span><span>Desk</span></body>'
             return /[A-Za-z]{3,}/.test(spanAround(h, h.search(EMOJI))) === false })(),
    'spanAround read past the closing tag')
  check('...but the SIBLING rule labels it, which is what a reader actually sees',
    emojiCensus('<body><span>📰</span><span>Desk</span></body>').labelled === 1,
    'a captioned pictograph counted as standing alone')
  check('a two-letter word is not a label',
    emojiCensus('<body><span>📰 at</span></body>').alone === 1,
    "a unit or an initial would read as a label")
  check('an interpolation is not counted as a label',
    emojiCensus('<body>`${team} 🔥`</body>').alone === 1,
    '${x} may be a score; treating it as a label would over-claim')
  check('a JS string literal labels the same way an element does',
    emojiCensus(`<body>wcBtn.textContent = '⚽ Groups'</body>`).labelled === 1)
  check('the two halves always sum to the whole',
    (() => { const c = emojiCensus('<body><a>📰 Desk</a><span>🔥</span>🇪🇸✓</body>')
             return c.labelled + c.alone === c.decorative && c.decorative === 2 })(),
    'a decorative emoji fell out of both buckets')

  // ── icon-in-a-box, checklist item 2 ──────────────────────────────────────
  const B = css => iconBoxes(css)
  check('a small filled rounded flex-centred box IS the pattern',
    B('.x{width:30px;height:30px;border-radius:6px;background:rgba(1,2,3,.1);display:flex;align-items:center}').length === 1)
  check('an UNFILLED bordered control is not',
    B('.x{width:24px;height:24px;border-radius:4px;background:none;display:flex;align-items:center}').length === 0,
    'background:none matched /background/ and flagged .date-nav-btn')
  check('a box with no radius is not',
    B('.x{width:30px;height:30px;background:#111;display:flex;align-items:center}').length === 0)
  check('a wide box is not a square icon holder',
    B('.x{width:200px;height:30px;border-radius:6px;background:#111;display:flex;align-items:center}').length === 0)
  check('a large square is not either — 56px is the bar',
    B('.x{width:120px;height:120px;border-radius:6px;background:#111;display:flex;align-items:center}').length === 0)
  check('a filled rounded box that does NOT centre its content is not',
    B('.x{width:30px;height:30px;border-radius:6px;background:#111;display:block}').length === 0)
  check('the detector reports which selector, not just a count',
    B('.s-icon{width:32px;height:32px;border-radius:8px;background:#111;justify-content:center}')[0] === '.s-icon')

  // ── what a screen reader announces ───────────────────────────────────────
  const A = b => announcedEmoji(b)
  check('an uncaptioned, unhidden emoji is announced',
    A('<body><span>🔥</span></body>').length === 1)
  check('a captioned one is not — the label speaks',
    A('<body><span>🔥 Hot</span></body>').length === 0)
  check('a sibling-captioned one is not either',
    A('<body><span>🔥</span><span>Hot</span></body>').length === 0)
  check('aria-hidden on the enclosing tag clears it',
    A('<body><span aria-hidden="true">🔥</span></body>').length === 0)
  check('role=presentation clears it too',
    A("<body><span role='presentation'>🔥</span></body>").length === 0)
  check('aria-hidden="false" does NOT clear it',
    A('<body><span aria-hidden="false">🔥</span></body>').length === 1,
    'any aria-hidden attribute at all was being read as a pass')
  check('an aria-label replaces the accessible name, so the glyph never speaks',
    A('<body><button aria-label="Pin game to widget">📌</button></body>').length === 0,
    'an icon-only button with a real label is the best-behaved case, not a defect')
  check('a title also supplies an accessible name',
    A('<body><button title="Add to calendar">📅</button></body>').length === 0)
  check('an EMPTY aria-label does not clear it',
    A('<body><button aria-label="">📌</button></body>').length === 1,
    'matching the attribute name alone would pass an empty label')
  check('a flag is data, not an announcement defect',
    A('<body><span>🇪🇸</span></body>').length === 0)

  // ── one glyph, many meanings ─────────────────────────────────────────────
  check('one glyph in two contexts scores 2',
    worstGlyphAmbiguity('<body>tier = "🔥" peak = "🔥"</body>') === 2)
  check('one glyph in one context scores 1',
    worstGlyphAmbiguity('<body>tier = "🔥"</body>') === 1)
  check('a page with no uncaptioned glyph scores 0',
    worstGlyphAmbiguity('<body><span>🔥 Hot</span></body>') === 0,
    'a captioned glyph takes its meaning from its words; reuse there is not ambiguity')
  // ── a glyph used exactly once ────────────────────────────────────────────
  check('a captioned glyph appearing once is a singleton',
    singletonGlyphs('<body><span>🔥 Hot</span></body>').length === 1)
  check('...and appearing twice is not',
    singletonGlyphs('<body><span>🔥 Hot</span><span>🔥 Warm</span></body>').length === 0)
  check('an UNCAPTIONED singleton is the announce line\'s business, not this one',
    singletonGlyphs('<body><span>🔥</span></body>').length === 0,
    'one edit would move two ratchet lines')
  check('two different captioned glyphs are two singletons',
    singletonGlyphs('<body><span>🔥 Hot</span><span>📊 Chart</span></body>').length === 2)

  check('two different glyphs do not pool their contexts',
    worstGlyphAmbiguity('<body>a = "🔥" b = "📊"</body>') === 1)

  check('a black shadow is elevation, not decoration',
    colouredShadows('a{box-shadow:0 4px 24px rgba(0,0,0,.4)}') === 0)
  check('a violet shadow IS decoration',
    colouredShadows('a{box-shadow:0 0 12px rgba(167,139,250,.5)}') === 1)
  check('a hex shadow counts',
    colouredShadows('a{box-shadow:0 0 12px #a78bfa}') === 1)
  check('two rules with shadows count twice',
    colouredShadows('a{box-shadow:0 0 1px #fff}b{box-shadow:0 0 1px #f00}') === 2)

  const inv = parseInventory('# note\n\n  12  gradient   # why\n3 keyframes\n')
  // ── the corpus reaches past index.html ────────────────────────────────────
  // The input is JavaScript holding markup in a string, because that is what an
  // extra body IS — a .ts/.jsx module. It used to be bare markup, which only
  // worked while the extra bodies were read by regex; the scanner reads them as
  // the source files they are and refuses what is not.
  check('an extra body contributes its glyphs',
    countsFor('<body></body>', ['const h = "<span>📰</span>"'])['decorative-emoji'] === 1)
  check('with no extra bodies the count is the page alone',
    countsFor('<body><span>📰</span></body>')['decorative-emoji'] === 1)
  check('an extra body is comment-stripped like the page is',
    countsFor('<body></body>', ['// the 📰 icon went here'])['decorative-emoji'] === 0)
  check('an extra body does NOT feed the CSS counters',
    countsFor('<style>a{color:red}</style><body></body>',
              ['const g = "linear-gradient(red,blue)"']).gradient === 0,
    'a JS string mentioning a gradient would count as a stylesheet rule')
  check('bundledSources skips legacy/, which sync-source already copies in',
    bundledSources('src').every(f => !f.includes('legacy')),
    'field.js would be counted twice — once in the script block, once here')

  // ── comments are found by lexing, not by pairing (2026-12-08) ───────────────
  // `legacy` is the stripper this file shipped with. It lives HERE, in the test,
  // so that the incident below can show the old answer being wrong: a check
  // that has only ever passed has proven nothing.
  //
  // THE FIXTURES ARE CHOSEN SO THAT THE WRONG READING THROWS OR DIFFERS. A regex
  // holding `/*` makes a division reading open a comment that never closes; a
  // division followed by a string makes a regex reading eat the comment after it.
  // A case that both readings answer alike cannot tell them apart, and that was
  // true of the first draft of several of these.
  const legacy = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
    .split('\n').filter(l => !/^\s*(\/\/|\*(?!\/))/.test(l)).join('\n')
  const cm = (src, o) => jsCommentRanges(src, o).map(([a, b]) => src.slice(a, b))
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const refuses = f => { try { f() } catch (e) { return e instanceof CommentScanError } return false }
  const glyphs = h => emojiCensus(bodyOf(h)).status

  const incident = '<body><script>\n// glob src/*\nconst mark = "✓"\n/* real */\n</script></body>'
  check('THE INCIDENT: a /* inside a // comment does not open a block that swallows the code after it',
    () => glyphs(incident) === 1,
    'the glyph between the two comments was deleted before it was counted — 258,734 characters of that, on the real page')
  check('...and the stripper this replaced does lose it, so the case can fail',
    () => emojiCensus(legacy(incident)).status === 0,
    'if the old answer is no longer wrong here, this case no longer tests the incident')
  check('a trailing // comment naming a glyph is not a glyph on the page',
    () => glyphs('<body><script>const a = 1 // ✓ done\n</script></body>') === 0,
    'the line rule only dropped lines that START with //')
  check('a glyph in a string beside a comment is still counted',
    () => glyphs('<body><script>/* c */ const a = "✓" // ✓ ok\n</script></body>') === 1)
  check('a <!-- inside a script string is not an HTML comment',
    () => glyphs('<body><script>const o = "<!--"; const g = "✓"; const c = "-->"</script></body>') === 1,
    'an HTML-comment pairing across script text swallowed the code between the two strings')
  check('a <script> inside an HTML comment is not a script',
    () => glyphs('<body><!-- <script>const g = "✓"</script> --></body>') === 0)
  check('a module script is read like a classic one',
    () => glyphs('<body><script type="module">// src/*\nconst g = "✓"\n/* d */</script></body>') === 1)
  check('a script that is not JavaScript is read as markup, not lexed',
    () => bodyOf('<body><script type="text/template"><p>it\'s</p></script></body>').includes("it's"),
    'lexing a template as JavaScript would throw on the apostrophe')

  check('a /* inside a // comment is part of that comment',
    () => eq(cm('// glob src/*.js\nconst a = 1\n/* b */'), ['// glob src/*.js', '/* b */']))
  check('comment openers inside strings are text',
    () => eq(cm('const u = "http://x/*y*/"; // c'), ['// c']) && eq(cm("const s = 'it\\'s // not'; // c"), ['// c']))
  check('a regex class holding /* is a regex, not a comment',
    () => eq(cm('const r = /[/*]/g; // c'), ['// c']))
  check('an escaped slash in a regex is not a comment opener',
    () => eq(cm('s.replace(/\\/\\//g, "/") // c'), ['// c']))
  check('after a value a slash divides',
    () => eq(cm("x = a / 2 + 'x' // c"), ['// c']) && eq(cm("y = (a + b) / 2 + 'x' /* c */"), ['/* c */']) &&
          eq(cm("z = a[0] / 2 + 'x' // c"), ['// c']) && eq(cm("i++ / 2 + 'x' // c"), ['// c']) &&
          eq(cm("n = 1.5 / 2 + .5 / 2 + 'x' // c"), ['// c']) && eq(cm("n = f(x) / 2 + 'x' // c"), ['// c']) &&
          eq(cm('n = 1.5 / 2 + "http://x" // c'), ['// c']),
    'the last case is the one a number-is-not-a-value mutation cannot pass: read as a regex, the slash runs on into the // inside the string')
  check('after an operator, a keyword or an opening bracket a slash starts a regex',
    () => eq(cm('return /[/*]/.test(s) // c'), ['// c']) && eq(cm('f(/[/*]/, 1) // c'), ['// c']) &&
          eq(cm('x = /[/*]/ // c'), ['// c']) && eq(cm('typeof /[/*]/ // c'), ['// c']) &&
          eq(cm('!/[/*]/.test(s) // c'), ['// c']) && eq(cm('x => /[/*]/.test(x) // c'), ['// c']))
  check('after the parenthesis of if, while, for or with a slash starts a regex; after any other it divides',
    () => eq(cm('if (x) /[/*]/.test(y) // c'), ['// c']) && eq(cm('while (x) /[/*]/.test(y) // c'), ['// c']) &&
          eq(cm('for (;;) /[/*]/.test(y) // c'), ['// c']) && eq(cm('with (o) /[/*]/.test(y) // c'), ['// c']))
  check('a keyword after a dot is a property name, so a slash divides',
    () => eq(cm("n = o.return / 2 + 'x' // c"), ['// c']) && eq(cm("m = o?.in / 2 + 'x' /* c */"), ['/* c */']))
  check('a block } is followed by a regex',
    () => eq(cm('if (a) {}\n/[/*]/.test(s) // c'), ['// c']))
  check('an else block is a block too',
    () => eq(cm('if (a) {} else {}\n/[/*]/.test(s) // c'), ['// c']))
  check('a { after =>, ; or { is a block, so what follows may be a regex',
    () => eq(cm('f = () => {}\n/[/*]/.test(s) // c'), ['// c']) && eq(cm('a;\n{}\n/[/*]/.test(s) // c'), ['// c']) &&
          eq(cm('if (a) { {}\n/[/*]/.test(s) // c\n}'), ['// c']),
    'each of the three is its own arm of the block rule, and each was untested until the mutation run said so')
  check('an object } is followed by a division',
    () => eq(cm("x = {} / 2 + 'x' // c"), ['// c']))
  check('a regex flag run belongs to the regex',
    () => eq(cm('r = /a\\/*/gi // c'), ['// c']))
  check('template literals: the text is text and a substitution is code',
    () => eq(cm('`a // b ${ x /* c1 */ } /* not */` // c2'), ['/* c1 */', '// c2']))
  check('templates nest, and a comment inside a substitution ends at its line',
    () => eq(cm('`${ `${ y // c1\n}` } ` /* c2 */'), ['// c1', '/* c2 */']) &&
          eq(cm('`${ `x` /* c1 */ } ` // c2'), ['/* c1 */', '// c2']),
    'the second case is the one that fails if a substitution is read as text: the comment after the inner template is then inside a template')
  check('a line comment ends at CR, LF or U+2028',
    () => eq(cm('a // x\r\nb /* y */'), ['// x', '/* y */']) && eq(cm('a // x b // z'), ['// x', '// z']))
  check('a string continues across an escaped newline',
    () => eq(cm("s = 'a\\\nb // not'; // c"), ['// c']))
  check('a hashbang line is not code',
    () => eq(cm("#!/usr/bin/env node 'x\n// c"), ['// c']),
    'a quote on that line is an unterminated string if the scanner reads the line as code')
  check('a block comment between two tokens leaves a space, not a join',
    () => stripJsComments('a/* c */b') === 'a b')
  check('JSX element text is text: an apostrophe, // and /* are not comments',
    () => eq(cm("<p>Don't // not /* not */ {/* c1 */}</p> // c2", { jsx: true }), ['/* c1 */', '// c2']))
  check('a JSX attribute string and a spread are read as JSX',
    () => eq(cm('<a href="http://x/*y*/" title=\'/* n */\' {...p} /* c1 */ />', { jsx: true }), ['/* c1 */']))
  check('a JSX fragment',
    () => eq(cm("x = <>it's // n {/* c */}</> // c2", { jsx: true }), ['/* c */', '// c2']))
  check('a < b is a comparison, not an element, even with JSX on',
    () => eq(cm('if (a < b) { /* c */ }', { jsx: true }), ['/* c */']))
  check('with JSX off, < is an operator (a .ts file)',
    () => eq(cm('const t = a < b; // c'), ['// c']))
  check('it refuses what it cannot lex: an unterminated comment, string, regex or template',
    () => refuses(() => jsCommentRanges('a /* b')) && refuses(() => jsCommentRanges('a = "b')) &&
          refuses(() => jsCommentRanges('a = /b')) && refuses(() => jsCommentRanges('a = `b')))
  check('...and unbalanced or mismatched brackets',
    () => refuses(() => jsCommentRanges('a)')) && refuses(() => jsCommentRanges('a}')) &&
          refuses(() => jsCommentRanges('(a')) && refuses(() => jsCommentRanges('(a]')) &&
          refuses(() => jsCommentRanges('`${ a`')))
  check('a refusal names the source it came from',
    () => { try { bodyOf('<body><script>a = "b</script></body>') } catch (e) { return /<script> element at body offset 6\b/.test(e.message) } return false })
  check('it counts what it removes',
    () => { const s = { comments: 0, chars: 0, longest: 0 }
            jsCommentRanges('a /* xy */ // z', { stats: s })
            return s.comments === 2 && s.chars === 12 && s.longest === 8 })
  check('an extra body is lexed exactly, JSX included',
    () => countsFor('<body></body>', [{ text: '// glob /*\nconst x = <b>✓</b>\n/* y */', jsx: true }])['status-glyph'] === 1,
    'the old pairing would have deleted the line between the two comments')
  check('an extra body the scanner cannot lex is refused, naming the file',
    () => { try { countsFor('<body></body>', [{ name: 'src/x.ts', text: 'const s = "unterminated' }]) } catch (e) { return e instanceof CommentScanError && e.message.startsWith('src/x.ts: ') } return false })
  check('a comment far longer than any real one is reported, a normal one is not',
    () => commentSanity({ longest: 20000 }) !== null && commentSanity({ longest: 863 }) === null,
    'this is the line that would have caught the 258,734-character swallow')

  check('the inventory parser ignores comments and blanks',
    inv.get('gradient') === 12 && inv.get('keyframes') === 3 && inv.size === 2)

  // The detector must be able to fail, or a green run proves nothing.
  check('countsFor actually finds what is there',
    countsFor('<style>a{background:linear-gradient(red,blue)}</style><body>📺</body>')
      .gradient === 1)

  console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}  chrome inventory self-test: ${failed} failing`)
  process.exit(failed === 0 ? 0 : 1)
}

// ── live ────────────────────────────────────────────────────────────────────

if (IS_MAIN) {
  const bundled = bundledSources()
  const stats = { comments: 0, chars: 0, longest: 0 }
  let counts
  try {
    counts = countsFor(readFileSync('index.html', 'utf8'),
                       bundled.map(f => ({ name: f, jsx: /\.[jt]sx$/.test(f), text: readFileSync(f, 'utf8') })), stats)
  } catch (e) {
    if (!(e instanceof CommentScanError)) throw e
    console.log(`\n  FAIL  the comment scanner lost sync, so no count below can be trusted:\n        ${e.message}`)
    process.exit(1)
  }
  const declared = parseInventory(readFileSync(INVENTORY, 'utf8'))

  let failed = 0
  console.log(`\n  unslop-ui checklist, counted in index.html + ${bundled.length} bundled source file(s)`)
  console.log(`  comments removed by the scanner: ${stats.comments} (${stats.chars} characters, longest ${stats.longest})\n`)
  const insane = commentSanity(stats)
  if (insane) { console.log(`  FAIL  ${insane}`); failed++ }
  for (const [name, n] of Object.entries(counts)) {
    const max = declared.get(name)
    if (max === undefined) {
      console.log(`  FAIL  ${name.padEnd(18)} ${String(n).padStart(4)}  — not declared in ${INVENTORY}`)
      failed++
    } else if (n > max) {
      console.log(`  FAIL  ${name.padEnd(18)} ${String(n).padStart(4)}  — declared at most ${max}. This is a RATCHET: a new one is the failure. If you REMOVED some, lower the number in ${INVENTORY} in this commit.`)
      failed++
    } else {
      console.log(`  ok    ${name.padEnd(18)} ${String(n).padStart(4)}  of ${max}${n < max ? '   ← lower this' : ''}`)
    }
  }
  console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}  ${failed} pattern(s) above their declared count`)
  process.exit(failed === 0 ? 0 : 1)
}
