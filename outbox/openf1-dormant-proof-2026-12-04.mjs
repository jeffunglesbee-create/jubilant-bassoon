#!/usr/bin/env node
// Browser proof that the dormant flag does what smoke A756 says it does, on the real page: the page is built by scripts/build-bundle.mjs from the source BEFORE the change (src/legacy/field.js at --before-ref, HEAD by default) and from the
// working tree (AFTER), each is loaded in real Chromium several times, and the requests the page sends to api.openf1.org are counted from both (the CDP capture of scripts/layer3-cdp-capture.mjs).
//
//   node outbox/openf1-dormant-proof-2026-12-04.mjs [--loads N] [--before-ref <rev>] [--json-out <path>]        (from the repo root; PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH picks the Chromium)
//   Run before the commit that holds the flag, HEAD is the BEFORE source. Run after it, pass the commit's parent (the run kept in outbox/ used b3ae3286): with HEAD the control would see the dormant page and FAIL.
//
// Verified: 2026-12-04, method: this script, conditions: headless Chromium from the cloud container, the page served from loopback, api.openf1.org answered by a route with the vendor's own 404 body
// ({"detail":"No results found."}) and the allow-origin header, every other host aborted. It says nothing about the deployed page or about the vendor's live-window answer: the live check is the Layer 3 log
// after the deploy and a runner probe during a session window.
//
// EXPECTATIONS, declared from the mechanism BEFORE the first run (Rule 90 / Rule 100). The "before" half is the control: if the old source did not send the request, the "after" zero would prove nothing.
//   BEFORE: startOpenF1Engine() is called once at boot and asks fetchOpenF1CurrentSession() for /v1/sessions, and HEAD already holds the boot fix that makes the boot run once, so 1 request to api.openf1.org per load,
//           the sessions query, in every load.
//   AFTER:  startOpenF1Engine() returns at the gate: 0 requests to api.openf1.org in every load.
//   BOTH:   the ready sentinel (window._fieldDataReady) is set in every load, so a zero is not a page that failed to boot.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const REPO = process.cwd();
const argv = process.argv.slice(2);
const argOf = (name) => { const i = argv.indexOf(name); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : null; };
const LOADS = Number(argOf('--loads') || 3);
const BEFORE_REF = argOf('--before-ref') || 'HEAD';
const OUT = argOf('--json-out');
const { chromium } = createRequire(path.join(REPO, 'package.json'))('@playwright/test');
const { attachCapture } = await import(pathToFileURL(path.join(REPO, 'scripts', 'layer3-cdp-capture.mjs')).href);

function git(args) {
  const r = spawnSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
}

// A scratch copy of the repo's build inputs. build-bundle.mjs rewrites index.html IN PLACE, so it must never run in the repo itself.
function buildVariant(label, fieldJs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `ofd-${label}-`));
  for (const f of ['index.html', 'sw.js', 'field_utils.js', 'package.json']) fs.copyFileSync(path.join(REPO, f), path.join(dir, f));
  fs.cpSync(path.join(REPO, 'src'), path.join(dir, 'src'), { recursive: true });
  fs.cpSync(path.join(REPO, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(dir, 'node_modules'));
  fs.writeFileSync(path.join(dir, 'src', 'legacy', 'field.js'), fieldJs);
  const r = spawnSync(process.execPath, ['scripts/build-bundle.mjs'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0 || !/build-bundle: esbuild/.test(r.stdout)) throw new Error(`build of ${label} failed: ${r.stdout}${r.stderr}`);
  return dir;
}

const serve = (dir) => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const p = req.url.split('?')[0];
    const file = p === '/' || p === '/index.html' ? 'index.html' : p.replace(/^\//, '');
    const full = path.join(dir, file);
    if (!full.startsWith(dir) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
    res.end(fs.readFileSync(full));
  });
  server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` }));
});

async function loadOnce(browser, origin) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(origin)) return route.continue();
    if (u.startsWith('https://api.openf1.org/')) return route.fulfill({ status: 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"detail":"No results found."}' });
    return route.abort('failed');
  });
  const page = await ctx.newPage();
  const cap = await attachCapture(ctx, page, { match: /api\.openf1\.org/, t0: Date.now() });
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  const ready = await page.waitForFunction(() => !!window._fieldDataReady, null, { timeout: 30000 }).then(() => true, () => false);
  await page.waitForTimeout(6000); // the boot block's own timers fire inside this window; the OpenF1 call is made at boot, before it ends
  const rows = cap.summary().rows;
  await cap.detach();
  await ctx.close();
  return { ready, openf1Requests: rows.length, urls: rows.map((r) => r.url), statuses: rows.map((r) => (r.received ? r.received.status : r.outcome)) };
}

const BEFORE_SHA = git(['rev-parse', '--verify', `${BEFORE_REF}^{commit}`]).trim();
const exe = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : {});
const variants = [
  { id: 'before', source: git(['show', `${BEFORE_SHA}:src/legacy/field.js`]) },
  { id: 'after', source: fs.readFileSync(path.join(REPO, 'src', 'legacy', 'field.js'), 'utf8') },
];
const results = {};
for (const v of variants) {
  const dir = buildVariant(v.id, v.source);
  const { server, origin } = await serve(dir);
  const loads = [];
  for (let i = 0; i < LOADS; i++) loads.push(await loadOnce(browser, origin));
  server.close();
  results[v.id] = loads;
  for (const [i, l] of loads.entries()) console.log(`${v.id} load ${i + 1}: ready=${l.ready}, ${l.openf1Requests} request(s) to api.openf1.org [${l.statuses.join(',')}]${l.urls.length ? ' ' + l.urls.map((u) => u.replace('https://api.openf1.org', '')).join(' ') : ''}`);
}
await browser.close();

const all = (id, f) => results[id].every(f);
const checks = [
  [`BEFORE (the control): 1 request to api.openf1.org per load in ${LOADS} of ${LOADS} loads`, all('before', (l) => l.openf1Requests === 1)],
  [`BEFORE: that request is the sessions query, in ${LOADS} of ${LOADS} loads`, all('before', (l) => l.urls.length === 1 && /\/v1\/sessions\?/.test(l.urls[0]))],
  [`AFTER: 0 requests to api.openf1.org in ${LOADS} of ${LOADS} loads`, all('after', (l) => l.openf1Requests === 0)],
  [`BOTH: the page reached the ready sentinel in every load (${2 * LOADS} of ${2 * LOADS})`, all('before', (l) => l.ready) && all('after', (l) => l.ready)],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed += 1; }
const line = `coverage: ${LOADS} loads of the page built from ${BEFORE_SHA.slice(0, 8)} (${BEFORE_REF}) and ${LOADS} of the page built from the working tree, ${checks.length} checks, ${checks.length - failed} passed`;
console.log(`\n${line}`);
if (OUT) fs.writeFileSync(OUT, `${JSON.stringify({ verified: '2026-12-04', method: 'bundled page, headless Chromium, loopback server, OpenF1 stubbed 404', coverage: line, results, checks: checks.map(([name, ok]) => ({ name, ok })) }, null, 1)}\n`);
process.exit(failed === 0 ? 0 : 1);
