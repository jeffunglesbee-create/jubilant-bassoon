#!/usr/bin/env node
// Mutation proof for the --self-test of scripts/openf1-live-measure.mjs (Rule 90, MUTATE-FIRST-A: a check that has only ever passed has proven nothing).
//
//   node outbox/openf1-live-measure-mutation-2026-12-04.mjs [--json-out <path>]     (from the repo root; no browser, no network)
//
// Each mutant is a COPY of the script in a temp directory; nothing in the repo is modified. A mutant is run ONLY if every anchor occurs exactly once and the edit changed the text; otherwise
// the harness aborts (exit 2) rather than report. "Broken" means "did not print PASS under its own name": a crash that stops the self-test before a check prints breaks that check too, and the
// declaration says so where it happens (M15).
//
// Every run, the control included, is done with TZ=Pacific/Kiritimati (UTC+14), so that a date taken from the local clock differs from the UTC date (M9), and with the CLI's fetch replaced by a
// function that throws, so that no run of this harness can reach api.openf1.org even when a mutant defeats the day guard (M23). The control carries both edits, so it is the script as it is
// run here, and all 29 checks must pass in it.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run. Check names are abbreviated by their first words.
//   M1  live margin 30 -> 20 min                         -> 30 and 25 min before the start now read outside-before, and 30 min after the end reads outside-after: [P30, P25, PLO30]
//   M2  the lead-out phase can never be chosen            -> 20 min after the end and 30 min after it read outside-after: [PLO, PLO30]
//   M3  the start belongs to lead-in, not running         -> exactly the start reads lead-in: [PS]
//   M4  the end belongs to lead-out, not running          -> exactly the end reads lead-out: [PE]
//   M5  exactly 30 min before the start is outside        -> [P30]
//   M6  exactly 30 min after the end is outside           -> [PLO30]
//   M7  no window holds the moment -> the FIRST session   -> "nearest" reads Practice 1 for a time after Qualifying: [P31, FAR]; before the weekend Practice 1 is right either way
//   M8  the reducer keeps the FARTHEST session            -> [P31, FAR, EARLY, OVER]
//   M9  utcDate reads the local date (UTC+14 here)        -> 2026-12-04T23:59Z reads 12-05: [ON1]; the sessions window starts a day late: [BR]; the dry run names 2026-12-10 for 2026-12-09T10:00Z: [MAIN]
//   M10 an array's length is reported one short           -> the shapeOf array check, and sessions-latest (length 1 -> 0) loses its "latest=" note: [SH1, SUM]
//   M11 a truncated body is no longer marked truncated    -> [SH5]
//   M12 the byte cap is never reached                     -> [RC1]
//   M13 the pacing sleeps 0 ms                            -> [RM2]
//   M14 a sleep before the first request too              -> [RM2]
//   M15 a thrown fetch is rethrown, not recorded          -> runMeasure throws inside the self-test: nothing after the readCapped checks prints: [RM1, RM2, RM3, RM4, RM5, COV, SUM, CMP, MAIN, BR]
//   M16 ok means status < 500                             -> the 401 reads ok, and the 2xx count is 4, not 2: [RM3, COV]
//   M17 every header is kept                              -> [RM5]
//   M18 position carries a date filter                    -> [BR]
//   M19 the "reference session" note is inverted          -> [SUM]
//   M20 "responded" counts only the 2xx                   -> [COV]
//   M21 a sample is complete when SOME request responded  -> [CMP]
//   M22 an empty sample is complete                       -> [CMP]
//   M23 the day guard is inverted                         -> an unlisted day proceeds to measure instead of asking 0 requests: [MAIN]
//
// FIRST RUN, 2026-12-04 (kept: outbox/openf1-live-measure-mutation-firstrun-2026-12-04.{txt,json}): 22 of 24 behaved as declared. M7 and M8 each turned P31 red as well, and P31 was not in
// their declared sets. Not a hole: P31's moment, Qualifying start minus 31 minutes = 2026-12-05T13:29Z, lies inside no session's window, so the answer comes from the same nearest-session
// fallback that M7 and M8 break; the first declaration had treated P31 as independent of the fallback. Checked by a command that shares nothing with this harness
// (outbox/openf1-live-measure-p31-confirm-2026-12-04.mjs, output in outbox/openf1-live-measure-p31-confirm-result-2026-12-04.txt): unmutated it answers outside-before / Qualifying, under M7
// and under M8 it answers outside-after / Practice 1. The sets above are the corrected ones; the result files are from the rerun with them.
//
// NOT mutated, stated so the gap is not inferred away (Rule 91): the network half of main() (the real fetch, the real sleep, the JSON write, the exit code from `complete`): it needs the
// vendor and a clock, so it is proven by the first scheduled sample's artifact, not here; and `--summarize`'s file reading.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const TARGET = path.join(REPO, 'scripts', 'openf1-live-measure.mjs');
const OUT = (() => { const i = process.argv.indexOf('--json-out'); return i >= 0 ? process.argv[i + 1] : null; })();
const SRC = fs.readFileSync(TARGET, 'utf8');

const N = {
  P31: 'phaseOf: 31 minutes before the start is outside-before', P30: 'phaseOf: exactly 30 minutes before the start is lead-in', P25: 'phaseOf: 25 minutes before the start is lead-in',
  PS: 'phaseOf: exactly the start is running', PE: 'phaseOf: exactly the end is running', PLO: 'phaseOf: 20 minutes after the end is lead-out', PLO30: 'phaseOf: exactly 30 minutes after the end is lead-out',
  FAR: 'phaseOf: between sessions it names the NEAREST one', EARLY: 'phaseOf: before the first session of the weekend', OVER: 'phaseOf: where two windows overlap',
  ON1: 'onlyOn: a time on a listed UTC date is accepted', ON2: 'onlyOn: a date that is not listed is refused',
  SH1: 'shapeOf: an array reads its length, first and last row', SH2: 'shapeOf: an empty array reads length 0', SH3: 'shapeOf: an object body reads its keys and its detail',
  SH4: 'shapeOf: a body that is not JSON reads as text', SH5: 'shapeOf: a body read only to the cap is truncated', RC1: 'readCapped: a 100000-byte body is read to the cap', RC2: 'readCapped: a small body is read whole',
  RM1: 'runMeasure: five rows in the order', RM2: 'runMeasure: paced, one sleep of PACE_MS', RM3: 'runMeasure: a 401 is recorded as a response', RM4: 'runMeasure: a thrown fetch becomes a row',
  RM5: 'runMeasure: only allow-listed headers are kept', COV: 'coverageLine: counts responses and 2xx separately', SUM: 'summaryRows: one line per request',
  CMP: 'completeOf: complete only when every request got a response', MAIN: 'main: a day that is not listed asks 0 requests', BR: 'buildRequests: the sessions window runs',
};
const ALL = Object.keys(N);

const STUB = [['fetchFn: fetch,', "fetchFn: () => { throw new Error('blocked by the mutation harness'); },"]];
const FROM_CRASH = ['RM1', 'RM2', 'RM3', 'RM4', 'RM5', 'COV', 'SUM', 'CMP', 'MAIN', 'BR'];
const MUTANTS = [
  { id: 'M1', what: 'live margin 30 -> 20 min', edits: [['export const LIVE_MARGIN_MS = 30 * 60 * 1000;', 'export const LIVE_MARGIN_MS = 20 * 60 * 1000;']], declared: ['P30', 'P25', 'PLO30'] },
  { id: 'M2', what: 'the lead-out phase can never be chosen', edits: [["else if (nowMs <= pick.end + LIVE_MARGIN_MS) phase = 'lead-out';", "else if (nowMs <= pick.end) phase = 'lead-out';"]], declared: ['PLO', 'PLO30'] },
  { id: 'M3', what: 'the start belongs to lead-in, not running', edits: [["else if (nowMs < pick.start) phase = 'lead-in';", "else if (nowMs <= pick.start) phase = 'lead-in';"]], declared: ['PS'] },
  { id: 'M4', what: 'the end belongs to lead-out, not running', edits: [["else if (nowMs <= pick.end) phase = 'running';", "else if (nowMs < pick.end) phase = 'running';"]], declared: ['PE'] },
  { id: 'M5', what: 'exactly 30 min before the start is outside', edits: [["if (nowMs < pick.start - LIVE_MARGIN_MS) phase = 'outside-before';", "if (nowMs <= pick.start - LIVE_MARGIN_MS) phase = 'outside-before';"]], declared: ['P30'] },
  { id: 'M6', what: 'exactly 30 min after the end is outside', edits: [["else if (nowMs <= pick.end + LIVE_MARGIN_MS) phase = 'lead-out';", "else if (nowMs < pick.end + LIVE_MARGIN_MS) phase = 'lead-out';"]], declared: ['PLO30'] },
  { id: 'M7', what: 'no window holds the moment: the first session', edits: [['const pool = inWindow.length > 0 ? inWindow : spans;', 'const pool = inWindow.length > 0 ? inWindow : [spans[0]];']], declared: ['P31', 'FAR'] },
  { id: 'M8', what: 'the reducer keeps the farthest session', edits: [['(gap(x) < gap(best) || (gap(x) === gap(best)', '(gap(x) > gap(best) || (gap(x) === gap(best)']], declared: ['P31', 'FAR', 'EARLY', 'OVER'] },
  { id: 'M9', what: 'utcDate reads the local date', edits: [['export const utcDate = (ms) => new Date(ms).toISOString().slice(0, 10);', "export const utcDate = (ms) => new Date(ms).toLocaleDateString('en-CA');"]], declared: ['ON1', 'BR', 'MAIN'] },
  { id: 'M10', what: "an array's length is reported one short", edits: [["{ kind: 'array', length: v.length, firstRow:", "{ kind: 'array', length: v.length - 1, firstRow:"]], declared: ['SH1', 'SUM'] },
  { id: 'M11', what: 'a truncated body is no longer marked truncated', edits: [["  if (!complete) return { kind: 'truncated', prefix: text.slice(0, 120) };\n", '']], declared: ['SH5'] },
  { id: 'M12', what: 'the byte cap is never reached', edits: [['if (got > cap) { truncated = true;', 'if (got > cap * 1000) { truncated = true;']], declared: ['RC1'] },
  { id: 'M13', what: 'the pacing sleeps 0 ms', edits: [['if (i > 0) await sleepFn(PACE_MS);', 'if (i > 0) await sleepFn(0);']], declared: ['RM2'] },
  { id: 'M14', what: 'a sleep before the first request too', edits: [['if (i > 0) await sleepFn(PACE_MS);', 'if (i >= 0) await sleepFn(PACE_MS);']], declared: ['RM2'] },
  { id: 'M15', what: 'a thrown fetch is rethrown, not recorded', edits: [['    Object.assign(row, { responded: false, ok: false, error: oneLine(e), elapsedMs: nowFn() - sentAt });', '    throw e;']], declared: FROM_CRASH },
  { id: 'M16', what: 'ok means status < 500', edits: [['ok: res.status >= 200 && res.status < 300,', 'ok: res.status < 500,']], declared: ['RM3', 'COV'] },
  { id: 'M17', what: 'every header is kept', edits: [["  for (const k of KEEP_HEADERS) {\n    const v = h.get(k);\n    if (v !== null) out[k] = String(v).slice(0, 120);\n  }\n", '  for (const [k, v] of h.entries()) out[k] = String(v).slice(0, 120);\n']], declared: ['RM5'] },
  { id: 'M18', what: 'position carries a date filter', edits: [["url: `${BASE}/position?session_key=latest` }", "url: `${BASE}/position?session_key=latest&date>=${since}` }"]], declared: ['BR'] },
  { id: 'M19', what: 'the reference-session note is inverted', edits: [['note = `latest=${got} ${got === a.phase.session.session_key ?', 'note = `latest=${got} ${got !== a.phase.session.session_key ?']], declared: ['SUM'] },
  { id: 'M20', what: '"responded" counts only the 2xx', edits: [['const responded = rows.filter((r) => r.responded).length;', 'const responded = rows.filter((r) => r.ok).length;']], declared: ['COV'] },
  { id: 'M21', what: 'complete when SOME request responded', edits: [['rows.length > 0 && rows.every((r) => r.responded);', 'rows.length > 0 && rows.some((r) => r.responded);']], declared: ['CMP'] },
  { id: 'M22', what: 'an empty sample is complete', edits: [['rows.length > 0 && rows.every((r) => r.responded);', 'rows.every((r) => r.responded);']], declared: ['CMP'] },
  { id: 'M23', what: 'the day guard is inverted', edits: [['if (!onlyOn(nowMs, dates)) {', 'if (onlyOn(nowMs, dates)) {']], declared: ['MAIN'] },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
function applyEdits(text, edits, id) {
  let cur = text;
  for (const [from, to] of edits) {
    const n = count(cur, from);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(from.slice(0, 90))}`); process.exit(2); }
    cur = cur.replace(from, () => to);
  }
  return cur;
}

function runSelfTest(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `o1m-${label}-`));
  const file = path.join(dir, 'openf1-live-measure.mjs');
  fs.writeFileSync(file, text);
  const r = spawnSync(process.execPath, [file, '--self-test'], { encoding: 'utf8', timeout: 60000, env: { ...process.env, TZ: 'Pacific/Kiritimati' } });
  const passed = new Set(r.stdout.split('\n').filter((l) => l.startsWith('PASS  ')).map((l) => l.slice(6)));
  const broken = ALL.filter((k) => ![...passed].some((p) => p.startsWith(N[k])));
  return { broken, exit: r.status, passedCount: passed.size };
}

const withStub = applyEdits(SRC, STUB, 'stub');
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const results = [];
let bad = 0;

// every name must match exactly one PASS line in the control, or a prefix is wrong and the comparison below would be about nothing
const control = runSelfTest('control', withStub);
const controlOk = control.broken.length === 0 && control.exit === 0 && control.passedCount === ALL.length;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.passedCount} checks passed of ${ALL.length}; exit ${control.exit}; broken: [${control.broken.join(', ')}]`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, passed: control.passedCount, broken: control.broken });

for (const m of MUTANTS) {
  const text = applyEdits(withStub, m.edits, m.id);
  if (text === withStub) { console.log(`ABORT: ${m.id}: the edits changed nothing`); process.exit(2); }
  const r = runSelfTest(m.id, text);
  const ok = same(r.broken, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${r.broken.join(', ')}]  (exit ${r.exit})`);
  results.push({ id: m.id, what: m.what, applied: true, declared: m.declared, observed: r.broken, exit: r.exit, ok });
}

const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length + 1} of ${MUTANTS.length + 1}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; each run executed the ${ALL.length} checks of the self-test`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'the self-test of a mutated scratch copy of scripts/openf1-live-measure.mjs, TZ=Pacific/Kiritimati, fetch stubbed', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
