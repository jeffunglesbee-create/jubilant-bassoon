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

// Who is unavailable (relay field-relay-nba CONTRACTS.md, 2026-12-16): a soccer game's context carries suspensionsCount and unavailablePlayers beside injuriesCount, from BSD's lineups document. The values
// below are the REAL confirmed and predicted lineups bodies of BSD (field-relay-nba outbox/fixture-bsd-lineups-captures-2026-10-11.json: events 5327 and 220230), read through the relay's own
// extractBsdUnavailable; the teams are the ones those bodies name (home Charlotte FC, away FC Dallas). The odd scenario is SIMULATED: a player BSD gave no reason for, a reason with markup in it.
// Team figures (field.gio.v1 competitors.*.statistics, 2026-12-24). SIMULATED values under ESPN's NBA names and labels.
const FIG_NAMES = [['fieldGoalsMade-fieldGoalsAttempted', 'FG'], ['fieldGoalPct', 'Field Goal %'], ['threePointFieldGoalsMade-threePointFieldGoalsAttempted', '3PT'], ['threePointFieldGoalPct', 'Three Point %'], ['freeThrowsMade-freeThrowsAttempted', 'FT'],
  ['freeThrowPct', 'Free Throw %'], ['totalRebounds', 'Rebounds'], ['offensiveRebounds', null], ['assists', 'Assists'], ['steals', 'Steals']];
const figures = (base) => FIG_NAMES.map(([name, label], i) => ({ name, label, value: String(base + i) }));
const FIG_TEAMS = { away: { name: 'Portland Trail Blazers', abbr: 'POR', statistics: figures(10) }, home: { name: 'Utah Jazz', abbr: 'UTA', statistics: figures(30) } };

// Baseball's figures, which come in groups with the advanced ones marked (CONTRACTS.md, "Team figures"). Made by the relay's code from a real final (the file says how). One SIMULATED edit: the home
// side's batting runs are removed, so a row read by name alone would take pitching's in its place.
const MLB = JSON.parse(fs.readFileSync(path.join(ROOT, 'outbox/fixture-gio-mlb-20261224.json'), 'utf8')).competitors;
const MLB_VALUE = (side, group, name) => MLB[side].statistics.find(e => e.group === group && e.name === name).value;
const BASEBALL = { away: { ...FIG_TEAMS.away, statistics: MLB.away.statistics }, home: { ...FIG_TEAMS.home, statistics: MLB.home.statistics.filter(e => !(e.group === 'batting' && e.name === 'runs')) } };

// The game's own facts. `football` and `soccer` are bodies the deployed relay served on 2026-12-24; `odd` is SIMULATED from them (an own goal and a penalty, a ranked side, a probable starter, a baseball
// situation) and `halftime` is SIMULATED (the football body at half time, with a down and distance left over).
const SERVED = JSON.parse(fs.readFileSync(path.join(ROOT, 'outbox/fixture-gio-served-20261224.json'), 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const ODD = (() => {
  const g = clone(SERVED.soccer);
  g.state = 'live'; g.status = { detail: 'Top 7th', clock: '0:00', period: 7 };
  g.situation = { outs: 1, balls: 2, strikes: 1, onFirst: true, onSecond: false, onThird: true, lastPlay: 'Foul <b>ball</b>' };
  g.scoring = { goals: [{ player: 'A. Own', clock: "12'", ownGoal: true, penalty: false, side: 'home', teamAbbr: 'AYR' }, { player: null, clock: "30'", ownGoal: false, penalty: true, side: 'away', teamAbbr: 'MORT' }], redCards: [] };
  g.competitors.away.rank = 22;
  g.scoring.yellowCards = [{ player: 'Y. One', clock: "9'", side: 'away', teamAbbr: 'MORT' }, { player: 'Y. <b>Two</b>', clock: "45'+2'", side: 'home', teamAbbr: 'AYR' }];
  g.competitors.home.shootoutScore = 4;
  g.competitors.away.shootoutScore = 0;
  g.competitors.home.probable = { player: 'P. One', wins: '9', losses: '4', era: '3.10' };
  g.context.round = 'Round of 16';
  return g;
})();
const HALFTIME = (() => { const g = clone(SERVED.football); g.status = { detail: 'Halftime', clock: '0:00', period: 2 }; g.situation = { downDistanceText: '2nd & 10', down: 2, distance: 10, isRedZone: false, lastPlay: 'End of Half.' }; return g; })();

// Stat leaders (field.gio.v1 leaders[]). SIMULATED on the served football body: ESPN's display names as `label`, which that body was served before; one entry is left without.
const LEADER_WORDS = { passingYards: 'Passing Yards', rushingYards: 'Rushing Yards', receivingYards: 'Receiving Yards' };
const LEADERS_GAME = (() => { const g = clone(SERVED.football); g.leaders = g.leaders.map(l => ({ ...l, label: LEADER_WORDS[l.category] ?? null })); return g; })();
const LEADERS_PRE = (() => { const g = clone(SERVED.football); g.state = 'pre'; g.leaders = [{ category: 'passingYards', label: 'Passing Yards', player: 'A <b>Bold</b> Name', teamAbbr: 'UTSA', displayValue: '2,100 YDS', window: 'season' }]; return g; })();

const BSD_TEAMS = { away: { name: 'FC Dallas', abbr: 'DAL' }, home: { name: 'Charlotte FC', abbr: 'CLT' } };
const BSD_CONFIRMED = {
  injuriesCount: { away: 1, home: 3 }, suspensionsCount: { away: 0, home: 1 },
  unavailablePlayers: {
    away: [{ name: 'Kaka Scabin', status: 'injured', reason: 'Knee Injury' }],
    home: [{ name: 'Aron John', status: 'injured', reason: 'Shoulder Injury' }, { name: 'Idan Toklomati', status: 'injured', reason: 'Knee Injury' }, { name: 'Nimfasha Berchimas', status: 'injured', reason: 'Broken Foot' }, { name: 'Tim Ream', status: 'suspended', reason: 'red_card_suspension' }],
  },
};
const BSD_PREDICTED = {
  injuriesCount: { away: 2, home: 0 }, suspensionsCount: { away: 0, home: 0 },
  unavailablePlayers: { away: [{ name: 'Hassler Smith Beltrán Vera', status: 'injured', reason: 'Broken Toe' }, { name: 'Samir Mayo', status: 'injured', reason: 'Knock Injury' }], home: [] },
};
const bsdGio = (lists, injuries) => gioBody({
  sport: 'epl', league: 'EPL', competitors: BSD_TEAMS, context: { brief: null, briefType: null, ...lists, seasonSeriesSummary: null },
  provenance: { assembledAt: 'x', sources: { slate: 'ok', context: 'ok', summary: 'unavailable', bsd: 'ok' }, groups: { injuries } },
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
  bsdConfirmed: { status: 200, body: bsdGio(BSD_CONFIRMED, { state: 'ok', source: 'bsd', lineupStatus: 'confirmed', beta: false }) },
  bsdPredicted: { status: 200, body: bsdGio(BSD_PREDICTED, { state: 'ok', source: 'bsd', lineupStatus: 'predicted', beta: true }) },
  bsdOdd: { status: 200, body: bsdGio({ injuriesCount: { away: 2, home: 0 }, suspensionsCount: { away: 0, home: 0 }, unavailablePlayers: { away: [{ name: 'No Reason Given', status: 'injured', reason: null }, { name: 'Markup Reason', status: 'injured', reason: '<b>bold</b> & <i>x</i>' }], home: [] } }, { state: 'ok', source: 'bsd', lineupStatus: 'status-absent', beta: null }) },
  boxScore: { status: 200, body: gioBody({ competitors: FIG_TEAMS }) },
  boxOneSide: { status: 200, body: gioBody({ competitors: { away: { ...FIG_TEAMS.away, statistics: null }, home: FIG_TEAMS.home } }) },
  boxBaseball: { status: 200, body: gioBody({ competitors: BASEBALL }) },
  factsFootball: { status: 200, body: SERVED.football },
  factsSoccer: { status: 200, body: SERVED.soccer },
  factsOdd: { status: 200, body: ODD },
  factsHalftime: { status: 200, body: HALFTIME },
  leadersGame: { status: 200, body: LEADERS_GAME },
  leadersPre: { status: 200, body: LEADERS_PRE },
  bsdNone: { status: 200, body: bsdGio({ injuriesCount: null, suspensionsCount: null, unavailablePlayers: null }, { state: 'unavailable', source: null, bsd: 'lineups_unavailable' }) },
};

function rowsFor(name, box, seen) {
  const t = box.text;
  const r = [];
  const has = (id, ok, detail) => r.push({ id, ok: Boolean(ok), detail });
  if (name === 'served') {
    has('G33 an object with no team figures shows no box score anywhere, the ESPN summary\'s included', !/Team Box Score/.test(box.portal), box.portal);
    has('G49 an object without these facts adds none of their rows', !/By period|Status:|Now:|Last play|Goals:|Red cards:|Yellow cards:|Penalties:|Probable|Records:/.test(t), t);
    has('G53 an object with no leaders shows no leaders, the ESPN summary\'s included', !/Stat Leaders/.test(box.portal), box.portal);
    has('G1 asks /v2/gio with sport, slate date and espnEventId', seen.gio.length === 1 && /[?&]sport=nba(&|$)/.test(seen.gio[0]) && /[?&]event=401909896(&|$)/.test(seen.gio[0]) && new RegExp(`[?&]date=${seen.date}(&|$)`).test(seen.gio[0]), seen.gio.join(' | '));
    has('G2 shows the venue from the object', t.includes('Delta Center (Salt Lake City, UT) · Indoor'), t);
    has('G3 shows the brief and its type', t.includes(BRIEF) && /Brief · game brief/.test(t), t);
    has('G4 shows the series line', t.includes('POR leads series 1-0'), t);
    has('G5 shows injuries as the sum of both sides', /Listed Injuries:\s*5/.test(t), t);
    has('G6 shows the sources line from provenance', t.includes('GIO v1 · slate: ok · context: ok · summary: ok'), t);
    has('G7 takes nothing from /context/game or /espn-summary', !t.includes(POISON), t);
  } else if (name === 'bsdConfirmed') {
    has('G18 shows both sides\' injured counts with the teams named', /Injuries: DAL 1 · CLT 3/.test(t), t);
    has('G19 shows both sides\' suspension counts, the zero too', /Suspensions: DAL 0 · CLT 1/.test(t), t);
    has('G20 lists every unavailable player with BSD\'s status and BSD\'s own free-text reason, under the right team', ['DAL · Kaka Scabin · injured · Knee Injury', 'CLT · Aron John · injured · Shoulder Injury', 'CLT · Idan Toklomati · injured · Knee Injury', 'CLT · Nimfasha Berchimas · injured · Broken Foot', 'CLT · Tim Ream · suspended · red_card_suspension'].every(x => t.includes(x)), t);
    has('G21 says the lineup is confirmed beside the list', /Unavailable · confirmed lineup/.test(t) && !/predicted/.test(t), t);
    has('G22 does not also show the one-number Listed Injuries line for a BSD list', !/Listed Injuries/.test(t), t);
  } else if (name === 'bsdPredicted') {
    has('G23 says the lineup is PREDICTED beside the list, and never confirmed', /Unavailable · predicted lineup/.test(t) && !/confirmed/.test(t), t);
    has('G24 a side with no entry reads 0 and lists nobody', /Injuries: DAL 2 · CLT 0/.test(t) && /Suspensions: DAL 0 · CLT 0/.test(t) && !/CLT ·/.test(t) && /DAL · Samir Mayo · injured · Knock Injury/.test(t), t);
  } else if (name === 'bsdOdd') {
    has('G25 a player with no reason is shown with no reason, never "unknown" or "null"', /DAL · No Reason Given · injured(?! ·)/.test(t) && !/unknown|null/i.test(t), t);
    has('G26 a reason is text, not markup (BSD\'s free text is escaped)', t.includes('<b>bold</b> & <i>x</i>'), t);
    has('G27 a lineup that states no status is said to state none, not called predicted or confirmed', /Unavailable · lineup status not stated/.test(t) && !/predicted|confirmed/.test(t), t);
  } else if (name === 'bsdNone') {
    has('G28 when BSD gave nothing there is no injuries, suspensions or unavailable row at all, and no zero in their place', !/Injuries:|Suspensions:|Unavailable|Listed Injuries/.test(t), t);
  } else if (name === 'boxScore') {
    const want = ['Stat POR UTA', 'FG 10 30', 'Field Goal % 11 31', '3PT 12 32', 'Three Point % 13 33', 'FT 14 34', 'Free Throw % 15 35', 'Rebounds 16 36', 'offensiveRebounds 17 37'];
    has('G29 shows the served team figures under each side, in the served order, the name where there is no label', t.includes(`Team Box Score ${want.join(' ')}`), t);
    has('G30 shows the first eight and no more', !/Assists|Steals/.test(t), t);
    has('G31 builds no box score from ESPN\'s summary', (box.portal.match(/Team Box Score/g) || []).length === 1 && !box.portal.includes(POISON), box.portal);
    has('G34 college basketball keeps its combined rows', JSON.stringify(box.curated?.cbb) === JSON.stringify([['FG', '20-50 (40%)', null], ['Reb (Off)', '30 (9)', null]]), JSON.stringify(box.curated));
    has('G35 college football keeps its combined rows', JSON.stringify(box.curated?.cfb) === JSON.stringify([['Total Yds', '350', '299'], ['Pass Yds', '210 (18-30)', null]]), JSON.stringify(box.curated));
  } else if (name === 'boxBaseball') {
    const v = MLB_VALUE;
    // the whole basic table, group by group, ending where the closed heading begins: anything more in it, or less, is red
    const basic = ['Stat POR UTA'];
    for (const group of ['batting', 'pitching', 'fielding']) {
      basic.push(group.charAt(0).toUpperCase() + group.slice(1));
      for (const e of MLB.away.statistics.filter(x => x.group === group && !x.advanced)) {
        const h = BASEBALL.home.statistics.find(x => x.group === group && x.name === e.name);
        basic.push(`${e.label || e.name} ${e.value} ${h ? h.value : '—'}`);
      }
    }
    has('G50 baseball\'s basic table is the 21 basic figures under Batting, Pitching and Fielding, away column first; a figure one side lacks takes no other group\'s value',
      basic.length === 25 && basic.includes(`Runs ${v('away', 'batting', 'runs')} —`) && t.includes(`Team Box Score ${basic.join(' ')} Advanced figures`), `wanted: ${basic.join(' ')}\n      got: ${t}`);
    has('G51 the 38 advanced figures are there and closed, so none shows until asked', /Advanced figures \(38\)/.test(t) && !/Earned Run Average|Batting Average/.test(t) && box.advanced?.open === false, `${JSON.stringify(box.advanced)}; ${t}`);
    has('G52 a tap on the heading shows them', box.advanced?.after?.includes(`Earned Run Average ${v('away', 'pitching', 'ERA')} ${v('home', 'pitching', 'ERA')}`) && box.advanced.after.includes('Batting Average'), JSON.stringify(box.advanced));
  } else if (name === 'boxOneSide') {
    has('G32 a side with no figures shows a dash, not the other side\'s', t.includes('FG — 30') && t.includes('Stat POR UTA'), t);
  } else if (name === 'factsFootball') {
    has('G36 shows the occasion, and the status of a game in play with its period, clock and the time it was read', t.startsWith('Game Intelligence Lockheed Martin Armed Forces Bowl Status:') && /Status: In Progress · Period 3 · 0:00 \(as of \d{1,2}:\d{2} [AP]M ET\)/.test(t), t);
    has('G37 shows down and distance and the last play', t.includes('Now: 2nd & 10 at AF 31') && t.includes('Last play: End of 3rd quarter.'), t);
    has('G38 shows the period scores of each side', t.includes('By period: UTSA 0 0 0 · AFA 10 21 0'), t);
    has('G39 shows each side\'s record, with the conference record', t.includes('Records: UTSA 11-2 (7-1 Conf) · AFA 9-3 (5-3 Conf)'), t);
    has('G40 builds no records line from ESPN\'s summary', !box.portal.includes(POISON) && (box.portal.match(/Records:/g) || []).length === 1, box.portal);
  } else if (name === 'factsSoccer') {
    has('G41 shows goals and red cards, each with its team', t.includes("Goals: J. Murphy 83' (AYR)") && t.includes("Red cards: G. Gillespie 20' (MORT)"), t);
    has('G42 a finished game shows its status alone: no period, clock or time read', t.includes('Status: Full Time') && !/Status: Full Time ·|as of|Period/.test(t), t);
    has('G43 no period scores, situation or probable row when the object has none', !/By period|Now:|Last play|Probable/.test(t), t);
    has('G60 no yellow-card or penalties row when the object has neither', !/Yellow cards|Penalties:/.test(t), t);
  } else if (name === 'factsOdd') {
    has('G44 an own goal says whom it counted for; a goal with no name is not given one; a penalty is marked', t.includes("Goals: A. Own 12' (own goal, for AYR) · 30' (MORT, pen.)") && !/Red cards/.test(t), t);
    has('G45 shows outs, the count and the bases occupied', t.includes('Now: 1 out · count 2-1 · on 1st, 3rd'), t);
    has('G46 shows the rank, the round and the probable starter', t.includes('#22 MORT 5-1-13') && t.includes('Round of 16') && t.includes('Probable: AYR P. One (9-4, 3.10)'), t);
    has('G47 the last play is text, not markup', t.includes('Last play: Foul <b>ball</b>'), t);
    has('G61 shows yellow cards, each with its team, a name as text and not markup', t.includes("Yellow cards: Y. One 9' (MORT) · Y. <b>Two</b> 45'+2' (AYR)"), t);
    has('G62 writes a shootout home side first, a zero included', t.includes('Penalties: AYR 4 · MORT 0'), t);
  } else if (name === 'factsHalftime') {
    has('G48 at half time: no leftover down and distance, no period or clock', t.includes('Status: Halftime') && !/2nd & 10|Now:|Halftime · /.test(t), t);
  } else if (name === 'leadersGame') {
    const list = t.slice(t.indexOf('Stat Leaders'));
    has('G54 the leaders are the object\'s, under the words for each', list.includes('Passing Yards: Evan Medders (3/3, 53 YDS)') && !list.includes('passingYards'), list);
    has('G55 the away side is listed first', t.includes('Stat Leaders') && list.indexOf('UTSA:') > 0 && list.indexOf('UTSA:') < list.indexOf('AFA:'), list);
    has('G56 the heading says the figures are this game\'s', /Stat Leaders · this game/.test(t), list);
    has('G57 a leader sent with no label is shown under its category', list.includes('totalTackles: Korey Johnson (8)'), list);
  } else if (name === 'leadersPre') {
    has('G58 before the game the heading says season figures', /Stat Leaders · season/.test(t), t);
    has('G59 a leader\'s name is text, not markup', t.includes('A <b>Bold</b> Name (2,100 YDS)'), t);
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
      if (u.pathname.startsWith('/espn-summary/')) return json(200, { leaders: [{ team: { abbreviation: POISON }, leaders: [{ displayName: POISON, leaders: [{ athlete: { displayName: POISON }, displayValue: POISON }] }] }], gameInfo: { venue: { fullName: POISON, address: { city: POISON, state: 'XX' } } }, seasonseries: [{ summary: POISON }], injuries: [{ injuries: [{}, {}, {}, {}, {}, {}, {}] }], header: { competitions: [{ competitors: [{ homeAway: 'away', team: { abbreviation: POISON }, record: [{ type: 'total', summary: '1-1' }] }, { homeAway: 'home', team: { abbreviation: POISON }, record: [{ type: 'total', summary: '2-2' }] }] }] }, boxscore: { teams: [{ homeAway: 'away', team: { abbreviation: POISON }, statistics: [{ name: 'x', label: POISON, displayValue: POISON }] }, { homeAway: 'home', team: { abbreviation: POISON }, statistics: [{ name: 'x', label: POISON, displayValue: POISON }] }] } });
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
  const box = await page.evaluate(() => { const b = document.getElementById('portalGioBox'); const l = document.getElementById('portalLeadersBox');
    return { hidden: !b || b.classList.contains('hidden'), text: b ? b.innerText.replace(/\s+/g, ' ').trim() : '', portal: `${b ? b.innerText : ''} ${l ? l.innerText : ''}`.replace(/\s+/g, ' ').trim() }; });
  // the football and college basketball choices of figures cannot be reached from the mocked NBA slate, so they are asked for directly
  if (name === 'boxScore') box.curated = await page.evaluate(() => (typeof teamBoxRows === 'function' ? {
    cbb: teamBoxRows('cbb', [{ name: 'fieldGoalsMade-fieldGoalsAttempted', label: 'FG', value: '20-50' }, { name: 'fieldGoalPct', label: 'x', value: '40' }, { name: 'totalRebounds', label: 'x', value: '30' }, { name: 'offensiveRebounds', label: 'x', value: '9' }], []),
    cfb: teamBoxRows('cfb', [{ name: 'netPassingYards', label: 'x', value: '210' }, { name: 'completionAttempts', label: 'x', value: '18-30' }, { name: 'totalYards', label: 'x', value: '350' }], [{ name: 'totalYards', label: 'x', value: '299' }]),
  } : null));
  if (name === 'boxBaseball') box.advanced = await page.evaluate(() => { const d = document.querySelector('#portalGioBox details'); if (!d) return null; const open = d.open; d.querySelector('summary').click(); return { open, after: d.innerText.replace(/\s+/g, ' ').trim() }; });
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
  { id: 'M8 a row is taken from another route than /v2/gio', find: 'if (!unavail && injTotal > 0) rows.push(', repl: "rows.push('<div>POISON-FROM-CONTEXT-GAME</div>'); if (!unavail && injTotal > 0) rows.push(", red: ['G7', 'G10'] },
  { id: 'M9 a body that is not JSON is not named', find: "try { gio = await r.json(); } catch { renderPortalGio(null, 'relay answered a body that is not JSON'); return; }", repl: 'gio = await r.json();', red: ['G16', 'G15'] },
  { id: 'M10 a game with no event id shows nothing', find: "renderPortalGio(null, 'this game has no ESPN event id');", repl: '', red: ['G17', 'G15'] },
  { id: 'M11 the suspensions row repeats the injury counts', find: '${awayLabel} ${Number(sus.away) || 0} · ${homeLabel} ${Number(sus.home) || 0}', repl: '${awayLabel} ${Number(inj.away) || 0} · ${homeLabel} ${Number(inj.home) || 0}', red: ['G19', 'G24'] },
  { id: 'M12 a player is listed without the reason BSD gave', find: "${p.reason ? ` · ${escapeHtml(p.reason)}` : ''}", repl: '', red: ['G20', 'G24'] },
  { id: 'M13 a player with no reason is shown with the word unknown', find: "${p.reason ? ` · ${escapeHtml(p.reason)}` : ''}", repl: ' · ${escapeHtml(p.reason || \'unknown\')}', red: ['G25'] },
  { id: 'M14 the reason is not escaped', find: 'escapeHtml(p.reason)', repl: 'p.reason', red: ['G26'] },
  { id: 'M15 the lineup state is not shown beside the list', find: "Unavailable${lineupNote ? ` · ${escapeHtml(lineupNote)}` : ''}", repl: 'Unavailable', red: ['G21', 'G23', 'G27'] },
  { id: 'M16 a predicted lineup is called confirmed', find: "lineup === 'predicted' ? 'predicted lineup'", repl: "lineup === 'predicted' ? 'confirmed lineup'", red: ['G23'] },
  { id: 'M17 the away side\'s players are not listed', find: '[[awayLabel, unavail.away], [homeLabel, unavail.home]]', repl: '[[homeLabel, unavail.home]]', red: ['G20', 'G24'] },
  { id: 'M18 the one-number injuries line is shown beside a BSD list', find: 'if (!unavail && injTotal > 0) rows.push(', repl: 'if (injTotal > 0) rows.push(', red: ['G22'] },
  { id: 'M19 a player\'s status word is not shown', find: "${p.status ? ` · ${escapeHtml(p.status)}` : ''}", repl: '', red: ['G20', 'G24'] },
  { id: 'M20 a missing lineup state is called confirmed', find: "lineup === 'status-absent' ? 'lineup status not stated'", repl: "lineup === 'status-absent' ? 'confirmed lineup'", red: ['G27'] },
  { id: 'M21 the served team figures are not shown', find: 'const box = awayStats || homeStats ? teamBoxRows(', repl: 'const box = false ? teamBoxRows(', red: ['G29', 'G32'] },
  { id: 'M22 the two sides\' figures are swapped', find: 'teamBoxRows(g.sport, awayStats || [], homeStats || [])', repl: 'teamBoxRows(g.sport, homeStats || [], awayStats || [])', red: ['G29', 'G32'] },
  { id: 'M23 every figure is shown', find: '.slice(0, 8).map(s => [s.label || s.name', repl: '.map(s => [s.label || s.name', red: ['G30'] },
  { id: 'M24 a figure\'s label is not used', find: '[s.label || s.name, aSt[s.name]', repl: '[s.name, aSt[s.name]', red: ['G29'] },
  { id: 'M25 a side with no figure shows the other side\'s', find: "aSt[s.name] ?? '—', hSt[s.name]", repl: "aSt[s.name] ?? hSt[s.name] ?? '—', hSt[s.name]", red: ['G32'] },
  { id: 'M26 college basketball loses its choice of rows', find: "if (sport === 'cbb') return both([", repl: "if (sport === 'cbbx') return both([", red: ['G34'] },
  { id: 'M27 college football loses its choice of rows', find: "if (sport === 'cfb') return both([", repl: "if (sport === 'cfbx') return both([", red: ['G35'] },
  { id: 'M54 yellow cards are not shown', find: "if (yellows.length) rows.push", repl: 'if (false) rows.push', red: ['G61'] },
  { id: 'M55 the shootout is not shown', find: 'if (Number.isInteger(cHome.shootoutScore)', repl: 'if (false && Number.isInteger(cHome.shootoutScore)', red: ['G62'] },
  { id: 'M56 the shootout lists the away side first', find: "rows.push(fact('Penalties', `${homeLabel} ${cHome.shootoutScore} · ${awayLabel} ${cAway.shootoutScore}`));", repl: "rows.push(fact('Penalties', `${awayLabel} ${cAway.shootoutScore} · ${homeLabel} ${cHome.shootoutScore}`));", red: ['G62'] },
  { id: 'M57 a match with no shootout gets a penalties row', find: 'if (Number.isInteger(cHome.shootoutScore) && Number.isInteger(cAway.shootoutScore)) rows.push', repl: 'rows.push', red: ['G49', 'G60'] },
  { id: 'M28 a box score is built from ESPN\'s summary again', find: 'if (g.sport === \'cfb\' && Array.isArray(sum.scoringPlays) && sum.scoringPlays.length) {', repl: "leadersBox.innerHTML += 'Team Box Score ' + (sum.boxscore?.teams?.[0]?.statistics?.[0]?.label ?? ''); leadersBox.classList.remove('hidden'); if (g.sport === \'cfb\' && Array.isArray(sum.scoringPlays) && sum.scoringPlays.length) {", red: ['G31', 'G33'] },
  { id: 'M29 the status line is not shown', find: "if (st?.detail && gio.state !== 'pre') {", repl: 'if (false) {', red: ['G36', 'G42', 'G48'] },
  { id: 'M30 a finished game shows a period and clock', find: "const running = gio.state === 'live' && st.detail !== 'Halftime';", repl: 'const running = true;', red: ['G42', 'G48'] },
  { id: 'M31 the time it was read is not shown', find: "escapeHtml(parts.join(' · ') + asOf)", repl: "escapeHtml(parts.join(' · '))", red: ['G36'] },
  { id: 'M32 half time keeps the leftover down and distance', find: "if (sit.downDistanceText && st?.detail !== 'Halftime') now.push", repl: 'if (sit.downDistanceText) now.push', red: ['G48'] },
  { id: 'M33 the last play is not escaped', find: 'escapeHtml(sit.lastPlay)', repl: 'sit.lastPlay', red: ['G47'] },
  { id: 'M34 the period scores are not shown', find: 'if (byPeriod) rows.push', repl: 'if (false) rows.push', red: ['G38'] },
  { id: 'M35 an own goal is shown as that team\'s scorer', find: 'e.ownGoal ? [`own goal, for ${e.teamAbbr || e.side}`] : ', repl: '', red: ['G44'] },
  { id: 'M36 red cards are not shown', find: 'if (reds.length) rows.push', repl: 'if (false) rows.push', red: ['G41'] },
  { id: 'M37 the conference record is dropped', find: "${c.records.conference ? ` (${escapeHtml(c.records.conference)} Conf)` : ''}", repl: '', red: ['G39'] },
  { id: 'M38 the rank is not shown', find: "c.rank ? `#${escapeHtml(c.rank)} ` : ''", repl: "''", red: ['G46'] },
  { id: 'M39 the probable starter is not shown', find: 'if (probables) rows.push', repl: 'if (false) rows.push', red: ['G46'] },
  { id: 'M40 the bases are not shown', find: 'if (bases.length) now.push', repl: 'if (false) now.push', red: ['G45'] },
  { id: 'M41 the round and note are not shown', find: 'if (occasion) rows.push', repl: 'if (false) rows.push', red: ['G36', 'G46'] },
  { id: 'M42 a records line is built from ESPN\'s summary again', find: 'if (g.sport === \'cfb\' && Array.isArray(sum.scoringPlays) && sum.scoringPlays.length) {', repl: "leadersBox.innerHTML += 'Records: ' + (sum.header?.competitions?.[0]?.competitors?.[0]?.team?.abbreviation ?? ''); leadersBox.classList.remove('hidden'); if (g.sport === \'cfb\' && Array.isArray(sum.scoringPlays) && sum.scoringPlays.length) {", red: ['G40'] },
  { id: 'M43 baseball figures are read by name alone', find: 'const key = (s) => `${s.group}|${s.name}`;', repl: 'const key = (s) => s.name;', red: ['G50'] },
  { id: 'M44 the advanced figures are drawn open', find: '<details class="mt-1"><summary', repl: '<details class="mt-1" open><summary', red: ['G51'] },
  { id: 'M45 the advanced figures are mixed into the basic ones', find: 'const tier = (list) => list.filter(s => Boolean(s.advanced) === advanced);', repl: 'const tier = (list) => list;', red: ['G50', 'G51'] },
  { id: 'M46 the advanced figures are not shown at all', find: 'if (advanced.length) {', repl: 'if (false) {', red: ['G51', 'G52'] },
  { id: 'M47 baseball figures are not headed by group', find: "[group.charAt(0).toUpperCase() + group.slice(1)],", repl: '', red: ['G50'] },
  { id: 'M48 a leader is named by the source\'s key', find: 'escapeHtml(l.label || l.category)', repl: 'escapeHtml(l.category)', red: ['G54'] },
  { id: 'M49 a leader with no label is left nameless', find: 'escapeHtml(l.label || l.category)', repl: 'escapeHtml(l.label)', red: ['G57'] },
  { id: 'M50 the home side\'s leaders come first', find: 'new Set([cAway.abbr, cHome.abbr,', repl: 'new Set([cHome.abbr, cAway.abbr,', red: ['G55'] },
  { id: 'M51 season figures are headed as this game\'s', find: "season: ' · season',", repl: "season: ' · this game',", red: ['G58'] },
  { id: 'M52 a leader\'s name is not escaped', find: 'escapeHtml(l.player)', repl: 'l.player', red: ['G59'] },
  { id: 'M53 a leaders list is built from ESPN\'s summary again', find: 'if (g.sport === \'cfb\' && Array.isArray(sum.scoringPlays) && sum.scoringPlays.length) {', repl: "if (Array.isArray(sum.leaders) && sum.leaders.length) { leadersBox.innerHTML += 'Stat Leaders ' + sum.leaders[0].team?.abbreviation; leadersBox.classList.remove('hidden'); } if (g.sport === 'cfb' && Array.isArray(sum.scoringPlays) && sum.scoringPlays.length) {", red: ['G53'] },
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
