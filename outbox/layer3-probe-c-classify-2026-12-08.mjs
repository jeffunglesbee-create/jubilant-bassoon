// Layer 3 probe C, judged by the test file's OWN table (2026-12-08; masked-reds CC-CMD, "Status addendum 2026-12-08, part 7").
//
// usage: node outbox/layer3-probe-c-classify-2026-12-08.mjs field_browser.test.js outbox/layer3-attribution-probe-<date>-<run>-1.json
//
// What it does: takes the source text of field_browser.test.js from `const RELAY_HOST` up to `function assertResponsesAccounted`
// (KNOWN_RESPONSES, hostAndPath, knownEntryFor, judgeResponses), evaluates exactly that text, and judges every response a probe C
// artifact recorded with it. The table is not copied into this file, so it cannot drift from the file it describes.
//
// What it is not: the verdict of F02, F03 or F10. F02 judges status >= 500 only; F03 and F10 judge every status >= 400 inside their own
// windows. This judges every status >= 400 the probe recorded, in the probe's windows, which is the stricter reading of what the page asked.
//
// Rule 90: the second half breaks one entry on purpose (fifa-rankings-team-not-found, status 404 -> 403; the anchor is asserted unique)
// and requires the unaccounted count to rise by exactly the number of responses that entry had accounted for. If it does not, the run
// prints NOT CAUGHT and exits 1.
import fs from 'node:fs';
import vm from 'node:vm';

const [testFile, artifactFile] = process.argv.slice(2);
if (testFile === undefined || artifactFile === undefined) {
  console.error('usage: node outbox/layer3-probe-c-classify-2026-12-08.mjs <field_browser.test.js> <layer3-attribution-probe-*.json>');
  process.exit(2);
}

const FROM = 'const RELAY_HOST';
const TO = 'function assertResponsesAccounted';
const MUTATED_ENTRY = "{ id: 'fifa-rankings-team-not-found', class: 'documented', status: 404,";
const MUTANT_ENTRY = "{ id: 'fifa-rankings-team-not-found', class: 'documented', status: 403,";

function uniqueIndex(text, needle, label) {
  const first = text.indexOf(needle);
  if (first < 0) { console.error(`anchor not found: ${label}`); process.exit(2); }
  if (text.indexOf(needle, first + 1) >= 0) { console.error(`anchor not unique: ${label}`); process.exit(2); }
  return first;
}

function loadJudge(source) {
  const a = uniqueIndex(source, FROM, FROM);
  const b = uniqueIndex(source, TO, TO);
  if (b < a) { console.error('anchors out of order'); process.exit(2); }
  const ctx = { URL };
  vm.runInNewContext(`${source.slice(a, b)}\n;globalThis.TABLE = KNOWN_RESPONSES; globalThis.judge = judgeResponses;`, ctx);
  return ctx;
}

function bump(map, key, by) {
  map.set(key, (map.has(key) ? map.get(key) : 0) + by);
}

function judgeArtifact(ctx, artifact) {
  if (!Array.isArray(artifact.loads) || artifact.loads.length === 0) throw new Error('artifact has no loads');
  const total = { loads: 0, failed: 0, accounted: 0 };
  const unaccounted = new Map();
  const matched = new Map();
  for (const load of artifact.loads) {
    if (!Array.isArray(load.responses)) throw new Error(`load ${load.variant} ${load.rep} has no responses array`);
    total.loads += 1;
    const rs = load.responses.map((r) => ({ status: r.status, url: r.url, headers: r.headers }));
    const verdict = ctx.judge(rs);
    const failed = rs.filter((r) => r.status >= 400).length;
    total.failed += failed;
    total.accounted += failed - verdict.unexplained.length;
    for (const r of verdict.unexplained) {
      const u = new URL(r.url);
      bump(unaccounted, `${load.variant} ${r.status} ${u.host}${u.pathname.replace(/^(\/fifa-rankings)\/[^/]+$/, '$1/<club>')}`, 1);
    }
    for (const s of verdict.seen) bump(matched, s.id, s.count);
  }
  return { total, unaccounted, matched, entries: ctx.TABLE.map((k) => k.id) };
}

const source = fs.readFileSync(testFile, 'utf8');
const artifact = JSON.parse(fs.readFileSync(artifactFile, 'utf8'));

const control = judgeArtifact(loadJudge(source), artifact);
const notSeen = control.entries.filter((id) => !control.matched.has(id));
console.log(`input: ${testFile} judged against ${artifactFile}`);
console.log(`coverage: ${control.total.loads} loads judged (${control.total.loads} of ${artifact.loads.length} in the artifact); ${control.total.failed} responses with status >= 400; ${control.total.accounted} accounted for by ${control.matched.size} of the table's ${control.entries.length} entries; ${control.total.failed - control.total.accounted} not accounted for`);
console.log(`entries that accounted for at least one response: ${[...control.matched.entries()].map(([id, n]) => `${id} x${n}`).join('; ')}`);
console.log(`entries that accounted for none: ${notSeen.join(', ')}`);
console.log(`not accounted for, by variant, status and route: ${JSON.stringify([...control.unaccounted.entries()])}`);

if (!control.matched.has('fifa-rankings-team-not-found')) {
  console.log('MUTATION NOT RUN: the control run matched nothing on the entry the mutant breaks, so the mutant could not be judged');
  process.exit(1);
}
uniqueIndex(source, MUTATED_ENTRY, 'the fifa-rankings entry');
const mutantSource = source.replace(MUTATED_ENTRY, MUTANT_ENTRY);
if (mutantSource === source) { console.log('MUTATION NOT APPLIED'); process.exit(1); }
const mutant = judgeArtifact(loadJudge(mutantSource), artifact);
const lost = control.matched.get('fifa-rankings-team-not-found');
const rose = (mutant.total.failed - mutant.total.accounted) - (control.total.failed - control.total.accounted);
const caught = rose === lost && rose > 0;
console.log(`mutant (fifa-rankings-team-not-found status 404 -> 403): accounted ${control.total.accounted} -> ${mutant.total.accounted}; not accounted ${control.total.failed - control.total.accounted} -> ${mutant.total.failed - mutant.total.accounted}; expected rise ${lost}, measured rise ${rose}: ${caught ? 'CAUGHT' : 'NOT CAUGHT'}`);
process.exit(caught ? 0 : 1);
