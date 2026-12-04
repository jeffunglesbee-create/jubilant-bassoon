// Independent of the harness: what does phaseOf return at Qualifying-start minus 31 minutes, unmutated and under M7 / M8? (no pass/fail logic, just the values)
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const SRC = fs.readFileSync(process.argv[2], 'utf8');
const edits = {
  control: [],
  M7: [['const pool = inWindow.length > 0 ? inWindow : spans;', 'const pool = inWindow.length > 0 ? inWindow : [spans[0]];']],
  M8: [['(gap(x) < gap(best) || (gap(x) === gap(best)', '(gap(x) > gap(best) || (gap(x) === gap(best)']],
};
const MIN = 60000; const S = Date.parse('2026-12-05T14:00:00Z');
for (const [name, es] of Object.entries(edits)) {
  let t = SRC; for (const [a, b] of es) { if (t.split(a).length !== 2) throw new Error(`anchor not unique: ${a}`); t = t.replace(a, () => b); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `p31-${name}-`)); const f = path.join(dir, 'm.mjs'); fs.writeFileSync(f, t);
  const m = await import(pathToFileURL(f).href);
  const moment = new Date(S - 31 * MIN).toISOString();
  const r = m.phaseOf(S - 31 * MIN, m.REFERENCE_SESSIONS);
  const inWin = m.REFERENCE_SESSIONS.filter((s) => (S - 31 * MIN) >= Date.parse(s.date_start) - m.LIVE_MARGIN_MS && (S - 31 * MIN) <= Date.parse(s.date_end) + m.LIVE_MARGIN_MS).map((s) => s.session_name);
  console.log(`${name.padEnd(8)} moment ${moment}  windows holding it: [${inWin.join(',')}]  -> phase=${r.phase} session=${r.session.session_name}`);
}
