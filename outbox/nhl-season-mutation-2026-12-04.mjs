#!/usr/bin/env node
// Mutation proof for smoke assertion A757 (the NHL playoff-leaders feed asks for the season of today's ET slate date, executed) and for the fix it pins:
// fetchNHLPlayoffLeaders names nhlSeasonIdForDate(TODAY_ISO) instead of the literal 20252026, with game type 3 kept.
//
//   node outbox/nhl-season-mutation-2026-12-04.mjs [--json-out <path>]       (from the repo root; no network; index.html must be in sync with src/legacy/field.js)
//
// Each variant is a copy of index.html with ONE edit (P0 has two, which together restore the source before the fix); the real smoke.js runs on the copy
// (`node smoke.js <copy>`) and the assertions that fail are read from its own output. The control is the unedited file.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). "fails" = the A757 case ids that must go red ("cov" is the coverage assertion), and NO other
// assertion of smoke.js may. The cases: H1 to H8 are boundary days of nhlSeasonIdForDate (H1 2026-06-30, H2 2026-07-01, H3 2026-12-04, H4 2027-01-01, H5 2027-04-15, H6 2027-06-30,
// H7 2027-07-01, H8 2028-02-29), H9 six values that are not a date, F1 the fetcher on 2026-12-04, F2 on 2026-06-30, F3 on 2026-07-01 (each reads both request URLs whole).
//   control  the file as it is.                                                                                          fails: none
//   P0       the source before the fix: the helper is gone and the call site names the literal. The sandbox cannot even
//            reference the helper, so every case and the coverage line go red.                                          fails: H1 H2 H3 H4 H5 H6 H7 H8 H9 F1 F2 F3 cov
//   M1       the league year turns over on July 2 (`>= 7` becomes `> 7`): July 1 still names the old season.            fails: H2 H7 F3
//   M2       it turns over on June 1 (`>= 7` becomes `>= 6`): June 30 names the new season.                              fails: H1 H6 F2
//   M3       the before-July months stop subtracting a year: January to June name the season that starts next.           fails: H1 H4 H5 H6 H8 F2
//   M4       the second year is start + 2: every id is wrong, but a malformed date still throws first.                     fails: H1 H2 H3 H4 H5 H6 H7 H8 F1 F2 F3
//   M5       the id is start * 1000 + ...: every id is wrong, the same set.                                                fails: H1 H2 H3 H4 H5 H6 H7 H8 F1 F2 F3
//   M6       a malformed date returns null instead of throwing.                                                           fails: H9
//   M7       the month group accepts any two digits: month 13 passes, the other five inputs still throw.                  fails: H9
//   M8       the call site names the literal 20252026 again: December and July 1 ask for last season, June 30 still matches. fails: F1 F3
//   M11      the game type becomes 2 (regular season): every request URL changes.                                          fails: F1 F2 F3
//   M12      the skater URL drops the season segment.                                                                      fails: F1 F2 F3
//   M13      the goalie URL names the literal 20252026: the skater URL is right, June 30 happens to match.                fails: F1 F3
// A variant whose failing set differs from the declaration is a MISMATCH and is investigated, not explained (Rule 77). The harness asserts that every anchor it edits occurs
// exactly once and that the edit changed the text; a run that printed no results line is a MISMATCH, never a pass.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();
const HTML = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const count = (s, needle) => { let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
let anchorsChecked = 0;
function edit(id, edits) {
  let cur = HTML;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 110))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
    anchorsChecked += 1;
  }
  if (cur === HTML) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

const FN = "function nhlSeasonIdForDate(iso) {\n"
  + "  const m = /^(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$/.exec(iso);\n"
  + "  if (!m) throw new Error('nhlSeasonIdForDate: not a YYYY-MM-DD date: ' + String(iso));\n"
  + "  const start = Number(m[2]) >= 7 ? Number(m[1]) : Number(m[1]) - 1;\n"
  + "  return start * 10000 + (start + 1);\n"
  + "}\n";
const START = '  const start = Number(m[2]) >= 7 ? Number(m[1]) : Number(m[1]) - 1;\n';
const RET = '  return start * 10000 + (start + 1);\n';
const THROW = "  if (!m) throw new Error('nhlSeasonIdForDate: not a YYYY-MM-DD date: ' + String(iso));\n";
const MONTH = '-(0[1-9]|1[0-2])-';
const SITE = '      const season = nhlSeasonIdForDate(TODAY_ISO);\n';
const GAMETYPE = '      const gameType = 3; // playoffs\n';
const SKURL = '      const skUrl = `${base}/v1/skater-stats-leaders/${season}/${gameType}?categories=points,goals,assists&limit=10`;\n';
const GKURL = '      const gkUrl = `${base}/v1/goalie-stats-leaders/${season}/${gameType}?categories=wins,goalsAgainstAverage,savePctg&limit=10`;\n';

const ALL = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'F1', 'F2', 'F3'];
const EXPECT = {
  control: [],
  P0: [...ALL, 'cov'],
  M1: ['H2', 'H7', 'F3'],
  M2: ['H1', 'H6', 'F2'],
  M3: ['H1', 'H4', 'H5', 'H6', 'H8', 'F2'],
  M4: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'F1', 'F2', 'F3'],
  M5: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'F1', 'F2', 'F3'],
  M6: ['H9'],
  M7: ['H9'],
  M8: ['F1', 'F3'],
  M11: ['F1', 'F2', 'F3'],
  M12: ['F1', 'F2', 'F3'],
  M13: ['F1', 'F3'],
};
const VARIANTS = [
  { id: 'control', what: 'the file as it is', text: HTML },
  { id: 'P0', what: 'the source before the fix: the helper removed, the call site names the literal', text: edit('P0', [[FN, ''], [SITE, '      const season = 20252026;\n']]) },
  { id: 'M1', what: 'the league year turns over on July 2 (>= 7 becomes > 7)', text: edit('M1', [[START, START.replace('>= 7', '> 7')]]) },
  { id: 'M2', what: 'the league year turns over on June 1 (>= 7 becomes >= 6)', text: edit('M2', [[START, START.replace('>= 7', '>= 6')]]) },
  { id: 'M3', what: 'the before-July months stop subtracting a year', text: edit('M3', [[START, START.replace(': Number(m[1]) - 1;', ': Number(m[1]);')]]) },
  { id: 'M4', what: 'the second year is start + 2', text: edit('M4', [[RET, '  return start * 10000 + (start + 2);\n']]) },
  { id: 'M5', what: 'the id is start * 1000 + (start + 1)', text: edit('M5', [[RET, '  return start * 1000 + (start + 1);\n']]) },
  { id: 'M6', what: 'a malformed date returns null instead of throwing', text: edit('M6', [[THROW, '  if (!m) return null;\n']]) },
  { id: 'M7', what: 'the month group accepts any two digits', text: edit('M7', [[MONTH, '-(\\d{2})-']]) },
  { id: 'M8', what: 'the call site names the literal 20252026 again', text: edit('M8', [[SITE, '      const season = 20252026;\n']]) },
  { id: 'M11', what: 'the game type becomes 2', text: edit('M11', [[GAMETYPE, '      const gameType = 2; // playoffs\n']]) },
  { id: 'M12', what: 'the skater URL drops the season segment', text: edit('M12', [[SKURL, SKURL.replace('/${season}/${gameType}', '/${gameType}')]]) },
  { id: 'M13', what: 'the goalie URL names the literal 20252026', text: edit('M13', [[GKURL, GKURL.replace('/${season}/${gameType}', '/20252026/${gameType}')]]) },
];

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nhl-season-mut-'));
function runVariant(v) {
  const file = path.join(root, `${v.id}.html`);
  fs.writeFileSync(file, v.text);
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['smoke.js', file], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => p.kill('SIGKILL'), 240000);
    p.on('close', (code) => {
      clearTimeout(timer);
      const lines = out.split('\n');
      const failed = lines.filter((l) => l.includes('❌'));
      const a757 = [];
      const other = [];
      for (const l of failed) {
        const m = l.match(/A757\/(\w+)/);
        if (m) a757.push(m[1]);
        else if (/A757 — coverage/.test(l)) a757.push('cov');
        else other.push(l.trim().slice(0, 160));
      }
      const result = lines.find((l) => l.includes('── Results:'));
      resolve({ id: v.id, what: v.what, exit: code, a757: a757.sort(), other, resultsLine: result ? result.trim() : null });
    });
  });
}

const results = [];
const queue = [...VARIANTS];
const WORKERS = 4;
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let v = queue.shift(); v; v = queue.shift()) results.push(await runVariant(v));
}));
results.sort((a, b) => VARIANTS.findIndex((v) => v.id === a.id) - VARIANTS.findIndex((v) => v.id === b.id));

let mismatches = 0;
const rows = [];
for (const r of results) {
  const declared = EXPECT[r.id];
  const ok = JSON.stringify(r.a757) === JSON.stringify([...declared].sort()) && r.other.length === 0 && r.resultsLine !== null;
  if (!ok) mismatches += 1;
  console.log(`${r.id.padEnd(8)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${r.what}`);
  console.log(`         declared: ${declared.length ? declared.join(' ') : '(none fail)'}    observed: ${r.a757.length ? r.a757.join(' ') : '(none fail)'}${r.other.length ? `    OTHER FAILURES: ${r.other.join(' | ')}` : ''}`);
  console.log(`         smoke: ${r.resultsLine === null ? 'NO RESULTS LINE (exit ' + r.exit + ')' : r.resultsLine}`);
  rows.push({ id: r.id, what: r.what, declared, observed: r.a757, otherFailures: r.other, smokeResults: r.resultsLine, ok });
}
const mutants = VARIANTS.length - 1;
const line = `coverage: ${VARIANTS.length} variants (1 control, ${mutants} mutants), each a full run of smoke.js on an edited copy of index.html; ${VARIANTS.length - mismatches} of ${VARIANTS.length} as declared; anchors checked ${anchorsChecked}, each exactly once`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'smoke.js on edited copies of index.html; the failing A757 case ids read from its own output', coverage: line, rows }, null, 1)}\n`);
fs.rmSync(root, { recursive: true, force: true });
process.exit(mismatches === 0 ? 0 : 1);
