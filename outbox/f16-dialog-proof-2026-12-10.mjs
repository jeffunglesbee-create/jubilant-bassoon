#!/usr/bin/env node
// F16 first-visit dialog proof (Rule 90 MUTATE-FIRST-A, Rule 100 PREMISE-FIRST-A, Rule 91 SAMPLE-COVERAGE-A).
// Records: docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, status addendum 2026-12-10 (part 14).
//
//   node outbox/f16-dialog-proof-2026-12-10.mjs --self-test                          no network, no browser
//   node outbox/f16-dialog-proof-2026-12-10.mjs --run    [--json-out f] [--txt-out f]  the five arms; needs the network and Chromium: a RUNNER (f16-dialog-proof.yml)
//   node outbox/f16-dialog-proof-2026-12-10.mjs --timing [--json-out f] [--txt-out f]  the natural race on the bare URL (1 and 4 parallel loads), render churn, and F16's own flow with ?wpt (4 parallel loads); a RUNNER
//
// WHAT HAPPENED. Layer 3's F16 clicked a game card in a fresh browser context. A fresh context is a first visit, and on a first visit the page opens its "My Services" dialog (#setup-overlay,
// aria-modal) 2.5 s after it first renders (renderAll's tail: setTimeout(maybeShowSetup, 2500), unless field_setup_done is set). The dialog takes every pointer event, so a click that is
// still retrying when it opens never lands: it retried against the dialog until the 60 s test timeout. Seen twice: run 47715035878 (2026-12-06, first try) and run 48601038101 attempt 1
// (2026-12-10, the first try AND its retry); both call logs end in `<div role="dialog" aria-modal="true" id="setup-overlay" ...> intercepts pointer events`. The fix loads F16 with ?wpt, the
// page's own bypass, and asserts field_setup_done before the click. This file shows, on the real test file and the deployed page, that the dialog was the cause and that the fix removes it.
//
// PREMISES (Rule 100), each with the one command that would refute it, run before this file was written:
//   F16 is the only test in field_browser.test.js that uses the pointer.   grep for click|dblclick|tap|hover|fill|press|check|type|focus|page.mouse|keyboard|touchscreen: one hit that is a call (F16's click).
//   ?wpt does nothing but skip the dialog.                                  grep wpt in field.js, sw.js, field_utils.js: the bypass (it sets field_setup_done) and two comments.
//   The timer W1 collapses is the dialog's alone.                           grep for setTimeout(..., 2500) in field.js: five, four of them other work; only maybeShowSetup's source names field_setup_done.
//   The test file registers a mutant script for F16.                         field_browser.test.js, LAYER3_MUTANT block: a beforeEach for every test.
//   The failing runs failed on the dialog, not on a slow runner.             both call logs name #setup-overlay; 37 tests common to attempts 1 and 2 of run 48601038101 summed 138.4 s and 134.3 s.
//
// DECLARED BEFORE THE FIRST RUN (from the mechanism, not from output; a mismatch is investigated, never re-declared). Every arm runs the REAL test file, F16 only, one try, retries 0:
//   old/control    the file at OLD_SHA, no script                       green (a red here is the natural flake: the arms below it are then NOT JUDGED and the run fails).
//   old/W1         the file at OLD_SHA, W1                              RED, and the failure names #setup-overlay as the element that intercepts pointer events, and W1 collapsed the dialog's timer at least once.
//   new/control    the file as checked out, no script                   green.
//   new/W1         the file as checked out, W1                          green, and W1 collapsed the dialog's timer NEVER: with ?wpt the page does not schedule the dialog, so there is no timer to collapse.
//   nowpt/control  the file as checked out with `+ '?wpt'` removed      RED at the precondition, naming it. This is the mutation of the new assertion.
// W1 = the page's own 2500 ms wait for the dialog becomes 0, so the dialog opens as soon as the page asks for it: the limiting case of the race. It does not touch the bypass, so a test that
// uses the bypass is unaffected. It prints one console line each time it collapses the timer, which is how a green new/W1 is told apart from a W1 that never fired.
//
// FIRST RUN, 2026-12-10, run 48610863727 (recorded, not re-declared): 4 of 5 arms as declared. old/W1 went red at 60.2 s with the message "Test timeout of 60000ms exceeded." and nothing else: no call log, no
// #setup-overlay. Investigated before anything was changed (Rule 77):
//   1. W1's collapse line never reached the report (collapsed 0 in old/W1, so that arm was in any case NOT APPLIED, and new/W1's "collapsed 0" could not have failed). The page replaces console.log with a
//      no-op once it has booted (field.js, when FIELD_DEBUG is off); W1 prints when the page schedules the dialog, after that, through the live console.log. Measured locally on a deploy-style bundle: the
//      timer is collapsed (the dialog was shown at +800 ms in that probe), the line is swallowed. A line printed later must go through the function captured at install: W1 now does (M22).
//   2. Playwright 1.65.2 delivers the error of a call that is still pending at the test timeout late, when the browser is closed during worker cleanup (measured: test.trace shows "Test timeout ..."
//      first and "Error: locator.click: Test timeout ..." only after "Worker Cleanup" began). A report can therefore carry the timeout and not the call log. The trace is written when the context
//      closes, before that, and holds every call with its log: each arm that can hang (W1) now runs with --trace on and the pending call and its call log are read from the trace.
//   3. Where the 60 s went on the runner is NOT established. Locally, on the bundle with the collapse, the click was pending and its log named <html ...> (a transient interceptor), then "element is
//      not stable", then #setup-overlay followed by six retries: the declared signature was there. So every arm now carries a recorder (marks, below) and reports the number of errors the report held,
//      so a repeat explains itself.
// The expected outcomes above stand. The recorder changes what a control is: control = the page with the recorder and no mutation (it logs, it changes nothing the page reads).
//
// SECOND DIAGNOSIS (pasted by the owner, 2026-12-10, from another model), tested by --timing. Its claim: a re-render swaps the cards, or a view transition blocks hit-testing, around the click, so the tap is
// delayed or lost, and F16 should wait for the page to settle. Read first, in field.js as of the commit that added this: window._fieldDataReady is set right after the first renderAll; scheduleRenderAll
// debounces 150 ms, skips a render whose visible-render signature is unchanged, and otherwise runs document.startViewTransition(doRender) unless the visitor prefers reduced motion (the Playwright config does
// not set reducedMotion); the card tap listeners are attached inside renderAll, in the call that writes the cards, so a swap cannot leave a card unwired. What reading cannot answer is whether the click's
// window overlaps a swap or a transition on the live page, so --timing records both (TIMELINE_SCRIPT) and runs F16's own flow with ?wpt, four contexts at a time.
// DECLARED BEFORE THE FIRST RUN OF THIS PART (from the mechanism, not from output): in the ?wpt pass the click lands and the sheet opens in every load, and .bs-teams has text. A load where it does not is a
// finding about the new F16, not noise, and its row carries the batches and transitions the page had at that point. The churn counts are READ, not judged: they say whether the second diagnosis describes
// the live page. They do not decide whether F16 changes; a failed ?wpt load does.
//
// COVERAGE (Rule 91), printed again in every result: F16 only; five arms, one run each; the real test file against the deployed page at the moment of the run. It shows that the dialog is
// sufficient to make the old F16 fail with the recorded signature, and that the new F16 does not use it. It does NOT show that F16 can never fail for another reason, and it does not
// show why the click was late on the runner that failed: --timing measures the natural race and says so about its own sample.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { wrapSnippet, ENV_MUTANT, ENV_SCRIPT, MARK, LIVE_ORIGIN } from './layer3-mutation-2026-12-03.mjs';

export const OLD_SHA = '7e26e0e03cf38cfa2764bbc69e19fb55390e58f1'; // the last commit before the fix: field_browser.test.js still loads the bare URL
const TEST_FILE = 'field_browser.test.js';
const F16_START = "test('F16 — Game card tap opens bottom sheet'";
const F16_GREP = 'F16 — ';
export const PRECONDITION_SIG = 'First-visit dialog bypass not in effect';
// Playwright's click log names the element that intercepts: <div role="dialog" aria-modal="true" id="setup-overlay" ...>...</div> intercepts pointer events (run 48601038101, job 149349574769).
export const OVERLAY_SIG = /id="setup-overlay"[^\n]*intercepts pointer events/;
const ANSI = /\u001b\[[0-9;]*m/g;

// ── the mutant ───────────────────────────────────────────────────────────────────────────────────
// Collapses setTimeout(fn, 2500) to 0 only when fn's source names field_setup_done (maybeShowSetup's does: it reads that key). The other four 2500 ms timers in field.js are left alone.
// A line printed after the page has booted must go through the function captured here: the page replaces console.log with a no-op (field.js, when FIELD_DEBUG is off) and a line sent through the
// live one is swallowed (the first run's finding 1). Everything this file puts into a page and later prints uses cl.
export const CL_SNIPPET = 'var cl=console.log.bind(console);';
export const W1_SNIPPET = [
  'var st=window.setTimeout;',
  'window.setTimeout=function(f,d){',
  'var a=Array.prototype.slice.call(arguments);',
  `if(d===2500&&typeof f==='function'&&String(f).indexOf('field_setup_done')!==-1){a[1]=0;cl('${MARK} W1 timer-collapsed');}`,
  'return st.apply(window,a);};',
].join('');
// The recorder: what the page did, as it happened, in the page's own clock (performance.now(), ms since navigation start), one line per mark and each mark once: the first game card, the first
// click target, the dialog shown (style.display 'flex', which is how openSetup shows it), the first pointerdown / pointerup / click that reached the window (with the element it reached), the bottom
// sheet getting its open class, .bs-teams getting text. It changes nothing the page reads. Lines: `${MARK} mark <name> <ms>[ <detail>]`.
export const MARK_NAMES = ['card', 'target', 'overlay', 'pointerdown', 'pointerup', 'click', 'sheet', 'teams'];
export const RECORDER_SNIPPET = [
  'var seen={};function once(n,x){if(seen[n])return;seen[n]=1;cl(\'' + MARK + ' mark \'+n+\' \'+Math.round(performance.now())+(x?\' \'+x:\'\'));}',
  'function desc(e){if(!e||!e.tagName)return String(e&&e.nodeName);var c=typeof e.className===\'string\'&&e.className?\'.\'+e.className.split(/\\s+/)[0]:\'\';return e.tagName.toLowerCase()+(e.id?\'#\'+e.id:\'\')+c;}',
  'var evs=[\'pointerdown\',\'pointerup\',\'click\'];for(var i=0;i<evs.length;i++){(function(ev){window.addEventListener(ev,function(e){once(ev,desc(e.target));},true);})(evs[i]);}',
  'var mo=new MutationObserver(function(){',
  'if(!seen.card&&document.querySelector(\'.game-card\'))once(\'card\');',
  'if(!seen.target&&document.querySelector(\'.card-body[data-open]\'))once(\'target\');',
  'var o=document.getElementById(\'setup-overlay\');if(!seen.overlay&&o&&o.style.display===\'flex\')once(\'overlay\');',
  'var b=document.getElementById(\'bottom-sheet\');if(!seen.sheet&&b&&/(^|\\s)open(\\s|$)/.test(b.className))once(\'sheet\');',
  'var m=document.querySelector(\'.bs-teams\');if(!seen.teams&&m&&m.textContent.length>0)once(\'teams\',String(m.textContent.length));});',
  'mo.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[\'style\',\'class\']});',
].join('');
// The script an arm hands to the page: the recorder in every arm (controls included), W1 on top of it in the W1 arms. wrapSnippet adds the announcement line.
export const scriptFor = (mutant) => wrapSnippet(mutant || 'control', CL_SNIPPET + (mutant === 'W1' ? W1_SNIPPET : '') + RECORDER_SNIPPET);

// ── the test file's F16 ──────────────────────────────────────────────────────────────────────────
export function f16Block(src) {
  const lines = src.split('\n');
  const starts = lines.map((l, i) => (l.includes(F16_START) ? i : -1)).filter((i) => i >= 0);
  if (starts.length !== 1) throw new Error(`F16 occurs ${starts.length} times in the test file, not once`);
  const start = starts[0];
  const indent = lines[start].match(/^\s*/)[0];
  const end = lines.findIndex((l, i) => i > start && l === `${indent}});`);
  if (end < 0) throw new Error('the end of the F16 block was not found');
  return { start, end, text: lines.slice(start, end + 1).join('\n') };
}
// The mutation of the fix: F16 loads the bare URL again. The anchor must be present exactly once, or nothing was mutated.
export function stripWpt(src) {
  const b = f16Block(src);
  const anchor = "LIVE_URL + '?wpt'";
  const hits = b.text.split(anchor).length - 1;
  if (hits !== 1) throw new Error(`expected exactly one ${anchor} in F16, found ${hits}`);
  const lines = src.split('\n');
  return [...lines.slice(0, b.start), b.text.replace(anchor, 'LIVE_URL'), ...lines.slice(b.end + 1)].join('\n');
}
const rewriteOrigin = (src, origin) => {
  const re = /(const LIVE_URL\s*=\s*)'[^']+';/;
  if (!re.test(src)) throw new Error('LIVE_URL constant not found in the test file');
  return src.replace(re, `$1'${origin}';`);
};

// ── report reading ────────────────────────────────────────────────────────────────────────────────
const STATUS = { expected: 'passed', unexpected: 'red', skipped: 'skipped', flaky: 'flaky' };
export function readF16(report) {
  if (report.errors && report.errors.length > 0) throw new Error(`the report carries ${report.errors.length} global error(s): ${String(report.errors[0].message || '').split('\n')[0]}`);
  const found = [];
  const walk = (s) => { for (const spec of s.specs || []) if (spec.title.startsWith(F16_GREP)) found.push(spec); for (const x of s.suites || []) walk(x); };
  for (const s of report.suites || []) walk(s);
  if (found.length !== 1) throw new Error(`the report holds ${found.length} F16 specs, not one`);
  const t = found[0].tests && found[0].tests[0];
  if (!t) throw new Error('the F16 spec carries no test');
  const results = Array.isArray(t.results) ? t.results : [];
  const msgs = results.flatMap((r) => [r.error && r.error.message, ...((r.errors || []).map((e) => e.message))]).filter((m) => typeof m === 'string');
  const message = [...new Set(msgs)].join('\n').replace(ANSI, '');
  const lines = results.flatMap((r) => (r.stdout || []).map((o) => (typeof o.text === 'string' ? o.text : ''))).join('').split('\n').map((l) => l.trim()).filter(Boolean);
  // How many errors the first try's report held, each by its first line: a report that carries only the timeout, and not the call log of the call that was pending, says so here (finding 2).
  const first = results.length ? (Array.isArray(results[0].errors) ? results[0].errors : results[0].error ? [results[0].error] : []) : [];
  const markLines = lines.filter((l) => l.startsWith(`${MARK} mark `)).map((l) => l.split(' '));
  const marks = markLines.filter((p) => p.length >= 4 && Number.isFinite(Number(p[3]))).map((p) => ({ name: p[2], t: Number(p[3]), detail: p.slice(4).join(' ') }));
  return {
    status: STATUS[t.status] || `unknown:${t.status}`,
    message,
    durationMs: results.length ? results[0].duration : null,
    announced: lines.filter((l) => l === `${MARK} W1 applied`).length,
    collapsed: lines.filter((l) => l === `${MARK} W1 timer-collapsed`).length,
    errorCount: first.length,
    errors: first.map((e) => String((e && e.message) || '').replace(ANSI, '').split('\n')[0].slice(0, 200)),
    marks,
    badMarks: markLines.length - marks.length,
  };
}

// ── the trace ─────────────────────────────────────────────────────────────────────────────────────────
// Playwright 1.65.2, measured 2026-12-10 on a click that was pending at the test timeout: test.trace holds the test runner's steps (a before and an after per call, with a title and a subtitle), and
// each N-trace.trace holds the library's calls (before, log lines and after per callId; the callId is the same). A step still open at the end of the test has a before and no after. The error of
// that call reaches the report late, when the browser is closed during worker cleanup; the trace is written when the context closes, before that. The log lines of the pending call are the
// call log: they name the element that intercepts pointer events. The reader is pure (text in, summary out) so it can be tested without a browser.
const STEP_SKIP = new Set(['hook', 'fixture']);
export function readTrace(files) {
  let bad = 0;
  const parse = (txt) => String(txt).split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { bad += 1; return null; } }).filter((e) => e !== null);
  const names = Object.keys(files);
  const testEvents = names.filter((n) => /(^|\/)test\.trace$/.test(n)).flatMap((n) => parse(files[n]));
  const libEvents = names.filter((n) => /(^|\/)\d+-trace\.trace$/.test(n)).flatMap((n) => parse(files[n]));
  const open = new Map(); const closed = new Set();
  for (const e of testEvents) {
    if (e.type === 'before' && !STEP_SKIP.has(e.method)) open.set(e.callId, { callId: e.callId, title: String(e.title || e.method || ''), subtitle: String(e.subtitle || ''), start: e.startTime, parentId: e.parentId || null, end: null, error: null, errorFull: '' });
    if (e.type === 'after' && open.has(e.callId)) {
      const st = open.get(e.callId); st.end = e.endTime; closed.add(e.callId);
      // Playwright 1.61.1 (measured on the same click) closes the step with the error and its call log inside it; 1.65.2 leaves the step open. Both are read.
      if (e.error && e.error.message) { st.errorFull = String(e.error.message).replace(ANSI, ''); st.error = st.errorFull.split('\n')[0].slice(0, 160); }
    }
  }
  const steps = [...open.values()];
  const pending = steps.filter((st) => !closed.has(st.callId));
  const failed = steps.filter((st) => closed.has(st.callId) && st.errorFull !== '');
  const logs = new Map();
  for (const e of libEvents) if (e.type === 'log' && pending.some((p) => p.callId === e.callId)) { if (!logs.has(e.callId)) logs.set(e.callId, []); logs.get(e.callId).push(String(e.message || '').replace(ANSI, '')); }
  // The call log of the calls that did not finish well: the pending ones' log lines, and the failed ones' error text (it carries the call log), each line trimmed of its "- " bullet.
  const lines = [...[...logs.values()].flat(), ...failed.flatMap((st) => st.errorFull.split('\n'))].map((l) => l.trim().replace(/^-\s+/, '')).filter(Boolean);
  const interceptors = {};
  for (const m of lines) {
    if (!/intercepts pointer events/.test(m)) continue;
    const tag = /^<([a-zA-Z][a-zA-Z0-9-]*)((?:\s[^>]*)?)>/.exec(m);
    const id = tag ? /\sid="([^"]*)"/.exec(tag[2]) : null;
    const label = tag ? `${tag[1]}${id ? `#${id[1]}` : ''}` : 'unparsed';
    interceptors[label] = (interceptors[label] || 0) + 1;
  }
  const compact = (st) => ({ title: st.title, subtitle: st.subtitle.slice(0, 90), ms: st.end != null ? Math.round(st.end - st.start) : null, pending: !closed.has(st.callId), error: st.error });
  return {
    actions: steps.filter((st) => st.parentId === null || !closed.has(st.callId) || st.errorFull !== '').map(compact),
    pending: pending.map((st) => ({ title: st.title, subtitle: st.subtitle.slice(0, 90), sinceMs: Math.round(st.start) })),
    failed: failed.map((st) => ({ title: st.title, subtitle: st.subtitle.slice(0, 90), error: st.error })),
    interceptors,
    // Every line of the call log of those calls, in order, with the retries and waits kept: the text the call log would have had.
    pendingLog: lines.join('\n'),
    logLines: lines.length,
    retries: lines.filter((m) => /^retrying /.test(m)).length,
    lastLog: lines.slice(-6),
    badLines: bad,
  };
}
// The zip as Playwright writes it; `unzip` is on the runner image. A trace that cannot be read is recorded as such, with the reason, never as an empty one.
export function readTraceZip(zipPath) {
  try {
    const names = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' }).split('\n').filter((n) => /(^|\/)(test|\d+-trace)\.trace$/.test(n));
    if (names.length === 0) return { error: 'the trace holds no test.trace or N-trace.trace' };
    const files = {};
    for (const n of names) files[n] = execFileSync('unzip', ['-p', zipPath, n], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    return readTrace(files);
  } catch (e) { return { error: String((e && e.message) || e).split('\n')[0].slice(0, 200) }; }
}
function findTraceZip(dir) {
  const out = [];
  const walk = (d) => { for (const ent of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, ent.name); if (ent.isDirectory()) walk(p); else if (ent.name === 'trace.zip') out.push(p); } };
  if (fs.existsSync(dir)) walk(dir);
  return out;
}

// ── the arms (declared) and the judge ────────────────────────────────────────────────────────────────
// trace: the arm runs with --trace on (W1 arms only: controls are left as light as they were).
export const ARMS = [
  { id: 'old/control', file: 'old', mutant: null, declare: 'passed' },
  { id: 'old/W1', file: 'old', mutant: 'W1', declare: 'red', needs: ['old/control'], reason: OVERLAY_SIG, collapsed: 'some', trace: true },
  { id: 'new/control', file: 'new', mutant: null, declare: 'passed' },
  { id: 'new/W1', file: 'new', mutant: 'W1', declare: 'passed', needs: ['new/control'], collapsed: 'none', trace: true },
  { id: 'nowpt/control', file: 'nowpt', mutant: null, declare: 'red', needs: ['new/control'], reason: PRECONDITION_SIG },
];
const short = (s, n = 300) => { const one = String(s).split('\n').map((l) => l.trim()).filter(Boolean).join(' | '); return one.length > n ? `${one.slice(0, n)}…` : one; };
// observed: Map arm id -> reading, for the arms already run.
export function judgeArm(arm, obs, observed) {
  const v = (verdict, detail) => ({ verdict, detail });
  if (obs.status === 'skipped') return v('skipped', 'F16 skipped (the page drew no game card), so nothing is shown: re-run on a day that has one');
  for (const n of arm.needs || []) {
    const c = observed.get(n);
    if (!c || c.status !== 'passed') return v('not-judged', `${n} is ${c ? c.status : 'not run'}, so this arm cannot show anything`);
  }
  if (arm.mutant && obs.announced < 1) return v('not-applied', 'the mutant script never announced itself, so the page never ran it');
  if (obs.status !== arm.declare) return v('mismatch', `observed ${obs.status}${obs.status === 'red' ? `: ${short(obs.message)}` : ''}`);
  // The failure's reason is read where the call log is: the report's message, and the pending call's log from the trace (the report can lack it, finding 2). A reason found in neither is a mismatch.
  const evidence = `${obs.message}\n${obs.pendingLog || ''}`;
  if (arm.reason && !(arm.reason instanceof RegExp ? arm.reason.test(evidence) : evidence.includes(arm.reason))) {
    return v('mismatch', `red, but not for the declared reason ${String(arm.reason)}: ${short(obs.message)}`);
  }
  if (arm.collapsed === 'some' && obs.collapsed < 1) return v('not-applied', 'W1 never collapsed the dialog timer, so the page never opened the dialog early');
  if (arm.collapsed === 'none' && obs.collapsed !== 0) return v('mismatch', `W1 collapsed the dialog timer ${obs.collapsed} time(s): the page still asked for the dialog`);
  return v('as-declared', `${obs.status}${arm.mutant ? `, W1 announced ${obs.announced}x, collapsed the dialog timer ${obs.collapsed}x` : ''}`);
}

// What one arm reported besides its verdict, as indented text lines: the recorder's marks, how many errors the report held, and what the trace says was pending. Pure, so it is tested.
export function armDetailLines(r) {
  const m = r.marks || [];
  const at = (n) => { const x = m.find((k) => k.name === n); return x ? `${Math.round(x.t)}${x.detail ? ` ${x.detail}` : ''}` : '-'; };
  const out = [`    marks (ms since navigation, the page's clock): ${MARK_NAMES.map((n) => `${n} ${at(n)}`).join(' · ')}${r.badMarks ? ` · ${r.badMarks} malformed` : ''}`];
  const errs = r.errors || [];
  out.push(`    report: ${r.observed.errorCount} error(s)${errs.length ? `: ${errs.map((e) => short(e, 90)).join(' | ')}` : ''}`);
  if (r.trace) {
    if (r.trace.error) out.push(`    trace: not read: ${r.trace.error}`);
    else {
      const names = Object.entries(r.trace.interceptors).map(([k, n]) => `${k} x${n}`).join(', ') || 'none';
      const ended = r.trace.failed && r.trace.failed.length ? `; ${r.trace.failed.length} call(s) ended with an error (${r.trace.failed.map((f) => `${f.title}: ${short(f.error || '', 70)}`).join('; ')})` : '';
      out.push(`    trace: ${r.trace.pending.length} call(s) pending at the end${r.trace.pending.length ? ` (${r.trace.pending.map((p) => `${p.title} ${p.subtitle}`).join('; ')})` : ''}${ended}; call log: ${r.trace.logLines} lines, ${r.trace.retries} retries; interceptors named: ${names}; calls: ${r.trace.actions.map((a) => `${a.title}${a.ms !== null ? ` ${a.ms} ms` : ' PENDING'}`).join(', ')}`);
    }
  }
  return out;
}

// ── running ───────────────────────────────────────────────────────────────────────────────────────
const gitShow = (repoDir, sha, file) => execFileSync('git', ['-C', repoDir, 'show', `${sha}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
function runPlaywright({ repoDir, arm, reportFile, outDir, extraArgs }) {
  return new Promise((resolve) => {
    const script = scriptFor(arm.mutant);
    const traceArgs = arm.trace ? ['--trace=on', `--output=${outDir}`] : [];
    const child = spawn('npx', ['playwright', 'test', TEST_FILE, '--grep', F16_GREP, '--reporter=json', '--retries=0', ...traceArgs, ...extraArgs], {
      cwd: repoDir,
      env: { ...process.env, [ENV_MUTANT]: arm.mutant || 'control', [ENV_SCRIPT]: script, PLAYWRIGHT_JSON_OUTPUT_NAME: reportFile },
      stdio: ['ignore', 'ignore', 'pipe'],
    });
    let err = '';
    child.stderr.on('data', (d) => { err += String(d); });
    child.on('close', (code) => resolve({ code, err: err.slice(0, 400) }));
  });
}
async function pageIdentity(origin) {
  const res = await fetch(`${origin}/`);
  const html = await res.text();
  if (res.status !== 200 || html.length < 1_000_000 || !html.includes('_fieldDataReady')) throw new Error(`the deployed page is not the app (status ${res.status}, ${html.length} bytes)`);
  return { origin, bytes: html.length, sha256_16: crypto.createHash('sha256').update(html).digest('hex').slice(0, 16) };
}
const sha16 = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

export async function runArms({ repoDir, liveOrigin = LIVE_ORIGIN, extraArgs = [], oldSource = null, identity = true }) {
  const testPath = path.join(repoDir, TEST_FILE);
  const headSrc = fs.readFileSync(testPath, 'utf8');
  const oldSrc = oldSource !== null ? oldSource : gitShow(repoDir, OLD_SHA, TEST_FILE);
  // The anchors: the arms run what they say they run, or the run stops before any result exists.
  const oldBlock = f16Block(oldSrc).text; const newBlock = f16Block(headSrc).text;
  if (/wpt/.test(oldBlock)) throw new Error(`the F16 block at ${OLD_SHA.slice(0, 8)} already mentions wpt, so it is not the bare-URL test`);
  if (!newBlock.includes("LIVE_URL + '?wpt'") || !newBlock.includes(PRECONDITION_SIG)) throw new Error('the checked-out F16 does not load ?wpt and assert the precondition, so there is no fix to prove');
  const sources = { old: oldSrc, new: headSrc, nowpt: stripWpt(headSrc) };
  const rewrite = (s) => (liveOrigin === LIVE_ORIGIN ? s : rewriteOrigin(s, liveOrigin));
  const page = identity ? await pageIdentity(liveOrigin) : { origin: liveOrigin, bytes: null, sha256_16: null };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f16-proof-'));
  const observed = new Map(); const rows = [];
  try {
    for (const arm of ARMS) {
      fs.writeFileSync(testPath, rewrite(sources[arm.file]));
      const reportFile = path.join(dir, `${arm.id.replace('/', '-')}.json`);
      const outDir = path.join(dir, `${arm.id.replace('/', '-')}-output`);
      const r = await runPlaywright({ repoDir, arm, reportFile, outDir, extraArgs });
      if (!fs.existsSync(reportFile)) throw new Error(`${arm.id}: Playwright wrote no report (exit ${r.code}): ${r.err}`);
      const obs = readF16(JSON.parse(fs.readFileSync(reportFile, 'utf8')));
      let trace = null;
      if (arm.trace) {
        const zips = findTraceZip(outDir);
        trace = zips.length === 1 ? readTraceZip(zips[0]) : { error: `${zips.length} trace.zip files under the arm's output folder, not one` };
        obs.pendingLog = trace.pendingLog || '';
      }
      observed.set(arm.id, obs);
      const j = judgeArm(arm, obs, observed);
      const { pendingLog, ...traceKept } = trace || {};
      rows.push({ id: arm.id, file: arm.file, mutant: arm.mutant, declared: arm.declare, verdict: j.verdict, detail: j.detail, observed: { status: obs.status, durationMs: obs.durationMs, announced: obs.announced, collapsed: obs.collapsed, errorCount: obs.errorCount }, message: short(obs.message, 1200), errors: obs.errors, marks: obs.marks, badMarks: obs.badMarks, trace: trace ? traceKept : null });
    }
  } finally {
    fs.writeFileSync(testPath, headSrc); // the checked-out file, whatever happened
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const as = rows.filter((r) => r.verdict === 'as-declared').length;
  let pw = 'unknown'; try { pw = execFileSync('npx', ['playwright', '--version'], { cwd: repoDir, encoding: 'utf8' }).trim(); } catch { /* recorded as unknown */ }
  const head = process.env.GITHUB_SHA || (() => { try { return execFileSync('git', ['-C', repoDir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } })();
  const lines = [
    `page: ${page.origin}/ ${page.bytes === null ? '(identity not checked)' : `${page.bytes} bytes sha256 ${page.sha256_16} (one read, at the start)`}; ${pw}; checked-out commit ${head}; old file ${OLD_SHA}`,
    `F16 blocks: old ${sha16(oldBlock)}, new ${sha16(newBlock)}; W1 = the page's 2500 ms wait for the first-visit dialog becomes 0 (only the timer whose callback names field_setup_done)`,
    ...rows.flatMap((r) => [`${r.id.padEnd(13)} ${{ 'as-declared': 'as declared', 'not-judged': 'NOT JUDGED ', 'not-applied': 'NOT APPLIED', mismatch: 'MISMATCH    ', skipped: 'SKIPPED     ' }[r.verdict]} declared ${r.declared}; ${r.detail}; ${r.observed.durationMs} ms${r.verdict === 'as-declared' && r.declared === 'red' ? `; reason: ${short(r.message, 220)}` : ''}`, ...armDetailLines(r)]),
    `coverage: ${as} of ${rows.length} arms as declared; F16 only, one run per arm (retries 0), the real test file against the deployed page. When old/W1 and new/W1 are both as declared it shows that the dialog is sufficient to make the old F16 fail with the recorded signature and that the new F16 does not use it. It does NOT show that F16 cannot fail for another reason.`,
  ];
  return { ok: as === rows.length, lines, json: { page, playwright: pw, checkedOut: head, oldSha: OLD_SHA, blocks: { old: sha16(oldBlock), new: sha16(newBlock) }, rows, coverage: lines[lines.length - 1], ok: as === rows.length } };
}

// ── the natural race (informational) ─────────────────────────────────────────────────────────────────
// In-page clock: when the first .game-card was in the DOM and when #setup-overlay was shown (style.display = 'flex', which is how openSetup shows it), as epoch ms, so the Node side's click times
// are on the same clock. A MutationObserver callback runs right after the task that made the change, so each time is the task's end, not a poll's.
// Also recorded, for the second diagnosis (see the header): P.target = the first .card-body[data-open], which is what F16 clicks; P.swaps = one time per later batch of DOM changes that added a game card or a node
// holding one (a re-render); P.vt = every document.startViewTransition call with its start, ready and finished times (-1 = that promise rejected). Batches are recorded until the dialog opens, transitions
// throughout. The wrapper returns the page's own transition object, so the page's handlers are untouched, and its handler on finished rethrows, so a rejection stays as unhandled as it would be without it.
export const TIMELINE_SCRIPT = `(function(){if(window.top!==window)return;var P=window.__f16={card:null,target:null,overlay:null,swaps:[],vt:[]};function now(){return performance.timeOrigin+performance.now();}
function hasCard(n){return n.nodeType===1&&(n.matches('.game-card')||n.querySelector('.game-card')!==null);}
var mo=new MutationObserver(function(ms){var had=P.card!==null;if(P.card===null&&document.querySelector('.game-card'))P.card=now();
if(P.target===null&&document.querySelector('.card-body[data-open]'))P.target=now();
if(had){for(var i=0,hit=false;i<ms.length&&!hit;i++){for(var j=0;j<ms[i].addedNodes.length&&!hit;j++){if(hasCard(ms[i].addedNodes[j]))hit=true;}}if(hit)P.swaps.push(now());}
if(P.overlay===null){var o=document.getElementById('setup-overlay');if(o&&o.style.display==='flex')P.overlay=now();}
if(P.card!==null&&P.overlay!==null)mo.disconnect();});
mo.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});
if(typeof document.startViewTransition==='function'){var st=document.startViewTransition;document.startViewTransition=function(){var r={start:now(),ready:null,finished:null};P.vt.push(r);var v=st.apply(document,arguments);
v.ready.then(function(){r.ready=now();},function(){r.ready=-1;});
v.finished.then(function(){r.finished=now();},function(e){r.finished=-1;throw e;});return v;};}})();`;
export const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n === 0 ? null : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const fmt = (n) => (n === null || n === undefined ? 'n/a' : `${Math.round(n)}`);
const range = (xs) => (xs.length ? `${fmt(median(xs))} ms (min ${fmt(Math.min(...xs))}, max ${fmt(Math.max(...xs))}, n ${xs.length})` : 'n/a (n 0)');
const nums = (xs) => (xs.length ? `${fmt(median(xs))} (min ${fmt(Math.min(...xs))}, max ${fmt(Math.max(...xs))}, n ${xs.length})` : 'n/a (n 0)');
// A transition's end: when it finished, else when it was ready, else its start (a promise that rejected is -1 and gives no time).
const vtEnd = (v) => (v.finished != null && v.finished > 0 ? v.finished : v.ready != null && v.ready > 0 ? v.ready : v.start);
export function summarizeTiming(rows) {
  const loads = rows.length;
  const withCard = rows.filter((r) => r.card != null && r.clickStart != null);
  const dialogAfter = rows.filter((r) => r.card != null && r.overlay != null).map((r) => r.overlay - r.card);
  const startAfter = withCard.map((r) => r.clickStart - r.card);
  const endAfter = withCard.map((r) => r.clickEnd - r.card);
  const underDialog = withCard.filter((r) => r.overlay != null && r.clickStart >= r.overlay).length;
  const endedUnder = withCard.filter((r) => r.overlay != null && r.clickEnd > r.overlay).length;
  const ok = rows.filter((r) => r.ok === true).length;
  const lost = rows.filter((r) => r.ok === false && r.sig === 'setup-overlay').length;
  const other = rows.filter((r) => r.ok === false && r.sig !== 'setup-overlay').length;
  const noCard = rows.filter((r) => r.card == null).length;
  const overlaySeen = rows.filter((r) => r.overlay != null).length;
  // The second diagnosis: did a card batch or a view transition fall inside the window the click was running in? (clickStart and clickEnd are this process's Date.now(), the in-page times are epoch ms on the same machine.)
  const clicked = rows.filter((r) => r.clickStart != null && r.clickEnd != null);
  const clickInSwap = clicked.filter((r) => (r.swaps || []).some((t) => t >= r.clickStart && t <= r.clickEnd)).length;
  const clickInVt = clicked.filter((r) => (r.vt || []).some((v) => v.start <= r.clickEnd && vtEnd(v) >= r.clickStart)).length;
  const swapCounts = rows.filter((r) => r.card != null).map((r) => (r.swaps || []).length);
  const vtCounts = rows.filter((r) => r.card != null).map((r) => (r.vt || []).length);
  const firstSwapAfter = rows.filter((r) => r.card != null && (r.swaps || []).length > 0).map((r) => r.swaps[0] - r.card);
  // F16's remaining steps, only in rows that ran them (the ?wpt pass): what the page gave, never what the click implied.
  const sheetRows = rows.filter((r) => r.sheetOpen !== undefined);
  const sheetOpen = sheetRows.filter((r) => r.sheetOpen === true).length;
  const teamsOk = sheetRows.filter((r) => r.teamsLen > 0).length;
  const bypassOk = sheetRows.filter((r) => r.bypass === '1').length;
  return { loads, noCard, ok, lost, other, overlaySeen, underDialog, endedUnder, dialogAfter, startAfter, endAfter, clickedN: clicked.length, clickInSwap, clickInVt, swapCounts, vtCounts, firstSwapAfter, sheetRows: sheetRows.length, sheetOpen, teamsOk, bypassOk };
}
export const timingLines = (label, s) => [
  `${label}: ${s.loads} loads; no card ${s.noCard}; click ok ${s.ok}; lost to #setup-overlay ${s.lost}; failed otherwise ${s.other}; dialog seen in-page ${s.overlaySeen} of ${s.loads}`,
  `${label}: dialog opened after the first card: ${range(s.dialogAfter)}`,
  `${label}: click started after the first card: ${range(s.startAfter)}; click ended: ${range(s.endAfter)}`,
  `${label}: click started with the dialog already open ${s.underDialog} of ${s.startAfter.length}; click ended after the dialog opened ${s.endedUnder} of ${s.startAfter.length}`,
  `${label}: card batches after the first (recorded until the dialog opened), per load: ${nums(s.swapCounts)}; the first came ${range(s.firstSwapAfter)} after the first card; view transitions started per load: ${nums(s.vtCounts)}`,
  `${label}: the click window overlapped a card batch in ${s.clickInSwap} of ${s.clickedN} loads and a view transition in ${s.clickInVt} of ${s.clickedN}`,
  ...(s.sheetRows > 0 ? [`${label}: F16's own steps: the bypass held in ${s.bypassOk} of ${s.sheetRows}; click ok ${s.ok}; sheet class open within 4 s in ${s.sheetOpen} of ${s.sheetRows}; .bs-teams text in ${s.teamsOk} of ${s.sheetRows}`] : []),
];

export async function timingSample({ origin = LIVE_ORIGIN, passes = [{ parallel: 1, loads: 8 }, { parallel: 4, loads: 16 }, { parallel: 4, loads: 32, wpt: true }], identity = true, launchOptions = {} }) {
  const { chromium } = await import('@playwright/test');
  const page0 = identity ? await pageIdentity(origin) : { origin, bytes: null, sha256_16: null };
  const browser = await chromium.launch(launchOptions);
  const out = []; const lines = [`page: ${page0.origin}/ ${page0.bytes === null ? '(identity not checked)' : `${page0.bytes} bytes sha256 ${page0.sha256_16}`}; one browser, one runner, fresh context per load, F16's own wait and click (click timeout 8 s); the bare URL, and in a ?wpt pass F16's remaining steps too`];
  const one = async (ps) => {
    const ctx = await browser.newContext();
    await ctx.addInitScript({ content: TIMELINE_SCRIPT });
    const p = await ctx.newPage();
    const row = { ok: null, sig: null, card: null, target: null, overlay: null, swaps: [], vt: [], clickStart: null, clickEnd: null };
    try {
      await p.goto(ps.wpt ? `${origin}?wpt` : origin, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.waitForSelector('.game-card', { timeout: 15000 });
      row.clickStart = Date.now();
      try { await p.locator('.card-body[data-open]').first().click({ timeout: 8000 }); row.ok = true; }
      catch (e) { row.ok = false; row.sig = OVERLAY_SIG.test(String(e.message)) ? 'setup-overlay' : 'other'; }
      row.clickEnd = Date.now();
      if (ps.wpt) {
        // F16's own steps after the click, with its own 4 s: the sheet's class matches /open/, then .bs-teams has text. A value the page did not give is recorded as such (-1), never as an empty string.
        row.bypass = await p.evaluate(() => localStorage.getItem('field_setup_done'));
        row.sheetOpen = await p.waitForFunction(() => /open/.test((document.getElementById('bottom-sheet') || {}).className || ''), null, { timeout: 4000 }).then(() => true, () => false);
        row.teamsLen = await p.locator('.bs-teams').first().textContent({ timeout: 2000 }).then((t) => t.length, () => -1);
      } else {
        // A load whose dialog never opened in 6 s is a result, not an error: it is recorded here and counted by the instrument check below.
        row.overlayWait = await p.waitForFunction(() => window.__f16 && window.__f16.overlay !== null, null, { timeout: 6000 }).then(() => 'seen', () => 'timeout');
      }
      const tl = await p.evaluate(() => window.__f16);
      row.card = tl.card; row.target = tl.target; row.overlay = tl.overlay; row.swaps = tl.swaps; row.vt = tl.vt;
    } catch (e) { row.error = String(e.message).split('\n')[0]; }
    await ctx.close();
    return row;
  };
  try {
    for (const ps of passes) {
      const rows = [];
      for (let i = 0; i < ps.loads; i += ps.parallel) rows.push(...await Promise.all(Array.from({ length: Math.min(ps.parallel, ps.loads - i) }, () => one(ps))));
      const s = summarizeTiming(rows);
      out.push({ parallel: ps.parallel, loads: ps.loads, wpt: ps.wpt === true, summary: s, rows });
      lines.push(...timingLines(`${ps.parallel} at a time${ps.wpt ? ', ?wpt' : ''}`, s));
    }
  } finally { await browser.close(); }
  const bare = out.filter((o) => !o.wpt);
  const seen = bare.reduce((a, o) => a + o.summary.overlaySeen, 0); const total = bare.reduce((a, o) => a + o.summary.loads, 0);
  const wptLoads = out.filter((o) => o.wpt).reduce((a, o) => a + o.summary.loads, 0);
  const instrumentOk = total > 0 && seen / total >= 0.9;
  lines.push(`instrument: the dialog was seen in-page in ${seen} of ${total} bare-URL loads (${instrumentOk ? 'at least 90%, the timeline is readable' : 'BELOW 90%, the timeline is not trustworthy and nothing above may be cited'})`);
  lines.push(`coverage: ${total} bare-URL loads and ${wptLoads} ?wpt loads in ${out.length} passes, one runner at one time. The real job runs four WORKERS (four browsers) with the other tests loading the same page; this is four contexts in one browser, an approximation. A rate here is a sample, not the job's rate. The batch and transition counts are read, not judged; the instrument only gates on the dialog.`);
  return { ok: instrumentOk, lines, json: { page: page0, passes: out, instrumentOk, coverage: lines[lines.length - 1] } };
}

// ── self-test ────────────────────────────────────────────────────────────────────────────────────────
async function selfTest() {
  let failed = 0;
  const check = (name, cond, detail = '') => {
    let ok; let why = detail;
    try { ok = typeof cond === 'function' ? cond() : cond; } catch (e) { ok = false; why = `threw: ${String((e && e.message) || e).slice(0, 140)}`; }
    if (!ok) failed += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || !why ? '' : `: ${why}`}`);
  };
  const throws = (fn) => { try { fn(); return false; } catch { return true; } };

  // F16 block and the mutation of the fix
  // The body has a nested closer (`    });`, one level deeper than the test's own): a reader that stops at the first `});` of any indent would end the block there.
  const f16 = (url) => `  test('F16 — Game card tap opens bottom sheet', async ({ page }) => {\n    await page.goto(${url}, { waitUntil: 'domcontentloaded' });\n    await x.click();\n    await y(() => {\n      z();\n    });\n    await after();\n  });\n\n  test('F17 — other', async ({ page }) => {\n    await page.goto(LIVE_URL + '?wpt');\n  });\n`;
  const src = `// head\n${f16("LIVE_URL + '?wpt'")}`;
  const b = f16Block(src);
  check('f16Block: finds the F16 test and stops at its own closer, not at a nested one and not at F17', b.text.includes('await x.click();') && b.text.includes('await after();') && !b.text.includes('F17') && b.end > b.start, JSON.stringify(b.text.slice(-30)));
  check('f16Block: no F16 is an error', throws(() => f16Block('test("a")')));
  check('f16Block: two F16 are an error', throws(() => f16Block(`${src}\n${f16('LIVE_URL')}`)));
  const stripped = stripWpt(src);
  check('stripWpt: F16 no longer loads ?wpt and F17, which does, is untouched', f16Block(stripped).text.includes('page.goto(LIVE_URL,') && !f16Block(stripped).text.includes('wpt') && stripped.includes("page.goto(LIVE_URL + '?wpt');"));
  check('stripWpt: changes exactly one line', stripped.split('\n').filter((l, i) => l !== src.split('\n')[i]).length === 1);
  check('stripWpt: a file whose F16 has no ?wpt is an error (the anchor was not there, nothing would be mutated)', throws(() => stripWpt(`// h\n${f16('LIVE_URL')}`)));
  check('stripWpt: two anchors are an error', throws(() => stripWpt(src.replace('await x.click();', "await page.goto(LIVE_URL + '?wpt');"))));

  // report reading
  const ln = (t) => ({ text: `${t}\n` });
  const rep = (status, message, out = []) => ({ errors: [], suites: [{ title: 'f', specs: [], suites: [{ title: 'Structural', specs: [{ title: 'F16 — Game card tap opens bottom sheet', tests: [{ status, results: [{ duration: 1234, error: message === null ? undefined : { message }, stdout: out }] }] }, { title: 'F17 — x', tests: [{ status: 'expected', results: [{ stdout: [ln(`${MARK} W1 applied`)] }] }] }] }] }] });
  const r1 = readF16(rep('unexpected', '\u001b[31mError: boom\u001b[39m\nCall log', [ln(`${MARK} W1 applied`), ln(`${MARK} W1 timer-collapsed`), ln(`${MARK} W1 timer-collapsed`), ln('noise'), ln(`x ${MARK} W1 timer-collapsed`), ln(`${MARK} W1 timer-collapsed and more`)]));
  check('readF16: status, message without colour codes, duration', r1.status === 'red' && r1.message === 'Error: boom\nCall log' && r1.durationMs === 1234, JSON.stringify(r1));
  check('readF16: counts only exact announcement and collapse lines, only F16\'s own stdout', r1.announced === 1 && r1.collapsed === 2, JSON.stringify(r1));
  check('readF16: passed and skipped', readF16(rep('expected', null)).status === 'passed' && readF16(rep('skipped', null)).status === 'skipped');
  check('readF16: a global error in the report is refused', throws(() => readF16({ errors: [{ message: 'x' }], suites: [] })));
  check('readF16: a report with no F16 is refused', throws(() => readF16({ errors: [], suites: [{ title: 'f', specs: [{ title: 'F17 — x', tests: [] }] }] })));

  // the judge: every verdict, each constructed
  const by = (id) => ARMS.find((a) => a.id === id);
  const G = { status: 'passed', message: '', announced: 0, collapsed: 0 };
  const sig = '- <div role="dialog" aria-modal="true" id="setup-overlay" class="setup-overlay" aria-label="My Services setup">…</div> intercepts pointer events';
  const seen = (...ids) => new Map(ids.map((i) => [i, G]));
  const J = (id, obs, ...green) => judgeArm(by(id), { ...G, ...obs }, seen(...green)).verdict;
  check('judge old/W1: red, the dialog intercepts, the timer was collapsed -> as declared', J('old/W1', { status: 'red', message: sig, announced: 1, collapsed: 3 }, 'old/control') === 'as-declared');
  check('judge old/W1: red for another reason is a mismatch (a red of any kind is not proof)', J('old/W1', { status: 'red', message: 'net::ERR_FAILED', announced: 1, collapsed: 3 }, 'old/control') === 'mismatch');
  check('judge old/W1: green is a mismatch (the mutant did not bite)', J('old/W1', { status: 'passed', announced: 1, collapsed: 3 }, 'old/control') === 'mismatch');
  check('judge old/W1: red with the signature but the timer never collapsed is NOT APPLIED', J('old/W1', { status: 'red', message: sig, announced: 1, collapsed: 0 }, 'old/control') === 'not-applied');
  check('judge old/W1: no announcement is NOT APPLIED', J('old/W1', { status: 'red', message: sig, announced: 0, collapsed: 3 }, 'old/control') === 'not-applied');
  check('judge old/W1: a control that is not green makes it NOT JUDGED', judgeArm(by('old/W1'), { ...G, status: 'red', message: sig, announced: 1, collapsed: 3 }, new Map([['old/control', { ...G, status: 'red' }]])).verdict === 'not-judged');
  check('judge old/W1: skipped is SKIPPED, never a pass', J('old/W1', { status: 'skipped' }, 'old/control') === 'skipped');
  check('judge new/W1: green and the dialog timer never collapsed -> as declared', J('new/W1', { status: 'passed', announced: 1, collapsed: 0 }, 'new/control') === 'as-declared');
  check('judge new/W1: green but the page still asked for the dialog is a mismatch', J('new/W1', { status: 'passed', announced: 1, collapsed: 2 }, 'new/control') === 'mismatch');
  check('judge new/W1: red is a mismatch', J('new/W1', { status: 'red', message: sig, announced: 1, collapsed: 2 }, 'new/control') === 'mismatch');
  check('judge nowpt: red at the precondition -> as declared', J('nowpt/control', { status: 'red', message: `Error: ${PRECONDITION_SIG} — ?wpt did not set` }, 'new/control') === 'as-declared');
  check('judge nowpt: red for another reason is a mismatch', J('nowpt/control', { status: 'red', message: sig }, 'new/control') === 'mismatch');
  check('judge nowpt: green is a mismatch (the precondition cannot fail)', J('nowpt/control', { status: 'passed' }, 'new/control') === 'mismatch');
  check('judge controls: green is as declared, red is a mismatch', J('new/control', { status: 'passed' }) === 'as-declared' && J('old/control', { status: 'red', message: 'x' }) === 'mismatch');

  // W1 behaves as claimed, evaluated against a fake timer
  const calls = []; const logs = [];
  const ctx = { Array, String, console: { log: (m) => logs.push(m) } };
  ctx.window = ctx; ctx.top = ctx; // wrapSnippet returns at once in a frame that is not the top one
  ctx.setTimeout = (f, d, ...rest) => { calls.push({ f, d, rest }); return calls.length; };
  vm.createContext(ctx);
  new vm.Script(wrapSnippet('W1', CL_SNIPPET + W1_SNIPPET)).runInContext(ctx);
  // The page replaces console.log with a no-op once it has booted (field.js, FIELD_DEBUG off) and schedules the dialog after that: from here on the live console.log prints nothing.
  ctx.console.log = () => {};
  const maybeShowSetup = function maybeShowSetup() { if (!localStorage.getItem('field_setup_done')) openSetup(); }; // eslint-disable-line no-undef
  const other = function squigglePrefetchAll() { return 1; };
  const rv = ctx.setTimeout(maybeShowSetup, 2500, 'arg');
  ctx.setTimeout(other, 2500); ctx.setTimeout(maybeShowSetup, 1000); ctx.setTimeout('code', 2500);
  check('W1: the dialog\'s 2500 ms wait becomes 0, extra arguments and the return value pass through', calls[0].d === 0 && calls[0].f === maybeShowSetup && calls[0].rest[0] === 'arg' && rv === 1, JSON.stringify(calls[0].d));
  check('W1: another 2500 ms timer, another delay and a string callback are untouched', calls[1].d === 2500 && calls[2].d === 1000 && calls[3].d === 2500);
  check('W1: prints its collapse line once, only for the dialog\'s timer, and still prints it after the page replaced console.log with a no-op (first run, finding 1)', logs.filter((l) => l === `${MARK} W1 timer-collapsed`).length === 1 && logs.filter((l) => l === `${MARK} W1 applied`).length === 1, JSON.stringify(logs));
  check('W1: the wrapped script parses and ends with its announcement', () => new vm.Script(scriptFor('W1')) && scriptFor('W1').includes(`${MARK} W1 applied`));
  check('scriptFor: a control carries the recorder and no collapse, a W1 arm carries both, and each ends with its own announcement', () => {
    const c = scriptFor(null); const w = scriptFor('W1');
    return new vm.Script(c) && c.includes(CL_SNIPPET) && c.includes('MutationObserver') && !c.includes('W1 timer-collapsed') && c.endsWith(`console.log('${MARK} control applied');})();`)
      && w.includes('W1 timer-collapsed') && w.includes('MutationObserver') && w.includes(CL_SNIPPET) && w.endsWith(`console.log('${MARK} W1 applied');})();`);
  });

  // the recorder, run against a fake page: what it marks, that each mark is made once, and that it prints through the console.log captured at install (the page's own is a no-op by then)
  {
    const out = []; const L = {}; let now = 100; let mo = null;
    const doc = { game: false, tgt: false, ov: null, sheet: null, teams: null,
      querySelector: (sel) => (sel === '.game-card' ? (doc.game ? {} : null) : sel === '.card-body[data-open]' ? (doc.tgt ? {} : null) : sel === '.bs-teams' ? doc.teams : null),
      getElementById: (id) => (id === 'setup-overlay' ? doc.ov : id === 'bottom-sheet' ? doc.sheet : null) };
    const rc = { document: doc, performance: { now: () => now }, String, MutationObserver: class { constructor(cb) { this.cb = cb; mo = this; } observe(node, opts) { this.opts = opts; } }, console: { log: (m) => out.push(m) } };
    rc.window = rc; rc.top = rc; rc.addEventListener = (ev, fn, cap) => { L[ev] = { fn, cap }; };
    vm.createContext(rc);
    new vm.Script(scriptFor(null)).runInContext(rc);
    rc.console.log = () => {}; // the page's no-op
    const marks = () => out.filter((l) => l.startsWith(`${MARK} mark `)).map((l) => l.slice(`${MARK} mark `.length));
    check('recorder: it watches the document\'s subtree for child, text, style and class changes, and listens in the capture phase for the three pointer events', mo !== null && mo.opts.subtree === true && mo.opts.childList === true && mo.opts.characterData === true && mo.opts.attributes === true && mo.opts.attributeFilter.join() === 'style,class' && ['pointerdown', 'pointerup', 'click'].every((e) => L[e] && L[e].cap === true), JSON.stringify([mo && mo.opts, Object.keys(L)]));
    doc.game = true; now = 1500.4; mo.cb();
    check('recorder: the first card is marked in the page clock, rounded, through the original console.log', marks().join('|') === 'card 1500', JSON.stringify(marks()));
    now = 1600; mo.cb();
    check('recorder: a mark is made once, however many batches follow', marks().length === 1, JSON.stringify(marks()));
    doc.tgt = true; now = 1510; mo.cb();
    doc.ov = { style: { display: 'none' } }; now = 1520; mo.cb();
    const hiddenMarks = marks().join('|');
    doc.ov = { style: { display: 'flex' } }; now = 1620; mo.cb();
    check('recorder: the click target is marked when it first exists; the dialog only when it is shown (display flex), not while hidden', hiddenMarks === 'card 1500|target 1510' && marks().join('|') === 'card 1500|target 1510|overlay 1620', hiddenMarks + ' / ' + marks().join('|'));
    now = 1700; L.pointerdown.fn({ target: { tagName: 'DIV', id: '', className: 'card-body x' } });
    now = 1710; L.pointerup.fn({ target: { tagName: 'DIV', id: '', className: 'card-body x' } });
    now = 1720; L.click.fn({ target: { tagName: 'DIV', id: 'setup-overlay', className: 'setup-overlay' } });
    L.click.fn({ target: { tagName: 'DIV', id: 'later', className: '' } });
    check('recorder: the first pointerdown, pointerup and click are marked with the element they reached (tag, id, first class); a later click is not', marks().slice(3).join('|') === 'pointerdown 1700 div.card-body|pointerup 1710 div.card-body|click 1720 div#setup-overlay.setup-overlay', JSON.stringify(marks().slice(3)));
    doc.sheet = { className: 'sheet opening' }; now = 1800; mo.cb();
    const notYet = marks().length;
    doc.sheet = { className: 'sheet open' }; now = 1810; mo.cb();
    check('recorder: the sheet is marked when it has the class open, not for a class that merely contains the letters', notYet === 6 && marks()[6] === 'sheet 1810', JSON.stringify(marks()));
    doc.teams = { textContent: '' }; now = 1820; mo.cb();
    const emptyTeams = marks().length;
    doc.teams = { textContent: 'A at B' }; now = 1830; mo.cb();
    check('recorder: .bs-teams is marked when it has text, with the text\'s length, not while it is empty', emptyTeams === 7 && marks()[7] === 'teams 1830 6', JSON.stringify(marks()));
  }

  // the report's own errors and marks
  {
    const res = (errors, outLines) => ({ errors: [], suites: [{ title: 'f', specs: [{ title: 'F16 — Game card tap opens bottom sheet', tests: [{ status: 'unexpected', results: [{ duration: 60222, error: errors[0], errors, stdout: outLines.map(ln) }] }] }] }] });
    const rr = readF16(res([{ message: '\u001b[31mTest timeout of 60000ms exceeded.\u001b[39m' }, { message: 'Error: locator.click: Test timeout of 60000ms exceeded.\nCall log:\n  - waiting' }], [`${MARK} control applied`, `${MARK} mark card 1500`, `${MARK} mark pointerdown 1700 div.card-body`, `${MARK} mark overlay 1620`, `${MARK} mark teams 1830 6`, `${MARK} mark card x`, `x ${MARK} mark sheet 1`, 'noise']));
    check('readF16: the report\'s errors are counted and kept by their first line, without colour codes', rr.errorCount === 2 && rr.errors.join('|') === 'Test timeout of 60000ms exceeded.|Error: locator.click: Test timeout of 60000ms exceeded.', JSON.stringify([rr.errorCount, rr.errors]));
    check('readF16: marks are read from lines that start with the marker, in order, with their detail; a malformed one is counted, a line that merely contains the text is not a mark', rr.marks.map((m) => `${m.name}:${m.t}:${m.detail}`).join('|') === 'card:1500:|pointerdown:1700:div.card-body|overlay:1620:|teams:1830:6' && rr.badMarks === 1, JSON.stringify([rr.marks, rr.badMarks]));
    const one = readF16(res([{ message: 'Test timeout of 60000ms exceeded.' }], []));
    check('readF16: a report that holds only the timeout says one error and no marks (the shape the first run\'s old/W1 had)', one.errorCount === 1 && one.marks.length === 0 && one.badMarks === 0, JSON.stringify([one.errorCount, one.marks]));
  }

  // the trace, read from text. The first sample is the shape Playwright 1.65.2 wrote for a click that was pending at the test timeout (measured 2026-12-10), the rest constructed.
  {
    const nd = (...evs) => evs.map((e) => JSON.stringify(e)).join('\n');
    const testTrace = nd(
      { type: 'before', callId: 'c@1', startTime: 10, class: 'Test', method: 'hook', title: 'Before Hooks', params: {}, stack: [] },
      { type: 'before', callId: 'c@2', parentId: 'c@1', startTime: 11, class: 'Test', method: 'pw:api', title: 'Create page', params: {}, stack: [] },
      { type: 'after', callId: 'c@2', endTime: 20, annotations: [] },
      { type: 'after', callId: 'c@1', endTime: 21, annotations: [] },
      { type: 'before', callId: 'c@3', startTime: 30, class: 'Test', method: 'pw:api', title: 'Navigate', subtitle: 'https://x/', params: {}, stack: [] },
      { type: 'after', callId: 'c@3', endTime: 70, annotations: [] },
      { type: 'before', callId: 'c@4', startTime: 80, class: 'Test', method: 'pw:api', title: 'Click', subtitle: "locator('.card-body[data-open]').first()", params: {}, stack: [] },
      { type: 'error', message: 'Test timeout of 60000ms exceeded.', stack: [] },
      { type: 'before', callId: 'c@5', startTime: 60100, class: 'Test', method: 'hook', title: 'After Hooks', params: {}, stack: [] });
    const lib = nd(
      { type: 'before', callId: 'c@4', startTime: 81, class: 'Frame', method: 'click', params: {} },
      { type: 'log', callId: 'c@3', time: 40, message: 'navigating to "https://x/", waiting until "load"' },
      { type: 'log', callId: 'c@4', time: 82, message: "waiting for locator('.card-body[data-open]').first()" },
      { type: 'log', callId: 'c@4', time: 90, message: '  <html lang="en" data-circadian="PRIME">…</html> intercepts pointer events' },
      { type: 'log', callId: 'c@4', time: 91, message: 'retrying click action' },
      { type: 'log', callId: 'c@4', time: 100, message: '  <div role="dialog" aria-modal="true" id="setup-overlay" class="setup-overlay" aria-label="My Services setup">My Services</div> intercepts pointer events' },
      { type: 'log', callId: 'c@4', time: 101, message: 'retrying click action' });
    const t1 = readTrace({ 'test.trace': testTrace, '1-trace.trace': lib, '0-trace.trace': nd({ type: 'context-options' }) });
    check('readTrace: the one call still open at the end is the click, and hooks are never pending', t1.pending.length === 1 && t1.pending[0].title === 'Click' && t1.pending[0].subtitle.startsWith("locator('.card-body[data-open]')"), JSON.stringify(t1.pending));
    check('readTrace: the calls are the test\'s own (navigate done with its duration, click pending), not a hook\'s child that already finished', t1.actions.map((a) => `${a.title}:${a.ms}:${a.pending}`).join('|') === 'Navigate:40:false|Click:null:true', JSON.stringify(t1.actions));
    check('readTrace: the interceptors of the pending call are named by tag and id and counted', JSON.stringify(t1.interceptors) === JSON.stringify({ html: 1, 'div#setup-overlay': 1 }), JSON.stringify(t1.interceptors));
    check('readTrace: the pending call\'s log holds its own lines only, with the dialog\'s signature, and counts its retries', t1.logLines === 5 && t1.retries === 2 && OVERLAY_SIG.test(t1.pendingLog) && !t1.pendingLog.includes('navigating'), JSON.stringify([t1.logLines, t1.retries, t1.pendingLog.slice(0, 80)]));
    const doneClick = testTrace.replace('{"type":"error"', '{"type":"after","callId":"c@4","endTime":90}\n{"type":"error"');
    const t2 = readTrace({ 'test.trace': doneClick, '1-trace.trace': lib });
    check('readTrace: a click that finished is not pending and leaves no log behind', t2.pending.length === 0 && t2.pendingLog === '' && JSON.stringify(t2.interceptors) === '{}', JSON.stringify([t2.pending, t2.pendingLog]));
    const t3 = readTrace({ 'test.trace': `${testTrace}\n{not json`, '1-trace.trace': lib });
    check('readTrace: a line that is not JSON is counted, not dropped silently', t3.badLines === 1 && t3.pending.length === 1, JSON.stringify([t3.badLines, t3.pending.length]));
    check('readTrace: no trace files is an empty summary, never a throw', () => readTrace({}).pending.length === 0);
    // Playwright 1.61.1 closes the failed step with the error, which carries the call log (ANSI-coloured, bulleted)
    const failedTrace = nd(
      { type: 'before', callId: 'pw:api@38', startTime: 10, class: 'Test', method: 'pw:api', title: 'Navigate to "/"', params: {}, stack: [] },
      { type: 'after', callId: 'pw:api@38', endTime: 40, annotations: [] },
      { type: 'before', callId: 'pw:api@40', stepId: 'pw:api@40', startTime: 100, class: 'Test', method: 'pw:api', title: "Click locator('.card-body[data-open]').first()", params: {}, stack: [] },
      { type: 'error', message: '\u001b[31mTest timeout of 12000ms exceeded.\u001b[39m', stack: [] },
      { type: 'after', callId: 'pw:api@40', endTime: 12100, annotations: [], error: { name: '', message: 'Error: locator.click: Test timeout of 12000ms exceeded.\nCall log:\n\u001b[2m  - waiting for locator(\'.card-body[data-open]\').first()\u001b[22m\n\u001b[2m    - <html lang="en">…</html> intercepts pointer events\u001b[22m\n\u001b[2m  - <div role="dialog" aria-modal="true" id="setup-overlay" class="setup-overlay">…</div> intercepts pointer events\u001b[22m\n\u001b[2m  - retrying click action\u001b[22m' } });
    const t4 = readTrace({ 'test.trace': failedTrace });
    check('readTrace: a step that closed with an error (the 1.61.1 shape) is read: not pending, listed as failed, its call log and interceptors taken from the error text', t4.pending.length === 0 && t4.failed.length === 1 && t4.failed[0].title.startsWith('Click') && JSON.stringify(t4.interceptors) === JSON.stringify({ html: 1, 'div#setup-overlay': 1 }) && OVERLAY_SIG.test(t4.pendingLog) && t4.retries === 1, JSON.stringify([t4.pending, t4.failed, t4.interceptors, t4.retries]));
    check('readTrace: a finished, healthy step is neither pending nor failed', () => { const t5 = readTrace({ 'test.trace': failedTrace.split('\n').slice(0, 2).join('\n') }); return t5.pending.length === 0 && t5.failed.length === 0 && t5.pendingLog === ''; });
  }

  // the judge reads the reason where the call log is
  {
    const msg = 'Test timeout of 60000ms exceeded.';
    const inTrace = '  <div role="dialog" aria-modal="true" id="setup-overlay" class="setup-overlay" aria-label="My Services setup">My Services</div> intercepts pointer events';
    const jj = (o) => judgeArm(ARMS.find((a) => a.id === 'old/W1'), { ...G, status: 'red', announced: 1, collapsed: 2, ...o }, new Map([['old/control', G]])).verdict;
    check('judge old/W1: a report that holds only the timeout, with the signature in the pending call\'s trace log -> as declared', jj({ message: msg, pendingLog: inTrace }) === 'as-declared');
    check('judge old/W1: only the timeout and nothing in the trace is a mismatch (the first run\'s reading)', jj({ message: msg, pendingLog: '' }) === 'mismatch' && jj({ message: msg }) === 'mismatch');
    check('judge old/W1: a trace that names another interceptor is a mismatch', jj({ message: msg, pendingLog: '  <html lang="en">…</html> intercepts pointer events' }) === 'mismatch');
  }

  // the per-arm detail lines
  {
    const row = { id: 'old/W1', observed: { errorCount: 1 }, errors: ['Test timeout of 60000ms exceeded.'], badMarks: 0,
      marks: [{ name: 'card', t: 1500.2, detail: '' }, { name: 'overlay', t: 1620, detail: '' }, { name: 'pointerdown', t: 1700, detail: 'div.card-body' }],
      trace: { pending: [{ title: 'Click', subtitle: 'locator(x)', sinceMs: 80 }], logLines: 5, retries: 2, interceptors: { html: 1, 'div#setup-overlay': 4 }, actions: [{ title: 'Navigate', ms: 40 }, { title: 'Click', ms: null }] } };
    const text = armDetailLines(row).join('\n');
    check('armDetailLines: marks in the fixed order with a dash for the ones that did not happen, the error count, and the trace\'s pending call and interceptors', text.includes('card 1500 · target - · overlay 1620 · pointerdown 1700 div.card-body · pointerup - · click - · sheet - · teams -') && text.includes('report: 1 error(s): Test timeout of 60000ms exceeded.') && text.includes('1 call(s) pending at the end (Click locator(x)); call log: 5 lines, 2 retries') && text.includes('interceptors named: html x1, div#setup-overlay x4') && text.includes('calls: Navigate 40 ms, Click PENDING'), text);
    check('armDetailLines: a call that ended with an error is listed with its error', armDetailLines({ ...row, trace: { ...row.trace, pending: [], failed: [{ title: 'Click', error: 'Error: locator.click: Test timeout of 12000ms exceeded.' }] } }).join('\n').includes('1 call(s) ended with an error (Click: Error: locator.click: Test timeout of 12000ms exceeded.)'));
    check('armDetailLines: a trace that could not be read says so and why', armDetailLines({ ...row, trace: { error: 'unzip: not found' } }).join('\n').includes('trace: not read: unzip: not found'));
    check('armDetailLines: an arm without a trace prints no trace line', !armDetailLines({ ...row, trace: null }).join('\n').includes('trace:'));
  }

  // timing summary
  const row = (card, overlay, clickStart, clickEnd, ok, sig2) => ({ card, overlay, clickStart, clickEnd, ok, sig: sig2 });
  const s = summarizeTiming([row(1000, 3500, 1100, 1300, true, null), row(1000, 3400, 3600, 11600, false, 'setup-overlay'), row(1000, 3500, 3000, 11000, false, 'other'), row(null, null, null, null, null, null)]);
  check('summarizeTiming: counts ok / lost to the dialog / other / no card', s.loads === 4 && s.ok === 1 && s.lost === 1 && s.other === 1 && s.noCard === 1, JSON.stringify(s));
  check('summarizeTiming: a click that started with the dialog open, and one that ended after it opened', s.underDialog === 1 && s.endedUnder === 2, JSON.stringify([s.underDialog, s.endedUnder]));
  check('summarizeTiming: the dialog opens after the first card by the recorded gap', s.dialogAfter.join(',') === '2500,2400,2500' && median(s.dialogAfter) === 2500);
  check('median: odd, even, empty', median([3, 1, 2]) === 2 && median([1, 2, 3, 4]) === 2.5 && median([]) === null);

  // the churn counts, constructed: each row places its batches and transitions against its own click window (1100 to 1300) on purpose
  {
    const tr = (o) => ({ card: 1000, target: 1050, overlay: 3500, clickStart: 1100, clickEnd: 1300, ok: true, swaps: [], vt: [], ...o });
    const churn = summarizeTiming([
      tr({ swaps: [1200], vt: [{ start: 1150, ready: 1160, finished: 1400 }] }), // a batch and a transition inside the click
      tr({ swaps: [1400], vt: [{ start: 1350, ready: 1360, finished: 1500 }] }), // both begin after the click has ended
      tr({ swaps: [900], vt: [{ start: 900, ready: 910, finished: 1000 }] }), // both are over before the click begins
      tr({ vt: [{ start: 1000, ready: -1, finished: -1 }] }), // rejected promises give no time: its end is its start, before the click
      tr({ vt: [{ start: 1000, ready: 1250, finished: null }] }), // never finished: its end is when it was ready, inside the click
      tr({ clickStart: null, clickEnd: null, ok: null }), // no click: not counted
    ]);
    check('summarizeTiming: the click window overlaps a card batch only when the batch time lies inside it', churn.clickedN === 5 && churn.clickInSwap === 1, JSON.stringify([churn.clickedN, churn.clickInSwap]));
    check('summarizeTiming: the click window overlaps a transition when it began before the click ended and ended after the click began', churn.clickInVt === 2, String(churn.clickInVt));
    check('summarizeTiming: batch and transition counts per load, and when the first batch came after the first card', churn.swapCounts.join(',') === '1,1,1,0,0,0' && churn.vtCounts.join(',') === '1,1,1,1,1,0' && churn.firstSwapAfter.join(',') === '200,400,-100', JSON.stringify([churn.swapCounts, churn.vtCounts, churn.firstSwapAfter]));
    const sh = summarizeTiming([{ card: 1, clickStart: 2, clickEnd: 3, ok: true, bypass: '1', sheetOpen: true, teamsLen: 5 }, { card: 1, clickStart: 2, clickEnd: 3, ok: true, bypass: '1', sheetOpen: false, teamsLen: -1 }, { card: 1, clickStart: 2, clickEnd: 3, ok: false, bypass: null, sheetOpen: false, teamsLen: -1 }]);
    check('summarizeTiming: the sheet counts read the sheet, not the click (a click that succeeded and opened nothing is not an open sheet)', sh.sheetRows === 3 && sh.sheetOpen === 1 && sh.teamsOk === 1 && sh.bypassOk === 2 && sh.ok === 2, JSON.stringify([sh.sheetRows, sh.sheetOpen, sh.teamsOk, sh.bypassOk, sh.ok]));
    check('timingLines: the overlap line says what it counted, and the F16 line appears only for rows that ran those steps', () => {
      const a = timingLines('x', churn).join('\n'); const b = timingLines('x', sh).join('\n');
      return a.includes('overlapped a card batch in 1 of 5 loads and a view transition in 2 of 5') && !a.includes("F16's own steps") && b.includes('sheet class open within 4 s in 1 of 3');
    });
  }

  // the in-page timeline, run against a fake document: what it records, and that it leaves the page's own transition object alone
  {
    let t = 1000; const mos = [];
    const doc = {
      card: false, target: false, ov: null, vtRet: null, vtArgs: null,
      querySelector: (sel) => (sel === '.game-card' ? (doc.card ? {} : null) : sel === '.card-body[data-open]' ? (doc.target ? {} : null) : null),
      getElementById: (id) => (id === 'setup-overlay' ? doc.ov : null),
      startViewTransition: (...a) => { doc.vtArgs = a; return doc.vtRet; },
    };
    const tctx = { document: doc, performance: { timeOrigin: 0, now: () => t }, MutationObserver: class { constructor(cb) { this.cb = cb; this.off = false; mos.push(this); } observe() {} disconnect() { this.off = true; } } };
    tctx.window = tctx; tctx.top = tctx;
    vm.createContext(tctx);
    new vm.Script(TIMELINE_SCRIPT).runInContext(tctx);
    const P = tctx.__f16;
    const fire = (at, ms) => { t = at; mos[0].cb(ms); };
    const node = (isCard, holdsCard) => ({ nodeType: 1, matches: (s) => isCard && s === '.game-card', querySelector: (s) => (holdsCard && s === '.game-card' ? {} : null) });
    doc.card = true; fire(1100, [{ addedNodes: [node(true, false)] }]);
    check('timeline: the first card batch is timed and is not a swap', P.card === 1100 && P.swaps.length === 0 && P.target === null, JSON.stringify(P));
    doc.target = true; fire(1200, [{ addedNodes: [] }]);
    check('timeline: the click target is timed when it first exists', P.target === 1200 && P.swaps.length === 0, JSON.stringify(P));
    fire(1300, [{ addedNodes: [node(true, false)] }]); fire(1400, [{ addedNodes: [{ nodeType: 3 }] }]); fire(1500, [{ addedNodes: [node(false, true)] }]); fire(1600, [{ addedNodes: [node(false, false)] }]);
    check('timeline: a later batch that adds a card, or a node that holds one, is a swap; a text node and a node without a card are not', P.swaps.join(',') === '1300,1500', JSON.stringify(P.swaps));
    fire(1650, [{ addedNodes: [node(true, false), node(false, true)] }, { addedNodes: [node(true, false)] }]);
    check('timeline: one batch with several cards is one swap', P.swaps.join(',') === '1300,1500,1650', JSON.stringify(P.swaps));
    doc.ov = { style: { display: 'none' } }; fire(1700, []);
    const hidden = P.overlay === null && mos[0].off === false;
    doc.ov = { style: { display: 'flex' } }; fire(1750, []);
    check('timeline: the dialog is timed when it is shown (display flex), not while hidden, and the observer stops once card and dialog are both seen', hidden && P.overlay === 1750 && mos[0].off === true, JSON.stringify(P));
    const args = ['cb', { x: 1 }];
    doc.vtRet = { ready: Promise.resolve(), finished: Promise.resolve() }; t = 1800;
    const ret = tctx.document.startViewTransition(...args); t = 1850; await Promise.resolve(); await Promise.resolve();
    check('timeline: the view-transition wrapper returns the page\'s own object and passes every argument through', ret === doc.vtRet && doc.vtArgs.length === 2 && doc.vtArgs[0] === 'cb' && doc.vtArgs[1] === args[1]);
    check('timeline: a transition is timed at its start, its ready and its finished', P.vt.length === 1 && P.vt[0].start === 1800 && P.vt[0].ready === 1850 && P.vt[0].finished === 1850, JSON.stringify(P.vt));
    doc.vtRet = { ready: Promise.reject(new Error('AbortError')), finished: Promise.resolve() }; t = 1900; tctx.document.startViewTransition(); t = 1950; await Promise.resolve(); await Promise.resolve();
    check('timeline: a transition whose ready rejects is recorded as -1, and the rejection is handled', P.vt[1].ready === -1 && P.vt[1].finished === 1950, JSON.stringify(P.vt[1]));
    const fin = { rethrown: null, then(ok, err) { try { err(new Error('boom')); } catch (e) { this.rethrown = e; } return {}; } };
    doc.vtRet = { ready: Promise.resolve(), finished: fin }; t = 2000; tctx.document.startViewTransition();
    check('timeline: a rejected finished is recorded as -1 and rethrown, so it stays as unhandled as it would be without the instrument', P.vt[2].finished === -1 && fin.rethrown !== null && fin.rethrown.message === 'boom', JSON.stringify(P.vt[2]));
  }

  // the files this one is coupled to
  if (fs.existsSync(TEST_FILE)) {
    const head = fs.readFileSync(TEST_FILE, 'utf8');
    check('test file: F16 loads ?wpt and asserts the precondition with the text this file looks for', () => { const t = f16Block(head).text; return t.includes("LIVE_URL + '?wpt'") && t.includes(PRECONDITION_SIG) && t.indexOf(PRECONDITION_SIG) < t.indexOf('.click()'); });
    check('test file: the mutation registers a script for every test (LAYER3_MUTANT block)', head.includes('process.env.LAYER3_MUTANT') && head.includes("test.beforeEach(async ({ page }) => {") && head.includes('page.addInitScript({ content: MUTANT_SCRIPT })'));
    check('test file: F16 is the only call that uses the pointer', () => (head.match(/\.(click|dblclick|tap|hover|fill|press|check|uncheck|selectOption|dragTo|setInputFiles)\(|page\.(mouse|keyboard|touchscreen)/g) || []).length === 1);
    let oldSrc = null; try { oldSrc = gitShow('.', OLD_SHA, TEST_FILE); } catch { /* shallow clone: the next two checks are skipped, and say so */ }
    if (oldSrc !== null) {
      check(`old file (${OLD_SHA.slice(0, 8)}): F16 loads the bare URL`, () => { const t = f16Block(oldSrc).text; return !/wpt/.test(t) && t.includes('page.goto(LIVE_URL, '); });
      check('old file and checked-out file differ in F16 only', () => { const a = oldSrc.split('\n'); const h = head.split('\n'); const bo = f16Block(oldSrc); const bh = f16Block(head); return a.slice(0, bo.start).join('\n') === h.slice(0, bh.start).join('\n') && a.slice(bo.end + 1).join('\n') === h.slice(bh.end + 1).join('\n'); });
    } else console.log(`SKIP old-file checks: git cannot show ${OLD_SHA.slice(0, 8)}:${TEST_FILE} here (shallow clone?)`);
  }
  const wf = '.github/workflows/f16-dialog-proof.yml';
  if (fs.existsSync(wf)) {
    const y = fs.readFileSync(wf, 'utf8');
    const stepText = (yaml, name) => { const L = yaml.split('\n'); const heads = L.map((l, i) => (l === `      - name: ${name}` ? i : -1)).filter((i) => i >= 0); if (heads.length !== 1) throw new Error(`step "${name}" occurs ${heads.length} times`); const body = []; for (let i = heads[0] + 1; i < L.length && !L[i].startsWith('      - '); i += 1) body.push(L[i]); return body.join('\n').replace(/\n+$/, ''); };
    const norm = (t) => t.split('\n').filter((l) => !/^\s*git add /.test(l)).join('\n');
    check('workflow: the commit step is the proven one (layer-suites-probe.yml) apart from its git add line', () => norm(stepText(y, 'Commit results')) === norm(stepText(fs.readFileSync('.github/workflows/layer-suites-probe.yml', 'utf8'), 'Commit results')));
    check('workflow: its git add line names this file\'s two result families', () => { const a = stepText(y, 'Commit results').split('\n').filter((l) => /^\s*git add /.test(l)); return a.length === 1 && /outbox\/f16-dialog-proof-result-\*\.json/.test(a[0]) && /outbox\/f16-dialog-timing-result-\*\.json/.test(a[0]) && /\.txt/.test(a[0]); });
    check('workflow: it runs this file\'s self-test, proof and timing, and nothing else of it', () => ['--self-test', '--run', '--timing'].every((f) => y.includes(`outbox/f16-dialog-proof-2026-12-10.mjs ${f}`)));
  }
  console.log(`${failed === 0 ? 'self-test: all checks passed' : `self-test: ${failed} check(s) FAILED`}`);
  return failed === 0;
}

// ── entry ─────────────────────────────────────────────────────────────────────────────────────────────
function write(outs, res, tag) {
  console.log(res.lines.join('\n'));
  if (outs.txt) fs.writeFileSync(outs.txt, `${res.lines.join('\n')}\n`);
  if (outs.json) fs.writeFileSync(outs.json, JSON.stringify({ tag, ...res.json, ok: res.ok }, null, 2));
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
  const outs = { json: arg('--json-out'), txt: arg('--txt-out') };
  if (argv.includes('--self-test')) process.exit((await selfTest()) ? 0 : 1);
  if (argv.includes('--run')) { const r = await runArms({ repoDir: process.cwd() }); write(outs, r, 'f16-dialog-proof'); process.exit(r.ok ? 0 : 1); }
  if (argv.includes('--timing')) { const r = await timingSample({}); write(outs, r, 'f16-dialog-timing'); process.exit(r.ok ? 0 : 1); }
  console.error('usage: f16-dialog-proof-2026-12-10.mjs --self-test | --run [--json-out f] [--txt-out f] | --timing [--json-out f] [--txt-out f]');
  process.exit(64);
}
