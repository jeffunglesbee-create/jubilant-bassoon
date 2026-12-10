#!/usr/bin/env node
// Mutation proof for the 2026-12-10 Slash Golf removal (client): smoke.js A-SLASHGOLF-GONE and the retargeted A647.
// Rule 90: an assertion is not trusted until it has failed on purpose. This runs the repository's own smoke.js over scratch copies of the
// page, each with one thing put back, and compares the assertions that went red with the ones declared here BEFORE the run.
//
//   node outbox/slash-golf-removal-mutation-2026-12-10.mjs <removal-commit> [<parent-commit>]
//
// Run from the repository root with the working tree at (or after) the removal commit, so that smoke.js and sw.js on disk are the ones
// the commit shipped; the script refuses to run otherwise. Nothing in the working tree is written: the scratch pages live in a temp
// directory and smoke.js is given their path.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const NEW = process.argv[2];
if (!NEW) { console.error('usage: node outbox/slash-golf-removal-mutation-2026-12-10.mjs <removal-commit> [<parent-commit>]'); process.exit(2); }
const OLD = process.argv[3] || `${NEW}^`;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const sha = (s) => createHash('sha256').update(s).digest('hex');

const newHtml = git('show', `${NEW}:index.html`);
const oldHtml = git('show', `${OLD}:index.html`);
const smokeOnDisk = readFileSync('smoke.js', 'utf8');
const swOnDisk = readFileSync('sw.js', 'utf8');
if (sha(smokeOnDisk) !== sha(git('show', `${NEW}:smoke.js`))) { console.error('REFUSED: smoke.js on disk is not the one at ' + NEW); process.exit(2); }
if (sha(swOnDisk) !== sha(git('show', `${NEW}:sw.js`))) { console.error('REFUSED: sw.js on disk is not the one at ' + NEW); process.exit(2); }

const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };
say('mutation proof for the 2026-12-10 Slash Golf removal: smoke.js A-SLASHGOLF-GONE and the retargeted A647');
say(`removal commit                     ${git('rev-parse', NEW).trim()}`);
say(`parent commit (the page before)    ${git('rev-parse', OLD).trim()}`);
say(`index.html sha256 (proved, new)    ${sha(newHtml)}`);
say(`index.html sha256 (before)         ${sha(oldHtml)}`);
say(`smoke.js sha256 (proved)           ${sha(smokeOnDisk)}`);
say(`sw.js sha256 (proved)              ${sha(swOnDisk)}`);
say();

const insertBeforeEnd = (html, text) => {
  const i = html.lastIndexOf('</html>');
  if (i < 0) throw new Error('no </html> in the page');
  return html.slice(0, i) + text + '\n' + html.slice(i);
};
const replaceOnce = (html, from, to) => {
  const n = html.split(from).length - 1;
  if (n !== 1) throw new Error(`anchor must occur exactly once, found ${n}: ${from}`);
  return html.replace(from, () => to);
};

// Declared before any run. Each row: the page, what was done to it, the assertions that must be red (and only those).
const rows = [
  { id: 'C0', kind: 'control', what: 'the page as committed (nothing changed)', page: () => newHtml, red: [] },
  { id: 'M1', kind: 'A-SLASHGOLF-GONE clause 1', what: 'the vendor host name put back (a comment holding "live-golf-data")', page: () => insertBeforeEnd(newHtml, '// live-golf-data'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M2', kind: 'A-SLASHGOLF-GONE clause 2', what: 'a SLASH_GOLF_ constant name put back', page: () => insertBeforeEnd(newHtml, '// SLASH_GOLF_KEY'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M3', kind: 'A-SLASHGOLF-GONE clause 3', what: 'a RapidAPI header name put back (x-rapidapi-host)', page: () => insertBeforeEnd(newHtml, '// x-rapidapi-host'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M4', kind: 'A-SLASHGOLF-GONE clause 4', what: 'an engine function declaration put back (function slashGolfProbe)', page: () => insertBeforeEnd(newHtml, 'function slashGolfProbe(){}'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M5', kind: 'A-SLASHGOLF-GONE clause 5', what: 'the prefetch timer put back', page: () => insertBeforeEnd(newHtml, 'setTimeout(slashGolfPrefetchAll, 3500);'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M6a', kind: 'A-SLASHGOLF-GONE clause 6', what: 'the strip class put back (.golf-leaderboard)', page: () => insertBeforeEnd(newHtml, '.golf-leaderboard{}'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M6b', kind: 'A-SLASHGOLF-GONE clause 6', what: 'a row class put back (.golf-lb-score)', page: () => insertBeforeEnd(newHtml, '.golf-lb-score{}'), red: ['A-SLASHGOLF-GONE'] },
  { id: 'M7', kind: 'A647', what: 'the block placed before .stream-row instead of after it (sr.after -> sr.before)', page: () => replaceOnce(newHtml, 'if (sr) sr.after(block);', 'if (sr) sr.before(block);'), red: ['A647'] },
  { id: 'P0', kind: 'positive control', what: 'the page before the removal, judged by the new smoke.js (A190 is red for a known reason: that page names SW 2026-12-09f and sw.js on disk names the new one)', page: () => oldHtml, red: ['A190', 'A-SLASHGOLF-GONE'] },
];

const dir = mkdtempSync(join(tmpdir(), 'slashgolf-mutation-'));
let asDeclared = 0;
try {
  for (const r of rows) {
    const p = join(dir, `${r.id}.html`);
    writeFileSync(p, r.page());
    const run = spawnSync('node', ['smoke.js', p], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    const out = (run.stdout || '') + (run.stderr || '');
    const observed = [...out.matchAll(/^  ❌ (\S+)/gm)].map((m) => m[1]);
    const results = [...out.matchAll(/^── Results: (.*?) ─/gm)].map((m) => m[1]).pop() || 'no results line';
    const ok = JSON.stringify([...observed].sort()) === JSON.stringify([...r.red].sort());
    if (ok) asDeclared += 1;
    say(`${r.id.padEnd(4)}${ok ? 'AS-DECLARED' : 'MISMATCH   '} [${r.kind}] ${r.what}`);
    say(`      declared red: [${r.red.join(', ')}]`);
    say(`      observed red: [${observed.join(', ')}]   smoke: ${results}, exit ${run.status}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
say();
const nMut = rows.filter((r) => r.id.startsWith('M')).length;
say(`coverage: ${rows.length} smoke runs (1 control, ${nMut} mutants of the new page, 1 positive control on the page before); ${asDeclared} of ${rows.length} as declared`);
say(`verdict: ${asDeclared === rows.length ? 'PASS' : 'FAIL'}`);
process.exit(asDeclared === rows.length ? 0 : 1);
