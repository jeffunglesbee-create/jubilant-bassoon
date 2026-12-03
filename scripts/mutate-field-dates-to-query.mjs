#!/usr/bin/env node
// Rule 90 for scripts/check-field-dates-to-query.mjs. Mutation 1 is the defect
// exactly as commit 821eab4 shipped it (the slate day read from TODAY_ISO, which
// is assigned once at page load) and mutation 2 is its second half (the ET date
// returned as `utcDate`). A check that cannot go red on the regression it was
// written for is worth nothing, and this one existed only after the regression.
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

const ACTIVE = "  const activeDate = fieldTodayIso(new Date());";
const UTCDATE = "utcDate: new Date().toISOString().slice(0, 10), etHour: et.hour };";
const GUARD = "if (gameUtcDate !== date && gameUtcDate !== etDate) return;";

const MUTATIONS = [
  { name: 'D1  the slate day is read from TODAY_ISO again — a tab open across 04:00 ET polls the old day (821eab4)',
    anchor: ACTIVE,
    replace: "  const activeDate = (typeof TODAY_ISO === 'string' && TODAY_ISO) ? TODAY_ISO : et.date;",
    expect: 'loaded 15:00 ET Dec 2, polling at 11:00 ET Dec 3, it asks for Dec 3' },
  { name: 'D2  utcDate is the ET date again — evening finals are dropped by the guard (821eab4)',
    anchor: UTCDATE,
    replace: "utcDate: et.date, etHour: et.hour };",
    expect: '22:30 ET: an 8pm ET game (01:00Z Dec 3) that has gone final is KEPT' },
  { name: 'D3  the slate day is the ET calendar date — 00:00-04:00 ET polls tomorrow (the CC-CMD defect)',
    anchor: ACTIVE,
    replace: "  const activeDate = et.date;",
    expect: '00:00 ET Dec 3 still asks for the slate day, Dec 2' },
  { name: 'D4  tomorrow is added to the poll again — two dates',
    anchor: "  return { dates: [activeDate], etDate: activeDate,",
    replace: "  return { dates: [activeDate, new Date(Date.now() + 86400000).toISOString().slice(0, 10)], etDate: activeDate,",
    expect: '17:00 ET asks for exactly one date' },
  { name: 'D5  the stale-final guard drops nothing — a final from three days ago is kept',
    anchor: GUARD,
    replace: "if (false && gameUtcDate !== date && gameUtcDate !== etDate) return;",
    expect: 'a final that started three days earlier is still DROPPED' },
  { name: 'D6  the guard compares only the slate day — the UTC date no longer rescues an evening final',
    anchor: GUARD,
    replace: "if (gameUtcDate !== etDate) return;",
    expect: '22:30 ET: an 8pm ET game (01:00Z Dec 3) that has gone final is KEPT' },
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
  try { out = sh('node', ['scripts/check-field-dates-to-query.mjs']); }
  catch (e) { code = e.status ?? 1; out = `${e.stdout || ''}${e.stderr || ''}`; }
  sh('git', ['checkout', '--', SRC, 'index.html']);

  if (code === 0) { bad++; console.error(`  NOT CAUGHT  ${m.name}\n          check-field-dates-to-query still passed.`); }
  else if (!(out.match(/^ {2}FAIL {2}.*$/gm) || []).some(l => l.includes(m.expect))) {
    bad++; console.error(`  WRONG REASON  ${m.name}\n          failed, but no FAIL line for "${m.expect}". Output:\n${out}`);
  } else {
    const n = (out.match(/^ {2}FAIL {2}/gm) || []).length;
    console.log(`  caught  ${m.name}\n          by "${m.expect}" (${n} assertion(s) went red)`);
  }
}

const post = sh('git', ['status', '--porcelain', '--', SRC, 'index.html']).trim();
if (post) { console.error(`FAIL — tree not restored:\n${post}`); process.exit(1); }
console.log(`\nran ${MUTATIONS.length} mutation(s) against scripts/check-field-dates-to-query.mjs; each asserted its `
          + `anchor unique and its replacement present in index.html before the verdict; tree restored clean`);
if (bad) { console.error(`FAIL — ${bad} mutation(s) not caught or not applied.`); process.exit(1); }
console.log('PASS');
