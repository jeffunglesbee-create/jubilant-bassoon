// Mutation proof for the Layer 1 tests that were rewritten on 2026-12-03 (viewport_smoke.js: P3-03, L1-01, L2-02, T2-01, T2-02, D3-01 to D3-04).
// Rule 90 / MUTATE-FIRST-A: a check that has only ever passed has proven nothing. The 17 tests this replaced had never run at all, so none of them had passed
// or failed for any reason; these nine are shown able to fail, each for the reason it claims, by breaking the CSS or markup it asserts and reading which tests go red.
//
//   node outbox/layer1-css-mutation-2026-12-03.mjs      (from the repo root; needs `npm ci` and a Chromium: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, or `npx playwright install chromium`)
//   OUT=<path.json> writes the rows.   Exit 0 only if every run behaved exactly as declared.
//
// Each mutant is a COPY of index.html, edited, with a copy of viewport_smoke.js, its config and field_utils.js in a temp directory (node_modules linked in); nothing in the repo is
// modified. The harness ABORTS (it does not report) unless every anchor occurs exactly once in index.html, the edit changed the text, and all nine test ids are found in the run's
// report: "not caught" with nothing applied is worse than no test. The red set each mutant must produce is declared HERE, from the mechanism, before any run, and compared EXACTLY: a
// mutant that turns more or fewer tests red than declared is a MISMATCH to investigate, never a pass.
// "Red" means Playwright's own verdict `unexpected`. For L2-02, which is annotated test.fail (the owner's layout decision is pending), `expected` is the control's state, and a PASS is the
// unexpected one: mutant M-T2b makes it pass, which is the proof that the assertion can pass and is not vacuous.
//
// NOT mutated, stated so the gap is not inferred away (Rule 91): the numeric thresholds of P3-03 (13px), T2-01 (300px wide, right edge 1181) and D3-04 (1450px) beyond the one mutation each
// that crosses them; the 2px tolerance of L1-01 and T2-02; addSecondCard and cardPair beyond what the mutants exercise. settleCards, the wait that fixed L2-02's flake, IS mutated (M-S1 against M-S2). The live (Layer 3) tests are not covered here: they need
// the deployed page, and their mutation harness is outbox/layer3-mutation-2026-12-03.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const OUT = process.env.OUT || null;
const ONLY = process.env.ONLY || null;        // run just this mutant (the control always runs): a debugging aid, and a partial run is never reported as complete
const VERBOSE = process.env.VERBOSE === '1';   // print every id's status for every run
const IDS = ['P3-03', 'L1-01', 'L2-02', 'T2-01', 'T2-02', 'D3-01', 'D3-02', 'D3-03', 'D3-04'];
const GREP = IDS.join('|');
const HEAD = '</head>';
const MAIN_WF = 'body.wf-mode:not(.wc-mode):not(.journalism-mode)';

// The 820-1199px bucket made two columns instead of one (what M-T2b does on its own).
const TWO_COL_EDIT = ['  /* Suppress 768-900px 2-col game grid: 430px left pane too narrow for 2 cols */\n  .games-list{display:block !important}',
  '  /* Suppress 768-900px 2-col game grid: 430px left pane too narrow for 2 cols */\n  .games-list{display:grid !important;grid-template-columns:1fr 1fr}'];
// fadeIn starts 60px low instead of 4px: a card measured while it is still entering is 30px+ off its rest position, not the ~2px that made L2-02 flaky.
const FADE_EDIT = ['@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}',
  '@keyframes fadeIn{from{opacity:0;transform:translateY(60px)}to{opacity:1;transform:translateY(0)}}'];
// settleCards stops waiting (an early return): the one thing that differs between M-S1 and M-S2.
const NO_SETTLE_TEST_EDIT = ['async function settleCards(page) {\n  await page.evaluate(() => Promise.all(', 'async function settleCards(page) {\n  return;\n  await page.evaluate(() => Promise.all('];

const MUTANTS = [
  { id: 'M-P3a', why: 'the phone-large padding drops to .75rem (12px, the standard tier): P3-03 asks for at least 13px',
    edits: [['[data-phone-tier="phone-large"] .game-card{ padding:.85rem .95rem .8rem; }', '[data-phone-tier="phone-large"] .game-card{ padding:.75rem .95rem .8rem; }']], red: ['P3-03'] },
  { id: 'M-P3b', why: 'the phone-large rule stops matching (tier name misspelt in the selector): the card keeps the 12px base padding (measured: no tier 12px, phone-large 13.6px), so P3-03 proves it reads the TIER rule',
    edits: [['[data-phone-tier="phone-large"] .game-card{', '[data-phone-tier="phone-largex"] .game-card{']], red: ['P3-03'] },
  { id: 'M-L1', why: 'two columns at 700px and below: the second card sits beside the first at 667px (L1-01)',
    edits: [[HEAD, `<style>@media (max-width:700px){.games-list{display:grid!important;grid-template-columns:1fr 1fr!important}}</style>${HEAD}`]], red: ['L1-01'] },
  { id: 'M-T2a', why: 'the ambient panel is hidden in the 820-1199px bucket: T2-01 (L2-02 stays an expected failure: hiding the panel does not change the column count)',
    edits: [[HEAD, `<style>@media(min-width:820px) and (max-width:1199px){#ambient-panel{display:none!important}}</style>${HEAD}`]], red: ['T2-01'] },
  { id: 'M-T2b', why: 'the 820-1199px bucket is made two columns instead of one: T2-02 fails (1180px is no longer one column) and L2-02 PASSES, which Playwright reports as unexpected, so the assertion can pass',
    edits: [TWO_COL_EDIT], red: ['T2-02', 'L2-02'] },
  { id: 'M-S1', why: 'M-T2b with fadeIn starting 60px low, settleCards intact: both cards are measured at rest, L2-02 passes (unexpected under test.fail) and T2-02 fails, exactly as M-T2b',
    edits: [TWO_COL_EDIT, FADE_EDIT], red: ['T2-02', 'L2-02'] },
  { id: 'M-S2', why: 'M-S1 with settleCards neutralised: the second card is measured mid-entry, 30px+ below the first, so L2-02 stays an expected failure; only T2-02 is red. M-S1 against M-S2 differs in exactly the settle',
    edits: [TWO_COL_EDIT, FADE_EDIT], testEdits: [NO_SETTLE_TEST_EDIT], red: ['T2-02'] },
  { id: 'M-D1', why: 'the WHOLE FIELD left margin for the 380px panel is removed from #main at 1440px: D3-01',
    edits: [['/* RIGHT margin for ambient panel */', `/* RIGHT margin for ambient panel */\n  ${MAIN_WF} #main{margin-right:0 !important}`]], red: ['D3-01'] },
  { id: 'M-D2a', why: 'the WHOLE FIELD ambient panel is hidden at 1440px: D3-02',
    edits: [[`/* Desktop WHOLE FIELD: LEFT + CENTRE + RIGHT */\n@media(min-width:1440px){\n  ${MAIN_WF} #ambient-panel{\n    display:flex !important;`,
      `/* Desktop WHOLE FIELD: LEFT + CENTRE + RIGHT */\n@media(min-width:1440px){\n  ${MAIN_WF} #ambient-panel{\n    display:none !important;`]], red: ['D3-02'] },
  { id: 'M-D2b', why: 'the WHOLE FIELD ambient panel is 360px wide at 1440px: D3-02 asserts 380',
    edits: [['    width:380px;right:0;\n  }\n  /* RIGHT margin for ambient panel */', '    width:360px;right:0;\n  }\n  /* RIGHT margin for ambient panel */']], red: ['D3-02'] },
  { id: 'M-D2c', why: 'the WHOLE FIELD ambient panel is 20px in from the right edge at 1440px: D3-02 asserts the right edge is 1440',
    edits: [['    width:380px;right:0;\n  }\n  /* RIGHT margin for ambient panel */', '    width:380px;right:20px;\n  }\n  /* RIGHT margin for ambient panel */']], red: ['D3-02'] },
  { id: 'M-D3a', why: 'the toggle is not shown until 1500px: D3-03 at 1440px',
    edits: [['@media(min-width:1200px){\n  #wf-toggle{display:inline-flex;align-items:center;gap:.3rem}', '@media(min-width:1500px){\n  #wf-toggle{display:inline-flex;align-items:center;gap:.3rem}']], red: ['D3-03'] },
  { id: 'M-D3b', why: 'the toggle carries a label that is neither of its two: D3-03',
    edits: [['(schedule + ambient panel)">ESSENTIALS</button>', '(schedule + ambient panel)">FULL</button>']], red: ['D3-03'] },
  { id: 'M-D4', why: 'the body is forced 1600px wide: D3-04 sees the overflow, and #main stretches to the 1600px body so its right edge (1210 with the 390px margin) passes the 1061 limit of D3-01',
    edits: [[HEAD, `<style>body{min-width:1600px}</style>${HEAD}`]], red: ['D3-01', 'D3-04'] },
];

const count = (hay, needle) => hay.split(needle).length - 1;
const stripAnsi = (s) => String(s).replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

const walk = (suite, out) => {
  for (const spec of suite.specs || []) {
    const id = (/^(P3-03|L1-01|L2-02|T2-01|T2-02|D3-01|D3-02|D3-03|D3-04)\b/.exec(spec.title) || [])[1];
    if (!id) continue;
    const t = (spec.tests || [])[0] || {};
    const last = (t.results || []).slice(-1)[0] || {};
    out[id] = { status: t.status || 'none', error: last.error ? stripAnsi(last.error.message).split('\n').find((l) => l.trim()) || '' : '' };
  }
  for (const child of suite.suites || []) walk(child, out);
};

const base = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'layer1-css-mut-'));

const run = (id, html, testText = null) => {
  const dir = path.join(tmpRoot, id);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['viewport_smoke.js', 'playwright.viewport.config.js', 'field_utils.js']) fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  if (testText !== null) fs.writeFileSync(path.join(dir, 'viewport_smoke.js'), testText);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'),
    ['test', 'viewport_smoke.js', '--config', 'playwright.viewport.config.js', '--reporter=json', '--grep', GREP],
    { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 240000 });
  fs.writeFileSync(path.join(dir, 'report.json'), String(r.stdout));
  const start = String(r.stdout).indexOf('{');
  if (start < 0) { console.error(`ABORT ${id}: no JSON report. exit ${r.status}. stderr: ${String(r.stderr).split('\n').slice(0, 6).join(' | ')}`); process.exit(2); }
  const report = JSON.parse(String(r.stdout).slice(start));
  const found = {};
  for (const s of report.suites || []) walk(s, found);
  const missing = IDS.filter((i) => !found[i]);
  if (missing.length) { console.error(`ABORT ${id}: test ids not in the report: ${missing.join(', ')}`); process.exit(2); }
  return found;
};

const rows = [];
let anchorsOk = 0;
let anchorsTotal = 0;
let asDeclared = 0;

const control = run('control', base);
const controlBad = IDS.filter((i) => control[i].status !== 'expected');
if (controlBad.length) {
  console.error(`ABORT: the control is not clean: ${controlBad.map((i) => `${i}=${control[i].status}`).join(', ')}`);
  process.exit(2);
}
rows.push({ id: 'control', red: [], observed: [], status: 'AS-DECLARED' });
asDeclared += 1;
console.log(`control   AS-DECLARED  all ${IDS.length} ids 'expected' (L2-02 expected = its annotated failure)`);

for (const m of MUTANTS) {
  if (ONLY && m.id !== ONLY) continue;
  let html = base;
  for (const [find, repl] of m.edits) {
    anchorsTotal += 1;
    const n = count(html, find);
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    const next = html.replace(find, () => repl);
    if (next === html) { console.error(`ABORT ${m.id}: the edit changed nothing: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    html = next;
    anchorsOk += 1;
  }
  let testText = null;
  for (const [find, repl] of m.testEdits || []) {
    testText = testText === null ? fs.readFileSync(path.join(REPO, 'viewport_smoke.js'), 'utf8') : testText;
    anchorsTotal += 1;
    const n = count(testText, find);
    if (n !== 1) { console.error(`ABORT ${m.id}: test-file anchor occurs ${n} times, not once: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    const next = testText.replace(find, () => repl);
    if (next === testText) { console.error(`ABORT ${m.id}: the test-file edit changed nothing: ${JSON.stringify(find).slice(0, 110)}`); process.exit(2); }
    testText = next;
    anchorsOk += 1;
  }
  const found = run(m.id, html, testText);
  const observed = IDS.filter((i) => found[i].status === 'unexpected');
  const declared = IDS.filter((i) => m.red.includes(i));
  const same = JSON.stringify(observed) === JSON.stringify(declared);
  if (same) asDeclared += 1;
  rows.push({ id: m.id, why: m.why, red: declared, observed, status: same ? 'AS-DECLARED' : 'MISMATCH', messages: Object.fromEntries(observed.map((i) => [i, found[i].error])) });
  console.log(`${m.id.padEnd(9)} ${same ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.why}`);
  if (VERBOSE) console.log(`          statuses: ${IDS.map((i) => `${i}=${found[i].status}`).join(' ')}`);
  console.log(`          declared red: [${declared.join(', ')}]   observed red: [${observed.join(', ')}]`);
  for (const i of observed) console.log(`            ${i}: ${found[i].error.slice(0, 150)}`);
}

if (ONLY) { console.log(`\nPARTIAL RUN (ONLY=${ONLY}): not a result`); if (VERBOSE) console.log(`raw reports kept in ${tmpRoot}`); else fs.rmSync(tmpRoot, { recursive: true, force: true }); process.exit(asDeclared === rows.length ? 0 : 1); }
const total = rows.length;
const line = `coverage: ${total} of ${total} runs (${MUTANTS.length} mutants, ${total - MUTANTS.length} control); ${IDS.length} of ${IDS.length} test ids found in every run; anchors unique and applied: ${anchorsOk} of ${anchorsTotal}; ${asDeclared} of ${total} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ coverage: line, ids: IDS, rows }, null, 2)}\n`);
fs.rmSync(tmpRoot, { recursive: true, force: true });
process.exit(asDeclared === total && anchorsOk === anchorsTotal ? 0 : 1);
