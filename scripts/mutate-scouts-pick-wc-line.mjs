#!/usr/bin/env node
// Rule 90 for scripts/check-scouts-pick-wc-line.mjs. Mutation W1 is the defect exactly as
// commit b072af9 shipped it (a trailing space added to the regex inside a moved block). A
// check that cannot go red on the regression it was written for is worth nothing, and this
// one existed only after the regression.
//
// Anchor discipline, as in scripts/mutate-v2-section-inject.mjs: exactly one match asserted,
// the replacement confirmed in field.js AND in index.html after sync, `git checkout --` to
// restore. A NOT CAUGHT with nothing mutated is worse than no test.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const SRC = 'src/legacy/field.js';
const sh = (c, a) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const dirty = sh('git', ['status', '--porcelain', '--', SRC, 'index.html']).trim();
if (dirty) { console.error(`FAIL — working tree is dirty; refusing to mutate.\n${dirty}`); process.exit(1); }

const LINE = "const wcLine = isWCGame && /MD[23]/.test(topPick.league||'')";

const MUTATIONS = [
  { name: 'W1  a trailing space in the regex — the defect exactly as b072af9 shipped it',
    anchor: LINE,
    replace: "const wcLine = isWCGame && /MD[23] /.test(topPick.league||'')",
    expect: 'real MD strings is accepted' },
  { name: 'W2  only the final matchday — /MD3/',
    anchor: LINE,
    replace: "const wcLine = isWCGame && /MD3/.test(topPick.league||'')",
    expect: 'a second-matchday string, as the data would write it, is accepted' },
  { name: 'W3  anchored at the end — a token with text after it is rejected',
    anchor: LINE,
    replace: "const wcLine = isWCGame && /MD[23]$/.test(topPick.league||'')",
    expect: 'a token with text after it is accepted' },
  { name: 'W4  accepts any league — the first matchday would claim advancement too',
    anchor: LINE,
    replace: "const wcLine = isWCGame && /./.test(topPick.league||'')",
    expect: 'a first-matchday string is not (no advancement on the line yet)' },
];

let bad = 0;
for (const m of MUTATIONS) {
  const before = fs.readFileSync(SRC, 'utf8');
  const hits = before.split(m.anchor).length - 1;
  if (hits !== 1) {
    bad++; console.error(`  ANCHOR  ${m.name}\n          anchor occurs ${hits} time(s), expected 1. NOTHING WAS MUTATED — harness defect, not a result.`);
    continue;
  }
  fs.writeFileSync(SRC, before.replace(m.anchor, m.replace));
  let syncErr = '';
  try { sh('node', ['scripts/sync-source.mjs']); } catch (e) { syncErr = String(e.stdout || e.message); }
  const applied = fs.readFileSync(SRC, 'utf8').includes(m.replace)
               && fs.readFileSync('index.html', 'utf8').includes(m.replace.trim().split('\n')[0]);
  if (!applied) {
    bad++; console.error(`  NOTAPPLIED  ${m.name}\n          did not reach index.html. ${syncErr}`);
    sh('git', ['checkout', '--', SRC, 'index.html']); continue;
  }

  let out = '', code = 0;
  try { out = sh('node', ['scripts/check-scouts-pick-wc-line.mjs']); }
  catch (e) { code = e.status ?? 1; out = `${e.stdout || ''}${e.stderr || ''}`; }
  sh('git', ['checkout', '--', SRC, 'index.html']);

  if (code === 0) { bad++; console.error(`  NOT CAUGHT  ${m.name}\n          check-scouts-pick-wc-line still passed.`); }
  else if (!(out.match(/^ {2}FAIL {2}.*$/gm) || []).some(l => l.includes(m.expect))) {
    bad++; console.error(`  WRONG REASON  ${m.name}\n          failed, but no FAIL line for "${m.expect}". Output:\n${out}`);
  } else {
    const n = (out.match(/^ {2}FAIL {2}/gm) || []).length;
    console.log(`  caught  ${m.name}\n          by "${m.expect}" (${n} assertion(s) went red)`);
  }
}

const post = sh('git', ['status', '--porcelain', '--', SRC, 'index.html']).trim();
if (post) { console.error(`FAIL — tree not restored:\n${post}`); process.exit(1); }
console.log(`\nran ${MUTATIONS.length} mutation(s) against scripts/check-scouts-pick-wc-line.mjs; each asserted its `
          + `anchor unique and its replacement present in index.html before the verdict; tree restored clean`);
if (bad) { console.error(`FAIL — ${bad} mutation(s) not caught or not applied.`); process.exit(1); }
console.log('PASS');
