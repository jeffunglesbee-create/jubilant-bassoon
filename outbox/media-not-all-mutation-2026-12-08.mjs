#!/usr/bin/env node
// Mutation proof for S11 in field_browser.test.js: no @media rule of index.html's stylesheet reads `not all` (Rule 90). Spec: docs/CC-CMD-2026-12-07-featured-card-drama-line.md Q2.
//
//   node outbox/media-not-all-mutation-2026-12-08.mjs [--control-only] [--json-out <path>] [--chromium <executable>]      (from the repo root; no network)
//
// `--control-only` runs S11 once, on the page as it stands, and prints what it named: on 2026-12-08, BEFORE the two queries were given their spaces, that run is the proof that S11 can fail on the
// real defect (it named M02 with 2 rules). `--chromium` is written into the SCRATCH copy of playwright.config.js only (the sandbox: /opt/pw-browsers/chromium).
//
// A mutant is either an edit of a scratch COPY of index.html (`page`) or of the scratch copy of the test (`test`); the repo's files are never touched. Every anchor must occur exactly once and every
// edit must change its file, or the harness ABORTS. The rows each mutant must turn red are DECLARED here, from the mechanism, before the first run, and compared EXACTLY; `n` is the count M02 must name.
//   M00  the page has one <style> block        M01  the walk read at least one media rule        M02  no media rule reads `not all` (and the count it names)
//   N1  the first query written without spaces again           -> M02, n 1.   N2  the second query                       -> M02, n 1.   N3  both (the page as it stood until 2026-12-08) -> M02, n 2.
//   N4  a new unspaced query added somewhere else              -> M02, n 1: the check is about every media rule, not about these two.
//   N5  a second <style> block added                           -> M00 only: the sheet to read is not known, so nothing else is judged (M01 and M02 stay quiet because the test does not read).
//   T1  the sheet handed to the browser is empty               -> M01: a walk that reads nothing says so.
//   T2  the walk is handed no style sheets                     -> M01.
//   E1  EQUIVALENT: a new query WITH spaces and other spacing  -> nothing: the browser keeps it. Declared so that "not caught" is a statement.
// Coverage is printed in the result's own last line (Rule 91).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const OUT = flag('--json-out');
const CHROMIUM = flag('--chromium');
const CONTROL_ONLY = argv.includes('--control-only');
const PAGE = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const TEST = fs.readFileSync(path.join(REPO, 'field_browser.test.js'), 'utf8');

const Q1_OLD = '@media(orientation:landscape)and(max-height:430px){.card-drama-line{font-size:.63rem;}}';
const Q1_NEW = '@media(orientation:landscape) and (max-height:430px){.card-drama-line{font-size:.63rem;}}';
const Q2_OLD = '@media(min-width:820px)and(orientation:landscape){.card-drama-line{font-size:.64rem;white-space:normal;max-height:2.8em;}}';
const Q2_NEW = '@media(min-width:820px) and (orientation:landscape){.card-drama-line{font-size:.64rem;white-space:normal;max-height:2.8em;}}';
const count = (s, n) => (n === '' ? 0 : s.split(n).length - 1);
// the page as committed has the spaces; the control-only run before the fix has the old text, and a mutant that "puts the old text back" is then not a change, so refuse that combination
const fixed = count(PAGE, Q1_NEW) === 1 && count(PAGE, Q2_NEW) === 1;
const unfixed = count(PAGE, Q1_OLD) === 1 && count(PAGE, Q2_OLD) === 1;
if (!fixed && !unfixed) { console.log(`ABORT: each query must occur exactly once in one spelling (spaced: ${count(PAGE, Q1_NEW)}/${count(PAGE, Q2_NEW)}, unspaced: ${count(PAGE, Q1_OLD)}/${count(PAGE, Q2_OLD)})`); process.exit(2); }
if (!CONTROL_ONLY && !fixed) { console.log('ABORT: the mutants start from the fixed page; index.html still has an unspaced query (use --control-only for the red-first run)'); process.exit(2); }

const A_SHEETS = 'await page.setContent(`<style>${sheets[0][1]}</style>`);';
const A_WALK = 'Array.from(document.styleSheets).forEach((s) => walk(s.cssRules));';
const MUTANTS = [
  { id: 'N1', what: 'PAGE: the first query without spaces again', page: [[Q1_NEW, Q1_OLD]], declared: ['M02'], n: 1 },
  { id: 'N2', what: 'PAGE: the second query without spaces again', page: [[Q2_NEW, Q2_OLD]], declared: ['M02'], n: 1 },
  { id: 'N3', what: 'PAGE: both queries without spaces (the page as it stood until 2026-12-08)', page: [[Q1_NEW, Q1_OLD], [Q2_NEW, Q2_OLD]], declared: ['M02'], n: 2 },
  { id: 'N4', what: 'PAGE: a new unspaced query added elsewhere', page: [[Q1_NEW, `${Q1_NEW}\n@media(min-width:600px)and(max-width:700px){.zz{color:red;}}`]], declared: ['M02'], n: 1 },
  { id: 'N5', what: 'PAGE: a second <style> block added', page: [['</head>', '<style>.x{}</style></head>']], declared: ['M00'], n: null },
  { id: 'T1', what: 'TEST: the sheet handed to the browser is empty', test: [[A_SHEETS, 'await page.setContent(`<style></style>`);']], declared: ['M01'], n: null },
  { id: 'T2', what: 'TEST: the walk is handed no style sheets', test: [[A_WALK, '[].forEach((s) => walk(s.cssRules));']], declared: ['M01'], n: null },
  { id: 'E1', what: 'PAGE: EQUIVALENT: a new query with spaces and other spacing', page: [[Q1_NEW, `${Q1_NEW}\n@media (min-width:600px) and (max-width:700px) {.zz{color:red;}}`]], declared: [], n: null, equivalent: true },
];

function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 100))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

const ANSI = /\u001b\[[0-9;]*m/g;
function runS11(label, testText, pageText) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `mna-${label}-`));
  fs.writeFileSync(path.join(dir, 'field_browser.test.js'), testText);
  fs.copyFileSync(path.join(REPO, 'package.json'), path.join(dir, 'package.json'));
  let config = fs.readFileSync(path.join(REPO, 'playwright.config.js'), 'utf8');
  if (CHROMIUM) {
    if (count(config, 'headless: true,') !== 1) { console.log('ABORT: playwright.config.js has no unique `headless: true,`'); process.exit(2); }
    config = config.replace('headless: true,', () => `headless: true, launchOptions: { executablePath: ${JSON.stringify(CHROMIUM)} },`);
  }
  fs.writeFileSync(path.join(dir, 'playwright.config.js'), config);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.symlinkSync(path.join(REPO, 'docs'), path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'index.html'), pageText);
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'), ['test', 'field_browser.test.js', '-g', 'Media queries parse', '--reporter=json', '--retries=0'], { cwd: dir, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch (e) { report = null; }
  const specs = [];
  const logs = [];
  const walk = (suite) => {
    for (const sp of Array.isArray(suite.specs) ? suite.specs : []) {
      const texts = [];
      for (const t of Array.isArray(sp.tests) ? sp.tests : []) {
        for (const res of Array.isArray(t.results) ? t.results : []) {
          if (res.error && typeof res.error.message === 'string') texts.push(res.error.message);
          if (Array.isArray(res.errors)) for (const e of res.errors) if (e && typeof e.message === 'string') texts.push(e.message);
          if (Array.isArray(res.stdout)) for (const o of res.stdout) logs.push(String(o.text || ''));
        }
      }
      const clean = texts.join('\n').replace(ANSI, '');
      const part = clean.includes('Received:') ? clean.slice(clean.indexOf('Received:')) : clean; // the rows S11 RECEIVED, not the code frame around the assertion
      const rows = [...new Set([...part.matchAll(/\b(M0\d)\b/g)].map((m) => m[1]))];
      const nm = part.match(/M02 (\d+) @media rule/);
      specs.push({ id: sp.title.split(' ')[0], ok: sp.ok, rows, n: nm ? Number(nm[1]) : null });
    }
    for (const s of Array.isArray(suite.suites) ? suite.suites : []) walk(s);
  };
  if (report) for (const s of Array.isArray(report.suites) ? report.suites : []) walk(s);
  fs.rmSync(dir, { recursive: true, force: true });
  return { specs, ran: specs.length, parsed: report !== null, log: logs.join('').replace(ANSI, '').trim() };
}
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

const control = runS11('control', TEST, PAGE);
const cs = control.specs[0];
if (CONTROL_ONLY) {
  console.log(`control (index.html as it stands, ${fixed ? 'spaced' : 'UNSPACED'}): ${control.ran} test ran; ${cs ? `${cs.id} ${cs.ok ? 'PASSED' : 'FAILED'}; rows named: [${cs.rows.join(', ')}]${cs.n !== null ? `; M02 named ${cs.n} rule(s)` : ''}` : 'nothing parsed'}`);
  console.log(`printed: ${control.log}`);
  process.exit(0);
}
const controlOk = control.parsed && control.ran === 1 && cs.id === 'S11' && cs.ok;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.ran} test ran (S11 ${cs && cs.ok ? 'passed' : 'did not pass'}); printed: ${control.log}`);
const results = [{ id: 'control', ok: controlOk }];
let bad = controlOk ? 0 : 1;
for (const m of MUTANTS) {
  const testText = m.test ? applyEdits(TEST, m.test, m.id) : TEST;
  const pageText = m.page ? applyEdits(PAGE, m.page, m.id) : PAGE;
  const r = runS11(m.id, testText, pageText);
  const s = r.specs[0];
  const named = r.parsed && r.ran === 1 && s.id === 'S11' && (s.ok ? true : s.rows.length > 0);
  const observed = named && !s.ok ? s.rows : [];
  const nOk = m.n === null || (named && s.n === m.n);
  const ok = named && same(observed, m.declared) && nOk;
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]${m.n !== null ? ` n=${m.n}` : ''}`);
  console.log(`          observed: [${observed.join(', ')}]${s && s.n !== null ? ` n=${s.n}` : ''}  (${r.ran} test ran, S11 ${r.ran === 1 && s.ok ? 'passed' : 'was red'})`);
  results.push({ id: m.id, what: m.what, declared: m.declared, n: m.n, observed, observedN: s ? s.n : null, ok, equivalent: m.equivalent === true });
}
const caught = results.filter((r) => r.id !== 'control' && !r.equivalent && r.ok).length;
const nonEq = MUTANTS.filter((m) => !m.equivalent).length;
const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; ${caught} of ${nonEq} non-equivalent mutants turned exactly their declared rows red; ${results.filter((r) => r.equivalent).length} equivalent survivor declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-08', method: 'playwright over mutated scratch copies of index.html and field_browser.test.js', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
