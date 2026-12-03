#!/usr/bin/env node
// Behavioural check of when renderAll() schedules the ambient panel's render
// (the timer block after the schedule render, in src/legacy/field.js).
//
// Commit 5c1e83b removed the fixed `setTimeout(renderAmbientPanel, 1200)` from that
// block as a "duplicate", leaving one render chained on initFIELDBrief(), which awaits
// standings (up to five calls), the prerendered journalism, the compound editorial and
// the brief itself. THE BLOCK ON ITS OWN then renders the panel only after those settle,
// and, with a call that never settles, never: that is what this check runs and pins.
//
// WHAT THIS DOES NOT SHOW (corrected 2026-12-03 after an independent review): on the built
// page, 5c1e83b's panel did not wait on the brief chain. A MutationObserver on #field-brief
// renders the panel at about renderAll + 1000 ms as soon as initFIELDBrief writes its static
// card, before any await; with the brief's requests held, 5c1e83b rendered it at 1208 ms and
// a790b36 at 1248 ms, and only with that observer disabled did the two differ (5c1e83b did not
// render in the window, a790b36 at 1444 ms). Local builds with the relay mocked or held; the
// live page was not measured. So this timer is a safety net for a path the observer normally
// covers, and this check pins the timer block's own guarantee, not the page's first paint.
//
// The statements are extracted from field.js (exactly one match asserted BEFORE any
// case runs, so a pattern that stops matching fails loudly instead of passing
// vacuously) and run under a virtual clock, with stubs for everything they call.
// The brief is a promise the test settles at a chosen instant, so "the brief never
// returns", "the brief fails" and "the brief is already in" are three cases of one
// block, not three copies of it.
//
// Coverage (Rule 91), counted and printed by the run itself: one block, the scenarios
// run on a virtual clock. It says nothing about how long the real brief takes, or about what
// renderAmbientPanel does when it runs.

import fs from 'node:fs';

const src = fs.readFileSync('src/legacy/field.js', 'utf8');
// The block starts at the badge pass's `setTimeout(() => { injectJ1J4Badges();` (the prefix only, so an edit to the
// pass's own timing is evaluated and goes red on an assertion, not at extraction) and ends before the game-lines comment.
const all = [...src.matchAll(/ {2}setTimeout\(\(\) => \{ injectJ1J4Badges\(\);[^\n]*\n[\s\S]*?(?=\n {2}\/\/ Pre-populate _gameBriefCache)/g)];
if (all.length !== 1) {
  console.error(`FAIL — extraction of the renderAll timer block matched ${all.length} time(s), expected 1. Nothing was checked.`);
  process.exit(1);
}
const block = all[0][0];
const STUBS = ['setTimeout', 'initFIELDBrief', 'sports', 'renderAmbientPanel', 'captureFieldError', '_DOM', 'document',
  'injectJ1J4Badges', 'injectWeatherBadges', 'renderArbitrageBar'];
const compiled = new Function(...STUBS, block);

// One page load of renderAll's timer block on a virtual clock. `brief` = { at, how } where how is
// 'resolve' | 'reject' | 'hang'. Returns what was called, and when (virtual ms).
let scenarios = 0;
async function run(brief, untilMs = 10000) {
  scenarios++;
  let now = 0, seq = 0;
  const queue = [];
  const schedule = (fn, ms) => { queue.push({ at: now + ms, seq: seq++, fn }); return seq; };
  const log = { renders: [], j1: [], wx: [], arb: [], briefStarts: [], errors: [], slot: { innerHTML: '' } };
  let settle;
  const briefPromise = new Promise((res, rej) => { settle = { resolve: res, reject: rej }; });
  const slot = { querySelector: () => null, get innerHTML() { return log.slot.innerHTML; }, set innerHTML(v) { log.slot.innerHTML = v; } };
  compiled(
    schedule,
    () => { log.briefStarts.push(now); return briefPromise; },
    [],
    () => { log.renders.push(now); },
    (tag, err) => { log.errors.push(tag); },
    undefined,
    { getElementById: () => slot },
    () => { log.j1.push(now); },
    () => { log.wx.push(now); },
    () => { log.arb.push(now); },
  );
  if (brief.how !== 'hang') schedule(() => (brief.how === 'resolve' ? settle.resolve() : settle.reject(new Error('brief failed'))), brief.at - now);
  const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
  for (;;) {
    queue.sort((a, b) => a.at - b.at || a.seq - b.seq);
    const next = queue[0];
    if (!next || next.at > untilMs) break;
    queue.shift(); now = next.at; next.fn(); await flush();
  }
  return log;
}
// Same, stopped early (to read the state just before an instant).
const runTo = (brief, ms) => run(brief, ms);

let ran = 0, failed = 0;
const eq = (label, got, want) => {
  ran++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `\n          got  ${JSON.stringify(got)}\n          want ${JSON.stringify(want)}`}`);
};

console.log('check-ambient-first-render: when renderAll schedules the ambient panel\'s render');

console.log('-- 1. the badge pass 5c1e83b batched: one pass at 300 ms, each call once');
const base = await run({ how: 'hang' });
eq('injectJ1J4Badges runs once, at 300 ms', base.j1, [300]);
eq('injectWeatherBadges runs once, at 300 ms', base.wx, [300]);
eq('renderArbitrageBar runs once, at 300 ms', base.arb, [300]);
eq('the brief starts once, at 1000 ms', base.briefStarts, [1000]);

console.log('-- 2. the timer block renders by 1200 ms whatever the brief does');
eq('the brief never returns: no render before 1200 ms', (await runTo({ how: 'hang' }, 1199)).renders, []);
eq('the brief never returns: the panel renders at 1200 ms, and only once', base.renders, [1200]);

console.log('-- 3. no duplicate when the brief is already in');
eq('the brief returns at 1100 ms: one render, at 1100 ms (the 1200 ms one is skipped)', (await run({ at: 1100, how: 'resolve' })).renders, [1100]);
eq('the brief fails at 1100 ms: one render, at 1100 ms', (await run({ at: 1100, how: 'reject' })).renders, [1100]);

console.log('-- 4. the brief arrives after the first paint: it updates the panel once more');
eq('the brief returns at 1600 ms: renders at 1200 ms and 1600 ms', (await run({ at: 1600, how: 'resolve' })).renders, [1200, 1600]);
const failedLate = await run({ at: 1500, how: 'reject' });
eq('the brief fails at 1500 ms: renders at 1200 ms and 1500 ms (the panel renders even if the brief fails)', failedLate.renders, [1200, 1500]);
eq('the brief fails at 1500 ms: the failure is captured by name and the brief slot says so', [failedLate.errors, /FIELD Brief/.test(failedLate.slot.innerHTML)], [['initFIELDBrief'], true]);

console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}  ${ran - failed}/${ran} assertions. Coverage: 1 extracted block, ${scenarios} runs on a virtual clock, every call the block makes stubbed.`);
process.exit(failed === 0 ? 0 : 1);
