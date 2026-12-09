#!/usr/bin/env node
// Mutation proof (Rule 90) for the two things the 2026-12-09 provider removal ADDED to this repo:
//
//   A.  smoke.js block A767 (docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md, section 13). It executes the real text of
//       fetchESPNAthleteStats and the in-memory cache that was renamed when the provider was removed. `node --check` cannot see a
//       half-finished rename: the undeclared name is swallowed by the function's own try/catch and the function returns no stats.
//       Each mutant below breaks that rename (or the behaviour A767 claims) on a scratch copy of index.html and runs the real
//       `node smoke.js <copy>`; A767 must go red on the declared cases, and on nothing else among its own assertions.
//   B.  the zero-count entry docs/exposed-secrets.sha256 gained for the removed key. The scanner is run, unchanged, over small
//       scratch trees: one clean (must pass at 0), one with the literal planted in two syntaxes (must fail at 1 each), and one
//       holding the three files that carried the literal at HEAD 30162ad6 (must fail at 3: the entry is red on the old tree).
//
//   node outbox/provider-removal-mutation-2026-12-09.mjs     run from anywhere; it resolves the repo root from its own path
//
// THE RED SETS BELOW WERE WRITTEN BEFORE THE FIRST RUN. The verdict for a smoke mutant compares only the A767 labels; any other
// assertion that goes red is printed as "also red" and does not change the verdict (a mutant can legitimately trip a neighbour).
// The control must be clean on EVERYTHING. An anchor that is not unique, or a mutation that did not change the copy, is a harness
// failure and prints NOT RUN: a result with nothing mutated is worse than no result (Rule 90's corollary).
//
// The removed key is never printed. Section B finds it by its SHA-256 (the registry's own method) and writes it only into scratch
// trees under the OS temp directory, which are deleted at the end.

import { readFileSync, writeFileSync, mkdirSync, rmSync, mkdtempSync, copyFileSync } from 'node:fs';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRATCH = mkdtempSync(join(tmpdir(), 'provider-removal-mut-'));
const sha = (s) => createHash('sha256').update(s).digest('hex');
const KEY_SHA = '43a6267954e086c956029bdfc593250bc2c03c1f5615ebeef244d822f0d3bd17';
const OLD_HEAD = '30162ad6';
const run = (cmd, args, opts = {}) => new Promise((resolve) => {
  execFile(cmd, args, { cwd: ROOT, maxBuffer: 1 << 28, timeout: 600000, ...opts }, (err, stdout, stderr) =>
    resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, out: String(stdout) + String(stderr) }));
});

// ───────────────────────── A. smoke.js A767 ─────────────────────────
const page = readFileSync(join(ROOT, 'index.html'), 'utf8');
const A = (label) => 'A767/' + label;
const ALL = [A('T1'), A('T2'), A('T3'), A('T4'), 'A767'];   // 'A767' alone is the coverage assertion
const mutants = [
  { id: 'C0', kind: 'control', what: 'the page as committed (nothing changed): smoke must be green on everything', find: null, repl: null, red: [] },
  { id: 'A1', kind: 'smoke', what: 'the cache WRITE renamed back to the old name (the half-finished rename: swallowed by the try/catch, the function returns no stats)',
    find: '_espnAthleteStatCache[ck] = line;', repl: '_bdlStatCache[ck] = line;', red: [A('T1'), A('T2')] },
  { id: 'A2', kind: 'smoke', what: 'the cache READ renamed back to the old name (thrown outside the try: the function rejects, the sandbox child dies)',
    find: 'if (_espnAthleteStatCache[ck]) { results.push(_espnAthleteStatCache[ck]); continue; }', repl: 'if (_bdlStatCache[ck]) { results.push(_bdlStatCache[ck]); continue; }', red: ALL },
  { id: 'A3', kind: 'smoke', what: 'the cache write DELETED (nothing is remembered: the repeat call asks ESPN again)',
    find: '_espnAthleteStatCache[ck] = line;', repl: 'void 0;', red: [A('T1'), A('T2')] },
  { id: 'A4', kind: 'smoke', what: 'the cache DECLARATION renamed back (A767 cannot find its own start anchor)',
    find: 'const _espnAthleteStatCache = {};', repl: 'const _bdlStatCache = {};', red: ALL },
  { id: 'A5', kind: 'smoke', what: 'a search that finds no athlete is REMEMBERED in the cache (a miss must be asked again)',
    find: 'if (!athlete?.id) continue;\n      // Step 2: fetch statistics', repl: "if (!athlete?.id) { _espnAthleteStatCache[ck] = ''; continue; }\n      // Step 2: fetch statistics", red: [A('T3')] },
  { id: 'A6', kind: 'smoke', what: "a sport the map does not hold ('Soccer') is added to ESPN_ATHLETE_SPORT_MAP (it must stay: no request, no line)",
    find: "'College Football': 'football/college-football',\n};", repl: "'College Football': 'football/college-football',\n  'Soccer':           'basketball/nba',\n};", red: [A('T4')] },
  { id: 'A7', kind: 'smoke', what: 'the cache key prefix changed (the cached key is part of what A767 pins)',
    find: 'const ck = `espn_ath_', repl: 'const ck = `x_ath_', red: [A('T1'), A('T2')] },
  { id: 'A8', kind: 'smoke', what: 'the points label changed from PPG to PTS (the line built from the statistics is part of what A767 pins)',
    find: '${pts} PPG', repl: '${pts} PTS', red: [A('T1'), A('T2')] },
];

const prepared = mutants.map((m) => {
  const dir = join(SCRATCH, 'mut-' + m.id);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'index.html');
  let text = page, anchorCount = null, applied = null, note = '';
  if (m.find !== null) {
    anchorCount = page.split(m.find).length - 1;
    if (anchorCount === 1) { text = page.replace(m.find, () => m.repl); applied = text !== page && text.includes(m.repl); }
    else note = `anchor occurs ${anchorCount} times in index.html (must be exactly 1)`;
    if (anchorCount === 1 && !applied) note = 'the mutation did not change the copy';
  }
  writeFileSync(file, text);
  return { ...m, file, anchorCount, applied, note, runnable: m.find === null || (anchorCount === 1 && applied) };
});

async function pool(items, width, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: width }, async () => {
    for (;;) { const i = next++; if (i >= items.length) return; out[i] = await fn(items[i]); }
  }));
  return out;
}

// ───────────────────────── B. exposed-secrets registry entry ─────────────────────────
function findLiteral(text) {
  const cands = new Set();
  for (const m of text.matchAll(/'([^'\n]{8,200})'|"([^"\n]{8,200})"|`([^`\n]{8,200})`/g)) cands.add(m[1] ?? m[2] ?? m[3]);
  for (const t of text.split(/[\s,;()[\]{}<>'"`]+/)) if (t.length >= 8 && t.length <= 200) cands.add(t);
  for (const c of cands) if (sha(c) === KEY_SHA) return c;
  return null;
}
const showAtOld = (f) => { try { return execFileSync('git', ['show', `${OLD_HEAD}:${f}`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString('utf8'); } catch { return null; } };
const oldFiles = ['src/legacy/field.js', 'index.html', 'indexreview.html'].map((f) => ({ f, text: showAtOld(f) }));
const literal = oldFiles.map((o) => (o.text ? findLiteral(o.text) : null)).find(Boolean) || null;

function makeTree(name, files) {
  const dir = join(SCRATCH, 'tree-' + name);
  mkdirSync(join(dir, 'docs'), { recursive: true });
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  copyFileSync(join(ROOT, 'docs/exposed-secrets.sha256'), join(dir, 'docs/exposed-secrets.sha256'));
  copyFileSync(join(ROOT, 'scripts/check-exposed-secrets.mjs'), join(dir, 'scripts/check-exposed-secrets.mjs'));
  for (const [p, t] of Object.entries(files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), t); }
  return dir;
}
const trees = literal === null ? [] : [
  { id: 'B0', kind: 'registry', what: 'a clean tree (a decoy file that only reads the key from the environment): the zero entry must PASS at 0', files: { 'decoy.js': 'const K = process.env.PROVIDER_KEY;\n' }, expect: { code: 0, found: 0 } },
  { id: 'B1', kind: 'registry', what: 'the literal planted in a single-quoted JS string: the zero entry must FAIL with 1 found', files: { 'planted.js': `const K = '${literal}';\n` }, expect: { code: 1, found: 1 } },
  { id: 'B2', kind: 'registry', what: 'the literal planted as a bare token in prose: the zero entry must FAIL with 1 found', files: { 'planted.md': `the key is ${literal} and it leaked\n` }, expect: { code: 1, found: 1 } },
  { id: 'B3', kind: 'registry', what: `the three files that carried the literal at HEAD ${OLD_HEAD} (field.js, index.html, indexreview.html): the zero entry must FAIL with 3 found (red on the old tree)`,
    files: Object.fromEntries(oldFiles.filter((o) => o.text).map((o) => [o.f, o.text])), expect: { code: 1, found: 3 } },
];

// ───────────────────────── run ─────────────────────────
console.log('mutation proof for the 2026-12-09 provider removal: smoke.js A767 and the exposed-secrets zero entry');
console.log(`repo root: ${ROOT}`);
console.log(`index.html sha256 (proved)        ${sha(page)}`);
console.log(`smoke.js sha256 (proved)          ${sha(readFileSync(join(ROOT, 'smoke.js')))}`);
console.log(`exposed-secrets.sha256 (proved)   ${sha(readFileSync(join(ROOT, 'docs/exposed-secrets.sha256')))}`);
console.log(`check-exposed-secrets.mjs (proved) ${sha(readFileSync(join(ROOT, 'scripts/check-exposed-secrets.mjs')))}`);
console.log(`the removed key was found in the old files by its hash: ${literal !== null ? 'yes (value not printed)' : 'NO - section B cannot run'}`);
console.log('');

let asDeclared = 0, total = 0, anchorsOk = 0, anchorsNeeded = 0;
const smokeResults = await pool(prepared, 3, async (m) => {
  if (!m.runnable) return { m, res: null };
  const r = await run(process.execPath, ['smoke.js', m.file]);
  return { m, res: r };
});
for (const { m, res } of smokeResults) {
  total++;
  if (m.find !== null) anchorsNeeded++;
  if (!m.runnable) { console.log(`${m.id}  NOT RUN [${m.kind}] ${m.what}\n      ${m.note}`); continue; }
  if (m.find !== null) anchorsOk++;
  const reds = [...res.out.matchAll(/^\s*❌\s+(\S+)/gm)].map((x) => x[1]);
  const passLine = (res.out.match(/── Results: (\d+) passed, (\d+) failed/) || []);
  const a767 = reds.filter((x) => x.startsWith('A767'));
  const other = reds.filter((x) => !x.startsWith('A767'));
  const want = [...m.red].sort().join(','), got = [...a767].sort().join(',');
  let ok = want === got;
  if (m.kind === 'control') ok = ok && other.length === 0 && passLine[2] === '0' && res.code === 0;
  if (ok) asDeclared++;
  console.log(`${m.id}  ${ok ? 'AS-DECLARED' : 'NOT AS DECLARED'} [${m.kind}] ${m.what}`);
  console.log(`      declared A767 red: [${[...m.red].join(', ')}]`);
  console.log(`      observed A767 red: [${a767.join(', ')}]   smoke: ${passLine[1] ?? '?'} passed, ${passLine[2] ?? '?'} failed, exit ${res.code}`);
  if (other.length) console.log(`      also red (not A767; informational${m.kind === 'control' ? ', but the control must be clean' : ''}): [${other.join(', ')}]`);
}

let regRuns = 0, regOk = 0;
for (const t of trees) {
  total++; regRuns++;
  const dir = makeTree(t.id, t.files);
  const r = await run(process.execPath, ['scripts/check-exposed-secrets.mjs'], { cwd: dir });
  const line = r.out.split('\n').find((l) => l.includes('BDL_API_KEY literal')) || '';
  const verdict = /^PASS/.test(line) ? 'PASS' : /^FAIL/.test(line) ? 'FAIL' : '(no line)';
  const foundM = r.out.match(/→ (\d+) found/);
  const found = verdict === 'PASS' ? 0 : foundM ? Number(foundM[1]) : null;
  const ok = r.code === t.expect.code && found === t.expect.found && verdict === (t.expect.code === 0 ? 'PASS' : 'FAIL');
  if (ok) { asDeclared++; regOk++; }
  console.log(`${t.id}  ${ok ? 'AS-DECLARED' : 'NOT AS DECLARED'} [${t.kind}] ${t.what}`);
  console.log(`      declared: exit ${t.expect.code}, the zero entry ${t.expect.code === 0 ? 'PASS' : 'FAIL'}, ${t.expect.found} found`);
  console.log(`      observed: exit ${r.code}, the zero entry ${verdict}, ${found} found`);
}
if (literal === null) { console.log('B0-B3 NOT RUN: the literal could not be found in the old files by its hash'); }

rmSync(SCRATCH, { recursive: true, force: true });
const smokeRuns = prepared.length, smokeMut = prepared.filter((m) => m.kind === 'smoke').length;
console.log('');
console.log(`coverage: ${total} of ${smokeRuns + 4} runs executed (smoke: ${smokeRuns} = ${smokeMut} mutants + 1 control; registry: ${trees.length} of 4 = ${Math.max(trees.length - 1, 0)} mutants + ${trees.length ? 1 : 0} control); ` +
  `anchors unique and applied: ${anchorsOk} of ${anchorsNeeded}; ${asDeclared} of ${smokeRuns + 4} behaved exactly as declared; ` +
  `NOT covered here: the localStorage-hit branch of fetchESPNAthleteStats, the multi-name join, the other sports, and the full-repository scan (run separately: exit 0, 0 found, the entry at 0)`);
process.exit(asDeclared === smokeRuns + 4 ? 0 : 1);
