#!/usr/bin/env node
// The owner, 2026-12-30: "change the app so a drawn match is no longer written up as a home win" (the answer to the count of 157 stored night write-ups that did).
//
// Three causes, all in src/legacy/field.js: (1) the night prompts and the recap capsules named the home side as winner when the score was level;
// (2) the fixed-text recap, the Night Owl card and the Last Night bar took computeGameNarrative's `leaderName` for the winner, and for soccer that is always
// the home side, so an AWAY WIN was printed as a home win too; (3) the score story told the night prompt "wire-to-wire" about a drawn match.
//
// This runs field.js's OWN functions, not a copy, over fakes for the DOM and the saved finals. The prompt builders sit inside large async functions, so they are
// held by their source text: no line may name a winner without first asking whether the score was level.
//
//   node scripts/check-draw-writeups.mjs
//   ... --src=<another field.js>   run the cases against another copy (red before)
//   ... --mutate                   each mutation of the source must turn a case red
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = (process.argv.find((a) => a.startsWith('--src=')) || '--src=src/legacy/field.js').slice(6);
const MUTATE = process.argv.includes('--mutate');

// a top-level `function name(...) { ... }` as it stands in the source: from its declaration to the first closing brace at column 0
function fn(src, name) {
  const at = src.indexOf(`\nfunction ${name}(`);
  if (at < 0) return '';
  return src.slice(at + 1, src.indexOf('\n}\n', at) + 2);
}
const FUNCTIONS = ['finalResult', 'buildNightOwlStatic', 'renderLastNight', 'computeGameNarrative', 'classifySport', '_gameSport', 'teamNick', 'espnTeamMatch', 'buildScoreNarrativeContext'];

function load(src, finals, snapshots) {
  const made = [];
  const main = { before: (el) => made.push(el) };
  const context = {
    console,
    Date: class { getHours() { return 8; } },          // the Last Night bar shows only before 10am
    document: { getElementById: (id) => (id === 'main' ? main : null), createElement: () => ({ innerHTML: '' }) },
    loadEspnFinals: () => finals,
    _DOM: null,
    FIELD_DEBUG: false,
    _multiWordNicks: {},
    SCORE_SNAP_KEY: 'field_score_snap_',
    localStorage: { getItem: () => (snapshots ? JSON.stringify(snapshots) : null) },
  };
  context.window = context;
  vm.runInNewContext(FUNCTIONS.map((n) => fn(src, n)).join('\n'), context);
  return { context, made };
}

const game = (sport, homeScore, awayScore) => ({ id: 'x', home: 'Arsenal', away: 'Chelsea', homeScore, awayScore, sport, _sport: sport });

function cases(src) {
  const out = [];
  const row = (name, ok, got = '') => out.push({ name, ok: !!ok, got: String(got) });
  const staticLine = (g) => { const { context } = load(src, []); return context.buildNightOwlStatic(g); };
  const bar = (g) => { const { context, made } = load(src, [g]); context.renderLastNight(); return made[0]?.innerHTML ?? ''; };
  const run = (name, f) => { try { f(); } catch (e) { row(name, false, `threw: ${e.message}`); } };

  for (const sport of ['MLS', 'EPL', 'La Liga', 'EFL Championship']) {
    run(`${sport}: the fixed recap of a 1-1 draw names no winner`, () => {
      const s = staticLine(game(sport, 1, 1));
      row(`${sport}: the fixed recap of a 1-1 draw names no winner`, s.startsWith('Arsenal and Chelsea finished level, 1\u20131.') && !/defeated/.test(s), s);
    });
    run(`${sport}: the fixed recap of an away win names the away side`, () => {
      const s = staticLine(game(sport, 0, 2));
      row(`${sport}: the fixed recap of an away win names the away side`, s.startsWith('Chelsea defeated Arsenal 2\u20130.'), s);
    });
  }
  run('a home win still reads winner first', () => { const s = staticLine(game('EPL', 3, 1)); row('a home win still reads winner first', s.startsWith('Arsenal defeated Chelsea 3\u20131.'), s); });
  run('an NBA away win is unchanged', () => { const s = staticLine(game('NBA', 100, 110)); row('an NBA away win is unchanged', s.startsWith('Chelsea defeated Arsenal 110\u2013100.'), s); });
  run('scores stored as text are compared as numbers', () => { const s = staticLine(game('MLS', '9', '10')); row('scores stored as text are compared as numbers', s.startsWith('Chelsea defeated Arsenal 10\u20139.'), s); });
  run('Last Night bar: a draw has no "def"', () => { const h = bar(game('MLS', 1, 1)); row('Last Night bar: a draw has no "def"', h.includes('Arsenal 1\u20131 Chelsea') && !/ def /.test(h), h); });
  run('Last Night bar: an away win names the away side', () => { const h = bar(game('MLS', 0, 2)); row('Last Night bar: an away win names the away side', h.includes('<strong>Chelsea</strong> def Arsenal 2\u20130'), h); });

  // the score story: a home side that led 2-0 and was pegged back to 2-2 did not lead "wire-to-wire"
  run('score story: no "wire-to-wire" on a draw', () => {
    const snaps = [{ h: 1, a: 0 }, { h: 2, a: 0 }, { h: 2, a: 1 }, { h: 2, a: 2 }];
    const { context } = load(src, [], snaps);
    const s = context.buildScoreNarrativeContext('x', 'Arsenal', 'Chelsea', 'soccer');
    row('score story: no "wire-to-wire" on a draw', s.includes('Arsenal led by as many as 2') && !/wire-to-wire/.test(s), s);
  });
  run('score story: a real wire-to-wire win still says so', () => {
    const { context } = load(src, [], [{ h: 1, a: 0 }, { h: 2, a: 0 }, { h: 3, a: 1 }]);
    const s = context.buildScoreNarrativeContext('x', 'Arsenal', 'Chelsea', 'soccer');
    row('score story: a real wire-to-wire win still says so', /wire-to-wire \(Chelsea never led\)/.test(s), s);
  });

  // the prompt builders and the card, held by their text
  // a "who wins" clause: a name interpolated or concatenated straight before "wins" and closed there. (The championship line, "X wins the trophy", is not one:
  // buildChampionshipContext already returns nothing on a level score.)
  const CLAUSE = /(\}|\+\s*')\s*wins\b[')]/;
  const clauses = src.split('\n').filter((l) => CLAUSE.test(l) && !/^\s*(\/\/|\*)/.test(l));
  const unguarded = clauses.filter((l) => !/\.level\b|_isDraw/.test(l));
  row('every prompt line that says who wins asks first whether the score was level (3 lines)', clauses.length === 3 && unguarded.length === 0, `${clauses.length} clauses; unguarded: ${unguarded.map((l) => l.trim()).join(' | ').slice(0, 300)}`);
  row('the queued night prompt replaces the margin line on a level score', /_owlQ_res\.level\s*\n?\s*\? 'RESULT: the score finished level/.test(src));
  row('the night prompt replaces the margin line on a level score (baseball keeps its own branch)', /const _marginLine = _isDraw\s*\n\s*\? 'RESULT: the score finished level/.test(src) && /const _isDraw = _isTiedScore && !\(_sp\.includes\('baseball'\)\|\|_sp\.includes\('mlb'\)\);/.test(src));
  row('the Night Owl card takes its winner from finalResult, not from the listing order', !/_owlN\.leaderName/.test(src) && /const winner=_owlRes\.level\?topGame\.home:_owlRes\.winner;/.test(src) && /_owlRes\.level \?[^\n]*level with/.test(src));
  row('"Since you were last here" says level for a drawn match', /if \(finalResult\(g\.home, g\.away, g\.homeScore, g\.awayScore\)\.level\)[^\n]*finished level/.test(src));
  return out;
}

const src = readFileSync(SRC, 'utf8');
const result = cases(src);
for (const r of result) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `\n     -> ${r.got}`}`);
const failed = result.filter((r) => !r.ok).length;
console.log(`\n${result.length - failed} of ${result.length} passed (${SRC})`);

if (MUTATE && !failed) {
  const mutations = [
    ['a level score treated as a home win', 'const level = h === a;', 'const level = false;'],
    ['the home side taken as winner whatever the score', 'const homeWon = h > a;', 'const homeWon = true;'],
    ['the fixed recap back to the listing order', "let line=_r.level", "let line=false&&_r.level"],
    ['the score story says wire-to-wire on a draw', 'finalH !== finalA && winnerMaxLead >= 2 && leadChanges === 0', 'winnerMaxLead >= 2 && leadChanges === 0'],
    ['the capsule prompt names a winner unguarded', "${_res.level?'level, neither side won':_res.winner+' wins'}", '${_res.winner} wins'],
    ['the night prompt keeps a margin line on a draw', 'const _marginLine = _isDraw', 'const _marginLine = false'],
    ['the queued prompt keeps a margin line on a draw', "_owlQ_res.level\n", "false\n"],
    ['the card back to the listing order', 'const winner=_owlRes.level?topGame.home:_owlRes.winner;', 'const winner=topGame.home;'],
    ['"Since you were last here" loses its level line', 'if (finalResult(g.home, g.away, g.homeScore, g.awayScore).level)', 'if (false)'],
  ];
  let caught = 0;
  for (const [name, anchor, replacement] of mutations) {
    if (src.split(anchor).length !== 2) { console.log(`ANCHOR not unique: ${name}`); process.exit(2); }
    const red = cases(src.replace(anchor, () => replacement)).some((r) => !r.ok);
    console.log(`${red ? 'CAUGHT    ' : 'NOT CAUGHT'} ${name}`);
    if (red) caught++;
  }
  console.log(`${caught} of ${mutations.length} mutations caught`);
  process.exit(caught === mutations.length ? 0 : 1);
}
process.exit(failed ? 1 : 0);
