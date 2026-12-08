// CC-CMD-2026-08-09-ufl-epa-inline-token, done condition.
//
// The UFL EPA bug lived in a blind spot no CSSOM sweep can reach: a var()
// reference inside a JS string, which only becomes a style when that code
// path renders. token_resolution_probe.js can only report the SIZE of that
// blind spot; it cannot look inside it.
//
// This closes the class, not the instance. It scans src/legacy/field.js for
// every var(--x) reference and checks --x resolves -- either defined in
// index.html's :root, or set at runtime via setProperty/inline custom
// property, which is a legitimate override hook rather than a phantom.
//
// Two buckets, never merged, for the same reason the CSS probe splits them:
//   no fallback   -> the declaration is INVALID and silently dropped. Fatal.
//   with fallback -> renders the fallback forever. Silent, reported, not fatal.

import { readFileSync } from 'node:fs';
import { CommentScanError, jsCommentRanges, commentSanity } from './lib/js-comments.mjs';

const raw = readFileSync('src/legacy/field.js', 'utf8');

// Blank out comments before scanning, preserving offsets so reported line
// numbers stay true. The first version skipped this and reported two "fatal"
// references that were both PROSE -- one a pre-existing comment mentioning
// var(--sport-*), one a comment I had written minutes earlier describing this
// very bug. A checker that flags its own documentation is noise, and noise is
// what gets a check switched off.
//
// Comments are found by LEXING (scripts/lib/js-comments.mjs, the scanner the chrome
// inventory uses), not by a hand-written state machine. The machine this
// replaced could not tell a regular expression from a string: a regex literal
// holding an apostrophe (`.replace(/'/g, ...)`) opened a "string" in it, and on
// 2026-12-08 it read 1,829 of this file's 43,430 lines out of phase, blanking
// real code after the `//` in a URL and leaving comment text in place
// (field-laboratory outbox/chrome-inventory-task6-phase-2026-12-08.txt). Where
// the file cannot be lexed, or the scanner removes a "comment" longer than any
// real one, the gate stops and says so; it does not guess past that.
function blankComments(src, stats) {
  const out = src.split('');
  for (const [a, b] of jsCommentRanges(src, { where: 'src/legacy/field.js', stats })) {
    for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' ';
  }
  return out.join('');
}

const stats = { comments: 0, chars: 0, longest: 0 };
let js;
try { js = blankComments(raw, stats); }
catch (e) {
  if (!(e instanceof CommentScanError)) throw e;
  console.error(`FAIL — src/legacy/field.js cannot be read as JavaScript, so no var() reference was checked. ${e.message}`);
  process.exit(1);
}
const insane = commentSanity(stats);
if (insane) { console.error(`FAIL — ${insane}`); process.exit(1); }
const html = readFileSync('index.html', 'utf8');

const defined = new Set([...html.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
// Runtime-set hooks: --x set via setProperty or written as a custom property
// anywhere in the JS. Not phantoms -- the value arrives at runtime.
const runtimeSet = new Set([
  ...[...js.matchAll(/setProperty\(\s*['"`](--[\w-]+)['"`]/g)].map((m) => m[1]),
  ...[...js.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]),
]);

// There is no line-start "prose" filter here any more. It existed to backstop
// the state machine (a match whose RAW line began with // or * was taken for
// prose) and was said to hide nothing real: "a real declaration never starts
// its line with a comment marker". A template literal does. CSS written in a
// template can begin a line with `*` (the universal selector), and the filter
// skipped that line whatever it held. With comments found by lexing, a comment
// is already blank and the filter could only hide code. Measured on today's
// file, the gate's output is the same with and without it.

const fatal = [];
const silent = [];
for (const m of js.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
  const [, token, hasFallback] = m;
  if (defined.has(token) || runtimeSet.has(token)) continue;
  const line = js.slice(0, m.index).split('\n').length;
  // Snippet from the RAW source so the report shows real code, not blanks.
  const snippet = raw.split('\n')[line - 1].trim().slice(0, 100);
  (hasFallback ? silent : fatal).push({ token, line, snippet });
}

console.log(`js var() references scanned in src/legacy/field.js`);
console.log(`  comments blanked by the scanner first: ${stats.comments} (${stats.chars} characters, longest ${stats.longest})`);
console.log(`  UNRESOLVABLE, no fallback (fatal): ${fatal.length}`);
for (const f of fatal) console.log(`    field.js:${f.line}  ${f.token}  ${f.snippet}`);
console.log(`  unresolvable, with fallback (silent): ${silent.length}`);
for (const s of silent) console.log(`    field.js:${s.line}  ${s.token}  ${s.snippet}`);

process.exit(fatal.length === 0 ? 0 : 1);
