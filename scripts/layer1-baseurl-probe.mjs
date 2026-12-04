// scripts/layer1-baseurl-probe.mjs: what the 17 tests of viewport_smoke.js that reference BASE_URL do when they can run.
//
// Why: the P3, L1, L2, T2 and D3 groups (17 tests, added in a20b6650) call page.goto(BASE_URL), and BASE_URL is defined nowhere in
// the repo, so each group's beforeAll throws a ReferenceError and none of the 17 has ever asserted anything
// (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Layer 1 items 2 and 3, Task 2). Whether each assertion is TRUE of the page is
// not known. This finds out, using the file's own assertions, not copies of them.
//
// Method: viewport_smoke.js is read from the working tree, transformed in memory, written to .layer1-probe/<mode>/ and run by
// Playwright under the repo's own playwright.viewport.config.js (only testDir, testMatch, reporter and outputDir are overridden).
//   ad    the A-D way: each of the five (page.goto(BASE_URL), wait for a real .game-card) pairs becomes loadAndPrepare(page): every
//         http(s) request aborted, the local index.html, one synthetic card. Layer 1's own contract: no network, no data.
//   live  the Layer 3 way: BASE_URL is the deployed URL and the file's own 12 s wait for a real .game-card stays.
// Each transform asserts its anchors before it runs (5 pairs, 1 FILE_URL line, every __dirname) and stops without a result when one
// is not unique and applied (Rule 90: a transform that changed nothing must not read as a result).
//
// It observes; it asserts nothing about the app. Its one verdict is whether it could see all 17 tests in every mode it ran (Rule 91:
// the coverage is the last line it prints and a field of the JSON it writes): exit 2 otherwise, 0 when all 17 were found, whatever
// their outcomes.
//
//   node scripts/layer1-baseurl-probe.mjs                         both modes, run from the repo root
//   node scripts/layer1-baseurl-probe.mjs --mode ad               one mode (ad | live | ad,live)
//   node scripts/layer1-baseurl-probe.mjs --json-out <file>       also write the result as JSON
//   node scripts/layer1-baseurl-probe.mjs --source-ref <sha>      read viewport_smoke.js as it was at <sha> (git show), not from the
//                                                                 working tree: the 17 tests are rewritten by the same CC-CMD, and the
//                                                                 probe is about the tests AS WRITTEN. The artifact records which source ran.
//   node scripts/layer1-baseurl-probe.mjs --self-test             the transform and the report reader against synthetic input (Rule 90)
//
//   PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH  a Chromium to launch (a sandbox that ships one); unset on a runner after
//                                        `npx playwright install chromium`
//   PROBE_LIVE_URL                       the deployed URL for mode live (default: the production worker)

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_URL = process.env.PROBE_LIVE_URL || 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
const PROBE_DIR = path.join(ROOT, '.layer1-probe');
const ID_RE = /^(P3|L1|L2|T2|D3)-\d\d\b/;
const EXPECTED = 17;

// The five groups' shared two-line navigation, byte for byte as viewport_smoke.js has it.
const PAIR = "    await page.goto(BASE_URL);\n    await page.waitForSelector('.game-card', { timeout: 12000 });\n";

function count(haystack, needle) {
  return haystack.split(needle).length - 1;
}

// transform(src, mode, root, liveUrl) -> { text, anchors: [{name, expected, found}] }. Throws when an anchor is not met.
export function transform(src, mode, root, liveUrl) {
  const anchors = [];
  const need = (name, expected, found) => {
    anchors.push({ name, expected, found });
    if (found !== expected) throw new Error(`anchor "${name}": expected ${expected}, found ${found}; no transform applied`);
  };
  let text = src;

  need('navigation pair', 5, count(text, PAIR));
  need('FILE_URL line', 1, count(text, 'const FILE_URL = '));
  const dirnames = count(text, '__dirname');
  need('__dirname present', dirnames > 0 ? dirnames : -1, dirnames);

  if (mode === 'ad') {
    text = text.split(PAIR).join('    await loadAndPrepare(page);\n');
    need('navigation pair applied (0 left)', 0, count(text, PAIR));
    need('BASE_URL applied (0 left)', 0, count(text, 'BASE_URL'));
    need('loadAndPrepare calls from the pairs', 5 + count(src, 'await loadAndPrepare(page);'), count(text, 'await loadAndPrepare(page);'));
  } else if (mode === 'live') {
    text = text.replace('const FILE_URL = ', `const BASE_URL = ${JSON.stringify(liveUrl)};\nconst FILE_URL = `);
    need('BASE_URL defined (1 declaration)', 1, count(text, 'const BASE_URL = '));
    need('navigation pair kept', 5, count(text, PAIR));
  } else {
    throw new Error(`unknown mode "${mode}"`);
  }

  text = text.split('__dirname').join(JSON.stringify(root));
  need('__dirname applied (0 left)', 0, count(text, '__dirname'));
  return { text, anchors };
}

const stripAnsi = (s) => String(s || '').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

// readReport(reportJson) -> { found, rows: [{id, title, outcome, error}] }. outcome: passed | failed | skipped | did not run.
export function readReport(report) {
  const rows = [];
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      const m = ID_RE.exec(spec.title || '');
      if (!m) continue;
      const t = (spec.tests || [])[0] || {};
      // An EMPTY results array is Playwright's own "did not run"; an ABSENT one is a malformed report and must not read as that (Rule 99: absence stays distinguishable).
      if (!Array.isArray(t.results)) throw new Error(`readReport: ${JSON.stringify(spec.title)} has no results array`);
      const results = t.results;
      let outcome;
      let error = '';
      if (!results.length) outcome = 'did not run';
      else {
        const last = results[results.length - 1];
        outcome = last.status === 'passed' ? 'passed' : last.status === 'skipped' ? 'skipped' : 'failed';
        error = stripAnsi(last.error && last.error.message).split('\n').map((l) => l.trim()).filter(Boolean)[0] || '';
      }
      rows.push({ id: spec.title.slice(0, 5), title: spec.title, outcome, error: error.slice(0, 220) });
    }
    for (const child of suite.suites || []) walk(child);
  };
  for (const s of report.suites || []) walk(s);
  rows.sort((a, b) => a.id.localeCompare(b.id));
  return { found: rows.length, rows };
}

function tally(rows) {
  const t = { passed: 0, failed: 0, 'did not run': 0, skipped: 0 };
  for (const r of rows) t[r.outcome] += 1;
  return t;
}

// readSource(ref) -> { text, from, sha256 }: the working tree, or the file as it was at <ref>.
function readSource(ref) {
  const text = ref
    ? execFileSync('git', ['show', `${ref}:viewport_smoke.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    : fs.readFileSync(path.join(ROOT, 'viewport_smoke.js'), 'utf8');
  return { text, from: ref ? `git ${ref}` : 'working tree', sha256: createHash('sha256').update(text).digest('hex') };
}

function runMode(mode, src) {
  const dir = path.join(PROBE_DIR, mode);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const { text, anchors } = transform(src, mode, ROOT, LIVE_URL);
  fs.writeFileSync(path.join(dir, 'viewport_smoke.js'), text);
  const reportFile = path.join(dir, 'report.json');
  fs.writeFileSync(
    path.join(dir, 'playwright.config.js'),
    `const base = require(${JSON.stringify(path.join(ROOT, 'playwright.viewport.config.js'))});\n` +
      `module.exports = { ...base, testDir: __dirname, testMatch: ['viewport_smoke.js'],\n` +
      `  reporter: [['json', { outputFile: ${JSON.stringify(reportFile)} }]], outputDir: ${JSON.stringify(path.join(dir, 'out'))} };\n`,
  );
  const r = spawnSync('npx', ['playwright', 'test', '--config', path.join(dir, 'playwright.config.js')], {
    cwd: ROOT,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (!fs.existsSync(reportFile)) {
    throw new Error(`mode ${mode}: Playwright wrote no report (exit ${r.status}); stderr: ${stripAnsi(r.stderr).slice(0, 600)}`);
  }
  const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  return { anchors, ...readReport(report) };
}

function selfTest() {
  let bad = 0;
  let n = 0;
  const check = (name, ok) => { n += 1; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) bad += 1; };
  const group = (n) => `  test.beforeAll(async ({ browser }) => {\n    page = await browser.newPage();\n${PAIR}  });\n`.repeat(n);
  const mk = (pairs, extra = '') =>
    `const FILE_URL = \`file://\${path.resolve(__dirname, 'index.html')}\`;\nasync function loadAndPrepare(page) {}\n${group(pairs)}${extra}`;
  const throws = (f) => { try { f(); return false; } catch { return true; } };

  const ad = transform(mk(5), 'ad', '/r', 'https://x.test');
  check('ad: the five pairs become loadAndPrepare calls, no BASE_URL left', !ad.text.includes('BASE_URL') && count(ad.text, 'await loadAndPrepare(page);') === 5);
  check('ad: __dirname replaced by the root', !ad.text.includes('__dirname') && ad.text.includes('"/r"'));
  const live = transform(mk(5), 'live', '/r', 'https://x.test');
  check('live: one BASE_URL declaration, the pairs kept', count(live.text, 'const BASE_URL = "https://x.test";') === 1 && count(live.text, PAIR) === 5);
  check('anchor: 4 pairs instead of 5 is refused, not partly applied', throws(() => transform(mk(4), 'ad', '/r', 'u')));
  check('anchor: 6 pairs is refused', throws(() => transform(mk(6), 'ad', '/r', 'u')));
  check('anchor: no FILE_URL line is refused', throws(() => transform(mk(5).replace('const FILE_URL = ', 'const FILE = '), 'live', '/r', 'u')));
  check('anchor: no __dirname is refused', throws(() => transform(mk(5).replace('__dirname', 'x'), 'ad', '/r', 'u')));

  const spec = (title, results) => ({ title, tests: [{ results }] });
  const report = {
    suites: [{ title: 'f.js', specs: [], suites: [
      { title: 'g1', specs: [
        spec('P3-01 — a', [{ status: 'failed', error: { message: '\x1b[31mReferenceError: BASE_URL\x1b[0m\n  at x' } }]),
        spec('P3-02 — b', []),
        spec('A01 — not one of the 17', [{ status: 'passed' }]),
      ] },
      { title: 'g2', specs: [], suites: [{ title: 'nested', specs: [spec('D3-04 — c', [{ status: 'passed' }]), spec('L1-01 — d', [{ status: 'skipped' }])] }] },
    ] }],
  };
  const got = readReport(report);
  check('report: 4 of the 17 found, the other describe and a nested suite walked', got.found === 4 && got.rows.map((r) => r.id).join() === 'D3-04,L1-01,P3-01,P3-02');
  check('report: outcomes failed / did not run / passed / skipped', got.rows.map((r) => r.outcome).join() === 'passed,skipped,failed,did not run');
  check('report: ANSI stripped, first line only', got.rows.find((r) => r.id === 'P3-01').error === 'ReferenceError: BASE_URL');
  const throwsMsg = (f, needle) => { try { f(); return false; } catch (e) { return String(e && e.message).includes(needle); } };
  check('report: a test with NO results array is refused by name (an empty array is "did not run"; an absent one is a malformed report, not that)',
    throwsMsg(() => readReport({ suites: [{ title: 'f.js', specs: [{ title: 'P3-01 — x', tests: [{}] }] }] }), 'has no results array'));
  console.log(`coverage: self-test ran ${n} checks; ${n - bad} passed, ${bad} failed`);
  process.exit(bad ? 1 : 0);
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) return selfTest();
  const arg = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
  const modes = (arg('--mode') || 'ad,live').split(',').map((s) => s.trim()).filter(Boolean);
  const jsonOut = arg('--json-out');
  const source = readSource(arg('--source-ref'));
  const out = { probe: 'layer1-baseurl-probe', source: { from: source.from, sha256: source.sha256 }, playwright: null, liveUrl: LIVE_URL, modes: {}, coverage: '' };
  console.log(`source: viewport_smoke.js from ${source.from} (sha256 ${source.sha256.slice(0, 12)})`);
  try {
    out.playwright = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', '@playwright', 'test', 'package.json'), 'utf8')).version;
  } catch { out.playwright = 'unknown'; }

  let short = 0;
  const lines = [];
  for (const mode of modes) {
    const res = runMode(mode, source.text);
    const t = tally(res.rows);
    out.modes[mode] = { found: res.found, of: EXPECTED, counts: t, anchors: res.anchors, tests: res.rows };
    console.log(`\n== mode ${mode}: ${res.found} of ${EXPECTED} tests found (anchors ${res.anchors.length}/${res.anchors.length} met)`);
    for (const r of res.rows) console.log(`${r.id}  ${r.outcome.padEnd(11)} ${r.error}`);
    lines.push(`mode ${mode}: ${res.found} of ${EXPECTED} tests found; passed ${t.passed}, failed ${t.failed}, did not run ${t['did not run']}, skipped ${t.skipped}`);
    if (res.found !== EXPECTED) short += 1;
  }
  out.coverage = `coverage: ${lines.join(' | ')}`;
  console.log(`\n${out.coverage}`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 2) + '\n');
  fs.rmSync(PROBE_DIR, { recursive: true, force: true });
  process.exit(short ? 2 : 0);
}

main();
