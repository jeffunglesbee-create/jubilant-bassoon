#!/usr/bin/env node
// Mutation proof for outbox/relay-cache-key-dc3-assert-2026-12-04.mjs (Rule 90, MUTATE-FIRST-A): the assertion that DC3 of the relay's cache-key CC-CMD stands on has to be seen
// failing, for each reason it claims to check, before a green result from it means anything.
//
//   node outbox/relay-cache-key-dc3-assert-mutation-2026-12-04.mjs      (from the repo root; no network, no browser)
//   OUT=<path.json> writes the rows. Exit 0 only if every scenario and every script mutant behaved exactly as declared.
//
// Two layers, both declared below BEFORE any run (from the checks' definitions, not from output):
//  1. SCENARIOS: the real command is run on committed artifacts. REAL-A and REAL-B are the two real pre-fix pairs (run 47261068445, which recorded 9 failed /fd/ requests at IAD, and run
//     47245634589, which predates the capture and f02). F0 is a SYNTHETIC "fixed" pair made from REAL-A by turning every failed /fd/ row into a response carrying what the relay's own
//     answer carries (status 200, x-field-proxy, access-control-allow-origin *, cf-ray ...-IAD) and dropping the page-level /fd/ failures; X1..X13 are one edit each of F0. The synthetic
//     pair is a test fixture of the SHAPE, not evidence about the deployed relay.
//  2. SCRIPT MUTANTS: one anchored edit of the assertion script, run over all scenarios; the scenarios whose result changes are the ones that KILL it, and that set must equal the one
//     declared. A mutant no scenario kills is a check the scenarios cannot see (a survivor, reported as such and failing the harness).
// The harness ABORTS (it does not report) unless every anchor occurs exactly once and the edit changed the text.
//
// REVISION 2 (2026-12-04, after run 47282563607). The first revision declared C4 as "every f02 load has a responded /fd/ request" and was run clean (16 scenarios, 12 mutants, as declared;
// outbox/relay-cache-key-dc3-assert-mutation-result-2026-12-04.{txt,json}, kept). Run 47282563607 (real artifacts, REAL-C below) read FAIL (C4) on 4 of 5: the fifth f02 load's answer had not
// come when F02's window closed 1003 ms after the request went out, and a relay cache miss takes 1115 to 2439 ms (outbox/relay-cache-key-dc3-lax-first-reading-2026-12-04.txt). C4 is now
// "at least max(1, --min-reps minus 2) f02 loads responded". What that changes, declared here from the new definition before the second run: REAL-C is added (the real LAX pair: every check
// passes, the colo does not: exit 3); X1a loses its C4 failure (with 3 required reps one failed load still leaves two that answered, so only C5 fails); X14 to X16 sit on the new boundary (3 of 5
// answered passes, 2 of 5 fails, and with --min-reps 2 the floor of 1 holds); K5, K9, K10 and K12 gain the new scenarios they now change; K13 to K16 mutate the threshold itself.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SCRIPT = 'outbox/relay-cache-key-dc3-assert-2026-12-04.mjs';
const OUT = process.env.OUT || null;
const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));

const REAL_A = ['outbox/layer3-attribution-probe-2026-12-04-47261068445-1.json', 'outbox/layer3-dom-probe-2026-12-04-47261068445-1.json'];
const REAL_B = ['outbox/layer3-attribution-probe-2026-12-04-47245634589-1.json', 'outbox/layer3-dom-probe-2026-12-04-47245634589-1.json'];
// REAL-C: run 47282563607 on the deployed fix, answered at LAX, reps 5: 0 of 17 /fd/ requests failed, 10 responded (all the relay's own), 4 of 5 f02 loads responded and one was still pending.
const REAL_C = ['outbox/layer3-attribution-probe-2026-12-04-47282563607-1.json', 'outbox/layer3-dom-probe-2026-12-04-47282563607-1.json'];

const ownAnswer = (colo = 'IAD') => ({
  status: 200, protocol: 'h2', connectionReused: true, connectionId: '1', remoteIPAddress: '', fromServiceWorker: false, fromDiskCache: false, msAfterSend: 30,
  headers: { 'access-control-allow-origin': '*', 'x-field-proxy': 'field-relay', 'cf-cache-status': 'HIT', age: '12', 'cf-ray': `0000000000000000-${colo}`, 'content-type': 'application/json' },
});
// F0: the same two artifacts as REAL-A as they would read if no /fd/ request failed.
function synthFixed() {
  const [attr, dom] = REAL_A.map((f) => clone(readJson(f)));
  const fix = (l) => {
    for (const r of l.fdCdp || []) {
      if (r.outcome !== 'failed') continue;
      r.outcome = 'responded'; r.failed = null; r.received = ownAnswer(); r.extra = { statusCode: 200, headers: ownAnswer().headers, blockedCookies: 0 };
    }
    if (l.failed) l.failed = l.failed.filter((x) => !String(x.url).includes('/fd/'));
  };
  attr.loads.forEach(fix); dom.cases.forEach(fix);
  return { attr, dom };
}
const f02Loads = (p) => p.attr.loads.filter((l) => l.variant === 'f02');
const firstResponded = (l) => l.fdCdp.find((r) => r.outcome === 'responded');
const pending = (r) => { r.outcome = 'none'; r.failed = null; r.received = null; r.extra = null; };
// five f02 loads: F0's three plus clones of its first two, reps 5; loads whose entry in `outcomes` is 'none' are still pending when the capture ends.
const five = (p, outcomes) => {
  const f02 = f02Loads(p);
  p.attr.loads.push(clone(f02[0]), clone(f02[1]));
  p.attr.reps = 5;
  f02Loads(p).forEach((l, i) => { if (outcomes[i] === 'none') l.fdCdp.forEach(pending); });
  return p;
};

// id: [how the pair is made, the arguments, the checks that must FAIL, the exit status]. Declared from the definitions of C1-C6 in the script's header.
const BASE_ARGS = ['--min-reps', '3', '--require-colo', 'IAD'];
const SCEN = [
  { id: 'REAL-A', files: REAL_A, args: BASE_ARGS, fail: ['C3', 'C4', 'C5', 'C6'], exit: 1, why: 'run 47261068445: 3 f02 loads each with a failed request, 9 of 13 /fd/ requests failed, none responded' },
  { id: 'REAL-B', files: REAL_B, args: ['--min-reps', '3'], fail: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'], exit: 1, why: 'run 47245634589: no capture, no f02, no /fd/ rows at all' },
  { id: 'REAL-C', files: REAL_C, args: ['--min-reps', '5', '--require-colo', 'IAD'], fail: [], exit: 3, why: 'run 47282563607 at LAX: every check passes (4 of 5 f02 loads responded, 3 required), and no row was answered at IAD: inconclusive' },
  { id: 'F0', make: (p) => p, args: BASE_ARGS, fail: [], exit: 0, why: 'the synthetic fixed pair: every check passes' },
  { id: 'X1a', make: (p) => { f02Loads(p)[0].fdCdp[0].outcome = 'failed'; return p; }, args: BASE_ARGS, fail: ['C5'], exit: 1, why: 'one f02 /fd/ request failed in the capture (the page list is clean): a request failed; the other two f02 loads answered, and 1 is required with --min-reps 3' },
  { id: 'X1b', make: (p) => { f02Loads(p)[0].failed.push({ url: 'https://field-relay-nba.jeffunglesbee.workers.dev/fd/matches?x=1', error: 'net::ERR_FAILED' }); return p; }, args: BASE_ARGS, fail: ['C3'], exit: 1, why: 'one f02 load has a page-level requestfailed on the relay: F02 would print 1 failed request' },
  { id: 'X2', make: (p) => { delete firstResponded(f02Loads(p)[0]).received.headers['x-field-proxy']; return p; }, args: BASE_ARGS, fail: ['C6'], exit: 1, why: 'a responded /fd/ request without the relay stamp' },
  { id: 'X3', make: (p) => { firstResponded(f02Loads(p)[0]).received.headers['access-control-allow-origin'] = 'http://localhost'; return p; }, args: BASE_ARGS, fail: ['C6'], exit: 1, why: 'a responded /fd/ request answered with the origin echoed (run 47261068445\'s raw entry)' },
  { id: 'X4', make: (p) => { firstResponded(f02Loads(p)[0]).received.status = 500; return p; }, args: BASE_ARGS, fail: ['C6'], exit: 1, why: 'a responded /fd/ request with status 500' },
  { id: 'X5', make: (p) => { const l = p.attr.loads.find((x) => x.variant === 'f03'); delete l.fdCdp; l.fdCdpError = 'detached'; return p; }, args: BASE_ARGS, fail: ['C1'], exit: 1, why: 'one f03 load has no capture' },
  { id: 'X6', make: (p) => { f02Loads(p)[0].ok = false; return p; }, args: BASE_ARGS, fail: ['C1', 'C2', 'C3'], exit: 1, why: 'one f02 load did not complete: not all loads completed, 2 of 3 f02 loads is under the 3 required, and that load is not clean' },
  { id: 'X7', make: (p) => { f02Loads(p).forEach((l) => { l.fdCdp = []; }); return p; }, args: BASE_ARGS, fail: ['C4'], exit: 1, why: 'no f02 load saw a /fd/ request (zero failures out of zero requests); the dom artifact still has rows' },
  { id: 'X8', make: (p) => { p.dom.cases[1].fdCdp[0].received.headers['cf-ray'] = '0000000000000000-SJC'; return p; }, args: BASE_ARGS, fail: [], exit: 3, why: 'one responded /fd/ request was answered at SJC: every check passes, the colo does not' },
  { id: 'X9', make: (p) => p, args: ['--require-colo', 'IAD'], fail: ['C2'], exit: 1, why: 'the default --min-reps 5 against a 3-rep artifact' },
  { id: 'X11', make: (p) => { for (const l of [...p.attr.loads, ...p.dom.cases]) for (const r of l.fdCdp || []) if (r.outcome === 'responded') { r.outcome = 'none'; r.received = null; r.extra = null; } return p; }, args: BASE_ARGS, fail: ['C4', 'C6'], exit: 1, why: 'every /fd/ request has no outcome recorded' },
  { id: 'X12', make: (p) => { const r = firstResponded(p.dom.cases[2]); r.outcome = 'failed'; r.failed = { errorText: 'net::ERR_FAILED', corsError: 'AllowOriginMismatch' }; r.received = null; return p; }, args: BASE_ARGS, fail: ['C5'], exit: 1, why: 'one dom case has a failed /fd/ request; the f02 loads are clean' },
  { id: 'X13', make: (p) => { f02Loads(p)[0].failed.push({ url: 'https://api.openweathermap.org/data/2.5/weather?x=1', error: 'net::ERR_FAILED' }); return p; }, args: BASE_ARGS, fail: [], exit: 0, why: 'a failed request on a SOFT_FAIL_DOMAINS host is not one F02 counts: must stay green' },
  { id: 'X14', make: (p) => five(p, ['responded', 'responded', 'responded', 'none', 'none']), args: ['--min-reps', '5', '--require-colo', 'IAD'], fail: [], exit: 0, why: 'five f02 loads, three answered and two still pending: exactly the 3 that --min-reps 5 requires, so every check passes' },
  { id: 'X15', make: (p) => five(p, ['responded', 'responded', 'none', 'none', 'none']), args: ['--min-reps', '5', '--require-colo', 'IAD'], fail: ['C4'], exit: 1, why: 'five f02 loads, two answered and three pending: one short of the 3 required' },
  { id: 'X16', make: (p) => { f02Loads(p).forEach((l) => l.fdCdp.forEach(pending)); return p; }, args: ['--min-reps', '2', '--require-colo', 'IAD'], fail: ['C4'], exit: 1, why: 'every f02 load pending with --min-reps 2: minus 2 would allow 0, the floor of 1 does not' },
];

// id: [from, to, scenarios that must change result (killers)]. Declared from the checks' definitions.
const MUTANTS = [
  { id: 'K1', what: 'C6 stops requiring access-control-allow-origin *', from: " && hdr(r, 'access-control-allow-origin') === '*');", to: ');', kills: ['X3'] },
  { id: 'K2', what: 'C6 stops requiring the relay stamp', from: " && hdr(r, 'x-field-proxy') && hdr(r, 'access-control-allow-origin')", to: " && hdr(r, 'access-control-allow-origin')", kills: ['X2'] },
  { id: 'K3', what: 'C6 stops requiring status 200', from: 'r.received && r.received.status === 200 && ', to: 'r.received && ', kills: ['X4'] },
  { id: 'K4', what: 'C3 counts failures on SOFT_FAIL_DOMAINS hosts too', from: 'const soft = (url) => SOFT.some((d) => String(url).includes(d));', to: 'const soft = () => false;', kills: ['X13'] },
  { id: 'K5', what: 'C4 accepts any /fd/ row, not a response', from: "rowsOf(l).some((r) => r.outcome === 'responded')", to: 'rowsOf(l).length > 0', kills: ['REAL-A', 'X11', 'X15', 'X16'] },
  { id: 'K6', what: 'C5 passes when no /fd/ request was seen at all', from: "rows.length > 0 && n('failed') === 0", to: "n('failed') === 0", kills: ['REAL-B'] },
  { id: 'K7', what: 'C1 stops requiring the capture to be attached', from: 'attached === all.length && completed === all.length', to: 'completed === all.length', kills: ['REAL-B', 'X5'] },
  { id: 'K8', what: 'C3 counts an f02 load that did not complete as clean', from: 'l.ok && f02Failures(l).length === 0', to: 'f02Failures(l).length === 0', kills: ['X6'] },
  { id: 'K9', what: 'the INCONCLUSIVE exit (3) is gone', from: 'process.exit(failed.length ? 1 : offColo ? 3 : 0);', to: 'process.exit(failed.length ? 1 : 0);', kills: ['REAL-C', 'X8'] },
  { id: 'K10', what: '--min-reps is ignored (always 3)', from: "const minReps = Number(opt('--min-reps', '5'));", to: "const minReps = (Number(opt('--min-reps', '5')), 3);", kills: ['X9', 'X15'] },
  { id: 'K11', what: 'C2 can no longer fail', from: "check('C2', 'reps', f02Ok >= minReps,", to: "check('C2', 'reps', true,", kills: ['REAL-B', 'X6', 'X9'] },
  { id: 'K12', what: 'a request with no outcome (no wire headers) counts as off-colo', from: "rows.filter((r) => r.outcome !== 'none' && rowColo(r) !== requireColo).length", to: 'rows.filter((r) => rowColo(r) !== requireColo).length', kills: ['F0', 'X13', 'X14'] },
  { id: 'K13', what: 'C4 requires two fewer than the floor (minus 3)', from: 'const minSeen = Math.max(1, minReps - 2);', to: 'const minSeen = Math.max(1, minReps - 3);', kills: ['X15'] },
  { id: 'K14', what: 'C4 requires every rep again (the first wording)', from: 'const minSeen = Math.max(1, minReps - 2);', to: 'const minSeen = Math.max(1, minReps);', kills: ['REAL-C', 'X1a', 'X9', 'X14'] },
  { id: 'K15', what: 'C4 needs strictly more than the floor', from: 'f02Saw.length >= minSeen', to: 'f02Saw.length > minSeen', kills: ['X9', 'X14'] },
  { id: 'K16', what: 'C4 loses its floor of 1', from: 'const minSeen = Math.max(1, minReps - 2);', to: 'const minSeen = minReps - 2;', kills: ['X16'] },
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dc3-assert-'));
function materialize(sc) {
  if (sc.files) return sc.files;
  const pair = sc.make(synthFixed());
  const a = path.join(tmp, `${sc.id}-attribution.json`); const d = path.join(tmp, `${sc.id}-dom.json`);
  fs.writeFileSync(a, JSON.stringify(pair.attr)); fs.writeFileSync(d, JSON.stringify(pair.dom));
  return [a, d];
}
const FILES = Object.fromEntries(SCEN.map((sc) => [sc.id, materialize(sc)]));
function runScript(scriptPath, sc) {
  const r = spawnSync('node', [scriptPath, ...sc.args, ...FILES[sc.id]], { encoding: 'utf8' });
  const failed = [...`${r.stdout}`.matchAll(/^FAIL (C\d)/gm)].map((m) => m[1]);
  return { exit: r.status, failed, out: r.stdout + r.stderr };
}
const same = (obs, sc) => obs.exit === sc.exit && JSON.stringify(obs.failed) === JSON.stringify(sc.fail);

const lines = [];
const rows = { scenarios: [], mutants: [] };
let ok = true;
for (const sc of SCEN) {
  const obs = runScript(SCRIPT, sc);
  const asDeclared = same(obs, sc);
  if (!asDeclared) ok = false;
  rows.scenarios.push({ id: sc.id, why: sc.why, declared: { fail: sc.fail, exit: sc.exit }, observed: { fail: obs.failed, exit: obs.exit }, asDeclared });
  lines.push(`${sc.id.padEnd(7)} ${asDeclared ? 'as declared' : 'MISMATCH   '} exit ${obs.exit} (declared ${sc.exit}); failed ${obs.failed.join(' ') || 'none'} (declared ${sc.fail.join(' ') || 'none'})`);
}
lines.push(`scenarios: ${rows.scenarios.filter((r) => r.asDeclared).length} of ${SCEN.length} as declared on the unedited script`);

if (ok) {
  const src = fs.readFileSync(SCRIPT, 'utf8');
  for (const m of MUTANTS) {
    const n = src.split(m.from).length - 1;
    if (n !== 1) abort(`${m.id}: the anchor occurs ${n} times, not once`);
    const text = src.replace(m.from, () => m.to);
    if (text === src) abort(`${m.id}: the edit changed nothing`);
    const mp = path.join(tmp, `${m.id}.mjs`);
    fs.writeFileSync(mp, text);
    const changed = SCEN.filter((sc) => !same(runScript(mp, sc), sc)).map((sc) => sc.id);
    const asDeclared = JSON.stringify(changed) === JSON.stringify(m.kills);
    if (!asDeclared) ok = false;
    rows.mutants.push({ id: m.id, what: m.what, declared: m.kills, killedBy: changed, asDeclared });
    lines.push(`${m.id.padEnd(4)} ${asDeclared ? 'as declared' : (changed.length ? 'MISMATCH   ' : 'SURVIVED   ')} ${m.what}; killed by ${changed.join(' ') || 'nothing'} (declared ${m.kills.join(' ')})`);
  }
  lines.push(`mutants: ${rows.mutants.filter((r) => r.asDeclared).length} of ${MUTANTS.length} as declared; each of C1-C6 failed by at least one scenario: ${['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].every((c) => SCEN.some((s) => s.fail.includes(c)))}`);
} else {
  lines.push('mutants: not run (the unedited script did not behave as declared; that is investigated, not re-declared)');
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(lines.join('\n'));
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ script: SCRIPT, ...rows, coverage: lines[lines.length - 1] }, null, 2));
process.exit(ok ? 0 : 1);
