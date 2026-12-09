// Mutation proof for smoke A762 and for the espnEventIdOf / shapeNBAEspnBox unit tests in field_unit.js. Rule 90 / MUTATE-FIRST-A: an assertion is not trusted until it has failed on purpose.
// Spec: field-relay-nba docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md, owner choice (b) of 2026-12-08 (the client reads ESPN's summary through /espn-summary; the NBA CDN readers are gone).
//
//   node outbox/nba-espn-box-mutation-2026-12-08.mjs            (from the repo root; reads ./index.html, ./smoke.js, ./field_utils.js, ./field_unit.js and the fixture; index.html must be in sync with src/legacy/field.js)
//   OUT=<path.json> writes the rows; the exit code is 0 only if every mutation behaved exactly as declared.
//
// Nothing in the repo is modified. Every run happens in a temp directory: a page mutant is a COPY of index.html handed to `node smoke.js <copy>`; a field_utils.js or fixture mutant gets a temp working
// directory whose entries are symlinks to the repo's, except the mutated file (smoke.js reads those relative to the working directory); a unit mutant gets copies of field_unit.js, the mutated
// field_utils.js and the fixture (field_unit.js reads them by __dirname, so a symlink would resolve back to the repo). The harness ABORTS, it does not report, unless every anchor occurs exactly once
// and the replacement changed the text, and (unit group) unless every declared test name resolves to exactly one line of the control run.
//
// The sets below were declared BEFORE the first run, from the mechanism. Smoke group: compared EXACTLY (the set of A762 labels, and any other smoke label, that turn red). Unit group: the tests
// DESIGNED to catch the mutant must all be red (a mutant of one line turns many tests red by design, so the full set is printed as `also red` and not compared; a designated test that stays green
// is a MISMATCH, and so is any red in a mutant declared equivalent). The cost of exactness there was judged higher than its value: what matters is that the intended killer fires.
//
// The mechanism, smoke group. A762 cuts the real text of eight pieces out of the page (six at first; the suffix token set and lastNameOf were added 2026-12-08, see AMENDED below) and runs them in a vm sandbox (fetch, the clock, AbortSignal and captureFieldError stubbed) over the real final
// 401937103 and in-play copies of it: R1-R10 the live reader and its builders, F1-F7 the final-box reader and buildNBAPlayerContext. H1 compares the two copies of the pure helpers (field_utils.js and
// the page). S1-S5 are text pins. The coverage label `A762` turns red when a piece cannot be cut out or a case throws (it does not for a case that merely disagrees).
//   Every mutant of the shared helpers (espnEventIdOf, shapeNBAEspnBox) in the PAGE also turns H1 red, because the page copy no longer equals field_utils.js: H1 is in those declared sets.
//   P51 is EQUIVALENT by design: R1 pins that a timeout is passed and is at most 10 s, not its value.
//   Known not pinned by A762 (the unit tests carry them, see the unit group): a bare `-` in +/-, null reb/ast cells, a one-cell-short row, the digit-string period, officials edge cases.
//   CORRECTED AFTER THE FIRST RUN (kept: outbox/nba-espn-box-mutation-first-run-2026-12-08.{txt,json}; 83 of 84 rows as declared, one mismatch, a declaration error and not a surprise of the page):
//     U01 (teams mapped by position, position 0 = HOME) was declared to turn the unit test "the header names Indiana away and Miami home" red, and that test stayed green. The reason is in the
//     fixture: boxscore.players[0] is the AWAY team (Miami; probe P10), so a mutant that calls position 0 home gives Miami as home, which is exactly what the swapped header asks for, and the test
//     cannot tell the two apart. The test that does catch that variant is the real final (U01's designated set is now REAL, IDS, BOTHHOME). The variant a careless reader of P10 would write is the
//     other one, position 0 = AWAY: it equals the right answer on the real document, so only the tests that change the header or the order catch it (REORD, SWAP, IDS, BOTHHOME). That variant is
//     added as U01b, and as P09b in the smoke group, where it is declared to turn H1 red alone: A762 executes the real order and the real header, on which the variant is correct, so only the
//     unit tests (and H1, which ties the page's copy to the tested one) stand between the page and that mistake. The first run's other 83 rows are unchanged.
//     Also seen, not a defect: a failing shapeNBAEspnBox case leaves the "every designed case ran" test red as well, because the case counter is incremented after its assertion; that is the `also red: 1` on most rows.
//   AMENDED 2026-12-08 for docs/CC-CMD-2026-12-08-nba-suffix-names-last-token.md. Declared BEFORE the re-run, from the mechanism, not from the first output:
//     (a) FOUL3 now names the fixed text, `lastNameOf(p.name)`: the old expression is gone from the page, so the anchor would no longer occur. P37 (a cap of four, not three) still turns A762/R2 red and nothing else:
//         smoke A764's designed foul lists hold at most three entries, so a cap of four prints the same line there. No row mutates the name expression itself; that is the lab harness's work
//         (field-laboratory outbox/nba-suffix-names-mutation-2026-12-08.mjs, 21 rows).
//     (b) A762's sandbox gained the suffix token set and lastNameOf, because the builders it runs call lastNameOf. A764 reuses A762's sandbox text (nbxCode), so a piece that cannot be cut out turns A764's labels red
//         too: P50 now declares A764/N1 to A764/N5 and A764 beside the A762 labels.
//     (c) Every other row is declared unchanged. A764 runs the builders over designed cache entries and fetches nothing, so a mutant of a reader, of the id helpers (P33 to P35 resolve `espn:910` the same way) or of
//         the fixture's stats (C2, C3) cannot move its lines. P26 and P27 read `_id` and `_gameId` in the other order: A764's `game` carries both, equal, so that is A762's to pin (F4, S3) and not A764's.
//   AMENDED 2026-12-09 for the single-flight wrapper on fetchNBALiveBoxscore (client src/legacy/field.js: readNBALiveBoxscore is the old body, fetchNBALiveBoxscore hands every caller the read that is out). Declared BEFORE the re-run, from the mechanism:
//     (a) A762 gained R11 (two callers at once for one event, then a third inside the gate), R12 (the same under a 403, then a call 91 s later) and R13 (two events at once). R11 was red on the unfixed text before the fix was written (1303 passed,
//         1 failed). R12 and R13 were GREEN on the unfixed text: they pin what the fix must not break (a failed read is not remembered, two events are not mixed up), not what it fixes. reset() now clears _nbaLiveBoxscoreInflight too:
//         without that, a mutant that leaves an entry behind turns every later case that asks for the same event red, and the row says nothing about which case catches it.
//     (b) FALSY names the renamed reader (`async function readNBALiveBoxscore(eid) {` and its refusal); P24 is unchanged in effect (R10 only). RF, the set a failed cut turns red, gains R11 to R13.
//     (c) Existing rows whose declared set GAINS a label because a new case reads the thing they break: P03, P04 and P21 to P23 gain R12 (it serves a 403 and counts the recorded error), P05 gains R11 (its third call is inside the gate
//         and must make no request), P20 gains R11 (that call must get the cached box, not null). Nothing else moves: R11 to R13 read `period`, the request count and object identity, so the shaper, the foul rule, the URL and the timeout are not theirs.
//     (d) New rows, all on the wrapper: W1 shares nothing (R11), W2 never clears the entry (R5, R6, R9, R12: the cases that ask twice for one event after a read settled), W3 keeps one slot for every event (R13),
//         W5 renames the map's declaration (every A762 case and the coverage label, because reset() names it), W7 clears an entry only when the cache was filled, so a failed read is remembered (R6, R12).
//         The wrapper has no empty-id branch of its own (a falsy id is keyed as "", "null", "undefined" or "0" and the reader refuses it), so there is no row for one: R10 reaches the reader's refusal (P24).
//     (e) Not mutated, and why: `.finally` against `.then`. The reader never rejects (its body is inside try/catch and nothing before the try can throw), so the two cannot differ on any input the sandbox can produce.
//   AMENDED 2026-12-09 for the retire of the NBA on-court list and the stint figure (relay docs/CC-CMD-2026-10-25-nba-boxscore-path-cdn-403.md, section 6; live probe 48226304243: U1 fails, "L2 five active:true per team: 49 of 50 team-readings").
//   Proof of the retire as a whole: field-laboratory outbox/retire-oncourt-stint-mutation-2026-12-09.mjs (26 rows). Declared BEFORE the re-run, from the mechanism, not from the output:
//     (a) Gone with the code, so their anchors no longer occur once: A.ONC (`oncourt: [],`), A.STINT (`homeStintPM: null,`) and the two "6. STAGED" pointers A.PTR_A and A.PTR_B. Retired ids are not reused:
//         P16, P17, P48 and P49 are dropped; Q1 to Q4 take their place. Q1 puts an on-court key back into the live reader's result (A762/R1 pins the key list; A762/S5 pins the absence of the retired names and of
//         `oncourt` in any case: R1 and S5), Q2 puts a stint key back there (R1 and S5), Q3 puts a stint key back into RAI's result (R14 pins that key list; S5), Q4 removes RAI's one remaining read of the live
//         box score, `if (eidR) await fetchNBALiveBoxscore(eidR);` (R14 reads two requests and both caches; S4 counts the statement once: R14 and S4). P49 has no replacement: its subject, the pointer in the Tier 0 comment, is gone.
//     (b) A762 gained R14 (fetchRosterAdvantage over the in-play document) and three pieces in its sandbox. R14 observes the request count and the URL set, the live-box cache (period, the number of foul-trouble starters,
//         the number of referees), the leaders cache (home name, away name), the key list of RAI's result and the error count. A mutant that moves one of those turns R14 red beside what it turned red before:
//         P01 (the URL), P09 and C3 (home/away mapping: the two leaders swap), P10 and P12 (the length of the foul list at period 2), P13 (the leader is the lowest scorer), P18 (the leaders cache is not filled).
//         Declared unchanged because R14 does not read what they break: P02 to P08, P09b, P11 (period 2), P14 (the leader is still the top scorer), P15 (a period exists), P19 to P47, P51, W1 to W3, W7, C1 and C2 (R14 reads names, not points).
//         RF (the set a failed cut turns red) and so P50 and W5 gain R14 (reset() runs before it); NSN loses A764/N3 (the case was retired with the builder). P45 keeps its id and its set, and is renamed (the Tier 0 comment is gone).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = process.env.OUT || null;
const REPO = process.cwd();
const rd = (p) => fs.readFileSync(path.join(REPO, p), 'utf8');
const SRC = { page: rd('index.html'), utils: rd('field_utils.js'), fixture: rd('docs/adapter-fixtures-espn-nba-summary-ok.json') };
const FIXTURE_REL = 'docs/adapter-fixtures-espn-nba-summary-ok.json';

const L = (...xs) => xs.map((x) => `A762/${x}`);
const RF = L('R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13', 'R14', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7');
const NSN = ['A764/N1', 'A764/N2', 'A764/N4', 'A764/N5', 'A764']; // smoke A764 (the suffix-name block) shares A762's sandbox text; its four case labels (N3 was retired 2026-12-09 with the on-court builder) and its coverage label

// ── anchors (each must occur exactly once in the file it is applied to) ─────────────────────────────────────────────────────────────────────
const A = {
  URL: '`${ESPN_SUMMARY_RELAY}/sports/basketball/nba/summary?event=${eid}`',
  SIGNAL: '    { signal: AbortSignal.timeout(timeoutMs) });',
  OK: '  if (!r.ok) throw new Error(`espn-summary ${r.status}`);\n',
  MSG: 'throw new Error(`espn-summary ${r.status}`)',
  GATE: 'if (_nbaLiveBoxscoreTs[eid] && now - _nbaLiveBoxscoreTs[eid] < NBA_LIVE_BS_TTL) {',
  LT: 'now - _nbaLiveBoxscoreTs[eid] < NBA_LIVE_BS_TTL',
  TTL: 'const NBA_LIVE_BS_TTL = 90 * 1000;',
  STAMP1: '  _nbaLiveBoxscoreTs[eid] = now;\n  try {\n    const box = shapeNBAEspnBox(await fetchNBAEspnSummary(eid, 5000));',
  STAMP2: '    _nbaLiveBoxscoreCache[eid] = result;\n',
  SIDE: '    const side = sideOf[p?.team?.id];',
  GE: 'r.pf >= (period <= 2 ? 3 : 4)',
  PER: '(period <= 2 ? 3 : 4)',
  STARTER: 'rows.filter(r => r.starter && r.pf != null && r.pf >= (period <= 2 ? 3 : 4))',
  SORT: '.sort((x, y) => y.pts - x.pts)',
  SLICE2: 'y.pts - x.pts).slice(0, 2)',
  FT: 'foulTrouble:  box.period == null ? null : [...box.home.foulTrouble, ...box.away.foulTrouble],',
  OFFS: '      officials:    box.officials,',
  PBPSRC: "      pbpSource: pbpData?.source || 'boxscore',",
  WARM: '    if (eidR) await fetchNBALiveBoxscore(eidR);',
  LDR_LIVE: '    _nbaScoreLeaders[eid] = { home: box.home.leader, away: box.away.leader, ts: now };\n    const result = {',
  CATCH_RET: "    captureFieldError('nba:live-boxscore', e, true);\n    return _nbaLiveBoxscoreCache[eid] || null;",
  GATE_RET: '    return _nbaLiveBoxscoreCache[eid] || null;\n  }\n  _nbaLiveBoxscoreTs[eid] = now;',
  CAP_LIVE: "    captureFieldError('nba:live-boxscore', e, true);\n",
  CAP_SILENT: "captureFieldError('nba:live-boxscore', e, true)",
  CAP_NAME: "captureFieldError('nba:live-boxscore'",
  FALSY: 'async function readNBALiveBoxscore(eid) {\n  if (!eid) return null;',
  NOBOX: '    if (!box) return null;\n    _nbaScoreLeaders[eid]',
  FINAL_ORDER: 'const eid = espnEventIdOf(game?._gameId || game?._id);',
  READER_ID: 'const nbaId = espnEventIdOf(game?._gameId || game?._id);',
  CACHECHK: '    if (_nbaBoxscoreCache[eid]?.ts) return; // already fetched this game\n',
  TEAM: "homePlayers: box.home.scorers.map(p => ({ ...p, team: game.home||'' })),",
  LDR_FINAL: "    _nbaScoreLeaders[eid] = { home: box.home.leader, away: box.away.leader, ts: now };\n    if (FIELD_DEBUG) console.debug('[PM-28d]",
  CAP_FINAL: "    captureFieldError('nba:final-boxscore', e, true);\n",
  FINAL_GUARD: '    const eid = espnEventIdOf(game?._gameId || game?._id);\n    if (!eid) return;\n',
  BARE: "const bare = s.startsWith('espn:') ? s.slice(5) : s;",
  DIGITS: 'return /^\\d+$/.test(bare) ? bare : null;',
  NUMS: "if (typeof raw !== 'string' && typeof raw !== 'number') return null;",
  LEADERS: 'const parts = [fmt(leaders.away), fmt(leaders.home)].filter(Boolean);',
  FOUL3: "      .slice(0, 3)\n      .map(p => `${lastNameOf(p.name)} ${p.fouls} fouls",
  BOX3: '      .slice(0,3)\n      .map(fmt).filter(Boolean);',
  AST: 'if (p.ast >= 5) stats.push(`${p.ast}ast`);',
  CDN: 'async function fetchNBAFinalBox(game) {',
  ROUTE: 'async function fetchNBAStandingsViaRelay() {',
  CALLER: "if (_sp28.includes('nba') || _sp28.includes('basketball')) fetchNBAFinalBox(game);",
  SITE_LIVE: 'const id = espnEventIdOf(g._gameId || g._id);',
  SITE_COMPOUND: 'const _nbaId30=espnEventIdOf(g._gameId||g._id);',
  SITE_RAI: 'const eidR = espnEventIdOf(espnGameId);',
  SITE_SNAP: 'const nbaIdS = espnEventIdOf(game._gameId || game._id);',
  SITE_OWL: 'const _nbaId30 = espnEventIdOf(topGame._gameId || topGame._id);',
  CUT: 'function buildNBAPlayerContext(game, eData) {',
  TIMEOUT: 'await fetchNBAEspnSummary(eid, 5000)',
  INFL_DECL: 'const _nbaLiveBoxscoreInflight = {};',
  INFL_IF: '  if (!_nbaLiveBoxscoreInflight[eid]) {\n',
  INFL_FIN: '.finally(() => { delete _nbaLiveBoxscoreInflight[eid]; })',
  INFL_ALL: 'function fetchNBALiveBoxscore(eid) {\n  if (!_nbaLiveBoxscoreInflight[eid]) {\n    _nbaLiveBoxscoreInflight[eid] = readNBALiveBoxscore(eid).finally(() => { delete _nbaLiveBoxscoreInflight[eid]; });\n  }\n  return _nbaLiveBoxscoreInflight[eid];\n}',
  INFL_ONE_SLOT: 'function fetchNBALiveBoxscore(eid) {\n  if (!_nbaLiveBoxscoreInflight.all) {\n    _nbaLiveBoxscoreInflight.all = readNBALiveBoxscore(eid).finally(() => { delete _nbaLiveBoxscoreInflight.all; });\n  }\n  return _nbaLiveBoxscoreInflight.all;\n}',
};
const e = (find, repl, file = 'page') => ({ file, find, repl });

// ── smoke group: declared red sets ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const SMOKE = [
  { id: 'Z0', what: 'control: the source as committed', edits: [], expect: [] },
  { id: 'P01', what: 'the request goes to the wnba route', edits: [e(A.URL, A.URL.replace('/nba/', '/wnba/'))], expect: L('R1', 'R14', 'F1', 'F4', 'F5') },
  { id: 'P02', what: 'no timeout signal is passed', edits: [e(A.SIGNAL, '    {});')], expect: L('R1') },
  { id: 'P03', what: 'a non-2xx answer is no longer an error', edits: [e(A.OK, '')], expect: L('R6', 'R9', 'R12', 'F6') },
  { id: 'P04', what: 'the error message drops the status', edits: [e(A.MSG, "throw new Error('espn-summary')")], expect: L('R6', 'R9', 'R12', 'F6') },
  { id: 'P05', what: 'the 90 s gate removed', edits: [e(A.GATE, 'if (false) {')], expect: L('R5', 'R6', 'R11') },
  { id: 'P06', what: 'the gate compares with <= (exactly 90 s is still gated)', edits: [e(A.LT, 'now - _nbaLiveBoxscoreTs[eid] <= NBA_LIVE_BS_TTL')], expect: L('R5') },
  { id: 'P07', what: 'the gate is 30 s', edits: [e(A.TTL, 'const NBA_LIVE_BS_TTL = 30 * 1000;')], expect: L('R5') },
  { id: 'P08', what: 'the gate is stamped after a success, not before the request', edits: [e(A.STAMP1, '  try {\n    const box = shapeNBAEspnBox(await fetchNBAEspnSummary(eid, 5000));'), e(A.STAMP2, '    _nbaLiveBoxscoreCache[eid] = result;\n    _nbaLiveBoxscoreTs[eid] = now;\n')], expect: L('R6') },
  { id: 'P09', what: 'teams are mapped home/away by position in boxscore.players, not by team id (page copy)', edits: [e(A.SIDE, "    const side = players.indexOf(p) === 0 ? 'home' : 'away';")], expect: L('R2', 'R14', 'F1', 'H1') },
  { id: 'P09b', what: 'teams are mapped by position the way probe P10 reports it (players[0] is away), not by team id (page copy): correct on the real document, so A762 cannot see it', edits: [e(A.SIDE, "    const side = players.indexOf(p) === 0 ? 'away' : 'home';")], expect: L('H1') },
  { id: 'P10', what: 'foul threshold is passed (>), not reached (>=) (page copy)', edits: [e(A.GE, A.GE.replace('>=', '>'))], expect: L('R2', 'R4', 'R14', 'H1') },
  { id: 'P11', what: 'the early threshold runs through period 3 (page copy)', edits: [e(A.PER, '(period <= 3 ? 3 : 4)')], expect: L('R3', 'H1') },
  { id: 'P12', what: 'reserves count toward foul trouble (starter filter dropped, page copy)', edits: [e(A.STARTER, 'rows.filter(r => r.pf != null && r.pf >= (period <= 2 ? 3 : 4))')], expect: L('R2', 'R3', 'R4', 'R14', 'H1') },
  { id: 'P13', what: 'scorers sorted ascending (page copy)', edits: [e(A.SORT, '.sort((x, y) => x.pts - y.pts)')], expect: L('R2', 'R14', 'F1', 'H1') },
  { id: 'P14', what: 'one scorer a side instead of two (page copy)', edits: [e(A.SLICE2, 'y.pts - x.pts).slice(0, 1)')], expect: L('F1', 'H1') },
  { id: 'P15', what: 'no period gives an empty foul list, not null', edits: [e(A.FT, A.FT.replace('? null :', '? [] :'))], expect: L('R1') },
  { id: 'Q1', what: "an on-court list returns to the live reader's result (retired 2026-12-09)", edits: [e(A.OFFS, A.OFFS + '\n      oncourt:      [],')], expect: L('R1', 'S5') },
  { id: 'Q2', what: "a stint figure returns to the live reader's result (retired 2026-12-09)", edits: [e(A.OFFS, A.OFFS + '\n      homeStintPM:  null,')], expect: L('R1', 'S5') },
  { id: 'Q3', what: "a stint figure returns to RAI's result (retired 2026-12-09)", edits: [e(A.PBPSRC, A.PBPSRC + '\n      homeStintNet: null,')], expect: L('R14', 'S5') },
  { id: 'P18', what: 'the live read does not fill the leaders', edits: [e(A.LDR_LIVE, '    const result = {')], expect: L('R2', 'R14') },
  { id: 'P19', what: 'a failed read returns null instead of the earlier reading', edits: [e(A.CATCH_RET, "    captureFieldError('nba:live-boxscore', e, true);\n    return null;")], expect: L('R9') },
  { id: 'P20', what: 'inside the gate the reader returns null instead of the cached reading', edits: [e(A.GATE_RET, '    return null;\n  }\n  _nbaLiveBoxscoreTs[eid] = now;')], expect: L('R5', 'R11') },
  { id: 'P21', what: 'the live reader records no error', edits: [e(A.CAP_LIVE, '')], expect: L('R6', 'R8', 'R9', 'R12') },
  { id: 'P22', what: 'the live error is not silent', edits: [e(A.CAP_SILENT, "captureFieldError('nba:live-boxscore', e, false)")], expect: L('R6', 'R8', 'R9', 'R12') },
  { id: 'P23', what: 'the live error is recorded under another name', edits: [e(A.CAP_NAME, "captureFieldError('nba:live-box'")], expect: L('R6', 'R8', 'R9', 'R12') },
  { id: 'P24', what: 'the live reader no longer refuses an empty id', edits: [e(A.FALSY, 'async function readNBALiveBoxscore(eid) {')], expect: L('R10') },
  { id: 'P25', what: 'an unreadable document is not caught by `if (!box)`: it throws into the catch and is recorded', edits: [e(A.NOBOX, '    _nbaScoreLeaders[eid]')], expect: L('R7') },
  { id: 'P26', what: 'fetchNBAFinalBox reads `_id` before `_gameId`', edits: [e(A.FINAL_ORDER, 'const eid = espnEventIdOf(game?._id || game?._gameId);')], expect: L('F4', 'S3') },
  { id: 'P27', what: 'buildNBAPlayerContext looks the cache up by `_id` only', edits: [e(A.READER_ID, 'const nbaId = espnEventIdOf(game?._id);')], expect: L('F4', 'S3') },
  { id: 'P28', what: 'the final box is read again for a game already cached', edits: [e(A.CACHECHK, '')], expect: L('F2') },
  { id: 'P29', what: 'the cache drops the home team label', edits: [e(A.TEAM, "homePlayers: box.home.scorers.map(p => ({ ...p, team: '' })),")], expect: L('F1') },
  { id: 'P30', what: 'the final read does not fill the leaders', edits: [e(A.LDR_FINAL, "    if (FIELD_DEBUG) console.debug('[PM-28d]")], expect: L('F1') },
  { id: 'P31', what: 'the final reader records no error', edits: [e(A.CAP_FINAL, '')], expect: L('F6', 'F7') },
  { id: 'P32', what: 'the final reader no longer refuses an id that names no event', edits: [e(A.FINAL_GUARD, '    const eid = espnEventIdOf(game?._gameId || game?._id);\n')], expect: L('F3') },
  { id: 'P33', what: 'espnEventIdOf strips any prefix (an "nba:" id resolves; page copy)', edits: [e(A.BARE, "const bare = s.replace(/^[a-z]+:/, '');")], expect: L('F3', 'H1') },
  { id: 'P34', what: 'espnEventIdOf does not require digits (page copy)', edits: [e(A.DIGITS, 'return bare || null;')], expect: L('F3', 'H1') },
  { id: 'P35', what: 'espnEventIdOf rejects a bare number (page copy)', edits: [e(A.NUMS, "if (typeof raw !== 'string') return null;")], expect: L('F5', 'H1') },
  { id: 'P36', what: '[LEADERS] names the home scorer first', edits: [e(A.LEADERS, 'const parts = [fmt(leaders.home), fmt(leaders.away)].filter(Boolean);')], expect: L('R2', 'F1') },
  { id: 'P37', what: '[FOUL TROUBLE] prints four players, not three', edits: [e(A.FOUL3, A.FOUL3.replace('.slice(0, 3)', '.slice(0, 4)'))], expect: L('R2') },
  { id: 'P38', what: '[NBA BOX] prints two players, not three', edits: [e(A.BOX3, '      .slice(0,2)\n      .map(fmt).filter(Boolean);')], expect: L('F1') },
  { id: 'P39', what: '[NBA BOX] shows assists from 4, not 5', edits: [e(A.AST, 'if (p.ast >= 4) stats.push(`${p.ast}ast`);')], expect: L('F1') },
  { id: 'P40', what: 'a CDN reader name comes back into the page', edits: [e(A.CDN, 'function fetchNBAPBP() {}\nasync function fetchNBAFinalBox(game) {')], expect: L('S1') },
  { id: 'P41', what: 'the scoreboard route is named in a second place', edits: [e(A.ROUTE, '/* todaysScoreboard_00.json */\nasync function fetchNBAStandingsViaRelay() {')], expect: L('S2') },
  { id: 'P42', what: 'checkForNewFinals no longer calls fetchNBAFinalBox', edits: [e(A.CALLER, "if (false) fetchNBAFinalBox(game);")], expect: L('S4') },
  { id: 'P43', what: 'the live trigger reads `_id` only', edits: [e(A.SITE_LIVE, 'const id = espnEventIdOf(g._id);')], expect: L('S3') },
  { id: 'P44', what: 'compound PM-30 reads `_id` only', edits: [e(A.SITE_COMPOUND, 'const _nbaId30=espnEventIdOf(g._id);')], expect: L('S3') },
  { id: 'P45', what: "RAI's warm-up read hands the raw game id to the reader", edits: [e(A.SITE_RAI, 'const eidR = espnGameId;')], expect: L('S3') },
  { id: 'P46', what: 'the final snapshot reads `_id` raw', edits: [e(A.SITE_SNAP, 'const nbaIdS = game._id;')], expect: L('S3') },
  { id: 'P47', what: 'Night Owl reads `_id` raw', edits: [e(A.SITE_OWL, 'const _nbaId30 = topGame._id;')], expect: L('S3') },
  { id: 'Q4', what: "RAI no longer reads the live box score: its warm-up read is removed (2026-12-09)", edits: [e(A.WARM, '')], expect: L('R14', 'S4') },
  { id: 'P50', what: 'a piece cannot be cut out of the page (buildNBAPlayerContext renamed)', edits: [e(A.CUT, 'function buildNBAPlayerContextX(game, eData) {')], expect: [...RF, 'A762', ...NSN] },
  { id: 'P51', what: 'EQUIVALENT: the live read times out at 5001 ms, not 5000 (R1 pins "a timeout, at most 10 s", not its value)', edits: [e(A.TIMEOUT, 'await fetchNBAEspnSummary(eid, 5001)')], expect: [] },
  { id: 'W1', what: 'the wrapper shares nothing: every call starts a read of its own', edits: [e(A.INFL_IF, '  if (true) {\n')], expect: L('R11') },
  { id: 'W2', what: 'the entry for a read is never cleared once the read settles', edits: [e(A.INFL_FIN, '')], expect: L('R5', 'R6', 'R9', 'R12') },
  { id: 'W3', what: 'one slot for every event: a read for one event answers a call for another', edits: [e(A.INFL_ALL, A.INFL_ONE_SLOT)], expect: L('R13') },
  { id: 'W5', what: "the map the wrapper keeps its reads in is not declared under that name (reset() and the wrapper both use it)", edits: [e(A.INFL_DECL, 'const _nbaLiveBoxscoreInflightX = {};')], expect: [...RF, 'A762'] },
  { id: 'W7', what: 'an entry is cleared only when the cache was filled: a failed read is remembered and the next call gets its null', edits: [e(A.INFL_FIN, '.finally(() => { if (_nbaLiveBoxscoreCache[eid]) delete _nbaLiveBoxscoreInflight[eid]; })')], expect: L('R6', 'R12') },
  { id: 'C1', what: 'field_utils.js copy of the foul rule drifts from the page copy (> for >=)', edits: [e(A.GE, A.GE.replace('>=', '>'), 'utils')], expect: L('H1') },
  { id: 'C2', what: 'the fixture: Haliburton scored 34, not 33', edits: [{ file: 'fixture', fn: (o) => { const r = o.boxscore.players.find((t) => t.team.abbreviation === 'IND').statistics[0].athletes.find((a) => a.athlete.displayName === 'Tyrese Haliburton'); const i = o.boxscore.players[0].statistics[0].names.indexOf('PTS'); const before = r.stats[i]; r.stats[i] = '34'; return { before, after: r.stats[i] }; } }], expect: L('R2', 'F1') },
  { id: 'C3', what: 'the fixture: the header names Miami home and Indiana away', edits: [{ file: 'fixture', fn: (o) => { const cs = o.header.competitions[0].competitors; const before = cs.map((c) => c.homeAway).join(); for (const c of cs) c.homeAway = c.homeAway === 'home' ? 'away' : 'home'; return { before, after: cs.map((c) => c.homeAway).join() }; } }], expect: L('R2', 'R14', 'F1') },
];

// ── unit group: field_unit.js on a mutated field_utils.js (or fixture). `kill` names the tests designed to catch it, by a substring that must resolve to ONE line of the control run ───────────────
const K = {
  FIX: 'NBA ESPN summary fixture: the file is the one', ID: 'espnEventIdOf: enumerated input',
  REAL: 'shapeNBAEspnBox, real: the final 401937103', P2: 'in play, period 2 (threshold 3)', P3: 'in play, period 3 (threshold 4)',
  P3B: 'period 3 and a starter (Haliburton) on exactly 4 fouls', P2L: 'period 2 and every starter on 2 fouls', PSTR: 'the period arrives as the digit string',
  B0: 'period 0 is not a period', BM1: 'period -1 is not a period', B25: 'period 2.5 is not a period', BX: 'period "x" is not a period', B0S: 'period "0" is not a period', BNULL: 'period null is not a period',
  PM: 'a bare "-" and a blank in two +/- cells', OT: 'an overtime game', SHORT: 'stats array is one cell short', BLANK: 'rebounds cell is blank and his assists cell is "--"',
  NOPTS: 'Miami has nobody with a point', TIE: 'a tie at 33', REORD: 'boxscore.players in the other order', SWAP: 'names Indiana away and Miami home', IDS: 'team ids match neither box team',
  BOTHHOME: 'calls both teams home', NOPF: 'the stat names carry no PF', NOABBR: 'one team has no abbreviation', NOGI: 'no gameInfo', EMPOFF: 'officials is an empty list',
  OFFPART: 'without a displayName', WEIRD: 'unknown state value', ANA: 'athletes is not an array',
};
const U = (what, edits, ...kill) => ({ what, edits, kill: kill.map((k) => K[k]) });
const UNIT = [
  { id: 'Zu', what: 'control: field_unit.js on the source as committed', edits: [], kill: [] },
  { id: 'U01', ...U('teams mapped by position in boxscore.players (position 0 = home), not by team id', [e(A.SIDE, "    const side = players.indexOf(p) === 0 ? 'home' : 'away';", 'utils')], 'REAL', 'IDS', 'BOTHHOME') },
  { id: 'U01b', ...U('teams mapped by position the way probe P10 reports it (position 0 = away), not by team id: right on the real document', [e(A.SIDE, "    const side = players.indexOf(p) === 0 ? 'away' : 'home';", 'utils')], 'REORD', 'SWAP', 'IDS', 'BOTHHOME') },
  { id: 'U02', ...U('foul threshold passed (>), not reached (>=)', [e(A.GE, A.GE.replace('>=', '>'), 'utils')], 'P2', 'P3B') },
  { id: 'U03', ...U('the early threshold runs through period 3', [e(A.PER, '(period <= 3 ? 3 : 4)', 'utils')], 'P3') },
  { id: 'U04', ...U('reserves count toward foul trouble', [e(A.STARTER, 'rows.filter(r => r.pf != null && r.pf >= (period <= 2 ? 3 : 4))', 'utils')], 'P2', 'P3') },
  { id: 'U05', ...U('an unknown period is guessed (foul trouble computed with no period)', [e('const foulTrouble = period == null ? null\n      : rows.filter(', 'const foulTrouble = rows.filter(', 'utils')], 'REAL', 'B0', 'BM1', 'B25', 'BX', 'B0S', 'BNULL') },
  { id: 'U06', ...U('a digit-string period is not read', [e(": (typeof rawPeriod === 'string' && /^[1-9]\\d*$/.test(rawPeriod)) ? parseInt(rawPeriod, 10) : null;", ': null;', 'utils')], 'PSTR') },
  { id: 'U07', ...U('a period of 0 or a negative one is accepted', [e('(Number.isInteger(rawPeriod) && rawPeriod > 0)', '(Number.isInteger(rawPeriod))', 'utils')], 'B0', 'BM1') },
  { id: 'U08', ...U('the digit-string period "0" is accepted', [e('/^[1-9]\\d*$/.test(rawPeriod)', '/^\\d+$/.test(rawPeriod)', 'utils')], 'B0S') },
  { id: 'U09', ...U('a scorer with 0 points is a scorer', [e('rows.filter(r => r.pts != null && r.pts > 0)', 'rows.filter(r => r.pts != null)', 'utils')], 'NOPTS') },
  { id: 'U10', ...U('a blank rebounds or assists cell reads as 0 (an absence collapsed)', [e('reb: whole(a.stats[iReb]), ast: whole(a.stats[iAst]),', 'reb: whole(a.stats[iReb]) ?? 0, ast: whole(a.stats[iAst]) ?? 0,', 'utils')], 'BLANK') },
  { id: 'U11', ...U('a row shorter than the stat names is read', [e(' || a.stats.length !== group.names.length) continue;', ') continue;', 'utils')], 'SHORT') },
  { id: 'U12', ...U('scorers sorted ascending', [e(A.SORT, '.sort((x, y) => x.pts - y.pts)', 'utils')], 'REAL') },
  { id: 'U13', ...U('officials read from fullName', [e("typeof o?.displayName === 'string' && o.displayName", "typeof o?.fullName === 'string' && o.fullName", 'utils'), e('.map(o => ({ name: o.displayName,', '.map(o => ({ name: o.fullName,', 'utils')], 'OFFPART') },
  { id: 'U14', ...U('absent officials read as an empty list', [e(': null;\n  return { state, period, home: sides.home', ': [];\n  return { state, period, home: sides.home', 'utils')], 'NOGI') },
  { id: 'U15', ...U('an official\'s assignment read from position.displayName', [e('o.position?.name === \'string\' ? o.position.name', 'o.position?.displayName === \'string\' ? o.position.displayName', 'utils')], 'OFFPART') },
  { id: 'U16', ...U('an unknown state value is carried', [e("const state = (st === 'pre' || st === 'in' || st === 'post') ? st : null;", 'const state = st ?? null;', 'utils')], 'WEIRD') },
  { id: 'U17', ...U('athletes that is not an array is not refused', [e('|| !Array.isArray(group.athletes)) return null;', ') return null;', 'utils')], 'ANA') },
  { id: 'U18', ...U('a missing PF column is not refused', [e(' || iPf < 0) return null;', ') return null;', 'utils')], 'NOPF') },
  { id: 'U19', ...U('a team with no abbreviation is read', [e(" || typeof abbr !== 'string' || !abbr) return null;", ') return null;', 'utils')], 'NOABBR') },
  { id: 'U20', ...U('the leader carries no tricode', [e('leader: scorers.length ? { ...scorers[0], tricode: abbr } : null', 'leader: scorers.length ? { ...scorers[0] } : null', 'utils')], 'REAL') },
  { id: 'U21', ...U('foul-trouble entries drop isStarter', [e('fouls: r.pf, isStarter: true, period }', 'fouls: r.pf, period }', 'utils')], 'P2') },
  { id: 'E01', ...U('espnEventIdOf strips any prefix (an "nba:" id resolves)', [e(A.BARE, "const bare = s.replace(/^[a-z]+:/, '');", 'utils')], 'ID') },
  { id: 'E02', ...U('espnEventIdOf does not require digits', [e(A.DIGITS, 'return bare || null;', 'utils')], 'ID') },
  { id: 'E03', ...U('espnEventIdOf rejects a bare number', [e(A.NUMS, "if (typeof raw !== 'string') return null;", 'utils')], 'ID') },
  { id: 'E04', ...U('espnEventIdOf strips a repeated prefix', [e(A.BARE, "const bare = s.replace(/^(espn:)+/, '');", 'utils')], 'ID') },
  { id: 'E05', ...U('espnEventIdOf trims its input', [e('const s = String(raw);\n  const bare =', 'const s = String(raw).trim();\n  const bare =', 'utils')], 'ID') },
  { id: 'E06', ...U('espnEventIdOf accepts a negative number', [e(A.DIGITS, 'return /^-?\\d+$/.test(bare) ? bare : null;', 'utils')], 'ID') },
  { id: 'X1', what: 'the fixture: Haliburton scored 34, not 33', edits: [{ file: 'fixture', fn: C2fn }], kill: [K.FIX, K.REAL] },
];
function C2fn(o) {
  const r = o.boxscore.players.find((t) => t.team.abbreviation === 'IND').statistics[0].athletes.find((a) => a.athlete.displayName === 'Tyrese Haliburton');
  const i = o.boxscore.players[0].statistics[0].names.indexOf('PTS');
  const before = r.stats[i]; r.stats[i] = '34';
  return { before, after: r.stats[i] };
}

// ── applying edits, with the anchor discipline ──────────────────────────────────────────────────────────────────────────────────────────────
let anchorsOk = 0, anchorsNeeded = 0;
function apply(m) {
  const text = { page: SRC.page, utils: SRC.utils, fixture: SRC.fixture };
  const where = { page: 'index.html', utils: 'field_utils.js', fixture: FIXTURE_REL };
  for (const ed of m.edits) {
    anchorsNeeded++;
    if (ed.fn) {
      const o = JSON.parse(text.fixture);
      const { before, after } = ed.fn(o);
      if (before === after) { console.error(`ABORT ${m.id}: the fixture edit changed nothing (${before})`); process.exit(3); }
      text.fixture = JSON.stringify(o);
      anchorsOk++;
      continue;
    }
    const src = text[ed.file];
    const n = src.split(ed.find).length - 1;
    if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times in ${where[ed.file]} (must be exactly 1): ${JSON.stringify(ed.find.slice(0, 100))}`); process.exit(3); }
    const next = src.replace(ed.find, () => ed.repl);
    if (next === src) { console.error(`ABORT ${m.id}: the replacement did not change ${where[ed.file]}`); process.exit(3); }
    text[ed.file] = next;
    anchorsOk++;
  }
  return text;
}

// a working directory whose entries link to the repo's, except the overridden files
function linkTree(srcDir, dstDir, over, prefix = '') {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir)) {
    const rel = prefix + name;
    const full = path.join(srcDir, name);
    if (Object.prototype.hasOwnProperty.call(over, rel)) { fs.writeFileSync(path.join(dstDir, name), over[rel]); continue; }
    if (Object.keys(over).some((k) => k.startsWith(rel + '/'))) { linkTree(full, path.join(dstDir, name), over, rel + '/'); continue; }
    fs.symlinkSync(full, path.join(dstDir, name));
  }
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'nba-box-mutants-'));
const runSmoke = (m) => {
  const text = apply(m);
  const over = {};
  if (text.utils !== SRC.utils) over['field_utils.js'] = text.utils;
  if (text.fixture !== SRC.fixture) over[FIXTURE_REL] = text.fixture;
  const dir = path.join(TMP, m.id);
  fs.mkdirSync(dir, { recursive: true });
  const cwd = path.join(dir, 'cwd');
  linkTree(REPO, cwd, over);
  const htmlPath = path.join(dir, 'index.html');
  fs.writeFileSync(htmlPath, text.page);
  const r = spawnSync(process.execPath, [path.join(REPO, 'smoke.js'), htmlPath], { cwd, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024 });
  const out = (r.stdout || '') + (r.stderr || '');
  const res = out.match(/── Results: (\d+) passed, (\d+) failed/);
  const failedIds = [...out.matchAll(/^\s*❌\s+(\S+)/gm)].map((x) => x[1]);
  return { res, failedIds };
};
const rows = [];
for (const m of SMOKE) {
  const { res, failedIds } = runSmoke(m);
  const exp = [...m.expect].sort(), got = [...failedIds].sort();
  const same = JSON.stringify(exp) === JSON.stringify(got);
  const consistent = !!res && Number(res[2]) === failedIds.length;
  rows.push({ group: 'smoke', id: m.id, what: m.what, expected: exp, got, passed: res ? Number(res[1]) : null, failed: res ? Number(res[2]) : null, verdict: same && consistent ? 'AS-DECLARED' : 'MISMATCH' });
}

// unit group
const runUnit = (m) => {
  const text = apply(m);
  const dir = path.join(TMP, m.id);
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'field_unit.js'), path.join(dir, 'field_unit.js'));
  fs.writeFileSync(path.join(dir, 'field_utils.js'), text.utils);
  fs.writeFileSync(path.join(dir, FIXTURE_REL), text.fixture);
  const r = spawnSync(process.execPath, ['field_unit.js'], { cwd: dir, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  const lines = ((r.stdout || '') + '\n' + (r.stderr || '')).split('\n');
  const res = lines.join('\n').match(/── Results: (\d+) passed, (\d+) failed/);
  return { res, red: lines.filter((l) => /^\s*❌/.test(l)), green: lines.filter((l) => /^\s*✅/.test(l)), crashed: r.status !== 0 && !res };
};
const control = runUnit(UNIT[0]);
const resolve = (key) => {
  const hits = [...control.green, ...control.red].filter((l) => l.includes(key));
  if (hits.length !== 1) { console.error(`ABORT: the test key ${JSON.stringify(key)} matches ${hits.length} lines of the control run (must be exactly 1)`); process.exit(3); }
  return hits[0].replace(/^\s*[✅❌]\s*/, '');
};
const unitRows = [];
for (const m of UNIT) {
  const kill = m.kill.map((k) => ({ key: k, name: resolve(k) }));
  const r = m.id === 'Zu' ? control : runUnit(m);
  const redNames = r.red.map((l) => l.replace(/^\s*❌\s*/, ''));
  const hit = (name) => redNames.some((l) => l.startsWith(name));
  const missing = kill.filter((k) => !hit(k.name)).map((k) => k.key);
  const alsoRed = redNames.filter((l) => !kill.some((k) => l.startsWith(k.name))).map((l) => l.slice(0, 90));
  const verdict = r.crashed ? 'MISMATCH' : (m.id === 'Zu' ? (redNames.length === 0 ? 'AS-DECLARED' : 'MISMATCH') : (missing.length === 0 && redNames.length > 0 ? 'AS-DECLARED' : 'MISMATCH'));
  unitRows.push({ group: 'unit', id: m.id, what: m.what, designated: kill.map((k) => k.key), missing, red: redNames.length, alsoRed: alsoRed.length, passed: r.res ? Number(r.res[1]) : null, failed: r.res ? Number(r.res[2]) : null, verdict, crashed: r.crashed });
}
fs.rmSync(TMP, { recursive: true, force: true });

console.log('spec A762 (the NBA box score from ESPN\'s summary) and the espnEventIdOf / shapeNBAEspnBox unit tests');
console.log('\n── smoke group (A762 labels compared exactly) ──');
for (const r of rows) {
  console.log(`${r.id.padEnd(4)} ${r.verdict.padEnd(11)} failed=${String(r.failed).padStart(2)}  ${r.what}`);
  console.log(`      declared: [${r.expected.map((x) => x.replace('A762/', '')).join(', ')}]`);
  console.log(`      observed: [${r.got.map((x) => x.replace('A762/', '')).join(', ')}]`);
}
console.log('\n── unit group (designated tests must be red; the rest is printed, not compared) ──');
for (const r of unitRows) {
  console.log(`${r.id.padEnd(4)} ${r.verdict.padEnd(11)} red=${String(r.red).padStart(2)}  ${r.what}`);
  if (r.id !== 'Zu') console.log(`      designated: [${r.designated.join(', ')}]  missing: [${r.missing.join(', ')}]  also red: ${r.alsoRed}`);
}
const badSmoke = rows.filter((r) => r.verdict !== 'AS-DECLARED'), badUnit = unitRows.filter((r) => r.verdict !== 'AS-DECLARED');
const equiv = rows.filter((r) => r.expected.length === 0 && r.id !== 'Z0').length;
console.log(`\ncoverage: smoke ${rows.length} runs (${rows.length - 1 - equiv} mutants that must turn labels red, ${equiv} equivalent survivor declared, 1 control) + unit ${unitRows.length} runs (${unitRows.length - 1} mutants, 1 control); anchors unique and applied: ${anchorsOk} of ${anchorsNeeded} edits (the controls have none); `
  + `${rows.length - badSmoke.length} of ${rows.length} smoke rows and ${unitRows.length - badUnit.length} of ${unitRows.length} unit rows behaved as declared.`);
console.log('not mutated: teamNick, _gameSport and _multiWordNicks (unchanged code the cases run), lastNameOf and its token set (mutated in field-laboratory outbox/nba-suffix-names-mutation-2026-12-08.mjs), the sandbox stubs in A762, checkForNewFinals and the five id sites outside the two box-score readers (text pins S3/S4 only).');
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ spec: 'A762', smoke: rows, unit: unitRows, anchorsOk, anchorsNeeded }, null, 2));
process.exit(badSmoke.length || badUnit.length ? 1 : 0);
