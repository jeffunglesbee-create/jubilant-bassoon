#!/usr/bin/env node
// Behavioural check of the date the V2 poll asks for: fieldDatesToQuery(), and
// the stale-final guard in fetchV2AllScores that reads its return value.
// (docs/CC-CMD-2026-10-24-slate-day-has-three-owners.md, TASK 1, first bullet;
// the regression it pins is commit 821eab4.)
//
// smoke.js is structural: A580/A581 see that fieldDatesToQuery calls
// fieldNowET, nothing more. 821eab4 changed the function to read TODAY_ISO,
// which the page assigns ONCE at load, and to return the ET calendar date as
// `utcDate`, which fetchV2AllScores compares to a game's UTC start date. Smoke,
// unit and the viewport audits all stayed green. Two things broke and neither
// had an instrument on it:
//   1. a tab open across 04:00 ET kept polling the old slate day;
//   2. a FINAL game that started after 19:00 ET (UTC date = tomorrow) was
//      dropped by the guard from its last out until midnight ET.
//
// The functions are extracted from src/legacy/field.js and run under a fake
// clock; the extraction asserts exactly one match BEFORE any case runs, so a
// pattern that stops matching fails loudly instead of passing vacuously. The
// guard is not re-implemented here: its three source lines are extracted and
// evaluated, so a change to them changes what is tested.
//
// Coverage (Rule 91), counted and printed by the run itself: the distinct fake
// clock instants, one function, one guard expression. It says nothing about
// what the relay returns for those dates, or about the other readers of
// TODAY_ISO (the CC-CMD's TASK 1 remainder: the rollover watcher, the injector).

import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('src/legacy/field.js', 'utf8');
const extract = (name, re, group = 0) => {
  const all = [...src.matchAll(re)];
  if (all.length !== 1) {
    console.error(`FAIL — extraction for ${name} matched ${all.length} time(s), expected 1. Nothing was checked.`);
    process.exit(1);
  }
  return all[0][group];
};
const srcTz      = extract('FIELD_TZ',          /const FIELD_TZ = '[^']+';/g);
const srcNowEt   = extract('fieldNowET',        /function fieldNowET\(\) \{[\s\S]*?\n\}/g);
const srcTodayIso = extract('fieldTodayIso',    /function fieldTodayIso\(now\) \{[\s\S]*?\n\}/g);
const srcDates   = extract('fieldDatesToQuery', /function fieldDatesToQuery\(\) \{[\s\S]*?\n\}/g);
const lnEt       = extract('guard: etDate',     /const etDate = _dtq\.etDate;/g);
const lnDate     = extract('guard: date',       /const date = _dtq\.utcDate;/g);
// The guard is captured by SHAPE (the `if (...) return;` that follows the gameUtcDate line), not by its current
// condition, so an edit to the condition is evaluated and goes red on an assertion; only a guard that is removed or
// restructured past this shape stops the run at extraction.
const lnGuard    = extract('guard: if',         /const gameUtcDate = new Date\(fg\.start\)\.toISOString\(\)\.slice\(0, 10\);\n\s*(if \([^\n]*\) return;)/g, 1);

const Real = Date;
const clock = iso => { const t = Real.parse(iso); return class extends Real { constructor(...a) { if (a.length === 0) super(t); else super(...a); } static now() { return t; } }; };
const sandbox = iso => vm.createContext({ Date: clock(iso), Intl, parseInt, String, Number, Object, Math, window: {} });

// The page, as it behaves: TODAY_ISO is assigned once at load (window.TODAY_ISO = fieldTodayIso(new Date())),
// and fieldDatesToQuery is then called on every poll at a later instant.
const NOWS = new Set();
function poll({ loadedAt, now }) {
  NOWS.add(now);
  const code = `${srcTz}\n${srcNowEt}\n${srcTodayIso}\n${srcDates}\n`;
  const load = sandbox(loadedAt);
  vm.runInContext(`${code}\nwindow.TODAY_ISO = fieldTodayIso(new Date());`, load);
  const TODAY_ISO = load.window.TODAY_ISO;
  const ctx = sandbox(now);
  ctx.window.TODAY_ISO = TODAY_ISO; ctx.TODAY_ISO = TODAY_ISO;
  vm.runInContext(code, ctx);
  return { TODAY_ISO, q: vm.runInContext('fieldDatesToQuery()', ctx) };
}
// The stale-final guard exactly as fetchV2AllScores writes it: true = the final game is kept.
const guardKeeps = (q, startIso) =>
  new Function('_dtq', 'startIso', `${lnEt}\n${lnDate}\nconst gameUtcDate = new Date(startIso).toISOString().slice(0, 10);\n${lnGuard.replace('return;', 'return false;')}\nreturn true;`)(q, startIso);

let ran = 0, failed = 0;
const eq = (label, got, want) => {
  ran++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `\n          got  ${JSON.stringify(got)}\n          want ${JSON.stringify(want)}`}`);
};

// Instants (EST = UTC-5, EDT = UTC-4). Each expected value is worked out by hand from the 04:00 ET rollover, not by running the code.
const T = {
  fivePmET:    '2026-12-02T22:00:00Z', // 17:00 EST Dec 2
  tenThirtyET: '2026-12-03T03:30:00Z', // 22:30 EST Dec 2: UTC date is already Dec 3
  midnightET:  '2026-12-03T05:00:00Z', // 00:00 EST Dec 3: still slate day Dec 2
  threeFiftyET:'2026-12-03T08:59:00Z', // 03:59 EST Dec 3: still slate day Dec 2
  fourAmET:    '2026-12-03T09:00:00Z', // 04:00 EST Dec 3: rolls to Dec 3
  elevenAmET:  '2026-12-03T16:00:00Z', // 11:00 EST Dec 3
  summerLate:  '2026-07-04T03:30:00Z', // 23:30 EDT Jul 3
  summerEarly: '2026-07-04T07:59:00Z', // 03:59 EDT Jul 4: still slate day Jul 3
};
const at = now => poll({ loadedAt: now, now });

console.log('check-field-dates-to-query: the date the V2 poll asks for, and the guard that reads it');
console.log('-- 1. the slate day, on a fresh load (the poll asks for it, not for the calendar date)');
eq('17:00 ET Dec 2 asks for Dec 2', at(T.fivePmET).q.dates, ['2026-12-02']);
eq('00:00 ET Dec 3 still asks for the slate day, Dec 2 (CC-CMD premise 1)', at(T.midnightET).q.dates, ['2026-12-02']);
eq('03:59 ET Dec 3 still asks for Dec 2', at(T.threeFiftyET).q.dates, ['2026-12-02']);
eq('04:00 ET Dec 3 rolls to Dec 3', at(T.fourAmET).q.dates, ['2026-12-03']);
eq('EDT: 03:59 ET Jul 4 still asks for Jul 3', at(T.summerEarly).q.dates, ['2026-07-03']);

console.log('-- 2. single-day mode (the owner\'s intent in 821eab4): one date, never tomorrow, never a second UTC date');
eq('17:00 ET asks for exactly one date', at(T.fivePmET).q.dates.length, 1);
eq('22:30 ET asks for exactly one date (no tomorrow, no UTC-date second query)', at(T.tenThirtyET).q.dates.length, 1);

console.log('-- 3. a tab open across the rollover follows the clock, not the TODAY_ISO it loaded with');
const longTab = poll({ loadedAt: '2026-12-02T20:00:00Z', now: T.elevenAmET });
eq('the tab loaded with TODAY_ISO Dec 2 (the premise of this case)', longTab.TODAY_ISO, '2026-12-02');
eq('loaded 15:00 ET Dec 2, polling at 11:00 ET Dec 3, it asks for Dec 3', longTab.q.dates, ['2026-12-03']);

console.log('-- 4. utcDate is the UTC date, etDate is the slate day (they differ from 19:00 ET to the rollover)');
const late = at(T.tenThirtyET).q;
eq('22:30 ET Dec 2: etDate is the slate day, Dec 2', late.etDate, '2026-12-02');
eq('22:30 ET Dec 2: utcDate is the UTC date, Dec 3', late.utcDate, '2026-12-03');
eq('EDT 23:30 ET Jul 3: utcDate is Jul 4', at(T.summerLate).q.utcDate, '2026-07-04');

console.log('-- 5. the stale-final guard (fetchV2AllScores)');
eq('22:30 ET: an 8pm ET game (01:00Z Dec 3) that has gone final is KEPT', guardKeeps(late, '2026-12-03T01:00:00Z'), true);
eq('17:00 ET: a 1pm ET final (18:00Z Dec 2) is kept', guardKeeps(at(T.fivePmET).q, '2026-12-02T18:00:00Z'), true);
eq('00:30 ET Dec 3: a 9pm ET final from the slate day (02:00Z Dec 3) is kept', guardKeeps(poll({ loadedAt: T.midnightET, now: '2026-12-03T05:30:00Z' }).q, '2026-12-03T02:00:00Z'), true);
eq('EDT 23:30 ET Jul 3: a 9pm EDT final (01:00Z Jul 4) is kept', guardKeeps(at(T.summerLate).q, '2026-07-04T01:00:00Z'), true);
eq('a final that started three days earlier is still DROPPED', guardKeeps(late, '2026-11-30T18:00:00Z'), false);

console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}  ${ran - failed}/${ran} assertions. Coverage: ${NOWS.size} distinct fake clock instants, 1 function, 1 guard expression, source lines extracted from src/legacy/field.js.`);
process.exit(failed === 0 ? 0 : 1);
