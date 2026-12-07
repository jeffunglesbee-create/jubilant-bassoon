#!/usr/bin/env node
// Mutation proof for the viewport line reading (S08 in field_browser.test.js): each edit of linesAt, judgeLines or S08's own precondition must turn exactly the rows it should red (Rule 90).
//
//   node outbox/viewport-line-reading-mutation-2026-12-07.mjs [--json-out <path>] [--chromium <executable>]      (from the repo root; no network)
//
// `--chromium` is for a machine whose Playwright browser is not where this repo's Playwright looks (the session sandbox: /opt/pw-browsers/chromium). It is written into the SCRATCH copy of
// playwright.config.js only; the repo's config is untouched. On a runner the browser is installed where Playwright expects it and the flag is not needed.
//
// WHAT IS UNDER TEST. linesAt(page, selector) reads a page: how many `selector` elements exist, how many are shown, and how many were left out. For `.card-drama-line` it leaves out the lines the page
// hides by its own rule (`.game-card.rn-featured .card-drama-line{display:none}`, index.html), because they say nothing about a viewport. judgeLines(selector, reading) turns a reading into a skip, a
// fail or a pass and the line that is printed. S08 reads eight designed pages (K01 to K08) built from index.html's own stylesheet and seven designed readings (R01 to R07), after a precondition (P01)
// that the page's rule really does hide a featured card's drama line there. The scratch copy runs `-g "Viewport line reading"`, which is S08 alone.
//
// WHY ROWS AND NOT TESTS. S08 is one test, so "S08 is red" cannot tell a mutant caught for the right reason from one caught for any other. A failing S08 names the rows that were not as designed, and a
// mutant's `declared` is the EXACT set of rows it must name. An observed set that differs from the declared one is a MISMATCH, whichever way it differs.
//
// DECLARED BEFORE THE FIRST RUN, from what each edit changes and what each row reads (a mismatch is investigated, never re-declared; the first run's files are kept):
//   linesAt (rows K01 to K08 read pages: K01 the one line is on the featured card, K02 featured line + unfeatured shown line, K03 featured line + unfeatured hidden line, K04 no drama line, K05 two featured
//   lines, K06 one unfeatured shown line, K07 a venue line on the featured card, K08 a line in a `.rn-featured` that is not a `.game-card`)
//   L1  the exclusion off (`els = all`)                              -> K01, K02, K03, K05: each page that has a featured line reads it as counted.
//   L2  the exclusion applied to every selector                      -> K07: a venue line on the featured card is left out.
//   L3  the exclusion inverted (keeps ONLY the featured lines)       -> K01, K02, K05, K06, K08. K03 is NOT named: its two lines are both hidden, so the inverted reading {1,0,1} is the designed one by accident.
//   L4  the count of lines left out is always 0                      -> K01, K02, K03, K05: the reading says 0 where it left some out.
//   L5  the exclusion's selector typed wrong (`.card-drama-linex`)   -> K01, K02, K03, K05: the same as L1, reached from the other side.
//   L6  the exclusion's selector without `.game-card`                -> K08: a featured element that is not a card is read as one.
//   judgeLines (rows R01 to R07 judge readings, K rows also judge the verdict of what linesAt read)
//   J1  the skip rule off                                            -> K01, K04, K05, R01, R02, R07: a reading with no line left to judge fails instead of skipping.
//   J2  nothing shown is a skip                                      -> K03, R03, R04: a reading with lines and none shown skips instead of failing.
//   J3  a pass is returned as a fail                                 -> K02, K06, K07, K08, R05, R06.
//   J4  the printed line drops what was left out                     -> R02, R04, R06 (the rows whose reading left something out).
//   J5  the printed count is the total, not the count left out       -> R02, R04, R06.
//   J6  what was left out is printed when it is nothing              -> R01, R03, R05, R07 (the rows whose reading left nothing out).
//   S08's own precondition
//   P1  the page's stylesheet is not used                            -> P01: a featured line then reads display:block, so the designed pages would not exercise the exclusion.
//   survivors, declared equivalent, so that "NOT CAUGHT" is a statement and not a surprise (each edit changes the text, none changes what S08 reads):
//   E1  `total === 0` -> `total <= 0`      a total is never negative.
//   E2  the precondition's trigger off     on a page whose rule holds, the check never fires; P1 is what shows it can.
//   N0  parentheses around `byDesign`      the no-op: the harness itself turns nothing red.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TEST = fs.readFileSync(path.join(REPO, 'field_browser.test.js'), 'utf8');
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const OUT = flag('--json-out');
const CHROMIUM = flag('--chromium');

const ROWS = ['P00', 'P01', 'K01', 'K02', 'K03', 'K04', 'K05', 'K06', 'K07', 'K08', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07'];

// anchors: each must occur exactly once in the test file, and each edit must change it
const A = {
  byDesign: "    const byDesign = sel === '.card-drama-line' ? '.game-card.rn-featured .card-drama-line' : null;",
  els: '    const els = byDesign ? all.filter((el) => !el.matches(byDesign)) : all;',
  featured: '    return { total: els.length, shown: shown.length, featured: all.length - els.length };',
  skip: "  if (total === 0) return { verdict: 'skip',",
  fail: "  if (shown === 0) return { verdict: 'fail',",
  pass: "  return { verdict: 'pass', say: `${shown} of ${total} ${selector} element(s) are shown at this viewport${apart}` };",
  apart: '  const apart = featured > 0 ? ` (${featured} on the featured card, which the page hides at every viewport, not counted)` : \'\';',
  css: '      const css = `<style>${sheets[0][1]}</style>`;',
  raw: "      if (raw !== 'none') wrong.push(",
};

const MUTANTS = [
  { id: 'L1', what: 'the exclusion off (els = all)', edits: [[A.els, '    const els = all;']], declared: ['K01', 'K02', 'K03', 'K05'] },
  { id: 'L2', what: 'the exclusion applied to every selector', edits: [[A.byDesign, "    const byDesign = '.game-card.rn-featured ' + sel;"]], declared: ['K07'] },
  { id: 'L3', what: 'the exclusion inverted (keeps only the featured lines)', edits: [[A.els, '    const els = byDesign ? all.filter((el) => el.matches(byDesign)) : all;']], declared: ['K01', 'K02', 'K05', 'K06', 'K08'] },
  { id: 'L4', what: 'the count left out is always 0', edits: [[A.featured, '    return { total: els.length, shown: shown.length, featured: 0 };']], declared: ['K01', 'K02', 'K03', 'K05'] },
  { id: 'L5', what: 'the exclusion\'s selector typed wrong', edits: [[A.byDesign, A.byDesign.replace(".card-drama-line' : null", ".card-drama-linex' : null")]], declared: ['K01', 'K02', 'K03', 'K05'] },
  { id: 'L6', what: 'the exclusion\'s selector without .game-card', edits: [[A.byDesign, A.byDesign.replace("'.game-card.rn-featured .card-drama-line'", "'.rn-featured .card-drama-line'")]], declared: ['K08'] },
  { id: 'J1', what: 'the skip rule off', edits: [[A.skip, "  if (false) return { verdict: 'skip',"]], declared: ['K01', 'K04', 'K05', 'R01', 'R02', 'R07'] },
  { id: 'J2', what: 'nothing shown is a skip', edits: [[A.fail, "  if (shown === 0) return { verdict: 'skip',"]], declared: ['K03', 'R03', 'R04'] },
  { id: 'J3', what: 'a pass is returned as a fail', edits: [[A.pass, A.pass.replace("verdict: 'pass'", "verdict: 'fail'")]], declared: ['K02', 'K06', 'K07', 'K08', 'R05', 'R06'] },
  { id: 'J4', what: 'the printed line drops what was left out', edits: [[A.apart, "  const apart = '';"]], declared: ['R02', 'R04', 'R06'] },
  { id: 'J5', what: 'the printed count is the total, not the count left out', edits: [[A.apart, A.apart.replace('${featured} on the featured card', '${total} on the featured card')]], declared: ['R02', 'R04', 'R06'] },
  { id: 'J6', what: 'what was left out is printed when it is nothing', edits: [[A.apart, A.apart.replace('featured > 0 ?', 'featured >= 0 ?')]], declared: ['R01', 'R03', 'R05', 'R07'] },
  { id: 'P1', what: 'the page\'s stylesheet is not used', edits: [[A.css, "      const css = '';"]], declared: ['P01'] },
  { id: 'E1', what: '`total === 0` -> `total <= 0`', edits: [[A.skip, A.skip.replace('total === 0', 'total <= 0')]], declared: [], equivalent: true },
  { id: 'E2', what: 'the precondition\'s trigger off', edits: [[A.raw, '      if (false) wrong.push(']], declared: [], equivalent: true },
  { id: 'N0', what: 'parentheses around byDesign (the no-op)', edits: [[A.els, '    const els = (byDesign) ? all.filter((el) => !el.matches(byDesign)) : all;']], declared: [], equivalent: true },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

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

function runTests(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `vlr-${label}-`));
  fs.writeFileSync(path.join(dir, 'field_browser.test.js'), text);
  fs.copyFileSync(path.join(REPO, 'package.json'), path.join(dir, 'package.json'));
  let config = fs.readFileSync(path.join(REPO, 'playwright.config.js'), 'utf8');
  if (CHROMIUM) {
    if (count(config, 'headless: true,') !== 1) { console.log('ABORT: playwright.config.js has no unique `headless: true,` to carry the browser path'); process.exit(2); }
    config = config.replace('headless: true,', () => `headless: true, launchOptions: { executablePath: ${JSON.stringify(CHROMIUM)} },`);
  }
  fs.writeFileSync(path.join(dir, 'playwright.config.js'), config);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.symlinkSync(path.join(REPO, 'docs'), path.join(dir, 'docs'));
  fs.symlinkSync(path.join(REPO, 'index.html'), path.join(dir, 'index.html'));
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'), ['test', 'field_browser.test.js', '-g', 'Viewport line reading', '--reporter=json', '--retries=0'], { cwd: dir, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch (e) { report = null; }
  const specs = [];
  const walk = (suite) => {
    for (const sp of Array.isArray(suite.specs) ? suite.specs : []) {
      const texts = [];
      for (const t of Array.isArray(sp.tests) ? sp.tests : []) {
        for (const res of Array.isArray(t.results) ? t.results : []) {
          if (res.error && typeof res.error.message === 'string') texts.push(res.error.message);
          if (Array.isArray(res.errors)) for (const e of res.errors) if (e && typeof e.message === 'string') texts.push(e.message);
        }
      }
      const clean = texts.join('\n').replace(ANSI, '');
      // the rows are read from what S08 RECEIVED (the list of rows that were not as designed), not from the code frame around the assertion
      const part = clean.includes('Received:') ? clean.slice(clean.indexOf('Received:')) : clean;
      const rows = [...new Set([...part.matchAll(/\b([PKR]\d\d)\b/g)].map((m) => m[1]).filter((l) => ROWS.includes(l)))];
      specs.push({ id: sp.title.split(' ')[0], ok: sp.ok, rows });
    }
    for (const s of Array.isArray(suite.suites) ? suite.suites : []) walk(s);
  };
  if (report) for (const s of Array.isArray(report.suites) ? report.suites : []) walk(s);
  fs.rmSync(dir, { recursive: true, force: true });
  return { specs, ran: specs.length, parsed: report !== null };
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(TEST, m.edits, m.id) }));
const results = [];
let bad = 0;

const control = runTests('control', TEST);
const controlOk = control.parsed && control.ran === 1 && control.specs[0].id === 'S08' && control.specs[0].ok && control.specs[0].rows.length === 0;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.ran} test ran (${control.specs.map((x) => x.id).join(', ')}); S08 ${control.ran === 1 && control.specs[0].ok ? 'passed' : 'did not pass'}`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, ran: control.ran });

for (const { m, text } of built) {
  const r = runTests(m.id, text);
  const spec = r.specs[0];
  // a red S08 with no row named cannot be judged: that is a MISMATCH, never a pass
  const named = r.parsed && r.ran === 1 && spec.id === 'S08' && (spec.ok ? true : spec.rows.length > 0);
  const observed = named && !spec.ok ? spec.rows : [];
  const ok = named && same(observed, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${observed.join(', ')}]  (${r.ran} test ran, S08 ${r.ran === 1 && spec.ok ? 'passed' : 'was red'})`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed, ran: r.ran, ok, equivalent: m.equivalent === true });
}

const caught = results.filter((r) => r.id !== 'control' && !r.equivalent && r.ok).length;
const caughtOf = MUTANTS.filter((m) => !m.equivalent).length;
const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; ${caught} of ${caughtOf} non-equivalent mutants turned exactly their declared rows red; ${results.filter((r) => r.equivalent).length} equivalent survivors declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-07', method: 'playwright over a mutated scratch copy of field_browser.test.js', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
