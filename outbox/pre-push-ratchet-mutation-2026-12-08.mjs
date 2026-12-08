#!/usr/bin/env node
// Proof for scripts/pre-push, the Rule 99 ratchet before the push (docs/CC-CMD-2026-12-07-ratchet-before-push.md, Tasks 3 and 4). Rule 90: the hook is trusted only for what its mutants turned red.
//
//   node outbox/pre-push-ratchet-mutation-2026-12-08.mjs [--relay <path to a field-relay-nba checkout>] [--out <proof file>]      (from the repo root; no network)
//
// WHAT IT BUILDS. In a temp directory: `remote.git` (a bare clone of this repo), `jubilant-bassoon` (a clone of it, with `core.hooksPath` = `scripts`, this working tree's scripts/pre-push copied in and
// kept out of `git status` by .git/info/exclude) and `field-relay-nba` (a clone of the relay checkout). The directory names matter: the ratchet names a repo by its directory's name, and `--require` names the relay's.
// Every scenario is a REAL `git push` from that clone to the bare repository, and the proof is the bare repository's refs: a refused push leaves its ref absent, an accepted one creates it.
//   S1 clean trees                                               -> exit 0, the ref is created.
//   S2 one added `|| []` in src/legacy/field.js (checked out; on a line that also reads from outside, `JSON.parse(localStorage.getItem(..)) || []`: the ratchet counts a collapse only beside such a read. The first run used
//      `(window.__zz || [])`, which the ratchet correctly calls clean, so S2 failed in the control and every mutant; that run is kept as outbox/pre-push-ratchet-mutation-first-run-2026-12-08.txt)     -> exit non-zero, the ratchet's rise line `RATCHET FAILED: jubilant-bassoon flagged [|| []]`, the ref is absent.
//   S3 ../field-relay-nba moved away                              -> exit non-zero, `pre-push: REFUSED` and the missing path in the output, the ref is absent.
//   S4 src/legacy/field.js renamed, so `--require=src/legacy/field.js` misses (the CC-CMD's "pattern removed": the same mechanism; every `|| []` site of a 2 MB file cannot be removed)
//                                                                 -> exit non-zero, `RATCHET NOT EVALUATED`, the ref is absent.
//   S5 (extra, the hook's own NOTE) an untracked file in the client -> exit 0, the ref is created, and the output says `pre-push: NOTE` with `1 changed file(s)`.
//   S6 (extra) pushing a branch that is not the checked-out HEAD   -> exit 0, the ref is created, and the NOTE names that ref.
//
// MUTANTS of the hook, each an edit of a COPY (anchor must occur exactly once and change the text, or the harness ABORTS). The scenarios each must turn red are DECLARED here from the mechanism, before the
// first run, and compared EXACTLY:
//   (S5 and S6 expect a clean exit 0 like S1, so they follow S1 wherever a clean push stops exiting 0: H1, H2, H4, H5. The first draft of these declarations left them out; that was found by re-reading
//   the scenarios' predicates BEFORE the first run, and is the only edit made to the declared sets.)
//   H1  the relay root dropped from the invocation        -> S1, S2, S5, S6: the relay's --require misses, so the run is NOT EVALUATED (exit 1 for a clean push, and no rise line for S2). S3 stops at the refusal, S4 already is NOT EVALUATED.
//   H2  `--require=field-relay-nba/src/index.js` dropped   -> S1, S2, S5, S6: the relay root has no --require hitting it, the same.
//   H3  the exit status swallowed (`exit 0`)               -> S2, S4: the push goes through. S3's refusal has its own exit, S1/S5/S6 expect 0.
//   H4  the relay baseline dropped                         -> S1, S5, S6: `repo field-relay-nba was scanned and has no baseline` is a problem, so a clean push exits 1. S2 still prints its rise line and exits non-zero.
//   H5  the invocation's relay path pointed at ../field-relay-nbx -> S1, S2, S5, S6: a root that does not exist scans nothing, so the relay's --require misses (NOT EVALUATED); S4 already is.
//   H6  the refusal exits 0                                -> S3: the push goes through.
//   H7  the refusal does not name the path                 -> S3.
//   H8  the relay-checkout test removed                    -> S3: the ratchet runs on a missing root and is NOT EVALUATED, exit non-zero, but there is no `pre-push: REFUSED`.
//   H9  the ratchet never runs (`true` in its place)       -> S2, S4.
//   H10 the NOTE ignores a dirty tree                      -> S5.
//   H11 the NOTE ignores a pushed ref that is not HEAD     -> S6.
//   E1  EQUIVALENT: `cd "$REPO" || exit 1` -> `cd "$REPO"`  the cd cannot fail in any scenario; declared so that "not caught" is a statement.
// Coverage is printed in the proof's own last lines (Rule 91): scenarios as declared, mutants as declared, anchors applied.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const flag = (n, d = null) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const RELAY_SRC = path.resolve(flag('--relay', path.join(REPO, '..', 'field-relay-nba')));
const OUT = flag('--out');
const HOOK = fs.readFileSync(path.join(REPO, 'scripts', 'pre-push'), 'utf8');
const count = (s, n) => (n === '' ? 0 : s.split(n).length - 1);

const MUTANTS = [
  { id: 'H1', what: 'the relay root dropped from the invocation', edit: ['node scripts/check-absence-collapse.mjs . ../field-relay-nba \\\n', 'node scripts/check-absence-collapse.mjs . \\\n'], declared: ['S1', 'S2', 'S5', 'S6'] },
  { id: 'H2', what: '--require=field-relay-nba/src/index.js dropped', edit: ['--require=src/legacy/field.js --require=field-relay-nba/src/index.js \\\n', '--require=src/legacy/field.js \\\n'], declared: ['S1', 'S2', 'S5', 'S6'] },
  { id: 'H3', what: 'the exit status swallowed', edit: ['exit "$status"', 'exit 0'], declared: ['S2', 'S4'] },
  { id: 'H4', what: 'the relay baseline dropped', edit: ['  --baseline=docs/absence-collapse-baseline.json \\\n  --baseline=../field-relay-nba/docs/absence-collapse-baseline.json\n', '  --baseline=docs/absence-collapse-baseline.json\n'], declared: ['S1', 'S5', 'S6'] },
  { id: 'H5', what: "the invocation's relay path pointed at ../field-relay-nbx", edit: ['check-absence-collapse.mjs . ../field-relay-nba \\', 'check-absence-collapse.mjs . ../field-relay-nbx \\'], declared: ['S1', 'S2', 'S5', 'S6'] },
  { id: 'H6', what: 'the refusal exits 0', edit: ['git push --no-verify" >&2\n  exit 1\nfi\n\nhead=', 'git push --no-verify" >&2\n  exit 0\nfi\n\nhead='], declared: ['S3'] },
  { id: 'H7', what: 'the refusal does not name the path', edit: ['and $RELAY is not one.', 'and the sibling is not one.'], declared: ['S3'] },
  { id: 'H8', what: 'the relay-checkout test removed', edit: ['if ! git -C "$RELAY" rev-parse --is-inside-work-tree >/dev/null 2>&1; then', 'if false; then'], declared: ['S3'] },
  { id: 'H9', what: 'the ratchet never runs', edit: ['node scripts/check-absence-collapse.mjs . ../field-relay-nba \\', 'true . ../field-relay-nba \\'], declared: ['S2', 'S4'] },
  { id: 'H10', what: 'the NOTE ignores a dirty tree', edit: ['[ "$changed" != "0" ] || [ -n "$differs" ]', '[ -n "$differs" ]'], declared: ['S5'] },
  { id: 'H11', what: 'the NOTE ignores a pushed ref that is not HEAD', edit: ['differs="$differs $lref"', ':'], declared: ['S6'] },
  { id: 'E1', what: 'EQUIVALENT: `cd "$REPO" || exit 1` without the exit', edit: ['cd "$REPO" || exit 1\nRELAY=', 'cd "$REPO"\nRELAY='], declared: [], equivalent: true },
];

const sh = (cwd, cmd, args, opts = {}) => spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024, ...opts });
const git = (cwd, ...args) => sh(cwd, 'git', args);
const must = (r, what) => { if (r.status !== 0) { console.error(`SETUP FAILED: ${what}\n${(r.stdout || '') + (r.stderr || '')}`); process.exit(2); } return r; };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'prepush-'));
const BARE = path.join(TMP, 'remote.git');
const CLIENT = path.join(TMP, 'jubilant-bassoon');
const RELAY = path.join(TMP, 'field-relay-nba');
const AWAY = path.join(TMP, 'field-relay-nba.away');
must(git(TMP, 'clone', '--bare', '-q', '--local', REPO, BARE), 'bare clone');
must(git(TMP, 'clone', '-q', '--local', BARE, CLIENT), 'client clone');
must(git(TMP, 'clone', '-q', '--local', RELAY_SRC, RELAY), 'relay clone');
for (const [k, v] of [['core.hooksPath', 'scripts'], ['user.email', 'proof@field.dev'], ['user.name', 'pre-push proof']]) must(git(CLIENT, 'config', k, v), `config ${k}`);
fs.appendFileSync(path.join(CLIENT, '.git', 'info', 'exclude'), 'scripts/pre-push\n');
// Once scripts/pre-push is committed the clone TRACKS it, and every mutant overwrites it: `git status` would then count the mutated hook as a changed file and S5's "1 changed file(s)" would read 2 for
// every mutant. (The first run of the committed hook printed exactly that: S5 red in H3, H6, H9, H11 and E1, none of them declared.) The mutated hook is not a change to what is pushed, so it is hidden from status.
sh(CLIENT, 'git', ['update-index', '--assume-unchanged', 'scripts/pre-push']);
const HOOKFILE = path.join(CLIENT, 'scripts', 'pre-push');
const setHook = (text) => { fs.writeFileSync(HOOKFILE, text); fs.chmodSync(HOOKFILE, 0o755); };
setHook(HOOK);
const mainSha = must(git(CLIENT, 'rev-parse', 'HEAD'), 'rev-parse').stdout.trim();

// prepared local branches (commits made with --no-verify: the pre-commit hook is not under test)
const FIELD = path.join(CLIENT, 'src', 'legacy', 'field.js');
const original = fs.readFileSync(FIELD, 'utf8');
must(git(CLIENT, 'checkout', '-q', '-b', 'b-s2'), 'branch b-s2');
// The fixture is assembled from parts: this file lives under outbox/, which the ratchet scans, so a literal collapse beside an outside read on ONE line here would be counted as a new site of this repo
// (the hook refused this file's own first commit for exactly that). The assembled line in the clone's field.js is `... = JSON.parse(localStorage.getItem('zz')) || [];`.
const FIX_READ = "JSON.parse(localStorage.getItem('zz'))";
const FIX_COLLAPSE = `${'|'}${'| []'}`;
fs.writeFileSync(FIELD, `${original}\nconst __ratchetProof = ${FIX_READ} ${FIX_COLLAPSE};\n`);
must(git(CLIENT, 'commit', '-q', '--no-verify', '-am', 'proof: one added `|| []` above baseline'), 'commit s2');
must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
must(git(CLIENT, 'checkout', '-q', '-b', 'b-s4'), 'branch b-s4');
must(git(CLIENT, 'mv', 'src/legacy/field.js', 'src/legacy/field-moved.js'), 'git mv');
must(git(CLIENT, 'commit', '-q', '--no-verify', '-m', 'proof: field.js renamed so its --require misses'), 'commit s4');
must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
must(git(CLIENT, 'branch', 'other', 'HEAD~1'), 'branch other');

const refMoved = (name) => git(BARE, 'rev-parse', '--verify', '-q', `refs/heads/${name}`).status === 0;
const push = (dst, src = 'HEAD') => { const r = git(CLIENT, 'push', 'origin', `${src}:refs/heads/${dst}`); return { exit: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const relayPathNamed = `${CLIENT}/../field-relay-nba`;

function scenarios(tag) {
  const res = {};
  { const dst = `${tag}-s1`; const p = push(dst); res.S1 = { ...p, moved: refMoved(dst), pass: p.exit === 0 && refMoved(dst) }; }
  { const dst = `${tag}-s2`; must(git(CLIENT, 'checkout', '-q', 'b-s2'), 'checkout b-s2'); const p = push(dst); must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
    res.S2 = { ...p, moved: refMoved(dst), pass: p.exit !== 0 && /RATCHET FAILED: jubilant-bassoon flagged \[\|\| \[\]\]/.test(p.out) && !refMoved(dst) }; }
  { const dst = `${tag}-s3`; fs.renameSync(RELAY, AWAY); let p; try { p = push(dst); } finally { fs.renameSync(AWAY, RELAY); }
    res.S3 = { ...p, moved: refMoved(dst), pass: p.exit !== 0 && p.out.includes('pre-push: REFUSED') && p.out.includes(relayPathNamed) && !refMoved(dst) }; }
  { const dst = `${tag}-s4`; must(git(CLIENT, 'checkout', '-q', 'b-s4'), 'checkout b-s4'); const p = push(dst); must(git(CLIENT, 'checkout', '-q', 'main'), 'checkout main');
    res.S4 = { ...p, moved: refMoved(dst), pass: p.exit !== 0 && p.out.includes('RATCHET NOT EVALUATED') && !refMoved(dst) }; }
  { const dst = `${tag}-s5`; const f = path.join(CLIENT, 'untracked-proof.txt'); fs.writeFileSync(f, 'x\n'); let p; try { p = push(dst); } finally { fs.rmSync(f); }
    res.S5 = { ...p, moved: refMoved(dst), pass: p.exit === 0 && refMoved(dst) && p.out.includes('pre-push: NOTE') && /with 1 changed file\(s\)/.test(p.out) }; }
  { const dst = `${tag}-s6`; const p = push(dst, 'other');
    res.S6 = { ...p, moved: refMoved(dst), pass: p.exit === 0 && refMoved(dst) && p.out.includes('pre-push: NOTE') && p.out.includes('refs/heads/other') }; }
  return res;
}
const failing = (res) => Object.entries(res).filter(([, v]) => !v.pass).map(([k]) => k);

const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };
say(`# pre-push ratchet proof, ${new Date().toISOString()}. Client clone at ${mainSha.slice(0, 8)} (this repo's HEAD), relay clone at ${must(git(RELAY, 'rev-parse', '--short', 'HEAD'), 'relay head').stdout.trim()}, every scenario a real \`git push\` to a bare repository.`);
const control = scenarios('control');
say('');
say('## control: the hook as committed');
for (const [k, v] of Object.entries(control)) say(`${k}  ${v.pass ? 'AS-DECLARED' : 'MISMATCH   '}  exit=${v.exit}  ref ${v.moved ? 'CREATED' : 'absent'}  ${v.out.split('\n').filter((l) => /RATCHET|pre-push:|ratchet OK/.test(l)).map((l) => l.trim()).join(' | ').slice(0, 260)}`);
const core = ['S1', 'S2', 'S3', 'S4'];
const coreOk = core.filter((k) => control[k].pass).length;
let bad = Object.values(control).some((v) => !v.pass) ? 1 : 0;

say('');
say('## mutants of the hook');
let applied = 0;
const mrows = [];
for (const m of MUTANTS) {
  const [anchor, to] = m.edit;
  const n = count(HOOK, anchor);
  if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 80))}`); process.exit(3); }
  const text = HOOK.replace(anchor, () => to);
  if (text === HOOK) { console.error(`ABORT ${m.id}: the edit changed nothing`); process.exit(3); }
  applied += 1;
  setHook(text);
  const res = scenarios(m.id.toLowerCase());
  const got = failing(res);
  const ok = JSON.stringify(got.sort()) === JSON.stringify([...m.declared].sort());
  if (!ok) bad += 1;
  mrows.push({ id: m.id, what: m.what, declared: m.declared, observed: got, ok, equivalent: m.equivalent === true });
  say(`${m.id.padEnd(4)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  say(`      declared red: [${m.declared.join(', ')}]   observed red: [${got.join(', ')}]`);
}
setHook(HOOK);
// the proof the CC-CMD names: the bare repository's refs after the control run
say('');
say('## the bare repository after the control run (refs/heads/control-*)');
for (const l of must(git(BARE, 'for-each-ref', '--format=%(refname) %(objectname:short)', 'refs/heads/control-*'), 'for-each-ref').stdout.trim().split('\n')) say(`  ${l}`);
say('');
const nonEq = MUTANTS.filter((m) => !m.equivalent).length;
const caught = mrows.filter((r) => !r.equivalent && r.ok).length;
say(`coverage: ${coreOk} of ${core.length} scenarios as declared (S1 to S4, the CC-CMD's); ${Object.values(control).filter((v) => v.pass).length} of ${Object.keys(control).length} including the hook's own NOTE (S5, S6)`);
say(`coverage: ${mrows.filter((r) => r.ok).length} of ${MUTANTS.length} mutants as declared (${MUTANTS.length - applied} not applied); ${caught} of ${nonEq} non-equivalent mutants turned exactly their declared scenarios red; ${mrows.filter((r) => r.equivalent).length} equivalent survivor declared`);
say('NOT covered: a relay checkout at another commit than its origin/main; a push from a machine whose relay checkout is dirty; Windows; the hook run by a tool other than git (no stdin).');
fs.rmSync(TMP, { recursive: true, force: true });
if (OUT) fs.writeFileSync(OUT, `${lines.join('\n')}\n`);
process.exit(bad === 0 ? 0 : 1);
