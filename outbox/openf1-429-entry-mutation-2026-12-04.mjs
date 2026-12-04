#!/usr/bin/env node
// Mutation proof for the `openf1-sessions-rate-limited` KNOWN_RESPONSES entry and the S03 test that pins it: each edit of the entry must turn exactly the self-tests it should red.
//
//   node outbox/openf1-429-entry-mutation-2026-12-04.mjs [--json-out <path>]      (from the repo root; no network, no browser: the "Attribution logic (no network)" tests only)
//
// Verified: 2026-12-04, method: this script over a scratch copy of field_browser.test.js (docs/ and node_modules symlinked, so S02 reads the real CC-CMDs), conditions: Playwright's
// own runner with --retries=0; the four tests selected by `-g "Attribution logic"` are S01, S02, S02b and S03.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). S03 feeds the REAL URL of run 47248699389 to the REAL table: the 404 and the 429 under their
// own entries, a 503 on the same URL and a 429 on /v1/laps NOT explained, and a 2xx on /v1/sessions proving both entries stale. S02 checks every entry's shape and that the CC-CMD
// it names contains its id.
//   M1 the 429 entry deleted                   -> the recorded 429 is counted under nothing: S03 red. The table is otherwise well formed: S01, S02, S02b pass.
//   M2 the entry's status 429 -> 503           -> the recorded 429 is unexplained, and a 503 is explained: S03 red.
//   M3 the entry's path widened to /v1/<any>   -> a 429 from /v1/laps is explained: S03 red. The path is still anchored and staleWhen still has the same source: S02 passes.
//   M4 the entry's staleWhen removed           -> a 2xx on /v1/sessions no longer proves it stale: S03 red. staleWhen is optional in the shape rules: S02 passes.
//   M5 the entry's host openf1.org             -> the recorded 429 (api.openf1.org) is unexplained: S03 red. A bare host is valid: S02 passes.
//   M6 the entry's id renamed                  -> S03 red (it names the id), and S02 red: the CC-CMD the entry points at does not contain the new id (ref-lacks-id).
//   M7 the entry's class known-defect -> environment. FIRST RUN (outbox/openf1-429-entry-mutation-firstrun-2026-12-04.txt): declared as a survivor, and it survived: neither S02 nor
//      S03 pinned the class (an environment entry on a non-relay host is valid, and only a known-defect entry must name a CC-CMD that contains its id, so the relabel drops that
//      obligation unseen). S03 now pins `id (class)` for the 404 and the 429 as F03's log prints them, so from the mechanism M7 is redeclared: S03 red, S02 passes.
//   M8 the sibling entry's class known-defect -> environment (added with that pin, declared before its first run) -> S03 red, for the same reason: the 404 expectation names its class.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TEST = fs.readFileSync(path.join(REPO, 'field_browser.test.js'), 'utf8');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();

const ENTRY_HEAD = "{ id: 'openf1-sessions-rate-limited', class: 'known-defect', status: 429, host: 'api.openf1.org', path: /^\\/v1\\/sessions$/, staleWhen: /^\\/v1\\/sessions$/, ref: ADJACENT,";
const SIBLING_HEAD = "{ id: 'openf1-sessions-comma-query', class: 'known-defect', status: 404,";
const iStart = TEST.indexOf(`  ${ENTRY_HEAD}`);
const iEnd = TEST.indexOf("  { id: 'mls-stats-v1-matches-not-found'");
if (iStart < 0 || iEnd < iStart) { console.log('ABORT: the entry or its successor was not found in field_browser.test.js'); process.exit(2); }
const WHOLE_ENTRY = TEST.slice(iStart, iEnd);
const TESTS = ['S01', 'S02', 'S02b', 'S03'];

const MUTANTS = [
  { id: 'M1', what: 'the 429 entry deleted', edits: [[WHOLE_ENTRY, '']], declared: ['S03'] },
  { id: 'M2', what: 'the entry\'s status 429 -> 503', edits: [[ENTRY_HEAD, ENTRY_HEAD.replace('status: 429', 'status: 503')]], declared: ['S03'] },
  { id: 'M3', what: 'the entry\'s path widened to any /v1/ route', edits: [[ENTRY_HEAD, ENTRY_HEAD.replace('path: /^\\/v1\\/sessions$/, staleWhen: /^\\/v1\\/sessions$/', 'path: /^\\/v1\\/[a-z_]+$/, staleWhen: /^\\/v1\\/[a-z_]+$/')]], declared: ['S03'] },
  { id: 'M4', what: 'the entry\'s staleWhen removed', edits: [[ENTRY_HEAD, ENTRY_HEAD.replace(' staleWhen: /^\\/v1\\/sessions$/,', '')]], declared: ['S03'] },
  { id: 'M5', what: 'the entry\'s host openf1.org', edits: [[ENTRY_HEAD, ENTRY_HEAD.replace("host: 'api.openf1.org'", "host: 'openf1.org'")]], declared: ['S03'] },
  { id: 'M6', what: 'the entry\'s id renamed', edits: [[ENTRY_HEAD, ENTRY_HEAD.replace("id: 'openf1-sessions-rate-limited'", "id: 'openf1-sessions-throttled'")]], declared: ['S02', 'S03'] },
  { id: 'M7', what: 'the entry\'s class known-defect -> environment', edits: [[ENTRY_HEAD, ENTRY_HEAD.replace("class: 'known-defect'", "class: 'environment'")]], declared: ['S03'] },
  { id: 'M8', what: 'the sibling entry\'s class known-defect -> environment', edits: [[SIBLING_HEAD, SIBLING_HEAD.replace("class: 'known-defect'", "class: 'environment'")]], declared: ['S03'] },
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

function runTests(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `o429-${label}-`));
  fs.writeFileSync(path.join(dir, 'field_browser.test.js'), text);
  for (const f of ['playwright.config.js', 'package.json']) fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.symlinkSync(path.join(REPO, 'docs'), path.join(dir, 'docs'));
  const r = spawnSync(path.join(REPO, 'node_modules', '.bin', 'playwright'), ['test', 'field_browser.test.js', '-g', 'Attribution logic', '--reporter=json', '--retries=0'], { cwd: dir, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  let report = null;
  try { report = JSON.parse(r.stdout); } catch { /* reported below */ }
  const specs = [];
  const walk = (suite) => { for (const sp of suite.specs || []) specs.push({ id: sp.title.split(' ')[0], ok: sp.ok }); for (const s of suite.suites || []) walk(s); };
  if (report) for (const s of report.suites || []) walk(s);
  return { specs, failed: specs.filter((x) => !x.ok).map((x) => x.id), ran: specs.length, parsed: !!report };
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(TEST, m.edits, m.id) }));
const results = [];
let bad = 0;

const control = runTests('control', TEST);
const controlOk = control.parsed && control.ran === TESTS.length && control.failed.length === 0 && same(control.specs.map((x) => x.id), TESTS);
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.ran} tests ran (${control.specs.map((x) => x.id).join(', ')}); failing: [${control.failed.join(', ')}]`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, ran: control.ran, failed: control.failed });

for (const { m, text } of built) {
  const r = runTests(m.id, text);
  const ok = r.parsed && r.ran === TESTS.length && same(r.failed, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${r.failed.join(', ')}]  (${r.ran} tests ran)`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: r.failed, ran: r.ran, ok, equivalent: !!m.equivalent });
}

const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; each run executed the ${TESTS.length} no-network tests (${TESTS.join(', ')})`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'playwright over a mutated scratch copy of field_browser.test.js', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
