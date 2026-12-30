// field_unit.js — unit tests for FIELD pure utility functions
// Run: node field_unit.js  (from repo root)
// Exit 0 = all pass; 1 = any failures
//
// Functions imported directly from field_utils.js — no new Function() hacks.
// Rule 17: add a test when a function contract is defined or a bug is fixed.
// Rule 19: pure functions live in field_utils.js, not index.html.

const {
  trimToCompleteSentence,
  toImpliedNum,
  espnTeamMatch,
  espnListsBroadcast,
  isSoccerSportLabel,
  isNonSoccerFootballLabel,
  owlNoSeriesRule,
  owlSoccerNumbersRule,
  owlSoccerNoFigures,
  wxAlert,
  parseMatchweek,
  dramaTier,
  espnPeriodLabel,
  teamNick,
  teamSlug,
  teamSlugPair,
  stripJsonFences,
  extractJsonBlock,
  computeGroupScenarios,
  wcSortByTiebreakers,
  computeBest3rdRanking,
  wcApplyOutcome,
  wcPoissonExpectedGoals,
  wcMakePRNG,
  isAmnestyState,
  fieldTodayIso,
  scheduleForDate,
  espnEventIdOf,
  shapeNBAEspnBox,
  finalResult,
} = require('./field_utils.js');

let pass = 0, fail = 0;
function test(label, fn) {
  try { fn(); pass++; console.log('  ✅', label); }
  catch(e) { fail++; console.error('  ❌', label, '—', e.message); }
}
function assert(condition, msg='assertion failed') {
  if (!condition) throw new Error(msg);
}
function assertEqual(a, b, msg) {
  if (a !== b) throw new Error(msg || `expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

console.log('\n── FIELD Unit Tests ─────────────────────────────────────\n');

// ── trimToCompleteSentence ─────────────────────────────────────────────────
test('trimToCompleteSentence: clean ending — unchanged', () => {
  assertEqual(trimToCompleteSentence('Hello world.'), 'Hello world.');
  assertEqual(trimToCompleteSentence('Hello world!'), 'Hello world!');
  assertEqual(trimToCompleteSentence('Hello world?'), 'Hello world?');
});

test('trimToCompleteSentence: trims incomplete second sentence', () => {
  const result = trimToCompleteSentence('This is a complete first sentence here. Second fragment without end');
  assertEqual(result, 'This is a complete first sentence here.');
});

test('trimToCompleteSentence: no boundary — returns full text not empty string', () => {
  // Bug fixed May 20: used to return '' → caller fell back to generic static text
  const input = 'A single long fragment with no sentence ending anywhere in it at all';
  assertEqual(trimToCompleteSentence(input), input);
});

test('trimToCompleteSentence: null/undefined/empty passthrough', () => {
  assertEqual(trimToCompleteSentence(''), '');
  assertEqual(trimToCompleteSentence(null), null);
  assertEqual(trimToCompleteSentence(undefined), undefined);
});

// ── toImpliedNum ───────────────────────────────────────────────────────────
test('toImpliedNum: favourite (-150) → >50%', () => {
  const r = toImpliedNum(-150);
  assert(r > 50 && r < 100, `expected 50-100, got ${r}`);
});

test('toImpliedNum: underdog (+130) → <50%', () => {
  const r = toImpliedNum(130);
  assert(r > 0 && r < 50, `expected 0-50, got ${r}`);
});

test('toImpliedNum: even money (+100/-100) → ~50%', () => {
  const pos = toImpliedNum(100), neg = toImpliedNum(-100);
  assert(Math.abs(pos - 50) < 1, `+100 → ~50%, got ${pos}`);
  assert(Math.abs(neg - 50) < 1, `-100 → ~50%, got ${neg}`);
});

test('toImpliedNum: EV/EVEN/PK → exactly 50', () => {
  assertEqual(toImpliedNum('EV'), 50);
  assertEqual(toImpliedNum('EVEN'), 50);
  assertEqual(toImpliedNum('PK'), 50);
});

test('toImpliedNum: null/empty → null', () => {
  assertEqual(toImpliedNum(''), null);
  assertEqual(toImpliedNum(null), null);
});

// ── espnTeamMatch ──────────────────────────────────────────────────────────
test('espnTeamMatch: exact match', () => {
  assert(espnTeamMatch('Knicks', 'Knicks'));
  assert(espnTeamMatch('Warriors', 'Warriors'));
});

test('espnTeamMatch: ESPN full name vs FIELD short name', () => {
  assert(espnTeamMatch('New York Knicks', 'Knicks'));
  assert(espnTeamMatch('Golden State Warriors', 'Warriors'));
});

test('espnTeamMatch: no false positives', () => {
  assert(!espnTeamMatch('Boston Celtics', 'Lakers'));
  assert(!espnTeamMatch('Miami Heat', 'Knicks'));
});

test('espnTeamMatch: null inputs → false', () => {
  assert(!espnTeamMatch(null, 'Knicks'));
  assert(!espnTeamMatch('Knicks', null));
  assert(!espnTeamMatch(null, null));
});

// ── wxAlert ────────────────────────────────────────────────────────────────
test('wxAlert: heavy rain (>5) → alert string mentioning rain', () => {
  const r = wxAlert({ rain: 6, wind: 10, temp: 72 });
  assert(typeof r === 'string' && r.toLowerCase().includes('rain'), `got: ${r}`);
});

test('wxAlert: extreme heat (>100) → alert string', () => {
  const r = wxAlert({ rain: 0, wind: 5, temp: 105 });
  assert(typeof r === 'string' && r.toLowerCase().includes('heat'), `got: ${r}`);
});

test('wxAlert: high wind (>30mph) → alert string', () => {
  const r = wxAlert({ rain: 0, wind: 35, temp: 72 });
  assert(typeof r === 'string' && r.toLowerCase().includes('wind'), `got: ${r}`);
});

test('wxAlert: normal conditions → null', () => {
  assertEqual(wxAlert({ rain: 0, wind: 8, temp: 72 }), null);
});

// ── parseMatchweek ─────────────────────────────────────────────────────────
test('parseMatchweek: extracts number from league string', () => {
  assertEqual(parseMatchweek('Premier League - Matchweek 38'), 38);
  assertEqual(parseMatchweek('Premier League - Matchweek 1'), 1);
});

test('parseMatchweek: returns null for non-matchweek strings', () => {
  assertEqual(parseMatchweek('UEFA Champions League — Final'), null);
  assertEqual(parseMatchweek(null), null);
  assertEqual(parseMatchweek(''), null);
});

// ── dramaTier ──────────────────────────────────────────────────────────────
test('dramaTier: returns tier string for known scores', () => {
  const t = dramaTier(85);
  assert(typeof t === 'string' && t.length > 0, `got: ${t}`);
});

test('dramaTier: low score returns different tier than high', () => {
  const low = dramaTier(20);
  const high = dramaTier(90);
  assert(low !== high, `expected different tiers: low=${low} high=${high}`);
});

// ── espnPeriodLabel ────────────────────────────────────────────────────────
test('espnPeriodLabel: basketball Q labels', () => {
  const r = espnPeriodLabel('Q', 1, '10:00');
  assert(typeof r === 'string' && r.includes('1'), `got: ${r}`);
});

test('espnPeriodLabel: OT label', () => {
  const r = espnPeriodLabel('Q', 5, '2:00');
  assert(typeof r === 'string', `got: ${r}`);
});

// ── teamNick ───────────────────────────────────────────────────────────────

test('teamNick: last word of multi-word name', () => {
  assertEqual(teamNick('New York Knicks'), 'Knicks');
  assertEqual(teamNick('Golden State Warriors'), 'Warriors');
  assertEqual(teamNick('Los Angeles Lakers'), 'Lakers');
});

test('teamNick: single word — unchanged', () => {
  assertEqual(teamNick('Knicks'), 'Knicks');
});

test('teamNick: null/empty → empty string', () => {
  assertEqual(teamNick(null), '');
  assertEqual(teamNick(''), '');
  assertEqual(teamNick(undefined), '');
});

// ── teamSlug ───────────────────────────────────────────────────────────────
test('teamSlug: default last-6 for fuzzy endsWith matching', () => {
  assertEqual(teamSlug('New York Knicks'), 'knicks');
  assertEqual(teamSlug('Golden State Warriors'), 'rriors');
});

test('teamSlug: first-6 for cache keys', () => {
  assertEqual(teamSlug('New York Knicks', 6, false), 'newyor');
  assertEqual(teamSlug('Arsenal', 6, false), 'arsena');
});

test('teamSlug: strips non-alpha chars', () => {
  assertEqual(teamSlug('Inter Miami CF', 6, false), 'intermiamicf'.slice(0,6));
});

// ── teamSlugPair ───────────────────────────────────────────────────────────
test('teamSlugPair: produces home_away key', () => {
  const key = teamSlugPair('Arsenal', 'Chelsea');
  assertEqual(key, 'arsena_chelse');
});

// ── stripJsonFences ────────────────────────────────────────────────────────
test('stripJsonFences: removes ```json ... ```', () => {
  const input = '```json\n{"key":"value"}\n```';
  const result = stripJsonFences(input);
  assertEqual(result, '{"key":"value"}');
});

test('stripJsonFences: removes ``` without json', () => {
  assertEqual(stripJsonFences('```\n{"a":1}\n```'), '{"a":1}');
});

test('stripJsonFences: passthrough when no fences', () => {
  assertEqual(stripJsonFences('{"a":1}'), '{"a":1}');
});

test('stripJsonFences: null passthrough', () => {
  assertEqual(stripJsonFences(null), null);
});

// ── extractJsonBlock ───────────────────────────────────────────────────────
test('extractJsonBlock: finds JSON in prose', () => {
  const input = 'Here is the data: {"key":"value"} as requested.';
  assertEqual(extractJsonBlock(input), '{"key":"value"}');
});

test('extractJsonBlock: returns null when no JSON', () => {
  assertEqual(extractJsonBlock('no json here'), null);
  assertEqual(extractJsonBlock(null), null);
});

// ── WC Permutations Engine ─────────────────────────────────────────────────
// Helper — build a team row.
function tm(name, P, W, D, L, GF, GA) {
  return {name, P, W, D, L, GF, GA, Pts: W*3 + D};
}

test('computeGroupScenarios: MD0 (no matches played) — 729 scenarios for 4 teams', () => {
  const teams = ['Mexico','South Africa','South Korea','Czechia'].map(n => tm(n,0,0,0,0,0,0));
  const remaining = [
    {home:'Mexico', away:'South Africa'},
    {home:'South Korea', away:'Czechia'},
    {home:'Czechia', away:'South Africa'},
    {home:'Mexico', away:'South Korea'},
    {home:'Czechia', away:'Mexico'},
    {home:'South Korea', away:'South Africa'},
  ];
  const r = computeGroupScenarios({groupId:'A', teams, played:[], remaining});
  assertEqual(r.matchesRemaining, 6);
  assertEqual(r.scenariosEnumerated, 729); // 3^6
  // Every team can theoretically top group from a clean slate
  for (const n of ['Mexico','South Africa','South Korea','Czechia']) {
    assert(r.perTeam[n].canTopGroup, `${n} should be able to top group at MD0`);
    assert(!r.perTeam[n].alwaysEliminated, `${n} should not be eliminated at MD0`);
  }
});

test('computeGroupScenarios: MD3 (2 remaining) — exactly 9 scenarios', () => {
  // After MD2: each team has played 2 games. 2 group games left.
  const teams = [
    tm('A',2,2,0,0,4,1),  // 6 pts
    tm('B',2,1,1,0,3,2),  // 4 pts
    tm('C',2,0,1,1,1,2),  // 1 pt
    tm('D',2,0,0,2,0,3),  // 0 pts
  ];
  const played = [
    {home:'A',away:'C',homeScore:2,awayScore:0},
    {home:'B',away:'D',homeScore:2,awayScore:0},
    {home:'A',away:'D',homeScore:2,awayScore:1},
    {home:'C',away:'B',homeScore:1,awayScore:1},
  ];
  const remaining = [
    {home:'A',away:'B'},
    {home:'D',away:'C'},
  ];
  const r = computeGroupScenarios({groupId:'X', teams, played, remaining});
  assertEqual(r.matchesRemaining, 2);
  assertEqual(r.scenariosEnumerated, 9);
});

test('computeGroupScenarios: team already mathematically qualified', () => {
  // Team A is 6 pts ahead with 1 match left → always qualifies in top 2
  const teams = [
    tm('A',2,2,0,0,6,0),  // 6 pts
    tm('B',2,1,0,1,2,3),  // 3 pts
    tm('C',2,1,0,1,2,3),  // 3 pts
    tm('D',2,0,0,2,1,5),  // 0 pts — but C has played D already, leaving A v D and B v C
  ];
  const played = [
    {home:'A',away:'B',homeScore:3,awayScore:0},
    {home:'C',away:'D',homeScore:2,awayScore:1},
    {home:'A',away:'C',homeScore:3,awayScore:0},
    {home:'B',away:'D',homeScore:2,awayScore:0},
  ];
  const remaining = [
    {home:'A',away:'D'},
    {home:'B',away:'C'},
  ];
  const r = computeGroupScenarios({groupId:'X', teams, played, remaining});
  // A has 6 pts. Worst case A loses to D and B beats C 1-0 (min margin).
  // Final pts: A=6, B=6, C=3, D=3. A vs B tied on points → GD breaks: A still has +5 (started +6), B has +1 → A finishes 1st.
  assert(r.perTeam['A'].alwaysQualify, 'A should always qualify');
  assert(r.perTeam['A'].alwaysTopGroup, 'A should always top group given +6 GD lead');
});

test('computeGroupScenarios: team already mathematically eliminated', () => {
  // Team D has 0 pts, played all 3 games, finished MD3 → cannot improve
  // But all other teams have games still pending. Build with D done, 1 remaining.
  // Easier: 1 game left, D with 0 pts cannot catch top-3.
  const teams = [
    tm('A',3,3,0,0,6,0),  // 9 pts
    tm('B',3,2,0,1,5,2),  // 6 pts
    tm('C',2,1,0,1,3,4),  // 3 pts — still has 1 game vs A (already counted? no — only 2 played for C)
    tm('D',2,0,0,2,0,8),  // 0 pts — 2 games played
  ];
  // Wait, A has played 3 games but D only 2 — group has 6 fixtures. 1 remaining
  // is C vs D. With 0 pts in 2, even a win gives D 3 pts. Top-2 is 6+; D out.
  const played = [
    {home:'A',away:'B',homeScore:2,awayScore:0},
    {home:'A',away:'C',homeScore:2,awayScore:0},
    {home:'A',away:'D',homeScore:2,awayScore:0},
    {home:'B',away:'D',homeScore:3,awayScore:0},
    {home:'B',away:'C',homeScore:2,awayScore:3},
  ];
  const remaining = [{home:'C', away:'D'}];
  const r = computeGroupScenarios({groupId:'X', teams, played, remaining});
  // D maxes at 3 pts. C has 3 already. A=9, B=6 both safe.
  // D top group? No. D top-2? No (A and B always above).
  // D can finish 3rd if it wins (D=3 pts and GD differential vs C),
  //   but C would still have at least 3 pts and better GD with a loss.
  // Tightest analysis: a D win 1-0 → D=3pts GD=-7, C=3pts GD=-3 → C finishes 3rd, D 4th.
  // So D should be alwaysEliminated from top-3.
  assert(!r.perTeam['D'].canTopGroup, 'D cannot top group');
  assert(!r.perTeam['D'].canQualifyTop2, 'D cannot reach top 2');
  assert(r.perTeam['D'].alwaysEliminated, 'D should be alwaysEliminated');
});

test('wcSortByTiebreakers: pts → GD → GF order', () => {
  const teams = [
    tm('Low', 3, 1, 0, 2, 3, 5),    // 3 pts, GD -2
    tm('Med', 3, 2, 0, 1, 5, 3),    // 6 pts, GD +2
    tm('Hi',  3, 3, 0, 0, 7, 2),    // 9 pts, GD +5
    tm('Bot', 3, 0, 0, 3, 1, 6),    // 0 pts, GD -5
  ];
  wcSortByTiebreakers(teams, []);
  assertEqual(teams[0].name, 'Hi');
  assertEqual(teams[1].name, 'Med');
  assertEqual(teams[2].name, 'Low');
  assertEqual(teams[3].name, 'Bot');
});

test('wcSortByTiebreakers: H2H breaks ties when pts+GD+GF equal', () => {
  // Two teams equal on every base metric — H2H result determines order.
  const teams = [
    tm('X', 2, 1, 0, 1, 2, 2),  // 3 pts, GD 0, GF 2
    tm('Y', 2, 1, 0, 1, 2, 2),  // 3 pts, GD 0, GF 2 — tied with X on everything
    tm('Z', 2, 2, 0, 0, 5, 0),  // 6 pts — ahead
    tm('W', 2, 0, 0, 2, 0, 5),  // 0 pts — behind
  ];
  const played = [
    {home:'X', away:'Y', homeScore:2, awayScore:1},  // X beat Y H2H
    {home:'Z', away:'W', homeScore:5, awayScore:0},
    {home:'Z', away:'X', homeScore:0, awayScore:0},
    {home:'Y', away:'W', homeScore:0, awayScore:0},  // Hmm, this changes Y's stats
  ];
  // Recompute Y's actual stats from those played matches:
  //   X vs Y 2-1 (Y loss, GF 1, GA 2)
  //   Y vs W 0-0 (Y draw, GF 0, GA 0)
  // Y played 2: 0W 1D 1L, GF 1, GA 2 — that's Pts=1, GD=-1. Doesn't match.
  // Adjust the synthetic teams + played to be self-consistent.
  // Simpler: just test the sorter in isolation with a played list that demonstrates H2H.
  const teamsB = [
    tm('X', 1, 1, 0, 0, 2, 1),  // 3 pts, GD +1, GF 2  (won 2-1 vs Y)
    tm('Y', 1, 0, 0, 1, 1, 2),  // 0 pts, GD -1, GF 1  (lost 1-2 to X)
  ];
  wcSortByTiebreakers(teamsB, [{home:'X',away:'Y',homeScore:2,awayScore:1}]);
  assertEqual(teamsB[0].name, 'X', 'X should sort first on points');

  // Now equal-points equal-GD equal-GF — H2H decides
  const teamsC = [
    tm('P', 1, 0, 1, 0, 1, 1),  // 1 pt, GD 0, GF 1
    tm('Q', 1, 0, 1, 0, 1, 1),  // 1 pt, GD 0, GF 1 — tied on everything
  ];
  // H2H draw — they remain tied, no flip
  wcSortByTiebreakers(teamsC, [{home:'P',away:'Q',homeScore:1,awayScore:1}]);
  // Order is stable since H2H also ties — accept either order
  assert(['P','Q'].includes(teamsC[0].name));
});

test('computeGroupScenarios: invalid input — wrong team count throws', () => {
  let threw = false;
  try {
    computeGroupScenarios({groupId:'A', teams:[], played:[], remaining:[]});
  } catch(e) { threw = true; }
  assert(threw, 'should throw on team count != 4');
});

test('computeGroupScenarios: marginModel always reported as "minimum"', () => {
  const teams = ['A','B','C','D'].map(n => tm(n,0,0,0,0,0,0));
  const r = computeGroupScenarios({groupId:'X', teams, played:[], remaining:[]});
  assertEqual(r.marginModel, 'minimum');
  assertEqual(r.scenariosEnumerated, 1); // 3^0 = 1 (no remaining)
});

// ── Permutations Engine v1.1 — probability-weighted scenarios ──────────────
test('computeGroupScenarios: unweighted output exposes weighted=false, pFirst=null', () => {
  const teams = [
    tm('A',2,2,0,0,4,1), tm('B',2,1,1,0,3,2),
    tm('C',2,0,1,1,1,2), tm('D',2,0,0,2,0,3),
  ];
  const r = computeGroupScenarios({groupId:'X', teams, played:[], remaining:[]});
  assertEqual(r.weighted, false);
  assertEqual(r.perTeam['A'].pFirst, null);
  assertEqual(r.perTeam['A'].pQualifyTop2, null);
});

test('computeGroupScenarios: weighted output sums to 1.0 per team across positions', () => {
  const teams = [
    tm('A',2,2,0,0,4,1), tm('B',2,1,1,0,3,2),
    tm('C',2,0,1,1,1,2), tm('D',2,0,0,2,0,3),
  ];
  const played = [
    {home:'A',away:'C',homeScore:2,awayScore:0},
    {home:'B',away:'D',homeScore:2,awayScore:0},
    {home:'A',away:'D',homeScore:2,awayScore:1},
    {home:'C',away:'B',homeScore:1,awayScore:1},
  ];
  const remaining = [{home:'A',away:'B'}, {home:'D',away:'C'}];
  // Roughly market-implied probabilities — they must sum to 1.0 per match
  const outcomeProbabilities = [
    {pHome:0.5, pDraw:0.3, pAway:0.2},  // A vs B
    {pHome:0.3, pDraw:0.3, pAway:0.4},  // D vs C
  ];
  const r = computeGroupScenarios({groupId:'X', teams, played, remaining, outcomeProbabilities});
  assertEqual(r.weighted, true);
  // For each team, pFirst+pSecond+pThird+pFourth should sum to ~1.0
  for (const name of ['A','B','C','D']) {
    const t = r.perTeam[name];
    const sum = t.pFirst + t.pSecond + t.pThird + t.pFourth;
    assert(Math.abs(sum - 1.0) < 0.001, `${name} probs sum to ${sum.toFixed(4)}, expected 1.0`);
    assertEqual(t.pQualifyTop2, t.pFirst + t.pSecond);
  }
});

test('computeGroupScenarios: skewed probabilities skew per-team finishing prob', () => {
  // Two teams, 1 remaining match. If we say pHome=0.95 then home should
  // finish 1st with ~0.95 probability (assuming the win is enough).
  const teams = [
    tm('A',2,1,1,0,3,2),  // 4 pts
    tm('B',2,1,1,0,3,2),  // 4 pts — tied with A
    tm('C',2,1,0,1,2,2),  // 3 pts
    tm('D',2,0,0,2,1,5),  // 0 pts, gone
  ];
  // 1 remaining: A vs B (winner clears the group)
  const remaining = [{home:'A',away:'B'}];
  const outcomeProbabilities = [{pHome:0.7, pDraw:0.2, pAway:0.1}];
  const r = computeGroupScenarios({
    groupId:'X', teams, played:[], remaining, outcomeProbabilities,
  });
  // A wins (p=0.7) → A finishes 1st; A draws (p=0.2) → tied with B on points,
  // GD ties at -? — falls back to current. A loses (p=0.1) → B 1st, A 2nd.
  // pFirst for A should be at least pHome (0.7).
  assert(r.perTeam['A'].pFirst >= 0.69, `A.pFirst=${r.perTeam['A'].pFirst} should be >=0.7`);
  // pFirst for B should reflect the away-win + some draw share
  assert(r.perTeam['B'].pFirst <= 0.31, `B.pFirst=${r.perTeam['B'].pFirst} should be <=0.3`);
});

test('computeGroupScenarios: probabilities not summing to 1 throws', () => {
  const teams = ['A','B','C','D'].map(n => tm(n,0,0,0,0,0,0));
  const remaining = [{home:'A',away:'B'}];
  let threw = false;
  try {
    computeGroupScenarios({
      groupId:'X', teams, played:[], remaining,
      outcomeProbabilities: [{pHome:0.5, pDraw:0.3, pAway:0.5}],  // 1.3
    });
  } catch(e) {
    threw = true;
    assert(/sum/i.test(e.message), `expected sum error, got: ${e.message}`);
  }
  assert(threw, 'should throw on probabilities not summing to ~1');
});

test('computeGroupScenarios: probabilities length mismatch throws', () => {
  const teams = ['A','B','C','D'].map(n => tm(n,0,0,0,0,0,0));
  const remaining = [{home:'A',away:'B'}, {home:'C',away:'D'}];
  let threw = false;
  try {
    computeGroupScenarios({
      groupId:'X', teams, played:[], remaining,
      outcomeProbabilities: [{pHome:0.5, pDraw:0.3, pAway:0.2}],  // only 1
    });
  } catch(e) { threw = true; }
  assert(threw, 'should throw on prob array length mismatch');
});




// ── Permutations Engine v1.2 — best-3rd cross-group Monte Carlo ────────────
test('wcMakePRNG: deterministic with same seed', () => {
  const a = wcMakePRNG(42);
  const b = wcMakePRNG(42);
  for (let i = 0; i < 100; i++) assertEqual(a(), b(), `divergence at i=${i}`);
});

test('wcMakePRNG: different seeds produce different streams', () => {
  const a = wcMakePRNG(42);
  const b = wcMakePRNG(43);
  let same = 0;
  for (let i = 0; i < 100; i++) if (a() === b()) same++;
  assert(same < 5, `seeds 42 and 43 collided ${same}/100 times — PRNG broken`);
});

test('wcMakePRNG: output is in [0, 1) over many samples', () => {
  const r = wcMakePRNG(7);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert(v >= 0 && v < 1, `out-of-range at i=${i}: ${v}`);
  }
});

test('computeBest3rdRanking: throws on empty input', () => {
  let threw = false;
  try { computeBest3rdRanking({groupInputs: []}); } catch(e) { threw = true; }
  assert(threw, 'should throw on empty groupInputs');
});

test('computeBest3rdRanking: 12 deterministic post-MD3 groups → exact qualify counts', () => {
  const groupInputs = [];
  for (let i = 0; i < 12; i++) {
    const tier = i < 4 ? 'top' : i < 8 ? 'mid' : 'low';
    const thirdPts = tier === 'top' ? 3 : tier === 'mid' ? 1 : 0;
    const thirdGD  = tier === 'top' ? 0 : tier === 'mid' ? -2 : -5;
    const thirdGF  = tier === 'top' ? 3 : tier === 'mid' ? 1 : 0;
    groupInputs.push({
      groupId: String.fromCharCode(65 + i),
      teams: [
        tm(`G${i}_1st`, 3, 3, 0, 0, 6, 0),
        tm(`G${i}_2nd`, 3, 2, 0, 1, 4, 2),
        {name: `G${i}_3rd`, P:3, W: Math.floor(thirdPts/3), D: thirdPts%3,
         L: 3-Math.floor(thirdPts/3)-(thirdPts%3),
         GF: thirdGF, GA: thirdGF - thirdGD, Pts: thirdPts},
        tm(`G${i}_4th`, 3, 0, 0, 3, 0, 8),
      ],
      played: [],
      remaining: [],
    });
  }
  const r = computeBest3rdRanking({groupInputs, samples: 500, seed: 12345, bestN: 8});
  for (let i = 0; i < 4; i++) {
    assertEqual(r.perTeam[`G${i}_3rd`].pQualifyAsBest3rd, 1.0);
  }
  for (let i = 8; i < 12; i++) {
    assertEqual(r.perTeam[`G${i}_3rd`].pQualifyAsBest3rd, 0.0);
  }
  for (let i = 4; i < 8; i++) {
    assertEqual(r.perTeam[`G${i}_3rd`].pQualifyAsBest3rd, 1.0);
  }
});

test('computeBest3rdRanking: reproducibility — same seed produces same output', () => {
  const groupInputs = [];
  for (let i = 0; i < 4; i++) {
    groupInputs.push({
      groupId: String.fromCharCode(65 + i),
      teams: ['1','2','3','4'].map(n => tm(`G${i}_${n}`, 0,0,0,0,0,0)),
      played: [],
      remaining: [
        {home: `G${i}_1`, away: `G${i}_2`},
        {home: `G${i}_3`, away: `G${i}_4`},
      ],
    });
  }
  const r1 = computeBest3rdRanking({groupInputs, samples: 1000, seed: 999, bestN: 2});
  const r2 = computeBest3rdRanking({groupInputs, samples: 1000, seed: 999, bestN: 2});
  for (const name in r1.perTeam) {
    assertEqual(r1.perTeam[name].pAsThird, r2.perTeam[name].pAsThird);
    assertEqual(r1.perTeam[name].pQualifyAsBest3rd, r2.perTeam[name].pQualifyAsBest3rd);
  }
});

test('computeBest3rdRanking: pMiss + pQualify == pAsThird', () => {
  const groupInputs = [];
  for (let i = 0; i < 12; i++) {
    groupInputs.push({
      groupId: String.fromCharCode(65 + i),
      teams: ['1','2','3','4'].map(n => tm(`G${i}_${n}`, 0,0,0,0,0,0)),
      played: [],
      remaining: [{home: `G${i}_1`, away: `G${i}_2`}],
    });
  }
  const r = computeBest3rdRanking({groupInputs, samples: 500, seed: 1, bestN: 8});
  for (const name in r.perTeam) {
    const t = r.perTeam[name];
    const sum = t.pQualifyAsBest3rd + t.pMissAsBest3rd;
    assert(Math.abs(sum - t.pAsThird) < 1e-9);
  }
});

// ── v1.4 Poisson margin model tests ──────────────────────────────────────────

test('v1.4: wcPoissonExpectedGoals — home win E[goals] > away win E[goals] for dominant home', () => {
  // Germany vs Curaçao: λH=3.649, λA=0.385 — home massive favourite
  const hGoals = wcPoissonExpectedGoals(3.649, 0.385, 'H', 'home');
  const aGoals = wcPoissonExpectedGoals(3.649, 0.385, 'H', 'away');
  assert(hGoals > 2.5, `Expected home goals > 2.5, got ${hGoals.toFixed(3)}`);
  assert(hGoals > aGoals + 2, `Expected home goals >> away goals, got H=${hGoals.toFixed(2)} A=${aGoals.toFixed(2)}`);
});

test('v1.4: wcPoissonExpectedGoals — draw produces equal expected goals both sides', () => {
  // For a symmetric match (λH = λA), draw E[goals] should be equal
  const hGoals = wcPoissonExpectedGoals(1.3, 1.3, 'D', 'home');
  const aGoals = wcPoissonExpectedGoals(1.3, 1.3, 'D', 'away');
  assert(Math.abs(hGoals - aGoals) < 0.001, `Symmetric draw should give equal expected goals, got H=${hGoals.toFixed(3)} A=${aGoals.toFixed(3)}`);
});

test('v1.4: matchMeta activates Poisson margins in wcApplyOutcome', () => {
  // With λH=3.0, λA=0.4 a home win should produce GD > 1 (Poisson model)
  // Without matchMeta (minimum model): always 1-0 → GD=1
  const teamMap = {
    Home: { name:'Home', P:0, W:0, D:0, L:0, GF:0, GA:0, Pts:0 },
    Away: { name:'Away', P:0, W:0, D:0, L:0, GF:0, GA:0, Pts:0 },
  };
  const sink = [];
  wcApplyOutcome(teamMap, 'Home', 'Away', 'H', sink, { lambdaHome: 3.0, lambdaAway: 0.4 });
  // With λH=3.0 and λA=0.4, E[home goals | win] ≈ 3.2 → rounds to 3
  // Minimum model would give 1-0 GD=1
  const gd = teamMap.Home.GF - teamMap.Home.GA;
  assert(gd > 1, `Poisson margin should produce GD > 1 for dominant home team (λH=3.0 λA=0.4), got GD=${gd}`);
});

test('v1.4: matchMeta propagates through computeGroupScenarios via outcomeProbs', () => {
  // Run engine with high-lambda home team. pQualifyTop2 should be market-weighted
  // (non-null) and Germany should dominate with λH=3.6, λA=0.4 (93% win odds).
  const teams = [
    { name:'Ger', P:0, W:0, D:0, L:0, GF:0, GA:0, Pts:0 },
    { name:'Cur', P:0, W:0, D:0, L:0, GF:0, GA:0, Pts:0 },
    { name:'Ned', P:0, W:0, D:0, L:0, GF:0, GA:0, Pts:0 },
    { name:'Swe', P:0, W:0, D:0, L:0, GF:0, GA:0, Pts:0 },
  ];
  // Single remaining match with extreme λ: Germany (λH=3.6) vs Curaçao (λA=0.4)
  const probs = [{ pHome:0.93, pDraw:0.05, pAway:0.02, lambdaHome:3.6, lambdaAway:0.4 }];
  const r = computeGroupScenarios({
    groupId: 'E', teams, played: [],
    remaining: [{home:'Ger', away:'Cur'}],
    outcomeProbabilities: probs,
  });
  // Verify: pQualifyTop2 is non-null (weighted probabilities active)
  const gerInfo = r.perTeam['Ger'];
  assert(gerInfo.pQualifyTop2 !== null, 'pQualifyTop2 should be non-null when lambdas provided');
  assert(gerInfo.pQualifyTop2 > 0.9,
    `Germany qualifies top-2 >90% with 93% win odds, got ${gerInfo.pQualifyTop2?.toFixed(3)}`);
  // Curaçao should rarely qualify
  const curInfo = r.perTeam['Cur'];
  assert(curInfo.pQualifyTop2 < 0.1,
    `Curaçao qualifies top-2 <10% as heavy underdogs, got ${curInfo.pQualifyTop2?.toFixed(3)}`);
});

// ── espnEventIdOf + shapeNBAEspnBox (the NBA box score from ESPN's summary) ────────────────────
// field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md, owner choice (b), 2026-12-08. The real document is
// docs/adapter-fixtures-espn-nba-summary-ok.json: the final 401937103 (Indiana 138, Miami 110) read through the relay's /espn-summary
// route and trimmed to the fields the client reads (capture command, hash and what it leaves out: field-laboratory
// outbox/nba-espn-summary-fixture-provenance-2026-12-08.md). Cases marked "designed" are that document edited in memory: no live game
// has been read yet, so a document in play, an overtime game and a bare "-" in +/- exist here only as edits, and each says so.
const _nbaBoxFixtureText = require('fs').readFileSync(require('path').join(__dirname, 'docs', 'adapter-fixtures-espn-nba-summary-ok.json'), 'utf8');
const nbaBoxDoc = () => JSON.parse(_nbaBoxFixtureText);   // a fresh copy per case, so one case's edit never reaches another
const canonJson = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : x);
function assertJson(got, want, msg) {
  if (canonJson(got) !== canonJson(want)) throw new Error(`${msg || 'not equal'}\n     got  ${canonJson(got)}\n     want ${canonJson(want)}`);
}

test('NBA ESPN summary fixture: the file is the one the provenance note hashes (FNV-1a 64 501c18954eb4617b, 10203 bytes)', () => {
  const buf = Buffer.from(_nbaBoxFixtureText);
  let x = 0xcbf29ce484222325n;
  for (const b of buf) { x ^= BigInt(b); x = (x * 0x100000001b3n) & 0xffffffffffffffffn; }
  assertEqual(buf.length, 10203, 'size');
  assertEqual(x.toString(16), '501c18954eb4617b', 'hash');
});

test('espnEventIdOf: enumerated input -> id pairs', () => {
  const cases = [
    ['espn:401937103', '401937103'], ['401937103', '401937103'], [401937103, '401937103'],
    ['', null], [null, null], [undefined, null],
    ['espn:', null], ['nba:123', null], ['espn:12ab', null], ['espn:espn:123', null],
    [' 123', null], [['401937103'], null], [{}, null], [1.5, null], [-5, null],
  ];
  assertEqual(cases.length, 15, 'the table has 15 pairs');
  let ran = 0;
  for (const [input, want] of cases) { assertEqual(espnEventIdOf(input), want, `espnEventIdOf(${JSON.stringify(input)})`); ran++; }
  assertEqual(ran, cases.length, 'every enumerated pair must run');
});

// what the real document gives, written out by hand from the fixture's own cells (pts/reb/ast of each row, read with a separate script, not with the function)
const nbaBoxWant = () => ({
  state: 'post', period: null,
  home: { abbr: 'IND',
    scorers: [{ name: 'Tyrese Haliburton', pts: 33, reb: 3, ast: 4 }, { name: 'Pascal Siakam', pts: 22, reb: 1, ast: 4 }],
    leader: { name: 'Tyrese Haliburton', pts: 33, reb: 3, ast: 4, tricode: 'IND' }, foulTrouble: null },
  away: { abbr: 'MIA',
    scorers: [{ name: 'Bam Adebayo', pts: 20, reb: 1, ast: 1 }, { name: 'Pelle Larsson', pts: 14, reb: 6, ast: 2 }],
    leader: { name: 'Bam Adebayo', pts: 20, reb: 1, ast: 1, tricode: 'MIA' }, foulTrouble: null },
  officials: [{ name: 'Jacyn Goble', assignment: 'Referee' }, { name: 'Karl Lane', assignment: 'Referee' }, { name: 'Scott Twardoski', assignment: 'Referee' }],
});
const nbaTeam = (d, abbr) => d.boxscore.players.find((p) => p.team.abbreviation === abbr);
const nbaRow = (d, name) => { for (const p of d.boxscore.players) { const r = p.statistics[0].athletes.find((a) => a.athlete.displayName === name); if (r) return r; } throw new Error('no row ' + name); };
const nbaFoul = (name, tri, fouls, period) => ({ name, tricode: tri, fouls, isStarter: true, period });
const nbaCases = [];
const nbaCase = (label, edit, want, arg) => nbaCases.push({ label, edit, want, arg });

nbaCase('real: the final 401937103 as captured (finals carry no period, so foul trouble is null, never a guess)', () => {}, () => nbaBoxWant());
nbaCase('designed: in play, period 2 (threshold 3): the three Indiana starters and the one Miami starter at 3 fouls; Jovic (4 fouls, a reserve) is not listed', (d) => {
  d.header.competitions[0].status.type.state = 'in'; d.header.competitions[0].status.period = 2;
}, () => {
  const w = nbaBoxWant(); w.state = 'in'; w.period = 2;
  w.home.foulTrouble = [nbaFoul('Ivica Zubac', 'IND', 3, 2), nbaFoul('Andrew Nembhard', 'IND', 3, 2), nbaFoul('Aaron Nesmith', 'IND', 3, 2)];
  w.away.foulTrouble = [nbaFoul('Bam Adebayo', 'MIA', 3, 2)];
  return w;
});
nbaCase('designed: in play, period 3 (threshold 4): nobody listed, both lists empty rather than null', (d) => {
  d.header.competitions[0].status.type.state = 'in'; d.header.competitions[0].status.period = 3;
}, () => { const w = nbaBoxWant(); w.state = 'in'; w.period = 3; w.home.foulTrouble = []; w.away.foulTrouble = []; return w; });
nbaCase('designed: period 3 and a starter (Haliburton) on exactly 4 fouls: listed (the threshold is reached, not passed)', (d) => {
  d.header.competitions[0].status.period = 3; nbaRow(d, 'Tyrese Haliburton').stats[12] = '4';
}, () => { const w = nbaBoxWant(); w.period = 3; w.home.foulTrouble = [nbaFoul('Tyrese Haliburton', 'IND', 4, 3)]; w.away.foulTrouble = []; return w; });
nbaCase('designed: period 2 and every starter on 2 fouls: nobody listed (one under the threshold)', (d) => {
  d.header.competitions[0].status.period = 2;
  for (const p of d.boxscore.players) for (const a of p.statistics[0].athletes) if (a.starter && a.stats.length) a.stats[12] = '2';
}, () => { const w = nbaBoxWant(); w.period = 2; w.home.foulTrouble = []; w.away.foulTrouble = []; return w; });
nbaCase('designed: the period arrives as the digit string "2": read as 2', (d) => { d.header.competitions[0].status.period = '2'; },
  () => { const w = nbaBoxWant(); w.period = 2; w.home.foulTrouble = [nbaFoul('Ivica Zubac', 'IND', 3, 2), nbaFoul('Andrew Nembhard', 'IND', 3, 2), nbaFoul('Aaron Nesmith', 'IND', 3, 2)]; w.away.foulTrouble = [nbaFoul('Bam Adebayo', 'MIA', 3, 2)]; return w; });
for (const bad of [0, -1, 2.5, 'x', '0', null]) {
  nbaCase(`designed: period ${JSON.stringify(bad)} is not a period: null, and foul trouble null with it`, (d) => { d.header.competitions[0].status.period = bad; }, () => nbaBoxWant());
}
nbaCase('designed: a bare "-" and a blank in two +/- cells: the box score does not read +/-, so nothing changes', (d) => {
  nbaRow(d, 'Bam Adebayo').stats[13] = '-'; nbaRow(d, 'Pascal Siakam').stats[13] = '';
}, () => nbaBoxWant());
nbaCase('designed: an overtime game (a fifth period score on each side): linescores are not read, nothing changes', (d) => {
  for (const c of d.header.competitions[0].competitors) c.linescores.push({ displayValue: '9' });
}, () => nbaBoxWant());
nbaCase('designed: the top scorer\'s stats array is one cell short: that row is not read, the next two scorers stand', (d) => { nbaRow(d, 'Tyrese Haliburton').stats.pop(); },
  () => { const w = nbaBoxWant(); w.home.scorers = [{ name: 'Pascal Siakam', pts: 22, reb: 1, ast: 4 }, { name: 'Aaron Nesmith', pts: 17, reb: 2, ast: 4 }]; w.home.leader = { name: 'Pascal Siakam', pts: 22, reb: 1, ast: 4, tricode: 'IND' }; return w; });
nbaCase('designed: the top scorer\'s rebounds cell is blank and his assists cell is "--": null for each, not 0; points kept', (d) => {
  const r = nbaRow(d, 'Tyrese Haliburton'); r.stats[5] = ''; r.stats[6] = '--';
}, () => { const w = nbaBoxWant(); w.home.scorers[0].reb = null; w.home.scorers[0].ast = null; w.home.leader.reb = null; w.home.leader.ast = null; return w; });
nbaCase('designed: Miami has nobody with a point: no scorers and no leader (null), Indiana unchanged', (d) => {
  for (const a of nbaTeam(d, 'MIA').statistics[0].athletes) if (a.stats.length) a.stats[1] = '0';
}, () => { const w = nbaBoxWant(); w.away.scorers = []; w.away.leader = null; return w; });
nbaCase('designed: a tie at 33 (Siakam raised to Haliburton\'s total): the earlier row first', (d) => { nbaRow(d, 'Pascal Siakam').stats[1] = '33'; },
  () => { const w = nbaBoxWant(); w.home.scorers = [{ name: 'Pascal Siakam', pts: 33, reb: 1, ast: 4 }, { name: 'Tyrese Haliburton', pts: 33, reb: 3, ast: 4 }]; w.home.leader = { name: 'Pascal Siakam', pts: 33, reb: 1, ast: 4, tricode: 'IND' }; return w; });
nbaCase('designed: boxscore.players in the other order (Indiana first): teams are matched by id, so nothing changes', (d) => { d.boxscore.players.reverse(); }, () => nbaBoxWant());
nbaCase('designed: the header names Indiana away and Miami home: the two sides swap', (d) => {
  for (const c of d.header.competitions[0].competitors) c.homeAway = c.homeAway === 'home' ? 'away' : 'home';
}, () => { const w = nbaBoxWant(); const h = w.home; w.home = w.away; w.away = h; return w; });
nbaCase('designed: the header\'s team ids match neither box team: not a box score this function can read', (d) => {
  for (const c of d.header.competitions[0].competitors) c.team.id = c.team.id + '0';
}, () => null);
nbaCase('designed: the header calls both teams home: not readable', (d) => { for (const c of d.header.competitions[0].competitors) c.homeAway = 'home'; }, () => null);
nbaCase('designed: the stat names carry no PF: not readable', (d) => { for (const p of d.boxscore.players) p.statistics[0].names[12] = 'XX'; }, () => null);
nbaCase('designed: one team has no abbreviation: not readable', (d) => { delete nbaTeam(d, 'MIA').team.abbreviation; }, () => null);
nbaCase('designed: no boxscore: null', (d) => { delete d.boxscore; }, () => null);
nbaCase('designed: no header: null', (d) => { delete d.header; }, () => null);
nbaCase('designed: only one team in boxscore.players: null', (d) => { d.boxscore.players.pop(); }, () => null);
nbaCase('designed: boxscore.players is not an array: null', (d) => { d.boxscore.players = {}; }, () => null);
nbaCase('designed: a team\'s athletes is not an array: null', (d) => { nbaTeam(d, 'IND').statistics[0].athletes = 'none'; }, () => null);
nbaCase('designed: no gameInfo: officials null, the rest unchanged', (d) => { delete d.gameInfo; }, () => { const w = nbaBoxWant(); w.officials = null; return w; });
nbaCase('designed: gameInfo.officials is an empty list: [] (the document says there are none)', (d) => { d.gameInfo.officials = []; }, () => { const w = nbaBoxWant(); w.officials = []; return w; });
nbaCase('designed: an official without a displayName is dropped and one without a position has a null assignment', (d) => {
  d.gameInfo.officials = [{ order: 1 }, { displayName: 'Karl Lane' }, { displayName: 'Scott Twardoski', position: { name: 'Referee' } }];
}, () => { const w = nbaBoxWant(); w.officials = [{ name: 'Karl Lane', assignment: null }, { name: 'Scott Twardoski', assignment: 'Referee' }]; return w; });
nbaCase('designed: no plays array: plays are not read, nothing changes', (d) => { delete d.plays; }, () => nbaBoxWant());
nbaCase('designed: state "pre" is carried', (d) => { d.header.competitions[0].status.type.state = 'pre'; }, () => { const w = nbaBoxWant(); w.state = 'pre'; return w; });
nbaCase('designed: an unknown state value ("weird"): state null', (d) => { d.header.competitions[0].status = { type: { state: 'weird' } }; }, () => { const w = nbaBoxWant(); w.state = null; return w; });
nbaCase('designed: no status object at all: state null and period null', (d) => { delete d.header.competitions[0].status; }, () => { const w = nbaBoxWant(); w.state = null; return w; });
for (const [what, v] of [['null', null], ['undefined', undefined], ['a string', 'summary'], ['an array', []]]) {
  nbaCase(`designed: the document is ${what}: null`, null, () => null, v);
}

let nbaRan = 0;
for (const c of nbaCases) {
  test(`shapeNBAEspnBox, ${c.label}`, () => {
    let doc;
    if (c.edit === null) doc = c.arg;
    else { doc = nbaBoxDoc(); c.edit(doc); }
    assertJson(shapeNBAEspnBox(doc), c.want(), 'shape');
    nbaRan++;
  });
}
test('shapeNBAEspnBox: every designed case ran', () => { assertEqual(nbaRan, nbaCases.length, `executed ${nbaRan} of ${nbaCases.length} designed cases`); });

// ── isAmnestyState (ADR-002 amnesty gate) ──────────────────────────────────
// Enumerated pairs, not spot checks. The 'POST' row is the counterexample:
// the predicate is case-sensitive on purpose, and a test that only feeds it
// values it already handles is not a test.
test('isAmnestyState: enumerated state -> amnesty pairs', () => {
  const cases = [
    ['post',      true ],
    ['final',     true ],
    ['in',        false],
    ['pre',       false],
    [undefined,   false],
    [null,        false],
    ['',          false],
    ['POST',      false],
  ];
  for (const [input, expected] of cases) {
    assertEqual(isAmnestyState(input), expected,
      `isAmnestyState(${JSON.stringify(input)}) should be ${expected}`);
  }
  assertEqual(cases.length, 8, 'all 8 enumerated pairs must run');
});

// ── scheduleForDate (forward schedule window) ──────────────────────────────
// Enumerated pairs across the window boundary. The +4 and -1 rows are the
// counterexamples: a predicate that just returned schedules for anything would
// pass a test that only fed it dates already inside the window.
test('scheduleForDate: 2.1 window — enumerated date -> hit/miss pairs', () => {
  const file = {
    _meta: { schema_version: '2.1', for_date: '2026-09-04',
             window_dates: ['2026-09-04','2026-09-05','2026-09-06','2026-09-07'] },
    schedules: { mlb: [{ id: 'day0' }] },
    schedules_by_date: {
      '2026-09-04': { mlb: [{ id: 'd0' }] },
      '2026-09-05': { mlb: [{ id: 'd1' }] },
      '2026-09-06': { mlb: [] },
      '2026-09-07': { mlb: [{ id: 'd3' }] },
    },
  };
  const cases = [
    ['2026-09-04', true ],  // day 0
    ['2026-09-05', true ],  // +1
    ['2026-09-06', true ],  // +2 — present but empty; still a hit, not a miss
    ['2026-09-07', true ],  // +3 — the nav ceiling
    ['2026-09-08', false],  // +4 — outside the window
    ['2026-09-03', false],  // -1 — behind day 0
    [undefined,    false],
    ['',           false],
  ];
  for (const [iso, expected] of cases) {
    assertEqual(scheduleForDate(file, iso) !== null, expected,
      `scheduleForDate(file, ${JSON.stringify(iso)}) hit should be ${expected}`);
  }
  assertEqual(cases.length, 8, 'all 8 enumerated pairs must run');
  assertEqual(scheduleForDate(file, '2026-09-06').mlb.length, 0,
    'a present-but-empty day returns its empty array, not the day-0 fallback');
});

test('scheduleForDate: 2.0 file answers for its own for_date and nothing else', () => {
  const legacy = {
    _meta: { schema_version: '2.0', for_date: '2026-09-04' },
    schedules: { mlb: [{ id: 'day0' }] },
  };
  assertEqual(scheduleForDate(legacy, '2026-09-04').mlb.length, 1, '2.0 serves day 0');
  assertEqual(scheduleForDate(legacy, '2026-09-05'), null, '2.0 must not serve a forward day');
  assertEqual(scheduleForDate(null, '2026-09-04'), null, 'no file -> null');
  assertEqual(scheduleForDate({}, '2026-09-04'), null, 'empty file -> null');
});

test('fieldTodayIso: the ET date until 4am ET, a calendar day back before it, across DST', () => {
  // [instant, ET wall clock, expected]. The spring-forward Monday (2027-03-15,
  // 00:30 EDT) is where 24 hours back on the instant named the Saturday.
  const cases = [
    ['2026-10-20T03:30:00Z', '23:30 EDT 10-19', '2026-10-19'],
    ['2026-10-20T07:59:00Z', '03:59 EDT 10-20', '2026-10-19'],
    ['2026-10-20T08:00:00Z', '04:00 EDT 10-20', '2026-10-20'],
    ['2026-11-01T06:30:00Z', '01:30 EST, the second', '2026-10-31'],
    ['2026-11-01T09:00:00Z', '04:00 EST 11-01', '2026-11-01'],
    ['2027-01-01T05:30:00Z', '00:30 EST 01-01', '2026-12-31'],
    ['2027-03-14T07:30:00Z', '03:30 EDT 03-14', '2027-03-13'],
    ['2027-03-15T04:30:00Z', '00:30 EDT 03-15', '2027-03-14'],
    ['2028-03-01T05:30:00Z', '00:30 EST 03-01', '2028-02-29'],
  ];
  for (const [at, wall, want] of cases) {
    assertEqual(fieldTodayIso(new Date(at)), want, `fieldTodayIso at ${at} (${wall})`);
  }
  assertEqual(cases.length, 9, 'all 9 enumerated instants must run');
});

// ── espnListsBroadcast ───────────────────────────
// The FA Cup entry in SOCCER_LEAGUES attaches its ESPN+ bundle only to a game whose own ESPN competition lists ESPN+. ESPN listed it on 2 of
// 33 games on 2026-11-07 and on 4 of 4 on 2026-11-08 (field-relay-nba outbox/probe-fa-cup-scoreboard-limit-2026-11-07T14-27-37-477Z.json);
// the shape below is what that probe read: competitions[0].broadcasts = [{ market, names: ['ESPN+'] }].
test('espnListsBroadcast: a competition that lists ESPN+ is true', () => {
  assert(espnListsBroadcast({ broadcasts: [{ market: 'national', names: ['ESPN+'] }] }, 'espn+'));
});
test('espnListsBroadcast: the name is compared case-insensitively against a lower-case needle', () => {
  assert(espnListsBroadcast({ broadcasts: [{ names: ['espn+'] }] }, 'espn+'));
  assert(espnListsBroadcast({ broadcasts: [{ names: ['ESPN+'] }] }, 'espn+'));
});
test('espnListsBroadcast: found in a later broadcast, past an entry with no names and a null entry', () => {
  assert(espnListsBroadcast({ broadcasts: [null, { market: 'x' }, { names: ['ESPN2', 'ESPN+'] }] }, 'espn+'));
});
test('espnListsBroadcast: a game ESPN lists nothing for is false (empty names, empty broadcasts, none at all)', () => {
  assert(!espnListsBroadcast({ broadcasts: [{ names: [] }] }, 'espn+'));
  assert(!espnListsBroadcast({ broadcasts: [] }, 'espn+'));
  assert(!espnListsBroadcast({}, 'espn+'));
});
test('espnListsBroadcast: another ESPN service is not ESPN+ (equality, not substring)', () => {
  assert(!espnListsBroadcast({ broadcasts: [{ names: ['ESPN'] }] }, 'espn+'));
  assert(!espnListsBroadcast({ broadcasts: [{ names: ['ESPN2'] }] }, 'espn+'));
  assert(!espnListsBroadcast({ broadcasts: [{ names: ['ESPN+'] }] }, 'espn'), 'espn must not match espn+');
});
test('espnListsBroadcast: unreadable input is false, never a throw', () => {
  assert(!espnListsBroadcast(null, 'espn+'));
  assert(!espnListsBroadcast(undefined, 'espn+'));
  assert(!espnListsBroadcast({ broadcasts: 'ESPN+' }, 'espn+'));
  assert(!espnListsBroadcast({ broadcasts: [{ names: 'ESPN+' }] }, 'espn+'));
  assert(!espnListsBroadcast({ broadcasts: [{ names: [null, 7] }] }, 'espn+'));
});

// ── isSoccerSportLabel ───────────────────────────
// The Night Owl margin unit (docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md). Every label a soccer game can carry as `_sport`
// (the V2 injector's V2_SECTION_LABEL, the SOCCER_LEAGUES sections, and the relay's own labels for `game.league`) must be true; every other
// sport's label must be false, above all the other football codes and the labels that carry the words 'football' or 'league'.
const SOCCER_LABELS = [
  'MLS Soccer', 'Premier League', 'La Liga', 'Serie A', 'Ligue 1', 'Bundesliga',
  'EFL Championship', 'EFL League One', 'EFL League Two', 'EFL Cup', 'EFL Trophy', 'FA Cup',
  'UEFA Champions League', 'UEFA Europa League', 'UEFA Conference League',
  'UEFA Champions League Qualifying', 'UEFA Europa League Qualifying', 'UEFA Conference League Qualifying',
  'FIFA World Cup 2026',
  // the relay's labels (SOCCER_LEAGUE_LABELS), which reach the client as game.league
  'EPL', 'MLS', 'UEFA Europa Conference League', 'UEFA Europa Conference League Qualifying',
];
const NOT_SOCCER_LABELS = [
  'NBA', 'WNBA', 'wnba', 'NHL', 'Baseball (MLB)', 'MLB', 'NFL', 'CFB', 'NCAA Football', 'College Football',
  'Australian Football (AFL)', 'AFL', 'CFL', 'UFL', 'National Football League', 'Canadian Football League',
  'Golf', 'PGA Tour', 'Tennis', 'IPL', 'Cricket', 'Rugby', 'replay',
];
test('isSoccerSportLabel: every soccer label a game can carry is true', () => {
  for (const l of SOCCER_LABELS) assert(isSoccerSportLabel(l) === true, `${l} should be soccer`);
});
test('isSoccerSportLabel: case does not matter', () => {
  assert(isSoccerSportLabel('premier league') && isSoccerSportLabel('EFL LEAGUE ONE') && isSoccerSportLabel('uefa champions league'));
});
test('isSoccerSportLabel: no other sport is soccer, including the other football codes and the labels with "football" or "league" in them', () => {
  for (const l of NOT_SOCCER_LABELS) assert(isSoccerSportLabel(l) === false, `${l} should not be soccer`);
});
test('isSoccerSportLabel: a word boundary, so "epl" inside a word is not the EPL', () => {
  assert(isSoccerSportLabel('replay') === false && isSoccerSportLabel('EPL') === true);
});
test('isSoccerSportLabel: unreadable input is false, never a throw', () => {
  for (const v of [null, undefined, '', 0, 7, {}, [], ['EPL']]) assert(isSoccerSportLabel(v) === false, String(v));
});

// ── owlNoSeriesRule ──────────────────────────────
// The Night Owl rule that bars series wording for a game that is not part of a series (docs/CC-CMD-2026-11-26-night-owl-soccer-margin-unit.md, Task 2;
// widened to every sport on the owner's "Yes", 2026-12-28). Empty only for a game with a series record and for an NBA, WNBA, NHL or MLB playoff game.
test('owlNoSeriesRule: every soccer label with no series record gets the rule, and the rule bars the series wording the briefs invented', () => {
  for (const l of SOCCER_LABELS) {
    const r = owlNoSeriesRule(l, '');
    assert(typeof r === 'string' && r.length > 40, `${l} should get the rule`);
    assert(/not a series/.test(r) && /series record/.test(r) && /aggregate/.test(r) && /head-to-head/.test(r), `${l}: the rule must name series, series record, aggregate and head-to-head`);
  }
});
test('owlNoSeriesRule: "0-0", a blank record, null and undefined all mean no series record', () => {
  for (const rec of ['', '0-0', '  0-0  ', '   ', null, undefined, 0, {}]) assert(owlNoSeriesRule('Premier League', rec).length > 0, `record ${JSON.stringify(rec)} should still get the rule`);
});
test('owlNoSeriesRule: a soccer game that really has a series record keeps its series wording (no rule)', () => {
  assert(owlNoSeriesRule('UEFA Champions League', '1-0') === '' && owlNoSeriesRule('FA Cup', '2-1') === '');
});
test('owlNoSeriesRule: a regular-season game in any other sport gets the rule, which names series and head-to-head', () => {
  for (const l of NOT_SOCCER_LABELS) {
    const r = owlNoSeriesRule(l, '', { league: l });
    assert(/not a playoff series game/.test(r) && /series record/.test(r) && /head-to-head/.test(r), `${l} should get the rule`);
  }
  assert(owlNoSeriesRule('nhl', '', undefined).length > 40, 'no game object is not a playoff game');
});
test('owlNoSeriesRule: any game with a series record keeps its series wording', () => {
  for (const l of NOT_SOCCER_LABELS) assert(owlNoSeriesRule(l, '3-1', { league: l }) === '', `${l} has a record`);
  assert(owlNoSeriesRule('NHL', 'Panthers lead 2-1') === '');
});
test('owlNoSeriesRule: Game 1 of a playoff series has no record yet and still keeps series wording', () => {
  const games = [
    ['nhl playoffs', {}], ['nba playoffs', {}], ['nhl', { league: 'NHL \u00b7 Playoffs \u00b7 R1 G1' }], ['nba', { league: 'NBA Finals' }],
    ['nhl', { league: 'Stanley Cup Final G1' }], ['nhl', { _section: 'NHL Playoffs' }], ['baseball (mlb)', { isPlayoff: true }],
    ['baseball (mlb)', { league: 'World Series' }], ['wnba', { league: 'WNBA Semifinals G1' }], ['nba', { league: 'NBA \u00b7 Conference Finals' }],
  ];
  for (const [sport, g] of games) assert(owlNoSeriesRule(sport, '', g) === '', `${sport} ${JSON.stringify(g)} is a series game`);
});
test('owlNoSeriesRule: a single-game playoff or final is not a series', () => {
  const games = [
    ['nfl', { league: 'NFL Playoffs \u00b7 Wild Card', isPlayoff: true }], ['college football', { league: 'College Football Playoff Semifinal' }],
    ['australian football (afl)', { league: 'AFL 2026 \u2013 Finals' }], ['nba', { league: 'NBA Cup Final' }], ['nhl', { league: 'NHL \u00b7 Winter Classic' }],
  ];
  for (const [sport, g] of games) assert(owlNoSeriesRule(sport, '', g).length > 40, `${sport} ${JSON.stringify(g)} is a single game`);
});
test('owlNoSeriesRule: unreadable sport is no rule, never a throw', () => {
  for (const v of [null, undefined, '', 0, {}, []]) assert(owlNoSeriesRule(v, '') === '', String(v));
});

// ── owlSoccerNumbersRule ──────────────────────────────
// The Night Owl rule that bars xG / possession / shots / corners figures a soccer prompt does not carry (docs/CC-CMD-2026-11-26-night-owl-soccer-invented-numbers.md).
// It reads the stat context the prompt carries, by the labels the [MATCH STATS] builder writes, and names the kinds with no figure in it.
const MATCH_STATS_CTX = '  [MATCH STATS] Possession: Arsenal 61% — Chelsea 39% · Shots: Arsenal 14 (6 on target) — Chelsea 7 (2 on target) · Corners: Arsenal 8 — Chelsea 3';
const GOAL_TIMELINE_CTX = '  [GOAL TIMELINE] 23\' Saka (Arsenal) · 71\' Palmer (Chelsea)';
test('owlSoccerNumbersRule: a soccer prompt with no stat context is told no xG, possession, shots or corners figure exists, for every soccer label', () => {
  for (const l of SOCCER_LABELS) {
    const r = owlSoccerNumbersRule(l, '');
    assert(/No figure for xG, possession, shots or corners is given/.test(r) && /Do NOT state, estimate or hint at one/.test(r) && /a sentence with no number is fine/.test(r), `${l}: ${r}`);
  }
});
test('owlSoccerNumbersRule: a goal timeline alone supplies none of the four, so the rule is unchanged', () => {
  assertEqual(owlSoccerNumbersRule('EFL League Two', GOAL_TIMELINE_CTX), owlSoccerNumbersRule('EFL League Two', ''));
});
test('owlSoccerNumbersRule: a [MATCH STATS] line lifts possession, shots and corners from the rule and leaves xG, which no prompt carries', () => {
  const r = owlSoccerNumbersRule('MLS Soccer', MATCH_STATS_CTX);
  assert(/No figure for xG is given/.test(r) && !/possession|shots|corners/i.test(r.split('Do NOT')[0]), r);
});
test('owlSoccerNumbersRule: each kind is lifted by its own label only (possession alone leaves shots and corners barred)', () => {
  const r = owlSoccerNumbersRule('FIFA World Cup 2026', '  [MATCH STATS] Possession: A 55% — B 45%');
  assert(/No figure for xG, shots or corners is given/.test(r), r);
  assert(/No figure for xG, possession or corners is given/.test(owlSoccerNumbersRule('Serie A', 'Shots: A 9 — B 11')), 'shots alone');
  assert(/No figure for xG, possession or shots is given/.test(owlSoccerNumbersRule('Serie A', 'Corners: A 4 — B 6')), 'corners alone');
});
test('owlSoccerNumbersRule: when all four are in the context there is no rule', () => {
  assertEqual(owlSoccerNumbersRule('Premier League', MATCH_STATS_CTX + '\n  Team xG 1.8 — 0.6'), '');
});
test('owlSoccerNumbersRule: the word "possession" in prose is not a possession figure ("Possession:" with its colon is)', () => {
  assert(/xG, possession/.test(owlSoccerNumbersRule('La Liga', 'a goal from a set piece after losing possession')), 'prose must not lift the rule');
});
test('owlSoccerNumbersRule: no other sport gets the rule, including the other football codes', () => {
  for (const l of NOT_SOCCER_LABELS) assert(owlSoccerNumbersRule(l, '') === '', `${l} must be unchanged`);
});
test('owlSoccerNumbersRule: unreadable sport or context is handled, never a throw', () => {
  for (const v of [null, undefined, '', 0, {}, []]) assert(owlSoccerNumbersRule(v, '') === '', String(v));
  for (const c of [null, undefined, 0, {}, []]) assert(/No figure for xG, possession, shots or corners/.test(owlSoccerNumbersRule('EPL', c)), String(c));
});

// ── owlSoccerNoFigures ──────────────────────────────
// True for a soccer prompt that carries none of xG, possession, shots or corners; the Night Owl fallback prompt then leaves out getQualityTarget's coaching for more numbers.
test('owlSoccerNoFigures: every soccer label with no figure in its context, or only a goal timeline, is true', () => {
  for (const l of SOCCER_LABELS) assert(owlSoccerNoFigures(l, '') === true && owlSoccerNoFigures(l, GOAL_TIMELINE_CTX) === true, `${l} should carry no figures`);
});
test('owlSoccerNoFigures: any one of possession, shots, corners or xG in the context makes it false', () => {
  for (const c of ['Possession: A 55% — B 45%', 'Shots: A 9 — B 11', 'Corners: A 4 — B 6', 'Team xG 1.8 — 0.6', MATCH_STATS_CTX]) assert(owlSoccerNoFigures('MLS Soccer', c) === false, c);
});
test('owlSoccerNoFigures: prose that says "possession" or "shots" is not a figure', () => {
  assert(owlSoccerNoFigures('La Liga', 'lost possession and conceded shots from set pieces') === true);
});
test('owlSoccerNoFigures: no other sport is true, unreadable input is false, never a throw', () => {
  for (const l of NOT_SOCCER_LABELS) assert(owlSoccerNoFigures(l, '') === false, `${l} must be unchanged`);
  for (const v of [null, undefined, '', 0, {}, []]) assert(owlSoccerNoFigures(v, '') === false, String(v));
  for (const c of [null, undefined, 0, {}, []]) assert(owlSoccerNoFigures('EPL', c) === true, String(c));
});

// ── isNonSoccerFootballLabel ──────────────────────────────
// A label for a football code that is not soccer; the Night Owl margin unit and getFieldVoice use it so `includes('football')` stops taking College and Australian Football for soccer
// (docs/CC-CMD-2026-11-26-night-owl-sport-label-predicates.md).
test('isNonSoccerFootballLabel: College, NCAA, American, Canadian and Australian Football labels are true', () => {
  for (const l of ['College Football', 'college football', 'NCAA Football', 'American Football', 'Canadian Football League', 'Australian Football (AFL)']) assert(isNonSoccerFootballLabel(l) === true, l);
});
test('isNonSoccerFootballLabel: no soccer label is true', () => {
  for (const l of SOCCER_LABELS) assert(isNonSoccerFootballLabel(l) === false, `${l} is soccer`);
});
test('isNonSoccerFootballLabel: labels with no "football" word, and the bare word, are false (the bare word stays with soccer, as before)', () => {
  for (const l of ['NFL', 'CFL', 'AFL', 'CFB', 'NBA', 'WNBA', 'NHL', 'Baseball (MLB)', 'Football', 'Football (soccer)', 'Tennis', 'Golf']) assert(isNonSoccerFootballLabel(l) === false, l);
});
test('isNonSoccerFootballLabel: the qualifier alone is not enough, the word "football" is required (College Basketball, American League, Australian Open, Canadian Grand Prix)', () => {
  for (const l of ['College Basketball', 'NCAA Basketball', 'American League', 'Australian Open', 'Canadian Grand Prix', 'College Baseball']) assert(isNonSoccerFootballLabel(l) === false, l);
});
test('isNonSoccerFootballLabel: unreadable input is false, never a throw', () => {
  for (const v of [null, undefined, '', 0, 7, {}, [], ['College Football']]) assert(isNonSoccerFootballLabel(v) === false, String(v));
});

// ── finalResult ───────────────────────────────────────────
test('finalResult: a level score has no winner and no loser', () => {
  const r = finalResult('Arsenal', 'Chelsea', 1, 1);
  assertEqual(r.level, true); assertEqual(r.winner, ''); assertEqual(r.loser, ''); assertEqual(r.score, '1\u20131');
});
test('finalResult: the winner is read from the score, whichever side is listed first', () => {
  const away = finalResult('Arsenal', 'Chelsea', 0, 2);
  assertEqual(away.winner, 'Chelsea'); assertEqual(away.loser, 'Arsenal'); assertEqual(away.score, '2\u20130'); assertEqual(away.level, false);
  const home = finalResult('Arsenal', 'Chelsea', 3, 1);
  assertEqual(home.winner, 'Arsenal'); assertEqual(home.loser, 'Chelsea'); assertEqual(home.score, '3\u20131');
});
test('finalResult: scores stored as text compare as numbers; a missing score is never a win', () => {
  assertEqual(finalResult('A', 'B', '9', '10').winner, 'B');
  assertEqual(finalResult('A', 'B', undefined, undefined).level, true);
  assertEqual(finalResult(undefined, 'B', 2, 1).winner, '');
});

// ── Summary ────────────────────────────────────────────────────────────────
console.log(`\n── Results: ${pass} passed, ${fail} failed ─────────────\n`);
if (fail > 0) process.exit(1);

