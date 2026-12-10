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
export const W1_SNIPPET = [
  'var st=window.setTimeout;',
  'window.setTimeout=function(f,d){',
  'var a=Array.prototype.slice.call(arguments);',
  `if(d===2500&&typeof f==='function'&&String(f).indexOf('field_setup_done')!==-1){a[1]=0;console.log('${MARK} W1 timer-collapsed');}`,
  'return st.apply(window,a);};',
].join('');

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
  return {
    status: STATUS[t.status] || `unknown:${t.status}`,
    message,
    durationMs: results.length ? results[0].duration : null,
    announced: lines.filter((l) => l === `${MARK} W1 applied`).length,
    collapsed: lines.filter((l) => l === `${MARK} W1 timer-collapsed`).length,
  };
}

// ── the arms (declared) and the judge ────────────────────────────────────────────────────────────────
export const ARMS = [
  { id: 'old/control', file: 'old', mutant: null, declare: 'passed' },
  { id: 'old/W1', file: 'old', mutant: 'W1', declare: 'red', needs: ['old/control'], reason: OVERLAY_SIG, collapsed: 'some' },
  { id: 'new/control', file: 'new', mutant: null, declare: 'passed' },
  { id: 'new/W1', file: 'new', mutant: 'W1', declare: 'passed', needs: ['new/control'], collapsed: 'none' },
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
  if (arm.reason && !(arm.reason instanceof RegExp ? arm.reason.test(obs.message) : obs.message.includes(arm.reason))) {
    return v('mismatch', `red, but not for the declared reason ${String(arm.reason)}: ${short(obs.message)}`);
  }
  if (arm.collapsed === 'some' && obs.collapsed < 1) return v('not-applied', 'W1 never collapsed the dialog timer, so the page never opened the dialog early');
  if (arm.collapsed === 'none' && obs.collapsed !== 0) return v('mismatch', `W1 collapsed the dialog timer ${obs.collapsed} time(s): the page still asked for the dialog`);
  return v('as-declared', `${obs.status}${arm.mutant ? `, W1 announced ${obs.announced}x, collapsed the dialog timer ${obs.collapsed}x` : ''}`);
}

// ── running ───────────────────────────────────────────────────────────────────────────────────────
const gitShow = (repoDir, sha, file) => execFileSync('git', ['-C', repoDir, 'show', `${sha}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
function runPlaywright({ repoDir, arm, reportFile, extraArgs }) {
  return new Promise((resolve) => {
    const script = arm.mutant ? wrapSnippet(arm.mutant, W1_SNIPPET) : '';
    const child = spawn('npx', ['playwright', 'test', TEST_FILE, '--grep', F16_GREP, '--reporter=json', '--retries=0', ...extraArgs], {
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
      const r = await runPlaywright({ repoDir, arm, reportFile, extraArgs });
      if (!fs.existsSync(reportFile)) throw new Error(`${arm.id}: Playwright wrote no report (exit ${r.code}): ${r.err}`);
      const obs = readF16(JSON.parse(fs.readFileSync(reportFile, 'utf8')));
      observed.set(arm.id, obs);
      const j = judgeArm(arm, obs, observed);
      rows.push({ id: arm.id, file: arm.file, mutant: arm.mutant, declared: arm.declare, verdict: j.verdict, detail: j.detail, observed: { status: obs.status, durationMs: obs.durationMs, announced: obs.announced, collapsed: obs.collapsed }, message: short(obs.message, 1200) });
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
    ...rows.map((r) => `${r.id.padEnd(13)} ${{ 'as-declared': 'as declared', 'not-judged': 'NOT JUDGED ', 'not-applied': 'NOT APPLIED', mismatch: 'MISMATCH    ', skipped: 'SKIPPED     ' }[r.verdict]} declared ${r.declared}; ${r.detail}; ${r.observed.durationMs} ms${r.verdict === 'as-declared' && r.declared === 'red' ? `; reason: ${short(r.message, 220)}` : ''}`),
    `coverage: ${as} of ${rows.length} arms as declared; F16 only, one run per arm (retries 0), the real test file against the deployed page. It shows the dialog is sufficient to make the old F16 fail with the recorded signature and that the new F16 does not use it. It does NOT show that F16 cannot fail for another reason.`,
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
  new vm.Script(wrapSnippet('W1', W1_SNIPPET)).runInContext(ctx);
  const maybeShowSetup = function maybeShowSetup() { if (!localStorage.getItem('field_setup_done')) openSetup(); }; // eslint-disable-line no-undef
  const other = function squigglePrefetchAll() { return 1; };
  const rv = ctx.setTimeout(maybeShowSetup, 2500, 'arg');
  ctx.setTimeout(other, 2500); ctx.setTimeout(maybeShowSetup, 1000); ctx.setTimeout('code', 2500);
  check('W1: the dialog\'s 2500 ms wait becomes 0, extra arguments and the return value pass through', calls[0].d === 0 && calls[0].f === maybeShowSetup && calls[0].rest[0] === 'arg' && rv === 1, JSON.stringify(calls[0].d));
  check('W1: another 2500 ms timer, another delay and a string callback are untouched', calls[1].d === 2500 && calls[2].d === 1000 && calls[3].d === 2500);
  check('W1: prints its collapse line once, only for the dialog\'s timer', logs.filter((l) => l === `${MARK} W1 timer-collapsed`).length === 1 && logs.filter((l) => l === `${MARK} W1 applied`).length === 1, JSON.stringify(logs));
  check('W1: the wrapped script parses and ends with its announcement', () => new vm.Script(wrapSnippet('W1', W1_SNIPPET)) && wrapSnippet('W1', W1_SNIPPET).includes(`${MARK} W1 applied`));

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
