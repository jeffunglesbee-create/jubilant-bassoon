#!/usr/bin/env node
// Proof that the engine of outbox/layer3-mutation-2026-12-03.mjs can tell when it is broken (Rule 90, MUTATE-FIRST-A). The harness's self-test is the check; this runs it against
// edited copies of the harness and requires it to fail on exactly the checks declared for each edit.
//
//   node outbox/layer3-mutation-engine-proof-2026-12-04.mjs      (from the repo root; no network, no browser)
//   OUT=<path.json> writes the rows. Exit 0 only if the control is clean and every mutant failed exactly the declared checks.
//
// Each mutant is one anchored edit; each declares the self-test checks (named by a unique substring of the check's name) that must FAIL, and nothing else may. The harness ABORTS (it does
// not report) unless the unedited self-test passes everything, every anchor occurs exactly once, every edit changes the text, and every declared substring names exactly one check.
//
// FIRST RUN (outbox/layer3-mutation-engine-proof-firstrun-2026-12-04.{txt,json}): 16 of 17 as declared; E15 declared 2 failing checks and 3 failed. Investigated, not re-declared on sight:
// the third check is 'a copy whose git add line names other files is reported', which feeds `git add x` against `git add outbox/other.json` and expects ONE problem. With the git add
// line no longer set aside, the two steps also differ, so there are TWO problems and `length === 1` fails. That follows from the mechanism, so the declaration had left out a
// dependency (it was not the code or the check that was wrong); the declared set now names it and the second run is the result.
//
// SECOND RUN (outbox/layer3-mutation-engine-proof-secondrun-2026-12-04.{txt,json}, 23 mutants after six were added for checks the first run never saw failing): 22 of 23 as declared; E19
// ('/' is no longer the copy) declared one failing check and two failed. Investigated: the 'cached after the first read' check counted fetches from zero, and the check before it
// (which reads /, /index.html and /?debug=1) makes two of them under E19, so the counter read 3 where it expected 1. A real coupling between two checks of the self-test, found by
// the mutation; the check now counts from where it starts, and the declaration stays one check.
//
// REVISION 2 (2026-12-04, after run 47284449997 found the control red and the harness could not say why): E24 to E36 prove the reasons it now keeps (reasonOf, redReasons, strayReds,
// reasonLines, readReport). FIRST RUN OF THE REVISION (outbox/layer3-mutation-engine-proof-rev2-firstrun-2026-12-04.{txt,json}): 35 of 36 as declared; E6 ('unexpected' reads as passed)
// declared one failing check and two failed. Investigated, not re-declared on sight: the second is the new 'readReport: every red test has a reason' check, which asserts
// observed.get('F02') === 'red' ON PURPOSE (without it the check passes vacuously when no test reads as red: `every` over an empty set is true). So under E6 it must fail; the
// declaration had left out a dependency the new check introduced, and E6 now names it. The same four checks as in the earlier result were never seen failing; one of them guards a real
// engine function (judge: a declared test that stayed green), so E37 was declared for it. The second run is outbox/layer3-mutation-engine-proof-rev2-secondrun-2026-12-04.{txt,json}
// (37 of 37 as declared). THIRD RUN (outbox/layer3-mutation-engine-proof-rev2-thirdrun-2026-12-04.{txt,json}): the Rule 99 ratchet rejected one line the second run had proven,
// `(t.results || [])[0]` in reasonOf (a new `|| []` beside a `.results` read, 14 sites against a baseline of 13). It was rewritten by code, not baselined: optional chaining, and an absence
// that is STATED (NO_REASON) rather than collapsed. E25's anchor lost its trailing `;` with the rewrite (the join now sits inside a ternary); its declared set did not change.
//
// REVISION 3 (2026-12-04, after run 47286122151's recorded reasons showed the copy's 127.0.0.1 origin was what turned the control red): the harness no longer serves a copy of the page. A mutant
// is one init script on the deployed page (wrapSnippet), the test file forwards its announcement to stdout (appliedIds), a mutant a test did not announce is NOT APPLIED (notApplied, judgeMutant),
// and the test file's side of that coupling is checked as text (testFileProblems, liveUrlOf). E8 to E14 and E19 to E22 proved inject and makeServer and were DELETED with them (their anchors no
// longer exist). E2 and E18 each gained one failing check (the new 'a skipped test that announced nothing is not counted as unapplied' declares nothing red with F05 skipped, so it reads as a
// mismatch under E2 and not as as-declared under E18); E36's anchor was extended and its declared set is unchanged. E38 to E64 and their declared sets were written BEFORE the first run of this
// revision, from what each check asserts; the run's files are outbox/layer3-mutation-engine-proof-rev3-firstrun-2026-12-04.{txt,json}. FIRST RUN OF THE REVISION: 51 of 53 as declared; E43 and E51 each
// declared one failing check and NONE failed, with the self-test's exit status 1. Investigated, not re-declared on sight: under each edit the check's own expression THREW (`ap.get('F06')` is
// undefined once nested suites are not read; `rdA.applied.get('F06')` is undefined once the announcements are dropped), which ended the whole self-test with no FAIL line and hid every check after it.
// The declarations were right and the CHECKS were wrong in form: check() now takes a function and reports an exception as a FAIL line, the new checks are written as functions, and this proof prints
// `[the self-test CRASHED ...]` when a mutated self-test exits non-zero with no FAIL line. The second run is outbox/layer3-mutation-engine-proof-rev3-secondrun-2026-12-04.{txt,json}.
//
// REVISION 4 (2026-12-04): the eight live viewport tests join the harness (TESTS 7 to 15; V1 to V13), and the three readers of a spec's title read its id from one pattern, SPEC_ID, which now takes
// P3-01-style ids. Four self-test checks were added ('viewport ids: ...'), and E65 to E74 were declared BEFORE their first run, from the mechanism: E65 to E68 edit SPEC_ID (the viewport alternative,
// its word boundary, its hyphen, its letters), E69 to E71 put the old pattern back into ONE reader each, E72 and E73 edit the list and the declarations, E74 breaks the stylesheet helper the
// mutants are built from. The new checks read a NESTED fixture, so six existing mutants (E5 E6 E30 E31 E43 E62) also fail the check that reads the same code, and their declared sets gained it
// at this revision, before the run, for the same reason: E5/E6 are redTests, E30/E31 redReasons, E43/E62 appliedIds. E63 and E64 name the two declaration guards, which no longer say 'seven'.
// The first run of the revision is outbox/layer3-mutation-engine-proof-rev4-firstrun-2026-12-04.{txt,json}.
//
// REVISION 5 (2026-12-07): the engine gained F13 (TESTS 15 to 16) and the chip mutants S1 to S3, and mutant I was rebuilt on the data-streams oracle (outbox/layer3-mutation-2026-12-03.mjs, REVISION 5).
// The engine's own self-test gained no check, so no check is new here. FIRST RUN against the revised engine (outbox/layer3-mutation-engine-proof-rev5-firstrun-2026-12-07.{txt,json}): 62 of 63 as declared;
// E64 ('no mutant declares F05 red') declared one failing check and NONE failed. Investigated, not re-declared on sight: F05 is now declared red by I, S1, S2 and S3, so the one edit E64 makes (the
// `red: ['F05'] }` of mutant I) leaves it declared three times over, and the check E64 names is still seen failing by E73 (L2-01, declared by V2 alone). A mutant that cannot fail is not a proof, so E64 is
// DELETED, not re-aimed. E75 to E77 replace it, declared BEFORE their first run, from what each check asserts: E75 gives TESTS a test (F99) that no mutant declares ('every test under mutation is declared
// red by at least one mutant', the guard that F13's declarations by S1 to S3 depend on); E76 takes F13 out of TESTS while S1 to S3 still declare it ('ids are unique and every declared red test is one of
// the tests under mutation', as E72 does for T2-03); E77 breaks the helper that I and S1 to S3 are built from, as E74 does for the stylesheet helper ('every snippet wraps into a script that parses').
// The chips' snippets themselves are run on a model page by outbox/layer3-chip-mutants-rig-2026-12-07.mjs, which is not this proof and not the deployed page.
//
// REVISION 6 (2026-12-10): the engine gained F16 (TESTS 16 to 17) and the mutants V14 and V15 (outbox/layer3-mutation-2026-12-03.mjs, REVISION 6). The engine's own self-test gained no check and this proof
// gains no entry: the two guards F16's declarations depend on are the ones E75 and E72 already break ('every test under mutation is declared red by at least one mutant', 'ids are unique and every declared
// red test is one of the tests under mutation'), and both iterate TESTS, so a per-test entry for F16 would prove nothing the existing two do not. E75 and E76 only MOVE THEIR ANCHORS: they sit on the TESTS
// line F16 was inserted into, and their declared sets are unchanged. The snippets of V14 and V15 are run on a model page by outbox/layer3-f16-mutants-rig-2026-12-10.mjs, which is not this proof and not the
// deployed page.
//
// NOT covered, stated so the gap is not inferred away (Rule 91): runAll (the control, the eleven mutants and the Playwright runs; it needs a runner, and the runner's result is its proof),
// including how runAll prints and stores what these functions return (reasonLines and strayReds lines, the `reasons` and `announced` fields of each row, the NOT APPLIED label): the next runner run
// shows it, runPlaywright and the environment it hands the test file, and the literal text of the mutants' snippets (what each snippet makes the page do is what a runner run shows, not this; since revision 4 the viewport mutants' snippets are also run on a model page by
// outbox/layer3-viewport-mutants-rig-2026-12-04.mjs, which is not this proof and not the deployed page).
// The test file's registration is checked here only as TEXT: that it WORKS in a browser (init script, route, forward) is shown by a run, not by this proof.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const TARGET = 'outbox/layer3-mutation-2026-12-03.mjs';
const OUT = process.env.OUT || null;
const abort = (m) => { console.error(`ABORT: ${m}`); process.exit(2); };
const src = fs.readFileSync(TARGET, 'utf8');

const selfTest = (file) => {
  const r = spawnSync('node', [file, '--self-test'], { encoding: 'utf8', cwd: process.cwd() });
  const lines = r.stdout.split('\n');
  const tagged = (tag) => lines.filter((l) => l.startsWith(`${tag} `)).map((l) => l.slice(tag.length + 1));
  return { exit: r.status, pass: tagged('PASS'), failRaw: tagged('FAIL'), out: r.stdout + r.stderr };
};
const control = selfTest(TARGET);
if (control.exit !== 0 || control.failRaw.length || control.pass.length < 20) abort(`the unedited self-test is not clean: exit ${control.exit}, ${control.failRaw.length} failed, ${control.pass.length} passed`);
const nameOf = (key) => {
  const hits = control.pass.filter((n) => n.includes(key));
  if (hits.length !== 1) abort(`the key "${key}" names ${hits.length} checks, not one`);
  return hits[0];
};

const MUTANTS = [
  { id: 'E1', what: 'judge: a declared test that is red in the control is no longer blocked', from: 'const blocked = declared.filter((t) => controlRed.has(t));', to: 'const blocked = [];', fails: ['a declared test red in the control is NOT JUDGED'] },
  { id: 'E2', what: 'judge: a skipped test counts as red', from: "observed.get(t) === 'red' && !controlRed.has(t));", to: "(observed.get(t) === 'red' || observed.get(t) === 'skipped') && !controlRed.has(t));", fails: ['SKIPPED caught nothing', 'a skipped test that announced nothing is not counted as unapplied'] }, // the second name added at revision 3: that check declares nothing red and has F05 skipped, so under E2 it reads as a mismatch
  { id: 'E3', what: 'judge: an extra red test is no longer a mismatch', from: 'const same = red.length === declared.length && declared.every((t) => red.includes(t));', to: 'const same = declared.every((t) => red.includes(t));', fails: ['an extra red test is a mismatch'] },
  { id: 'E4', what: 'judge: a test that did not run is no longer a mismatch', from: "  if (missing.length) return { verdict: 'mismatch', detail: `did not run: ${missing.join(' ')}` };\n", to: '', fails: ['a test that did not run is a mismatch'] },
  { id: 'E5', what: 'redTests: does not descend into nested suites', from: '    for (const x of s.suites || []) walk(x);\n', to: '', fails: ['redTests reads specs at every depth', 'viewport ids: redTests reads'] }, // the second name added at revision 4: the viewport fixture is nested
  { id: 'E6', what: "redTests: 'unexpected' reads as passed", from: "unexpected: 'red'", to: "unexpected: 'passed'", fails: ['redTests reads specs at every depth', 'every red test has a reason', 'viewport ids: redTests reads'] }, // the second name added at revision 2, see the header
  { id: 'E7', what: 'redTests: a global error in the report is ignored', from: 'report.errors.length > 0', to: 'report.errors.length > 99', fails: ['redTests refuses a report with a global error'] },
  { id: 'E15', what: "commitStepDrift: the git add line is not set aside before comparing", from: "const norm = (t) => t.split('\\n').filter((l) => !/^\\s*git add /.test(l)).join('\\n');", to: 'const norm = (t) => t;', fails: ['the commit step is the proven one with its own git add line', 'an identical step with the right git add line is clean', 'whose git add line names other files is reported'] },
  { id: 'E16', what: 'commitStepDrift: a differing step is no longer reported', from: "if (norm(proven) !== norm(copy)) problems.push('the commit step differs from the proven one beyond its git add line');", to: '', fails: ['a copy that differs from the proven step is reported'] },
  { id: 'E17', what: "commitStepDrift: the git add line's file names are no longer checked", from: "else if (!/outbox\\/layer3-mutation-result-\\*\\.json/.test(addLines[0]) || !/outbox\\/layer3-mutation-result-\\*\\.txt/.test(addLines[0])) problems.push(", to: 'else if (false) problems.push(', fails: ['whose git add line names other files is reported'] },
  { id: 'E18', what: 'judge: nothing is ever as declared', from: "verdict: same ? 'as-declared' : 'mismatch'", to: "verdict: 'mismatch'", fails: ['exactly the declared tests red is as-declared', 'the no-op mutant (declared nothing) with nothing red is as-declared', 'is not counted against a mutant that does not target it', 'a skipped test that announced nothing is not counted as unapplied'] }, // the fourth name added at revision 3: that check expects as-declared
  { id: 'E23', what: 'judge: the same number of red tests is enough (the set is not compared)', from: 'const same = red.length === declared.length && declared.every((t) => red.includes(t));', to: 'const same = red.length === declared.length;', fails: ['a different test red instead of the declared one is a mismatch'] },
  // REVISION 2 (2026-12-04): the reasons a red test is red (reasonOf, redReasons, strayReds, reasonLines, readReport), added after run 47284449997's control was red and the harness could not
  // say why. E24 to E36 and their declared sets were written BEFORE the first run of this revision; the run's files are outbox/layer3-mutation-engine-proof-rev2-firstrun-2026-12-04.{txt,json}.
  { id: 'E24', what: 'reasonOf: terminal colour codes are not stripped', from: "msg.replace(ANSI, '')", to: 'msg', fails: ['ANSI colour codes are stripped'] },
  { id: 'E25', what: 'reasonOf: the lines are joined without the separator', from: ".filter(Boolean).join(' | ')", to: ".filter(Boolean).join(' ')", fails: ['lines are joined with'] },
  { id: 'E26', what: 'reasonOf: blank lines are kept', from: '.map((s) => s.trim()).filter(Boolean)', to: '.map((s) => s.trim())', fails: ['lines are joined with'] },
  { id: 'E27', what: 'reasonOf: a long message is not cut', from: 'return one.length > REASON_MAX ? `${one.slice(0, REASON_MAX)}…` : one;', to: 'return one;', fails: ['cut at REASON_MAX'] },
  { id: 'E28', what: 'reasonOf: the cut is not marked', from: '`${one.slice(0, REASON_MAX)}…`', to: '`${one.slice(0, REASON_MAX)}`', fails: ['cut at REASON_MAX'] },
  { id: 'E29', what: 'reasonOf: no error message reads as an empty reason', from: 'if (!one) return NO_REASON;', to: "if (!one) return '';", fails: ['never an empty reason'] },
  { id: 'E30', what: 'redReasons: every test has one, not only the red ones', from: "t.status === 'unexpected') out.set(m[1], reasonOf(t));", to: 't.status !== undefined) out.set(m[1], reasonOf(t));', fails: ['only red tests have one', 'viewport ids: redReasons reads'] },
  { id: 'E31', what: 'redReasons: does not descend into nested suites', from: '    stack.push(...(s.suites || []));\n', to: '', fails: ['only red tests have one', 'every red test has a reason', 'viewport ids: redReasons reads'] },
  { id: 'E32', what: "strayReds: a test that is red in the control still counts", from: "&& !controlRed.has(t) && observed.get(t) === 'red');", to: "&& observed.get(t) === 'red');", fails: ['stray:'] },
  { id: 'E33', what: 'strayReds: a declared test still counts', from: '!declared.includes(t) && !controlRed.has(t)', to: '!controlRed.has(t)', fails: ['stray:'] },
  { id: 'E34', what: "reasonLines: the control's lines come in the Set's order, not TESTS order", from: 'return TESTS.filter((t) => controlRed.has(t)).map((t) => {', to: 'return [...controlRed].map((t) => {', fails: ['control lines'] },
  { id: 'E35', what: 'reasonLines: a red test with no reason is no longer an error', from: 'if (!reasons.has(t)) throw new Error(', to: 'if (false) throw new Error(', fails: ['control lines'] },
  { id: 'E36', what: 'readReport: the reasons are dropped', from: 'return { observed: redTests(report), reasons: redReasons(report), applied: appliedIds(report) };', to: 'return { observed: redTests(report), reasons: new Map(), applied: appliedIds(report) };', fails: ['every red test has a reason'] }, // anchor extended at revision 3 (readReport also returns what each test announced); the declared set is unchanged
  // E37 is declared at the same revision for a check the earlier proof never saw failing ('a declared test that stayed green is a mismatch'): the mirror of E3 (a missing red test is not compared).
  // Declared from the mechanism before the second run: with only "every red test is declared" compared, a declared test that stayed green reads as declared, and so does a declared test that skipped.
  { id: 'E37', what: 'judge: a declared test that stayed green (or skipped) is no longer a mismatch', from: 'const same = red.length === declared.length && declared.every((t) => red.includes(t));', to: 'const same = red.every((t) => declared.includes(t));', fails: ['a declared test that stayed green is a mismatch', 'SKIPPED caught nothing'] },
  // REVISION 3 (2026-12-04): E38 to E64, declared before the first run of the revision. Each `fails` names the checks that must fail and nothing else may; the derivation is in the comment above each group.
  // notApplied / judgeMutant. The checks: 'a passed test that announced nothing' (F03 passed, no announcement, declared nothing), 'a red test that announced nothing' (F02 red, no announcement, declared F02),
  // 'a skipped test that announced nothing is not counted' (F05 skipped, no announcement, declared nothing: as-declared), "another mutant's announcement" (every test passed, announcements name B, the mutant is A).
  { id: 'E38', what: 'judge: a mutant the page never ran is no longer reported', from: 'if (unapplied.length) return {', to: 'if (false) return {', fails: ['a passed test that announced nothing', 'a red test that announced nothing', "another mutant's announcement"] },
  { id: 'E39', what: 'notApplied: a skipped test is required to announce', from: "(observed.get(t) === 'red' || observed.get(t) === 'passed')", to: 'observed.get(t) !== undefined', fails: ['a skipped test that announced nothing is not counted as unapplied'] },
  { id: 'E40', what: 'notApplied: the announced id is not compared (any announcement will do)', from: '!(applied.get(t)?.has(id))', to: '!(applied.get(t)?.size > 0)', fails: ["another mutant's announcement"] },
  { id: 'E41', what: 'notApplied: a passed test is not required to announce', from: "(observed.get(t) === 'red' || observed.get(t) === 'passed')", to: "observed.get(t) === 'red'", fails: ['a passed test that announced nothing', "another mutant's announcement"] },
  { id: 'E42', what: 'notApplied: a red test is not required to announce', from: "(observed.get(t) === 'red' || observed.get(t) === 'passed')", to: "observed.get(t) === 'passed'", fails: ['a red test that announced nothing'] },
  // appliedIds. Its checks read a nested report ('at every depth') and a flat one of noisy output lines ('only a line that is exactly the announcement counts'); 'readReport: carries' reads a flat report.
  { id: 'E43', what: 'appliedIds: does not descend into nested suites', from: '    for (const child of s.suites || []) visit(child);\n', to: '', fails: ["announcements: read from each test's output at every depth", 'viewport ids: appliedIds reads'] },
  { id: 'E44', what: 'announcements: a line may have anything before the marker', from: "new RegExp('^' + reEscape(MARK)", to: "new RegExp('' + reEscape(MARK)", fails: ['only a line that is exactly the announcement counts'] },
  { id: 'E45', what: 'appliedIds: an output entry with no text (a buffer) is not skipped', from: "texts.filter((x) => typeof x === 'string')", to: 'texts', fails: ['only a line that is exactly the announcement counts'] },
  { id: 'E62', what: 'announcements: the marker (it holds [ and ]) is not escaped for the regular expression', from: "new RegExp('^' + reEscape(MARK)", to: "new RegExp('^' + MARK", fails: ["announcements: read from each test's output at every depth", 'only a line that is exactly the announcement counts', 'readReport: carries what each test announced', 'viewport ids: appliedIds reads'] },
  // wrapSnippet, run in a vm context the way a browser runs an init script.
  { id: 'E46', what: 'wrapSnippet: the top-frame guard is gone', from: 'if(window.top!==window)return;', to: '', fails: ['a frame that is not the top runs nothing and announces nothing'] },
  { id: 'E47', what: 'wrapSnippet: announces before the snippet runs', from: '${snippet}\\n${announce}', to: '${announce}\\n${snippet}', fails: ['a snippet that throws announces nothing'] },
  { id: 'E48', what: 'wrapSnippet: the announcement does not name the mutant', from: "console.log('${MARK} ${id} applied');", to: "console.log('${MARK} applied');", fails: ['runs the snippet, then announces the mutant exactly once'] },
  { id: 'E49', what: 'wrapSnippet: the id is not checked', from: 'if (!/^[A-Za-z0-9]+$/.test(id)) throw new Error(', to: 'if (false) throw new Error(', fails: ['refuses an id that is not alphanumeric'] },
  { id: 'E50', what: 'wrapSnippet: the snippet is not part of the script', from: '${snippet}\\n${announce}', to: '\\n${announce}', fails: ['runs the snippet, then announces the mutant exactly once', 'a snippet that throws announces nothing'] },
  { id: 'E51', what: 'readReport: what each test announced is dropped', from: 'applied: appliedIds(report) };', to: 'applied: new Map() };', fails: ['readReport: carries what each test announced'] },
  // The test file's side of the coupling. 'carries what the harness needs' reads the real field_browser.test.js; 'a file with none of it' feeds an empty file and expects 4 problems (the variables 1,
  // the forward 1, the two /__mutant paths 2); 'LIVE_URL is the origin' reads the real file; 'LIVE_URL is read from its constant' feeds two synthetic constants.
  { id: 'E52', what: 'testFileProblems: the two variables are not checked', from: 'if (!reads(ENV_MUTANT) || !reads(ENV_SCRIPT)) problems.push(', to: 'if (false) problems.push(', fails: ['a file with none of it is reported once per missing part'] },
  { id: 'E53', what: 'testFileProblems: the forwarded announcement is not checked', from: "if (!testSrc.includes(`startsWith('${MARK}')`)) problems.push(", to: 'if (false) problems.push(', fails: ['a file with none of it is reported once per missing part'] },
  { id: 'E54', what: 'testFileProblems: the answered paths are not checked', from: "for (const p of paths) if (!testSrc.includes(`'${p}'`)) problems.push(", to: "for (const p of []) if (!testSrc.includes(`'${p}'`)) problems.push(", fails: ['a file with none of it is reported once per missing part'] },
  { id: 'E55', what: 'testFileProblems: the /__mutant path pattern finds nothing (the vacuity guard then fires)', from: '/\\/__mutant\\/\\d+/g', to: '/\\/__mutant\\/\\d{9}/g', fails: ['carries what the harness needs', 'a file with none of it is reported once per missing part'] },
  { id: 'E56', what: 'the variable the script travels in is renamed on this side only', from: "export const ENV_SCRIPT = 'LAYER3_MUTANT_SCRIPT';", to: "export const ENV_SCRIPT = 'LAYER3_MUTANT_JS';", fails: ['carries what the harness needs'] },
  { id: 'E57', what: 'the announcement marker is renamed on this side only', from: "export const MARK = '[layer3-mutant]';", to: "export const MARK = '[layer3-mutant-x]';", fails: ['carries what the harness needs'] },
  { id: 'E58', what: 'the 503 mutant requests a path the test file does not answer', from: `"fetch('/__mutant/503').catch(function(){});"`, to: `"fetch('/__mutant/504').catch(function(){});"`, fails: ['carries what the harness needs'] },
  { id: 'E59', what: 'the origin this harness records is another host', from: "export const LIVE_ORIGIN = 'https://jubilant-bassoon.jeffunglesbee.workers.dev';", to: "export const LIVE_ORIGIN = 'https://jubilant-bassoon.example.workers.dev';", fails: ['LIVE_URL is the origin this harness records'] },
  { id: 'E60', what: 'liveUrlOf reads another constant', from: '/const LIVE_URL', to: '/const LIVE_URI', fails: ['LIVE_URL is the origin this harness records', 'LIVE_URL is read from its constant and from nothing else'] },
  // The mutants' own shape. The two declaration guards had never been seen failing.
  { id: 'E61', what: 'a snippet that does not parse', from: "snippet: 'void 0;', red: []", to: "snippet: 'void 0;{', red: []", fails: ['every snippet wraps into a script that parses'] },
  { id: 'E63', what: 'two mutants share an id', from: "{ id: 'B', what:", to: "{ id: 'A', what:", fails: ['ids are unique and every declared red test is one of the tests under mutation'] },
  // REVISION 4 (2026-12-04): E65 to E74, declared before the first run of the revision. SPEC_ID is `/^([FS]\d\d\w?|[PLT]\d-\d\d)\b/`; 'viewport ids: SPEC_ID takes the id ...' reads it directly (every id in TESTS must
  // be taken whole, S02b too, and six strings that are not ids must not be), and the three readers each have a check over a nested fixture of the eight viewport titles.
  { id: 'E65', what: 'SPEC_ID: the viewport alternative is gone (the old pattern)', from: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[PLT]\\d-\\d\\d)\\b/;', to: 'export const SPEC_ID = /^([FS]\\d\\d\\w?)\\b/;', fails: ['viewport ids: redTests reads', 'viewport ids: redReasons reads', 'viewport ids: appliedIds reads', 'viewport ids: SPEC_ID takes'] },
  { id: 'E66', what: 'SPEC_ID: no word boundary (P3-001 is taken as P3-00)', from: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[PLT]\\d-\\d\\d)\\b/;', to: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[PLT]\\d-\\d\\d)/;', fails: ['viewport ids: SPEC_ID takes'] },
  { id: 'E67', what: 'SPEC_ID: the hyphen is optional (P301 is taken)', from: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[PLT]\\d-\\d\\d)\\b/;', to: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[PLT]\\d-?\\d\\d)\\b/;', fails: ['viewport ids: SPEC_ID takes'] },
  { id: 'E68', what: 'SPEC_ID: any capital letter may start a viewport id (X3-01 is taken)', from: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[PLT]\\d-\\d\\d)\\b/;', to: 'export const SPEC_ID = /^([FS]\\d\\d\\w?|[A-Z]\\d-\\d\\d)\\b/;', fails: ['viewport ids: SPEC_ID takes'] },
  { id: 'E69', what: 'redTests: reads its ids with the old pattern', from: 'const m = SPEC_ID.exec(spec.title);\n      const t = spec.tests && spec.tests[0];\n      if (m && t) out.set(m[1], STATUS', to: 'const m = /^([FS]\\d\\d\\w?)\\b/.exec(spec.title);\n      const t = spec.tests && spec.tests[0];\n      if (m && t) out.set(m[1], STATUS', fails: ['viewport ids: redTests reads'] },
  { id: 'E70', what: 'redReasons: reads its ids with the old pattern', from: "const m = SPEC_ID.exec(spec.title);\n      const t = spec.tests && spec.tests[0];\n      if (m && t && t.status === 'unexpected')", to: "const m = /^([FS]\\d\\d\\w?)\\b/.exec(spec.title);\n      const t = spec.tests && spec.tests[0];\n      if (m && t && t.status === 'unexpected')", fails: ['viewport ids: redReasons reads'] },
  { id: 'E71', what: 'appliedIds: reads its ids with the old pattern', from: 'const m = SPEC_ID.exec(spec.title);\n      const t = spec.tests && spec.tests[0];\n      if (!m || !t) continue;', to: 'const m = /^([FS]\\d\\d\\w?)\\b/.exec(spec.title);\n      const t = spec.tests && spec.tests[0];\n      if (!m || !t) continue;', fails: ['viewport ids: appliedIds reads'] },
  { id: 'E72', what: 'TESTS: T2-03 is no longer under mutation (V7 and V11 still declare it red)', from: "'L2-04', 'T2-03'];", to: "'L2-04'];", fails: ['ids are unique and every declared red test is one of the tests under mutation'] },
  { id: 'E73', what: 'no mutant declares L2-01 red (V2 declared it alone)', from: "snippet: retier('phone-landscape-wide', 'phone-standard'), red: ['L2-01'] }", to: "snippet: retier('phone-landscape-wide', 'phone-standard'), red: [] }", fails: ['every test under mutation is declared red by at least one mutant'] },
  { id: 'E74', what: 'the stylesheet helper builds a script that does not parse (every V4 to V13 snippet is built from it)', from: 'document.adoptedStyleSheets=document.adoptedStyleSheets.concat([s]);`;', to: 'document.adoptedStyleSheets=document.adoptedStyleSheets.concat([s]);{`;', fails: ['every snippet wraps into a script that parses'] },
  // REVISION 5 (2026-12-07): E64 deleted (see the header), E75 to E77 declared before the first run of the revision.
  // REVISION 6 (2026-12-10): E75 and E76 move their anchors with the TESTS line (F16 now follows F14); nothing else about them changes.
  { id: 'E75', what: 'TESTS gains F99, which no mutant declares red', from: "'F10', 'F13', 'F14', 'F16', 'P3-01',", to: "'F10', 'F13', 'F14', 'F16', 'F99', 'P3-01',", fails: ['every test under mutation is declared red by at least one mutant'] },
  { id: 'E76', what: 'TESTS: F13 is no longer under mutation (S1, S2 and S3 still declare it red)', from: "'F10', 'F13', 'F14', 'F16', 'P3-01',", to: "'F10', 'F14', 'F16', 'P3-01',", fails: ['ids are unique and every declared red test is one of the tests under mutation'] },
  { id: 'E77', what: 'the per-card observer helper builds a script that does not parse (I and S1 to S3 are built from it)', from: "}).observe(document,{subtree:true,childList:true});`;\n// A broadcast chip as chipHTML writes one", to: "}).observe(document,{subtree:true,childList:true});{`;\n// A broadcast chip as chipHTML writes one", fails: ['every snippet wraps into a script that parses'] },
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'l3-engine-'));
const rows = [];
let ok = true;
for (const m of MUTANTS) {
  const n = src.split(m.from).length - 1;
  if (n !== 1) abort(`${m.id}: the anchor occurs ${n} times, not once`);
  const text = src.replace(m.from, () => m.to);
  if (text === src) abort(`${m.id}: the edit changed nothing`);
  const declared = m.fails.map(nameOf).sort();
  const f = path.join(tmp, `${m.id}.mjs`);
  fs.writeFileSync(f, text);
  const r = selfTest(f);
  // a failing check prints `FAIL <name>` or `FAIL <name>: <detail>`; the control's names are exact, so a name is the control name the line starts with
  const observed = [...new Set(r.failRaw.map((l) => control.pass.find((n) => l === n || l.startsWith(`${n}: `)) || `UNMATCHED ${l}`))].sort();
  const asDeclared = JSON.stringify(observed) === JSON.stringify(declared);
  if (!asDeclared) ok = false;
  rows.push({ id: m.id, what: m.what, declared, observed, exit: r.exit, crashed: r.exit !== 0 && r.failRaw.length === 0, asDeclared });
}
fs.rmSync(tmp, { recursive: true, force: true });

const lines = [`control: the unedited self-test passes ${control.pass.length} of ${control.pass.length} checks`];
for (const r of rows) lines.push(`${r.id.padEnd(3)} ${r.asDeclared ? 'as declared' : 'MISMATCH   '} ${r.what}; failed ${r.observed.length} check(s): ${r.observed.map((x) => `"${x.slice(0, 60)}"`).join(', ') || 'none'}${r.crashed ? ` [the self-test CRASHED: exit ${r.exit} and no check printed FAIL]` : ''}${r.asDeclared ? '' : ` (declared ${r.declared.length}: ${r.declared.map((x) => `"${x.slice(0, 60)}"`).join(', ')})`}`);
const killed = new Set(rows.filter((r) => r.asDeclared).flatMap((r) => r.observed));
lines.push(`coverage: ${rows.filter((r) => r.asDeclared).length} of ${rows.length} engine mutants failed exactly the declared checks; ${killed.size} of ${control.pass.length} self-test checks were seen failing at least once`);
console.log(lines.join('\n'));
const never = control.pass.filter((n) => !killed.has(n));
console.log(`checks never seen failing (they guard shape or declarations, not an engine function this proof edits): ${never.length ? never.map((x) => `"${x.slice(0, 70)}"`).join(', ') : 'none'}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ target: TARGET, control: { passed: control.pass.length }, rows, neverSeenFailing: never, coverage: lines[lines.length - 1] }, null, 2));
process.exit(ok ? 0 : 1);
