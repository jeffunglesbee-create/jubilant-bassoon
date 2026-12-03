// Evidence for docs/CC-CMD-2026-12-03-deploy-rolled-drama-profiles.md, not a gate.
// Compares the NFL_DRAMA_PROFILES block read from the DEPLOYED page with team_drama_profiles_nfl.json at a git ref,
// team by team, and prints how many teams it checked in the same line as the result (Rule 91).
//
//   node outbox/drama-deploy-live-compare-2026-12-03.mjs outbox/drama-deploy-live-read-2026-12-03.json HEAD a2ed4fa7
//   node outbox/drama-deploy-live-compare-2026-12-03.mjs outbox/drama-deploy-live-read-2026-12-03.json --self-test
//
// The first argument is the object the headless browser returned ({ ..., profiles: { KC: 57.6, ... } }).
// Run it from the repository root: the refs are read with `git show <ref>:team_drama_profiles_nfl.json`.
// --self-test breaks a copy of the read five ways (Rule 90); every break must be reported, naming its team.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const compare = (live, committed) => {
  const teams = [...new Set([...Object.keys(live), ...Object.keys(committed)])].sort();
  const problems = [];
  for (const t of teams) {
    if (!(t in live)) problems.push(`${t}: missing from the deployed block`);
    else if (!(t in committed)) problems.push(`${t}: in the deployed block, not in the committed file`);
    else if (live[t] !== committed[t]) problems.push(`${t}: deployed ${live[t]}, committed ${committed[t]}`);
  }
  return { checked: teams.length, problems };
};

const [readPath, ...refs] = process.argv.slice(2);
if (!readPath || refs.length === 0) {
  console.error('usage: node drama-deploy-live-compare-2026-12-03.mjs <live-read.json> <git-ref>... | --self-test');
  process.exit(2);
}
const read = JSON.parse(fs.readFileSync(readPath, 'utf8'));
const live = read.profiles;
if (!live || typeof live !== 'object') {
  console.error('the read has no profiles object');
  process.exit(2);
}

let failed = false;

if (refs[0] === '--self-test') {
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clean = compare(clone(live), clone(live));
  const cleanOk = clean.problems.length === 0 && clean.checked === Object.keys(live).length;
  console.log(`clean copy against itself: checked ${clean.checked} of ${Object.keys(live).length} teams, ${clean.problems.length} differ -> ${cleanOk ? 'ok' : 'WRONG'}`);
  if (!cleanOk) failed = true;
  const breaks = [
    ['KC put back to its pre-roll value 56.2', (p) => { p.KC = 56.2; }, 'KC'],
    ['CHI removed', (p) => { delete p.CHI; }, 'CHI'],
    ['MIN moved by 0.1', (p) => { p.MIN = Math.round((p.MIN + 0.1) * 10) / 10; }, 'MIN'],
    ['a 33rd team added', (p) => { p.XXX = 50; }, 'XXX'],
    ['ATL and CHI swapped', (p) => { [p.ATL, p.CHI] = [p.CHI, p.ATL]; }, 'ATL'],
  ];
  for (const [label, apply, team] of breaks) {
    const broken = clone(live);
    apply(broken);
    if (JSON.stringify(broken) === JSON.stringify(live)) {
      console.log(`${label}: NOT APPLIED (the break changed nothing)`);
      failed = true;
      continue;
    }
    const r = compare(broken, clone(live));
    const caught = r.problems.some((p) => p.startsWith(`${team}:`));
    console.log(`${label}: ${caught ? 'CAUGHT' : 'NOT CAUGHT'} (${r.problems.length} differ; ${r.problems[0] ?? 'none'})`);
    if (!caught) failed = true;
  }
  console.log(failed ? 'SELF-TEST FAILED' : `self-test: ${breaks.length} of ${breaks.length} breaks caught, clean copy passes`);
} else {
  const sha = (ref) => execFileSync('git', ['rev-parse', '--short=8', ref], { encoding: 'utf8' }).trim();
  for (const ref of refs) {
    const committed = JSON.parse(execFileSync('git', ['show', `${ref}:team_drama_profiles_nfl.json`], { encoding: 'utf8' }));
    const r = compare(live, committed);
    console.log(`deployed page vs team_drama_profiles_nfl.json at ${ref} (${sha(ref)}): checked ${r.checked} teams (${Object.keys(committed).length} in the committed file, ${Object.keys(live).length} in the deployed block), ${r.problems.length} differ${r.problems.length ? ': ' + r.problems.join('; ') : ''}`);
    if (r.problems.length > 0 || r.checked !== 32) failed = true;
  }
  console.log(`from the read itself: matched ${read.matched}, occurrences of the assignment ${read.occurrences}, teams ${read.teams}, old KC 56.2 present ${read.hasOldKC}; KC ${live.KC}, CHI ${live.CHI}, ATL ${live.ATL}, MIN ${live.MIN}`);
  if (read.matched !== true || read.occurrences !== 1 || read.teams !== 32 || read.hasOldKC !== false) failed = true;
  console.log(failed ? 'FAILED' : 'PASS');
}
process.exit(failed ? 1 : 0);
