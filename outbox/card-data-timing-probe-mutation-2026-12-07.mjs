#!/usr/bin/env node
// Mutation proof for scripts/card-data-timing-probe.mjs (Task 10's runner probe, docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md): each edit of the probe must turn exactly
// the checks it should red, and nothing else.
//
//   node outbox/card-data-timing-probe-mutation-2026-12-07.mjs [--json-out <path>] [--parallel N] [--only P01,B02]      (from the repo root)
//
// No network: the controls run against the probe's own local fixture server, and the main-path runs against this harness's. A Chromium is needed (PW_CHROMIUM_EXECUTABLE when
// Playwright's own revision is absent).
//
// Verified: 2026-12-07, method: this script over scratch copies of the probe (node_modules symlinked), conditions: a Claude Code cloud container, Chromium 149 (Playwright 1243).
//
// WHAT IS OBSERVED, per run of a mutated copy, and compared with what was DECLARED for that mutant:
//   self      `--self-test`: the T-ids that printed FAIL, and the exit code
//   controls  `--controls-only`: the controls that printed FAIL, and the exit code
//   main      (main-path mutants and the baseline only) three runs of the whole probe: against a fixture page (2 loads), against a closed port, and against a server that answers the
//             first request and then drops every connection. Named assertions, each of which the unmutated probe passes:
//               A1 exit 0 when every load was observed          A2 the coverage line on stdout        A3 the per-card table of load 1 on stdout
//               A3b the chips-on-no-card and media-section lines of load 1      A3c the new numbers on each load's own line
//               A4a the manifest was written and parses         A4b its schema, loads, controls and coverage      A4c the per-load facts      A4d the probe arguments it records
//               A5 a closed port exits 2 and reads NOT OBSERVED  A6 a failed control stops the run: exit 1 and no load printed (vacuous unless a control is red)
//               A7 one load of two observed exits 2 with a coverage of 1 of 2
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). The mechanism of each group is written above it. A mutant that does not behave as declared is
// reported MISMATCH and investigated (Rule 77), never re-declared to fit. The first run's output is kept beside this file (card-data-timing-probe-mutation-firstrun-2026-12-07.txt).
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { FIXTURES } from '../scripts/card-data-timing-probe.mjs';

const REPO = process.cwd();
const PROBE = 'scripts/card-data-timing-probe.mjs';
const SRC = fs.readFileSync(path.join(REPO, PROBE), 'utf8');
const argv = process.argv.slice(2);
const arg = (name, dflt) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : dflt; };
const OUT = arg('--json-out', null);
const PARALLEL = Number(arg('--parallel', '2'));
const ONLY = arg('--only', null) ? arg('--only', '').split(',') : null;
const SELF_N = 50;
const CONTROLS_N = 10;

const DRAMA_ANCHOR = "dramaLines: document.querySelectorAll('.card-drama-line').length,";
const P01 = ["(typeof v === 'number' && v > 0)", "(typeof v === 'number' && v >= 0)"];
const GATE = "so it does not measure the live page.'); return 1; }";

// Pure functions. Each declared set was read off the self-test's checks (T01..T42, in the order the probe prints them) and the nine controls; the sets name the checks that
// consume the mutated function and fail on its changed value.
//
// SECOND RUN (2026-12-07, after the first). The first run (63 mutants, self-test 38 checks, firstrun files beside this one) ended 62 of 63 as declared. B21 did not: its declared
// outcome was one red control (`with-network`), and the probe instead crashed with `TypeError: Cannot read properties of undefined (reading 'matchedBy')` out of that control's
// own check, which rejected the Promise.all of all nine controls: exit 1, no control line printed (0 ran). Investigated (Rule 77): the check read `j.games[0].matchedBy` of an
// empty join. Fixed by code: `evaluateChecks` in the probe turns a throwing check into one red row naming the exception, and the self-test gained T39 to T42 for it. P23 to P29
// and B30 are the mutants of that fix, declared from the mechanism before this run. B21 keeps its first-run declaration, which is now true. The whole table runs again over the
// fixed probe, so every figure the second run prints is about the code that ships.
// B28 of the first run (a control that expects an error is treated as failed to load) was an edit of the inline line that evaluateChecks replaced; the same mutation now sits at its new
// place as P26, so B28 is retired and its anchor is not in the probe any more (the first run's B28 line is in the first-run file, AS-DECLARED against the code of that run).
//
// THIRD RUN (2026-12-07, after the second). A dry run of the probe on the built page, with the relay's real NBA answer mocked in, found a blind spot: the lazy media grid renders "Watch"
// links with the same `.stream-chip` class, so F13's page-wide count can be met by links that sit on no card, while F05 (cards only) fails. The probe now records the chips on no card, where
// they are, and the media section's place against the viewport (outside, media, layout; facts chipsOutsideCards and mediaCards; outsideLines; self-test rows T43 to T48; the
// chip-outside-card control rebuilt to the real shape). The mutants of that code (P30 to P42, B31 to B42, F01, M04's new declaration, M08, M09, M10 and M11) were declared from the
// mechanism BEFORE the third run, and the whole table runs again over the code that ships, so every figure of record is about it. (M10 and M11 were then retired for G03 and G04: see below.)
// Declared from the mechanism, not from a first run: `with-network`, `with-cards` and `chip-outside-card` are the controls that read the new snapshot fields, and each field's reader is
// named in its mutants below.
// The third run ended 98 of 100 as declared. M10 and M11 (a loadFacts value one too many, declared main [A4c]) did not: eleven assertions went red, not one. Investigated (Rule 77): the
// value is one the controls read, so two controls went red, and a red control stops the whole-probe run before any load (exit 1, no loads printed: A6's own case), which fails every
// assertion that needs a load. The declaration was wrong, not the instrument: I had left the gate out of the mechanism. Re-declaring those two to the eleven would test nothing about
// A4c, so they are retired and replaced by G03 and G04, which are G01's form (the same fault with the gate removed), declared from the mechanism before they ran. The third run's file
// (card-data-timing-probe-mutation-thirdrun-2026-12-07.txt) is kept as it printed, and the whole table runs again as the fourth run, so the figures of record are about one run.
// The fourth run ended 100 of 100 as declared (card-data-timing-probe-mutation-fourthrun-2026-12-07.txt and .json), over the probe as it stood before the next paragraph.
//
// FIFTH RUN (2026-12-07, after the fourth). Before the first live dispatch, origin/main moved: another session landed `data-streams` on every game card (the size of the bundle the page says
// the card was GIVEN) and rewrote F05 and F13 to judge it (46fc3a715, 452165ff1, da266cf2c, 389c2ea44). Two things in this probe were then wrong or silent, found by reading that work and
// not by a run: (1) a chip's text was `textContent`, which includes the tooltip span, so a chip with no name read as named and a real chip printed as its name plus its tooltip (the other
// session measured this on the deployed page and wrote it into collectStreamCards); (2) the manifest could not say what the new tests would see. Fixed by code: a chip's NAME is its first
// direct text node, each card's marker is read as written, and six counts (markerFacts) are the judge's categories. A tenth control (marker-oddities) holds one card of every kind. The mutants
// of that code (B03 and B13 and B33 redefined, B43 to B47, P43 to P55, M09 redefined, M12 to M15, G05) were declared from the mechanism before the fifth run; the whole table runs again.
// Two things came from reading this harness against the new code, before any run. (1) P43's first anchor (`typeof c.dataStreams === 'string'`) occurs twice (markerFacts and cardLines): the harness's own anchor check
// reported ABORT with nothing run, and the anchor now names the whole `const marked = ...` statement. (2) On the live fixture the per-load line's three bundle numbers read 1, 0 and 0, so a line that printed the wrong
// one of the two zeros could not be seen by A3c. The fixture's second card now carries marker '1' (a bundle of 1 that drew no chip), the numbers read 2, 1 and 0, and M13 and M14 mutate the line. M15 swaps
// `chips on no card` and `media cards` in the same line: both are 0 on the live fixture (A4c asserts it), so M15 is a DECLARED SURVIVOR, the first in this harness. Their values are proven by the controls
// (chip-outside-card reads 3 and 2) and by the manifest; the printed pair is a convenience view, and the coverage line counts the survivor so it cannot be read as caught.
const EC_TRY = "try { return c.check(r); } catch (e) { return [[`a check threw: ${String(e)}`, false]]; }";
const EC_EARLY = "if (r.error && !c.expectError) return [[`the fixture loaded (${r.error})`, false]];";
const NON_REFUSED = ['with-cards', 'chips-late', 'no-chips', 'empty-chip', 'chip-outside-card', 'marker-oddities', 'no-cards', 'blocked', 'with-network'];
const MUTANTS = [
  { id: 'P01', what: 'firstSeen counts a zero as seen (v > 0 -> v >= 0)', edits: [P01], declared: { self: ['T01', 'T02', 'T03', 'T06', 'T07', 'T10'], controls: ['blocked', 'chips-late', 'no-cards', 'no-chips'] } },
  { id: 'P02', what: 'patternOf: a chip exactly at the tolerance reads as after the cards (<= -> <)', edits: [['h - c <= LATE_TOLERANCE_MS', 'h - c < LATE_TOLERANCE_MS']], declared: { self: ['T09'], controls: [] } },
  { id: 'P03', what: 'patternOf: the cards-without-chips branch removed', edits: [["  if (h === null) return 'cards-without-chips';\n", '']], declared: { self: ['T07'], controls: ['no-chips'] } },
  { id: 'P04', what: "classifyUrl: any path starting /v2/games is the v2 games route", edits: [["relay && p === '/v2/games'", "relay && p.startsWith('/v2/games')"]], declared: { self: ['T12'], controls: [] } },
  { id: 'P05', what: 'classifyUrl: the scoreboard path test cannot match', edits: [["p.includes('/scoreboard')", "p.includes('/scoreboardx')"]], declared: { self: ['T13'], controls: ['with-network'] } },
  { id: 'P06', what: 'the broadcast key pattern loses "stream"', edits: [['/broadcast|network|tv|stream/i', '/broadcast|network|tv/i']], declared: { self: ['T17', 'T18', 'T20', 'T31', 'T33', 'T35'], controls: ['with-network'] } },
  { id: 'P07', what: 'isPresent: an empty array is present', edits: [['if (Array.isArray(v)) return v.length > 0;', 'if (Array.isArray(v)) return true;']], declared: { self: ['T15', 'T18'], controls: ['with-network'] } },
  { id: 'P08', what: 'summarizeV2Games: a body without games reads as zero games', edits: [['Array.isArray(json && json.games) ? json.games : null;', 'Array.isArray(json && json.games) ? json.games : [];']], declared: { self: ['T19'], controls: [] } },
  { id: 'P09', what: 'relayGameRows: the event id is dropped', edits: [['eventId: g.espnEventId != null ? String(g.espnEventId) : null,', 'eventId: null,']], declared: { self: ['T20', 'T25'], controls: [] } },
  { id: 'P10', what: 'join: the blank-name guard removed', edits: [["if (idx < 0 && norm(r.home) !== '' && norm(r.away) !== '') {", 'if (idx < 0) {']], declared: { self: ['T28'], controls: [] } },
  { id: 'P11', what: 'join: the away name is ignored', edits: [['norm(c.home) === norm(r.home) && norm(c.away) === norm(r.away)', 'norm(c.home) === norm(r.home) && true']], declared: { self: ['T27'], controls: [] } },
  { id: 'P12', what: 'join: id matching removed', edits: [['let idx = ids.length ? cards.findIndex((c) => ids.includes(c.gameid)) : -1;', 'let idx = -1;']], declared: { self: ['T24', 'T25'], controls: ['with-network'] } },
  { id: 'P13', what: 'joinSummary: every relay game counts as carrying a broadcast', edits: [['const withRelay = joined.filter((j) => j.relayLabels.length > 0);', 'const withRelay = joined.filter((j) => j.relayLabels.length >= 0);']], declared: { self: ['T31', 'T33'], controls: ['with-network'] } },
  { id: 'P14', what: 'loadFacts: chip cards without a relay game counts the matched ones', edits: [['c.chips.length > 0 && !matched.has(i)', 'c.chips.length > 0 && matched.has(i)']], declared: { self: ['T33'], controls: ['with-network'] } },
  { id: 'P15', what: 'coverageLine counts every load as observed', edits: [['const observed = loads.filter(isObserved);', 'const observed = loads;']], declared: { self: ['T37'], controls: ['refused'] } },
  { id: 'P16', what: 'isObserved ignores a recorded error', edits: [['(l) => !l.error && !!l.timeline && l.timeline.samples > 0', '(l) => !!l.timeline && l.timeline.samples > 0']], declared: { self: ['T36', 'T37'], controls: [] } },
  { id: 'P17', what: 'cardLines prints a blank chip as nothing', edits: [["x.text ? x.text : '(blank)'", "x.text ? x.text : ''"]], declared: { self: ['T35'], controls: [] } },
  { id: 'P18', what: 'summarizeTimeline keeps the fastest answer instead of the slowest', edits: [['maxEvalMs: Math.max(0,', 'maxEvalMs: Math.min(0,']], declared: { self: ['T04'], controls: ['blocked'] } },
  { id: 'P19', what: 'summarizeEspnScoreboard: an empty names list counts as a broadcast', edits: [['Array.isArray(b.names) && b.names.length > 0', 'Array.isArray(b.names)']], declared: { self: ['T21'], controls: [] } },
  { id: 'P20', what: 'relayGameRows reads the abbreviation instead of the team name', edits: [['g[side] && g[side].name', 'g[side] && g[side].abbr']], declared: { self: ['T20', 'T23', 'T31', 'T32', 'T33', 'T35'], controls: ['with-network'] } },
  { id: 'P21', what: 'norm no longer lower-cases', edits: [["String(s || '').trim().toLowerCase()", "String(s || '').trim()"]], declared: { self: ['T23', 'T31', 'T33', 'T35'], controls: [] } },
  { id: 'P22', what: 'labelsOf does not read `label`', edits: [['x.label ?? x.name ?? x.network ?? null', 'x.name ?? x.network ?? null']], declared: { self: ['T20', 'T31', 'T33', 'T35'], controls: ['with-network'] } },
  // evaluateChecks (added after the first run, see above). T39 a throw is one red row naming the exception; T40 a load that failed is one red row and its check does not run; T41 a control
  // that expects the error still runs its check; T42 a loaded fixture returns the check's own rows. No control throws or fails to load in the unmutated probe, so the controls stay green
  // under a mutant of the catch alone, and under a mutant of the early return only where a control's check depends on it (`refused` expects the error; the other eight do not).
  { id: 'P23', what: 'a check that throws is recorded as a passing row', edits: [[EC_TRY, EC_TRY.replace('false]]; }', 'true]]; }')]], declared: { self: ['T39'], controls: [] } },
  { id: 'P24', what: 'a check that throws is recorded without the exception text', edits: [[EC_TRY, EC_TRY.replace('${String(e)}', '')]], declared: { self: ['T39'], controls: [] } },
  { id: 'P25', what: 'a check that throws is not caught', edits: [[EC_TRY, 'return c.check(r);']], declared: { self: ['T39'], controls: [] } },
  { id: 'P26', what: 'a control that expects the error no longer runs its check', edits: [[EC_EARLY, EC_EARLY.replace('r.error && !c.expectError', 'r.error')]], declared: { self: ['T41'], controls: ['refused'] } },
  { id: 'P27', what: 'every load reads as a fixture that did not load', edits: [[EC_EARLY, EC_EARLY.replace('r.error && !c.expectError', '!c.expectError')]], declared: { self: ['T39', 'T42'], controls: NON_REFUSED } },
  { id: 'P28', what: 'the fixture-did-not-load row drops the error text', edits: [[EC_EARLY, EC_EARLY.replace('(${r.error})', '()')]], declared: { self: ['T40'], controls: [] } },
  { id: 'P29', what: 'a fixture that did not load still runs its check', edits: [[EC_EARLY, '']], declared: { self: ['T40'], controls: [] } },

  // The chips on no card (third run). T34 no snapshot -> null; T43 the snapshot's numbers, and a measured zero stays 0; T44 where and texts, and the media line; T45 a count above the list;
  // T46 nothing outside and no media section; T47 a blank chip, and no lines without a snapshot; T48 at most five distinct texts. No control calls outsideLines, so `controls` is empty for the
  // pure ones; a loadFacts mutant that changes a value the controls read (P33) is declared on them too.
  { id: 'P30', what: 'loadFacts: chips on no card reads 0 when there is no snapshot', edits: [['chipsOutsideCards: r.outside ? r.outside.count : null,', 'chipsOutsideCards: r.outside ? r.outside.count : 0,']], declared: { self: ['T34'], controls: [] } },
  { id: 'P31', what: 'loadFacts: chips on no card reads the listed chips, not the count', edits: [['chipsOutsideCards: r.outside ? r.outside.count : null,', 'chipsOutsideCards: r.outside ? r.outside.sample.length : null,']], declared: { self: ['T43'], controls: [] } },
  { id: 'P32', what: 'loadFacts: media cards reads 0 when there is no snapshot', edits: [['mediaCards: r.media ? r.media.cards : null,', 'mediaCards: r.media ? r.media.cards : 0,']], declared: { self: ['T34'], controls: [] } },
  { id: 'P33', what: "loadFacts: media cards reads the section's top", edits: [['mediaCards: r.media ? r.media.cards : null,', 'mediaCards: r.media ? r.media.top : null,']], declared: { self: ['T43'], controls: ['chip-outside-card', 'with-network'] } },
  { id: 'P34', what: 'outsideLines counts each chip twice per place', edits: [['where[k] = (where[k] || 0) + 1;', 'where[k] = (where[k] || 0) + 2;']], declared: { self: ['T44', 'T45', 'T47', 'T48'], controls: [] } },
  { id: 'P35', what: 'outsideLines: a chip with no ancestor id has an empty place', edits: [["c.where === null ? '(no id)'", "c.where === null ? ''"]], declared: { self: ['T44', 'T47'], controls: [] } },
  { id: 'P36', what: 'outsideLines: the note that the list is shorter than the count is never added', edits: [["const listed = outside.count > outside.sample.length ? ` (first ${outside.sample.length} listed)` : '';", "const listed = '';"]], declared: { self: ['T45'], controls: [] } },
  { id: 'P37', what: 'outsideLines: a blank chip text is not labelled', edits: [["c.text || '(blank)'", 'c.text']], declared: { self: ['T47'], controls: [] } },
  { id: 'P38', what: 'outsideLines: the guard for a load without a snapshot removed', edits: [['  if (!outside || !media || !layout) return [];\n', '']], declared: { self: ['T47'], controls: [] } },
  { id: 'P39', what: 'outsideLines: the media section always reads as present', edits: [['${media.present ? `present,', '${true ? `present,']], declared: { self: ['T46'], controls: [] } },
  { id: 'P40', what: 'outsideLines: the texts are not de-duplicated', edits: [["[...new Set(outside.sample.map((c) => c.text || '(blank)'))].slice(0, 5)", "outside.sample.map((c) => c.text || '(blank)').slice(0, 5)"]], declared: { self: ['T44', 'T45'], controls: [] } },
  { id: 'P41', what: "outsideLines: the line prints the listed chips as the page's count", edits: [['`chips on no card: ${outside.count}${listed}', '`chips on no card: ${outside.sample.length}${listed}']], declared: { self: ['T45'], controls: [] } },
  { id: 'P42', what: 'outsideLines: the cap of five texts is fifty', edits: [["c.text || '(blank)'))].slice(0, 5);", "c.text || '(blank)'))].slice(0, 50);"]], declared: { self: ['T48'], controls: [] } },

  // markerFacts and the card line (fifth run). T49 the designed set (one card of every kind, plus '', 'x1' and '007'); T50 no cards, and a card whose marker property is absent; T34 the no-snapshot
  // facts line; T35 the card lines. The controls read the counts in two places: marker-oddities (six cards, six counts) and with-network (one card given a bundle, one given none).
  { id: 'P43', what: 'markerFacts: a card without the marker property reads as marked (the test is !== null)', edits: [["const marked = cards.filter((c) => typeof c.dataStreams === 'string');", 'const marked = cards.filter((c) => c.dataStreams !== null);']], declared: { self: ['T50'], controls: [] } },
  { id: 'P44', what: 'markerFacts: the count test is not anchored (a marker with a digit in it is a count)', edits: [['export const STREAM_MARK = /^\\d+$/;', 'export const STREAM_MARK = /\\d+/;']], declared: { self: ['T49'], controls: [] } },
  { id: 'P45', what: 'markerFacts: an empty marker is a count', edits: [['export const STREAM_MARK = /^\\d+$/;', 'export const STREAM_MARK = /^\\d*$/;']], declared: { self: ['T49'], controls: [] } },
  { id: 'P46', what: 'markerFacts: a card marked 0 is given a bundle', edits: [['Number(c.dataStreams) > 0', 'Number(c.dataStreams) >= 0']], declared: { self: ['T49'], controls: ['marker-oddities', 'with-network'] } },
  { id: 'P47', what: 'markerFacts: every card marked 0 is a liar, whether or not it drew a chip', edits: [['Number(c.dataStreams) === 0 && c.chips.length > 0', 'Number(c.dataStreams) === 0 && c.chips.length >= 0']], declared: { self: ['T49'], controls: ['with-network'] } },
  { id: 'P48', what: 'markerFacts: given a bundle and no chip means exactly one chip', edits: [['given.filter((c) => c.chips.length === 0)', 'given.filter((c) => c.chips.length === 1)']], declared: { self: ['T49'], controls: ['marker-oddities', 'with-network'] } },
  { id: 'P49', what: 'markerFacts: given a bundle and no named chip counts only the cards with no chip at all', edits: [['given.filter((c) => !c.chips.some((x) => x.named))', 'given.filter((c) => !c.chips.length)']], declared: { self: ['T49'], controls: ['marker-oddities'] } },
  { id: 'P50', what: 'markerFacts: every marker is not a count', edits: [['cardsMarkerNotCount: marked.length - counted.length,', 'cardsMarkerNotCount: marked.length,']], declared: { self: ['T49'], controls: ['marker-oddities', 'with-network'] } },
  { id: 'P51', what: 'markerFacts: a marker that is not a count is also without a marker', edits: [['cardsWithoutMarker: cards.length - marked.length,', 'cardsWithoutMarker: cards.length - counted.length,']], declared: { self: ['T49'], controls: ['marker-oddities'] } },
  { id: 'P52', what: 'loadFacts: the six marker counts are not part of the facts', edits: [['    ...markerFacts(cards),\n', '']], declared: { self: ['T34'], controls: ['marker-oddities', 'with-network'] } },
  { id: 'P53', what: 'cardLines: the bundle size is not printed', edits: [["| bundle ${typeof c.dataStreams === 'string' ? c.dataStreams : '-'} ", '']], declared: { self: ['T35'], controls: [] } },
  { id: 'P55', what: 'markerFacts: any card with a count and a chip is marked zero with a chip (the zero test dropped)', edits: [['Number(c.dataStreams) === 0 && c.chips.length > 0', 'c.chips.length > 0']], declared: { self: ['T49'], controls: ['marker-oddities', 'with-network'] } },
  { id: 'P54', what: 'cardLines: a card with no marker prints 0', edits: [["typeof c.dataStreams === 'string' ? c.dataStreams : '-'", "typeof c.dataStreams === 'string' ? c.dataStreams : '0'"]], declared: { self: ['T35'], controls: [] } },

  // The page side of the instrument. The self-test never executes it, so `self` is empty for every mutant here; each control that reads the changed value is declared.
  { id: 'B01', what: 'the chip count looks for a class that does not exist', edits: [["chips: document.querySelectorAll('.stream-chip').length,", "chips: document.querySelectorAll('.stream-chipx').length,"]], declared: { self: [], controls: ['chip-outside-card', 'chips-late', 'empty-chip', 'with-cards'] } },
  { id: 'B02', what: 'the named-chip count is no longer scoped to cards', edits: [["Array.from(document.querySelectorAll('.game-card .stream-chip'))", "Array.from(document.querySelectorAll('.stream-chip'))"]], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B03', what: 'the named-chip count reads the whole text, tooltip included (a chip with no name counts as named)', edits: [[".filter((el) => Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim() !== ''))", '.filter((el) => el.textContent.trim().length > 0)']], declared: { self: [], controls: ['empty-chip'] } },
  { id: 'B04', what: 'the drama line count looks for a class that does not exist', edits: [[DRAMA_ANCHOR, "dramaLines: document.querySelectorAll('.card-drama-linex').length,"]], declared: { self: [], controls: ['chips-late', 'with-cards'] } },
  { id: 'B05', what: 'the venue line count looks for a class that does not exist', edits: [["venueLines: document.querySelectorAll('.venue-line').length,", "venueLines: document.querySelectorAll('.venue-linex').length,"]], declared: { self: [], controls: ['chips-late', 'with-cards'] } },
  { id: 'B06', what: 'ready is always true', edits: [['ready: !!window._fieldDataReady,', 'ready: true,']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B07', what: 'ready is never true', edits: [['ready: !!window._fieldDataReady,', 'ready: false,']], declared: { self: [], controls: ['no-cards', 'with-cards'] } },
  { id: 'B08', what: 'the recorded page error names are not read', edits: [['fieldErrors: (window._fieldErrors || []).map((e) => e && e.fn).filter(Boolean),', 'fieldErrors: [],']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B09', what: 'the page circadian state is not read', edits: [['circadian: document.documentElement.dataset.circadian || null,', 'circadian: null,']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B10', what: "a card's circadian state is not read", edits: [['circadian: el.dataset.circadian || null,', 'circadian: null,']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B11', what: "a card's venue line is never flagged", edits: [["venueLine: !!el.querySelector('.venue-line'),", 'venueLine: false,']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B12', what: "a card's drama line is never flagged", edits: [["dramaLine: !!el.querySelector('.card-drama-line'),", 'dramaLine: false,']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B13', what: "a chip's name is read from the whole text, tooltip included", edits: [["const name = t ? t.textContent.trim().slice(0, 40) : '';", 'const name = c.textContent.trim().slice(0, 40);']], declared: { self: [], controls: ['empty-chip', 'marker-oddities', 'with-cards'] } },
  { id: 'B14', what: "a card's id is not read", edits: [['gameid: el.dataset.gameid || null,', 'gameid: null,']], declared: { self: [], controls: ['with-cards', 'with-network'] } },
  { id: 'B15', what: "a card's home team is not read", edits: [['home: el.dataset.home || null,', 'home: null,']], declared: { self: [], controls: ['with-cards', 'with-network'] } },
  { id: 'B16', what: 'the sampler does not wait between samples', edits: [['      await sleep(intervalMs);\n', '']], declared: { self: [], controls: ['no-cards'] } },
  { id: 'B17', what: 'a sample is stamped when it was asked for, not when the page answered', edits: [['samples.push({ t: Date.now() - t0, evalMs: Date.now() - asked, ...counts });', 'samples.push({ t: asked - t0, evalMs: Date.now() - asked, ...counts });']], declared: { self: [], controls: ['blocked'] } },
  { id: 'B18', what: "a sample's latency is not kept", edits: [['evalMs: Date.now() - asked,', 'evalMs: 0,']], declared: { self: [], controls: ['blocked'] } },
  { id: 'B19', what: 'only 5xx responses are listed as non-2xx', edits: [["if (status >= 400 && c.kind !== 'other' && net.nonOk.length < 40)", "if (status >= 500 && c.kind !== 'other' && net.nonOk.length < 40)"]], declared: { self: [], controls: ['with-network'] } },
  { id: 'B20', what: 'non-2xx responses from other hosts are listed too', edits: [["if (status >= 400 && c.kind !== 'other' && net.nonOk.length < 40)", 'if (status >= 400 && net.nonOk.length < 40)']], declared: { self: [], controls: ['with-network'] } },
  { id: 'B21', what: 'a /v2/games body is not kept for the join', edits: [['bodies.push(json); }', '}']], declared: { self: [], controls: ['with-network'] } },
  { id: 'B22', what: 'a relay or ESPN path is counted twice', edits: [['net.paths[pk] = (net.paths[pk] || 0) + 1;', 'net.paths[pk] = (net.paths[pk] || 0) + 2;']], declared: { self: [], controls: ['with-network'] } },
  { id: 'B23', what: 'a response is counted twice by kind and status', edits: [['net.counts[ck] = (net.counts[ck] || 0) + 1;', 'net.counts[ck] = (net.counts[ck] || 0) + 2;']], declared: { self: [], controls: ['with-network'] } },
  { id: 'B24', what: 'ESPN paths other than the scoreboard are not counted', edits: [["if (c.kind === 'relay-other' || c.kind === 'espn-other') {", "if (c.kind === 'relay-other') {"]], declared: { self: [], controls: ['with-network'] } },
  { id: 'B25', what: 'a failed request is not recorded', edits: [['net.failed.push(', 'void (']], declared: { self: [], controls: ['with-network'] } },
  { id: 'B26', what: 'an uncaught page error is not recorded', edits: [['pageErrors.push(String(e && e.message).slice(0, 160))', 'void 0']], declared: { self: [], controls: ['with-cards'] } },
  { id: 'B27', what: 'a failed navigation is not recorded', edits: [["error = String(e && e.message).split('\\n')[0].slice(0, 200);", 'error = null;']], declared: { self: [], controls: ['refused'] } },
  { id: 'B29', what: 'the Desktop Chrome device is not applied', edits: [["const ctx = await browser.newContext({ ...devices['Desktop Chrome'] });", 'const ctx = await browser.newContext({});']], declared: { self: [], controls: ['with-cards'] } },
  // The wiring of evaluateChecks, which only a throwing check can show: B21's edit makes `with-network`'s check throw, and with the controls calling each check directly that throw is the
  // first run's crash again (the Promise.all rejects, no control line is printed, exit 1), where B21 alone reads as one red control.
  { id: 'B30', what: 'B21 plus: the controls call each check directly, outside evaluateChecks', edits: [['bodies.push(json); }', '}'], ['const checks = evaluateChecks(c, r);', 'const checks = c.check(r);']], declared: { self: [], controls: [], controlsRan: 0, controlsExit: 1 } },

  // The chips on no card, read in the page (third run). Each is read by chip-outside-card, which builds the real shape (two media chips in #media-grid, 3000 px down, and a stray chip with an
  // id of its own); with-cards holds the case with a chip ON a card and none outside; with-network reads the facts.
  { id: 'B31', what: "the chips on no card: the filter is inverted (it lists the chips ON a card)", edits: [[".filter((c) => !c.closest('.game-card'));", ".filter((c) => c.closest('.game-card'));"]], declared: { self: [], controls: ['chip-outside-card', 'with-cards', 'with-network'] } },
  { id: 'B32', what: "a chip's place is never read", edits: [['where: a ? a.id.slice(0, 40) : null,', 'where: null,']], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B33', what: "an outside chip's text is not read", edits: [["text: t ? t.textContent.trim().slice(0, 40) : '' }; }) };", "text: '' }; }) };"]], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B34', what: "the media section's top is not read", edits: [['top: s ? Math.round(s.getBoundingClientRect().top) : null,', 'top: null,']], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B35', what: 'the media cards are counted by a class that does not exist', edits: [["'#media-grid .media-card'", "'#media-grid .media-cardx'"]], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B36', what: 'the media section always reads as absent', edits: [['present: !!s,', 'present: false,']], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B37', what: 'the viewport and page heights are not read', edits: [['layout: { innerHeight: window.innerHeight, scrollHeight: document.documentElement.scrollHeight },', 'layout: { innerHeight: 0, scrollHeight: 0 },']], declared: { self: [], controls: ['chip-outside-card', 'with-cards'] } },
  { id: 'B38', what: 'only the first outside chip is listed', edits: [['all.slice(0, 20)', 'all.slice(0, 1)']], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'B39', what: "a load's outside chips are not carried out of the snapshot", edits: [['outside: snap ? snap.outside : null,', 'outside: null,']], declared: { self: [], controls: ['chip-outside-card', 'with-cards', 'with-network'] } },
  { id: 'B40', what: "a load's media section is not carried out of the snapshot", edits: [['media: snap ? snap.media : null,', 'media: null,']], declared: { self: [], controls: ['chip-outside-card', 'with-cards', 'with-network'] } },
  { id: 'B41', what: "a load's layout is not carried out of the snapshot", edits: [['layout: snap ? snap.layout : null,', 'layout: null,']], declared: { self: [], controls: ['chip-outside-card', 'with-cards'] } },
  { id: 'B42', what: "a chip's own id is read as its place (the walk starts at the chip, not its parent)", edits: [["c.parentElement.closest('[id]')", "c.closest('[id]')"]], declared: { self: [], controls: ['chip-outside-card'] } },
  // The marker and the chip's name (fifth run). Declared from the controls' reads: with-cards and chip-outside-card read the markers of their cards, marker-oddities reads every marker and the six
  // counts and each chip's name, with-network reads the counts through the whole facts line, empty-chip reads a chip's name and the named-chip count.
  { id: 'B43', what: "a card's data-streams marker is not read", edits: [["dataStreams: el.getAttribute('data-streams'),", 'dataStreams: null,']], declared: { self: [], controls: ['chip-outside-card', 'marker-oddities', 'with-cards', 'with-network'] } },
  { id: 'B44', what: "a card's marker is turned into a number (an absent one reads 0, a word reads NaN)", edits: [["dataStreams: el.getAttribute('data-streams'),", "dataStreams: String(Number(el.getAttribute('data-streams'))),"]], declared: { self: [], controls: ['marker-oddities'] } },
  { id: 'B45', what: "a chip's name is dropped from its row (the row keeps the flag)", edits: [['text: name, named: name !== \'\' }; }),', "text: '', named: name !== '' }; }),"]], declared: { self: [], controls: ['marker-oddities', 'with-cards'] } },
  { id: 'B46', what: 'every chip reads as named', edits: [['text: name, named: name !== \'\' }; }),', 'text: name, named: true }; }),']], declared: { self: [], controls: ['empty-chip', 'marker-oddities'] } },
  { id: 'B47', what: "an outside chip's text is read from the whole text, tooltip included", edits: [["text: t ? t.textContent.trim().slice(0, 40) : '' }; }) };", 'text: c.textContent.trim().slice(0, 40) }; }) };']], declared: { self: [], controls: ['chip-outside-card'] } },
  { id: 'F01', what: "the chip-outside-card fixture loses its 3000 px spacer (its layout assertions must bite)", edits: [["sp.style.height = '3000px';", "sp.style.height = '0px';"]], declared: { self: [], controls: ['chip-outside-card'] } },

  // Constants the controls pin. K01 leaves the self-test green because T09 and T10 are written from the constant.
  { id: 'K01', what: 'LATE_TOLERANCE_MS 500 -> 5000', edits: [['export const LATE_TOLERANCE_MS = 500;', 'export const LATE_TOLERANCE_MS = 5000;']], declared: { self: [], controls: ['chips-late'] } },
  { id: 'K02', what: 'LATE_TOLERANCE_MS 500 -> 0', edits: [['export const LATE_TOLERANCE_MS = 500;', 'export const LATE_TOLERANCE_MS = 0;']], declared: { self: ['T08'], controls: [] } },
  { id: 'K03', what: 'INTERVAL_MS 250 -> 2500', edits: [['export const INTERVAL_MS = 250;', 'export const INTERVAL_MS = 2500;']], declared: { self: [], controls: ['blocked', 'chips-late', 'no-cards', 'with-cards'] } },

  // The path a live run takes, which no control executes.
  { id: 'M01', what: 'the exit code is always 0', edits: [['return loads.every(isObserved) ? 0 : 2;', 'return 0;']], main: true, declared: { self: [], controls: [], main: ['A5', 'A7'] } },
  { id: 'M02', what: 'the per-load facts are left out of the manifest', edits: [['loads.push({ n: i, facts: loadFacts(r), ...r });', 'loads.push({ n: i, ...r });']], main: true, declared: { self: [], controls: [], main: ['A4c'] } },
  { id: 'M03', what: 'the manifest is not written', edits: [["fs.writeFileSync(opt.jsonOut, JSON.stringify(manifest, null, 1) + '\\n');", 'void manifest;']], main: true, declared: { self: [], controls: [], main: ['A4a', 'A4b', 'A4c', 'A4d'] } },
  { id: 'M04', what: 'the per-card table is never printed', edits: [['if (i === 1 && isObserved(r)) {', 'if (i === 99 && isObserved(r)) {']], main: true, declared: { self: [], controls: [], main: ['A3', 'A3b'] } },
  { id: 'M05', what: 'the coverage line is computed over no loads', edits: [['const line = coverageLine(loads, opt.loads);', 'const line = coverageLine([], opt.loads);']], main: true, declared: { self: [], controls: [], main: ['A2', 'A4b', 'A7'] } },
  { id: 'M06', what: 'the manifest records the default window, not the one used', edits: [['loads: opt.loads, windowMs: opt.windowMs, intervalMs: INTERVAL_MS, lateToleranceMs', 'loads: opt.loads, windowMs: WINDOW_MS, intervalMs: INTERVAL_MS, lateToleranceMs']], main: true, declared: { self: [], controls: [], main: ['A4d'] } },
  { id: 'M07', what: 'the exit code is 0 when any load was observed', edits: [['return loads.every(isObserved) ? 0 : 2;', 'return loads.some(isObserved) ? 0 : 2;']], main: true, declared: { self: [], controls: [], main: ['A7'] } },
  { id: 'M08', what: 'the chips-on-no-card and media-section lines are never printed', edits: [["        for (const l of outsideLines(r.outside, r.media, r.layout)) console.log(`  ${l}`);\n", '']], main: true, declared: { self: [], controls: [], main: ['A3b'] } },
  { id: 'M09', what: "each load's own line does not carry the two new numbers", edits: [[' | chips on no card ${k.chipsOutsideCards}, media cards ${k.mediaCards} | given a bundle', ' | given a bundle']], main: true, declared: { self: [], controls: [], main: ['A3c'] } },
  { id: 'M12', what: "each load's own line does not carry the bundle counts", edits: [[' | given a bundle ${k.cardsGivenBundle}, of those no chip ${k.bundleCardsWithoutChip}, no marker ${k.cardsWithoutMarker} | relay: ', ' | relay: ']], main: true, declared: { self: [], controls: [], main: ['A3c'] } },

  // The numbers on a load's own line (fifth run). The live fixture's three bundle numbers read 2, 1 and 0 (the second card is a bundle of 1 that drew no chip), so a line that prints the wrong one of them shows.
  { id: 'M13', what: "each load's own line swaps `no chip` and `no marker` (1 and 0 on the live fixture)", edits: [['of those no chip ${k.bundleCardsWithoutChip}, no marker ${k.cardsWithoutMarker}', 'of those no chip ${k.cardsWithoutMarker}, no marker ${k.bundleCardsWithoutChip}']], main: true, declared: { self: [], controls: [], main: ['A3c'] } },
  { id: 'M14', what: "each load's own line prints the no-chip number where the bundle number belongs (1 for 2 on the live fixture)", edits: [['given a bundle ${k.cardsGivenBundle}', 'given a bundle ${k.bundleCardsWithoutChip}']], main: true, declared: { self: [], controls: [], main: ['A3c'] } },
  // A DECLARED SURVIVOR. `chips on no card` and `media cards` are both 0 on the live fixture (A4c asserts the facts), so swapping them in the printed line cannot turn any assertion red. Their values are proven by the
  // controls (chip-outside-card reads 3 and 2) and by the manifest; this mutant exists so the limit is on the record and in the coverage line, not so that it is caught.
  { id: 'M15', what: "each load's own line swaps `chips on no card` and `media cards` (both 0 on the live fixture)", survivor: true, edits: [['chips on no card ${k.chipsOutsideCards}, media cards ${k.mediaCards}', 'chips on no card ${k.mediaCards}, media cards ${k.chipsOutsideCards}']], main: true, declared: { self: [], controls: [], main: [] } },
  // The two exit codes the other observations lean on. Each is paired with a real fault, so the exit code is the only thing that tells the mutant from that fault alone.
  { id: 'G01', what: 'B04 plus: a failed control no longer stops the run', edits: [[DRAMA_ANCHOR, "dramaLines: document.querySelectorAll('.card-drama-linex').length,"], [GATE, "so it does not measure the live page.'); }"]], main: true, declared: { self: [], controls: ['chips-late', 'with-cards'], controlsExit: 0, main: ['A4b', 'A6'] } },
  { id: 'G02', what: 'P01 plus: the self-test always exits 0', edits: [P01, ['return failed ? 1 : 0;', 'return 0;']], declared: { self: ['T01', 'T02', 'T03', 'T06', 'T07', 'T10'], selfExit: 0, controls: ['blocked', 'chips-late', 'no-cards', 'no-chips'] } },
  // Added after the third run. A loadFacts value the controls read cannot be a plain main-path mutant: the red control stops the whole-probe run before any load (that is A6's own case), so
  // every assertion that needs a load goes red with it. G01's form is the way to reach the manifest: the same fault with the gate removed. A3c red as well, because each load's own line
  // prints the fact it is about; A4b red because the manifest records the red controls.
  { id: 'G03', what: 'loadFacts: chips on no card is one too many, plus: a failed control no longer stops the run', edits: [['chipsOutsideCards: r.outside ? r.outside.count : null,', 'chipsOutsideCards: r.outside ? r.outside.count + 1 : null,'], [GATE, "so it does not measure the live page.'); }"]], main: true, declared: { self: ['T43'], controls: ['chip-outside-card', 'with-network'], controlsExit: 0, main: ['A3c', 'A4b', 'A4c', 'A6'] } },
  { id: 'G05', what: 'markerFacts: given a bundle is one too many, plus: a failed control no longer stops the run', edits: [['cardsGivenBundle: given.length,', 'cardsGivenBundle: given.length + 1,'], [GATE, "so it does not measure the live page.'); }"]], main: true, declared: { self: ['T34', 'T49', 'T50'], controls: ['marker-oddities', 'with-network'], controlsExit: 0, main: ['A3c', 'A4b', 'A4c', 'A6'] } },
  { id: 'G04', what: 'loadFacts: media cards is one too many, plus: a failed control no longer stops the run', edits: [['mediaCards: r.media ? r.media.cards : null,', 'mediaCards: r.media ? r.media.cards + 1 : null,'], [GATE, "so it does not measure the live page.'); }"]], main: true, declared: { self: ['T43'], controls: ['chip-outside-card', 'with-network'], controlsExit: 0, main: ['A3c', 'A4b', 'A4c', 'A6'] } },
];

const count = (s, needle) => { if (needle === '') return 0; let n = 0; for (let i = s.indexOf(needle); i >= 0; i = s.indexOf(needle, i + needle.length)) n += 1; return n; };
const eq = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function applyEdits(text, edits, id) {
  let cur = text;
  for (const [anchor, to] of edits) {
    const n = count(cur, anchor);
    if (n !== 1) { console.log(`ABORT: ${id}: anchor occurs ${n} times (must be 1): ${JSON.stringify(anchor.slice(0, 110))}`); process.exit(2); }
    cur = cur.replace(anchor, () => to);
  }
  if (cur === text) { console.log(`ABORT: ${id}: the edits changed nothing`); process.exit(2); }
  return cur;
}

function scratch(id, text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `cdtp-${id}-`));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.writeFileSync(path.join(dir, PROBE), text);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}

function run(dir, args, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [PROBE, ...args], { cwd: dir, env: process.env });
    let out = '';
    const timer = setTimeout(() => { child.kill('SIGKILL'); }, timeoutMs);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code, signal) => { clearTimeout(timer); resolve({ code: signal ? -1 : code, out }); });
  });
}

const parseSelf = (out) => { const m = [...out.matchAll(/^(PASS|FAIL)\s+(T\d+)\s/gm)]; return { ran: m.length, failed: m.filter((x) => x[1] === 'FAIL').map((x) => x[2]) }; };
const parseControls = (out) => { const m = [...out.matchAll(/^control (\S+): (PASS|FAIL)/gm)]; return { ran: m.length, failed: m.filter((x) => x[2] === 'FAIL').map((x) => x[1]) }; };

function startMainServer() {
  let flaky = 0;
  const server = http.createServer((req, res) => {
    const html = () => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(FIXTURES['with-cards']); };
    if (req.url.startsWith('/f/with-cards.html')) { html(); return; }
    if (req.url.startsWith('/flaky.html')) { flaky += 1; if (flaky === 1) html(); else req.socket.destroy(); return; }
    res.writeHead(404); res.end('no');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

const FACTS = { cards: 2, cardsWithChip: 1, cardsWithNamedChip: 1, relayGames: 0, relayGamesWithBroadcast: 0, relayBroadcastGamesWithCard: 0, relayBroadcastGamesWithChip: 0, chipCardsWithoutRelayGame: 1, chipCardsOnRelayGamesWithoutBroadcast: 0, chipsOutsideCards: 0, mediaCards: 0, cardsWithoutMarker: 0, cardsMarkerNotCount: 0, cardsMarkedZeroWithChip: 0, cardsGivenBundle: 2, bundleCardsWithoutChip: 1, bundleCardsWithoutNamedChip: 1 };

async function mainRuns(dir) {
  const server = await startMainServer();
  try {
    const jsonPath = path.join(dir, 'manifest.json');
    const liveUrl = `${server.base}/f/with-cards.html`;
    const live = await run(dir, ['--url', liveUrl, '--loads', '2', '--window-ms', '3000', '--json-out', jsonPath], 150000);
    const refused = await run(dir, ['--url', 'http://127.0.0.1:1/', '--loads', '1', '--window-ms', '2000'], 150000);
    const flaky = await run(dir, ['--url', `${server.base}/flaky.html`, '--loads', '2', '--window-ms', '2500'], 150000);
    let manifest = null;
    try { manifest = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch { /* A4a reports it */ }
    const COV = 'coverage: 2 of 2 loads observed; patterns: chips-with-cards 2';
    const red = /controls: (\d+) of (\d+) as declared/.exec(live.out);
    const a = {
      A1: live.code === 0,
      A2: live.out.includes(COV),
      A3: live.out.includes('cards in load 1 (2):') && live.out.includes('NBA | Miami Heat at Indiana Pacers | bundle 2 | chips: Peacock | relay: - | venue y drama y'),
      A3b: live.out.includes('  chips on no card: 0 | where: - | text: -') && live.out.includes('  media section: absent | viewport '),
      A3c: live.out.includes(' | cards with a chip 1 of 2 | chips on no card 0, media cards 0 | given a bundle 2, of those no chip 1, no marker 0 | relay: '),
      A4a: manifest !== null,
      A4b: !!manifest && manifest.schema === 'card-data-timing/1' && manifest.loads && manifest.loads.length === 2 && manifest.controls && manifest.controls.ok === true && manifest.coverage === COV,
      A4c: !!manifest && manifest.loads && manifest.loads[0] && JSON.stringify(manifest.loads[0].facts) === JSON.stringify(FACTS),
      A4d: !!manifest && manifest.probe && manifest.probe.windowMs === 3000 && manifest.probe.loads === 2 && manifest.probe.url === liveUrl,
      A5: refused.code === 2 && refused.out.includes('load 1: NOT OBSERVED') && refused.out.includes('coverage: 0 of 1 loads observed; patterns: none'),
      A6: !(red && red[1] !== red[2]) || (live.code === 1 && !/^load 1:/m.test(live.out)),
      A7: flaky.code === 2 && flaky.out.includes('coverage: 1 of 2 loads observed; patterns: chips-with-cards 1'),
    };
    return Object.entries(a).filter(([, ok]) => !ok).map(([k]) => k);
  } finally { server.close(); }
}

async function observe(id, text, withMain) {
  const dir = scratch(id, text);
  const self = await run(dir, ['--self-test'], 30000);
  const ctl = await run(dir, ['--controls-only'], 120000);
  const s = parseSelf(self.out);
  const c = parseControls(ctl.out);
  const main = withMain ? await mainRuns(dir) : null;
  return { self: { ...s, exit: self.code }, controls: { ...c, exit: ctl.code }, main };
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const k = next; next += 1; out[k] = await fn(items[k]); } }));
  return out;
}

const built = MUTANTS.map((m) => ({ m, text: applyEdits(SRC, m.edits, m.id) }));
const ids = MUTANTS.map((m) => m.id);
if (new Set(ids).size !== ids.length) { console.log('ABORT: duplicate mutant ids'); process.exit(2); }

const base = await observe('baseline', SRC, true);
const baseOk = base.self.ran === SELF_N && base.self.failed.length === 0 && base.self.exit === 0 && base.controls.ran === CONTROLS_N && base.controls.failed.length === 0 && base.controls.exit === 0 && base.main.length === 0;
console.log(`baseline  ${baseOk ? 'AS-DECLARED' : 'MISMATCH'}  self ${base.self.ran} checks, failing [${base.self.failed.join(', ')}] exit ${base.self.exit}; controls ${base.controls.ran}, failing [${base.controls.failed.join(', ')}] exit ${base.controls.exit}; main failing [${base.main.join(', ')}]`);
if (!baseOk) { console.log('ABORT: the unmutated probe does not behave as declared, so no mutant means anything'); process.exit(1); }

const todo = built.filter(({ m }) => !ONLY || ONLY.includes(m.id));
const results = await pool(todo, PARALLEL, async ({ m, text }) => {
  const o = await observe(m.id, text, !!m.main);
  const d = m.declared;
  const dSelf = d.self || [];
  const dCtl = d.controls || [];
  const dMain = d.main || [];
  const selfExit = d.selfExit !== undefined ? d.selfExit : (dSelf.length ? 1 : 0);
  const ctlExit = d.controlsExit !== undefined ? d.controlsExit : (dCtl.length ? 1 : 0);
  const ctlRan = d.controlsRan !== undefined ? d.controlsRan : CONTROLS_N;
  const ok = o.self.ran === SELF_N && eq(o.self.failed, dSelf) && o.self.exit === selfExit && o.controls.ran === ctlRan && eq(o.controls.failed, dCtl) && o.controls.exit === ctlExit && (m.main ? eq(o.main, dMain) : true);
  console.log(`${m.id.padEnd(9)}${ok ? 'AS-DECLARED' : 'MISMATCH   '}  ${m.what}${m.survivor ? '  [declared survivor: no assertion can see it]' : ''}`);
  console.log(`          declared: self [${dSelf.join(', ')}] exit ${selfExit}; controls [${dCtl.join(', ')}] exit ${ctlExit}${d.controlsRan !== undefined ? ` (${ctlRan} ran)` : ''}${m.main ? `; main [${dMain.join(', ')}]` : ''}`);
  console.log(`          observed: self [${o.self.failed.join(', ')}] exit ${o.self.exit} (${o.self.ran} ran); controls [${o.controls.failed.join(', ')}] exit ${o.controls.exit} (${o.controls.ran} ran)${m.main ? `; main [${o.main.join(', ')}]` : ''}`);
  return { id: m.id, what: m.what, applied: true, declared: { self: dSelf, selfExit, controls: dCtl, controlsExit: ctlExit, controlsRan: ctlRan, main: m.main ? dMain : null }, observed: { self: o.self.failed, selfExit: o.self.exit, selfRan: o.self.ran, controls: o.controls.failed, controlsExit: o.controls.exit, controlsRan: o.controls.ran, main: o.main }, ok, survivor: !!m.survivor };
});

const asDeclared = results.filter((r) => r.ok).length;
const survivors = results.filter((r) => r.survivor).length;
const line = `coverage: ${results.length} of ${MUTANTS.length} mutants run (${ONLY ? 'selected with --only' : 'all'}), plus 1 baseline; anchors unique and applied: ${MUTANTS.length} of ${MUTANTS.length} (0 not applied); ${asDeclared} of ${results.length} behaved exactly as declared (${survivors} of them declared survivors: no assertion can see them); each run executed the ${SELF_N} self-test checks and the ${CONTROLS_N} controls${todo.some(({ m }) => m.main) ? ', and the main-path mutants also the three whole-probe runs' : ''}`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-07', method: 'scratch copies of scripts/card-data-timing-probe.mjs, each run through --self-test, --controls-only and (main-path mutants) three whole-probe runs', coverage: line, baseline: { ok: baseOk, ...base }, results }, null, 1)}\n`);
process.exit(asDeclared === results.length ? 0 : 1);
