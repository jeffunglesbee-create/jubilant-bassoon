#!/usr/bin/env node
// Rule 90 (MUTATE-FIRST-A) for outbox/f16-dialog-proof-2026-12-10.mjs's own --self-test: each mutation breaks one thing that self-test says it checks, and the self-test must go red.
// A self-test that has only ever passed has proven nothing. Run from the repository root (the self-test reads field_browser.test.js and git history relative to it):
//
//   node outbox/f16-dialog-proof-selftest-mutations-2026-12-10.mjs
//
// Every anchor must occur exactly once, or nothing was mutated and the line says ANCHOR, which fails the run (a NOT CAUGHT with nothing applied is worse than no test).
// FIRST RUN, 2026-12-10, in the session that wrote it: 10 of 12 caught. M12 (the block reader ends at the first closer of any indent) was NOT CAUGHT, because the self-test's synthetic F16 had
// no nested closer, so the check could not tell the two readers apart; the synthetic body now has one. M10's anchor occurred twice (the self-test repeats the expression), so it mutated nothing;
// it now names the line in readF16. Second run: 12 of 12. M13 to M21 cover the render-churn part and were added with it.
// COVERAGE (Rule 91): the judge's clauses, W1's two properties (it collapses the dialog's timer and only that one), stripWpt's anchor, readF16's exact-line counting, f16Block's end. It does NOT
// cover runArms or timingSample (their plumbing was rehearsed against a model page offline and is proven by the runner run), and it does not show W1 collapses the real page's timer: the old/W1 arm does.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, 'f16-dialog-proof-2026-12-10.mjs');
const HARNESS = path.join(HERE, 'layer3-mutation-2026-12-03.mjs');
const base = fs.readFileSync(SRC, 'utf8').replace("from './layer3-mutation-2026-12-03.mjs'", `from '${HARNESS}'`);
if (!base.includes(`from '${HARNESS}'`)) { console.log('ANCHOR the import of the layer 3 harness was not found: the mutated copies could not run'); process.exit(1); }

export const MUTATIONS = [
  ['M1', 'the judge ignores the declared status', "if (obs.status !== arm.declare) return v('mismatch'", "if (false) return v('mismatch'"],
  ['M2', 'the judge ignores the declared reason', 'if (arm.reason && !(', 'if (false && arm.reason && !('],
  ['M3', 'the judge ignores that W1 must collapse the timer in old/W1', "arm.collapsed === 'some' && obs.collapsed < 1", 'false'],
  ['M4', 'the judge ignores that W1 must NOT collapse it in new/W1', "arm.collapsed === 'none' && obs.collapsed !== 0", 'false'],
  ['M5', 'the judge ignores that a control must be green', 'for (const n of arm.needs || [])', 'for (const n of [])'],
  ['M6', 'the judge ignores the announcement', 'if (arm.mutant && obs.announced < 1)', 'if (false)'],
  ['M7', 'W1 collapses every 2500 ms timer', "&&String(f).indexOf('field_setup_done')!==-1", ''],
  ['M8', 'W1 does not collapse anything', 'a[1]=0;', 'a[1]=a[1];'],
  ['M9', 'stripWpt does not check its anchor', 'if (hits !== 1) throw', 'if (false) throw'],
  ['M10', 'readF16 counts any line that merely contains the collapse text', "collapsed: lines.filter((l) => l === `${MARK} W1 timer-collapsed`)", "collapsed: lines.filter((l) => l.includes(`${MARK} W1 timer-collapsed`))"],
  ['M11', 'the judge treats a skipped test as a pass', "if (obs.status === 'skipped') return v('skipped'", "if (false) return v('skipped'"],
  ['M12', 'f16Block ends at the first closer of any indent', "l === `${indent}});`", '/^\\s*\\}\\);$/.test(l)'],
  // The render-churn part (the second diagnosis): the overlap rules, the sheet reading, and the in-page timeline.
  ['M13', 'a transition counts as overlapping the click when it began after the click ended', 'v.start <= r.clickEnd && ', ''],
  ['M14', 'a transition is taken to end where it began', 'const vtEnd = (v) => (v.finished != null && v.finished > 0 ? v.finished : v.ready != null && v.ready > 0 ? v.ready : v.start);', 'const vtEnd = (v) => v.start;'],
  ['M15', 'a card batch counts as inside the click when it came after the click ended', 't >= r.clickStart && t <= r.clickEnd', 't >= r.clickStart'],
  ['M16', 'the open-sheet count reads the click, not the sheet', 'sheetRows.filter((r) => r.sheetOpen === true)', 'sheetRows.filter((r) => r.ok === true)'],
  ['M17', 'the first card batch is counted as a swap', 'if(had){', 'if(true){'],
  ['M18', 'the view-transition wrapper drops the page\'s arguments', 'st.apply(document,arguments)', 'st.apply(document,[])'],
  ['M19', 'the wrapper swallows a rejected finished instead of rethrowing it', 'r.finished=-1;throw e;', 'r.finished=-1;'],
  ['M20', 'a node that only holds a card is not a swap', "||n.querySelector('.game-card')!==null", ''],
  ['M21', 'the click target is never timed', "if(P.target===null&&document.querySelector('.card-body[data-open]'))P.target=now();", ''],
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'f16-selftest-mut-'));
const rows = []; let caught = 0; let anchorFailures = 0;
for (const [id, what, from, to] of MUTATIONS) {
  const n = base.split(from).length - 1;
  if (n !== 1) { anchorFailures += 1; rows.push(`ANCHOR     ${id} ${what}: the anchor occurs ${n} times, not once, so nothing was mutated`); continue; }
  const file = path.join(dir, `mut-${id}.mjs`);
  fs.writeFileSync(file, base.replace(from, to));
  const r = spawnSync('node', [file, '--self-test'], { cwd: process.cwd(), encoding: 'utf8' });
  const fails = (r.stdout.match(/^FAIL .*/gm) || []).map((l) => l.slice(0, 100));
  const red = r.status !== 0 && fails.length > 0;
  if (red) caught += 1;
  rows.push(`${red ? 'CAUGHT    ' : 'NOT CAUGHT'} ${id} ${what} -> ${red ? `${fails.length} FAIL line(s), first: ${fails[0]}` : `the self-test exited ${r.status} with no FAIL line`}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(rows.join('\n'));
console.log(`\ncoverage: ${caught} of ${MUTATIONS.length} mutations caught (${anchorFailures} anchor failures). Covers the judge's clauses, W1's two properties, stripWpt's anchor, readF16's counting, f16Block's end, the churn overlap rules, the sheet reading and the in-page timeline; not runArms or timingSample.`);
process.exit(caught === MUTATIONS.length && anchorFailures === 0 ? 0 : 1);
