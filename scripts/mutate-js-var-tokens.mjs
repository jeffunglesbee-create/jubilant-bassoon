#!/usr/bin/env node
// Rule 90 (MUTATE-FIRST-A) for scripts/check-js-var-tokens.mjs.
//
// That gate had no harness. It reads comments out of src/legacy/field.js with a hand-written state machine that
// cannot tell a regular expression from a string, and was moved onto the lexing scanner (scripts/lib/js-comments.mjs)
// in docs/CC-CMD-2026-12-08-chrome-inventory-comment-scanner.md, Task 6. This file was written and run against the
// state machine FIRST, so the rows that matter fail on the code they replace:
//
//   J1  a phantom var() on a line after a regex literal holding an apostrophe: the machine opens a "string" at the
//       apostrophe, closes it at the next one, and takes the `//` in a URL for a comment, which blanks the phantom.
//       It reads 1,829 lines of field.js that way (field-laboratory outbox/chrome-inventory-task6-phase-2026-12-08.txt).
//   J2  a var() in a trailing `//` comment on such a line: the machine thinks it is inside a string, does not blank
//       the comment, and reports prose as a fatal reference.
//   J5  a file that cannot be read as JavaScript: the gate must refuse and say so.
//   J6  a "comment" longer than any real one: the scanner has lost its place and swallowed code (the 2026-12-08
//       failure of the chrome inventory), so the gate must refuse.
//   J7  a phantom var() on a template-literal line that begins with `*` or `//`: the gate's `isProseLine` filter, written to
//       backstop the machine, skips any line that begins with a comment marker, so it hides real code in a template. With
//       comments found by lexing the filter has nothing left to do, and J7 is what it was hiding.
// J3 and J4 are the controls that make J1 and J2 mean something: the harness can see a phantom at all, and a
// whole-line comment is blanked.
//
// How a row is run: the gate reads src/legacy/field.js and index.html relative to its working directory, so each row
// is run in a temporary directory holding a COPY of field.js with the row's text appended, and index.html
// linked from the repository. The repository's own files are never written. Every row asserts that its text is in
// the copy before the verdict, and the control (the unmutated copy) is run first: each row's counts are read against
// THAT baseline, not against a number written here (on 2026-12-08 the gate exited 1 on a real finding, --c-live; the baseline is whatever it prints).
//
// usage: node scripts/mutate-js-var-tokens.mjs [--gate FILE]    (default: scripts/check-js-var-tokens.mjs)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const gate = path.resolve(argv.includes('--gate') ? argv[argv.indexOf('--gate') + 1] : path.join(root, 'scripts/check-js-var-tokens.mjs'));
const field = fs.readFileSync(path.join(root, 'src/legacy/field.js'), 'utf8');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'js-var-tokens-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
fs.mkdirSync(path.join(tmp, 'src/legacy'), { recursive: true });
fs.symlinkSync(path.join(root, 'index.html'), path.join(tmp, 'index.html'));
const copy = path.join(tmp, 'src/legacy/field.js');

function run(text) {
  fs.writeFileSync(copy, text);
  if (fs.readFileSync(copy, 'utf8') !== text) { console.error('FAIL — the copy on disk is not the text that was written.'); process.exit(1); }
  let out = '', code = 0;
  try { out = execFileSync('node', [gate], { cwd: tmp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000, maxBuffer: 1 << 26 }); }
  catch (e) { code = e.status ?? 1; out = `${e.stdout || ''}${e.stderr || ''}`; }
  return { code, out };
}
// the two buckets the gate prints, as counts and as text. The fatal bucket's body is OPTIONAL: with zero fatal references the gate prints no
// line between the two counts, and a pattern that needed one read the clean tree as "could not be read" (found 2026-12-09, when chart.js stopped
// handing a var() to a canvas and the gate first exited 0: this harness exited 1 on its own control).
function buckets(out) {
  const m = out.match(/UNRESOLVABLE, no fallback \(fatal\): (\d+)\n((?:[\s\S]*?\n)?)  unresolvable, with fallback \(silent\): (\d+)\n?([\s\S]*)$/);
  return m ? { fatalN: +m[1], fatal: m[2], silentN: +m[3], silent: m[4] } : null;
}

const control = run(field);
const base = buckets(control.out);
if (!base) { console.error(`FAIL — the gate's output on the unmutated copy could not be read, so no row means anything. Output:\n${control.out}`); process.exit(1); }
console.log(`CONTROL  the unmutated copy: ${base.fatalN} fatal, ${base.silentN} silent, exit ${control.code}; gate ${path.relative(root, gate)}`);

// `add` is appended after a newline. `want`: flagged = the token is reported as a fatal reference and the fatal count
// is the baseline's plus one; clean = it is reported nowhere and both counts are the baseline's; refused = the gate
// exits non-zero printing `expect`.
const ROWS = [
  { id: 'J1', want: 'flagged', token: '--zz-phantom-a',
    what: 'a phantom var() after a URL, on a line that follows a regex literal holding an apostrophe',
    add: "const __zz1 = s.replace(/'/g, \"x\");\nconst __zz2 = 'https://zz.example/' + \"color:var(--zz-phantom-a)\";\n" },
  { id: 'J2', want: 'clean', token: '--zz-phantom-b',
    what: 'a var() in a trailing // comment on a line that holds a regex literal with an apostrophe',
    add: "const __zz3 = s.replace(/'/g, \"x\"); // color:var(--zz-phantom-b)\nconst __zz4 = 'x';\n" },
  { id: 'J3', want: 'flagged', token: '--zz-phantom-c',
    what: 'a phantom var() in an ordinary string (control: the harness can see a phantom at all)',
    add: 'const __zz5 = "color:var(--zz-phantom-c)";\n' },
  { id: 'J4', want: 'clean', token: '--zz-phantom-d',
    what: 'a var() in a whole-line // comment (control: a comment is blanked at all)',
    add: '// color:var(--zz-phantom-d)\n' },
  { id: 'J5', want: 'refused', expect: 'cannot be read as JavaScript',
    what: 'the file holds an unterminated string, so it cannot be read as JavaScript',
    add: "const __zz6 = 'unterminated;\n" },
  { id: 'J6', want: 'refused', expect: 'longest comment removed',
    what: 'a "comment" of 10,100 characters, which means the scanner has lost its place',
    add: `/* ${'x'.repeat(10100)} */\n` },
  { id: 'J7', want: 'flagged', token: '--zz-phantom-e',
    what: 'a phantom var() on a template-literal line that begins with `*` (a universal selector), which a line-start "prose" filter hides',
    add: "const __zz7 = `\n* { color: var(--zz-phantom-e); }\n`;\n" },
];

let bad = 0;
for (const r of ROWS) {
  const text = `${field}\n${r.add}`;
  if (!text.endsWith(r.add) || text.length !== field.length + 1 + r.add.length) { bad++; console.error(`  NOTAPPLIED  ${r.id}  ${r.what}`); continue; }
  const { code, out } = run(text);
  const b = buckets(out);
  const mention = r.token && b ? (b.fatal + b.silent).includes(r.token) : false;
  let verdict = '', why = '';
  if (r.want === 'refused') {
    if (code !== 0 && out.includes(r.expect)) verdict = 'ok';
    else { verdict = 'NOT CAUGHT'; why = `the gate did not refuse with "${r.expect}" (exit ${code}). Output:\n${out.slice(0, 600)}`; }
  } else if (!b) {
    verdict = 'WRONG OUTPUT'; why = `the gate's output could not be read. Output:\n${out.slice(0, 600)}`;
  } else if (r.want === 'flagged') {
    if (b.fatalN === base.fatalN + 1 && b.fatal.includes(r.token) && b.silentN === base.silentN) verdict = 'ok';
    else { verdict = 'NOT CAUGHT'; why = `${r.token} is not reported as a fatal reference (fatal ${b.fatalN} against a baseline of ${base.fatalN}; named: ${mention}).`; }
  } else {
    if (!mention && b.fatalN === base.fatalN && b.silentN === base.silentN) verdict = 'ok';
    else { verdict = 'FALSE ALARM'; why = `${r.token} is reported although it is comment text (fatal ${b.fatalN} against a baseline of ${base.fatalN}, silent ${b.silentN} against ${base.silentN}; named: ${mention}).`; }
  }
  if (verdict === 'ok') console.log(`  ${r.want === 'flagged' ? 'caught ' : r.want === 'clean' ? 'held   ' : 'caught '} ${r.id}  ${r.what}`);
  else { bad++; console.error(`  ${verdict}  ${r.id}  ${r.what}\n          ${why}`); }
}
console.log(`\nran ${ROWS.length} row(s) against ${path.relative(root, gate)} in a copy of src/legacy/field.js; each asserted its text present before the verdict, and was read against the control's counts; the repository's files were not written`);
if (bad) { console.error(`FAIL — ${bad} row(s) not as declared.`); process.exit(1); }
console.log('PASS');
