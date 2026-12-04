#!/usr/bin/env node
// Mutation proof for scripts/engine-pageerror-probe.mjs: each edit of the probe must turn exactly the result it should, so a control that cannot fail is found here and not on a runner.
//
//   node outbox/engine-pageerror-probe-mutation-2026-12-04.mjs [--json-out <path>]      (from the repo root; no network: the loopback cases only, in the sandbox's Chromium)
//
// Verified: 2026-12-04, method: this script over a scratch copy of the probe (node_modules symlinked), conditions: ENGINES=chromium and PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). The probe exits 0 and prints VALID when its three controls fire in every engine, and exits 2 and
// prints INVALID with a `DID NOT FIRE` line for each control that did not. Its findings are computed from what the instruments recorded, so a case that really throws must show in them.
//   control  the probe as committed                                   -> exit 0, `controls fired 3 of 3`, VALID.
//   M1 the uncaught-throw control stops throwing                      -> exit 2, `DID NOT FIRE` on the uncaught-throw control only: nothing threw, so neither instrument saw it.
//   M2 the quiet control makes noise (a timer throws)                 -> exit 2, `DID NOT FIRE` on the quiet control only.
//   M3 the page's `unhandledrejection` listener is not registered     -> exit 2, `DID NOT FIRE` on the unhandled-rejection control only: pageerror still sees the rejection, the page does not.
//   M4 the page's `error` listener is not registered                  -> exit 2, `DID NOT FIRE` on the uncaught-throw control only, for the same reason.
//   M5 Playwright's pageerror is not recorded                         -> exit 2, `DID NOT FIRE` on BOTH throw controls (each needs pageerror >= 1), quiet still fires.
//   M6 a HANDLED case rethrows in its catch (a real uncaught error)   -> exit 0 (the controls are untouched) and the finding line of `handled-fetch-no-acao` reads
//                                                                       `pageerror x1; page-visible uncaught x1`: the findings follow what the instruments saw.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const PROBE = fs.readFileSync(path.join(REPO, 'scripts', 'engine-pageerror-probe.mjs'), 'utf8');
const argv = process.argv.slice(2);
const OUT = (() => { const i = argv.indexOf('--json-out'); return i >= 0 ? argv[i + 1] : null; })();

const MUTANTS = [
  { id: 'M1', what: 'the uncaught-throw control stops throwing', edits: [["throw new Error('control-uncaught-throw');", "void 'control-uncaught-throw';"]], exit: 2, fired: { 'uncaught throw': false } },
  { id: 'M2', what: 'the quiet control makes noise', edits: [["'quiet': 'window.__done = true;',", "'quiet': \"window.__done = true; setTimeout(function () { throw new Error('noise'); }, 0);\","]], exit: 2, fired: { 'quiet page': false } },
  { id: 'M3', what: 'the page\'s unhandledrejection listener is not registered', edits: [["addEventListener('unhandledrejection', function (e) {", "addEventListener('unhandledrejection-disabled', function (e) {"]], exit: 2, fired: { 'unhandled rejection': false } },
  { id: 'M4', what: 'the page\'s error listener is not registered', edits: [["addEventListener('error', function (e) {", "addEventListener('error-disabled', function (e) {"]], exit: 2, fired: { 'uncaught throw': false } },
  { id: 'M5', what: 'Playwright\'s pageerror is not recorded', edits: [["page.on('pageerror', (e) => rec.pageerrors.push({", "page.on('pageerror-disabled', (e) => rec.pageerrors.push({"]], exit: 2, fired: { 'uncaught throw': false, 'unhandled rejection': false } },
  { id: 'M6', what: 'a handled case rethrows in its catch', edits: [["try { await fetch('${B}/noacao'); } catch (e) { window.__caught = String(e && e.name); }", "try { await fetch('${B}/noacao'); } catch (e) { window.__caught = String(e && e.name); setTimeout(function () { throw e; }, 0); }"]], exit: 0, fired: {}, finding: ['[chromium] handled-fetch-no-acao:', 'pageerror x1; page-visible uncaught x1'] },
];
const CONTROL_NAMES = ['quiet page', 'uncaught throw', 'unhandled rejection'];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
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

function runProbe(label, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `epp-${label}-`));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.writeFileSync(path.join(dir, 'scripts', 'engine-pageerror-probe.mjs'), text);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  const r = spawnSync(process.execPath, ['scripts/engine-pageerror-probe.mjs'], { cwd: dir, encoding: 'utf8', timeout: 150000, env: { ...process.env, ENGINES: 'chromium', PW_CHROMIUM_EXECUTABLE: process.env.PW_CHROMIUM_EXECUTABLE || '/opt/pw-browsers/chromium' } });
  const out = r.stdout || '';
  const controls = {};
  for (const name of CONTROL_NAMES) {
    const line = out.split('\n').find((l) => l.includes(`[chromium] ${name}`) && /^\s+(fired|DID NOT FIRE)/.test(l));
    controls[name] = line === undefined ? null : !line.includes('DID NOT FIRE');
  }
  return { exit: r.status, out, controls, valid: /\nVALID: every control fired/.test(out), invalid: /INVALID: a control did not fire/.test(out), coverage: (out.match(/coverage: .*/) || [''])[0] };
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(PROBE, m.edits, m.id) }));
const results = [];
let bad = 0;

const control = runProbe('control', PROBE);
const controlOk = control.exit === 0 && control.valid && CONTROL_NAMES.every((n) => control.controls[n] === true) && /controls fired 3 of 3/.test(control.coverage);
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH   '}  the probe as committed: exit ${control.exit}; ${control.coverage}`);
if (!controlOk) bad += 1;
results.push({ id: 'control', ok: controlOk, exit: control.exit, coverage: control.coverage });

for (const { m, text } of built) {
  const r = runProbe(m.id, text);
  const wantFired = Object.fromEntries(CONTROL_NAMES.map((n) => [n, m.fired[n] === undefined ? true : m.fired[n]]));
  const controlsOk = CONTROL_NAMES.every((n) => r.controls[n] === wantFired[n]);
  const verdictOk = m.exit === 2 ? (r.exit === 2 && r.invalid && !r.valid) : (r.exit === 0 && r.valid);
  const findingOk = m.finding ? (() => { const i = r.out.indexOf(m.finding[0]); return i >= 0 && r.out.slice(i, i + 220).includes(m.finding[1]); })() : true;
  const ok = controlsOk && verdictOk && findingOk;
  if (!ok) bad += 1;
  const seen = CONTROL_NAMES.map((n) => `${n}=${r.controls[n] === null ? 'absent' : r.controls[n] ? 'fired' : 'DID NOT FIRE'}`).join('; ');
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}`);
  console.log(`          declared: exit ${m.exit}${m.finding ? `, finding contains "${m.finding[1]}"` : ''}, not fired: [${Object.entries(m.fired).filter(([, v]) => !v).map(([k]) => k).join(', ')}]`);
  console.log(`          observed: exit ${r.exit}; ${seen}${m.finding ? `; finding ${findingOk ? 'present' : 'ABSENT'}` : ''}`);
  results.push({ id: m.id, what: m.what, applied: true, declared: { exit: m.exit, notFired: Object.entries(m.fired).filter(([, v]) => !v).map(([k]) => k), finding: m.finding || null }, observed: { exit: r.exit, controls: r.controls, findingPresent: m.finding ? findingOk : null }, ok });
}

const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'the probe, mutated in a scratch copy, run in sandbox Chromium', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
