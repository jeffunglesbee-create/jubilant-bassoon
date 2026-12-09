#!/usr/bin/env node
// Proof for the citation check in scripts/pre-push (docs/CC-CMD-2026-12-07-ratchet-before-push.md, Finding 2026-12-09 and Task 6). Rule 90: the hook is trusted only for what its mutants turned red.
//
//   node outbox/pre-push-citation-mutation-2026-12-09.mjs [--relay <path to a field-relay-nba checkout>] [--out <proof file>] [--anchors]      (from the repo root; no network)
//
// WHAT IT BUILDS. As outbox/pre-push-ratchet-mutation-2026-12-08.mjs does, in a temp directory: `remote.git` (a bare clone of this repo), `jubilant-bassoon` (a clone of it, `core.hooksPath` = `scripts`, this
// working tree's scripts/pre-push copied in and kept out of `git status`) and `field-relay-nba` (a clone of the relay checkout). Every scenario is a REAL `git push` from that clone to the bare repository, and the
// proof is the bare repository's refs: a refused push leaves its ref absent, an accepted one creates it. The clone is of the COMMITTED tree; the hook under test is this working tree's.
//   C1 clean trees                       -> exit 0, the ref is created, the hook announces the citation check and the checker's own line `PASS  bare citations do not grow` is in the output.
//   C2 a document gains more bare citations than the budget allows (one `smoke.js:<n>` per line, budget + 1 of them, so the scenario does not depend on today's count)
//                                        -> exit non-zero, the checker's `FAIL  bare citations do not grow`, the hook's `pre-push: BLOCKED, the citation check exited` naming the CI step, the ref is absent.
//   C3 the checker's `--self-test` fails (one line added to the clone's copy of the checker, so the self-test exits 1 and the whole-tree run is unchanged)
//                                        -> exit non-zero, `pre-push: BLOCKED, the citation check's self-test exited`, the whole-tree run did not run (no `bare citations do not grow` line), the ref is absent.
//   C4 the Rule 99 ratchet refuses (one added `|| []` beside an outside read, the old harness's S2) -> exit non-zero, `RATCHET FAILED`, the ref is absent, and the citation check never started
//                                        (no `pre-push: document citations` line: the 35 s walk does not run behind a refusal).
//
// VARIANTS OF THE HOOK, each an edit of a COPY (an anchor must occur exactly once and change the text, or the harness ABORTS; `--anchors` checks that and exits). The scenarios each must turn red are DECLARED
// here from the mechanism, BEFORE THE FIRST RUN (2026-12-09), and compared EXACTLY, the control included (none red):
//   B0  the hook BEFORE the change (git show 0c89590b:scripts/pre-push)   -> C1 (no announcement, no checker line), C2 and C3 (the push goes through). C4 stays green: the old hook refused it too.
//   M1  the self-test never runs (`true` in its place)                     -> C3.
//   M2  the whole-tree check never runs (`true` in its place)              -> C1 (the checker's PASS line is gone) and C2 (the push goes through).
//   M3  a failing self-test does not stop the hook (its exit becomes `:`)  -> C3: the whole-tree run passes and the push goes through.
//   M4  a failing whole-tree run does not stop the push (`exit 0`)         -> C2.
//   M5  the whole-tree refusal does not name the CI step                   -> C2.
//   M6  the self-test refusal does not name the self-test                  -> C3.
//   M7  the announcement line is gone                                      -> C1.
//   M8  a refused ratchet falls through to the citation check (its exit removed) -> C4: the hook goes on, the citations pass, the last line exits 0.
//   E1  EQUIVALENT: the last line `exit 0` becomes `exit "$cstatus"` (cstatus is 0 on every path that reaches it) -> none; declared so that "not caught" is a statement.
// Coverage is printed in the proof's own last lines (Rule 91): scenarios as declared, variants as declared, anchors applied.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const flag = (n, d = null) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const RELAY_SRC = path.resolve(flag('--relay', path.join(REPO, '..', 'field-relay-nba')));
const OUT = flag('--out');
const ANCHORS_ONLY = argv.includes('--anchors');
const HOOK = fs.readFileSync(path.join(REPO, 'scripts', 'pre-push'), 'utf8');
const BEFORE_SHA = '0c89590b';
const count = (s, n) => (n === '' ? 0 : s.split(n).length - 1);
const sh = (cwd, cmd, args, opts = {}) => spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 240000, maxBuffer: 64 * 1024 * 1024, ...opts });
const git = (cwd, ...args) => sh(cwd, 'git', args);
const must = (r, what) => { if (r.status !== 0) { console.error(`SETUP FAILED: ${what}\n${(r.stdout || '') + (r.stderr || '')}`); process.exit(2); } return r; };

const HOOK_BEFORE = must(git(REPO, 'show', `${BEFORE_SHA}:scripts/pre-push`), `git show ${BEFORE_SHA}:scripts/pre-push`).stdout;
if (HOOK_BEFORE.includes('check-doc-citations') || HOOK_BEFORE === HOOK) { console.error(`ABORT: the hook at ${BEFORE_SHA} is not a hook without the citation check, or equals the one under test`); process.exit(3); }
if (!HOOK.includes('check-doc-citations.mjs --self-test')) { console.error('ABORT: scripts/pre-push in this working tree does not run the citation check, so there is nothing to prove'); process.exit(3); }

const VARIANTS = [
  { id: 'B0', what: `the hook before the change (${BEFORE_SHA})`, text: HOOK_BEFORE, declared: ['C1', 'C2', 'C3'] },
  { id: 'M1', what: 'the self-test never runs', edit: ['node scripts/check-doc-citations.mjs --self-test\ncstatus=$?', 'true\ncstatus=$?'], declared: ['C3'] },
  { id: 'M2', what: 'the whole-tree check never runs', edit: ['node scripts/check-doc-citations.mjs\ncstatus=$?', 'true\ncstatus=$?'], declared: ['C1', 'C2'] },
  { id: 'M3', what: 'a failing self-test does not stop the hook', edit: ['exit "$cstatus"\nfi\nnode scripts/check-doc-citations.mjs\ncstatus=$?', ':\nfi\nnode scripts/check-doc-citations.mjs\ncstatus=$?'], declared: ['C3'] },
  { id: 'M4', what: 'a failing whole-tree run does not stop the push', edit: ['exit "$cstatus"\nfi\nexit 0', 'exit 0\nfi\nexit 0'], declared: ['C2'] },
  { id: 'M5', what: 'the whole-tree refusal does not name the CI step', edit: [String.raw`the CI step \"Document citations are anchored, not just numbered\" fails on the same run; `, ''], declared: ['C2'] },
  { id: 'M6', what: 'the self-test refusal does not name the self-test', edit: ["the citation check's self-test exited", 'the citation check exited'], declared: ['C3'] },
  { id: 'M7', what: 'the announcement line is gone', edit: ['echo "pre-push: document citations, the CI step\'s own two commands (the walk of the whole tree took 34 s on 2026-12-09)"\n', ''], declared: ['C1'] },
  { id: 'M8', what: 'a refused ratchet falls through to the citation check', edit: ['(see the lines above). Bypass on purpose: git push --no-verify" >&2\n  exit "$status"\nfi\n', '(see the lines above). Bypass on purpose: git push --no-verify" >&2\nfi\n'], declared: ['C4'] },
  { id: 'E1', what: 'EQUIVALENT: the last line `exit 0` becomes `exit "$cstatus"`', edit: ['fi\nexit 0\n', 'fi\nexit "$cstatus"\n'], declared: [], equivalent: true },
];

// every anchor is checked BEFORE anything is cloned: a typo is never read as a result
let anchorProblems = 0;
for (const v of VARIANTS) {
  if (v.text !== undefined) continue;
  const [anchor, to] = v.edit;
  const n = count(HOOK, anchor);
  if (n !== 1 || HOOK.replace(anchor, () => to) === HOOK) { anchorProblems += 1; console.error(`ANCHOR PROBLEM ${v.id}: occurs ${n} times (must be 1) or changes nothing: ${JSON.stringify(anchor.slice(0, 90))}`); }
}
if (anchorProblems) process.exit(3);
if (ANCHORS_ONLY) { console.log(`all ${VARIANTS.filter((v) => v.edit).length} anchors occur once in scripts/pre-push and change it; B0 reads ${BEFORE_SHA} (${HOOK_BEFORE.split('\n').length} lines)`); process.exit(0); }

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'prepush-cit-'));
const BARE = path.join(TMP, 'remote.git');
const CLIENT = path.join(TMP, 'jubilant-bassoon');
const RELAY = path.join(TMP, 'field-relay-nba');
must(git(TMP, 'clone', '--bare', '-q', '--local', REPO, BARE), 'bare clone');
must(git(TMP, 'clone', '-q', '--local', BARE, CLIENT), 'client clone');
must(git(TMP, 'clone', '-q', '--local', RELAY_SRC, RELAY), 'relay clone');
for (const [k, v] of [['core.hooksPath', 'scripts'], ['user.email', 'proof@field.dev'], ['user.name', 'pre-push citation proof']]) must(git(CLIENT, 'config', k, v), `config ${k}`);
fs.appendFileSync(path.join(CLIENT, '.git', 'info', 'exclude'), 'scripts/pre-push\n');
// the clone tracks scripts/pre-push, and every variant overwrites it: hidden from status so the hook's NOTE does not count the variant as a change to what is pushed
sh(CLIENT, 'git', ['update-index', '--assume-unchanged', 'scripts/pre-push']);
const HOOKFILE = path.join(CLIENT, 'scripts', 'pre-push');
const setHook = (text) => { fs.writeFileSync(HOOKFILE, text); fs.chmodSync(HOOKFILE, 0o755); };
setHook(HOOK);
const mainSha = must(git(CLIENT, 'rev-parse', 'HEAD'), 'rev-parse').stdout.trim();
const budget = Number((fs.readFileSync(path.join(CLIENT, 'docs', 'citation-budget.txt'), 'utf8').match(/^\s*(\d+)\s*$/m) || [])[1]);
if (!Number.isSafeInteger(budget)) { console.error('SETUP FAILED: docs/citation-budget.txt holds no number'); process.exit(2); }

// prepared local branches (commits made with --no-verify: the pre-commit hook is not under test)
must(git(CLIENT, 'checkout', '-q', '-b', 'b-c2'), 'branch b-c2');
fs.writeFileSync(path.join(CLIENT, 'docs', 'zz-prepush-citation-proof.md'), `# proof fixture\n\n${Array.from({ length: budget + 1 }, (_, i) => `- bare citation number ${i + 1}: smoke.js:${i + 1}`).join('\n')}\n`);
must(git(CLIENT, 'add', 'docs/zz-prepush-citation-proof.md'), 'add c2 doc');
must(git(CLIENT, 'commit', '-q', '--no-verify', '-m', 'proof: more bare citations than the budget'), 'commit c2');
must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
must(git(CLIENT, 'checkout', '-q', '-b', 'b-c3'), 'branch b-c3');
const CHECKER = path.join(CLIENT, 'scripts', 'check-doc-citations.mjs');
const checkerText = fs.readFileSync(CHECKER, 'utf8');
const selfAnchor = "const SELF_TEST = process.argv.includes('--self-test')";
if (count(checkerText, selfAnchor) !== 1) { console.error(`ABORT: the checker's SELF_TEST line occurs ${count(checkerText, selfAnchor)} times (must be 1)`); process.exit(3); }
fs.writeFileSync(CHECKER, checkerText.replace(selfAnchor, () => `${selfAnchor}\nif (SELF_TEST) process.exit(1) // proof fixture: the self-test fails and the whole-tree run does not`));
must(git(CLIENT, 'commit', '-q', '--no-verify', '-am', 'proof: the checker self-test exits 1'), 'commit c3');
must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
must(git(CLIENT, 'checkout', '-q', '-b', 'b-c4'), 'branch b-c4');
const FIELD = path.join(CLIENT, 'src', 'legacy', 'field.js');
const original = fs.readFileSync(FIELD, 'utf8');
// assembled from parts: this file lives under outbox/, which the ratchet scans, so a literal collapse beside an outside read on ONE line here would be counted as a new site of this repo
const FIX_READ = "JSON.parse(localStorage.getItem('zz'))";
const FIX_COLLAPSE = `${'|'}${'| []'}`;
fs.writeFileSync(FIELD, `${original}\nconst __ratchetProof = ${FIX_READ} ${FIX_COLLAPSE};\n`);
must(git(CLIENT, 'commit', '-q', '--no-verify', '-am', 'proof: one added `|| []` above baseline'), 'commit c4');
must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');

const refMoved = (name) => git(BARE, 'rev-parse', '--verify', '-q', `refs/heads/${name}`).status === 0;
const push = (dst, src = 'HEAD') => { const t0 = Date.now(); const r = git(CLIENT, 'push', 'origin', `${src}:refs/heads/${dst}`); return { exit: r.status, ms: Date.now() - t0, out: (r.stdout || '') + (r.stderr || '') }; };

function scenarios(tag) {
  const res = {};
  { const dst = `${tag}-c1`; const p = push(dst);
    res.C1 = { ...p, moved: refMoved(dst), pass: p.exit === 0 && refMoved(dst) && p.out.includes('pre-push: document citations') && /PASS\s+bare citations do not grow/.test(p.out) }; }
  { const dst = `${tag}-c2`; must(git(CLIENT, 'checkout', '-q', 'b-c2'), 'checkout b-c2'); const p = push(dst); must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
    res.C2 = { ...p, moved: refMoved(dst), pass: p.exit !== 0 && !refMoved(dst) && /FAIL\s+bare citations do not grow/.test(p.out) && p.out.includes('pre-push: BLOCKED, the citation check exited') && p.out.includes('Document citations are anchored, not just numbered') }; }
  { const dst = `${tag}-c3`; must(git(CLIENT, 'checkout', '-q', 'b-c3'), 'checkout b-c3'); const p = push(dst); must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
    res.C3 = { ...p, moved: refMoved(dst), pass: p.exit !== 0 && !refMoved(dst) && p.out.includes("pre-push: BLOCKED, the citation check's self-test exited") && !/bare citations do not grow/.test(p.out) }; }
  { const dst = `${tag}-c4`; must(git(CLIENT, 'checkout', '-q', 'b-c4'), 'checkout b-c4'); const p = push(dst); must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
    res.C4 = { ...p, moved: refMoved(dst), pass: p.exit !== 0 && !refMoved(dst) && /RATCHET FAILED: jubilant-bassoon flagged \[\|\| \[\]\]/.test(p.out) && !p.out.includes('pre-push: document citations') }; }
  return res;
}
const failing = (res) => Object.entries(res).filter(([, v]) => !v.pass).map(([k]) => k);
const keep = (out) => out.split('\n').filter((l) => /RATCHET|pre-push:|ratchet OK|bare citations do not grow|PASS|FAIL/.test(l)).map((l) => l.trim().slice(0, 150)).join(' | ');

const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };
say(`# pre-push citation-check proof, ${new Date().toISOString()}. Client clone at ${mainSha.slice(0, 8)} (this repo's HEAD, with this working tree's scripts/pre-push as the hook under test), budget ${budget} (docs/citation-budget.txt), relay clone at ${must(git(RELAY, 'rev-parse', '--short', 'HEAD'), 'relay head').stdout.trim()}, every scenario a real \`git push\` to a bare repository, node ${process.version}.`);
const control = scenarios('control');
say('');
say('## control: the hook under test');
for (const [k, v] of Object.entries(control)) say(`${k}  ${v.pass ? 'AS-DECLARED' : 'MISMATCH   '}  exit=${v.exit}  ref ${v.moved ? 'CREATED' : 'absent'}  ${(v.ms / 1000).toFixed(1)} s  ${keep(v.out)}`);
let bad = Object.values(control).some((v) => !v.pass) ? 1 : 0;

say('');
say('## variants of the hook');
const rows = [];
for (const v of VARIANTS) {
  const text = v.text !== undefined ? v.text : HOOK.replace(v.edit[0], () => v.edit[1]);
  setHook(text);
  const res = scenarios(v.id.toLowerCase());
  const got = failing(res);
  const ok = JSON.stringify([...got].sort()) === JSON.stringify([...v.declared].sort());
  if (!ok) bad += 1;
  rows.push({ id: v.id, ok, equivalent: v.equivalent === true, declared: v.declared, observed: got });
  say(`${v.id.padEnd(3)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${v.what}${v.equivalent ? '  [equivalent: survives by design]' : ''}`);
  say(`      declared red: [${v.declared.join(', ')}]   observed red: [${got.join(', ')}]${ok ? '' : `   ${Object.entries(res).filter(([, r]) => !r.pass).map(([k, r]) => `${k}: exit=${r.exit} ${keep(r.out)}`).join(' // ')}`}`);
}
setHook(HOOK);
say('');
say('## the bare repository after the control run (refs/heads/control-*)');
for (const l of must(git(BARE, 'for-each-ref', '--format=%(refname) %(objectname:short)', 'refs/heads/control-*'), 'for-each-ref').stdout.trim().split('\n')) say(`  ${l}`);
say('');
const nonEq = VARIANTS.filter((v) => !v.equivalent).length;
const turned = rows.filter((r) => !r.equivalent && r.ok).length;
say(`coverage: ${Object.values(control).filter((v) => v.pass).length} of ${Object.keys(control).length} scenarios as declared on the hook under test (C1 clean, C2 over budget, C3 self-test fails, C4 ratchet refuses)`);
say(`coverage: ${rows.filter((r) => r.ok).length} of ${VARIANTS.length} variants as declared (${turned} of ${nonEq} non-equivalent ones turned exactly their declared scenarios red, B0 the hook before the change among them; ${rows.filter((r) => r.equivalent && r.ok).length} of ${VARIANTS.length - nonEq} equivalent ones survived as declared); every anchor occurred once and changed the hook before anything ran`);
say('NOT covered: the checker run by a tool other than git; a clone whose outbox/ is smaller or larger than this one (the cost is the walk); a pushed commit whose documents differ from the working tree the hook reads (the hook prints a NOTE for a dirty tree); Windows; the old ratchet scenarios S1 to S6 (outbox/pre-push-ratchet-mutation-2026-12-08.mjs covers them, and its run on this hook is the file named in the commit).');
fs.rmSync(TMP, { recursive: true, force: true });
if (OUT) fs.writeFileSync(OUT, `${lines.join('\n')}\n`);
process.exit(bad === 0 ? 0 : 1);
