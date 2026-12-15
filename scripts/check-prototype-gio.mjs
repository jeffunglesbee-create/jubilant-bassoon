#!/usr/bin/env node
// check-prototype-gio.mjs: the Story Portal "Game Intelligence" block in prototype.html shows the relay's field.gio.v1.
//
// What it proves, in a real browser against a mocked relay (the slate is the real /v2/games capture
// outbox/fixture-nba-board-20261031.json; the field.gio.v1 body is built from the real served body captured by
// field-laboratory's v2-gio-capture run 2026-12-15, with briefType added as CONTRACTS.md now specifies):
//   - the page asks GET /v2/gio with the game's sport, the slate's date and its espnEventId;
//   - the block shows exactly what that object holds: venue, the brief WITH its type, series, injuries, and the sources line;
//   - the block does not take anything from /context/game or /espn-summary (the page's old, client-side assembly);
//   - a relay that does not serve the object is a NAMED failure in the block, not an absent block and not a substitute.
//
// An assertion is not trusted until it has failed on purpose (Rule 90): `--mutate` breaks prototype.html in a copy, one fault at a time,
// and requires the declared row(s) to go red. Anchors are asserted unique and applied before a result is reported.
//
//   node scripts/check-prototype-gio.mjs            run the rows
//   node scripts/check-prototype-gio.mjs --mutate   run the rows against each mutant
//   node scripts/check-prototype-gio.mjs --live --sport nba --date 2026-12-13 --event 401910098 [--out outbox/prototype-gio-live-<stamp>]
//                                                   the same page against the REAL relay (a runner: *.workers.dev is not reachable from the agent sandbox):
//                                                   the block must show what the deployed /v2/gio served, byte for byte where it quotes it (CONTRACTS.md, Rule 61)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PAGE = path.join(ROOT, 'prototype.html');
const RELAY = 'https://field-relay-nba.jeffunglesbee.workers.dev';
const require = createRequire(import.meta.url);

const slateBody = JSON.parse(fs.readFileSync(path.join(ROOT, 'outbox/fixture-nba-board-20261031.json'), 'utf8')).body;
const GAME = slateBody.games[0]; // espn:401909896, Portland at Utah

const BRIEF = "Jayson Tatum's 36 points and 11 assists tonight powered Boston past Brooklyn 115-105 at Barclays Center.";
const gioBody = (over = {}) => ({
  schema: 'field.gio.v1', id: GAME.id, archiveId: 'NBA_2026-10-31_e401909896', espnEventId: GAME.espnEventId, sport: 'nba', league: 'NBA', state: 'pre',
  start: GAME.start,
  venue: { name: 'Delta Center', city: 'Salt Lake City', state: 'UT', indoor: true },
  broadcast: { streams: [], hasOta: false }, competitors: {}, market: null, leaders: [],
  context: { brief: BRIEF, briefType: 'game_brief', injuriesCount: { away: 3, home: 2 }, seasonSeriesSummary: 'POR leads series 1-0' },
  provenance: { assembledAt: '2026-12-15T10:26:26.490Z', sources: { slate: 'ok', context: 'ok', summary: 'ok' } },
  ...over,
});

// Each scenario is what the relay answers to /v2/gio; /context/game and /espn-summary answer DIFFERENT content on purpose, so a block that read them would show it.
const POISON = 'POISON-FROM-CONTEXT-GAME';
const SCENARIOS = {
  served: { status: 200, body: gioBody() },
  noType: { status: 200, body: gioBody({ context: { brief: BRIEF, briefType: null, injuriesCount: { away: 0, home: 0 }, seasonSeriesSummary: null } }) },
  noBrief: { status: 200, body: gioBody({ context: { brief: null, briefType: null, injuriesCount: { away: 0, home: 0 }, seasonSeriesSummary: null } }) },
  degraded: { status: 200, body: gioBody({ provenance: { assembledAt: 'x', sources: { slate: 'unavailable', context: 'not_archived', summary: 'unavailable' } } }) },
  notFound: { status: 404, body: { ok: false, error: 'game not found on slate' } },
  badGateway: { status: 502, body: { ok: false, error: 'upstream v2/games 500' } },
  otherSchema: { status: 200, body: { schema: 'something.else.v9' } },
  notJson: { status: 200, raw: '<html>not the relay</html>' },
  noEventId: { status: 200, body: gioBody(), stripEventId: true },
};

function rowsFor(name, box, seen) {
  const t = box.text;
  const r = [];
  const has = (id, ok, detail) => r.push({ id, ok: Boolean(ok), detail });
  if (name === 'served') {
    has('G1 asks /v2/gio with sport, slate date and espnEventId', seen.gio.length === 1 && /[?&]sport=nba(&|$)/.test(seen.gio[0]) && /[?&]event=401909896(&|$)/.test(seen.gio[0]) && new RegExp(`[?&]date=${seen.date}(&|$)`).test(seen.gio[0]), seen.gio.join(' | '));
    has('G2 shows the venue from the object', t.includes('Delta Center (Salt Lake City, UT) · Indoor'), t);
    has('G3 shows the brief and its type', t.includes(BRIEF) && /Brief · game brief/.test(t), t);
    has('G4 shows the series line', t.includes('POR leads series 1-0'), t);
    has('G5 shows injuries as the sum of both sides', /Listed Injuries:\s*5/.test(t), t);
    has('G6 shows the sources line from provenance', t.includes('GIO v1 · slate: ok · context: ok · summary: ok'), t);
    has('G7 takes nothing from /context/game or /espn-summary', !t.includes(POISON), t);
  } else if (name === 'noType') {
    has('G8 a brief with no type is shown as a brief, with no invented type', t.includes(BRIEF) && /Brief(?! ·)/.test(t) && !/Brief ·/.test(t), t);
    has('G9 no series and no injuries when the object has none', !/Series:/.test(t) && !/Listed Injuries/.test(t), t);
  } else if (name === 'noBrief') {
    has('G10 no brief means no Brief row, and no substitute text', !/Brief/.test(t) && !t.includes(POISON), t);
  } else if (name === 'degraded') {
    has('G11 a degraded source is shown as the relay reported it', t.includes('GIO v1 · slate: unavailable · context: not_archived · summary: unavailable'), t);
  } else if (name === 'notFound' || name === 'badGateway') {
    const code = name === 'notFound' ? 404 : 502;
    has(`G12 a ${code} is a named failure`, t.includes(`GIO v1 · unavailable (relay answered ${code})`), t);
    has(`G13 a ${code} shows no content from the other routes`, !t.includes(POISON) && !/Venue:/.test(t), t);
  } else if (name === 'notJson') {
    has('G16 a body that is not JSON is a named failure', t.includes('unavailable (relay answered a body that is not JSON)'), t);
  } else if (name === 'noEventId') {
    has('G17 a game with no ESPN event id asks nothing and says why', seen.gio.length === 0 && t.includes('unavailable (this game has no ESPN event id)'), `${seen.gio.length} requests; ${t}`);
  } else if (name === 'otherSchema') {
    has('G14 a different schema is a named failure', t.includes('unavailable (relay answered a different schema)'), t);
  }
  return r;
}

async function runScenario(browser, pagePath, name, sc) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 } });
  const page = await ctx.newPage();
  const seen = { gio: [], date: null };
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith('file://')) return route.continue();
    if (url.startsWith(RELAY)) {
      const u = new URL(url);
      const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
      if (u.pathname === '/v2/games') {
        const sport = u.searchParams.get('sport');
        seen.date = u.searchParams.get('date');
        return json(200, sport === 'nba' ? { ...slateBody, date: seen.date, games: sc.stripEventId ? slateBody.games.map((g, i) => { if (i !== 0) return g; const { espnEventId, ...rest } = g; return rest; }) : slateBody.games } : { sport, date: seen.date, games: [], count: 0 });
      }
      if (u.pathname === '/v2/gio') { seen.gio.push(u.search); return sc.raw != null ? route.fulfill({ status: sc.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: sc.raw }) : json(sc.status, sc.body); }
      if (u.pathname.startsWith('/context/game/')) return json(200, { ok: true, resolved: true, game: { note: POISON, crew: POISON, venue: POISON }, archive: { briefs: [{ brief_text: POISON }], gameBriefs: [{ brief_text: POISON, brief_type: 'poison' }] } });
      if (u.pathname.startsWith('/espn-summary/')) return json(200, { gameInfo: { venue: { fullName: POISON, address: { city: POISON, state: 'XX' } } }, seasonseries: [{ summary: POISON }], injuries: [{ injuries: [{}, {}, {}, {}, {}, {}, {}] }] });
      return json(404, { ok: false });
    }
    return route.fulfill({ status: 200, contentType: url.endsWith('.js') || url.includes('tailwindcss') ? 'application/javascript' : 'text/plain', body: '' });
  });
  await page.goto('file://' + pagePath, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof state !== 'undefined' && Array.isArray(state.games) && state.games.some(g => g.id === 'espn:401909896'), null, { timeout: 15000 });
  await page.evaluate(() => window.openStoryPortal('espn:401909896'));
  // the block is hidden until it has something to say (a served object or a named failure)
  const shown = await page.waitForFunction(() => { const b = document.getElementById('portalGioBox'); return b && !b.classList.contains('hidden') && b.innerText.length > 0; }, null, { timeout: 8000 }).then(() => true, () => false);
  await page.waitForTimeout(250);
  const box = await page.evaluate(() => { const b = document.getElementById('portalGioBox'); return { hidden: !b || b.classList.contains('hidden'), text: b ? b.innerText.replace(/\s+/g, ' ').trim() : '' }; });
  await ctx.close();
  const rows = rowsFor(name, box, seen);
  if (errors.length) rows.push({ id: 'G0 no page error', ok: false, detail: errors.join(' | ') });
  if (box.hidden) rows.push({ id: 'G15 the block is shown (a served object or a named failure)', ok: false, detail: shown ? 'hidden after it was shown' : 'never shown within 8 s' });
  return rows;
}

async function runAll(pagePath) {
  const { chromium } = require('playwright');
  const exe = process.env.PW_CHROMIUM_EXECUTABLE || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] });
  const all = [];
  try {
    for (const [name, sc] of Object.entries(SCENARIOS)) {
      for (const row of await runScenario(browser, pagePath, name, sc)) all.push({ scenario: name, ...row });
    }
  } finally { await browser.close(); }
  return all;
}

// ---- live: the same page, the real relay. Rule 61 (end to end before done): source -> relay -> this page -> DOM.
async function runLive(argv) {
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const sport = arg('--sport'), date = arg('--date'), event = arg('--event'), outBase = arg('--out');
  if (!sport || !date || !event) throw new Error('--live needs --sport, --date and --event');
  const { chromium } = require('playwright');
  const exe = process.env.PW_CHROMIUM_EXECUTABLE || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] });
  const rows = [];
  const has = (id, ok, detail) => rows.push({ scenario: 'live', id, ok: Boolean(ok), detail });
  let served = null, servedText = null, servedStatus = null, requestUrl = null, box = null, game = null, shown = false;
  try {
    const ctx = await browser.newContext({ viewport: { width: 430, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('response', async r => {
      if (new URL(r.url()).pathname === '/v2/gio' && r.url().startsWith(RELAY)) {
        requestUrl = r.url(); servedStatus = r.status();
        try { servedText = await r.text(); served = JSON.parse(servedText); } catch { /* the rows say it */ }
      }
    });
    await page.route('**/cdn.tailwindcss.com/**', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await page.goto('file://' + PAGE, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof state !== 'undefined' && typeof setSlateDate === 'function', null, { timeout: 20000 });
    await page.evaluate(d => setSlateDate(d), date);
    await page.waitForFunction(({ d, e }) => state.date === d && state.games.some(g => String(g.espnEventId) === e), { d: date, e: event }, { timeout: 60000 }).catch(() => null);
    game = await page.evaluate(e => { const g = state.games.find(x => String(x.espnEventId) === e); return g ? { id: g.id, sport: g.sport, league: g.league, away: g.away?.name, home: g.home?.name } : null; }, event);
    if (game) await page.evaluate(id => window.openStoryPortal(id), game.id);
    shown = game ? await page.waitForFunction(() => { const b = document.getElementById('portalGioBox'); return b && !b.classList.contains('hidden') && b.innerText.length > 0; }, null, { timeout: 30000 }).then(() => true, () => false) : false;
    await page.waitForTimeout(500);
    box = await page.evaluate(() => { const b = document.getElementById('portalGioBox'); return { hidden: !b || b.classList.contains('hidden'), text: b ? b.innerText.replace(/\s+/g, ' ').trim() : '' }; });
    await ctx.close();
    has('L0 no page error', errors.length === 0, errors.join(' | '));
  } finally { await browser.close(); }

  has('L1 the slate offered the game, and the page asked /v2/gio for it', Boolean(game) && Boolean(requestUrl) && requestUrl.includes(`sport=${sport}`) && requestUrl.includes(`date=${date}`) && requestUrl.includes(`event=${event}`), `game ${JSON.stringify(game)}; request ${requestUrl}`);
  has('L2 the relay answered 200 with field.gio.v1', servedStatus === 200 && served?.schema === 'field.gio.v1', `HTTP ${servedStatus}; schema ${served?.schema}`);
  const t = box?.text || '';
  has('L3 the block is shown', box && !box.hidden && t.length > 0, shown ? t : `never shown within 30 s; text ${JSON.stringify(t)}`);
  if (served?.schema === 'field.gio.v1') {
    const c = served.context || {};
    has('L4 the block shows the served venue name', !served.venue?.name || t.includes(served.venue.name), `${served.venue?.name} in ${t}`);
    has('L5 the block quotes the served brief exactly', !c.brief || t.includes(c.brief), `${c.brief ? c.brief.length : 0} chars`);
    has('L6 the block names the served brief type', !c.brief || (c.briefType ? t.includes(`Brief · ${String(c.briefType).replace(/_/g, ' ')}`) : /Brief/.test(t) && !/Brief ·/.test(t)), `served briefType ${JSON.stringify(c.briefType)}`);
    const src = served.provenance?.sources || {};
    has('L7 the block shows the served sources line', t.includes(`GIO v1 · slate: ${src.slate} · context: ${src.context} · summary: ${src.summary}`), JSON.stringify(src));
  }
  if (outBase) {
    fs.mkdirSync(path.dirname(path.resolve(ROOT, outBase)), { recursive: true });
    if (servedText != null) fs.writeFileSync(path.resolve(ROOT, outBase + '.json'), servedText);
    const lines = [`prototype.html Story Portal against the real relay: ${sport} ${date} event ${event}`, `request: ${requestUrl}`, `served: HTTP ${servedStatus}, schema ${served?.schema}, briefType ${JSON.stringify(served?.context?.briefType)}, brief ${served?.context?.brief ? served.context.brief.length + ' chars' : JSON.stringify(served?.context?.brief)}`, `block text: ${t}`, ''];
    for (const r of rows) lines.push(`${r.ok ? 'ok  ' : 'RED '} ${r.id}${r.ok ? '' : `   (${r.detail})`}`);
    lines.push('', `check-prototype-gio --live: ${rows.filter(r => r.ok).length} of ${rows.length} rows pass (1 game, real relay)`);
    fs.writeFileSync(path.resolve(ROOT, outBase + '.txt'), lines.join('\n') + '\n');
  }
  return rows;
}

// ---- mutations: each breaks prototype.html in a copy; the declared rows must go red (and no others needed to)
const MUTATIONS = [
  { id: 'M1 reads the stored brief from the wrong key', find: 'if (ctx.brief) {', repl: 'if (ctx.briefx) {', red: ['G3', 'G8'] },
  { id: 'M2 drops the brief type label', find: "${kind ? ` · ${escapeHtml(kind)}` : ''}", repl: '', red: ['G3'] },
  { id: 'M3 asks the relay for the wrong date', find: '&date=${encodeURIComponent(state.date)}', repl: '&date=1999-01-01', red: ['G1'] },
  { id: 'M4 injuries counts only the away side', find: '(Number(inj.away) || 0) + (Number(inj.home) || 0)', repl: '(Number(inj.away) || 0)', red: ['G5'] },
  { id: 'M5 a failed response hides the block instead of naming the failure', find: "rows.push(`<div class=\"text-[#7e7ea0]\">GIO v1 · unavailable (${escapeHtml(failure)})</div>`);", repl: 'return;', red: ['G12', 'G15'] },
  { id: 'M6 a different schema is accepted', find: "if (gio?.schema !== 'field.gio.v1') {", repl: "if (false) {", red: ['G14'] },
  { id: 'M8 a row is taken from another route than /v2/gio', find: 'if (injTotal > 0) rows.push(', repl: "rows.push('<div>POISON-FROM-CONTEXT-GAME</div>'); if (injTotal > 0) rows.push(", red: ['G7', 'G10'] },
  { id: 'M9 a body that is not JSON is not named', find: "try { gio = await r.json(); } catch { renderPortalGio(null, 'relay answered a body that is not JSON'); return; }", repl: 'gio = await r.json();', red: ['G16', 'G15'] },
  { id: 'M10 a game with no event id shows nothing', find: "renderPortalGio(null, 'this game has no ESPN event id');", repl: '', red: ['G17', 'G15'] },
  { id: 'M7 the sources line is not shown', find: "src.slate || 'unknown'", repl: "'ok'", red: ['G11'] },
];

const SEL = (rows) => rows.filter(r => !r.ok);
function show(rows) { for (const r of rows) console.log(`${r.ok ? 'ok  ' : 'RED '} ${r.scenario.padEnd(11)} ${r.id}${r.ok ? '' : `\n      ${r.detail}`}`); }

const main = async () => {
  if (process.argv.includes('--live')) {
    const rows = await runLive(process.argv);
    show(rows);
    const red = SEL(rows);
    console.log(`\ncheck-prototype-gio --live: ${rows.length - red.length} of ${rows.length} rows pass (1 game, real relay)`);
    console.log(red.length ? 'FAIL' : 'PASS');
    process.exit(red.length ? 1 : 0);
  }
  const baseline = await runAll(PAGE);
  show(baseline);
  const redBase = SEL(baseline);
  console.log(`\ncheck-prototype-gio: ${baseline.length - redBase.length} of ${baseline.length} rows pass (${Object.keys(SCENARIOS).length} scenarios, 1 page, mocked relay)`);
  if (redBase.length) { console.log('FAIL'); process.exit(1); }
  if (!process.argv.includes('--mutate')) { console.log('PASS'); return; }

  const src = fs.readFileSync(PAGE, 'utf8');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proto-gio-'));
  let bad = 0;
  for (const m of MUTATIONS) {
    const n = src.split(m.find).length - 1;
    if (n !== 1) { console.log(`MUTANT ${m.id}: anchor matched ${n} times, need exactly 1: NOT APPLIED`); bad++; continue; }
    const out = src.replace(m.find, () => m.repl);
    if (out === src) { console.log(`MUTANT ${m.id}: replacement changed nothing: NOT APPLIED`); bad++; continue; }
    const file = path.join(dir, 'prototype.html');
    fs.writeFileSync(file, out);
    const rows = await runAll(file);
    const red = SEL(rows).map(r => r.id.split(' ')[0]);
    const redSet = [...new Set(red)].sort();
    const ok = m.red.every(id => redSet.includes(id));
    console.log(`MUTANT ${m.id}: ${ok ? 'CAUGHT' : 'NOT CAUGHT'} (declared red ${m.red.join(',')}; red ${redSet.join(',') || 'none'})`);
    if (!ok) bad++;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\n${MUTATIONS.length - bad} of ${MUTATIONS.length} mutants caught by their declared rows`);
  if (bad) { console.log('FAIL'); process.exit(1); }
  console.log('PASS');
};
main().catch(e => { console.error(e); process.exit(1); });
