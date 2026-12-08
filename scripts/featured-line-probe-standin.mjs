#!/usr/bin/env node
// A designed stand-in for the deployed page, so scripts/featured-line-probe.mjs can be dry-run where the deployed page is not reachable (the session sandbox's proxy refuses it).
//
//   node scripts/featured-line-probe-standin.mjs [featured|noline] [port] [path to an index.html]      (defaults: featured, 8765, ./index.html)
//
// Serves `/` (the page's own <style> block, a Right Now section, one featured card with or without a drama line, one unfeatured card with a line, `_fieldDataReady` and SW_VERSION set) and `/sw.js`
// (the repo's). It is NOT the page: no data, no renderer, no relay; what it shows is only what the page's stylesheet does to those classes at four viewports. Pointing the third argument at an older
// index.html (`git show 188cee9c:index.html > /tmp/before.html`) serves the stylesheet from before Q1 (a) and Q2 (a): the probe must then read not-as-designed at L1, L2 and T2 and two not-all rules.
import http from 'node:http';
import fs from 'node:fs';

const mode = process.argv[2] || 'featured';
const port = Number(process.argv[3] || 8765);
const html = fs.readFileSync(process.argv[4] || 'index.html', 'utf8');
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)][0][1];
const sw = fs.readFileSync('sw.js', 'utf8');
const swVersion = (sw.match(/const SW_VERSION = '([^']+)'/) || [])[1];
const card = (cls, line) => `<div class="game-card${cls}"><div class="card-accent"></div><div class="card-body"><div>teams</div>${line ? '<div class="card-drama-line">Islanders 0–0 Avalanche · underway · P1 17:42</div>' : ''}</div></div>`;
const body = `<section id="field-right-now"><div id="rn-cards">Right Now</div></section>${card(' rn-featured', mode !== 'noline')}${card('', true)}`;
const page = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}<script>window._fieldDataReady = true; window.SW_VERSION = ${JSON.stringify(swVersion)};</script></body></html>`;
http.createServer((req, res) => {
  if (req.url.startsWith('/sw.js')) { res.setHeader('content-type', 'text/javascript'); res.end(sw); } else { res.setHeader('content-type', 'text/html'); res.end(page); }
}).listen(port, '127.0.0.1', () => console.log(`stand-in (${mode}) on http://127.0.0.1:${port}`));
