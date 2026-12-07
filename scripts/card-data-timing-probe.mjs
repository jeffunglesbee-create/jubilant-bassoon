#!/usr/bin/env node
// card-data-timing-probe.mjs: when does the live page's per-card data arrive, and from which sources?
//
// docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 10. Layer 3's F05 and F13 (broadcast chips) went red on 2026-12-07 with no change to the deployed page, and their
// failure said only "0 chips". This probe loads the live page the way Layer 3 does (the 'Desktop Chrome' device, headless, a fresh context per load, a runner's network and clock)
// and, for each load, records:
//   - a timeline: every INTERVAL_MS, how many `.game-card`, `.stream-chip` (F13's count), named chips on cards (F05's count), `.venue-line` and `.card-drama-line` exist, and
//     whether `window._fieldDataReady` is set. The first time each is seen says whether data arrives LATE or not at all within the window. A sample is stamped when the page
//     ANSWERED, and its latency is kept (`evalMs`), so a blocked main thread shows as latency instead of as a late arrival.
//   - every card at the end: its sport, teams, id, the chips it renders (text), whether it has a venue line and a drama line (presence only: the text of a drama line is never
//     read or stored), and the circadian state the page set.
//   - the responses the page itself fetched from the relay's /v2/games and from ESPN's scoreboards, summarised (how many games, how many carry a broadcast value, under which
//     field name: read from the response, not assumed), every non-2xx response and every failed request from those hosts, and a count of the other relay and ESPN paths.
//   - the join of the relay's games to the page's cards (by game id, else by team names): which games carry a relay broadcast value and whether their card renders a chip.
//   - the chips that sit on NO card, and where (the nearest ancestor id), with where the media section is against the viewport. F13 counts a `.stream-chip` anywhere on the page and F05
//     only on a card, and the lazy media grid renders "Watch" links with the same class, so a page-wide chip count can be met by links that are not broadcast chips at all. Found by a
//     dry run of this probe on the built page with the relay's real NBA answer mocked in (2026-12-07): 4 cards with no chip, 10 chips outside them, in #media-grid.
//   - each card's `data-streams` marker (the size of the broadcast bundle the page says the card was GIVEN, written by 46fc3a715) and the six counts the Layer 3 judge in
//     field_browser.test.js tells apart: no marker, a marker that is not a count, marked 0 yet drew a chip, given a bundle, given a bundle and drew no chip, and drew no NAMED chip. A chip's
//     name is its first direct text node (chipHTML writes `>${s.name}` ahead of the badge, price and tooltip spans); textContent includes the tooltip, so it is not a name.
// Before it measures, it runs CONTROLS: nine local fixture pages and one refused navigation, with known behaviour (chips with the cards, 2.5 s late, never, a chip with a tooltip and no name, a chip
// outside any card, one card of every marker kind, no cards, a blocked main thread, relay and ESPN answers including a 403 and an aborted request, a closed port). If a control disagrees the instrument does not measure and exits 1: an instrument that
// cannot tell "late" from "absent" would report either one for the live page.
//
// Usage:
//   node scripts/card-data-timing-probe.mjs --self-test                          pure functions; no network, no browser
//   node scripts/card-data-timing-probe.mjs --controls-only                      the controls in a real browser; no network beyond localhost
//   node scripts/card-data-timing-probe.mjs [--url U] [--loads N] [--window-ms MS] [--json-out FILE]
// Exit: 0 every load observed; 1 self-test or a control failed; 2 at least one live load was not observed (a measurement that failed, not a finding).
// PW_CHROMIUM_EXECUTABLE points at a Chromium binary when the installed Playwright's own revision is absent (a runner does not need it).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIVE_URL = 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
export const DEFAULT_LOADS = 5;
export const WINDOW_MS = 25000;
export const CONTROL_WINDOW_MS = 7000;
export const INTERVAL_MS = 250;
export const LATE_TOLERANCE_MS = 500; // chips first seen within this of the first card read as "with the cards": F13 counts right after the first card appears
export const BROADCAST_KEY_RE = /broadcast|network|tv|stream/i;
export const COUNT_KEYS = ['cards', 'chips', 'chipsNamed', 'venueLines', 'dramaLines'];

// ── pure functions ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

// The first sample time at which `key` is above zero (a count) or true (the ready flag); null when it never is.
export function firstSeen(samples, key) {
  for (const s of samples) {
    const v = s[key];
    if (v === true || (typeof v === 'number' && v > 0)) return s.t;
  }
  return null;
}

export function summarizeTimeline(samples) {
  const seen = {};
  for (const k of [...COUNT_KEYS, 'ready']) seen[k] = firstSeen(samples, k);
  const last = samples.length ? samples[samples.length - 1] : null;
  const final = {};
  for (const k of COUNT_KEYS) final[k] = last ? last[k] : null;
  return { samples: samples.length, firstSeen: seen, final, maxEvalMs: Math.max(0, ...samples.map((s) => s.evalMs || 0)) };
}

// What a load looked like, in one word. `chips` is F13's count (any `.stream-chip` on the page).
export function patternOf(summary) {
  const c = summary.firstSeen.cards;
  const h = summary.firstSeen.chips;
  if (c === null) return 'no-cards';
  if (h === null) return 'cards-without-chips';
  return h - c <= LATE_TOLERANCE_MS ? 'chips-with-cards' : 'chips-after-cards';
}

export function classifyUrl(u) {
  let url;
  try { url = new URL(u); } catch { return { kind: 'other', host: '', pathname: '', path: '' }; }
  const host = url.hostname;
  const p = url.pathname;
  const relay = host.includes('field-relay-nba');
  let kind = 'other';
  if (relay && p === '/v2/games') kind = 'relay-v2-games';
  else if (relay) kind = 'relay-other';
  else if (host === 'site.api.espn.com' && p.includes('/scoreboard')) kind = 'espn-scoreboard';
  else if (host === 'site.api.espn.com') kind = 'espn-other';
  return { kind, host, pathname: p, path: p + url.search };
}

export function isPresent(v) {
  if (v === null || v === undefined || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return true;
}

function labelsOf(v) {
  if (!isPresent(v)) return [];
  const items = Array.isArray(v) ? v : [v];
  return items.map((x) => (typeof x === 'string' ? x : x && (x.label ?? x.name ?? x.network ?? null))).filter((x) => typeof x === 'string' && x !== '');
}

// A /v2/games response: how many games, under which field name(s) a broadcast value lives (found by key name in the response), and how many games carry one.
export function summarizeV2Games(json) {
  const games = Array.isArray(json && json.games) ? json.games : null;
  if (!games) return { ok: false, reason: 'no games array', topKeys: json && typeof json === 'object' ? Object.keys(json) : [] };
  const keys = new Set();
  for (const g of games) for (const k of Object.keys(g || {})) keys.add(k);
  const broadcastKeys = [...keys].filter((k) => BROADCAST_KEY_RE.test(k)).sort();
  const withBroadcast = games.filter((g) => broadcastKeys.some((k) => isPresent(g[k]))).length;
  return { ok: true, sport: json.sport ?? null, date: json.date ?? null, games: games.length, broadcastKeys, withBroadcast };
}

// One row per relay game, for the join with the page's cards.
export function relayGameRows(json) {
  const s = summarizeV2Games(json);
  if (!s.ok) return [];
  return json.games.map((g) => {
    const name = (side) => (typeof g[side] === 'string' ? g[side] : g[side] && g[side].name) || null;
    const labels = [...new Set(s.broadcastKeys.flatMap((k) => labelsOf(g[k])))];
    return { id: g.id ?? null, eventId: g.espnEventId != null ? String(g.espnEventId) : null, sport: g.sport ?? json.sport ?? null, home: name('home'), away: name('away'), labels };
  });
}

export function summarizeEspnScoreboard(json) {
  const events = Array.isArray(json && json.events) ? json.events : null;
  if (!events) return { ok: false, reason: 'no events array', topKeys: json && typeof json === 'object' ? Object.keys(json) : [] };
  const withBroadcasts = events.filter((e) => {
    const bc = e && e.competitions && e.competitions[0] && e.competitions[0].broadcasts;
    return Array.isArray(bc) && bc.some((b) => b && Array.isArray(b.names) && b.names.length > 0);
  }).length;
  return { ok: true, events: events.length, withBroadcasts };
}

const norm = (s) => String(s || '').trim().toLowerCase();

// Relay games against the page's cards: by game id when a card's `data-gameid` equals the relay's `id` or `espnEventId`, else by home AND away name (case-insensitive, exact,
// and never on a blank name). `matchedBy` says which, so a join that only worked by name is visible.
export function joinGamesToCards(rows, cards) {
  return rows.map((r) => {
    const ids = [r.id, r.eventId].filter((x) => x !== null && x !== '');
    let idx = ids.length ? cards.findIndex((c) => ids.includes(c.gameid)) : -1;
    let matchedBy = idx >= 0 ? 'id' : null;
    if (idx < 0 && norm(r.home) !== '' && norm(r.away) !== '') {
      idx = cards.findIndex((c) => norm(c.home) === norm(r.home) && norm(c.away) === norm(r.away));
      if (idx >= 0) matchedBy = 'name';
    }
    const card = idx >= 0 ? cards[idx] : null;
    return {
      id: r.id, sport: r.sport, home: r.home, away: r.away, relayLabels: r.labels,
      cardFound: !!card, cardIndex: idx >= 0 ? idx : null, matchedBy,
      chipCount: card ? card.chips.length : 0, chips: card ? card.chips.map((c) => c.text || c.label || c.srkey || '') : [],
    };
  });
}

export function joinSummary(joined) {
  const withRelay = joined.filter((j) => j.relayLabels.length > 0);
  return {
    relayGames: joined.length,
    relayGamesWithBroadcast: withRelay.length,
    gamesWithCard: joined.filter((j) => j.cardFound).length,
    withBroadcastAndCard: withRelay.filter((j) => j.cardFound).length,
    withBroadcastAndChip: withRelay.filter((j) => j.chipCount > 0).length,
    cardsWithChipButNoRelayBroadcast: joined.filter((j) => j.chipCount > 0 && j.relayLabels.length === 0).length,
  };
}

// The Layer 3 judge's categories (field_browser.test.js judgeStreamCards, which reads the same marker), as counts over the cards of one load. `dataStreams` is the card's data-streams marker as
// written (src/legacy/field.js streamBundleSize), null when the card carries none; a card without the property reads as having no marker.
export const STREAM_MARK = /^\d+$/;
export function markerFacts(cards) {
  const marked = cards.filter((c) => typeof c.dataStreams === 'string');
  const counted = marked.filter((c) => STREAM_MARK.test(c.dataStreams));
  const given = counted.filter((c) => Number(c.dataStreams) > 0);
  return {
    cardsWithoutMarker: cards.length - marked.length,
    cardsMarkerNotCount: marked.length - counted.length,
    cardsMarkedZeroWithChip: counted.filter((c) => Number(c.dataStreams) === 0 && c.chips.length > 0).length,
    cardsGivenBundle: given.length,
    bundleCardsWithoutChip: given.filter((c) => c.chips.length === 0).length,
    bundleCardsWithoutNamedChip: given.filter((c) => !c.chips.some((x) => x.named)).length,
  };
}

// The numbers Task 10's done condition asks for, for one load: cards, cards that render a chip, relay games that carry a broadcast value, and how those line up.
export function loadFacts(r) {
  const cards = r.cards || [];
  const games = r.relayJoin ? r.relayJoin.games : [];
  const j = r.relayJoin ? r.relayJoin.summary : joinSummary([]);
  const matched = new Set(games.filter((g) => g.cardIndex !== null).map((g) => g.cardIndex));
  return {
    cards: cards.length,
    cardsWithChip: cards.filter((c) => c.chips.length > 0).length,
    cardsWithNamedChip: cards.filter((c) => c.chips.some((x) => x.named)).length,
    relayGames: j.relayGames,
    relayGamesWithBroadcast: j.relayGamesWithBroadcast,
    relayBroadcastGamesWithCard: j.withBroadcastAndCard,
    relayBroadcastGamesWithChip: j.withBroadcastAndChip,
    chipCardsWithoutRelayGame: cards.filter((c, i) => c.chips.length > 0 && !matched.has(i)).length,
    chipCardsOnRelayGamesWithoutBroadcast: j.cardsWithChipButNoRelayBroadcast,
    // null is "not measured" (no snapshot was taken), and 0 is "measured, none": the two must not read alike
    chipsOutsideCards: r.outside ? r.outside.count : null,
    mediaCards: r.media ? r.media.cards : null,
    ...markerFacts(cards),
  };
}

// One line per card, beside the relay's broadcast labels for the same game.
export function cardLines(cards, joined) {
  return cards.map((c, i) => {
    const m = joined.find((j) => j.cardIndex === i);
    const chips = c.chips.length ? c.chips.map((x) => (x.text ? x.text : '(blank)')).join(', ') : '-';
    const relay = m ? (m.relayLabels.length ? `${m.relayLabels.join(', ')} (by ${m.matchedBy})` : `(none) (by ${m.matchedBy})`) : '-';
    return `${c.sport || '?'} | ${c.away || '?'} at ${c.home || '?'} | bundle ${typeof c.dataStreams === 'string' ? c.dataStreams : '-'} | chips: ${chips} | relay: ${relay} | venue ${c.venueLine ? 'y' : 'n'} drama ${c.dramaLine ? 'y' : 'n'}`;
  });
}

// The chips on no card and the media section, as two lines. `where` is the nearest ancestor id ('#media-grid') or '(no id)'; the count is the page's, the list is the first 20.
export function outsideLines(outside, media, layout) {
  if (!outside || !media || !layout) return [];
  const where = {};
  for (const c of outside.sample) { const k = c.where === null ? '(no id)' : `#${c.where}`; where[k] = (where[k] || 0) + 1; }
  const texts = [...new Set(outside.sample.map((c) => c.text || '(blank)'))].slice(0, 5);
  const place = Object.keys(where).sort().map((k) => `${k} x${where[k]}`).join(', ');
  const listed = outside.count > outside.sample.length ? ` (first ${outside.sample.length} listed)` : '';
  return [
    `chips on no card: ${outside.count}${listed} | where: ${place || '-'} | text: ${texts.length ? texts.join(', ') : '-'}`,
    `media section: ${media.present ? `present, top ${media.top}px, ${media.cards} media cards` : 'absent'} | viewport ${layout.innerHeight}px high, page ${layout.scrollHeight}px high`,
  ];
}

export const isObserved = (l) => !l.error && !!l.timeline && l.timeline.samples > 0;

// The rows one control reports for one observed load: [what, ok] pairs. Pure, so the self-test can drive it. A fixture that did not load is one red row, and a check that throws is
// one red row naming the exception. Found by mutant B21 of the first mutation run (2026-12-07): with the join empty, a check read `games[0].matchedBy`, the exception rejected the
// Promise.all of all nine controls, and the run ended in a stack trace with no control line printed. The control is red now and the other eight still report.
export function evaluateChecks(c, r) {
  if (r.error && !c.expectError) return [[`the fixture loaded (${r.error})`, false]];
  try { return c.check(r); } catch (e) { return [[`a check threw: ${String(e)}`, false]]; }
}

export function coverageLine(loads, wanted) {
  const observed = loads.filter(isObserved);
  const counts = {};
  for (const l of observed) counts[l.pattern] = (counts[l.pattern] || 0) + 1;
  const pats = Object.keys(counts).sort().map((k) => `${k} ${counts[k]}`).join(', ') || 'none';
  return `coverage: ${observed.length} of ${wanted} loads observed; patterns: ${pats}`;
}

// ── fixtures for the controls ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

// A trimmed copy of a real answer: GET /v2/games?sport=nba&date=2026-12-07 from the relay, read 2026-12-07 with the handoff tool's probe_relay_route (every key kept that the
// probe reads; the broadcast value lives in `streams`, as [{label, market, type}]).
export const REAL_V2 = { sport: 'nba', date: '2026-12-07', games: [
  { id: 'espn:401937103', espnEventId: '401937103', sport: 'nba', league: 'NBA', state: 'pre', home: { name: 'Indiana Pacers', abbr: 'IND', score: 0 }, away: { name: 'Miami Heat', abbr: 'MIA', score: 0 }, venue: 'Gainbridge Fieldhouse', streams: [{ label: 'NBCSN', market: 'National', type: 'TV' }, { label: 'Peacock', market: 'National', type: 'Streaming' }] },
  { id: 'espn:401937104', espnEventId: '401937104', sport: 'nba', league: 'NBA', state: 'pre', home: { name: 'Toronto Raptors', abbr: 'TOR', score: 0 }, away: { name: 'Charlotte Hornets', abbr: 'CHA', score: 0 }, venue: 'Scotiabank Arena', streams: [] },
], count: 2, source: 'espn-wc' };

const FIXTURE_HELPERS = `
var root = document.getElementById('root');
function addCard(id, home, away, streams) { var c = document.createElement('div'); c.className = 'game-card'; if (streams !== undefined) c.setAttribute('data-streams', streams); c.dataset.gameid = id; c.dataset.sport = 'NBA'; c.dataset.home = home; c.dataset.away = away; c.dataset.circadian = 'DAWN'; c.innerHTML = '<div class="stream-row"></div>'; root.appendChild(c); return c; }
function addChip(c, key, label, name, tip) { var a = document.createElement('a'); a.className = 'stream-chip'; a.dataset.srkey = key; a.setAttribute('aria-label', label); a.appendChild(document.createTextNode(name)); if (tip) { var t = document.createElement('span'); t.className = 'chip-tip'; t.textContent = tip; a.appendChild(t); } c.querySelector('.stream-row').appendChild(a); }
function addLine(c, cls) { var d = document.createElement('div'); d.className = cls; d.textContent = 'x'; c.appendChild(d); }
`;
const page = (script) => `<!doctype html><html data-circadian="DAWN"><head><meta charset="utf-8"><title>fixture</title></head><body><div id="root"></div><script>${FIXTURE_HELPERS}${script}</script></body></html>`;

export const FIXTURES = {
  // cards and a chip together at +400 ms, the ready flag at +1200 ms (after the cards on purpose), one recorded page error and one uncaught error. The second card's marker says a bundle of 1 and it draws no chip,
  // so the three bundle numbers on a load's own line read 2, 1 and 0 and differ (a line that printed the wrong one could otherwise hide behind two zeros).
  'with-cards': page(`window._fieldErrors = [{ fn: 'boom' }]; setTimeout(function () { throw new Error('fixture boom'); }, 300); setTimeout(function () { var a = addCard('g1', 'Indiana Pacers', 'Miami Heat', '2'); addChip(a, 'peacock', 'Peacock: Subscription required', 'Peacock', 'Subscription required'); addLine(a, 'venue-line'); addLine(a, 'card-drama-line'); addCard('g2', 'Toronto Raptors', 'Charlotte Hornets', '1'); }, 400); setTimeout(function () { window._fieldDataReady = true; }, 1200);`),
  // the card at +200 ms, the chip at +2500 ms, the drama line at +3500 ms, the venue line at +4300 ms
  'chips-late': page(`setTimeout(function () { window._fieldDataReady = true; window._a = addCard('g1', 'Indiana Pacers', 'Miami Heat'); }, 200); setTimeout(function () { addChip(window._a, 'peacock', 'Peacock: Subscription required', 'Peacock'); }, 2500); setTimeout(function () { addLine(window._a, 'card-drama-line'); }, 3500); setTimeout(function () { addLine(window._a, 'venue-line'); }, 4300);`),
  'no-chips': page(`setTimeout(function () { window._fieldDataReady = true; addCard('g1', 'Indiana Pacers', 'Miami Heat'); }, 200);`),
  // a chip whose name is blank and whose tooltip is not: textContent is non-empty, and the chip has no name
  'empty-chip': page(`setTimeout(function () { window._fieldDataReady = true; var a = addCard('g1', 'Indiana Pacers', 'Miami Heat', '1'); addChip(a, 'x', 'x', '   ', 'Subscription required'); }, 200);`),
  // F13 counts a chip anywhere on the page, F05 only on a card: here three chips exist and no card has one. One card with no chip; 3000 px below it a media section holding two media
  // cards, each with a "Watch" link of the chip class (the shape of the page's lazy media grid, read from its source); and a stray chip on the body, which has no ancestor id.
  'chip-outside-card': page(`setTimeout(function () {
  window._fieldDataReady = true;
  addCard('g1', 'Indiana Pacers', 'Miami Heat', '0');
  var sp = document.createElement('div'); sp.style.height = '3000px'; document.body.appendChild(sp);
  var sec = document.createElement('section'); sec.id = 'media-section'; var grid = document.createElement('div'); grid.id = 'media-grid'; sec.appendChild(grid); document.body.appendChild(sec);
  for (var i = 0; i < 2; i++) { var m = document.createElement('div'); m.className = 'media-card'; var w = document.createElement('a'); w.className = 'stream-chip'; w.textContent = 'Watch \\u2192'; m.appendChild(w); grid.appendChild(m); }
  var s = document.createElement('a'); s.className = 'stream-chip'; s.id = 'banner'; s.appendChild(document.createTextNode('Banner')); var st = document.createElement('span'); st.textContent = 'tip'; s.appendChild(st); document.body.appendChild(s);
}, 200);`),
  'no-cards': page(`setTimeout(function () { window._fieldDataReady = true; }, 200);`),
  // the main thread is busy from +500 ms for 1500 ms and the card is created at the end of it: a sample asked for during the block is answered after it
  'blocked': page(`setTimeout(function () { var t = Date.now(); while (Date.now() - t < 1500) {} window._fieldDataReady = true; addCard('g1', 'Indiana Pacers', 'Miami Heat'); }, 500);`),
  // one card of every kind the Layer 3 judge tells apart (field_browser.test.js judgeStreamCards): marked 0 and drew a chip, a marker that is not a count, a bundle with a named chip, a
  // bundle with no chip, a bundle whose only chip has no name (its tooltip is text, its name is not), and no marker at all
  'marker-oddities': page(`setTimeout(function () {
  window._fieldDataReady = true;
  var a = addCard('m1', 'Home 1', 'Away 1', '0'); addChip(a, 'k', 'k', 'Peacock', 'tip');
  addCard('m2', 'Home 2', 'Away 2', 'x');
  var c = addCard('m3', 'Home 3', 'Away 3', '3'); addChip(c, 'k', 'k', 'NBC', 'tip');
  addCard('m4', 'Home 4', 'Away 4', '2');
  var e = addCard('m5', 'Home 5', 'Away 5', '1'); addChip(e, 'k', 'k', '  ', 'tip');
  addCard('m6', 'Home 6', 'Away 6');
}, 200);`),
  // the page asks the relay and ESPN (answers supplied by the control, see networkSetup); the first relay game gets a card id equal to the relay id, the second a different one
  'with-network': page(`setTimeout(function () {
  window._fieldDataReady = true;
  fetch('https://field-relay-nba.jeffunglesbee.workers.dev/v2/games?sport=nba&date=2026-12-07').then(function (r) { return r.json(); }).then(function (j) {
    j.games.forEach(function (g, i) { var c = addCard(i === 0 ? g.id : 'sweep-' + i, g.home.name, g.away.name, String(g.streams.length)); if (g.streams.length) addChip(c, 'k' + i, g.streams[0].label, g.streams[0].label, 'tip'); });
  });
  fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=20261207&limit=50');
  fetch('https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates=20261207&limit=50');
  fetch('https://field-relay-nba.jeffunglesbee.workers.dev/context/date?date=2026-12-07');
  fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates=20261207&limit=50').catch(function () {});
  fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams');
  fetch('/missing.json');
}, 200);`),
};

async function networkSetup(page) {
  const json = (body, status = 200) => ({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  await page.route(/field-relay-nba[^/]*\/v2\/games\?/, (route) => route.fulfill(json(REAL_V2)));
  await page.route(/site\.api\.espn\.com\/.*\/basketball\/nba\/scoreboard/, (route) => route.fulfill(json({ code: 403, message: 'forbidden' }, 403)));
  await page.route(/site\.api\.espn\.com\/.*\/hockey\/nhl\/scoreboard/, (route) => route.fulfill(json({ events: [{ competitions: [{ broadcasts: [{ names: ['ESPN'] }] }] }, { competitions: [{ broadcasts: [] }] }] })));
  await page.route(/field-relay-nba[^/]*\/context\/date/, (route) => route.fulfill(json({ games: { regular: [], postseason: [] } })));
  await page.route(/site\.api\.espn\.com\/.*\/soccer\/eng\.1\/scoreboard/, (route) => route.abort('failed'));
  await page.route(/site\.api\.espn\.com\/.*\/basketball\/nba\/teams/, (route) => route.fulfill(json({ sports: [] })));
}

const within = (v, lo, hi) => v !== null && v >= lo && v <= hi;
export const CONTROLS = [
  { name: 'with-cards', check: (r) => [
      ['pattern is chips-with-cards', r.pattern === 'chips-with-cards'],
      ['two cards, one chip, one named chip', r.timeline.final.cards === 2 && r.timeline.final.chips === 1 && r.timeline.final.chipsNamed === 1],
      ['the chip is on the first card only, its name is the text before the tooltip and not the tooltip', r.cards.length === 2 && r.cards[0].chips.length === 1 && r.cards[0].chips[0].text === 'Peacock' && r.cards[0].chips[0].named === true && r.cards[1].chips.length === 0],
      ['venue and drama lines are counted and flagged on the first card only', r.timeline.final.venueLines === 1 && r.timeline.final.dramaLines === 1 && r.cards[0].venueLine === true && r.cards[0].dramaLine === true && r.cards[1].venueLine === false && r.cards[1].dramaLine === false],
      ['ready is first seen well after the cards (it is its own signal)', r.timeline.firstSeen.ready !== null && r.timeline.firstSeen.cards !== null && r.timeline.firstSeen.ready - r.timeline.firstSeen.cards >= 400],
      ['the page circadian state is read, on the page and on the card', r.env.circadian === 'DAWN' && r.cards[0].circadian === 'DAWN'],
      ['recorded page error names are read', JSON.stringify(r.env.fieldErrors) === '["boom"]'],
      ['card ids and team names are read', r.cards[0].gameid === 'g1' && r.cards[0].home === 'Indiana Pacers' && r.cards[0].away === 'Miami Heat' && r.cards[0].sport === 'NBA'],
      ['an uncaught page error is recorded', r.pageErrors.length === 1 && /fixture boom/.test(r.pageErrors[0])],
      ['the Desktop Chrome device is applied (a user agent without Headless)', /Chrome\//.test(r.env.userAgent) && !/Headless/.test(r.env.userAgent)],
      ['the cards read their data-streams markers as written (a bundle of 2, and a bundle of 1 that drew no chip)', r.cards[0].dataStreams === '2' && r.cards[1].dataStreams === '1'],
      ['no chip is on no card (the one chip is on its card), and there is no media section', r.outside.count === 0 && r.outside.sample.length === 0 && r.media.present === false && r.media.top === null && r.media.cards === 0],
      ['the viewport and page heights are read', r.layout.innerHeight > 0 && r.layout.scrollHeight > 0],
    ] },
  { name: 'chips-late', check: (r) => [
      ['pattern is chips-after-cards', r.pattern === 'chips-after-cards'],
      ['the chip is first seen near 2.5 s', within(r.timeline.firstSeen.chips, 2200, 4500)],
      ['the card is first seen before the chip', r.timeline.firstSeen.cards !== null && r.timeline.firstSeen.cards < r.timeline.firstSeen.chips],
      ['the drama line is first seen after the chip, and the venue line after the drama line', r.timeline.firstSeen.dramaLines > r.timeline.firstSeen.chips && r.timeline.firstSeen.venueLines > r.timeline.firstSeen.dramaLines],
      ['the chip and its name are counted in the end', r.timeline.final.chips === 1 && r.timeline.final.chipsNamed === 1],
    ] },
  { name: 'no-chips', check: (r) => [
      ['pattern is cards-without-chips', r.pattern === 'cards-without-chips'],
      ['one card, no chip, no lines', r.timeline.final.cards === 1 && r.timeline.final.chips === 0 && r.timeline.final.venueLines === 0 && r.timeline.final.dramaLines === 0],
      ['chips and lines are never seen', r.timeline.firstSeen.chips === null && r.timeline.firstSeen.venueLines === null && r.timeline.firstSeen.dramaLines === null],
    ] },
  { name: 'empty-chip', check: (r) => [
      ['a chip element with blank text counts as a chip and not as a named chip', r.timeline.final.chips === 1 && r.timeline.final.chipsNamed === 0],
      ['the card row says the chip has no name, although its tooltip is text', r.cards[0].chips.length === 1 && r.cards[0].chips[0].named === false && r.cards[0].chips[0].text === ''],
      ['the facts count a card with a chip and no card with a named chip', loadFacts(r).cardsWithChip === 1 && loadFacts(r).cardsWithNamedChip === 0],
    ] },
  { name: 'chip-outside-card', check: (r) => [
      ['F13 would count all three chips (page-wide) and F05 none (on a card)', r.timeline.final.chips === 3 && r.timeline.final.chipsNamed === 0],
      ['no card carries a chip, and its marker says it was given none', r.cards.length === 1 && r.cards[0].chips.length === 0 && loadFacts(r).cardsWithChip === 0 && r.cards[0].dataStreams === '0'],
      ['the three chips are listed as on no card, in page order: two in #media-grid and one with no ancestor id, by their name and not their tooltip', r.outside.count === 3 && JSON.stringify(r.outside.sample.map((c) => `${c.where}:${c.text}`)) === JSON.stringify(['media-grid:Watch →', 'media-grid:Watch →', 'null:Banner'])],
      ['the facts count them, and the two media cards', loadFacts(r).chipsOutsideCards === 3 && loadFacts(r).mediaCards === 2],
      ['the media section is found below the viewport with its two media cards, and the page is taller than the viewport', r.media.present === true && r.media.cards === 2 && within(r.media.top, 2900, 3300) && r.layout.scrollHeight >= 3000 && r.layout.innerHeight > 0 && r.layout.innerHeight < r.media.top],
    ] },
  { name: 'marker-oddities', check: (r) => {
      const k = loadFacts(r);
      return [
        ['every marker is read as written, and a card without one reads null', JSON.stringify(r.cards.map((c) => c.dataStreams)) === JSON.stringify(['0', 'x', '3', '2', '1', null])],
        ['the six marker counts are the judge\'s categories: 1 unmarked, 1 not a count, 1 marked 0 that drew a chip, 3 given a bundle, 1 of those with no chip, 2 with no named chip', JSON.stringify({ cardsWithoutMarker: k.cardsWithoutMarker, cardsMarkerNotCount: k.cardsMarkerNotCount, cardsMarkedZeroWithChip: k.cardsMarkedZeroWithChip, cardsGivenBundle: k.cardsGivenBundle, bundleCardsWithoutChip: k.bundleCardsWithoutChip, bundleCardsWithoutNamedChip: k.bundleCardsWithoutNamedChip }) === JSON.stringify({ cardsWithoutMarker: 1, cardsMarkerNotCount: 1, cardsMarkedZeroWithChip: 1, cardsGivenBundle: 3, bundleCardsWithoutChip: 1, bundleCardsWithoutNamedChip: 2 })],
        ['a chip with a tooltip and no name is a chip and is not named; a named chip is read by its name', r.cards[4].chips.length === 1 && r.cards[4].chips[0].named === false && r.cards[4].chips[0].text === '' && r.cards[2].chips[0].text === 'NBC' && k.cardsWithChip === 3 && k.cardsWithNamedChip === 2],
      ];
    } },
  { name: 'no-cards', check: (r) => [
      ['pattern is no-cards', r.pattern === 'no-cards'],
      ['the sampler ran at its interval for the whole window (12 to 30 samples in 7 s)', r.timeline.samples >= 12 && r.timeline.samples <= 30],
      ['ready is still seen, and no card is', r.timeline.firstSeen.ready !== null && loadFacts(r).cards === 0],
    ] },
  { name: 'blocked', check: (r) => [
      ['the card is first seen when the page answered, after the main thread was released, not when the sample was asked for', within(r.timeline.firstSeen.cards, 1900, 4500)],
      ['the blocked answer shows as latency', r.timeline.maxEvalMs >= 1000],
    ] },
  { name: 'with-network', windowMs: 4500, setup: networkSetup, check: (r) => {
      const v2 = r.net.v2[0];
      const e200 = r.net.espn.find((e) => e.status === 200);
      const e403 = r.net.espn.find((e) => e.status === 403);
      const j = r.relayJoin;
      return [
        ['one /v2/games response, parsed: 2 games, 1 with a broadcast value, found under "streams"', r.net.v2.length === 1 && !!v2 && v2.ok === true && v2.games === 2 && v2.withBroadcast === 1 && JSON.stringify(v2.broadcastKeys) === '["streams"]'],
        ['two ESPN scoreboard answers: a 200 with 2 events and 1 with broadcasts, and a 403 recorded as not parsed', r.net.espn.length === 2 && !!e200 && e200.events === 2 && e200.withBroadcasts === 1 && !!e403 && e403.ok === false],
        ['the 403 is listed as non-2xx with its host, and nothing else is', r.net.nonOk.length === 1 && r.net.nonOk[0].status === 403 && r.net.nonOk[0].host === 'site.api.espn.com' && r.net.nonOk[0].kind === 'espn-scoreboard'],
        ['other relay and ESPN routes are counted by path and status', r.net.paths['relay-other /context/date 200'] === 1 && r.net.paths['espn-other /apis/site/v2/sports/basketball/nba/teams 200'] === 1],
        ['every classified response is counted by kind and status', r.net.counts['relay-v2-games 200'] === 1 && r.net.counts['espn-scoreboard 200'] === 1 && r.net.counts['espn-scoreboard 403'] === 1 && r.net.counts['relay-other 200'] === 1 && r.net.counts['espn-other 200'] === 1],
        ['an aborted ESPN request is recorded as failed, with its reason', r.net.failed.length === 1 && r.net.failed[0].kind === 'espn-scoreboard' && typeof r.net.failed[0].failure === 'string' && r.net.failed[0].failure.length > 0],
        ['the join counts: 2 relay games, 1 with a broadcast, both with a card, the chip on the broadcast game', JSON.stringify(j.summary) === JSON.stringify({ relayGames: 2, relayGamesWithBroadcast: 1, gamesWithCard: 2, withBroadcastAndCard: 1, withBroadcastAndChip: 1, cardsWithChipButNoRelayBroadcast: 0 })],
        ['the first game joins by id, the second by name', j.games[0].matchedBy === 'id' && j.games[1].matchedBy === 'name'],
        ['the facts line up', JSON.stringify(loadFacts(r)) === JSON.stringify({ cards: 2, cardsWithChip: 1, cardsWithNamedChip: 1, relayGames: 2, relayGamesWithBroadcast: 1, relayBroadcastGamesWithCard: 1, relayBroadcastGamesWithChip: 1, chipCardsWithoutRelayGame: 0, chipCardsOnRelayGamesWithoutBroadcast: 0, chipsOutsideCards: 0, mediaCards: 0, cardsWithoutMarker: 0, cardsMarkerNotCount: 0, cardsMarkedZeroWithChip: 0, cardsGivenBundle: 1, bundleCardsWithoutChip: 0, bundleCardsWithoutNamedChip: 0 })],
      ];
    } },
  { name: 'refused', url: () => 'http://127.0.0.1:1/', windowMs: 2000, expectError: true, check: (r) => [
      ['a navigation to a closed port is recorded as an error', typeof r.error === 'string' && r.error.length > 0],
      ['no sample was taken, so the load reads as no cards and is not observed', r.timeline.samples === 0 && r.pattern === 'no-cards' && isObserved(r) === false],
      ['coverage does not count it', coverageLine([r], 1) === 'coverage: 0 of 1 loads observed; patterns: none'],
    ] },
];

// ── browser side ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const COUNTS_IN_PAGE = () => ({
  cards: document.querySelectorAll('.game-card').length,
  chips: document.querySelectorAll('.stream-chip').length,
  // F05's count: a chip on a card with a NAME, which is its first direct text node. textContent includes the tooltip span, so it is non-empty for a chip with no name.
  chipsNamed: Array.from(document.querySelectorAll('.game-card .stream-chip')).filter((el) => Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim() !== '')).length,
  venueLines: document.querySelectorAll('.venue-line').length,
  dramaLines: document.querySelectorAll('.card-drama-line').length,
  ready: !!window._fieldDataReady,
});

// Presence only for the venue and drama lines: the text of a drama line is a value the page shows after a game and not before (ADR-002), and this probe has no use for it.
const SNAPSHOT_IN_PAGE = () => ({
  env: {
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    localHour: new Date().getHours(),
    circadian: document.documentElement.dataset.circadian || null,
    innerWidth: window.innerWidth,
    href: location.href,
    userAgent: navigator.userAgent,
    fieldErrors: (window._fieldErrors || []).map((e) => e && e.fn).filter(Boolean),
  },
  cards: Array.from(document.querySelectorAll('.game-card')).map((el) => ({
    sport: el.dataset.sport || null,
    gameid: el.dataset.gameid || null,
    home: el.dataset.home || null,
    away: el.dataset.away || null,
    circadian: el.dataset.circadian || null,
    streamRow: !!el.querySelector('.stream-row'),
    // the size of the bundle the page says this card was given (src/legacy/field.js streamBundleSize), as written: null when the card carries no marker
    dataStreams: el.getAttribute('data-streams'),
    chips: Array.from(el.querySelectorAll('.stream-chip')).map((c) => { const t = Array.from(c.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim() !== ''); const name = t ? t.textContent.trim().slice(0, 40) : ''; return { srkey: c.dataset.srkey || null, label: (c.getAttribute('aria-label') || '').slice(0, 60), text: name, named: name !== '' }; }),
    venueLine: !!el.querySelector('.venue-line'),
    dramaLine: !!el.querySelector('.card-drama-line'),
  })),
  // The chips on no card: how many, and the first 20 by the nearest ancestor id and their text. Every `.stream-chip` is on a card or here, so the two add up to F13's page-wide count.
  outside: (() => {
    const all = Array.from(document.querySelectorAll('.stream-chip')).filter((c) => !c.closest('.game-card'));
    return { count: all.length, sample: all.slice(0, 20).map((c) => { const a = c.parentElement.closest('[id]'); const t = Array.from(c.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim() !== ''); return { where: a ? a.id.slice(0, 40) : null, text: t ? t.textContent.trim().slice(0, 40) : '' }; }) };
  })(),
  // The lazy media grid renders only once #media-section is near the viewport: its place, and how many media cards it holds.
  media: (() => {
    const s = document.getElementById('media-section');
    return { present: !!s, top: s ? Math.round(s.getBoundingClientRect().top) : null, cards: document.querySelectorAll('#media-grid .media-card').length };
  })(),
  layout: { innerHeight: window.innerHeight, scrollHeight: document.documentElement.scrollHeight },
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One fresh-context load: navigate, sample until windowMs, snapshot. Never throws; a failed navigation is recorded in `error`. `setup(page)` runs before navigation (controls only).
export async function observeLoad({ browser, devices, url, windowMs, intervalMs, setup }) {
  const ctx = await browser.newContext({ ...devices['Desktop Chrome'] });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const net = { v2: [], espn: [], nonOk: [], failed: [], counts: {}, paths: {} };
  const bodies = [];
  const pending = [];
  const pageErrors = [];
  page.on('response', (resp) => {
    const c = classifyUrl(resp.url());
    const status = resp.status();
    const t = Date.now() - t0;
    const ck = `${c.kind} ${status}`;
    net.counts[ck] = (net.counts[ck] || 0) + 1;
    if (c.kind === 'relay-other' || c.kind === 'espn-other') {
      const pk = `${c.kind} ${c.pathname} ${status}`;
      if (net.paths[pk] || Object.keys(net.paths).length < 80) net.paths[pk] = (net.paths[pk] || 0) + 1;
    }
    if (status >= 400 && c.kind !== 'other' && net.nonOk.length < 40) net.nonOk.push({ t, status, kind: c.kind, host: c.host, path: c.path.slice(0, 140) });
    if (c.kind !== 'relay-v2-games' && c.kind !== 'espn-scoreboard') return;
    const into = c.kind === 'relay-v2-games' ? net.v2 : net.espn;
    pending.push((async () => {
      try {
        const json = await resp.json();
        if (c.kind === 'relay-v2-games') { into.push({ t, status, path: c.path.slice(0, 160), ...summarizeV2Games(json) }); bodies.push(json); }
        else into.push({ t, status, path: c.path.slice(0, 160), ...summarizeEspnScoreboard(json) });
      } catch (e) {
        into.push({ t, status, path: c.path.slice(0, 160), ok: false, reason: `body: ${String(e && e.message).slice(0, 80)}` });
      }
    })());
  });
  page.on('requestfailed', (req) => {
    const c = classifyUrl(req.url());
    if (c.kind === 'other' || net.failed.length >= 40) return;
    net.failed.push({ t: Date.now() - t0, kind: c.kind, host: c.host, path: c.path.slice(0, 140), failure: (req.failure() && req.failure().errorText) || null });
  });
  page.on('pageerror', (e) => { if (pageErrors.length < 5) pageErrors.push(String(e && e.message).slice(0, 160)); });
  const samples = [];
  let error = null;
  let evalErrors = 0;
  let snap = null;
  try {
    if (setup) await setup(page);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    while (Date.now() - t0 < windowMs) {
      const asked = Date.now();
      try {
        const counts = await page.evaluate(COUNTS_IN_PAGE);
        samples.push({ t: Date.now() - t0, evalMs: Date.now() - asked, ...counts });
      } catch { evalErrors++; }
      await sleep(intervalMs);
    }
    snap = await page.evaluate(SNAPSHOT_IN_PAGE);
  } catch (e) {
    error = String(e && e.message).split('\n')[0].slice(0, 200);
  }
  await Promise.allSettled(pending);
  await ctx.close();
  const timeline = summarizeTimeline(samples);
  const cards = snap ? snap.cards : [];
  const rows = bodies.flatMap((j) => relayGameRows(j));
  const joined = joinGamesToCards(rows, cards);
  return {
    error, evalErrors, pageErrors, pattern: patternOf(timeline), timeline,
    // only the samples at which something changed, plus the first and the last: the full series carries no more information
    changes: samples.filter((s, i) => i === 0 || i === samples.length - 1 || COUNT_KEYS.some((k) => s[k] !== samples[i - 1][k]) || s.ready !== samples[i - 1].ready),
    env: snap ? snap.env : null, cards, net,
    outside: snap ? snap.outside : null, media: snap ? snap.media : null, layout: snap ? snap.layout : null,
    relayJoin: { summary: joinSummary(joined), games: joined },
  };
}

// ── fixture server ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export function startFixtureServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const name = decodeURIComponent((req.url || '').replace(/^\/f\//, '').replace(/\.html.*$/, ''));
      const body = FIXTURES[name];
      if (!body) { res.writeHead(404); res.end('no fixture'); return; }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(body);
    });
    server.listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
  });
}

export async function runControls({ browser, devices, intervalMs = INTERVAL_MS, windowMs = CONTROL_WINDOW_MS }) {
  const server = await startFixtureServer();
  try {
    // concurrently: each control has its own browser context, and the fixtures' timings leave wide bands
    return await Promise.all(CONTROLS.map(async (c) => {
      const url = c.url ? c.url(server.base) : `${server.base}/f/${c.name}.html`;
      const r = await observeLoad({ browser, devices, url, windowMs: c.windowMs || windowMs, intervalMs, setup: c.setup });
      const checks = evaluateChecks(c, r);
      return { name: c.name, ok: checks.every(([, ok]) => ok), checks: checks.map(([what, ok]) => ({ what, ok })), pattern: r.pattern, firstSeen: r.timeline.firstSeen };
    }));
  } finally { server.close(); }
}

// ── self-test (pure functions) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

export function selfTestChecks() {
  const safely = (f) => { try { return f(); } catch { return false; } };
  const S =(n, o) => ({ t: n, cards: 0, chips: 0, chipsNamed: 0, venueLines: 0, dramaLines: 0, ready: false, ...o });
  const series = [S(0), S(250), S(500, { cards: 3, ready: true, evalMs: 40 }), S(750, { cards: 3, ready: true, chips: 1, evalMs: 900 }), S(1000, { cards: 3, chips: 1, chipsNamed: 1, dramaLines: 2, ready: true })];
  const sum = summarizeTimeline(series);
  const rows = relayGameRows(REAL_V2);
  const chip = (text) => ({ srkey: 'k', label: 'l', text, named: text.length > 0 });
  const cards = [
    { sport: 'NBA', gameid: 'sweep-1', home: 'indiana pacers', away: 'MIAMI HEAT', dataStreams: '2', chips: [chip('Peacock')], venueLine: true, dramaLine: false },
    { sport: 'NBA', gameid: 'sweep-2', home: 'Toronto Raptors', away: 'Charlotte Hornets', dataStreams: '0', chips: [], venueLine: false, dramaLine: true },
    { sport: 'NHL', gameid: 'x9', home: 'Boston Bruins', away: 'Detroit Red Wings', dataStreams: '3', chips: [chip('ESPN+'), chip('')], venueLine: false, dramaLine: false },
    { sport: 'NHL', gameid: 'x10', home: 'Dallas Stars', away: 'Utah Mammoth', dataStreams: null, chips: [chip('NHL Network')], venueLine: true, dramaLine: true },
  ];
  const joined = joinGamesToCards(rows, cards);
  const js = joinSummary(joined);
  const facts = loadFacts({ cards, relayJoin: { games: joined, summary: js } });
  const byId = joinGamesToCards(rows, [{ gameid: 'espn:401937104', home: 'zzz', away: 'yyy', chips: [] }, { gameid: 'espn:401937103', home: 'zzz', away: 'yyy', chips: [chip('A')] }]);
  const lines = cardLines(cards, joined);
  return [
    ['firstSeen: the first sample above zero', firstSeen(series, 'cards') === 500 && firstSeen(series, 'chips') === 750 && firstSeen(series, 'dramaLines') === 1000],
    ['firstSeen: null when never seen', firstSeen(series, 'venueLines') === null && firstSeen([S(0), S(250)], 'ready') === null],
    ['firstSeen: ready is the first true sample, and zero is not seen', firstSeen(series, 'ready') === 500 && firstSeen([S(0, { cards: 0 })], 'cards') === null],
    ['summarizeTimeline: final counts are the last sample, and the slowest answer is kept', sum.final.cards === 3 && sum.final.chipsNamed === 1 && sum.final.dramaLines === 2 && sum.samples === 5 && sum.maxEvalMs === 900],
    ['summarizeTimeline: an empty series has null counts and no latency', summarizeTimeline([]).final.cards === null && summarizeTimeline([]).maxEvalMs === 0],
    ['patternOf: no cards', patternOf(summarizeTimeline([S(0), S(250)])) === 'no-cards'],
    ['patternOf: cards and never a chip', patternOf(summarizeTimeline([S(0, { cards: 1 }), S(250, { cards: 1 })])) === 'cards-without-chips'],
    ['patternOf: chips within tolerance of the first card', patternOf(summarizeTimeline([S(0, { cards: 1 }), S(250, { cards: 1, chips: 1 }), S(500, { cards: 1, chips: 1 })])) === 'chips-with-cards'],
    ['patternOf: a chip exactly at the tolerance is still with the cards', patternOf(summarizeTimeline([S(0, { cards: 1 }), S(LATE_TOLERANCE_MS, { cards: 1, chips: 1 })])) === 'chips-with-cards'],
    ['patternOf: a chip past the tolerance is after the cards', patternOf(summarizeTimeline([S(0, { cards: 1 }), S(LATE_TOLERANCE_MS + 250, { cards: 1, chips: 1 })])) === 'chips-after-cards'],
    ['classifyUrl: the relay v2 games route, with its pathname', classifyUrl('https://field-relay-nba.jeffunglesbee.workers.dev/v2/games?sport=nba&date=2026-12-07').kind === 'relay-v2-games' && classifyUrl('https://field-relay-nba.jeffunglesbee.workers.dev/v2/games?sport=nba').pathname === '/v2/games'],
    ['classifyUrl: another relay route is not the v2 games route', classifyUrl('https://field-relay-nba.jeffunglesbee.workers.dev/v2/games/live').kind === 'relay-other'],
    ['classifyUrl: ESPN scoreboard and ESPN other', classifyUrl('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=20261207&limit=50').kind === 'espn-scoreboard' && classifyUrl('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams').kind === 'espn-other'],
    ['classifyUrl: any other host, and a malformed URL, are other', classifyUrl('https://example.com/v2/games').kind === 'other' && classifyUrl('not a url').kind === 'other'],
    ['isPresent: empty values are absent', !isPresent(null) && !isPresent(undefined) && !isPresent('') && !isPresent([]) && !isPresent({})],
    ['isPresent: non-empty values are present', isPresent('x') && isPresent([1]) && isPresent({ a: 1 }) && isPresent(0)],
    ['summarizeV2Games: the field name is read from the response', JSON.stringify(summarizeV2Games(REAL_V2).broadcastKeys) === '["streams"]'],
    ['summarizeV2Games: only games with a non-empty value count', summarizeV2Games(REAL_V2).withBroadcast === 1 && summarizeV2Games(REAL_V2).games === 2],
    ['summarizeV2Games: a body without games is reported, not counted as zero games', summarizeV2Games({ error: 'x' }).ok === false && summarizeV2Games(null).ok === false],
    ['relayGameRows: names, ids and labels come out of the response shape', rows.length === 2 && rows[0].home === 'Indiana Pacers' && rows[0].away === 'Miami Heat' && rows[0].id === 'espn:401937103' && rows[0].eventId === '401937103' && JSON.stringify(rows[0].labels) === '["NBCSN","Peacock"]' && rows[1].labels.length === 0],
    ['summarizeEspnScoreboard: competitions with a named broadcast', (() => { const s = summarizeEspnScoreboard({ events: [{ competitions: [{ broadcasts: [{ names: ['ESPN'] }] }] }, { competitions: [{ broadcasts: [] }] }, { competitions: [{ broadcasts: [{ names: [] }] }] }, { competitions: [{}] }] }); return s.ok && s.events === 4 && s.withBroadcasts === 1; })()],
    ['summarizeEspnScoreboard: a body without events is reported', summarizeEspnScoreboard({}).ok === false],
    ['joinGamesToCards: matched by name, case-insensitively on both names', joined[0].cardFound === true && joined[0].matchedBy === 'name' && joined[0].cardIndex === 0 && joined[0].chipCount === 1 && joined[1].cardFound === true && joined[1].cardIndex === 1 && joined[1].chipCount === 0],
    ['joinGamesToCards: matched by the relay id, before any name, and to the right card', byId[0].matchedBy === 'id' && byId[0].cardIndex === 1 && byId[1].matchedBy === 'id' && byId[1].cardIndex === 0],
    ['joinGamesToCards: the event id alone matches', joinGamesToCards(rows, [{ gameid: '401937103', home: 'q', away: 'r', chips: [] }])[0].matchedBy === 'id'],
    ['joinGamesToCards: home and away are not interchangeable', joinGamesToCards(rows, [{ gameid: 'z', home: 'Miami Heat', away: 'Indiana Pacers', chips: [chip('x')] }])[0].cardFound === false],
    ['joinGamesToCards: the same home with a different away is not a match', joinGamesToCards(rows, [{ gameid: 'z', home: 'Indiana Pacers', away: 'Boston Celtics', chips: [] }])[0].cardFound === false],
    ['joinGamesToCards: a nameless relay row never matches a nameless card', joinGamesToCards([{ id: null, eventId: null, home: null, away: null, labels: ['A'] }], [{ gameid: null, home: null, away: null, chips: [chip('a')] }])[0].cardFound === false],
    ['joinGamesToCards: a card without an id never matches on id', joinGamesToCards([{ id: 'espn:1', eventId: '1', home: 'a', away: 'b', labels: [] }], [{ gameid: null, home: 'c', away: 'd', chips: [] }])[0].cardFound === false],
    ['joinGamesToCards: no card, no match', joinGamesToCards(rows, [])[0].cardFound === false],
    ['joinSummary: counts', js.relayGames === 2 && js.relayGamesWithBroadcast === 1 && js.gamesWithCard === 2 && js.withBroadcastAndCard === 1 && js.withBroadcastAndChip === 1 && js.cardsWithChipButNoRelayBroadcast === 0],
    ['joinSummary: a chip on a game the relay gave no broadcast', joinSummary(joinGamesToCards(rows, [{ gameid: 'z', home: 'Toronto Raptors', away: 'Charlotte Hornets', chips: [chip('NBA TV')] }])).cardsWithChipButNoRelayBroadcast === 1],
    ['loadFacts: cards, chips, named chips, relay numbers, and chip cards no relay game accounts for', facts.cards === 4 && facts.cardsWithChip === 3 && facts.cardsWithNamedChip === 3 && facts.relayGames === 2 && facts.relayGamesWithBroadcast === 1 && facts.relayBroadcastGamesWithCard === 1 && facts.relayBroadcastGamesWithChip === 1 && facts.chipCardsWithoutRelayGame === 2 && facts.chipCardsOnRelayGamesWithoutBroadcast === 0],
    ['loadFacts: a load with no join and no snapshot (chips on no card and media cards are unknown, null, and not zero)', JSON.stringify(loadFacts({ cards: [] })) === JSON.stringify({ cards: 0, cardsWithChip: 0, cardsWithNamedChip: 0, relayGames: 0, relayGamesWithBroadcast: 0, relayBroadcastGamesWithCard: 0, relayBroadcastGamesWithChip: 0, chipCardsWithoutRelayGame: 0, chipCardsOnRelayGamesWithoutBroadcast: 0, chipsOutsideCards: null, mediaCards: null, cardsWithoutMarker: 0, cardsMarkerNotCount: 0, cardsMarkedZeroWithChip: 0, cardsGivenBundle: 0, bundleCardsWithoutChip: 0, bundleCardsWithoutNamedChip: 0 })],
    ['cardLines: chips and relay labels side by side, blank chips shown, unmatched cards marked', lines.length === 4 && lines[0] === 'NBA | MIAMI HEAT at indiana pacers | bundle 2 | chips: Peacock | relay: NBCSN, Peacock (by name) | venue y drama n' && lines[1] === 'NBA | Charlotte Hornets at Toronto Raptors | bundle 0 | chips: - | relay: (none) (by name) | venue n drama y' && lines[2] === 'NHL | Detroit Red Wings at Boston Bruins | bundle 3 | chips: ESPN+, (blank) | relay: - | venue n drama n' && lines[3] === 'NHL | Utah Mammoth at Dallas Stars | bundle - | chips: NHL Network | relay: - | venue y drama y'],
    ['isObserved: needs samples and no error', isObserved({ timeline: { samples: 2 }, error: null }) && !isObserved({ timeline: { samples: 0 }, error: null }) && !isObserved({ timeline: { samples: 2 }, error: 'x' })],
    ['coverageLine: the denominator is the loads asked for, and an errored load is not counted', coverageLine([{ timeline: { samples: 3 }, pattern: 'a', error: null }, { timeline: { samples: 0 }, pattern: 'b', error: null }, { timeline: { samples: 4 }, pattern: 'c', error: 'x' }], 5) === 'coverage: 1 of 5 loads observed; patterns: a 1'],
    ['coverageLine: no loads', coverageLine([], 5) === 'coverage: 0 of 5 loads observed; patterns: none'],
    // `safely` keeps a throw out of the self-test's own array build: a check that throws must read as a failed check, not end the self-test in a stack trace (the defect these four rows exist for).
    ['evaluateChecks: a check that throws is one red row naming the exception', safely(() => JSON.stringify(evaluateChecks({ check: () => { throw new TypeError('x is undefined'); } }, {})) === JSON.stringify([['a check threw: TypeError: x is undefined', false]]))],
    ['evaluateChecks: a fixture that did not load is one red row, and its check is not run', safely(() => JSON.stringify(evaluateChecks({ check: () => { throw new Error('must not run'); } }, { error: 'net::ERR_X' })) === JSON.stringify([['the fixture loaded (net::ERR_X)', false]]))],
    ['evaluateChecks: a control that expects the error still runs its check', safely(() => JSON.stringify(evaluateChecks({ expectError: true, check: (r) => [['saw error', typeof r.error === 'string']] }, { error: 'e' })) === JSON.stringify([['saw error', true]]))],
    ['evaluateChecks: a loaded fixture returns the check rows as they are', safely(() => JSON.stringify(evaluateChecks({ check: (r) => [['a', r.v === 1], ['b', false]] }, { v: 1 })) === JSON.stringify([['a', true], ['b', false]]))],
    // The chips on no card (T43 to T47). The count is the page's and the list is capped at 20, so a count above the list is shown as such; a measured zero stays 0.
    ['loadFacts: chips on no card and media cards are read from the snapshot, and a measured zero stays zero', loadFacts({ cards: [], outside: { count: 3, sample: [] }, media: { present: true, top: 3008, cards: 2 } }).chipsOutsideCards === 3 && loadFacts({ cards: [], outside: { count: 3, sample: [] }, media: { present: true, top: 3008, cards: 2 } }).mediaCards === 2 && loadFacts({ cards: [], outside: { count: 0, sample: [] }, media: { present: false, top: null, cards: 0 } }).chipsOutsideCards === 0 && loadFacts({ cards: [], outside: { count: 0, sample: [] }, media: { present: false, top: null, cards: 0 } }).mediaCards === 0],
    ['outsideLines: where (by ancestor id, then no id) and the distinct texts, and the media section with the viewport', safely(() => JSON.stringify(outsideLines({ count: 3, sample: [{ where: 'media-grid', text: 'Watch →' }, { where: 'media-grid', text: 'Watch →' }, { where: null, text: 'Banner' }] }, { present: true, top: 3008, cards: 2 }, { innerHeight: 720, scrollHeight: 3016 })) === JSON.stringify(['chips on no card: 3 | where: #media-grid x2, (no id) x1 | text: Watch →, Banner', 'media section: present, top 3008px, 2 media cards | viewport 720px high, page 3016px high']))],
    ['outsideLines: a count above the listed chips says how many are listed', safely(() => outsideLines({ count: 25, sample: Array.from({ length: 20 }, () => ({ where: 'media-grid', text: 'Watch' })) }, { present: true, top: 900, cards: 25 }, { innerHeight: 720, scrollHeight: 2000 })[0] === 'chips on no card: 25 (first 20 listed) | where: #media-grid x20 | text: Watch')],
    ['outsideLines: no chip on no card and no media section', safely(() => JSON.stringify(outsideLines({ count: 0, sample: [] }, { present: false, top: null, cards: 0 }, { innerHeight: 720, scrollHeight: 720 })) === JSON.stringify(['chips on no card: 0 | where: - | text: -', 'media section: absent | viewport 720px high, page 720px high']))],
    ['outsideLines: a blank chip reads as (blank), and a load without a snapshot has no lines', safely(() => outsideLines({ count: 1, sample: [{ where: null, text: '' }] }, { present: false, top: null, cards: 0 }, { innerHeight: 1, scrollHeight: 1 })[0] === 'chips on no card: 1 | where: (no id) x1 | text: (blank)' && JSON.stringify(outsideLines(null, null, null)) === '[]')],
    ['outsideLines: at most five distinct texts are printed', safely(() => outsideLines({ count: 8, sample: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((t) => ({ where: 'media-grid', text: t })) }, { present: true, top: 1, cards: 8 }, { innerHeight: 1, scrollHeight: 2 })[0] === 'chips on no card: 8 | where: #media-grid x8 | text: a, b, c, d, e')],
    // The judge's categories as counts (T49, T50). One card of each kind, then the edges: a marker that is empty or has a letter is not a count, `007` is a count, and a card without the property has none.
    ['markerFacts: no marker, not a count, marked 0 that drew a chip, given a bundle, given a bundle and no chip, and no named chip', safely(() => { const mk = (m, ...names) => ({ dataStreams: m, chips: names.map((n) => chip(n)) }); return JSON.stringify(markerFacts([mk('0', 'Peacock'), mk('x1'), mk('3', 'NBC'), mk('2'), mk('1', ''), mk(null), mk('0'), mk(''), mk('007', 'A')])) === JSON.stringify({ cardsWithoutMarker: 1, cardsMarkerNotCount: 2, cardsMarkedZeroWithChip: 1, cardsGivenBundle: 4, bundleCardsWithoutChip: 1, bundleCardsWithoutNamedChip: 2 }); })],
    ['markerFacts: no cards is all zeros, and a card without the marker property is unmarked and not malformed', safely(() => JSON.stringify(markerFacts([])) === JSON.stringify({ cardsWithoutMarker: 0, cardsMarkerNotCount: 0, cardsMarkedZeroWithChip: 0, cardsGivenBundle: 0, bundleCardsWithoutChip: 0, bundleCardsWithoutNamedChip: 0 }) && markerFacts([{ chips: [] }]).cardsWithoutMarker === 1 && markerFacts([{ chips: [] }]).cardsMarkerNotCount === 0)],
  ];
}

function selfTest() {
  let failed = 0;
  const checks = selfTestChecks();
  checks.forEach(([what, ok], i) => { console.log(`${ok ? 'PASS' : 'FAIL'}  T${String(i + 1).padStart(2, '0')}  ${what}`); if (!ok) failed++; });
  console.log(`self-test: ${checks.length - failed}/${checks.length}`);
  return failed ? 1 : 0;
}

// ── main ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const get = (name, dflt) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : dflt; };
  return { url: get('--url', LIVE_URL), loads: Number(get('--loads', DEFAULT_LOADS)), windowMs: Number(get('--window-ms', WINDOW_MS)), jsonOut: get('--json-out', null), controlsOnly: argv.includes('--controls-only') };
}

async function loadPlaywright() {
  const mod = await import('@playwright/test');
  const pw = mod.default || mod;
  return { chromium: pw.chromium, devices: pw.devices };
}

const fmt = (v) => (v === null ? '-' : `${v}ms`);
function loadLine(i, r) {
  if (!isObserved(r)) return `load ${i}: NOT OBSERVED (${r.error || `no sample was taken, ${r.evalErrors} evaluate errors`})`;
  const f = r.timeline.firstSeen;
  const n = r.timeline.final;
  const k = loadFacts(r);
  return `load ${i}: ${r.pattern} | first seen: cards ${fmt(f.cards)}, chips ${fmt(f.chips)}, named ${fmt(f.chipsNamed)}, venue ${fmt(f.venueLines)}, drama ${fmt(f.dramaLines)}, ready ${fmt(f.ready)} | final: cards ${n.cards}, chips ${n.chips}, named ${n.chipsNamed}, venue ${n.venueLines}, drama ${n.dramaLines} | cards with a chip ${k.cardsWithChip} of ${k.cards} | chips on no card ${k.chipsOutsideCards}, media cards ${k.mediaCards} | given a bundle ${k.cardsGivenBundle}, of those no chip ${k.bundleCardsWithoutChip}, no marker ${k.cardsWithoutMarker} | relay: ${k.relayGames} games, ${k.relayGamesWithBroadcast} with a broadcast value, ${k.relayBroadcastGamesWithCard} of those with a card, ${k.relayBroadcastGamesWithChip} with a chip, ${k.chipCardsWithoutRelayGame} chip cards no relay game accounts for | slowest answer ${r.timeline.maxEvalMs}ms | env: ${r.env.tz} hour ${r.env.localHour} circadian ${r.env.circadian}`;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) return selfTest();
  const opt = parseArgs(argv);
  const { chromium, devices } = await loadPlaywright();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROMIUM_EXECUTABLE || undefined });
  const startedAt = new Date().toISOString();
  try {
    const controls = await runControls({ browser, devices });
    for (const c of controls) { console.log(`control ${c.name}: ${c.ok ? 'PASS' : 'FAIL'} (${c.pattern})`); for (const k of c.checks) if (!k.ok) console.log(`  FAIL  ${k.what}`); }
    const controlsOk = controls.every((c) => c.ok);
    console.log(`controls: ${controls.filter((c) => c.ok).length} of ${controls.length} as declared`);
    if (!controlsOk) { console.error('The instrument disagrees with a control of known behaviour, so it does not measure the live page.'); return 1; }
    if (opt.controlsOnly) return 0;

    const loads = [];
    for (let i = 1; i <= opt.loads; i++) {
      const r = await observeLoad({ browser, devices, url: opt.url, windowMs: opt.windowMs, intervalMs: INTERVAL_MS });
      loads.push({ n: i, facts: loadFacts(r), ...r });
      console.log(loadLine(i, r));
      if (i === 1 && isObserved(r)) {
        console.log(`cards in load 1 (${r.cards.length}):`);
        for (const l of cardLines(r.cards, r.relayJoin.games)) console.log(`  ${l}`);
        for (const l of outsideLines(r.outside, r.media, r.layout)) console.log(`  ${l}`);
      }
    }
    const line = coverageLine(loads, opt.loads);
    console.log(line);
    if (opt.jsonOut) {
      const manifest = {
        schema: 'card-data-timing/1',
        probe: { script: 'scripts/card-data-timing-probe.mjs', url: opt.url, loads: opt.loads, windowMs: opt.windowMs, intervalMs: INTERVAL_MS, lateToleranceMs: LATE_TOLERANCE_MS, sequential: true, device: 'Desktop Chrome' },
        startedAt, finishedAt: new Date().toISOString(), node: process.version, chromium: browser.version(),
        controls: { ok: controlsOk, results: controls },
        coverage: line,
        loads,
      };
      fs.mkdirSync(path.dirname(opt.jsonOut), { recursive: true });
      fs.writeFileSync(opt.jsonOut, JSON.stringify(manifest, null, 1) + '\n');
      console.log(`wrote ${opt.jsonOut}`);
    }
    return loads.every(isObserved) ? 0 : 2;
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main());
