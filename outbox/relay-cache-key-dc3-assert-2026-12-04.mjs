#!/usr/bin/env node
// DC3 of field-relay-nba docs/CC-CMD-2026-12-04-relayfetch-cache-key.md, as a command: what Chromium recorded for the page's /fd/ requests on a runner, read from the two committed
// artifacts a layer-suites-probe run writes (probe B, layer3-dom-probe-*.json, and probe C, layer3-attribution-probe-*.json). The run's job log cannot be fetched from the sandbox
// (gh refuses it); the artifacts are on main byte for byte (the workflow's landing check), so the assertion reads them.
//
//   node outbox/relay-cache-key-dc3-assert-2026-12-04.mjs [--min-reps 5] [--require-colo IAD] <attribution.json> <dom.json>
//   exit 0 = every check passed (and, with --require-colo, every /fd/ row was answered at that colo); 1 = a check failed; 3 = every check passed but a row came from another colo
//   (INCONCLUSIVE: the failure was seen at IAD, so a pass elsewhere does not show the fix); 64 = usage.
//
// The checks (C1-C6), each stated so that it can fail for exactly one reason:
//   C1 capture      every page load of both artifacts completed AND carried a CDP capture (fdCdp present): a run with no capture cannot show "no failed request"
//   C2 reps         at least --min-reps f02 loads completed (an artifact cannot hold more f02 loads than it asked for, so this also pins what the dispatch asked)
//   C3 f02 clean    every f02 load is one F02 would pass with `0 failed request(s)`: completed, and no page `requestfailed` on a URL outside SOFT_FAIL_DOMAINS (read from
//                   field_browser.test.js, the source, not a copy)
//   C4 f02 saw it   at least max(1, --min-reps minus 2) f02 loads have a /fd/ request whose outcome is `responded`: zero failures with zero answers seen would be a vacuous pass.
//                   NOT every load. F02 stops watching 1003 ms after the request goes out (the request leaves at data-ready + about 2995 ms, the window is data-ready + 4000 ms); a relay
//                   cache miss took 1115 to 2439 ms (6 of 6) and a hit 17 to 150 ms (12 of 12) in the relay probe run 47282560356, so a load that landed on a miss is still pending when
//                   the capture ends (outcome `none`: neither failed nor answered, and it shows nothing either way). Loads of one variant were 12 s apart in run 47282563607 and the cache
//                   lifetime is 60 s, so five loads cross at most one lifetime boundary: at most two are misses. Revised AFTER run 47282563607 read FAIL (C4) on the first wording, "every f02
//                   load" (4 of 5, the fifth pending): the declaration was wrong about the mechanism, the page and the relay were not. The first reading is kept in
//                   outbox/relay-cache-key-dc3-lax-first-reading-2026-12-04.txt, and the changed check has its own mutation proof (outbox/relay-cache-key-dc3-assert-mutation-rev2-result-2026-12-04.txt).
//   C5 none failed  no /fd/ request in either artifact has outcome `failed`, and at least one was seen
//   C6 relay's own  at least one /fd/ request `responded`, and every one that did was status 200 with `x-field-proxy` present and `access-control-allow-origin: *`, which is what
//                   the relay's own answer carries and what the platform's raw fill of the vendor URL did not (run 47261068445: ACAO `http://localhost`, no stamp)
// Rule 91: the last lines print the denominators (artifacts, loads, f02 loads, /fd/ rows by outcome) and the colo(s) read from `cf-ray`.
import fs from 'node:fs';

const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf(name); if (i < 0) return dflt; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const minReps = Number(opt('--min-reps', '5'));
const requireColo = opt('--require-colo', null);
const files = argv;
const usage = (m) => { console.error(`usage: ${m}\n  node outbox/relay-cache-key-dc3-assert-2026-12-04.mjs [--min-reps 5] [--require-colo IAD] <attribution.json> <dom.json>`); process.exit(64); };
if (!Number.isInteger(minReps) || minReps < 1) usage('--min-reps must be a positive whole number');
if (files.length !== 2) usage('exactly two artifact files');

const src = fs.readFileSync('field_browser.test.js', 'utf8');
const m = src.match(/const SOFT_FAIL_DOMAINS = \[([\s\S]*?)\n\];/);
if (!m) usage('SOFT_FAIL_DOMAINS not found in field_browser.test.js');
const SOFT = [...m[1].matchAll(/^\s*'([^']+)'/gm)].map((x) => x[1]);
if (SOFT.length < 1) usage('SOFT_FAIL_DOMAINS parsed empty');
const soft = (url) => SOFT.some((d) => String(url).includes(d));

const arts = files.map((f) => ({ f, d: JSON.parse(fs.readFileSync(f, 'utf8')) }));
const attr = arts.find((a) => a.d.probe === 'layer3-attribution-probe');
const dom = arts.find((a) => a.d.probe === 'layer3-dom-probe');
if (!attr || !dom || attr === dom) usage('one attribution artifact and one dom artifact');

const loadsOf = (a) => (a.d.probe === 'layer3-dom-probe' ? a.d.cases : a.d.loads);
const all = [...loadsOf(attr), ...loadsOf(dom)];
const f02 = loadsOf(attr).filter((l) => l.variant === 'f02');
const rowsOf = (l) => (Array.isArray(l.fdCdp) ? l.fdCdp : []);
const rows = all.flatMap(rowsOf);
const n = (o) => rows.filter((r) => r.outcome === o).length;
const hdr = (r, name) => ((r.received && r.received.headers) || {})[name];
const colos = [...new Set(rows.map((r) => String(hdr(r, 'cf-ray') || ((r.extra && r.extra.headers) || {})['cf-ray'] || '').split('-').pop()).filter(Boolean))];
const rowColo = (r) => String(hdr(r, 'cf-ray') || ((r.extra && r.extra.headers) || {})['cf-ray'] || '').split('-').pop();

const checks = [];
const check = (id, name, ok, detail) => checks.push({ id, name, ok: !!ok, detail });

const attached = all.filter((l) => Array.isArray(l.fdCdp)).length;
const completed = all.filter((l) => l.ok).length;
check('C1', 'capture', attached === all.length && completed === all.length, `${completed} of ${all.length} page loads completed; the CDP capture was attached in ${attached} of ${all.length}`);

const f02Ok = f02.filter((l) => l.ok).length;
check('C2', 'reps', f02Ok >= minReps, `${f02Ok} of ${f02.length} f02 loads completed (>= ${minReps} required; the attribution artifact asked for ${attr.d.reps} loads per variant)`);

const f02Failures = (l) => (l.failed || []).filter((x) => !soft(x.url));
const f02Clean = f02.filter((l) => l.ok && f02Failures(l).length === 0);
check('C3', 'f02 clean', f02.length > 0 && f02Clean.length === f02.length, `${f02Clean.length} of ${f02.length} f02 loads had 0 failed request(s) outside SOFT_FAIL_DOMAINS (${SOFT.length} domains read from field_browser.test.js)`);

const minSeen = Math.max(1, minReps - 2);
const f02Saw = f02.filter((l) => rowsOf(l).some((r) => r.outcome === 'responded'));
check('C4', 'f02 saw it', f02.length > 0 && f02Saw.length >= minSeen, `${f02Saw.length} of ${f02.length} f02 loads recorded a /fd/ request that responded (>= ${minSeen} required; a load whose answer came after F02's window closed has no outcome and is not counted)`);

check('C5', 'none failed', rows.length > 0 && n('failed') === 0, `${n('failed')} of ${rows.length} /fd/ requests failed (${n('responded')} responded, ${n('none')} with no outcome)`);

const responded = rows.filter((r) => r.outcome === 'responded');
const own = responded.filter((r) => r.received && r.received.status === 200 && hdr(r, 'x-field-proxy') && hdr(r, 'access-control-allow-origin') === '*');
check('C6', "relay's own", responded.length > 0 && own.length === responded.length, `${own.length} of ${responded.length} responded /fd/ requests were status 200 with the relay's x-field-proxy stamp and access-control-allow-origin *`);

for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.id} ${c.name}: ${c.detail}`);
console.log(`coverage: ${arts.length} artifacts (${arts.map((a) => a.f.split('/').pop()).join(', ')}); ${all.length} page loads (${loadsOf(attr).length} attribution, ${loadsOf(dom).length} dom); ${f02.length} f02 loads; ${rows.length} /fd/ requests: ${n('failed')} failed, ${n('responded')} responded, ${n('none')} with no outcome`);
console.log(`colo(s) read from cf-ray: ${colos.join(', ') || 'none'}`);

const failed = checks.filter((c) => !c.ok).map((c) => c.id);
const offColo = requireColo ? rows.filter((r) => r.outcome !== 'none' && rowColo(r) !== requireColo).length : 0;
const verdict = failed.length ? `FAIL (${failed.join(' ')})` : offColo ? `INCONCLUSIVE (${offColo} of ${rows.length} /fd/ requests were not answered at ${requireColo})` : 'PASS';
console.log(`verdict: ${verdict}`);
process.exit(failed.length ? 1 : offColo ? 3 : 0);
