// Mutation proof for scripts/standings-source-probe.mjs. Rule 90 / MUTATE-FIRST-A: an observer is not trusted until it has been broken on purpose.
//
//   node outbox/standings-probe-mutation-2026-12-03.mjs      (from the repo root; needs the repo's node_modules and a browser)
//   PROBE_EXECUTABLE=/opt/pw-browsers/chromium ...           (a sandbox whose Playwright browser revision differs from the repo's)
//   OUT=<path.json> writes the rows. Exit 0 only if every mutant behaved exactly as declared.
//
// Each mutant is a COPY of the probe in a temp directory; nothing in the repo is modified. The harness ABORTS (it does not report)
// unless the anchor occurs exactly once in the probe AND the replacement changed the text AND the mutant still parses: "NOT CAUGHT"
// with nothing applied is worse than no test. The checks each mutant must break are declared HERE, derived from the mechanism before
// any run, and compared EXACTLY: failing more or fewer checks is a MISMATCH to investigate, never a pass.
//
// Two ways the probe is exercised:
//   selftest  `--self-test`: the observer against a local fixture whose sources misbehave on purpose (10 checks over 3 loads).
//   nodata    main() against a data: page that never asks for standings (1 load, 400 ms): the "saw nothing" exit guard and the
//             matcher check that ties the three regexes to the URLs src/legacy/field.js builds.
// Coverage is printed in the last line (Rule 91): mutants run, anchors unique and applied, behaved as declared.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const OUT = process.env.OUT || null;
const PROBE = path.join(REPO, 'scripts', 'standings-source-probe.mjs');
const SRC = fs.readFileSync(PROBE, 'utf8');

const C = {
  C1: 'load 1: exactly one request, to espn',
  C2: 'load 1: espn 200, 30 teams, 82 games played by the first team',
  C3: 'load 1: no field error recorded',
  C4: 'load 2: espn 500, relay failed with a failure text, bdl 200',
  C5: 'load 2: bdl body empty and tier-gated (header and meta both read)',
  C6: "load 2: the chain's last line was read back from the page",
  C7: 'load 3: espn 200 with the offline body reads as 0 teams and its keys, relay 200 with 30 teams',
  C8: 'load 3: the espn answer is reported as from the service worker and the page as controlled; loads 1 and 2 as neither',
  C9: 'load 3: bdl never requested, no field error',
  C10: 'every load recorded its main-frame navigation',
};
const K = {
  K1: 'exit code is 1 when the first source (espn) was seen in no load',
  K2: 'the coverage line says espn was seen in 0 of 1 loads',
  K3: 'the matcher check printed one line per source, each matching the app URL',
};

// Production regex lines (as written in the probe; String.raw keeps the backslashes).
const ESPN_RE = String.raw`/^https:\/\/site\.api\.espn\.com\/apis\/v2\/sports\/basketball\/nba\/standings\?/ },`;
const ESPN_RE_BAD = String.raw`/^https:\/\/site\.api\.espn\.org\/apis\/v2\/sports\/basketball\/nba\/standings\?/ },`;
const RELAY_RE = String.raw`standings\/standings_v2\.json/ },`;
const RELAY_RE_BAD = String.raw`standings\/standings_v3\.json/ },`;
const BDL_RE = String.raw`\/bdl\/nba\/v1\/standings\?/ },`;
const BDL_RE_BAD = String.raw`\/bdl\/nba\/v2\/standings\?/ },`;

// Declared sets, from the mechanism:
//  status/failure/outcome: only load 2 has a non-200 espn and a failed relay, so only C4 reads them.
//  espn teams / firstGp: only load 1 asserts 30 teams and 82 games (load 3 asserts teams 0 and is unaffected by a constant 0).
//  relay teams: only load 3 asserts 30. bdl meta and headers: only load 2's tier-gated check reads them.
//  field-error readback returning []: only load 2 expects an entry (loads 1 and 3 expect none).
//  a matcher that matches nothing: the checks that read that source's requests fail; checks about OTHER sources keep passing.
//    espn: C1 (one request), C2, C4 (espn 500), C7, C8 (the sw answer).  relay: C4 (relay failed), C7 (relay 30).  bdl: C4 (bdl 200), C5.
const MUT = [
  { id: 'M0', mode: 'selftest', what: 'control: the probe as committed', find: null, expect: [] },
  { id: 'M1', mode: 'selftest', what: 'the status is always 200', find: 'r.status = res.status();', repl: 'r.status = 200;', expect: ['C4'] },
  { id: 'M2', mode: 'selftest', what: 'the failure text is dropped', find: 'r.failure = req.failure()?.errorText ?? null;', repl: 'r.failure = null;', expect: ['C4'] },
  { id: 'M3', mode: 'selftest', what: 'a failed request is recorded as a response', find: "r.outcome = 'failed';", repl: "r.outcome = 'response';", expect: ['C4'] },
  { id: 'M4', mode: 'selftest', what: 'the espn team count is always 0', find: 'teams: entries.length, children:', repl: 'teams: 0, children:', expect: ['C2'] },
  { id: 'M5', mode: 'selftest', what: 'the espn games played is dropped', find: 'firstGp: w != null && l != null ? w + l : null,', repl: 'firstGp: null,', expect: ['C2'] },
  { id: 'M6', mode: 'selftest', what: 'the relay team count is always 0', find: 'teams += (d.league?.[c]?.teams || []).length;', repl: 'teams += 0;', expect: ['C7'] },
  { id: 'M7', mode: 'selftest', what: 'the bdl meta (tier_required) is dropped', find: 'meta: shortJson(d.meta), topKeys };', repl: 'meta: null, topKeys };', expect: ['C5'] },
  { id: 'M8', mode: 'selftest', what: 'no response header is recorded', find: 'HEADERS_KEPT.forEach((k) => { if (h[k] != null) r.headers[k] = h[k]; });', repl: 'HEADERS_KEPT.forEach((k) => { });', expect: ['C5'] },
  { id: 'M9', mode: 'selftest', what: "the page's _fieldErrors always reads back empty", find: '(window._fieldErrors || []).map((e) =>', repl: '([]).map((e) =>', expect: ['C6'] },
  { id: 'M10', mode: 'selftest', what: 'main-frame navigations are not recorded', find: 'if (f === page.mainFrame()) rec.navigations.push(', repl: 'if (false) rec.navigations.push(', expect: ['C10'] },
  { id: 'M11', mode: 'selftest', what: 'a service-worker answer is reported as a network answer', find: 'r.fromServiceWorker = res.fromServiceWorker();', repl: 'r.fromServiceWorker = false;', expect: ['C8'] },
  { id: 'M12', mode: 'selftest', what: 'the page is always reported as not controlled by a service worker', find: 'rec.swControlled = await page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));', repl: 'rec.swControlled = await page.evaluate(() => false);', expect: ['C8'] },
  { id: 'M13', mode: 'selftest', what: "the espn matcher matches nothing (the first source of the chain is never seen)", find: 're: new RegExp(`^${o}/espn/standings', repl: 're: new RegExp(`^${o}/NOPE/standings', expect: ['C1', 'C2', 'C4', 'C7', 'C8'] },
  { id: 'M14', mode: 'selftest', what: 'the relay matcher matches nothing (a non-first source is invisible)', find: 're: new RegExp(`^${o}/relay/liveData', repl: 're: new RegExp(`^${o}/NOPE/liveData', expect: ['C4', 'C7'] },
  { id: 'M15', mode: 'selftest', what: 'the bdl matcher matches nothing (the last source is invisible)', find: 're: new RegExp(`^${o}/bdl/nba', repl: 're: new RegExp(`^${o}/NOPE/nba', expect: ['C4', 'C5'] },
  { id: 'N0', mode: 'nodata', what: 'control: main() on a page that never asks for standings', find: null, expect: [] },
  { id: 'N1', mode: 'nodata', what: 'the "saw nothing" guard is removed (exit 0 whatever was seen)', find: "process.exitCode = seen('espn') === 0 ? 1 : 0;", repl: 'process.exitCode = 0;', expect: ['K1'] },
  { id: 'N2', mode: 'nodata', what: 'the espn production matcher is wrong (the host)', find: ESPN_RE, repl: ESPN_RE_BAD, expect: ['K1', 'K2', 'K3'], stderr: /matcher check: espn does not match/ },
  { id: 'N3', mode: 'nodata', what: 'the relay production matcher is wrong (the file name)', find: RELAY_RE, repl: RELAY_RE_BAD, expect: ['K1', 'K2', 'K3'], stderr: /matcher check: relay does not match/ },
  { id: 'N4', mode: 'nodata', what: 'the bdl production matcher is wrong (the api version)', find: BDL_RE, repl: BDL_RE_BAD, expect: ['K1', 'K2', 'K3'], stderr: /matcher check: bdl does not match/ },
];

// Inside node_modules (gitignored) so the mutants' bare `import '@playwright/test'` resolves by walking up to the repo's node_modules.
const cache = path.join(REPO, 'node_modules', '.cache');
fs.mkdirSync(cache, { recursive: true });
const tmp = fs.mkdtempSync(path.join(cache, 'standings-probe-mutants-'));
const env = { ...process.env };

function run(file, args, extra) {
  const r = spawnSync(process.execPath, [file, ...args], { cwd: REPO, encoding: 'utf8', timeout: 240000, env: { ...env, ...extra } });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

const rows = [];
let anchorsOk = 0, anchorsNeeded = 0;
for (const m of MUT) {
  let text = SRC;
  if (m.find !== null) {
    anchorsNeeded++;
    const n = SRC.split(m.find).length - 1;
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times (must be exactly 1): ${JSON.stringify(m.find.slice(0, 90))}`); process.exit(3); }
    text = SRC.replace(m.find, () => m.repl);
    if (text === SRC) { console.error(`ABORT ${m.id}: the replacement did not change the probe`); process.exit(3); }
    anchorsOk++;
  }
  const file = path.join(tmp, `${m.id}.mjs`);
  fs.writeFileSync(file, text);
  const syn = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (syn.status !== 0) { console.error(`ABORT ${m.id}: the mutant does not parse:\n${syn.stderr}`); process.exit(3); }

  let failing = [], note = '';
  if (m.mode === 'selftest') {
    const r = run(file, ['--self-test'], {});
    const names = Object.entries(C);
    const lines = [...r.out.matchAll(/^(PASS|FAIL)  (.*)$/gm)].map((x) => [x[1], x[2]]);
    const cov = r.out.match(/coverage: self-test ran (\d+) checks over 3 fixture loads; (\d+) passed, (\d+) failed/);
    if (lines.length !== names.length || !cov || Number(cov[1]) !== names.length) { failing = ['(self-test did not run all 10 checks)']; note = r.out.slice(-300); }
    else failing = names.filter(([, name]) => (lines.find((l) => l[1] === name) || ['FAIL'])[0] === 'FAIL').map(([id]) => id);
  } else {
    const r = run(file, [], { PROBE_TARGET_URL: 'data:text/html,<title>x</title>', PROBE_LOADS: '1', PROBE_WAIT_MS: '400' });
    const ok = {
      K1: r.code === 1,
      K2: /first source \(espn\) seen in 0 of 1/.test(r.out),
      K3: ['espn', 'relay', 'bdl'].every((id) => new RegExp(`matcher check: ${id} matches https://`).test(r.out)),
    };
    failing = Object.keys(K).filter((k) => !ok[k]);
    if (m.stderr && !m.stderr.test(r.out)) { failing.push('(expected matcher message missing)'); note = r.out.slice(-300); }
  }
  const exp = [...m.expect].sort(), got = [...failing].sort();
  rows.push({ id: m.id, mode: m.mode, what: m.what, declared: exp, observed: got, verdict: JSON.stringify(exp) === JSON.stringify(got) ? 'AS-DECLARED' : 'MISMATCH', note });
}
fs.rmSync(tmp, { recursive: true, force: true });

console.log('mutation proof for scripts/standings-source-probe.mjs');
for (const r of rows) {
  console.log(`${r.id.padEnd(3)} ${r.verdict.padEnd(11)} [${r.mode}] ${r.what}`);
  console.log(`      declared: [${r.declared.join(', ')}]`);
  console.log(`      observed: [${r.observed.join(', ')}]${r.note ? `\n      note: ${r.note.replace(/\n/g, ' | ')}` : ''}`);
}
const bad = rows.filter((r) => r.verdict !== 'AS-DECLARED');
console.log(`\ncoverage: ${rows.length} of ${MUT.length} mutants run; anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} (the two controls have none); ${rows.length - bad.length} of ${rows.length} behaved exactly as declared`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ rows, anchorsOk, anchorsNeeded }, null, 2));
process.exitCode = bad.length ? 1 : 0;
