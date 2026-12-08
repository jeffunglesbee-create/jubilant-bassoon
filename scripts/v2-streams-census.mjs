#!/usr/bin/env node
// Task 0 and Task 1 of docs/CC-CMD-2026-12-07-v2-cards-broadcast-chips.md (Rule 87.1, Rule 91): what does the relay's /v2/games serve as broadcast data for each sport the page injects a section for,
// and which of those labels does the page's SR registry know by exact name?
//
//   node scripts/v2-streams-census.mjs [--date YYYY-MM-DD] [--out outbox] [--relay https://...]    (needs the network: run it on a runner, .github/workflows/v2-streams-census.yml)
//   node scripts/v2-streams-census.mjs --self-test                                                   (no network: designed bodies, the judge only)
//
// WHAT IT READS FROM THE SOURCE, NOT FROM MEMORY: the sport keys are the `injectV2SportSection('<key>', ...)` call lines of src/legacy/field.js (the same lines the CC-CMD counts), the relay base is
// V2_RELAY_BASE, and SR is the page's own registry, cut from the source and run. A label "resolves" when it equals an SR entry's display name EXACTLY, the lookup streamsHTML already makes
// (`SR[k][0] === label`); near names (`DAZN IND` against `DAZN`) do not, and are listed as unresolved, never matched by judgement.
//
// COVERAGE (printed in the result's own last line): sports requested of sports named in the source, sports that ANSWERED (status 200 and a `games` array), one date. A sport with no game that day
// is an answer ("0 games"), not a gap in the census, but it says nothing about what that sport serves on a day that has games.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const argv = process.argv.slice(2);
const flag = (n, d = null) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };

// ── the judge: one sport's response body -> one row. Pure, so the self-test can drive it. ─────────────
export function judge(key, status, body, SR) {
  const row = { key, status, answered: false, games: 0, withStreams: 0, withBroadcasts: 0, source: null, labels: [], resolved: [], unresolved: [] };
  if (status !== 200 || !body || !Array.isArray(body.games)) return row;
  row.answered = true;
  row.games = body.games.length;
  row.source = typeof body.source === 'string' ? body.source : null;
  const seen = new Map();
  for (const g of body.games) {
    if (Array.isArray(g && g.streams) && g.streams.length) row.withStreams += 1;
    if (Array.isArray(g && g.broadcasts) && g.broadcasts.length) row.withBroadcasts += 1;
    for (const s of Array.isArray(g && g.streams) ? g.streams : []) {
      if (s && typeof s.label === 'string' && s.label) seen.set(s.label, (seen.get(s.label) || 0) + 1);
    }
  }
  row.labels = [...seen.keys()].sort();
  for (const label of row.labels) {
    const k = Object.keys(SR).find((x) => SR[x] && SR[x][0] === label);
    (k ? row.resolved : row.unresolved).push(k ? { label, srKey: k, games: seen.get(label) } : { label, games: seen.get(label) });
  }
  return row;
}

function selfTest() {
  const SR = { espn: ['ESPN'], abc: ['ABC'], dazn: ['DAZN'] };
  const ok = { sport: 'x', games: [{ streams: [{ label: 'ESPN' }, { label: 'DAZN IND' }] }, { streams: [{ label: 'ESPN' }], broadcasts: ['ESPN'] }, { streams: [] }, {}], source: 'espn-wc' };
  const cases = [
    ['an answering body is counted', () => { const r = judge('x', 200, ok, SR); return r.answered && r.games === 4 && r.withStreams === 2 && r.withBroadcasts === 1 && r.source === 'espn-wc'; }],
    ['a label equal to an SR name resolves, with the games that carry it', () => { const r = judge('x', 200, ok, SR); return r.resolved.length === 1 && r.resolved[0].label === 'ESPN' && r.resolved[0].srKey === 'espn' && r.resolved[0].games === 2; }],
    ['a near name does not resolve (DAZN IND is not DAZN)', () => { const r = judge('x', 200, ok, SR); return r.unresolved.length === 1 && r.unresolved[0].label === 'DAZN IND'; }],
    ['a 403 is not an answer', () => !judge('x', 403, { games: [] }, SR).answered],
    ['a 200 without a games array is not an answer', () => !judge('x', 200, { sport: 'x' }, SR).answered],
    ['a null body is not an answer', () => !judge('x', 200, null, SR).answered],
    ['an empty slate is an answer with 0 games', () => { const r = judge('x', 200, { games: [], source: 'nhle' }, SR); return r.answered && r.games === 0 && r.source === 'nhle'; }],
    ['a game with an empty streams array is not counted as carrying a bundle', () => judge('x', 200, { games: [{ streams: [] }] }, SR).withStreams === 0],
    ['a stream with no label is not a label', () => judge('x', 200, { games: [{ streams: [{ market: 'm' }] }] }, SR).labels.length === 0],
  ];
  let bad = 0;
  for (const [label, f] of cases) { let pass = false; try { pass = !!f(); } catch (_e) { pass = false; } if (!pass) bad += 1; console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}`); }
  console.log(`self-test: ${cases.length - bad} of ${cases.length} cases as declared`);
  process.exit(bad ? 1 : 0);
}

if (argv.includes('--self-test')) selfTest();
else await main();

async function main() {
  const src = fs.readFileSync(path.join(process.cwd(), 'src', 'legacy', 'field.js'), 'utf8');
  const keys = [...src.matchAll(/^\s*if \(FIELD_V2_SOURCES\.(\w+)\)\s*injectV2SportSection\('(\w+)'/gm)].filter((m) => m[1] === m[2]).map((m) => m[2]);
  const base = flag('--relay') || (src.match(/const V2_RELAY_BASE\s*=\s*'([^']+)'/) || [])[1];
  if (!keys.length || !base) { console.error(`ABORT: read ${keys.length} sport keys and relay base ${base} from src/legacy/field.js`); process.exit(3); }
  const from = src.indexOf('const SR = {');
  const to = src.indexOf('\n};', from);
  if (from < 0 || to < 0 || src.indexOf('const SR = {', from + 1) >= 0) { console.error('ABORT: the SR block is not exactly one `const SR = {` ... `};`'); process.exit(3); }
  const ctx = vm.createContext({});
  vm.runInContext(`${src.slice(from, to + 3)}\n;globalThis.__SR = SR;`, ctx);
  const SR = ctx.__SR;
  const date = flag('--date') || new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const rows = [];
  for (const key of keys) {
    let status = 0, body = null, note = '';
    try {
      const r = await fetch(`${base}/v2/games?sport=${encodeURIComponent(key)}&date=${date}`, { signal: AbortSignal.timeout(25000) });
      status = r.status;
      try { body = await r.json(); } catch (e) { note = `body is not JSON: ${e.message}`; }
    } catch (e) { note = `request failed: ${e.message}`; }
    const row = judge(key, status, body, SR);
    if (note) row.note = note;
    rows.push(row);
    console.log(`${key.padEnd(15)} ${String(status).padEnd(4)} ${row.answered ? `games ${row.games}, with streams ${row.withStreams}, with broadcasts ${row.withBroadcasts}, source ${row.source}` : `NOT AN ANSWER ${note}`}${row.labels.length ? `  labels: ${row.labels.join(' | ')}` : ''}`);
  }
  const answered = rows.filter((r) => r.answered);
  const labels = new Map();
  for (const r of rows) for (const x of [...r.resolved, ...r.unresolved]) { const e = labels.get(x.label) || { label: x.label, srKey: x.srKey || null, games: 0, sports: [] }; e.games += x.games; e.sports.push(r.key); labels.set(x.label, e); }
  const labelRows = [...labels.values()].sort((a, b) => a.label.localeCompare(b.label));
  const out = { date, relay: base, sportsNamedInSource: keys.length, sportsAnswered: answered.length, totals: { games: answered.reduce((n, r) => n + r.games, 0), withStreams: answered.reduce((n, r) => n + r.withStreams, 0), withBroadcasts: answered.reduce((n, r) => n + r.withBroadcasts, 0) }, rows, labels: labelRows };
  console.log('\nlabels, against SR by exact name:');
  for (const l of labelRows) console.log(`  ${l.srKey ? 'RESOLVES ' : 'no SR key'}  ${l.label}${l.srKey ? ` -> ${l.srKey}` : ''}  (${l.games} game(s): ${l.sports.join(', ')})`);
  const gamesCarrying = answered.reduce((n, r) => n + r.withStreams, 0);
  const coverage = `coverage: ${answered.length} of ${keys.length} sports answered (the injectV2SportSection call lines of src/legacy/field.js; the CC-CMD counted 20 at 389c2ea), one date (${date}), one reading each; ${gamesCarrying} of ${out.totals.games} games carry a streams bundle; ${labelRows.filter((l) => l.srKey).length} of ${labelRows.length} distinct labels equal an SR name exactly; a sport with 0 games says nothing about a day that has some`;
  console.log(`\n${coverage}`);
  out.coverage = coverage;
  const dir = flag('--out', 'outbox');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `v2-streams-census-${date}.json`), `${JSON.stringify(out, null, 1)}\n`);
  process.exit(answered.length === keys.length ? 0 : 1);
}
