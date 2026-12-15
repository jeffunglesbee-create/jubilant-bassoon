#!/usr/bin/env node
// check-prototype-deployed.mjs: is the Story Portal block that field-laboratory and the relay verified the one the SITE serves?
// prototype.html ships only by a deploy-gate.yml dispatch, so "the repository's page passed" does not say what the site serves (Rule 61: source -> relay -> page -> DOM, and the page is a copy).
//
//   node scripts/check-prototype-deployed.mjs --url https://jubilant-bassoon.jeffunglesbee.workers.dev/prototype.html [--out outbox/prototype-deployed-<stamp>]
//   node scripts/check-prototype-deployed.mjs --file <path>      the same rows on a local file (used to show the rows go red on the page as it was before)
//
// Rows: D1 the page was read (HTTP 200 for a URL); D2 it asks the relay's /v2/gio; D3 it carries renderPortalGio; D4 it no longer carries the client-side assembly (updatePortalGio, gioParts, archive?.briefs);
// D5 (url mode) it is byte-identical to the repository's prototype.html at the commit the run checked out (sha256 of both printed either way).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
const url = arg('--url'), file = arg('--file'), out = arg('--out');
if (!url && !file) { console.error('need --url or --file'); process.exit(2); }

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
let body, status = null, source;
if (url) {
  const r = await fetch(url, { headers: { 'cache-control': 'no-cache' } });
  status = r.status; body = Buffer.from(await r.arrayBuffer()); source = url;
} else { body = fs.readFileSync(file); source = file; }
const text = body.toString('utf8');
const repo = fs.readFileSync(path.join(ROOT, 'prototype.html'));

const rows = [];
const has = (id, ok, detail) => rows.push({ id, ok: Boolean(ok), detail });
has('D1 the page was read', url ? status === 200 && text.length > 1000 : text.length > 1000, url ? `HTTP ${status}, ${body.length} bytes` : `${body.length} bytes`);
has('D2 it asks the relay for /v2/gio', /\/v2\/gio\?sport=/.test(text), `${(text.match(/\/v2\/gio/g) || []).length} occurrence(s)`);
has('D3 it carries renderPortalGio', text.includes('renderPortalGio'), '');
has('D4 it no longer assembles the block itself', !/updatePortalGio|gioParts|archive\?\.briefs/.test(text), (text.match(/updatePortalGio|gioParts|archive\?\.briefs/g) || []).join(', ') || 'none');
if (url) has('D5 it is byte-identical to the repository page', sha(body) === sha(repo), `site ${sha(body).slice(0, 16)}, repository ${sha(repo).slice(0, 16)}`);

const lines = [`prototype.html as served: ${source}`, `sha256 ${sha(body)}  (repository ${sha(repo)})`, ''];
for (const r of rows) lines.push(`${r.ok ? 'ok  ' : 'RED '} ${r.id}${r.detail ? `   (${r.detail})` : ''}`);
const bad = rows.filter(r => !r.ok).length;
lines.push('', `check-prototype-deployed: ${rows.length - bad} of ${rows.length} rows pass`, bad ? 'FAIL' : 'PASS');
console.log(lines.join('\n'));
if (out) { fs.mkdirSync(path.dirname(path.resolve(ROOT, out)), { recursive: true }); fs.writeFileSync(path.resolve(ROOT, out + '.txt'), lines.join('\n') + '\n'); }
process.exit(bad ? 1 : 0);
