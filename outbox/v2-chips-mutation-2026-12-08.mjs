// Mutation proof for smoke A761 (V2 cards draw the broadcast chips the relay's labels resolve to). Rule 90 / MUTATE-FIRST-A: an assertion is not trusted until it has failed on purpose.
// Spec: docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md, Q1 (a), Task 2 and Done condition 3.
//
//   node outbox/v2-chips-mutation-2026-12-08.mjs            (from the repo root; reads ./index.html and ./smoke.js, which must be in sync with src/legacy/field.js)
//   OUT=<path.json> writes the rows; the exit code is 0 only if every mutation behaved exactly as declared.
//
// Every mutation is applied to a COPY of index.html in a temp directory; nothing in the repo is modified. The harness ABORTS (it does not report) unless the anchor occurs exactly once and the
// replacement changed the text. The set of assertions each mutation must turn red is declared HERE, from the mechanism, before the first run, and compared EXACTLY.
//
// The mechanism. A761 runs the real text of six pieces in a sandbox and compares 24 designed cases (B1-B11 the helper, G1-G5 the card builder, M1-M3 the mapper, I1-I5 the injector); its coverage
// line fails when a piece cannot be cut out (anchor missing or not unique), when a case did not run, or when one threw. A case that THROWS is red, like one that disagrees.
//   V1 dedupe dropped: only B4 repeats a label.                 V2 EQUIVALENT: the typeof guard (find returns undefined for a non-string label anyway).
//   V3 case-insensitive lookup: only B8 offers a label that differs from an SR name by case alone.
//   V4 array guard dropped: B6 offers undefined and an object (a throw), and M2 maps a relay row with no `streams` (the same throw).
//   V5 expandStreams not applied (keys returned as strings): every case that reads .key, .name or the object, and not the ones that read .length.
//   V6 `streams` not threaded by mapV2ToESPN: the three mapper cases. V7 injector does not pass `streams`: the cases that need the relay's bundle to arrive (I1, I3, I5).
//   V8 merge keeps no existing bundle: I2. V9 `_v2SectionGame` sets `streams` when empty: G2, and I1's second row.
//   V10 merge test without `.length`: I5 (a row whose own bundle is empty would keep it). V11 `streams` dropped from _v2SectionGame's parameters: every call throws (a ReferenceError), G1-G5 and I1-I5.
//   CORRECTED AFTER THE FIRST RUN (kept: outbox/v2-chips-mutation-first-run-2026-12-08.{txt,json}; 10 of 13 as declared, the three mismatches below, none a surprise of the page):
//     V4, V6 and V11 turn the coverage line `A761` red too: it fails when ANY case threw (the sentence above says so and the declared sets did not apply it), and each of the three makes a case throw
//     (V4 B6 and M2, V6 M1 reads .map of undefined, V11 every _v2SectionGame call). `A761` is added to those three declared sets. This was a declaration error found by re-reading the assertion, after the run.
//     V11 also left I2 and I4 GREEN, which the declared set said were red: the injector swallows the ReferenceError (its catch hands it to captureFieldError) and leaves the existing row untouched, which is
//     exactly what I2 and I4 expect, so they could not tell a kept bundle from a crashed injector. That is a defect of the ASSERTION, not of the declaration: the injector cases now also return the number of
//     errors swallowed and want 0 (I1 to I5), and V11's declared set stands for I1 to I5.
//   V12 the helper cannot be cut out (its name changed): the whole assertion group, coverage line included.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = process.env.OUT || null;
const REPO = process.cwd();
const SRC = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');

const CASES = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10', 'B11', 'G1', 'G2', 'G3', 'G4', 'G5', 'M1', 'M2', 'M3', 'I1', 'I2', 'I3', 'I4', 'I5'].map((c) => `A761/${c}`);
const ALL = [...CASES, 'A761'];
const ids = (...xs) => xs.map((c) => `A761/${c}`);

const A_DEDUPE = 'if (key && !keys.includes(key)) keys.push(key);';
const A_TYPEOF = "const key = typeof label === 'string' ? Object.keys(SR).find(k => SR[k][0] === label) : undefined;";
const A_EXACT = 'SR[k][0] === label)';
const A_GUARD = '  if (!Array.isArray(relayStreams)) return [];\n';
const A_EXPAND = '  return expandStreams(keys);\n}';
const A_MAP = '    streams: v2StreamsToBundle(fg.streams),\n';
const A_PASS = '        streams: e.streams,\n';
const A_MERGE = "        if (prev && Array.isArray(prev.streams) && prev.streams.length) merged.streams = prev.streams;\n";
const A_SPREAD = '...(Array.isArray(streams) && streams.length ? { streams } : {}),';
const A_PARAM = 'homeCuratedRank, awayCuratedRank, streams }) {';
const A_NAME = 'function v2StreamsToBundle(relayStreams) {';

const MUT = [
  { id: 'Z0', what: 'control: the source as committed', find: null, expect: [] },
  { id: 'V1', what: 'dedupe dropped: a label twice is two chips', find: A_DEDUPE, repl: 'if (key) keys.push(key);', expect: ids('B4') },
  { id: 'V2', what: 'EQUIVALENT: the typeof guard removed', find: A_TYPEOF, repl: 'const key = Object.keys(SR).find(k => SR[k][0] === label);', expect: [] },
  { id: 'V3', what: 'lookup ignores case', find: A_EXACT, repl: 'String(SR[k][0]).toLowerCase() === String(label).toLowerCase())', expect: ids('B8') },
  { id: 'V4', what: 'the array guard dropped', find: A_GUARD, repl: '', expect: [...ids('B6', 'M2'), 'A761'] },
  { id: 'V5', what: 'expandStreams not applied: the SR keys are returned as strings', find: A_EXPAND, repl: '  return keys;\n}', expect: ids('B1', 'B3', 'B4', 'B5', 'B9', 'B10', 'M1') },
  { id: 'V6', what: 'mapV2ToESPN does not thread `streams`', find: A_MAP, repl: '', expect: [...ids('M1', 'M2', 'M3'), 'A761'] },
  { id: 'V7', what: 'the injector does not pass `streams` to the card builder', find: A_PASS, repl: '', expect: ids('I1', 'I3', 'I5') },
  { id: 'V8', what: 'the merge does not keep an existing bundle', find: A_MERGE, repl: '', expect: ids('I2') },
  { id: 'V9', what: '_v2SectionGame sets `streams` even when empty', find: A_SPREAD, repl: '...(Array.isArray(streams) ? { streams } : {}),', expect: ids('G2', 'I1') },
  { id: 'V10', what: 'the merge keeps an existing EMPTY bundle (no .length test)', find: 'Array.isArray(prev.streams) && prev.streams.length) merged.streams', repl: 'Array.isArray(prev.streams)) merged.streams', expect: ids('I5') },
  { id: 'V11', what: '`streams` dropped from _v2SectionGame\'s parameters', find: A_PARAM, repl: 'homeCuratedRank, awayCuratedRank }) {', expect: [...ids('G1', 'G2', 'G3', 'G4', 'G5', 'I1', 'I2', 'I3', 'I4', 'I5'), 'A761'] },
  { id: 'V12', what: 'the helper cannot be cut out of the page (its name changed)', find: A_NAME, repl: 'function v2StreamsToBundleX(relayStreams) {', expect: ALL },
];

const MUTDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'A761-mutants-'));
const rows = [];
let anchorsOk = 0, anchorsNeeded = 0;
for (const m of MUT) {
  let text = SRC;
  if (m.find !== null) {
    anchorsNeeded++;
    const n = SRC.split(m.find).length - 1;
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times (must be exactly 1): ${JSON.stringify(m.find.slice(0, 90))}`); process.exit(3); }
    text = SRC.replace(m.find, () => m.repl);
    if (text === SRC) { console.error(`ABORT ${m.id}: the replacement did not change the page`); process.exit(3); }
    anchorsOk++;
  }
  const file = path.join(MUTDIR, `${m.id}.html`);
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, ['smoke.js', file], { cwd: REPO, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const res = out.match(/── Results: (\d+) passed, (\d+) failed/);
  const failedIds = [...out.matchAll(/^\s*❌\s+(\S+)/gm)].map((x) => x[1]);
  const exp = [...m.expect].sort(), got = [...failedIds].sort();
  const same = JSON.stringify(exp) === JSON.stringify(got);
  const consistent = !!res && Number(res[2]) === failedIds.length;
  rows.push({ id: m.id, what: m.what, expected: exp, got, passed: res ? Number(res[1]) : null, failed: res ? Number(res[2]) : null, verdict: same && consistent ? 'AS-DECLARED' : 'MISMATCH' });
}
fs.rmSync(MUTDIR, { recursive: true, force: true });

console.log('spec A761 (V2 cards draw the relay\'s resolvable broadcast labels)');
for (const r of rows) {
  console.log(`${r.id}  ${r.verdict.padEnd(11)} failed=${String(r.failed).padStart(2)}  ${r.what}`);
  console.log(`      declared: [${r.expected.map((x) => x.replace('A761/', '')).join(', ')}]`);
  console.log(`      observed: [${r.got.map((x) => x.replace('A761/', '')).join(', ')}]`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
const equiv = rows.filter((r) => r.expected.length === 0 && r.id !== 'Z0').length;
console.log(`\ncoverage: ${rows.length} of ${MUT.length} runs (${MUT.length - 1 - equiv} mutants that must turn rows red, ${equiv} equivalent survivor declared, 1 control); anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} (the control has none); ${rows.length - bad.length} of ${rows.length} behaved exactly as declared`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ spec: 'A761', rows, anchorsOk, anchorsNeeded }, null, 2));
process.exit(bad.length ? 1 : 0);
