#!/usr/bin/env node
// Mutation proof for scripts/engine-view-transition-probe.mjs (Rule 90): each edit of the probe must turn exactly the result it should, so a control or a verdict that cannot fail is found
// here and not on a runner.
//
//   node outbox/engine-view-transition-probe-mutation-2026-12-08.mjs [--json-out <path>]      (from the repo root; no network)
//
// Two parts.
//   PART 1, the page side and the controls: the probe as committed and nine mutants of it, each run in the sandbox's Chromium (ENGINES=chromium, PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium).
//   PART 2, the verdict: `--from-rows` feeds the probe rows from a small engine model (no browser), because the sandbox's Chromium never produces the rows the verdict has to judge
//     (an engine that rejects `finished`, one that names a different promise, one where a single handler is not enough, a transition that finished late). Eight scenarios judged by the
//     probe as committed, then seven mutants of the verdict, each run over the scenario that exposes it.
// Verified: 2026-12-08, method: this script over scratch copies of the probe (node_modules symlinked), conditions: sandbox Chromium for part 1, no browser for part 2.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). A "control" is C0 to C8 of the probe's header. `not fired` means the probe prints `DID NOT FIRE` on that line.
//   PART 1   control   the probe as committed                          -> exit 0, VALID, `controls fired 11 of 11`, and its E6 line reads `as declared` (that line is the baseline for M6).
//            M1 the page's `unhandledrejection` listener is not registered   -> exit 2; not fired: C3, C4.
//            M2 no handler is ever attached to a transition promise          -> exit 2; not fired: C5, C6, and C8 gap0 (T1.ready's rejection is now unhandled in the `all` row).
//            M3 the second `startViewTransition` call is never made          -> exit 2; not fired: C6, C7.
//            M4 the 1500 ms case waits 0 ms                                  -> exit 2; not fired: C6 (T1 cannot have finished before a call made in the same task).
//            M5 `finished` is never handled in the `all` row                 -> exit 2; not fired: C5, C6.
//            M6 an event is never matched to a promise                       -> exit 2; not fired: C4; and the E6 line reads `not tested` (C4 failed, so the engine's rows are not read and E6 has no engine to judge), where the control reads `as declared`. M6 was first declared `E6 DIFFERS`; see the note under M9.
//            M7 the page's `error` listener is not registered                -> exit 2; not fired: C2.
//            M8 the quiet page throws                                        -> exit 2; not fired: C1.
//            M9 the update callback is not counted                           -> exit 2; not fired: C5, C6, C7.
//               M6's note. It was first declared with `E6 DIFFERS` (the events name nothing, so the check that a handler on the NAMED promise suffices cannot hold). The first complete run read MISMATCH
//               on it: C4 not fired, as declared, and E6 `not tested`. Cause, read from the probe: an engine with a control that did not fire is not read (`measured` keeps only engines whose
//               every control fired), so with C4 failed E6 has no engine to judge. The declaration predates that rule: in this session's transcript the line `expect: { E6: 'DIFFERS' }` is written
//               before the per-engine rule (`reachedBy`, "an engine's rows are judged only when every one of ITS controls fired") and M6 had not run when the rule was added. The probe is right and
//               the declaration moved; what M6 stood for, E6's dependence on the events naming a promise, is pinned by scenario H of part 2 (E4, E6 and E7 read DIFFERS there). The first
//               complete run's output is kept: outbox/engine-view-transition-probe-mutation-firstrun-2-2026-12-08.txt (M6 MISMATCH, nothing else).
//   PART 2   the probe as committed over the scenarios (each line is the probe's own reading of E3 to E7):
//            A as declared (WebKit rejects `ready` with AbortError at gap0, gap200 and busy; Chromium only at busy; Firefox has no API)  -> exit 0, VALID; E3 E4 E5 E6 E7 all `as declared`.
//            B WebKit's skipped transition rejects `finished`, not `ready`    -> exit 0, VALID; E3 DIFFERS, E4 DIFFERS, E5 `as declared`, E6 `as declared`, E7 DIFFERS.
//            C Chromium also rejects at gap0                                  -> exit 0, VALID; E5 DIFFERS, the others `as declared`.
//            D WebKit rejects `ready` AND `finished`                          -> exit 0, VALID; E3 E4 E5 `as declared`, E6 DIFFERS (one handler does not suffice), E7 DIFFERS.
//            E WebKit's rejection is named TypeError                          -> exit 0, VALID; E3 DIFFERS, the others `as declared`.
//            F a WebKit row never reached its done marker                     -> exit 2, INVALID (C0 not fired for WebKit); WebKit is not read and Chromium alone is judged:
//                                                                               E3 DIFFERS, E4 not tested, E5 `as declared`, E6 not tested, E7 `as declared`.
//            G T1 finishes AFTER the second call in the 1500 ms case (Chromium) -> exit 2, INVALID (C6 not fired for Chromium only); WebKit alone is judged:
//                                                                               E3 `as declared`, E4 `as declared`, E5 not tested, E6 `as declared`, E7 `as declared`.
//            V1 E4 stops checking which promise the event names               -> scenario B reads E4 `as declared` (the probe as committed reads DIFFERS).
//            V2 E5 stops requiring zero events                                -> scenario C reads E5 `as declared` (committed: DIFFERS).
//            V3 E6 stops checking that one handler suffices                   -> scenario D reads E6 `as declared` (committed: DIFFERS).
//            V4 E3 stops checking the name AbortError                         -> scenario E reads E3 `as declared` (committed: DIFFERS).
//            H the events carry no promise name but a handler on `ready` still silences them  -> exit 0, VALID; E3 `as declared`, E4 DIFFERS, E5 `as declared`, E6 DIFFERS, E7 DIFFERS.
//            V5 E7 stops checking which promise the events name               -> scenario H reads E7 `as declared` (committed: DIFFERS). V5 was first declared over scenario B and the
//               first run read MISMATCH there: in B the events name `finished`, so a handler on only `ready` leaves them and E7 fails on that check too; the mutant could not be seen. Scenario H
//               is the one where only the naming check can fail, so V5 moved to H. The first run's output is in the commit that adds this note, not hidden.
//            V6 C0 always fires                                               -> scenario F exits 0 and prints VALID (committed: exit 2, INVALID); WebKit stays unread either way.
//            V7 C6 stops checking that T1 finished before the second call    -> scenario G exits 0 and prints VALID (committed: exit 2, INVALID).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const PROBE = fs.readFileSync(path.join(REPO, 'scripts', 'engine-view-transition-probe.mjs'), 'utf8');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();
const DROPPED_MESSAGE = 'Old view transition aborted by new view transition.';

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 110))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

function scratch(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `evt-${label}-`));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.writeFileSync(path.join(dir, 'scripts', 'engine-view-transition-probe.mjs'), text);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
const CHROMIUM = process.env.PW_CHROMIUM_EXECUTABLE || '/opt/pw-browsers/chromium';
function run(dir, args, env) {
  const r = spawnSync(process.execPath, ['scripts/engine-view-transition-probe.mjs', ...args], { cwd: dir, encoding: 'utf8', timeout: 240000, env: { ...process.env, ...env } });
  const out = r.stdout;
  const controls = {};
  for (const l of out.split('\n')) {
    const m = l.match(/^\s+(fired|DID NOT FIRE)\s+\[(\w+)\] (C\d)(?: (gap0|gap200|busy),)?/);
    if (m) controls[`${m[2]}:${m[3]}${m[4] ? ` ${m[4]}` : ''}`] = m[1] === 'fired';
  }
  const expectations = {};
  for (const l of out.split('\n')) {
    const m = l.match(/^\s+(as declared|DIFFERS|not tested)\s+(E\d) /);
    if (m) expectations[m[2]] = m[1];
  }
  const cov = out.match(/coverage: .*/);
  return { exit: r.status, out, controls, expectations, valid: /\nVALID: every control fired/.test(out), invalid: /\nINVALID: /.test(out), coverage: cov === null ? 'no coverage line' : cov[0] };
}
const browserRun = (label, text) => run(scratch(label, text), [], { ENGINES: 'chromium', PW_CHROMIUM_EXECUTABLE: CHROMIUM });

// ---- PART 1 ----
const ALL_CHROMIUM = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8 gap0', 'C8 gap200', 'C8 busy'];
const M = [
  { id: 'M1', what: 'the page\'s unhandledrejection listener is not registered', edits: [["addEventListener('unhandledrejection', function (e) {", "addEventListener('unhandledrejection-disabled', function (e) {"]], notFired: ['C3', 'C4'] },
  { id: 'M2', what: 'no handler is ever attached to a transition promise', edits: [["if (which !== 'all' && which !== pn) return;", 'return;']], notFired: ['C5', 'C6', 'C8 gap0'] },
  { id: 'M3', what: 'the second startViewTransition call is never made', edits: [['if (spec.calls === 2) { if (spec.gap > 0) await sleep(spec.gap); call(2); }', 'if (false) { if (spec.gap > 0) await sleep(spec.gap); call(2); }'], ['if (spec.calls === 2 && spec.busyMs) {', 'if (false) {']], notFired: ['C6', 'C7'] },
  { id: 'M4', what: 'the 1500 ms case waits 0 ms', edits: [["{ id: 'gap1500:all', kind: 'vt', calls: 2, gap: GAP_MS.gap1500, handlers: 'all' }", "{ id: 'gap1500:all', kind: 'vt', calls: 2, gap: 0, handlers: 'all' }"]], notFired: ['C6'] },
  { id: 'M5', what: 'finished is never handled in the all row', edits: [["['ready', 'finished', 'updateCallbackDone'].forEach(function (pn) {\n        if (which !== 'all' && which !== pn) return;", "['ready', 'updateCallbackDone'].forEach(function (pn) {\n        if (which !== 'all' && which !== pn) return;"]], notFired: ['C5', 'C6'] },
  { id: 'M6', what: 'an event is never matched to a promise', edits: [["if (e.promise === t[pn]) named.push(pair[0] + '.' + pn);", "if (false) named.push(pair[0] + '.' + pn);"]], notFired: ['C4'], expect: { E6: 'not tested' } },
  { id: 'M7', what: 'the page\'s error listener is not registered', edits: [["addEventListener('error', function (e) {", "addEventListener('error-disabled', function (e) {"]], notFired: ['C2'] },
  { id: 'M8', what: 'the quiet page throws', edits: [['window.__states = {};', "window.__states = {}; if (spec.kind === 'quiet') { setTimeout(function () { throw new Error('noise'); }, 0); }"]], notFired: ['C1'] },
  { id: 'M9', what: 'the update callback is not counted', edits: [["window.__callbacks += 1; document.body.setAttribute('data-n', String(n));", "document.body.setAttribute('data-n', String(n));"]], notFired: ['C5', 'C6', 'C7'] },
];

// ---- PART 2: an engine model that writes the rows the probe would have measured ----
const CASE_IDS = ['quiet', 'control-uncaught-throw', 'control-unhandled-rejection', 'control-attribution', 'single:dropped', 'single:all',
  ...['gap0', 'gap200', 'busy'].flatMap((g) => ['dropped', 'all', 'ready', 'finished', 'updateCallbackDone'].map((h) => `${g}:${h}`)), 'gap1500:dropped', 'gap1500:all'];
const PROMISES = ['ready', 'finished', 'updateCallbackDone'];
const T2_AT = { gap0: 0, gap200: 200, busy: 317, gap1500: 1500 };
const SETTLE_AT = { ready: 8, finished: 270, updateCallbackDone: 7 };
function modelRows(m) {
  const rows = {};
  const feat = { startViewTransition: m.api ? 'function' : 'undefined', visibility: 'visible' };
  const base = (o) => ({ features: feat, states: {}, callAt: {}, callbacks: 0, uncaught: [], ...o });
  const add = (id, inPage) => { rows[id] = { reached: true, pageerrors: [], consoles: [], inPage }; };
  add('quiet', base({}));
  add('control-uncaught-throw', base({ uncaught: [{ kind: 'error', message: 'Uncaught Error: control-uncaught-throw' }] }));
  add('control-unhandled-rejection', base({ uncaught: [{ kind: 'unhandledrejection', name: 'Error', message: 'control-unhandled-rejection', promise: null }] }));
  add('control-attribution', base({ uncaught: [{ kind: 'unhandledrejection', name: 'Error', message: 'control-attribution', promise: 'T1.ready' }] }));
  for (const id of CASE_IDS.slice(4)) {
    const [timing, h] = id.split(':');
    if (!m.api) { add(id, base({})); continue; }
    const two = timing !== 'single';
    const skip = two && m.skipsAt.includes(timing);
    const states = {};
    const uncaught = [];
    for (const tn of two ? ['T1', 'T2'] : ['T1']) {
      for (const p of PROMISES) {
        const rejected = skip && tn === 'T1' && m.rejects.includes(p);
        const handled = h === 'all' || h === p;
        const atMs = (tn === 'T2' ? T2_AT[timing] : 0) + SETTLE_AT[p] + (m.lateFinished && timing === 'gap1500' && tn === 'T1' && p === 'finished' ? 1500 : 0);
        if (handled) states[`${tn}.${p}`] = rejected ? { state: 'rejected', name: m.name, message: m.message, atMs: 0 } : { state: 'fulfilled', atMs };
        else if (rejected) uncaught.push({ kind: 'unhandledrejection', name: m.name, message: m.message, promise: m.unattributed ? null : `${tn}.${p}` });
      }
    }
    add(id, base({ states, callAt: two ? { T1: 0, T2: T2_AT[timing] } : { T1: 0 }, callbacks: two ? 2 : 1, uncaught }));
  }
  if (m.unreached) rows[m.unreached] = { reached: false, pageerrors: [], consoles: [], error: 'synthetic: the case did not reach its done marker', inPage: null };
  return rows;
}
const WEBKIT = { api: true, skipsAt: ['gap0', 'gap200', 'busy'], rejects: ['ready'], name: 'AbortError', message: DROPPED_MESSAGE };
const CHROMIUM_M = { api: true, skipsAt: ['busy'], rejects: ['ready'], name: 'AbortError', message: 'Transition was skipped. New ViewTransition started' };
const FIREFOX = { api: false, skipsAt: [], rejects: [] };
const SCENARIOS = {
  A: { what: 'as declared', engines: { webkit: WEBKIT, chromium: CHROMIUM_M, firefox: FIREFOX }, exit: 0, E: { E3: 'as declared', E4: 'as declared', E5: 'as declared', E6: 'as declared', E7: 'as declared' } },
  B: { what: 'WebKit rejects finished, not ready', engines: { webkit: { ...WEBKIT, rejects: ['finished'] }, chromium: CHROMIUM_M }, exit: 0, E: { E3: 'DIFFERS', E4: 'DIFFERS', E5: 'as declared', E6: 'as declared', E7: 'DIFFERS' } },
  C: { what: 'Chromium also rejects at gap0', engines: { webkit: WEBKIT, chromium: { ...CHROMIUM_M, skipsAt: ['gap0', 'busy'] } }, exit: 0, E: { E3: 'as declared', E4: 'as declared', E5: 'DIFFERS', E6: 'as declared', E7: 'as declared' } },
  D: { what: 'WebKit rejects ready and finished', engines: { webkit: { ...WEBKIT, rejects: ['ready', 'finished'] }, chromium: CHROMIUM_M }, exit: 0, E: { E3: 'as declared', E4: 'as declared', E5: 'as declared', E6: 'DIFFERS', E7: 'DIFFERS' } },
  E: { what: 'WebKit rejection is named TypeError', engines: { webkit: { ...WEBKIT, name: 'TypeError' }, chromium: CHROMIUM_M }, exit: 0, E: { E3: 'DIFFERS', E4: 'as declared', E5: 'as declared', E6: 'as declared', E7: 'as declared' } },
  F: { what: 'a WebKit row never reached its done marker', engines: { webkit: { ...WEBKIT, unreached: 'gap0:all' }, chromium: CHROMIUM_M }, exit: 2, E: { E3: 'DIFFERS', E4: 'not tested', E5: 'as declared', E6: 'not tested', E7: 'as declared' }, C: { 'webkit:C0': false, 'chromium:C0': true } },
  H: { what: 'the events carry no promise name, a handler on ready still silences them', engines: { webkit: { ...WEBKIT, unattributed: true }, chromium: CHROMIUM_M }, exit: 0, E: { E3: 'as declared', E4: 'DIFFERS', E5: 'as declared', E6: 'DIFFERS', E7: 'DIFFERS' } },
  G: { what: 'T1 finishes after the second call in the 1500 ms case (Chromium)', engines: { webkit: WEBKIT, chromium: { ...CHROMIUM_M, lateFinished: true } }, exit: 2, E: { E3: 'as declared', E4: 'as declared', E5: 'not tested', E6: 'as declared', E7: 'as declared' }, C: { 'webkit:C6': true, 'chromium:C6': false } },
};
const V = [
  { id: 'V1', what: 'E4 stops checking which promise the event names', edits: [["l.some((u) => u.message === DROPPED_MESSAGE && u.promise === 'T1.ready')", 'l.some((u) => u.message === DROPPED_MESSAGE)']], scenario: 'B', reads: { E4: 'as declared' } },
  { id: 'V2', what: 'E5 stops requiring zero events', edits: [['evs.every((l) => l.length === 0)', 'evs.every((l) => l.length >= 0)']], scenario: 'C', reads: { E5: 'as declared' } },
  { id: 'V3', what: 'E6 stops checking that one handler suffices', edits: [['const suppressed = promises.length > 0 && !unnamed && promises.every((p) => [\'gap0\', \'gap200\'].every((g) => rejections(rows[e][`${g}:${p}`]).length === 0));', 'const suppressed = promises.length > 0 && !unnamed;']], scenario: 'D', reads: { E6: 'as declared' } },
  { id: 'V4', what: 'E3 stops checking the name AbortError', edits: [["rd.name === 'AbortError'", 'true']], scenario: 'E', reads: { E3: 'as declared' } },
  { id: 'V5', what: 'E7 stops checking which promise the events name', edits: [['x.events >= 1 && x.allNameReady && x.readyOnlyLeft === 0', 'x.events >= 1 && x.readyOnlyLeft === 0']], scenario: 'H', reads: { E7: 'as declared' } },
  { id: 'V6', what: 'C0 always fires', edits: [['cases)`, CASES.every((c) => rows[e][c.id].reached));', 'cases)`, true);']], scenario: 'F', exit: 0, valid: true },
  { id: 'V7', what: 'C6 stops checking that T1 finished before the second call', edits: [['t1Done !== null && t1Done.atMs < n.inPage.callAt.T2 && ', 't1Done !== null && ']], scenario: 'G', exit: 0, valid: true },
];

const results = [];
let bad = 0;
const report = (id, what, ok, declared, observed) => {
  if (!ok) bad += 1;
  console.log(`${id.padEnd(8)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${what}`);
  console.log(`         declared: ${declared}`);
  console.log(`         observed: ${observed}`);
  results.push({ id, what, ok, declared, observed });
};

// the mutants are built first: an anchor that is not unique aborts before anything runs
const builtM = M.map((m) => ({ m, text: applyEdits(PROBE, m.edits, m.id) }));
const builtV = V.map((v) => ({ v, text: applyEdits(PROBE, v.edits, v.id) }));

const rowFile = (name, engines) => {
  const f = path.join(os.tmpdir(), `evt-rows-${name}-${process.pid}.json`);
  const rows = Object.fromEntries(Object.entries(engines).map(([e, m]) => [e, modelRows(m)]));
  fs.writeFileSync(f, JSON.stringify({ engines: Object.keys(engines), rows }));
  return f;
};
const fromRows = (dir, name) => run(dir, ['--from-rows', rowFile(name, SCENARIOS[name].engines)], {});

// PART 2, the probe as committed over its scenarios, first: a case list that drifted from the probe aborts here
const committedDir = scratch('committed', PROBE);
const committed = {};
for (const name of Object.keys(SCENARIOS)) {
  const sc = SCENARIOS[name];
  const r = fromRows(committedDir, name);
  committed[name] = r;
  const m = r.out.match(/C0 every case reached its done marker \((\d+) cases\)/);
  if (!m || Number(m[1]) !== CASE_IDS.length) { console.log(`ABORT: the probe has ${m ? m[1] : 'no'} cases, this harness models ${CASE_IDS.length}: bring the model up to date`); process.exit(2); }
  const eOk = Object.keys(sc.E).length === Object.keys(r.expectations).length && Object.entries(sc.E).every(([k, v]) => r.expectations[k] === v);
  const verdictOk = sc.exit === 0 ? (r.exit === 0 && r.valid) : (r.exit === 2 && r.invalid);
  const cOk = sc.C === undefined ? true : Object.entries(sc.C).every(([k, v]) => r.controls[k] === v);
  report(`scenario ${name}`, sc.what, eOk && verdictOk && cOk,
    `exit ${sc.exit}, ${sc.exit === 0 ? 'VALID' : 'INVALID'}, ${Object.entries(sc.E).map(([k, v]) => `${k} ${v}`).join(', ')}${sc.C === undefined ? '' : `; controls ${Object.entries(sc.C).map(([k, v]) => `${k} ${v ? 'fired' : 'not fired'}`).join(', ')}`}`,
    `exit ${r.exit}, ${r.valid ? 'VALID' : r.invalid ? 'INVALID' : 'neither'}, ${Object.entries(r.expectations).map(([k, v]) => `${k} ${v}`).join(', ')}${sc.C === undefined ? '' : `; controls ${Object.keys(sc.C).map((k) => `${k} ${r.controls[k] ? 'fired' : 'not fired'}`).join(', ')}`}`);
}
for (const { v, text } of builtV) {
  const r = fromRows(scratch(v.id, text), v.scenario);
  const declaredRead = v.reads ? Object.entries(v.reads).map(([k, x]) => `${k} ${x}`).join(', ') : `exit ${v.exit}, ${v.valid ? 'VALID' : 'INVALID'}`;
  const base = committed[v.scenario];
  const ok = v.reads
    ? Object.entries(v.reads).every(([k, x]) => r.expectations[k] === x && base.expectations[k] !== x)
    : (r.exit === v.exit && r.valid === v.valid && base.exit !== r.exit);
  report(v.id, v.what, ok, `over scenario ${v.scenario} the mutant reads ${declaredRead}, and the probe as committed does not`,
    `mutant: exit ${r.exit}, ${Object.entries(r.expectations).map(([k, x]) => `${k} ${x}`).join(', ') || (r.valid ? 'VALID' : 'INVALID')}; committed: exit ${base.exit}, ${Object.entries(base.expectations).map(([k, x]) => `${k} ${x}`).join(', ') || (base.valid ? 'VALID' : 'INVALID')}`);
}

// PART 1, in the sandbox's Chromium
const control = browserRun('control', PROBE);
const controlOk = control.exit === 0 && control.valid && /controls fired 11 of 11/.test(control.coverage) && ALL_CHROMIUM.every((k) => control.controls[`chromium:${k}`] === true) && control.expectations.E6 === 'as declared';
report('control', 'the probe as committed, sandbox Chromium', controlOk, 'exit 0, VALID, controls fired 11 of 11, E6 as declared', `exit ${control.exit}, ${control.valid ? 'VALID' : 'not valid'}; ${control.coverage}; ${Object.entries(control.expectations).map(([k, x]) => `${k} ${x}`).join(', ')}`);
for (const { m, text } of builtM) {
  const r = browserRun(m.id, text);
  const wantNot = new Set(m.notFired);
  const controlsOk = ALL_CHROMIUM.every((k) => r.controls[`chromium:${k}`] === !wantNot.has(k));
  const verdictOk = r.exit === 2 && r.invalid && !r.valid;
  const expectOk = m.expect ? Object.entries(m.expect).every(([k, x]) => r.expectations[k] === x) : true;
  const seen = ALL_CHROMIUM.filter((k) => r.controls[`chromium:${k}`] !== true).map((k) => `${k}${r.controls[`chromium:${k}`] === undefined ? ' (absent)' : ''}`);
  report(m.id, m.what, controlsOk && verdictOk && expectOk, `exit 2; not fired: [${m.notFired.join(', ')}]${m.expect ? `; ${Object.entries(m.expect).map(([k, x]) => `${k} ${x}`).join(', ')}` : ''}`,
    `exit ${r.exit}; not fired: [${seen.join(', ')}]${m.expect ? `; ${Object.entries(m.expect).map(([k]) => `${k} ${r.expectations[k]}`).join(', ')}` : ''}`);
}

const line = `coverage: ${results.length} runs (${Object.keys(SCENARIOS).length} scenarios on the probe as committed, ${V.length} verdict mutants, 1 control, ${M.length} control mutants); anchors unique and applied: ${M.length + V.length} of ${M.length + V.length}; ${results.filter((x) => x.ok).length} of ${results.length} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-08', method: 'the probe, mutated in scratch copies; part 1 in sandbox Chromium, part 2 over modelled rows with no browser', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
