#!/usr/bin/env node
// Rule 90 for scripts/check-ambient-first-render.mjs. Mutation A1 is the defect
// exactly as commit 5c1e83b shipped it (the fixed 1200 ms ambient-panel render
// removed, leaving one render chained on initFIELDBrief). A check that cannot go
// red on the regression it was written for is worth nothing, and this one existed
// only after the regression.
//
// Anchor discipline, as in scripts/mutate-v2-section-inject.mjs: exactly one
// match asserted, the replacement confirmed in field.js AND in index.html after
// sync, `git checkout --` to restore. A NOT CAUGHT with nothing mutated is worse
// than no test.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const SRC = 'src/legacy/field.js';
const sh = (c, a) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const dirty = sh('git', ['status', '--porcelain', '--', SRC, 'index.html']).trim();
if (dirty) { console.error(`FAIL — working tree is dirty; refusing to mutate.\n${dirty}`); process.exit(1); }

const FIRST = "  setTimeout(()=>{ if(!_apRenderedByBrief) renderAmbientPanel(); }, 1200); // safety net: a render by 1.2s whatever the brief chain and the #field-brief observer do\n";

const MUTATIONS = [
  { name: 'A1  the 1200 ms first render is removed — the defect exactly as 5c1e83b shipped it',
    anchor: FIRST,
    replace: "  // (mutation A1: the first-render timer is gone)\n",
    expect: 'the brief never returns: the panel renders at 1200 ms, and only once' },
  { name: 'A2  the 1200 ms render is unconditional — the duplicate is back',
    anchor: "if(!_apRenderedByBrief) renderAmbientPanel(); }, 1200);",
    replace: "renderAmbientPanel(); }, 1200);",
    expect: 'the brief returns at 1100 ms: one render, at 1100 ms (the 1200 ms one is skipped)' },
  { name: 'A3  a returning brief does not mark the panel rendered — it renders twice',
    anchor: ".then(()=>{ _apRenderedByBrief = true; renderAmbientPanel(); })",
    replace: ".then(()=>{ renderAmbientPanel(); })",
    expect: 'the brief returns at 1100 ms: one render, at 1100 ms (the 1200 ms one is skipped)' },
  { name: 'A4  a failed brief no longer renders the panel',
    anchor: "_apRenderedByBrief = true; renderAmbientPanel(); // render ambient panel even if brief fails",
    replace: "_apRenderedByBrief = true; // render ambient panel even if brief fails",
    expect: 'the brief fails at 1500 ms: renders at 1200 ms and 1500 ms (the panel renders even if the brief fails)' },
  { name: 'A5  the first render slips to 3000 ms',
    anchor: "}, 1200); // safety net: a render by 1.2s whatever the brief chain and the #field-brief observer do",
    replace: "}, 3000); // safety net: a render by 1.2s whatever the brief chain and the #field-brief observer do",
    expect: 'the brief never returns: the panel renders at 1200 ms, and only once' },
  { name: 'A6  the badge pass is split again — the arbitrage bar back at 400 ms (the pre-5c1e83b timers)',
    anchor: "renderArbitrageBar(); }, 300);",
    replace: "}, 300); setTimeout(renderArbitrageBar, 400);",
    expect: 'renderArbitrageBar runs once, at 300 ms' },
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
  try { out = sh('node', ['scripts/check-ambient-first-render.mjs']); }
  catch (e) { code = e.status ?? 1; out = `${e.stdout || ''}${e.stderr || ''}`; }
  sh('git', ['checkout', '--', SRC, 'index.html']);

  if (code === 0) { bad++; console.error(`  NOT CAUGHT  ${m.name}\n          check-ambient-first-render still passed.`); }
  else if (!(out.match(/^ {2}FAIL {2}.*$/gm) || []).some(l => l.includes(m.expect))) {
    bad++; console.error(`  WRONG REASON  ${m.name}\n          failed, but no FAIL line for "${m.expect}". Output:\n${out}`);
  } else {
    const n = (out.match(/^ {2}FAIL {2}/gm) || []).length;
    console.log(`  caught  ${m.name}\n          by "${m.expect}" (${n} assertion(s) went red)`);
  }
}

const post = sh('git', ['status', '--porcelain', '--', SRC, 'index.html']).trim();
if (post) { console.error(`FAIL — tree not restored:\n${post}`); process.exit(1); }
console.log(`\nran ${MUTATIONS.length} mutation(s) against scripts/check-ambient-first-render.mjs; each asserted its `
          + `anchor unique and its replacement present in index.html before the verdict; tree restored clean`);
if (bad) { console.error(`FAIL — ${bad} mutation(s) not caught or not applied.`); process.exit(1); }
console.log('PASS');
