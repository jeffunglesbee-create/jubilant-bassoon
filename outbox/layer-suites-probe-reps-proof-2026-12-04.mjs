#!/usr/bin/env node
// Proof for the `reps` dispatch input of .github/workflows/layer-suites-probe.yml, probe C step (Rule 90, MUTATE-FIRST-A).
//
//   node outbox/layer-suites-probe-reps-proof-2026-12-04.mjs      (from the repo root; needs bash, no network, no browser)
//   OUT=<path.json> writes the rows. Exit 0 only if every run behaved exactly as declared.
//
// WHY. docs/CC-CMD-2026-12-04-relayfetch-cache-key.md DC3 asks for F02 five times on a runner; probe C ran a fixed 3. The step now takes `reps` from the dispatch, and a bad value
// must stop the step BEFORE the probe runs (the script does Number(value): "abc" would give NaN, and `rep <= NaN` is false, so the probe would run zero loads and write a result).
//
// This RUNS THE REAL STEP TEXT, extracted from the workflow file, under bash with a stub `node` that records its arguments, so nothing here is a copy of the step.
// Scenarios (declared from the mechanism, BEFORE any run; REPS is the value the expression `inputs.reps || '3'` hands the shell):
//   (node is called as `node scripts/layer3-live-probe.mjs --probe attribution --reps <REPS> --json-out outbox/layer3-attribution-probe-<STAMP>.json`; the stub records everything after `node`.
//    The first run of this harness declared the arguments WITHOUT the script path and the control aborted on S1, S2 and S8: a declaration error, the step was right.)
//   S1 REPS=3            -> exit 0, node called once with `--reps 3`
//   S2 REPS=5            -> exit 0, node called once with `--reps 5`
//   S3 REPS=             -> exit 2, node NOT called, the FAIL line says got ''
//   S4 REPS=abc          -> exit 2, node NOT called
//   S5 REPS=5; touch pwned -> exit 2, node NOT called, no file `pwned`
//   S6 REPS=0            -> exit 2, node NOT called
//   S7 REPS=" 5"         -> exit 2, node NOT called
//   S8 REPS=05           -> exit 0, node called once with `--reps 05` (digits only; the probe applies Number(), which reads 5)
// Mutants are single anchored edits of the step text; the scenarios each must break are declared next to it and compared EXACTLY. The harness ABORTS (does not report) unless every
// anchor occurs exactly once, the edit changed the text, and S1 behaves as declared on the unedited text.
//
// NOT covered, stated so the gap is not inferred away (Rule 91): the expression `${{ inputs.reps || '3' }}` itself (GitHub evaluates it, not bash; a push run's artifact must say
// `reps: 3` and a dispatch with reps=5 must say `reps: 5`, and the runs' own artifacts are that proof), the YAML `inputs:` block, and the other steps.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const WORKFLOW = '.github/workflows/layer-suites-probe.yml';
const STEP = 'Probe C - F02, F03 and F10 with the URL of every console error and non-2xx';
const OUT = process.env.OUT || null;
const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };

const stepScript = (yaml, name) => {
  const lines = yaml.split('\n');
  const heads = lines.map((l, i) => (l === `      - name: ${name}` ? i : -1)).filter((i) => i >= 0);
  if (heads.length !== 1) abort(`the step "${name}" occurs ${heads.length} times, not once`);
  let i = heads[0] + 1;
  while (i < lines.length && !lines[i].startsWith('        run:')) { if (lines[i].startsWith('      - ')) abort('no run: before the next step'); i += 1; }
  if (i >= lines.length || lines[i].slice('        run:'.length).trim() !== '|') abort('the run: is not a block');
  const body = [];
  for (i += 1; i < lines.length && (lines[i] === '' || lines[i].startsWith('          ')); i += 1) body.push(lines[i].slice(10));
  return `${body.join('\n').replace(/\n+$/, '')}\n`;
};

const yaml = fs.readFileSync(WORKFLOW, 'utf8');
const script = stepScript(yaml, STEP);

const SCEN = [
  { id: 'S1', reps: '3', exit: 0, called: true, args: 'scripts/layer3-live-probe.mjs --probe attribution --reps 3 --json-out outbox/layer3-attribution-probe-STAMP.json' },
  { id: 'S2', reps: '5', exit: 0, called: true, args: 'scripts/layer3-live-probe.mjs --probe attribution --reps 5 --json-out outbox/layer3-attribution-probe-STAMP.json' },
  { id: 'S3', reps: '', exit: 2, called: false, says: "got ''" },
  { id: 'S4', reps: 'abc', exit: 2, called: false },
  { id: 'S5', reps: '5; touch pwned', exit: 2, called: false, noFile: 'pwned' },
  { id: 'S6', reps: '0', exit: 2, called: false },
  { id: 'S7', reps: ' 5', exit: 2, called: false },
  { id: 'S8', reps: '05', exit: 0, called: true, args: 'scripts/layer3-live-probe.mjs --probe attribution --reps 05 --json-out outbox/layer3-attribution-probe-STAMP.json' },
];

function run(text, sc) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reps-proof-'));
  const bin = path.join(dir, 'bin'); fs.mkdirSync(bin);
  const log = path.join(dir, 'node-args.log');
  fs.writeFileSync(path.join(bin, 'node'), `#!/bin/bash\nprintf '%s\\n' "$*" >> "${log}"\n`, { mode: 0o755 });
  const r = spawnSync('bash', ['-e', '-c', text], { cwd: dir, env: { PATH: `${bin}:${process.env.PATH}`, REPS: sc.reps, STAMP: 'STAMP' }, encoding: 'utf8' });
  const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean) : [];
  const out = `${r.stdout}${r.stderr}`;
  const got = { exit: r.status, called: calls.length > 0, calls };
  const okExit = got.exit === sc.exit;
  const okCalled = got.called === sc.called && calls.length === (sc.called ? 1 : 0);
  const okArgs = sc.args === undefined || calls[0] === sc.args;
  const okSays = sc.says === undefined || out.includes(sc.says);
  const okFile = sc.noFile === undefined || !fs.existsSync(path.join(dir, sc.noFile));
  fs.rmSync(dir, { recursive: true, force: true });
  return { ok: okExit && okCalled && okArgs && okSays && okFile, got };
}

// Control first: the unedited step must behave as declared in every scenario, or the harness cannot say anything.
const control = SCEN.map((sc) => ({ id: sc.id, ...run(script, sc) }));
const badControl = control.filter((c) => !c.ok);
if (badControl.length) abort(`the unedited step deviates from the declared behaviour in ${badControl.map((c) => c.id).join(', ')}: ${JSON.stringify(badControl.map((c) => c.got))}`);

const GUARD = `case "$REPS" in ''|*[!0-9]*|0) echo "FAIL: reps must be a positive whole number, got '$REPS'"; exit 2;; esac\n`;
const MUTANTS = [
  { id: 'M1', what: 'the guard line is deleted', from: GUARD, to: '', breaks: ['S3', 'S4', 'S5', 'S6', 'S7'] },
  { id: 'M2', what: 'reps is hard-coded to 3 again', from: '--reps "$REPS"', to: '--reps 3', breaks: ['S2', 'S8'] },
  { id: 'M3', what: 'the guard no longer rejects 0', from: "''|*[!0-9]*|0)", to: "''|*[!0-9]*)", breaks: ['S6'] },
  { id: 'M4', what: 'the guard no longer rejects the empty value', from: "''|*[!0-9]*|0)", to: '*[!0-9]*|0)', breaks: ['S3'] },
  { id: 'M5', what: 'the guard exits 0 instead of 2', from: 'exit 2;; esac', to: 'exit 0;; esac', breaks: ['S3', 'S4', 'S5', 'S6', 'S7'] },
  { id: 'M6', what: 'the guard lets letters through', from: '*[!0-9]*', to: '*[!0-9a-z]*', breaks: ['S4'] },
];

const rows = [];
let allAsDeclared = true;
for (const m of MUTANTS) {
  const n = script.split(m.from).length - 1;
  if (n !== 1) abort(`${m.id}: the anchor occurs ${n} times, not once`);
  const text = script.replace(m.from, () => m.to);
  if (text === script) abort(`${m.id}: the edit changed nothing`);
  const broke = SCEN.filter((sc) => !run(text, sc).ok).map((sc) => sc.id);
  const asDeclared = JSON.stringify(broke) === JSON.stringify(m.breaks);
  if (!asDeclared) allAsDeclared = false;
  rows.push({ id: m.id, what: m.what, declared: m.breaks, broke, asDeclared });
}
const lines = [];
lines.push(`control: the unedited step behaves as declared in ${control.length} of ${control.length} scenarios (${SCEN.map((s) => s.id).join(' ')})`);
for (const r of rows) lines.push(`${r.id} ${r.asDeclared ? 'as declared' : 'MISMATCH'}: ${r.what}; broke ${r.broke.join(' ') || 'nothing'} (declared ${r.declared.join(' ') || 'nothing'})`);
lines.push(`coverage: ${rows.filter((r) => r.asDeclared).length} of ${rows.length} mutants behaved as declared; every scenario is broken by at least one mutant: ${SCEN.filter((s) => s.id !== 'S1').every((s) => rows.some((r) => r.broke.includes(s.id)))} (S1 is the control)`);
console.log(lines.join('\n'));
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ workflow: WORKFLOW, step: STEP, control: control.map((c) => ({ id: c.id, ok: c.ok, ...c.got })), mutants: rows, coverage: lines[lines.length - 1] }, null, 2));
process.exit(allAsDeclared ? 0 : 1);
