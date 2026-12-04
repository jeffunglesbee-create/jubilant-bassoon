#!/usr/bin/env node
// Proof that the engine of outbox/layer3-mutation-2026-12-03.mjs can tell when it is broken (Rule 90, MUTATE-FIRST-A). The harness's self-test is the check; this runs it against
// edited copies of the harness and requires it to fail on exactly the checks declared for each edit.
//
//   node outbox/layer3-mutation-engine-proof-2026-12-04.mjs      (from the repo root; no network, no browser)
//   OUT=<path.json> writes the rows. Exit 0 only if the control is clean and every mutant failed exactly the declared checks.
//
// Each mutant is one anchored edit; each declares the self-test checks (named by a unique substring of the check's name) that must FAIL, and nothing else may. The harness ABORTS (it does
// not report) unless the unedited self-test passes everything, every anchor occurs exactly once, every edit changes the text, and every declared substring names exactly one check.
//
// FIRST RUN (outbox/layer3-mutation-engine-proof-firstrun-2026-12-04.{txt,json}): 16 of 17 as declared; E15 declared 2 failing checks and 3 failed. Investigated, not re-declared on sight:
// the third check is 'a copy whose git add line names other files is reported', which feeds `git add x` against `git add outbox/other.json` and expects ONE problem. With the git add
// line no longer set aside, the two steps also differ, so there are TWO problems and `length === 1` fails. That follows from the mechanism, so the declaration had left out a
// dependency (it was not the code or the check that was wrong); the declared set now names it and the second run is the result.
//
// SECOND RUN (outbox/layer3-mutation-engine-proof-secondrun-2026-12-04.{txt,json}, 23 mutants after six were added for checks the first run never saw failing): 22 of 23 as declared; E19
// ('/' is no longer the copy) declared one failing check and two failed. Investigated: the 'cached after the first read' check counted fetches from zero, and the check before it
// (which reads /, /index.html and /?debug=1) makes two of them under E19, so the counter read 3 where it expected 1. A real coupling between two checks of the self-test, found by
// the mutation; the check now counts from where it starts, and the declaration stays one check.
//
// NOT covered, stated so the gap is not inferred away (Rule 91): runAll (the control, the eleven mutants and the Playwright runs; it needs a runner, and the runner's result is its proof),
// runPlaywright, listen, and the literal text of the mutants' snippets (what each snippet makes the page do is what the runner run shows, not this).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const TARGET = 'outbox/layer3-mutation-2026-12-03.mjs';
const OUT = process.env.OUT || null;
const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };
const src = fs.readFileSync(TARGET, 'utf8');

const selfTest = (file) => {
  const r = spawnSync('node', [file, '--self-test'], { encoding: 'utf8', cwd: process.cwd() });
  const lines = r.stdout.split('\n');
  const tagged = (tag) => lines.filter((l) => l.startsWith(`${tag} `)).map((l) => l.slice(tag.length + 1));
  return { exit: r.status, pass: tagged('PASS'), failRaw: tagged('FAIL'), out: r.stdout + r.stderr };
};
const control = selfTest(TARGET);
if (control.exit !== 0 || control.failRaw.length || control.pass.length < 20) abort(`the unedited self-test is not clean: exit ${control.exit}, ${control.failRaw.length} failed, ${control.pass.length} passed`);
const nameOf = (key) => {
  const hits = control.pass.filter((n) => n.includes(key));
  if (hits.length !== 1) abort(`the key "${key}" names ${hits.length} checks, not one`);
  return hits[0];
};

const MUTANTS = [
  { id: 'E1', what: 'judge: a declared test that is red in the control is no longer blocked', from: 'const blocked = declared.filter((t) => controlRed.has(t));', to: 'const blocked = [];', fails: ['a declared test red in the control is NOT JUDGED'] },
  { id: 'E2', what: 'judge: a skipped test counts as red', from: "observed.get(t) === 'red' && !controlRed.has(t));", to: "(observed.get(t) === 'red' || observed.get(t) === 'skipped') && !controlRed.has(t));", fails: ['SKIPPED caught nothing'] },
  { id: 'E3', what: 'judge: an extra red test is no longer a mismatch', from: 'const same = red.length === declared.length && declared.every((t) => red.includes(t));', to: 'const same = declared.every((t) => red.includes(t));', fails: ['an extra red test is a mismatch'] },
  { id: 'E4', what: 'judge: a test that did not run is no longer a mismatch', from: "  if (missing.length) return { verdict: 'mismatch', detail: `did not run: ${missing.join(' ')}` };\n", to: '', fails: ['a test that did not run is a mismatch'] },
  { id: 'E5', what: 'redTests: does not descend into nested suites', from: '    for (const x of s.suites || []) walk(x);\n', to: '', fails: ['redTests reads specs at every depth'] },
  { id: 'E6', what: "redTests: 'unexpected' reads as passed", from: "unexpected: 'red'", to: "unexpected: 'passed'", fails: ['redTests reads specs at every depth'] },
  { id: 'E7', what: 'redTests: a global error in the report is ignored', from: 'report.errors.length > 0', to: 'report.errors.length > 99', fails: ['redTests refuses a report with a global error'] },
  { id: 'E8', what: 'inject: the applied-exactly-once guard is gone', from: 'if (out.split(marker).length !== 2 || out.length !== html.length + tag.length) throw', to: 'if (false) throw', fails: ['same mutant twice'] },
  { id: 'E9', what: 'inject: a <head> after the first script is accepted', from: '(firstScript >= 0 && head > firstScript) || ', to: '', fails: ['comes after the first script'] },
  { id: 'E10', what: 'inject: a <head> far down the document is accepted', from: 'head > 4000 || ', to: '', fails: ['far down the document'] },
  { id: 'E11', what: 'server: /__mutant/503 answers 200', from: "return send(503, 'text/plain', 'mutant 503');", to: "return send(200, 'text/plain', 'mutant 503');", fails: ['/__mutant/404 answers 404 and /__mutant/503 answers 503'] },
  { id: 'E12', what: 'server: a POST is accepted', from: "    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'mutation copy: GET only');\n", to: '', fails: ['a POST is refused'] },
  { id: 'E13', what: "server: the deployed origin's answer is not cached", from: 'if (!cache.has(key)) cache.set(key, await fetchLive(key));', to: 'cache.set(key, await fetchLive(key));', fails: ['cached after the first read'] },
  { id: 'E14', what: 'server: an unreachable deployed origin answers 200', from: "return send(502, 'text/plain', ", to: "return send(200, 'text/plain', ", fails: ['an unreachable deployed origin is a 502'] },
  { id: 'E15', what: "commitStepDrift: the git add line is not set aside before comparing", from: "const norm = (t) => t.split('\\n').filter((l) => !/^\\s*git add /.test(l)).join('\\n');", to: 'const norm = (t) => t;', fails: ['the commit step is the proven one with its own git add line', 'an identical step with the right git add line is clean', 'whose git add line names other files is reported'] },
  { id: 'E16', what: 'commitStepDrift: a differing step is no longer reported', from: "if (norm(proven) !== norm(copy)) problems.push('the commit step differs from the proven one beyond its git add line');", to: '', fails: ['a copy that differs from the proven step is reported'] },
  { id: 'E17', what: "commitStepDrift: the git add line's file names are no longer checked", from: "else if (!/outbox\\/layer3-mutation-result-\\*\\.json/.test(addLines[0]) || !/outbox\\/layer3-mutation-result-\\*\\.txt/.test(addLines[0])) problems.push(", to: 'else if (false) problems.push(', fails: ['whose git add line names other files is reported'] },
  { id: 'E18', what: 'judge: nothing is ever as declared', from: "verdict: same ? 'as-declared' : 'mismatch'", to: "verdict: 'mismatch'", fails: ['exactly the declared tests red is as-declared', 'the no-op mutant (declared nothing) with nothing red is as-declared', 'is not counted against a mutant that does not target it'] },
  { id: 'E19', what: 'server: / is no longer the copy', from: "if (url.pathname === '/' || url.pathname === '/index.html') return send(", to: "if (url.pathname === '/index.html') return send(", fails: ['/ and /index.html and /?debug=1 serve the copy'] },
  { id: 'E20', what: "server: the deployed origin's status is not passed through", from: 'return send(r.status, r.type, r.body);', to: 'return send(200, r.type, r.body);', fails: ["the deployed origin's 404 is passed through"] },
  { id: 'E21', what: 'inject: the script goes at the start of <head>, not after the tag', from: "const at = head + '<head>'.length;", to: 'const at = head;', fails: ['puts the script right after <head> and nothing else changes'] },
  { id: 'E22', what: 'inject: a page with no <head> is accepted', from: "if (head < 0) throw new Error('no <head> in the page');", to: '', fails: ['refuses a page with no <head>'] },
  { id: 'E23', what: 'judge: the same number of red tests is enough (the set is not compared)', from: 'const same = red.length === declared.length && declared.every((t) => red.includes(t));', to: 'const same = red.length === declared.length;', fails: ['a different test red instead of the declared one is a mismatch'] },
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'l3-engine-'));
const rows = [];
let ok = true;
for (const m of MUTANTS) {
  const n = src.split(m.from).length - 1;
  if (n !== 1) abort(`${m.id}: the anchor occurs ${n} times, not once`);
  const text = src.replace(m.from, () => m.to);
  if (text === src) abort(`${m.id}: the edit changed nothing`);
  const declared = m.fails.map(nameOf).sort();
  const f = path.join(tmp, `${m.id}.mjs`);
  fs.writeFileSync(f, text);
  const r = selfTest(f);
  // a failing check prints `FAIL <name>` or `FAIL <name>: <detail>`; the control's names are exact, so a name is the control name the line starts with
  const observed = [...new Set(r.failRaw.map((l) => control.pass.find((n) => l === n || l.startsWith(`${n}: `)) || `UNMATCHED ${l}`))].sort();
  const asDeclared = JSON.stringify(observed) === JSON.stringify(declared);
  if (!asDeclared) ok = false;
  rows.push({ id: m.id, what: m.what, declared, observed, exit: r.exit, asDeclared });
}
fs.rmSync(tmp, { recursive: true, force: true });

const lines = [`control: the unedited self-test passes ${control.pass.length} of ${control.pass.length} checks`];
for (const r of rows) lines.push(`${r.id.padEnd(3)} ${r.asDeclared ? 'as declared' : 'MISMATCH   '} ${r.what}; failed ${r.observed.length} check(s): ${r.observed.map((x) => `"${x.slice(0, 60)}"`).join(', ') || 'none'}${r.asDeclared ? '' : ` (declared ${r.declared.length}: ${r.declared.map((x) => `"${x.slice(0, 60)}"`).join(', ')})`}`);
const killed = new Set(rows.filter((r) => r.asDeclared).flatMap((r) => r.observed));
lines.push(`coverage: ${rows.filter((r) => r.asDeclared).length} of ${rows.length} engine mutants failed exactly the declared checks; ${killed.size} of ${control.pass.length} self-test checks were seen failing at least once`);
console.log(lines.join('\n'));
const never = control.pass.filter((n) => !killed.has(n));
console.log(`checks never seen failing (they guard shape or declarations, not an engine function this proof edits): ${never.length ? never.map((x) => `"${x.slice(0, 70)}"`).join(', ') : 'none'}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ target: TARGET, control: { passed: control.pass.length }, rows, neverSeenFailing: never, coverage: lines[lines.length - 1] }, null, 2));
process.exit(ok ? 0 : 1);
