#!/usr/bin/env node
// The Eastern hour string each browser engine returns for the call `fieldTodayIso` makes, with `hour12:false` as written and with `hourCycle:'h23'` in its place.
//
//   node scripts/engine-hour-string-probe.mjs [--json-out <path>]      (from the repo root; needs the `playwright` package and the engines' browsers)
//   ENGINES=chromium            the engines to run (default: webkit,chromium,firefox)
//   PW_CHROMIUM_EXECUTABLE=...  a Chromium binary to use instead of Playwright's own (the sandbox has /opt/pw-browsers/chromium and adds --no-sandbox)
//
// Why it exists: docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 6. `fieldTodayIso` reads the Eastern hour with `hour12:false` and holds the previous day while that
// hour is under 4. Node 20.20.2 (V8 11.3) returns "24" for 00:xx there, where Node 22.23.5 and Chromium 158 return "00" (measured 2026-12-04), so on Node 20 the function answers the new
// day between 00:00 and 00:59 ET. Whether an engine a user runs does the same was NOT measured: WebKit and Firefox are not installed in the sandbox. This script asks them.
//
// The nine instants are the ones of outbox/viewport-all-probe-readback-47298183217-2026-12-04.txt, section 4, so the engines are compared on the same inputs as Node. Three of them are
// 00:30 ET, the case that reads "24" on Node 20.
// CONTROL (Rule 90): the six inputs that are not midnight must read their expected hour in EVERY engine, with both options. An engine that fails that does not read hours the way this
// script assumes, and the run is INVALID (exit 2) rather than a finding about midnight. `coverage:` names the engines that ran of the engines asked for (Rule 91).
import fs from 'node:fs';
import process from 'node:process';
import { chromium, firefox, webkit } from 'playwright';

const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const OUT = flag('--json-out');
// --from-rows <file>: skip the browsers and judge rows already measured ({asked, ran, failedToRun, rows}). It is the seam the mutation proof uses to feed a "24" the sandbox's engines
// never return, so the verdict below can be shown to fail (outbox/engine-hour-string-probe-mutation-2026-12-04.mjs).
const FROM_ROWS = flag('--from-rows');
const ENGINE_NAMES = (process.env.ENGINES || 'webkit,chromium,firefox').split(',').map((s) => s.trim()).filter(Boolean);
const LAUNCHERS = { webkit, chromium, firefox };

// instant (UTC) -> the Eastern hour string every engine must return (midnight cases carry null: they are the finding, not the control)
const INPUTS = [
  ['2026-10-20T03:30:00Z', '23'], ['2026-10-20T07:59:00Z', '03'], ['2026-10-20T08:00:00Z', '04'], ['2026-11-01T06:30:00Z', '01'], ['2026-11-01T09:00:00Z', '04'],
  ['2027-01-01T05:30:00Z', null], ['2027-03-14T07:30:00Z', '03'], ['2027-03-15T04:30:00Z', null], ['2028-03-01T05:30:00Z', null],
];

async function launch(name) {
  const exec = name === 'chromium' ? process.env.PW_CHROMIUM_EXECUTABLE : undefined;
  return LAUNCHERS[name].launch(exec ? { executablePath: exec, args: ['--no-sandbox'] } : {});
}

async function measure() {
  const asked = ENGINE_NAMES.filter((n) => LAUNCHERS[n]);
  if (!asked.length) { console.log(`ABORT: no known engine in ENGINES=${process.env.ENGINES}`); process.exit(2); }
  const rows = [];
  const ran = [];
  const failedToRun = [];
  for (const engine of asked) {
    let browser;
    try {
      browser = await launch(engine);
      const page = await browser.newPage();
      await page.setContent('<!doctype html><title>hours</title>');
      const out = await page.evaluate((instants) => {
        const read = (iso, opts) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', hour: 'numeric', ...opts });
        return instants.map(([iso]) => ({ iso, hour12False: read(iso, { hour12: false }), hourCycleH23: read(iso, { hourCycle: 'h23' }), both: read(iso, { hour12: false, hourCycle: 'h23' }) }));
      }, INPUTS);
      const version = browser.version();
      out.forEach((r, i) => rows.push({ engine, version, ...r, expected: INPUTS[i][1] }));
      ran.push(engine);
    } catch (e) {
      failedToRun.push({ engine, error: String(e.message).split('\n')[0] });
    } finally {
      if (browser) await browser.close();
    }
  }
  return { asked, ran, failedToRun, rows };
}

const { asked, ran, failedToRun, rows } = FROM_ROWS ? JSON.parse(fs.readFileSync(FROM_ROWS, 'utf8')) : await measure();

const controlFailures = rows.filter((r) => r.expected !== null && (r.hour12False !== r.expected || r.hourCycleH23 !== r.expected));
const valid = ran.length > 0 && controlFailures.length === 0;
console.log(`engines asked: ${asked.join(', ')}; ran: ${ran.join(', ') || 'none'}${failedToRun.length ? `; DID NOT RUN: ${failedToRun.map((f) => `${f.engine} (${f.error})`).join('; ')}` : ''}`);
for (const engine of ran) {
  const mine = rows.filter((r) => r.engine === engine);
  console.log(`\n[${engine} ${mine[0].version}]   instant (UTC)          | hour12:false | hourCycle h23 | both options | expected (control)`);
  mine.forEach((r) => console.log(`  ${r.iso} | ${JSON.stringify(r.hour12False).padEnd(12)} | ${JSON.stringify(r.hourCycleH23).padEnd(13)} | ${JSON.stringify(r.both).padEnd(12)} | ${r.expected === null ? 'midnight: the finding' : JSON.stringify(r.expected)}`));
}
const midnight = rows.filter((r) => r.expected === null);
const reads24 = (engine) => midnight.filter((r) => r.engine === engine && r.hour12False === '24').length;
console.log('\nFINDING (the three 00:30 ET inputs per engine):');
ran.forEach((e) => console.log(`  ${e}: hour12:false reads "24" in ${reads24(e)} of 3; hourCycle h23 reads "00" in ${midnight.filter((r) => r.engine === e && r.hourCycleH23 === '00').length} of 3; both options read "00" in ${midnight.filter((r) => r.engine === e && r.both === '00').length} of 3`));
controlFailures.forEach((r) => console.log(`CONTROL FAILED  [${r.engine}] ${r.iso}: hour12:false ${JSON.stringify(r.hour12False)}, hourCycle h23 ${JSON.stringify(r.hourCycleH23)}, expected ${JSON.stringify(r.expected)}`));
const line = `coverage: ${ran.length} of ${asked.length} engines ran (${ran.join(', ') || 'none'}); ${INPUTS.length} instants each (${INPUTS.filter(([, e]) => e !== null).length} control, ${INPUTS.filter(([, e]) => e === null).length} midnight); control failures ${controlFailures.length}`;
console.log(`\n${line}`);
console.log(valid ? 'VALID: every control read its expected hour in every engine that ran' : 'INVALID: no engine ran, or a control failed, so no finding above is read');
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: new Date().toISOString().slice(0, 10), method: 'Intl through toLocaleString inside each engine, driven by Playwright', coverage: line, valid, asked, ran, failedToRun, rows }, null, 1)}\n`);
process.exit(valid ? 0 : 2);
