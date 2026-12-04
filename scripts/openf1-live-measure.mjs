#!/usr/bin/env node
// What does api.openf1.org answer to an UNAUTHENTICATED client around a live F1 session? One sample = five requests, paced, each recorded with its status, the headers that say who
// answered, a bounded body prefix and a shape. It exists for docs/CC-CMD-2026-12-04-layer3-adjacent-client-defects.md, Section 1: the fix design asks `sessions?session_key=latest`, and
// that CC-CMD says "measure before building" because nothing in hand shows what `latest` answers in the 30 minutes before a session, while one runs, or after it ends. The vendor says
// "Real-time data requires a paid subscription" and "Data is considered live from 30 minutes before a session starts until 30 minutes after it ends" (openf1.org FAQ and /docs, read 2026-12-04),
// so an unauthenticated 401, 402 or 403 inside that window is a possible answer too, and it would end the question before any picker is written. The sample asks the page's own engine
// calls (drivers, position, race_control) with `latest` in place of the session key it would have found, because their cost per poll is part of the same decision.
//
//   node scripts/openf1-live-measure.mjs --only-on=2026-12-04,2026-12-05,2026-12-06 --json-out <path>     one sample (what the scheduled workflow runs)
//   node scripts/openf1-live-measure.mjs --self-test                                                        no network
//   node scripts/openf1-live-measure.mjs --summarize <artifact.json>...                                     the samples already taken, one row per request
//   --now <iso>   overrides the clock (a dry run: the artifact records that it was overridden)
//
// Pacing: one request per 1.1 s, five requests a sample. OpenF1's free tier is "3 req/s and 30 req/min" (FAQ, read 2026-12-04); a sample uses 5 of the 30. It sends no key and no
// user-agent override: the question is what an anonymous client gets. Rule 45 flag for the owner, not assessed here: the same FAQ says "OpenF1 is intended for educational purposes,
// personal learning projects, research, and non-commercial fan engagement. For other use cases, please contact us".
//
// The session list below is the vendor's own, read 2026-12-04 through a web fetch of https://api.openf1.org/v1/sessions?date_start>=2026-12-04&date_start<=2026-12-07 (this sandbox
// cannot reach the host directly). It is the single reference for the phase of a sample; the vendor's answer to `sessions-window` is recorded next to it, so a changed schedule shows.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const BASE = 'https://api.openf1.org/v1';
export const PACE_MS = 1100;
export const CAP_BYTES = 65536;
export const TIMEOUT_MS = 15000;
export const LIVE_MARGIN_MS = 30 * 60 * 1000; // the vendor's own definition of "live": 30 minutes either side of a session
export const KEEP_HEADERS = ['content-type', 'content-length', 'retry-after', 'www-authenticate', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset', 'cf-cache-status', 'age', 'server'];

export const REFERENCE_SESSIONS = [
  { session_key: 11429, session_name: 'Practice 1', session_type: 'Practice', date_start: '2026-12-04T09:30:00+00:00', date_end: '2026-12-04T10:30:00+00:00' },
  { session_key: 11430, session_name: 'Practice 2', session_type: 'Practice', date_start: '2026-12-04T13:00:00+00:00', date_end: '2026-12-04T14:00:00+00:00' },
  { session_key: 11431, session_name: 'Practice 3', session_type: 'Practice', date_start: '2026-12-05T10:30:00+00:00', date_end: '2026-12-05T11:30:00+00:00' },
  { session_key: 11432, session_name: 'Qualifying', session_type: 'Qualifying', date_start: '2026-12-05T14:00:00+00:00', date_end: '2026-12-05T15:00:00+00:00' },
  { session_key: 11436, session_name: 'Race', session_type: 'Race', date_start: '2026-12-06T13:00:00+00:00', date_end: '2026-12-06T15:00:00+00:00' },
];

const oneLine = (e) => String((e && e.message) || e).split('\n')[0].slice(0, 200);
const minutes = (ms) => Math.round(ms / 6000) / 10; // one decimal
export const utcDate = (ms) => new Date(ms).toISOString().slice(0, 10);

// ── the phase of a moment relative to the sessions ───────────────────────────────────────────────────────────────────────────────────
// outside-before | lead-in (30 min before the start) | running | lead-out (30 min after the end) | outside-after. Both edges of each margin and both ends of a session belong to the
// inner phase. When no session's window holds the moment, the NEAREST session is named, so a sample far from any session still says how far.
export function phaseOf(nowMs, sessions) {
  const spans = sessions.map((s) => ({ s, start: Date.parse(s.date_start), end: Date.parse(s.date_end) }));
  const gap = (x) => (nowMs < x.start ? x.start - nowMs : nowMs > x.end ? nowMs - x.end : 0);
  const inWindow = spans.filter((x) => nowMs >= x.start - LIVE_MARGIN_MS && nowMs <= x.end + LIVE_MARGIN_MS);
  const pool = inWindow.length > 0 ? inWindow : spans;
  const pick = pool.reduce((best, x) => (gap(x) < gap(best) || (gap(x) === gap(best) && x.start < best.start) ? x : best));
  let phase;
  if (nowMs < pick.start - LIVE_MARGIN_MS) phase = 'outside-before';
  else if (nowMs < pick.start) phase = 'lead-in';
  else if (nowMs <= pick.end) phase = 'running';
  else if (nowMs <= pick.end + LIVE_MARGIN_MS) phase = 'lead-out';
  else phase = 'outside-after';
  return { phase, session: { session_key: pick.s.session_key, session_name: pick.s.session_name }, minutesFromStart: minutes(nowMs - pick.start), minutesToEnd: minutes(pick.end - nowMs) };
}

export function onlyOn(nowMs, dates) { return dates.includes(utcDate(nowMs)); }

// ── the five requests of a sample ───────────────────────────────────────────────────────────────────────────────────────────────────
// sessions-latest and sessions-window are what the fix design depends on; drivers, position and race_control are the engine's own calls (field.js fetchOpenF1Drivers, fetchOpenF1Positions,
// fetchOpenF1RaceControl) with `latest` for the key. The engine's position call carries NO date filter: its weight per poll is one of the things measured.
export function buildRequests(nowMs) {
  const day = (n) => utcDate(nowMs + n * 86400000);
  const since = new Date(nowMs - 10 * 60000).toISOString();
  return [
    { id: 'sessions-latest', url: `${BASE}/sessions?session_key=latest` },
    { id: 'sessions-window', url: `${BASE}/sessions?date_start>=${day(-1)}&date_start<=${day(2)}` },
    { id: 'drivers-latest', url: `${BASE}/drivers?session_key=latest` },
    { id: 'position-latest', url: `${BASE}/position?session_key=latest` },
    { id: 'race-control-latest', url: `${BASE}/race_control?session_key=latest&date>=${since}` },
  ];
}

export function pickHeaders(h) {
  const out = {};
  for (const k of KEEP_HEADERS) {
    const v = h.get(k);
    if (v !== null) out[k] = String(v).slice(0, 120);
  }
  return out;
}

// What a body is made of. `complete` is false for a body read only up to the cap: its length is then unknown, not zero.
export function shapeOf(text, complete) {
  if (text === '') return { kind: 'empty' };
  if (!complete) return { kind: 'truncated', prefix: text.slice(0, 120) };
  let v;
  try { v = JSON.parse(text); } catch { return { kind: 'text', prefix: text.slice(0, 120) }; }
  if (Array.isArray(v)) return v.length === 0 ? { kind: 'array', length: 0 } : { kind: 'array', length: v.length, firstRow: v[0], lastRow: v[v.length - 1] };
  if (v !== null && typeof v === 'object') return { kind: 'object', keys: Object.keys(v).slice(0, 12), detail: typeof v.detail === 'string' ? v.detail.slice(0, 160) : null };
  return { kind: 'text', prefix: String(v).slice(0, 120) };
}

// Reads a body up to the cap and stops: the engine's position call has no date filter, so a live session's body can be megabytes. `bytesRead` can exceed the cap by one chunk.
export async function readCapped(res, cap) {
  if (!res.body) return { text: '', bytesRead: 0, truncated: false };
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    got += value.length;
    if (got > cap) { truncated = true; await reader.cancel(); break; }
  }
  return { text: Buffer.concat(chunks).subarray(0, cap).toString('utf8'), bytesRead: got, truncated };
}

async function ask(req, fetchFn, nowFn) {
  const sentAt = nowFn();
  const row = { id: req.id, url: req.url, queriedAtUtc: new Date(sentAt).toISOString() };
  try {
    const res = await fetchFn(req.url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/json' } });
    const body = await readCapped(res, CAP_BYTES);
    Object.assign(row, {
      responded: true, status: res.status, ok: res.status >= 200 && res.status < 300, headers: pickHeaders(res.headers),
      bytesRead: body.bytesRead, truncated: body.truncated, bodyPrefix: body.text.slice(0, 240), shape: shapeOf(body.text, !body.truncated), elapsedMs: nowFn() - sentAt,
    });
  } catch (e) {
    Object.assign(row, { responded: false, ok: false, error: oneLine(e), elapsedMs: nowFn() - sentAt });
  }
  return row;
}

export async function runMeasure({ nowMs, fetchFn, sleepFn, nowFn }) {
  const rows = [];
  const reqs = buildRequests(nowMs);
  for (let i = 0; i < reqs.length; i += 1) {
    if (i > 0) await sleepFn(PACE_MS);
    rows.push(await ask(reqs[i], fetchFn, nowFn));
  }
  return rows;
}

// A sample is complete when every request got an HTTP response, of any status: a 401 or a 429 is the answer being measured. An empty sample is not complete.
export const completeOf = (rows) => rows.length > 0 && rows.every((r) => r.responded);

export function coverageLine(rows, ph) {
  const responded = rows.filter((r) => r.responded).length;
  const ok = rows.filter((r) => r.ok).length;
  const latest = rows.find((r) => r.id === 'sessions-latest');
  const lat = latest ? (latest.responded ? String(latest.status) : 'no answer') : 'not asked';
  return `coverage: ${responded} of ${rows.length} requests got an HTTP response (${ok} with 2xx); phase ${ph.phase} (${ph.session.session_name}, ${ph.minutesFromStart} min from its start); sessions-latest: ${lat}`;
}

// One row per request of each artifact, with what the decision needs: the phase, the status, and for `sessions-latest` whether the row it returned is the reference session of that phase.
export function summaryRows(artifacts) {
  const out = [];
  for (const a of artifacts) {
    for (const r of a.requests) {
      let note = '';
      if (r.responded && r.ok && r.shape.kind === 'array' && r.id === 'sessions-latest' && r.shape.length > 0) {
        const got = r.shape.firstRow.session_key;
        note = `latest=${got} ${got === a.phase.session.session_key ? '= the reference session of this phase' : '!= the reference session of this phase'}`;
      } else if (r.responded && r.ok && r.shape.kind === 'array') note = `${r.shape.length} rows${r.truncated ? '+' : ''}`;
      else if (r.responded && r.shape.kind === 'object') note = r.shape.detail === null ? `keys ${r.shape.keys.join(',')}` : r.shape.detail;
      else if (!r.responded) note = r.error;
      out.push(`${a.queriedAtUtc.slice(5, 16)}Z ${a.phase.phase.padEnd(14)} ${a.phase.session.session_name.padEnd(11)} ${r.id.padEnd(20)} ${r.responded ? String(r.status) : 'NONE'.padEnd(3)}  ${r.truncated ? `>=${r.bytesRead}B` : `${r.bytesRead === undefined ? '-' : r.bytesRead}B`.padEnd(9)} ${note}`);
    }
  }
  return out;
}

// ── self-test (no network) ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const MIN = 60000;
async function selfTest() {
  let pass = 0;
  let fail = 0;
  const check = (name, cond, detail) => { if (cond) { pass += 1; console.log(`PASS  ${name}`); } else { fail += 1; console.log(`FAIL  ${name}${detail ? `  [${detail}]` : ''}`); } };
  const S = Date.parse('2026-12-05T14:00:00Z');
  const E = Date.parse('2026-12-05T15:00:00Z');
  const at = (ms) => phaseOf(ms, REFERENCE_SESSIONS).phase;

  check('phaseOf: 31 minutes before the start is outside-before', at(S - 31 * MIN) === 'outside-before', at(S - 31 * MIN));
  check('phaseOf: exactly 30 minutes before the start is lead-in (the margin is inclusive)', at(S - 30 * MIN) === 'lead-in', at(S - 30 * MIN));
  check('phaseOf: 25 minutes before the start is lead-in', at(S - 25 * MIN) === 'lead-in', at(S - 25 * MIN));
  check('phaseOf: exactly the start is running', at(S) === 'running', at(S));
  check('phaseOf: exactly the end is running (the end is inclusive)', at(E) === 'running', at(E));
  check('phaseOf: 20 minutes after the end is lead-out', at(E + 20 * MIN) === 'lead-out', at(E + 20 * MIN));
  check('phaseOf: exactly 30 minutes after the end is lead-out, 31 is outside-after', at(E + 30 * MIN) === 'lead-out' && at(E + 31 * MIN) === 'outside-after', `${at(E + 30 * MIN)} / ${at(E + 31 * MIN)}`);
  const far = phaseOf(Date.parse('2026-12-05T20:00:00Z'), REFERENCE_SESSIONS);
  check('phaseOf: between sessions it names the NEAREST one (Qualifying, 5 h after its end), not the first or the last', far.session.session_name === 'Qualifying' && far.phase === 'outside-after' && far.minutesFromStart === 360, JSON.stringify(far));
  const early = phaseOf(Date.parse('2026-12-04T03:00:00Z'), REFERENCE_SESSIONS);
  check('phaseOf: before the first session of the weekend it names Practice 1 as outside-before', early.session.session_name === 'Practice 1' && early.phase === 'outside-before', JSON.stringify(early));
  const gapSessions = [{ session_key: 1, session_name: 'A', date_start: '2026-12-05T10:00:00Z', date_end: '2026-12-05T10:30:00Z' }, { session_key: 2, session_name: 'B', date_start: '2026-12-05T11:00:00Z', date_end: '2026-12-05T12:00:00Z' }];
  check('phaseOf: where two windows overlap it names the session the moment is nearest to', phaseOf(Date.parse('2026-12-05T10:50:00Z'), gapSessions).session.session_name === 'B' && phaseOf(Date.parse('2026-12-05T10:35:00Z'), gapSessions).session.session_name === 'A');

  check('onlyOn: a time on a listed UTC date is accepted, the first minute of the next UTC date is not', onlyOn(Date.parse('2026-12-04T23:59:00Z'), ['2026-12-04']) && !onlyOn(Date.parse('2026-12-05T00:00:00Z'), ['2026-12-04']));
  check('onlyOn: a date that is not listed is refused', !onlyOn(Date.parse('2027-12-04T09:00:00Z'), ['2026-12-04', '2026-12-05', '2026-12-06']));

  check('shapeOf: an array reads its length, first and last row', JSON.stringify(shapeOf('[{"a":1},{"a":2},{"a":3}]', true)) === JSON.stringify({ kind: 'array', length: 3, firstRow: { a: 1 }, lastRow: { a: 3 } }));
  check('shapeOf: an empty array reads length 0 and no rows', JSON.stringify(shapeOf('[]', true)) === JSON.stringify({ kind: 'array', length: 0 }));
  check('shapeOf: an object body reads its keys and its detail', JSON.stringify(shapeOf('{"detail":"No results found."}', true)) === JSON.stringify({ kind: 'object', keys: ['detail'], detail: 'No results found.' }));
  check('shapeOf: a body that is not JSON reads as text, an empty one as empty', shapeOf('<html>', true).kind === 'text' && shapeOf('', true).kind === 'empty');
  check('shapeOf: a body read only to the cap is truncated and claims no length', shapeOf('[{"a":1},', false).kind === 'truncated' && shapeOf('[{"a":1},', false).length === undefined);

  const big = new Response(new ReadableStream({ start(c) { for (let i = 0; i < 10; i += 1) c.enqueue(new Uint8Array(10000).fill(97)); c.close(); } }));
  const cut = await readCapped(big, 25000);
  check('readCapped: a 100000-byte body is read to the cap and one chunk past it, and is flagged truncated', cut.truncated === true && cut.bytesRead === 30000 && cut.text.length === 25000, JSON.stringify({ t: cut.truncated, b: cut.bytesRead, l: cut.text.length }));
  const small = await readCapped(new Response('[1,2]'), 25000);
  check('readCapped: a small body is read whole and is not flagged', small.truncated === false && small.text === '[1,2]' && small.bytesRead === 5);

  const sleeps = [];
  const clock = { t: Date.parse('2026-12-05T14:22:00Z') };
  const scripted = [
    () => new Response('[{"session_key":11432,"session_name":"Qualifying","date_start":"2026-12-05T14:00:00+00:00","date_end":"2026-12-05T15:00:00+00:00"}]', { status: 200, headers: { 'content-type': 'application/json', 'x-secret': 'no' } }),
    () => new Response('{"detail":"Real-time data requires a subscription"}', { status: 401, headers: { 'www-authenticate': 'Bearer' } }),
    () => { throw new TypeError('fetch failed'); },
    () => new Response('[]', { status: 200 }),
    () => new Response('{"detail":"Rate limit exceeded. Max 3 requests/second."}', { status: 429, headers: { 'retry-after': '1' } }),
  ];
  let n = 0;
  const rows = await runMeasure({ nowMs: clock.t, fetchFn: async () => scripted[n++](), sleepFn: async (ms) => { sleeps.push(ms); }, nowFn: () => clock.t });
  check('runMeasure: five rows in the order of the five requests', rows.map((r) => r.id).join() === 'sessions-latest,sessions-window,drivers-latest,position-latest,race-control-latest', rows.map((r) => r.id).join());
  check('runMeasure: paced, one sleep of PACE_MS between each pair of requests and none before the first', sleeps.length === 4 && sleeps.every((m) => m === PACE_MS), JSON.stringify(sleeps));
  check('runMeasure: a 401 is recorded as a response with its status and body, not as success and not as an error', rows[1].responded === true && rows[1].status === 401 && rows[1].ok === false && rows[1].shape.detail === 'Real-time data requires a subscription' && rows[1].headers['www-authenticate'] === 'Bearer', JSON.stringify(rows[1]));
  check('runMeasure: a thrown fetch becomes a row with the error and responded false, and the sample goes on', rows[2].responded === false && rows[2].error === 'fetch failed' && rows[3].status === 200, JSON.stringify(rows[2]));
  check('runMeasure: only allow-listed headers are kept', rows[0].headers['x-secret'] === undefined && rows[0].headers['content-type'] === 'application/json' && rows[4].headers['retry-after'] === '1', JSON.stringify(rows[0].headers));
  const ph = phaseOf(clock.t, REFERENCE_SESSIONS);
  const line = coverageLine(rows, ph);
  check('coverageLine: counts responses and 2xx separately (4 responses, 2 with 2xx), and names the phase and the status of sessions-latest', line.startsWith('coverage: 4 of 5 requests got an HTTP response (2 with 2xx)') && line.includes('phase running (Qualifying, 22 min from its start)') && line.endsWith('sessions-latest: 200'), line);
  const sum = summaryRows([{ queriedAtUtc: '2026-12-05T14:22:00.000Z', phase: ph, requests: rows }]);
  check('summaryRows: one line per request, and sessions-latest says it is the reference session of the phase', sum.length === 5 && sum[0].includes('latest=11432 = the reference session of this phase') && sum[1].includes('Real-time data requires a subscription') && sum[2].includes('fetch failed'), sum.join(' | '));

  check('completeOf: complete only when every request got a response, whatever its status; one error or an empty sample is not', completeOf([{ responded: true }, { responded: true }]) && !completeOf([{ responded: true }, { responded: false }]) && !completeOf([]));
  const dry = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--only-on=2026-12-04,2026-12-05,2026-12-06', '--now', '2026-12-09T10:00:00Z'], { encoding: 'utf8', timeout: 20000 });
  check('main: a day that is not listed asks 0 requests, exits 0 and says so (this run made no request)', dry.status === 0 && dry.stdout.includes('2026-12-09 is not one of') && dry.stdout.includes('asked 0 requests') && dry.stdout.includes('coverage: 0 of 0 requests asked'), `status ${dry.status}: ${dry.stdout.slice(0, 160)}`);

  const reqs = buildRequests(Date.parse('2026-12-05T14:22:00Z'));
  check('buildRequests: the sessions window runs from yesterday to two days on, race_control asks since 10 minutes ago, and position carries no date filter (as the engine sends it)',
    reqs[1].url.endsWith('sessions?date_start>=2026-12-04&date_start<=2026-12-07') && reqs[4].url.endsWith('race_control?session_key=latest&date>=2026-12-05T14:12:00.000Z') && reqs[3].url.endsWith('position?session_key=latest'), reqs.map((r) => r.url).join(' '));

  console.log(`coverage: self-test ran ${pass + fail} checks; ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

// ── CLI ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function main() {
  const argv = process.argv.slice(2);
  const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
  if (argv.includes('--self-test')) return selfTest();
  const sumIdx = argv.indexOf('--summarize');
  if (sumIdx >= 0) {
    const files = argv.slice(sumIdx + 1).filter((f) => !f.startsWith('--')).sort();
    const artifacts = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
    for (const l of summaryRows(artifacts)) console.log(l);
    console.log(`coverage: ${artifacts.length} samples read from ${files.length} files`);
    return process.exit(0);
  }
  const nowArg = flag('--now');
  const nowMs = nowArg ? Date.parse(nowArg) : Date.now();
  const onlyArg = argv.find((a) => a.startsWith('--only-on='));
  if (onlyArg) {
    const dates = onlyArg.slice('--only-on='.length).split(',');
    if (!onlyOn(nowMs, dates)) {
      console.log(`openf1-live-measure: ${utcDate(nowMs)} is not one of ${dates.join(', ')}: asked 0 requests`);
      console.log('coverage: 0 of 0 requests asked (outside the measured days)');
      return process.exit(0);
    }
  }
  const ph = phaseOf(nowMs, REFERENCE_SESSIONS);
  const startedAt = Date.now();
  const rows = await runMeasure({ nowMs, fetchFn: fetch, sleepFn: (ms) => new Promise((r) => setTimeout(r, ms)), nowFn: () => (nowArg ? nowMs + (Date.now() - startedAt) : Date.now()) });
  const line = coverageLine(rows, ph);
  const result = {
    probe: 'openf1-live-measure', queriedAtUtc: new Date(nowMs).toISOString(), clockOverridden: !!nowArg,
    runner: { event: process.env.GITHUB_EVENT_NAME ? process.env.GITHUB_EVENT_NAME : null, runId: process.env.GITHUB_RUN_ID ? process.env.GITHUB_RUN_ID : null, sha: process.env.GITHUB_SHA ? process.env.GITHUB_SHA : null },
    referenceSessions: { readAt: '2026-12-04', method: 'web fetch of https://api.openf1.org/v1/sessions?date_start>=2026-12-04&date_start<=2026-12-07', rows: REFERENCE_SESSIONS },
    phase: ph, requests: rows, coverage: line, complete: completeOf(rows),
  };
  for (const l of summaryRows([result])) console.log(l);
  console.log(line);
  const out = flag('--json-out');
  if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`); }
  return process.exit(result.complete ? 0 : 2);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
