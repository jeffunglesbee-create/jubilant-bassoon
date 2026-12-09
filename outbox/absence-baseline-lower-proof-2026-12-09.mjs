#!/usr/bin/env node
// 2026-12-09. Why docs/absence-collapse-baseline.json was lowered (catch-collapse 70 to 69), and proof that
// the lowering closes a gap and does not just tidy a file (Rule 90).
//
// WHAT HAPPENED. The pre-push ratchet at 51499557 printed
//   below baseline: jubilant-bassoon flagged [catch-collapse] 69 < 70 - lower it: scan jubilant-bassoon alone with --write-baseline=...
// The 70th entry was the call site `if (hasNBA) fetchBDLSeasonAverages()` followed by a catch that returns nothing. It
// went out with the function under the owner's order (docs/CC-CMD-2026-12-09-lineup-edge-quality-signal.md section 13).
// A baseline above the measured count is headroom: the next NEW collapse site of that op arrives at the baseline and passes.
//
// DECLARED BEFORE THE FIRST RUN. Two baselines: OLD is the file as pushed at 51499557, NEW is the working tree's file.
//   clean tree    OLD exit 0 and prints "69 < 70"          NEW exit 0 and prints no "below baseline" line
//   one site added OLD exit 0 (the new site passes unseen)  NEW exit 1 with "catch-collapse] 70 > baseline 69"
// The planted text is assembled, not written, so this file is not itself a finding (the ratchet reads tracked .mjs files).
//
//   usage: node outbox/absence-baseline-lower-proof-2026-12-09.mjs [relay-root]    (from the repo root)

import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const RELAY = process.argv[2] || '../field-relay-nba';
const BASE = 'docs/absence-collapse-baseline.json';
const AT = '51499557';
const TARGET = 'scripts/lib/js-comments.mjs';
const PLANT = 'await page.screenshot({ path: screenshotPath, fullPage: false })' + '.catch(' + '() => {});';

let bad = 0;
function check(label, ok, detail) {
    if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ' - ' + detail : ''}`);
}

const dir = mkdtempSync(join(tmpdir(), 'abl-'));
const oldFile = join(dir, 'old-baseline.json');
writeFileSync(oldFile, execFileSync('git', ['show', `${AT}:${BASE}`], { encoding: 'utf8' }));

function run(baseline) {
    const r = spawnSync('node', ['scripts/check-absence-collapse.mjs', '.', RELAY, '--tracked',
        '--require=src/legacy/field.js', '--require=field-relay-nba/src/index.js',
        `--baseline=${baseline}`, `--baseline=${join(RELAY, BASE)}`], { encoding: 'utf8' });
    return { status: r.status, text: r.stdout + r.stderr };
}

const o0 = run(oldFile);
const n0 = run(BASE);
check(`clean tree, baseline as pushed at ${AT}`, o0.status === 0 && /below baseline: jubilant-bassoon flagged \[catch-collapse\] 69 < 70/.test(o0.text), `exit ${o0.status}`);
check('clean tree, lowered baseline', n0.status === 0 && !/below baseline/.test(n0.text), `exit ${n0.status}`);

const original = readFileSync(TARGET, 'utf8');
if (original.includes(PLANT)) {
    console.log(`NOT APPLIED: ${TARGET} already contains the planted text`);
    process.exit(1);
}
try {
    writeFileSync(TARGET, original + '\n' + PLANT + '\n');
    const applied = readFileSync(TARGET, 'utf8');
    check('planted text applied exactly once', applied !== original && applied.split(PLANT).length === 2);
    const o1 = run(oldFile);
    const n1 = run(BASE);
    check('one new site, baseline as pushed: passes unseen (the headroom)', o1.status === 0, `exit ${o1.status}`);
    check('one new site, lowered baseline: fails', n1.status !== 0 && /RATCHET FAILED: jubilant-bassoon flagged \[catch-collapse\] 70 > baseline 69/.test(n1.text), `exit ${n1.status}`);
} finally {
    writeFileSync(TARGET, original);
    check(`${TARGET} restored byte for byte`, readFileSync(TARGET, 'utf8') === original);
}
console.log(`\ncoverage: 4 ratchet runs (2 baselines x clean and one planted site), 1 file planted (${TARGET}), relay root ${RELAY}`);
console.log(bad ? `${bad} check(s) failed` : 'all checks as declared');
process.exit(bad ? 1 : 0);
