#!/usr/bin/env node
// Layer 3 mutation harness (Rule 90, MUTATE-FIRST-A): each Layer 3 assertion changed by docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md (F02 and F03 and F10's attribution of non-2xx
// responses, F04, F05, F06, F14) is run against a COPY of the deployed page with ONE edit in it, and must go red on exactly the edit that breaks what it asserts. A check that has only
// ever passed has proven nothing.
//
//   node outbox/layer3-mutation-2026-12-03.mjs --self-test                         no network, no browser (the engine: report reading, injection, judging, server, workflow copy)
//   node outbox/layer3-mutation-2026-12-03.mjs --run [--json-out f] [--txt-out f]  needs the network and Chromium: a RUNNER (layer3-mutation.yml). A sandbox cannot reach the page.
//
// HOW. field_browser.test.js reads LAYER3_URL (unset in CI, where the suite tests the deployed URL). This harness fetches the deployed index.html once, serves it from loopback with one
// <script> injected right after <head> (everything else the page asks of its own origin, sw.js and the like, is passed through from the deployed origin), and runs the SAME test file with
// LAYER3_URL pointing at the copy: `playwright test field_browser.test.js --grep <the seven tests> --retries=0`, so a red test is reported on its first attempt and none is hidden as flaky.
// First a CONTROL (no edit) and a NOOP mutant (an injected script that does nothing, which proves the injection path alone turns nothing red).
//
// DECLARED BEFORE THE FIRST RUN (from what each assertion reads, not from output; a mismatch is investigated, never re-declared, and the first run's files are kept). A mutant's `red` is
// the EXACT set of the seven tests that must be red; skipped is NOT red (a test that skipped caught nothing). A test that is red in the control cannot be judged: its mutants are
// reported NOT JUDGED and the run fails, with the control's red tests named.
//
// Every injected script is classic JavaScript that runs before the page's module script. NOT covered, stated so the gap is not inferred away (Rule 91): these are edits to the page's
// BEHAVIOUR as a test sees it (a request, a console line, an error record, what is drawn in #field-arb and in the chips), not edits to field.js's source, so they show that each assertion
// goes red when its subject is wrong, not that a particular line of field.js produces it; F14 and F05 are data-dependent (no card, no verdict: a skip), and F14's mutants fabricate the
// row they assert on.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

export const LIVE_ORIGIN = 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
export const TESTS = ['F02', 'F03', 'F04', 'F05', 'F06', 'F10', 'F14'];
const TEST_FILE = 'field_browser.test.js';

// ── the mutants (declared) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const arb = (inner) => `setInterval(function(){var e=document.getElementById('field-arb');if(e){e.style.display='block';e.innerHTML='${inner}';}},50);`;
const pushError = (fn) => `setTimeout(function(){(window._fieldErrors=window._fieldErrors||[]).push({fn:'${fn}',msg:'mutant'});},2000);`;
const GOOD_BAR = '<div class="arb-header">Watch Free Tonight</div><div class="arb-row">r</div>';
export const MUTANTS = [
  { id: 'N0', what: 'an injected script that does nothing (the injection path alone)', snippet: 'void 0;', red: [] },
  { id: 'A', what: 'F02: a request to a host that does not resolve (requestfailed)', snippet: "fetch('https://mutant-nxdomain.invalid/x').catch(function(){});", red: ['F02'] },
  { id: 'B', what: 'F02, F03, F10: a request the copy\'s own server answers 503 (a 5xx no KNOWN_RESPONSES entry accounts for)', snippet: "fetch('/__mutant/503').catch(function(){});", red: ['F02', 'F03', 'F10'] },
  { id: 'C', what: 'F03, F10: a request answered 404 that no KNOWN_RESPONSES entry accounts for (F02 counts only 5xx and failures)', snippet: "fetch('/__mutant/404').catch(function(){});", red: ['F03', 'F10'] },
  { id: 'D', what: 'F03, F10: a console error no EXPECTED_CONSOLE_PATTERNS entry matches', snippet: "console.error('MUTANT unexpected console error');", red: ['F03', 'F10'] },
  { id: 'E', what: 'F04: one entry in window._fieldErrors', snippet: pushError('mutant'), red: ['F04'] },
  { id: 'F', what: 'F04, F06: an arbitrage entry in window._fieldErrors', snippet: pushError('renderArbitrageBar'), red: ['F04', 'F06'] },
  { id: 'G', what: 'F06: #field-arb shown with a row and no header', snippet: arb('<div class="arb-row">x</div>'), red: ['F06'] },
  { id: 'H', what: 'F06: #field-arb shown with its header and no row', snippet: arb('<div class="arb-header">Watch Free Tonight</div>'), red: ['F06'] },
  { id: 'I', what: 'F05: every broadcast chip says nothing', snippet: "new MutationObserver(function(){document.querySelectorAll('.stream-chip').forEach(function(c){if(c.textContent)c.textContent='';});}).observe(document,{subtree:true,childList:true,characterData:true});", red: ['F05'] },
  { id: 'J', what: 'F14: the free row counts 0 games (the bar is otherwise well formed, so F06 stays green)', snippet: arb(`${GOOD_BAR}<div class="arb-free"><strong>0 games FREE tonight</strong></div>`), red: ['F14'] },
  { id: 'K', what: 'F14: the free row does not read "N games FREE tonight"', snippet: arb(`${GOOD_BAR}<div class="arb-free"><strong>many games FREE tonight</strong></div>`), red: ['F14'] },
];

// ── report reading ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Playwright's JSON report (v1.61.1, measured 2026-12-04): suites nest (a describe inside a describe is a suite inside a suite); a spec's tests[0].status is expected | unexpected | flaky | skipped.
const STATUS = { expected: 'passed', unexpected: 'red', skipped: 'skipped', flaky: 'flaky' };
export function redTests(report) {
  if (report.errors && report.errors.length > 0) throw new Error(`the report carries ${report.errors.length} global error(s): ${String(report.errors[0].message || '').split('\n')[0]}`);
  const out = new Map();
  const walk = (s) => {
    for (const spec of s.specs || []) {
      const m = /^([FS]\d\d\w?)\b/.exec(spec.title);
      const t = spec.tests && spec.tests[0];
      if (m && t) out.set(m[1], STATUS[t.status] || `unknown:${t.status}`);
    }
    for (const x of s.suites || []) walk(x);
  };
  for (const s of report.suites || []) walk(s);
  return out;
}

// ── why a test is red (added 2026-12-04, after the first run) ──────────────────────────────────────────────────────────────────────────────────────
// The first run (run 47284449997, outbox/layer3-mutation-result-2026-12-04-47284449997-1.{txt,json}) found the control red on F02 F04 F10 and could say only WHICH tests: this file kept
// statuses and no message, and the job log cannot be fetched from the sandbox. A reading that cannot say why is not yet an investigation (Rule 77), so each red test's first error
// message is kept: the custom `expect` message is the first line of Playwright's `error.message` (F02's carries the failing URLs, F04's the _fieldErrors entries, F10's the console
// errors), with terminal colour codes in it even when no terminal is attached (measured 2026-12-04, v1.61.1). This changes what is REPORTED; what is JUDGED is unchanged.
const ANSI = /\u001b\[[0-9;]*m/g;
export const REASON_MAX = 1200;
export const NO_REASON = '(the report carries no error message for this test)';
export function reasonOf(t) {
  const msg = t.results?.[0]?.error?.message;
  const one = typeof msg === 'string' ? msg.replace(ANSI, '').split('\n').map((s) => s.trim()).filter(Boolean).join(' | ') : '';
  if (!one) return NO_REASON;
  return one.length > REASON_MAX ? `${one.slice(0, REASON_MAX)}…` : one;
}
// Only a test the report calls `unexpected` (red) has one: passed, skipped and flaky are not red. An explicit stack, not redTests's recursion, so the two stay independently provable.
export function redReasons(report) {
  const out = new Map();
  const stack = [...(report.suites || [])];
  while (stack.length) {
    const s = stack.pop();
    for (const spec of s.specs || []) {
      const m = /^([FS]\d\d\w?)\b/.exec(spec.title);
      const t = spec.tests && spec.tests[0];
      if (m && t && t.status === 'unexpected') out.set(m[1], reasonOf(t));
    }
    stack.push(...(s.suites || []));
  }
  return out;
}
export function readReport(report) {
  return { observed: redTests(report), reasons: redReasons(report) };
}
// Red, not declared for this mutant, and not red in the control either: the tests a MISMATCH row is about.
export function strayReds(declared, observed, controlRed) {
  return TESTS.filter((t) => !declared.includes(t) && !controlRed.has(t) && observed.get(t) === 'red');
}
// One line per test that is red in the control, in TESTS order. A red test with no reason is an error, not an empty line: readReport guarantees one.
export function reasonLines(controlRed, reasons) {
  return TESTS.filter((t) => controlRed.has(t)).map((t) => {
    if (!reasons.has(t)) throw new Error(`${t} is red in the control and the report gave no reason`);
    return `control ${t} red: ${reasons.get(t)}`;
  });
}

// ── injection ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export function inject(html, snippet, id) {
  const head = html.indexOf('<head>');
  const firstScript = html.indexOf('<script');
  const body = html.indexOf('<body');
  if (head < 0) throw new Error('no <head> in the page');
  if (head > 4000 || (firstScript >= 0 && head > firstScript) || (body >= 0 && head > body)) throw new Error(`the first <head> is not the document's head (offset ${head})`);
  const marker = `/*mutant:${id}*/`;
  const tag = `<script>${marker}${snippet}</script>`;
  const at = head + '<head>'.length;
  const out = html.slice(0, at) + tag + html.slice(at);
  if (out.split(marker).length !== 2 || out.length !== html.length + tag.length) throw new Error(`the injection of ${id} was not applied exactly once`);
  return out;
}

// ── judging ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// observed: Map id -> status for the tests that ran. declared: the ids that must be red. controlRed: the ids red with no edit.
export function judgeMutant(declared, observed, controlRed) {
  const missing = TESTS.filter((t) => !observed.has(t));
  if (missing.length) return { verdict: 'mismatch', detail: `did not run: ${missing.join(' ')}` };
  const blocked = declared.filter((t) => controlRed.has(t));
  if (blocked.length) return { verdict: 'not-judged', detail: `red in the control, so a mutant cannot show it catches anything: ${blocked.join(' ')}` };
  const red = TESTS.filter((t) => observed.get(t) === 'red' && !controlRed.has(t));
  const same = red.length === declared.length && declared.every((t) => red.includes(t));
  return { verdict: same ? 'as-declared' : 'mismatch', detail: `red ${red.join(' ') || 'none'} (declared ${declared.join(' ') || 'none'})` };
}

// ── the copy's server ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// fetchLive(pathAndQuery) -> { status, type, body: Buffer }: the deployed origin's answer for everything but the page itself.
export function makeServer(getHtml, fetchLive) {
  const cache = new Map();
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const send = (status, type, body) => { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'mutation copy: GET only');
    if (url.pathname === '/__mutant/404') return send(404, 'text/plain', 'mutant 404');
    if (url.pathname === '/__mutant/503') return send(503, 'text/plain', 'mutant 503');
    if (url.pathname === '/' || url.pathname === '/index.html') return send(200, 'text/html; charset=utf-8', getHtml());
    try {
      const key = url.pathname + url.search;
      if (!cache.has(key)) cache.set(key, await fetchLive(key));
      const r = cache.get(key);
      return send(r.status, r.type, r.body);
    } catch (e) {
      return send(502, 'text/plain', `mutation copy: the deployed origin could not be read: ${String(e && e.message || e).slice(0, 120)}`);
    }
  });
}
const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

// ── workflow copy fidelity ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// layer3-mutation.yml's "Commit results" step is a copy of layer-suites-probe.yml's, whose behaviour is proven by outbox/layer-suites-probe-commit-step-proof-2026-12-04.mjs. A copy is
// only as proven as it is identical, so the self-test compares the two texts with the `git add` line (the only line that names this workflow's own files) set aside.
const stepText = (yaml, name) => {
  const lines = yaml.split('\n');
  const heads = lines.map((l, i) => (l === `      - name: ${name}` ? i : -1)).filter((i) => i >= 0);
  if (heads.length !== 1) throw new Error(`the step "${name}" occurs ${heads.length} times, not once`);
  const body = [];
  for (let i = heads[0] + 1; i < lines.length && !lines[i].startsWith('      - '); i += 1) body.push(lines[i]);
  return body.join('\n').replace(/\n+$/, '');
};
export function commitStepDrift(proven, copy) {
  const norm = (t) => t.split('\n').filter((l) => !/^\s*git add /.test(l)).join('\n');
  const addLines = copy.split('\n').filter((l) => /^\s*git add /.test(l));
  const problems = [];
  if (norm(proven) !== norm(copy)) problems.push('the commit step differs from the proven one beyond its git add line');
  if (addLines.length !== 1) problems.push(`the copy has ${addLines.length} git add lines, not one`);
  else if (!/outbox\/layer3-mutation-result-\*\.json/.test(addLines[0]) || !/outbox\/layer3-mutation-result-\*\.txt/.test(addLines[0])) problems.push('its git add line does not name this workflow\'s two result files');
  return problems;
}

// ── running ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function runPlaywright(layer3Url, reportFile) {
  return new Promise((resolve) => {
    const grep = `(${TESTS.join('|')}) — `;
    const child = spawn('npx', ['playwright', 'test', TEST_FILE, '--grep', grep, '--reporter=json', '--retries=0'], {
      env: { ...process.env, LAYER3_URL: layer3Url, PLAYWRIGHT_JSON_OUTPUT_NAME: reportFile }, stdio: ['ignore', 'ignore', 'pipe'],
    });
    let err = '';
    child.stderr.on('data', (d) => { err += String(d); });
    child.on('close', (code) => resolve({ code, err: err.slice(0, 400) }));
  });
}

async function runAll({ jsonOut, txtOut }) {
  const res = await fetch(`${LIVE_ORIGIN}/`);
  const html = await res.text();
  if (res.status !== 200 || html.length < 1_000_000 || !html.includes('_fieldDataReady')) throw new Error(`the deployed page is not the app (status ${res.status}, ${html.length} bytes)`);
  const sha = crypto.createHash('sha256').update(html).digest('hex').slice(0, 16);
  let current = html;
  const server = makeServer(() => current, async (p) => {
    const r = await fetch(LIVE_ORIGIN + p);
    return { status: r.status, type: r.headers.get('content-type') || 'application/octet-stream', body: Buffer.from(await r.arrayBuffer()) };
  });
  const port = await listen(server);
  const url = `http://127.0.0.1:${port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l3-mut-'));
  const lines = [`page: ${LIVE_ORIGIN}/ ${html.length} bytes sha256 ${sha}; the copy is served from ${url}; tests under mutation: ${TESTS.join(' ')} (${TESTS.length}); ${MUTANTS.length} mutants and a control, one Playwright run each, retries 0`];
  const rows = [];

  const once = async (id, snippet) => {
    current = snippet === null ? html : inject(html, snippet, id);
    const reportFile = path.join(dir, `${id}.json`);
    const r = await runPlaywright(url, reportFile);
    if (!fs.existsSync(reportFile)) throw new Error(`${id}: Playwright wrote no report (exit ${r.code}): ${r.err}`);
    return { ...readReport(JSON.parse(fs.readFileSync(reportFile, 'utf8'))), exit: r.code };
  };
  const show = (m) => TESTS.map((t) => `${t} ${m.get(t)}`).join(', ');

  const control = await once('control', null);
  const controlRed = new Set(TESTS.filter((t) => control.observed.get(t) === 'red'));
  lines.push(`control: ${show(control.observed)}`);
  lines.push(...reasonLines(controlRed, control.reasons));
  rows.push({ id: 'control', statuses: Object.fromEntries(control.observed), reasons: Object.fromEntries(control.reasons), exit: control.exit });

  for (const m of MUTANTS) {
    const r = await once(m.id, m.snippet);
    const j = judgeMutant(m.red, r.observed, controlRed);
    rows.push({ id: m.id, what: m.what, declared: m.red, verdict: j.verdict, detail: j.detail, statuses: Object.fromEntries(r.observed), reasons: Object.fromEntries(r.reasons), exit: r.exit });
    lines.push(`${m.id.padEnd(3)} ${j.verdict === 'as-declared' ? 'as declared' : j.verdict === 'not-judged' ? 'NOT JUDGED ' : 'MISMATCH    '} ${m.what}; ${j.detail}; ${show(r.observed)}`);
    for (const t of strayReds(m.red, r.observed, controlRed)) lines.push(`      ${m.id} ${t} red, not declared: ${r.reasons.get(t)}`);
  }
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });

  const mut = rows.filter((r) => r.id !== 'control');
  const as = mut.filter((r) => r.verdict === 'as-declared').length;
  const notJudged = mut.filter((r) => r.verdict === 'not-judged').length;
  const everyRed = TESTS.map((t) => [t, mut.some((r) => r.verdict === 'as-declared' && r.declared.includes(t))]);
  const skipped = TESTS.filter((t) => control.observed.get(t) === 'skipped');
  lines.push(`coverage: ${as} of ${mut.length} mutants as declared (${notJudged} not judged); control red: ${[...controlRed].join(' ') || 'none'}; control skipped: ${skipped.join(' ') || 'none'}; tests shown red by at least one as-declared mutant: ${everyRed.filter(([, v]) => v).map(([t]) => t).join(' ') || 'none'} of ${TESTS.join(' ')}`);
  const ok = as === mut.length && notJudged === 0 && everyRed.every(([, v]) => v);
  console.log(lines.join('\n'));
  if (txtOut) fs.writeFileSync(txtOut, `${lines.join('\n')}\n`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ page: { origin: LIVE_ORIGIN, bytes: html.length, sha256_16: sha }, tests: TESTS, rows, coverage: lines[lines.length - 1], ok }, null, 2));
  return ok;
}

// ── self-test ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function selfTest() {
  let failed = 0;
  const check = (name, cond, detail = '') => { if (!cond) failed += 1; console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond || !detail ? '' : `: ${detail}`}`); };
  const spec = (title, status) => ({ title, tests: [{ status }] });

  // report reading: nested suites, every status, an id the harness does not use
  const report = { errors: [], suites: [{ title: 'f', specs: [], suites: [{ title: 'Structural', specs: [spec('F02 — a', 'expected'), spec('F03 — b', 'unexpected')], suites: [{ title: 'deep', specs: [spec('F05 — c', 'skipped'), spec('F14 — d', 'flaky')], suites: [] }] }] }] };
  const m = redTests(report);
  check('redTests reads specs at every depth', m.get('F02') === 'passed' && m.get('F03') === 'red' && m.get('F05') === 'skipped' && m.get('F14') === 'flaky' && m.size === 4, JSON.stringify([...m]));
  let threw = false; try { redTests({ errors: [{ message: 'boom' }], suites: [] }); } catch { threw = true; }
  check('redTests refuses a report with a global error', threw);

  // injection
  const page = '<!doctype html><html><head><meta charset="utf-8"><title>x</title></head><body><script>var a=1;</script></body></html>';
  const inj = inject(page, 'void 0;', 'T1');
  check('inject puts the script right after <head> and nothing else changes', inj.startsWith('<!doctype html><html><head><script>/*mutant:T1*/void 0;</script><meta') && inj.replace('<script>/*mutant:T1*/void 0;</script>', '') === page);
  const refuses = (h) => { try { inject(h, 'x', 'T2'); return false; } catch { return true; } };
  check('inject refuses a page with no <head>', refuses('<html><body></body></html>'));
  check('inject refuses a <head> that comes after the first script', refuses('<html><script>var s="<head>"</script><head></head></html>'));
  check('inject refuses a <head> far down the document', refuses(`<html>${' '.repeat(5000)}<head></head></html>`));
  const once = inject(page, 'void 0;', 'T3');
  check('inject refuses to apply the same mutant twice (its marker would be found twice)', (() => { try { inject(once, 'void 0;', 'T3'); return false; } catch { return true; } })());

  // judging: every verdict, each constructed
  const all = (over) => { const o = new Map(TESTS.map((t) => [t, 'passed'])); for (const [k, v] of Object.entries(over)) o.set(k, v); return o; };
  const none = new Set();
  check('judge: exactly the declared tests red is as-declared', judgeMutant(['F02', 'F03'], all({ F02: 'red', F03: 'red' }), none).verdict === 'as-declared');
  check('judge: an extra red test is a mismatch', judgeMutant(['F02'], all({ F02: 'red', F03: 'red' }), none).verdict === 'mismatch');
  check('judge: a declared test that stayed green is a mismatch', judgeMutant(['F02', 'F03'], all({ F02: 'red' }), none).verdict === 'mismatch');
  check('judge: a declared test that SKIPPED caught nothing (mismatch)', judgeMutant(['F14'], all({ F14: 'skipped' }), none).verdict === 'mismatch');
  check('judge: the no-op mutant (declared nothing) with nothing red is as-declared', judgeMutant([], all({}), none).verdict === 'as-declared');
  check('judge: a declared test red in the control is NOT JUDGED', judgeMutant(['F02'], all({ F02: 'red' }), new Set(['F02'])).verdict === 'not-judged');
  check('judge: a test red in the control is not counted against a mutant that does not target it', judgeMutant(['F03'], all({ F02: 'red', F03: 'red' }), new Set(['F02'])).verdict === 'as-declared');
  check('judge: a different test red instead of the declared one is a mismatch (same count, different set)', judgeMutant(['F02'], all({ F03: 'red' }), none).verdict === 'mismatch');
  const partial = all({}); partial.delete('F10');
  check('judge: a test that did not run is a mismatch', judgeMutant([], partial, none).verdict === 'mismatch');

  // why a test is red (added 2026-12-04): the first run's control was red and the harness could say only which tests
  const failing = (message) => ({ status: 'unexpected', results: [{ status: 'failed', error: { message } }] });
  const rspec = (title, t) => ({ title, tests: [t] });
  check('reason: ANSI colour codes are stripped', !/\u001b/.test(reasonOf(failing('Error: \u001b[2mexpect(\u001b[22m\u001b[31mreceived\u001b[39m)'))) && reasonOf(failing('Error: \u001b[31mx\u001b[39m')) === 'Error: x');
  check('reason: lines are joined with " | " and blank lines dropped', reasonOf(failing('a\n\n  b  \n\nc')) === 'a | b | c', reasonOf(failing('a\n\n  b  \n\nc')));
  const long = reasonOf(failing('x'.repeat(REASON_MAX + 500)));
  check('reason: a long message is cut at REASON_MAX and says so', long.length === REASON_MAX + 1 && long.endsWith('…') && long.startsWith('x'.repeat(REASON_MAX)), `length ${long.length}`);
  check('reason: a red test whose report carries no error message says so, never an empty reason', reasonOf({ status: 'unexpected', results: [] }) === NO_REASON && reasonOf(failing('')) === NO_REASON && reasonOf({ status: 'unexpected' }) === NO_REASON);
  const rep2 = { errors: [], suites: [{ title: 'f', specs: [rspec('F02 — a', failing('boom 2')), rspec('F04 — b', { status: 'expected', results: [{ status: 'passed' }] })], suites: [{ title: 'deep', specs: [rspec('F06 — c', failing('boom 6')), rspec('F05 — d', { status: 'skipped', results: [{ status: 'skipped' }] }), rspec('F14 — e', { status: 'flaky', results: [{ status: 'failed', error: { message: 'flake' } }, { status: 'passed' }] })], suites: [] }] }] };
  const rr = redReasons(rep2);
  check('reasons: only red tests have one, at every depth', rr.size === 2 && rr.get('F02') === 'boom 2' && rr.get('F06') === 'boom 6', JSON.stringify([...rr]));
  const stray = strayReds(['F04'], all({ F02: 'red', F03: 'red', F04: 'red' }), new Set(['F02']));
  check('stray: red, not declared and not red in the control', stray.length === 1 && stray[0] === 'F03', JSON.stringify(stray));
  const rmap = new Map([['F10', 'r10'], ['F02', 'r2'], ['F04', 'r4']]);
  const rl = reasonLines(new Set(['F10', 'F02']), rmap);
  let rlThrew = false; try { reasonLines(new Set(['F03']), rmap); } catch { rlThrew = true; }
  check('control lines: one per red control test in TESTS order, and a red test with no reason is an error', rl.length === 2 && rl[0] === 'control F02 red: r2' && rl[1] === 'control F10 red: r10' && rlThrew, JSON.stringify(rl));
  const rd = readReport(rep2);
  check('readReport: every red test has a reason (statuses and reasons agree)', [...rd.observed].filter(([, s]) => s === 'red').every(([id]) => rd.reasons.has(id)) && rd.observed.get('F02') === 'red' && rd.reasons.get('F02') === 'boom 2');

  // the copy's server, with the deployed origin stubbed
  let fetched = 0;
  const server = makeServer(() => '<html>COPY</html>', async (p) => { fetched += 1; return { status: p === '/gone.js' ? 404 : 200, type: 'application/javascript', body: Buffer.from(`live:${p}`) }; });
  const port = await listen(server);
  const get = async (p, method = 'GET') => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method }); return { status: r.status, text: await r.text() }; };
  check('server: / and /index.html and /?debug=1 serve the copy', (await get('/')).text === '<html>COPY</html>' && (await get('/index.html')).text === '<html>COPY</html>' && (await get('/?debug=1')).text === '<html>COPY</html>');
  check('server: /__mutant/404 answers 404 and /__mutant/503 answers 503', (await get('/__mutant/404')).status === 404 && (await get('/__mutant/503')).status === 503);
  const fetchedBefore = fetched; // counted from here, not from zero: the check above reads / and /index.html, and an edit that breaks THAT one must not also fail this one
  const sw1 = await get('/sw.js'); const sw2 = await get('/sw.js');
  check('server: everything else is the deployed origin\'s answer, cached after the first read', sw1.text === 'live:/sw.js' && sw2.text === 'live:/sw.js' && fetched - fetchedBefore === 1, `fetched ${fetched - fetchedBefore}`);
  check('server: the deployed origin\'s 404 is passed through', (await get('/gone.js')).status === 404);
  check('server: a POST is refused', (await get('/', 'POST')).status === 405);
  server.close();
  const down = makeServer(() => '', async () => { throw new Error('unreachable'); });
  const p2 = await listen(down);
  const r2 = await fetch(`http://127.0.0.1:${p2}/x.js`);
  check('server: an unreachable deployed origin is a 502, not a hang or a 200', r2.status === 502);
  down.close();

  // the mutants' own shape
  check('mutants: ids are unique and every declared red test is one of the seven', new Set(MUTANTS.map((x) => x.id)).size === MUTANTS.length && MUTANTS.every((x) => x.red.every((t) => TESTS.includes(t))));
  check('mutants: every one of the seven tests is declared red by at least one mutant', TESTS.every((t) => MUTANTS.some((x) => x.red.includes(t))));
  check('mutants: every snippet injects (applied exactly once)', MUTANTS.every((x) => { try { inject(page, x.snippet, x.id); return true; } catch { return false; } }));

  // workflow copy fidelity (only where both workflow files exist: the self-test also runs from a tree without the new one)
  const provenFile = '.github/workflows/layer-suites-probe.yml';
  const copyFile = '.github/workflows/layer3-mutation.yml';
  if (fs.existsSync(provenFile) && fs.existsSync(copyFile)) {
    const problems = commitStepDrift(stepText(fs.readFileSync(provenFile, 'utf8'), 'Commit results'), stepText(fs.readFileSync(copyFile, 'utf8'), 'Commit results'));
    check('workflow: the commit step is the proven one with its own git add line', problems.length === 0, problems.join('; '));
  }
  const drift = commitStepDrift('a\ngit add x\nb', 'a\ngit add outbox/layer3-mutation-result-*.json outbox/layer3-mutation-result-*.txt\nc');
  check('workflow: a copy that differs from the proven step is reported', drift.length === 1 && /differs/.test(drift[0]), JSON.stringify(drift));
  check('workflow: a copy whose git add line names other files is reported', commitStepDrift('a\ngit add x\nb', 'a\ngit add outbox/other.json\nb').length === 1);
  check('workflow: an identical step with the right git add line is clean', commitStepDrift('a\ngit add x\nb', 'a\ngit add outbox/layer3-mutation-result-*.json outbox/layer3-mutation-result-*.txt\nb').length === 0);

  console.log(`${failed === 0 ? 'self-test: all checks passed' : `self-test: ${failed} check(s) FAILED`}`);
  return failed === 0;
}

// ── entry ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
  if (argv.includes('--self-test')) process.exit((await selfTest()) ? 0 : 1);
  if (argv.includes('--run')) process.exit((await runAll({ jsonOut: arg('--json-out'), txtOut: arg('--txt-out') })) ? 0 : 1);
  console.error('usage: layer3-mutation-2026-12-03.mjs --self-test | --run [--json-out file] [--txt-out file]');
  process.exit(64);
}
