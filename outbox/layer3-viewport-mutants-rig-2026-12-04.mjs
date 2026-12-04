#!/usr/bin/env node
// Local rig for the viewport mutants V1 to V13 of outbox/layer3-mutation-2026-12-03.mjs (Rule 90, MUTATE-FIRST-A): the snippets are run on a model page before a runner spends its minutes on them.
//
//   node outbox/layer3-viewport-mutants-rig-2026-12-04.mjs [--json-out f] [--txt-out f]   needs Chromium (PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, else Playwright's own); no network
//   RIG_SABOTAGE='V5:V6'             runs V6's snippet under V5's id and declared set      (the set a snippet turns red is not the set declared)
//   RIG_SABOTAGE='V5+=throw 1;'      runs V5's own snippet, then this one                  (an effect with no announcement)
//   RIG_SABOTAGE='V5=void 0;'        runs this snippet instead of V5's
//   Each must exit 1 with a MISMATCH row naming what failed: the rig is not trusted until it has failed on purpose.
//
// WHAT IT SHOWS. For the control, N0 and each of V1 to V13: at each of the four viewports the eight live viewport tests run at, which of those tests would be red, read with the test file's own
// predicate, against the mutant's declared `red` set; that the mutant's one console line is printed (the announcement the harness requires); and that a mutant built from a width window or a tier
// leaves the 1280x720 page (where the seven F tests run) as the control left it. Every viewport, selector and expected tier is READ FROM field_browser.test.js, not copied here: the rig aborts when
// the file's `test.use` lines or its eight test lines are not what it parses.
//
// WHAT IT DOES NOT SHOW (Rule 91). That the DEPLOYED page reacts the same way. The page here is a MODEL: index.html's own <style> block (read from the file), getPhoneCapability and initPhoneTier (cut
// from src/legacy/field.js between two anchors) and ONE hand-made card holding a venue line and a drama line. The real page builds its cards from live data, so a rule the real cards carry and this
// one does not could change what is shown there. The runner run (layer3-mutation.yml) is the proof on the deployed page; this is the proof that the snippets, as instruments, do what they say.
import fs from 'node:fs';
import pw from 'playwright';
import { MUTANTS, MARK, wrapSnippet } from './layer3-mutation-2026-12-03.mjs';

const { chromium } = pw;
const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };
const argv = process.argv.slice(2);
const arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const once = (text, anchor, what) => {
  const n = text.split(anchor).length - 1;
  if (n !== 1) abort(`${what}: the anchor occurs ${n} times, not once: ${anchor.slice(0, 80)}`);
  return text.indexOf(anchor);
};

// ── the model page: the page's own CSS and tier functions, one card ──────────────────────────────────────────────────────────────────────────────────
const html = fs.readFileSync('index.html', 'utf8');
const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)];
if (styles.length !== 1) abort(`index.html has ${styles.length} <style> blocks, not one`);
const field = fs.readFileSync('src/legacy/field.js', 'utf8');
const t0 = once(field, 'function getPhoneCapability(){', 'getPhoneCapability');
const t1 = once(field, 'function indexDramaLines(){', 'indexDramaLines');
if (!(t0 < t1)) abort('getPhoneCapability does not come before indexDramaLines');
const tierFns = field.slice(t0, t1);
if (!tierFns.includes('function initPhoneTier(){')) abort('initPhoneTier is not between the two anchors');
const fixture = `<!doctype html><html><head><meta charset="utf-8"><title>model</title><style>${styles[0][1]}</style></head><body>`
  + '<div class="sport-section-games"><div class="game-card"><div class="venue-line">Rogers Arena</div><div class="card-drama-line" data-drama-tight="Q3 tight game">Q3 tight game</div></div></div>'
  + `<script>var FIELD_DEBUG=false;${tierFns}initPhoneTier();</script></body></html>`;

// ── what the test file says (source, not a copy) ─────────────────────────────────────────────────────────────────────────────────────────────────────
const src = fs.readFileSync('field_browser.test.js', 'utf8');
const p0 = once(src, 'return page.evaluate((sel) => {', 'linesAt');
const p1 = once(src, '}, selector);', 'linesAt end');
const predicate = src.slice(p0 + 'return page.evaluate('.length, p1 + 1); // the arrow function the test hands to page.evaluate
if (!predicate.startsWith('(sel) => {') || !predicate.endsWith('}')) abort(`linesAt's predicate was not cut cleanly: ${predicate.slice(0, 40)}`);
once(src, 'page.evaluate(() => document.body.dataset.phoneTier)', 'the tier read');
const uses = [...src.matchAll(/test\.use\(\{ viewport: \{ width: (\d+), height: (\d+) \}(?:, deviceScaleFactor: (\d+))? \}\);/g)];
if (uses.length !== 4) abort(`${uses.length} viewport test.use lines in field_browser.test.js, not 4`);
const cases = [...src.matchAll(/test\('((?:P3|L1|L2|T2)-\d\d) — [^']*', async \(\{ page \}\) => \{ await (expectTier|expectLineShown)\(page, '([^']+)'\); \}\);/g)].map((m) => {
  const use = [...uses].reverse().find((u) => u.index < m.index);
  return { id: m[1], kind: m[2], arg: m[3], viewport: { width: Number(use[1]), height: Number(use[2]), dpr: use[3] ? Number(use[3]) : 1 } };
});
if (cases.length !== 8) abort(`${cases.length} viewport test lines parsed, not 8`);
const IDS = cases.map((c) => c.id);
const viewports = [...new Map(cases.map((c) => [`${c.viewport.width}x${c.viewport.height}@${c.viewport.dpr}`, c.viewport])).entries()];
const DEFAULT = ['1280x720@1', { width: 1280, height: 720, dpr: 1 }]; // Desktop Chrome, where the seven F tests run (playwright.config.js)

// ── the variants: the control, the no-op and V1 to V13, one of them optionally sabotaged ─────────────────────────────────────────────────────────────
const pool = MUTANTS.filter((m) => m.id === 'N0' || /^V\d+$/.test(m.id));
if (pool.length !== 14) abort(`${pool.length} mutants named N0 or V<n>, not 14`);
const sab = process.env.RIG_SABOTAGE ? /^(N0|V\d+)(:|\+=|=)([\s\S]*)$/.exec(process.env.RIG_SABOTAGE) : null;
if (process.env.RIG_SABOTAGE && !sab) abort(`RIG_SABOTAGE is not <id>:<id>, <id>+=<snippet> or <id>=<snippet>: ${process.env.RIG_SABOTAGE.slice(0, 60)}`);
const sabotaged = (m) => {
  if (sab[2] === ':') {
    const other = pool.find((x) => x.id === sab[3]);
    if (!other) abort(`RIG_SABOTAGE names ${sab[3]}, which is not a mutant`);
    return { ...m, what: `${m.what} [SABOTAGED: ${other.id}'s snippet under this id and set]`, snippet: other.snippet };
  }
  return { ...m, what: `${m.what} [SABOTAGED: ${sab[2] === '=' ? 'instead of' : 'after'} its snippet, ${sab[3].slice(0, 40)}]`, snippet: sab[2] === '=' ? sab[3] : `${m.snippet}${sab[3]}` };
};
// `classifyBy` is the mutant AS DECLARED: whether it is a width window or a tier decides whether 1280x720 must be left alone, and a sabotaged snippet must not change that decision.
const variants = [{ id: 'control', what: 'no script', snippet: null, classifyBy: null, red: [] }, ...pool.map((m) => ({ ...(sab && sab[1] === m.id ? sabotaged(m) : m), classifyBy: m.snippet }))];
if (sab && !variants.some((v) => v.what.includes('SABOTAGED'))) abort(`RIG_SABOTAGE names ${sab[1]}, which is not a mutant`);

const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const readPage = async (variant, vp) => {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (msg) => logs.push(msg.text()));
  if (variant.snippet !== null) await page.addInitScript({ content: wrapSnippet(variant.id, variant.snippet) });
  await page.route('http://model.test/', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: fixture }));
  await page.goto('http://model.test/');
  const tier = await page.evaluate(() => document.body.dataset.phoneTier);
  const lines = {};
  // Playwright calls a function it is given, but returns a function-valued STRING as is (it serialises to nothing): the predicate's text is called here, with its argument.
  for (const sel of ['.venue-line', '.card-drama-line']) lines[sel] = await page.evaluate(`(${predicate})(${JSON.stringify(sel)})`);
  await ctx.close();
  return { tier, lines, announced: logs.includes(`${MARK} ${variant.id} applied`) };
};
const statusOf = (c, r) => {
  if (c.kind === 'expectTier') return r.tier === c.arg ? 'passed' : 'red';
  const { total, shown } = r.lines[c.arg];
  return total === 0 ? 'skipped' : shown > 0 ? 'passed' : 'red';
};

const read = {}; // variant id -> viewport key -> reading
for (const v of variants) {
  read[v.id] = {};
  for (const [key, vp] of [...viewports, DEFAULT]) read[v.id][key] = await readPage(v, vp);
}
await browser.close();

// ── judging ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const key = (c) => `${c.viewport.width}x${c.viewport.height}@${c.viewport.dpr}`;
const rows = [];
for (const v of variants) {
  const status = Object.fromEntries(cases.map((c) => [c.id, statusOf(c, read[v.id][key(c)])]));
  const red = IDS.filter((id) => status[id] === 'red');
  const declared = IDS.filter((id) => v.red.includes(id));
  const sameRed = red.length === declared.length && declared.every((id) => red.includes(id));
  const announced = v.snippet === null ? true : Object.values(read[v.id]).every((r) => r.announced);
  const windowed = v.classifyBy !== null && (v.classifyBy.includes('@media') || declared.every((id) => cases.find((c) => c.id === id).kind === 'expectTier'));
  const atDefault = JSON.stringify(read[v.id][DEFAULT[0]].tier) + JSON.stringify(read[v.id][DEFAULT[0]].lines);
  const controlDefault = JSON.stringify(read.control[DEFAULT[0]].tier) + JSON.stringify(read.control[DEFAULT[0]].lines);
  const defaultKept = !windowed || atDefault === controlDefault;
  const failed = [sameRed ? null : 'the red set is not the declared one', announced ? null : 'a viewport read had no announcement', defaultKept ? null : `${DEFAULT[0]} is not as the control left it`].filter(Boolean);
  rows.push({ id: v.id, what: v.what, declared, predictedRed: red, status, announced, windowed, defaultKept, failed, ok: failed.length === 0 });
}
const lines = [`model page: index.html's <style> (${styles[0][1].length} bytes), getPhoneCapability and initPhoneTier from src/legacy/field.js, one card; viewports read from field_browser.test.js: ${viewports.map(([k]) => k).join(' ')}, and ${DEFAULT[0]} for the F tests`];
for (const r of rows) {
  lines.push(`${r.id.padEnd(7)} ${r.ok ? 'as declared' : 'MISMATCH   '} ${r.what}; red ${r.predictedRed.join(' ') || 'none'} (declared ${r.declared.join(' ') || 'none'}); announced ${r.announced}${r.windowed ? `; ${DEFAULT[0]} ${r.defaultKept ? 'as the control left it' : 'CHANGED'}` : ''}${r.ok ? '' : ` [FAILED: ${r.failed.join('; ')}]`}`);
}
const mutRows = rows.filter((r) => /^V\d+$/.test(r.id));
const shownRed = IDS.filter((id) => mutRows.some((r) => r.ok && r.predictedRed.includes(id)));
const ok = rows.every((r) => r.ok) && shownRed.length === IDS.length;
lines.push(`coverage: ${rows.filter((r) => r.ok).length} of ${rows.length} variants as declared (the control, N0 and ${mutRows.length} mutants); ${viewports.length} viewports x ${variants.length} variants read on a model page; tests shown red by an as-declared mutant: ${shownRed.length} of ${IDS.length} (${shownRed.join(' ')}); not shown: ${IDS.filter((id) => !shownRed.includes(id)).join(' ') || 'none'}${sab ? `; SABOTAGE ${sab[0]}` : ''}`);
console.log(lines.join('\n'));
const txtOut = arg('--txt-out');
const jsonOut = arg('--json-out');
if (txtOut) fs.writeFileSync(txtOut, `${lines.join('\n')}\n`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ viewports: viewports.map(([k]) => k), cases, rows, coverage: lines[lines.length - 1], ok }, null, 2));
process.exit(ok ? 0 : 1);
