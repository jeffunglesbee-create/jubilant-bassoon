// Rule 90 for scripts/v2-streams-census.mjs's judge: each mutant of a COPY must turn exactly its declared self-test cases red (declared here, from the mechanism, before the first run).
// ABORTS unless each anchor occurs once and changes the text. Prints its coverage.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const SRC = fs.readFileSync('scripts/v2-streams-census.mjs', 'utf8');
const CASES = ['an answering body is counted', 'a label equal to an SR name resolves, with the games that carry it', 'a near name does not resolve (DAZN IND is not DAZN)', 'a 403 is not an answer', 'a 200 without a games array is not an answer', 'a null body is not an answer', 'an empty slate is an answer with 0 games', 'a game with an empty streams array is not counted as carrying a bundle', 'a stream with no label is not a label'];
const M = [
  { id: 'M1', what: 'a non-200 status still answers', from: 'if (status !== 200 || !body || !Array.isArray(body.games)) return row;', to: 'if (!body || !Array.isArray(body.games)) return row;', red: [3] },
  { id: 'M2', what: 'a body without a games array still answers', from: 'if (status !== 200 || !body || !Array.isArray(body.games)) return row;', to: 'if (status !== 200 || !body) return row;', red: [4] },
  { id: 'M3', what: 'a null body still answers', from: 'if (status !== 200 || !body || !Array.isArray(body.games)) return row;', to: 'if (status !== 200) return row;', red: [4, 5] },
  { id: 'M4', what: 'a label resolves when it merely starts with an SR name', from: 'SR[x][0] === label)', to: 'label.startsWith(SR[x][0]))', red: [1, 2] },
  { id: 'M5', what: 'an empty streams array counts as a bundle', from: 'if (Array.isArray(g && g.streams) && g.streams.length) row.withStreams += 1;', to: 'if (Array.isArray(g && g.streams)) row.withStreams += 1;', red: [0, 7] },
  { id: 'M6', what: 'a stream with no label becomes a label', from: "if (s && typeof s.label === 'string' && s.label) seen.set", to: 'if (s) seen.set', red: [8] },
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v2census-'));
let applied = 0, asDeclared = 0;
for (const m of M) {
  const n = SRC.split(m.from).length - 1;
  if (n !== 1) { console.error(`ABORT ${m.id}: anchor occurs ${n} times`); process.exit(3); }
  const text = SRC.replace(m.from, () => m.to);
  if (text === SRC) { console.error(`ABORT ${m.id}: nothing changed`); process.exit(3); }
  applied += 1;
  const f = path.join(dir, `${m.id}.mjs`);
  fs.writeFileSync(f, text);
  const r = spawnSync(process.execPath, [f, '--self-test'], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const red = CASES.map((c, i) => (out.includes(`FAIL  ${c}`) ? i : -1)).filter((i) => i >= 0);
  const ok = JSON.stringify(red) === JSON.stringify(m.red) && r.status !== 0;
  if (ok) asDeclared += 1;
  console.log(`${m.id} ${ok ? 'AS-DECLARED' : 'MISMATCH   '} ${m.what}: declared red [${m.red}], observed red [${red}], exit ${r.status}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`coverage: ${asDeclared} of ${M.length} mutants as declared (${M.length - applied} not applied); the control self-test is run first by the caller`);
process.exit(asDeclared === M.length ? 0 : 1);
