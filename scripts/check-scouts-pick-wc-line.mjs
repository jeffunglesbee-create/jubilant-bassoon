#!/usr/bin/env node
// Behavioural check of the "Advancement on the line" line on the lead card of FIELD
// Desk (renderFieldDesk, Scout's Pick): which league strings the regex in `wcLine`
// accepts. Commit b072af9 moved that block and, inside the move, changed the regex
// from /MD[23]/ to /MD[23] / (a trailing space). The client's own World Cup league
// strings END at the token, "FIFA World Cup 2026 — Group B · MD3", so the changed
// regex matched none of them and the line could never appear. Smoke, unit and the
// viewport audits stayed green: nothing evaluated the regex against a league string.
//
// The regex literal is extracted from field.js (exactly one match asserted BEFORE any
// case runs, so a pattern that stops matching fails loudly instead of passing
// vacuously) and evaluated, not re-typed here. The strings it is run against are the
// ones in the client's own data: every `league:"..."` literal that carries an MD token
// (counted and printed), plus designed cases whose expected answers are worked out by
// hand, not by running the code.
//
// Coverage (Rule 91), printed by the run itself: the one regex, the real strings in
// field.js and the designed cases. It says nothing about which strings the live relay
// serves for a World Cup, or about the rest of renderFieldDesk.

import fs from 'node:fs';

const src = fs.readFileSync('src/legacy/field.js', 'utf8');
const found = [...src.matchAll(/const wcLine = isWCGame && (\/[^\n]*?\/[a-z]*)\.test\(topPick\.league\|\|''\)/g)];
if (found.length !== 1) {
  console.error(`FAIL — extraction of the wcLine regex matched ${found.length} time(s), expected 1. Nothing was checked.`);
  process.exit(1);
}
const literal = found[0][1];
const re = new Function(`return ${literal}`)();

const real = [...src.matchAll(/league:"([^"]*MD[0-9][^"]*)"/g)].map(m => m[1]);
if (real.length === 0) {
  console.error('FAIL — no league literal with an MD token was found in field.js. Nothing was checked.');
  process.exit(1);
}

let ran = 0, failed = 0;
const eq = (label, got, want) => {
  ran++;
  const ok = got === want;
  if (!ok) failed++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : `\n          got  ${JSON.stringify(got)}\n          want ${JSON.stringify(want)}`}`);
};

console.log(`check-scouts-pick-wc-line: the wcLine regex ${literal}`);
console.log(`-- 1. the client's own World Cup league strings (${real.length} literals with an MD token in field.js)`);
const missed = real.filter(s => !re.test(s));
eq(`every one of the ${real.length} real MD strings is accepted`, missed.length === 0 ? 'all accepted' : `${missed.length} rejected, e.g. ${JSON.stringify(missed[0])}`, 'all accepted');

console.log('-- 2. designed cases');
eq('a final-matchday string, as the data writes it, is accepted', re.test('FIFA World Cup 2026 — Group B · MD3'), true);
eq('a second-matchday string, as the data would write it, is accepted', re.test('FIFA World Cup 2026 — Group B · MD2'), true);
eq('a token with text after it is accepted', re.test('FIFA World Cup 2026 — Group B · MD3 · simultaneous kickoffs'), true);
eq('a first-matchday string is not (no advancement on the line yet)', re.test('FIFA World Cup 2026 — Group B · MD1'), false);
eq('a group-stage string with no matchday token is not', re.test('FIFA World Cup 2026 — Group B'), false);
eq('a league that is not the World Cup is not', re.test('Premier League'), false);

console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}  ${ran - failed}/${ran} assertions. Coverage: 1 regex extracted from field.js, ${real.length} real league strings, 6 designed cases.`);
process.exit(failed === 0 ? 0 : 1);
