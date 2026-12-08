#!/usr/bin/env node
// Mutation proof for the judge in scripts/featured-line-probe.mjs (Rule 90): each edit of judgeViewport or summarize must turn exactly its declared self-test rows red.
//
//   node scripts/mutate-featured-line-probe.mjs [--json-out <path>]      (from the repo root; no network, no browser)
//
// Each mutant is an edit of a scratch COPY of the probe, run with `--self-test`; the repo's file is never touched. Every anchor must occur exactly once and every edit must change the text, or the harness
// ABORTS. The rows a mutant must name are DECLARED here, from the mechanism, BEFORE the first run, and compared EXACTLY (the set, not a count); a mismatch is investigated, not re-declared.
// Rows: J01 to J10 judge one reading at one viewport, S01 to S04 summarize four. Readings are {cards, featuredWithLine, featuredLinesShown, rightNowShown, notAllRules}.
//   K1  the state check dropped (only Right Now's display is compared)          -> J02, J03, J08, S04: a line shown where it must be hidden (J02), hidden where it must be shown (J03) and half shown (J08)
//                                                                                   all agree with Right Now's display, so they read as designed; S04 holds a J03-like reading.
//   K2  Right Now's display no longer compared                                 -> J05: the only row whose line state is right and whose Right Now display is wrong.
//   K3  the no-featured-line verdict removed                                    -> J06, S02: a slate with no featured line falls into the state check and reads not-as-designed.
//   K4  the no-cards verdict removed                                            -> J07: no cards reads no-featured-line.
//   K5  the not-all count is never a failure                                    -> J09, S03.
//   K6  done when at least one viewport is as designed (not all four)           -> S02, S04: three as-designed count as done. S03 stays false through its not-all failure.
//   K7  ok when no not-all failure (a viewport not as designed is forgiven)     -> S04.
//   K8  the verdict inverted (asDesigned reads as not-as-designed)              -> J01, J02, J03, J04, J05, J08, J09, J10, S01, S02: every row whose verdict is one of the two flips. J06 and J07 return earlier. S03 and S04 flip to the same
//                                                                                   ok and done values (false and false), so they stay green: the rows a flip cannot reach.
//   K9  half-shown counts as all shown                                          -> J08.
//   E1  `as === judged.length` -> `as >= judged.length`: equivalent, `as` never exceeds the length. Declared so that "not caught" is a statement.
// Coverage is printed in the result's own last line (Rule 91).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const OUT = argv.indexOf('--json-out') >= 0 ? argv[argv.indexOf('--json-out') + 1] : null;
const SRC = fs.readFileSync(path.join(REPO, 'scripts', 'featured-line-probe.mjs'), 'utf8');
const A = {
  state: "state === (vp.wantFeaturedLine ? 'all' : 'none') && ",
  rn: ' && r.rightNowShown === vp.wantRightNow',
  feat: "  if (r.featuredWithLine === 0) return { verdict: 'no-featured-line', notAll };\n",
  cards: "  if (r.cards === 0) return { verdict: 'no-cards', notAll };\n",
  notAll: "r.notAllRules === 0 ? 'ok' : 'fail'",
  done: 'as === judged.length && notAllFail === 0',
  ok: 'ok: not === 0 && notAllFail === 0',
  verdict: "verdict: asDesigned ? 'as-designed' : 'not-as-designed'",
  mixed: "r.featuredLinesShown === r.featuredWithLine ? 'all' : 'mixed'",
};
const MUTANTS = [
  { id: 'K1', what: 'the state check dropped', edit: [A.state, ''], declared: ['J02', 'J03', 'J08', 'S04'] },
  { id: 'K2', what: "Right Now's display no longer compared", edit: [A.rn, ''], declared: ['J05'] },
  { id: 'K3', what: 'the no-featured-line verdict removed', edit: [A.feat, ''], declared: ['J06', 'S02'] },
  { id: 'K4', what: 'the no-cards verdict removed', edit: [A.cards, ''], declared: ['J07'] },
  { id: 'K5', what: 'the not-all count is never a failure', edit: [A.notAll, "'ok'"], declared: ['J09', 'S03'] },
  { id: 'K6', what: 'done when at least one viewport is as designed', edit: [A.done, 'as >= 1 && notAllFail === 0'], declared: ['S02', 'S04'] },
  { id: 'K7', what: 'ok ignores a viewport not as designed', edit: [A.ok, 'ok: notAllFail === 0'], declared: ['S04'] },
  { id: 'K8', what: 'the verdict inverted', edit: [A.verdict, "verdict: asDesigned ? 'not-as-designed' : 'as-designed'"], declared: ['J01', 'J02', 'J03', 'J04', 'J05', 'J08', 'J09', 'J10', 'S01', 'S02'] },
  { id: 'K9', what: 'half-shown counts as all shown', edit: [A.mixed, "'all'"], declared: ['J08'] },
  { id: 'E1', what: '`as === judged.length` -> `as >= judged.length`', edit: [A.done, 'as >= judged.length && notAllFail === 0'], declared: [], equivalent: true },
];
const count = (s, n) => s.split(n).length - 1;
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flp-'));
const run = (id, text) => {
  const f = path.join(dir, `${id}.mjs`);
  fs.writeFileSync(f, text);
  const r = spawnSync(process.execPath, [f, '--self-test'], { encoding: 'utf8', timeout: 60000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const m = out.match(/self-test: (\d+) of (\d+) rows as designed/);
  return { rows: [...out.matchAll(/^NOT AS DESIGNED: ([JS]\d\d)\b/gm)].map((x) => x[1]), parsed: !!m, total: m ? Number(m[2]) : null, passed: m ? Number(m[1]) : null };
};
const control = run('control', SRC);
const controlOk = control.parsed && control.rows.length === 0 && control.passed === control.total;
console.log(`control   ${controlOk ? 'AS-DECLARED' : 'MISMATCH'}  ${control.passed} of ${control.total} rows as designed`);
let bad = controlOk ? 0 : 1;
const results = [{ id: 'control', ok: controlOk }];
for (const m of MUTANTS) {
  const [anchor, to] = m.edit;
  const n = count(SRC, anchor);
  if (n !== 1) { console.log(`ABORT ${m.id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 80))}`); process.exit(2); }
  const text = SRC.replace(anchor, () => to);
  if (text === SRC) { console.log(`ABORT ${m.id}: the edit changed nothing`); process.exit(2); }
  const r = run(m.id, text);
  const ok = r.parsed && same(r.rows, m.declared);
  if (!ok) bad += 1;
  console.log(`${m.id.padEnd(9)} ${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.equivalent ? '  [equivalent mutant: survives by design]' : ''}`);
  console.log(`          declared: [${m.declared.join(', ')}]`);
  console.log(`          observed: [${r.rows.join(', ')}]`);
  results.push({ id: m.id, what: m.what, declared: m.declared, observed: r.rows, ok, equivalent: m.equivalent === true });
}
fs.rmSync(dir, { recursive: true, force: true });
const caught = results.filter((r) => r.id !== 'control' && !r.equivalent && r.ok).length;
const nonEq = MUTANTS.filter((m) => !m.equivalent).length;
const line = `coverage: ${results.length} of ${MUTANTS.length + 1} runs (${MUTANTS.length} mutants, 1 control); anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length}; ${results.filter((r) => r.ok).length} of ${results.length} behaved exactly as declared; ${caught} of ${nonEq} non-equivalent mutants turned exactly their declared rows red; ${results.filter((r) => r.equivalent).length} equivalent survivor declared`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-08', method: 'node over mutated scratch copies of scripts/featured-line-probe.mjs, --self-test', coverage: line, results }, null, 1)}\n`);
process.exit(bad === 0 ? 0 : 1);
