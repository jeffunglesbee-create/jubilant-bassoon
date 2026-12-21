#!/usr/bin/env node
'use strict';

// browser-lookup-probe.cjs: reads Chrome's own record (its NetLog) of one request per GitHub host and prints, for each,
// the address Chrome connected to and the address space its Local Network Access check assigned to that address.
//
// Why: F10 in field_browser.test.js fails on some westus2 runners with "blocked by CORS policy: Permission was denied for
// this request to access the `loopback` address space" on the debug panel's fetch to api.github.com. The resolver
// answers printed by scripts/print-resolver-answers.sh have not shown why a public host is classified as loopback. The
// NetLog says what Chrome connected to and why it classified it as it did. Record: docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md,
// part 19. Owner approval 2026-12-21 ("Yes" to the NetLog probe).
//
// Modes (any combination; no mode means --live):
//   --self-test   reader fixtures shaped on the events Chrome wrote for a real blocked and a real allowed fetch.
//   --rehearse    two local servers and two fresh browsers on THIS machine's Chrome: with Chrome's address-space override the
//                 fetch must read BLOCKED-LNA with resource=loopback, without it ALLOWED. Proves the reader on this Chrome
//                 before the live measurement is read.
//   --live        the measurement: --samples=N (default 3) fresh browsers, each loads the live Worker page and issues
//                 GET https://api.github.com/rate_limit (not counted against the allowance) and HEAD of the smoke.js URL the
//                 panel reads on raw.githubusercontent.com, then reads that browser's NetLog.
// Options: --label=<word> names the step in the output; --samples=<1-10>.
//
// Coverage (Rule 91) is printed by --live: N fresh browsers x 2 hosts, one request each. The browser that runs the tests
// (playwright test) is NOT instrumented and the panel's own requests are not observed; the probe measures the same host
// from the same runner before and after the tests.
//
// Reading a line that is not ALLOWED (the hypotheses the output separates):
//   connect=127.x or ::1 and resource=loopback  the host resolved to loopback on that runner (resolver, hosts file or a
//                                              redirect); the listeners line says what answers on :80/:443 there
//   connect=<public address>, resource=loopback Chrome classified a public address as loopback
//   transport=kProxied, resource=unknown        a proxy sits between Chrome and the host
// Exit: 1 when a proof stage failed or the probe itself broke; 0 otherwise, including when the live page could not be
// loaded (the output says so).

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');

const FORMAT = 1;
const REPO_ROOT = path.join(__dirname, '..');
const TEST_FILE = path.join(REPO_ROOT, 'field_browser.test.js');
const PANEL_FILE = path.join(REPO_ROOT, 'src', 'legacy', 'field.js');
const MAX_NETLOG_BYTES = 150 * 1024 * 1024;
const WATCHDOG_MS = 150000;
const GOTO_MS = 20000;
const FETCH_MS = 12000;
const CLOSE_MS = 15000;
const DETAIL_CAP = 120;

// The two hosts the debug panel asks when it opens (fetchMCPStatus in src/legacy/field.js). The probe's URLs differ from
// the panel's: /rate_limit answers without counting against the unauthenticated allowance, and HEAD avoids downloading the
// 880 KB smoke.js the panel reads. The address Chrome connects to depends on the host, not the path or the method.
const TARGETS = [
  { host: 'api.github.com', method: 'GET', url: 'https://api.github.com/rate_limit' },
  { host: 'raw.githubusercontent.com', method: 'HEAD', url: 'https://raw.githubusercontent.com/jeffunglesbee-create/jubilant-bassoon/main/smoke.js' },
];

const say = (line) => { console.log(line); };

function firstLine(e) {
  const s = e !== null && typeof e === 'object' && typeof e.message === 'string' ? e.message : String(e);
  return s.split('\n')[0].slice(0, 300);
}

function str(v) { return typeof v === 'string' ? v : '(absent)'; }

// ---------------------------------------------------------------------------------------------------------------------
// The reader. Pure: a parsed NetLog in, lines out.
// ---------------------------------------------------------------------------------------------------------------------

function reverseTable(table) {
  const m = new Map();
  for (const [name, id] of Object.entries(table)) m.set(id, name);
  return m;
}

function indexNetLog(log) {
  if (typeof log !== 'object' || log === null) throw new Error('netlog: the file is not a JSON object');
  const c = log.constants;
  if (typeof c !== 'object' || c === null) throw new Error('netlog: constants missing');
  for (const key of ['logEventTypes', 'logSourceType', 'logEventPhase']) {
    if (typeof c[key] !== 'object' || c[key] === null) throw new Error('netlog: constants.' + key + ' missing');
  }
  if (!Array.isArray(log.events)) throw new Error('netlog: events missing');
  const begin = c.logEventPhase.PHASE_BEGIN;
  const end = c.logEventPhase.PHASE_END;
  if (typeof begin !== 'number' || typeof end !== 'number') throw new Error('netlog: constants.logEventPhase has no PHASE_BEGIN or PHASE_END');
  const typeName = reverseTable(c.logEventTypes);
  const sourceName = reverseTable(c.logSourceType);
  const netErrorNames = typeof c.netError === 'object' && c.netError !== null ? reverseTable(c.netError) : new Map();
  const events = [];
  const bySource = new Map();
  log.events.forEach((e, n) => {
    const wellFormed = typeof e === 'object' && e !== null && typeof e.type === 'number' && typeof e.source === 'object' && e.source !== null && typeof e.source.id === 'number';
    if (!wellFormed) throw new Error('netlog: event ' + n + ' is malformed');
    const params = typeof e.params === 'object' && e.params !== null ? e.params : null;
    const ev = {
      n,
      type: typeName.has(e.type) ? typeName.get(e.type) : 'type#' + e.type,
      stype: sourceName.has(e.source.type) ? sourceName.get(e.source.type) : 'source#' + e.source.type,
      sid: e.source.id,
      phase: e.phase === begin ? 'begin' : (e.phase === end ? 'end' : 'none'),
      params,
    };
    events.push(ev);
    if (!bySource.has(ev.sid)) bySource.set(ev.sid, []);
    bySource.get(ev.sid).push(ev);
  });
  return { events, bySource, netErrorNames };
}

// Every source a request depends on (its stream job, the socket, the resolver job), found through the
// params.source_dependency links Chrome writes. The links also point back at the request, hence the visited set.
function chainSources(ix, rootSid) {
  const seen = new Set([rootSid]);
  const queue = [rootSid];
  while (queue.length > 0) {
    const sid = queue.shift();
    const evs = ix.bySource.get(sid);
    if (evs === undefined) continue;
    for (const ev of evs) {
      const dep = ev.params === null ? undefined : ev.params.source_dependency;
      if (typeof dep === 'object' && dep !== null && typeof dep.id === 'number' && !seen.has(dep.id)) {
        seen.add(dep.id);
        queue.push(dep.id);
      }
    }
  }
  return seen;
}

function findRequests(ix, method, url) {
  const sids = [];
  for (const ev of ix.events) {
    const isStart = ev.stype === 'URL_REQUEST' && ev.type === 'URL_REQUEST_START_JOB' && ev.phase === 'begin' && ev.params !== null;
    if (isStart && ev.params.method === method && ev.params.url === url && !sids.includes(ev.sid)) sids.push(ev.sid);
  }
  return sids;
}

function countHostRequests(ix, host) {
  const sids = new Set();
  for (const ev of ix.events) {
    const isStart = ev.stype === 'URL_REQUEST' && ev.type === 'URL_REQUEST_START_JOB' && ev.phase === 'begin' && ev.params !== null;
    if (isStart && typeof ev.params.url === 'string' && ev.params.url.includes('//' + host + '/')) sids.add(ev.sid);
  }
  return sids.size;
}

function transportType(info) {
  const t = /type\s*=\s*TransportType::(\w+)/.exec(typeof info === 'string' ? info : '');
  return t === null ? '(absent)' : t[1];
}

function summarizeRequest(ix, sid) {
  const ids = chainSources(ix, sid);
  const evs = ix.events.filter((e) => ids.has(e.sid));
  const s = { sid, ids, count: evs.length, lna: [], perm: [], finished: false, netError: 0, errorName: 'OK', tried: [], remote: [], first: {}, order: [] };
  const note = (label, e) => { if (s.first[label] === undefined) s.first[label] = e.n; };
  for (const e of evs) {
    const p = e.params;
    if (e.type === 'LOCAL_NETWORK_ACCESS_CHECK' && p !== null) {
      s.lna.push({ client: str(p.client_address_space), resource: str(p.resource_address_space), result: str(p.result), overrides: str(p.address_space_overrides), transport: transportType(p.transport_info) });
      note('LNA_CHECK', e);
    } else if (e.type === 'LOCAL_NETWORK_ACCESS_PERMISSION_REQUESTED' && p !== null) {
      s.perm.push({ space: str(p.address_space), result: str(p.result) });
      note('LNA_PERMISSION', e);
    } else if (e.type === 'TCP_CONNECT') {
      if (e.phase === 'begin' && p !== null && Array.isArray(p.address_list)) s.tried.push(...p.address_list);
      if (e.phase === 'end' && p !== null && typeof p.remote_address === 'string') {
        s.remote.push(p.remote_address);
        note('TCP_CONNECT.end', e);
      }
    } else if (e.type === 'SSL_CONNECT' && e.phase === 'end') {
      note('SSL_CONNECT.end', e);
    } else if (e.type === 'URL_REQUEST_DELEGATE_CONNECTED' && e.phase === 'begin') {
      note('DELEGATE_CONNECTED', e);
    }
  }
  // The request's own outcome is the net_error Chrome writes on the end of REQUEST_ALIVE, the span it keeps open for the
  // whole request (START_JOB's end carries the same value). Errors on the chain's other events are not the outcome: a HEAD's
  // cache lookup ends -2, and a certificate job can end -202 on a connection the browser then uses. Chrome writes no net_error
  // on a request that succeeded, and no end event on one still running when the log was cut.
  const alive = ix.bySource.get(sid).filter((e) => e.type === 'REQUEST_ALIVE' && e.phase === 'end').pop();
  if (alive !== undefined) {
    s.finished = true;
    const code = alive.params === null ? undefined : alive.params.net_error;
    if (typeof code === 'number' && code !== 0) {
      s.netError = code;
      s.errorName = ix.netErrorNames.has(code) ? ix.netErrorNames.get(code) : 'error ' + code;
    }
  }
  s.order = Object.entries(s.first).sort((a, b) => a[1] - b[1]).map((pair) => pair[0]);
  return s;
}

// The verdict is derived from Chrome's own events. A check result this reader does not know is never read as allowed.
function judge(s) {
  const denied = s.perm.some((p) => p.result === 'denied');
  const blockedByName = /LOCAL_NETWORK_ACCESS|PRIVATE_NETWORK_ACCESS/.test(s.errorName);
  if (denied || blockedByName) return 'BLOCKED-LNA';
  if (s.netError !== 0) return 'OTHER-ERROR';
  if (s.lna.length === 0) return 'NO-CHECK-EVENT';
  return s.lna.every((l) => l.result.startsWith('allowed')) ? 'ALLOWED' : 'LNA-UNEXPECTED';
}

function facts(s) {
  const l = s.lna.length > 0 ? s.lna[0] : null;
  const none = 'no-check';
  const perm = s.perm.length === 0 ? 'none' : s.perm.map((p) => p.result).join('+');
  const connect = s.remote.length === 0 ? 'none' : s.remote[s.remote.length - 1];
  const parts = [
    'resource=' + (l === null ? none : l.resource),
    'client=' + (l === null ? none : l.client),
    'result=' + (l === null ? none : l.result),
    'permission=' + perm,
    'net_error=' + (s.finished ? s.netError + (s.netError === 0 ? '' : ' ' + s.errorName) : 'unfinished'),
    'connect=' + connect,
    'tried=' + (s.tried.length === 0 ? 'none' : s.tried.join(',')),
    'transport=' + (l === null ? none : l.transport),
    'overrides=' + (l === null ? none : (l.overrides === '' ? 'none' : l.overrides)),
  ];
  if (s.lna.length > 1) parts.push('check-events=' + s.lna.length + ' (first shown)');
  return parts.join(' ');
}

// Only these fields are ever printed from an event's params. Headers, cookies and anything else stay out of the log.
const SHOW_KEYS = ['net_error', 'result', 'address_space', 'client_address_space', 'resource_address_space', 'address_space_overrides', 'transport_type', 'transport_info', 'address_list', 'remote_address', 'local_address', 'host', 'method', 'url'];
const LIST_TYPES = /HOST_RESOLVER|DNS|CONNECT|SSL|CERT|LOCAL_NETWORK|START_JOB|REQUEST_ALIVE|PROXY|REDIRECT|FAILED|CANCEL|ERROR|SOCKET_POOL_BOUND/;

function brief(params) {
  if (params === null) return '';
  const parts = [];
  for (const k of SHOW_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
    const v = params[k];
    parts.push(k + '=' + (typeof v === 'string' ? v : JSON.stringify(v)));
  }
  return parts.join(' ').slice(0, 320);
}

function resolverLines(ix, host, cap) {
  const mentioning = new Set();
  for (const e of ix.events) {
    if (e.params !== null && /HOST_RESOLVER|DNS/.test(e.stype) && JSON.stringify(e.params).includes(host)) mentioning.add(e.sid);
  }
  const out = [];
  for (const e of ix.events) {
    if (!mentioning.has(e.sid) || e.params === null) continue;
    const text = JSON.stringify(e.params);
    out.push('    ' + e.stype + '#' + e.sid + ' ' + e.phase + ' ' + e.type + ' ' + text.slice(0, 400) + (text.length > 400 ? ' (cut, ' + text.length + ' chars)' : ''));
    if (out.length >= cap) { out.push('    ... cut at ' + cap + ' resolver lines'); break; }
  }
  return out;
}

function detailLines(ix, s, host) {
  const out = ['  details (the verdict is not ALLOWED): ' + s.count + ' events in this request\'s chain, in file order, whitelisted fields only'];
  let shown = 0;
  let cut = 0;
  for (const e of ix.events) {
    if (!s.ids.has(e.sid) || !LIST_TYPES.test(e.type)) continue;
    if (shown >= DETAIL_CAP) { cut += 1; continue; }
    out.push('    n=' + e.n + ' ' + e.stype + '#' + e.sid + ' ' + e.phase + ' ' + e.type + ' ' + brief(e.params));
    shown += 1;
  }
  if (cut > 0) out.push('    ... ' + cut + ' more listed-type events cut at ' + DETAIL_CAP);
  const resolver = resolverLines(ix, host, 14);
  out.push('  resolver events that name ' + host + ': ' + (resolver.length === 0 ? 'none in this log' : resolver.length));
  return out.concat(resolver);
}

// One request per matching URL_REQUEST source. prefix is VERDICT for the live probe and REHEARSE for the rehearsal, so a
// reader that greps the live lines never picks up a rehearsal line.
function reportTarget(ix, target, tag, prefix, pageText) {
  const sids = findRequests(ix, target.method, target.url);
  const head = prefix + ' ' + target.host + ' ' + target.method + ' ' + tag;
  const lines = [];
  const results = [];
  if (sids.length === 0) {
    lines.push(head + ': NO-REQUEST (no URL_REQUEST began ' + target.method + ' ' + target.url + '; ' + countHostRequests(ix, target.host) + ' URL_REQUEST source(s) in this log began a request to ' + target.host + ')');
    lines.push('  ' + pageText);
    results.push({ verdict: 'NO-REQUEST', summary: null });
    return { lines, results };
  }
  sids.forEach((sid, i) => {
    const s = summarizeRequest(ix, sid);
    const verdict = judge(s);
    const which = sids.length === 1 ? '' : ' request ' + (i + 1) + ' of ' + sids.length;
    lines.push(head + which + ': ' + verdict + ' ' + facts(s));
    lines.push('  order: ' + (s.order.length === 0 ? '(none of the ordered events found)' : s.order.join(' < ')));
    lines.push('  ' + pageText);
    if (verdict !== 'ALLOWED') lines.push(...detailLines(ix, s, target.host));
    results.push({ verdict, summary: s });
  });
  return { lines, results };
}

// ---------------------------------------------------------------------------------------------------------------------
// Small pure helpers
// ---------------------------------------------------------------------------------------------------------------------

function extractLiveUrl(source) {
  const m = /const\s+LIVE_URL\s*=\s*'([^']+)'/.exec(source);
  if (m === null) throw new Error('LIVE_URL not found in field_browser.test.js (looked for: const LIVE_URL = \'...\')');
  new URL(m[1]); // throws on a value that is not a URL
  return m[1];
}

function parseListeners(text) {
  const hits = [];
  for (const line of text.split('\n')) {
    if (!line.startsWith('LISTEN')) continue;
    const cols = line.trim().split(/\s+/);
    const local = cols[3];
    if (typeof local === 'string' && /:(443|80)$/.test(local)) hits.push(cols.slice(0, 5).join(' '));
  }
  return hits;
}

function panelHostsLine(source) {
  const count = (needle) => source.split(needle).length - 1;
  const api = count('https://api.github.com/');
  const raw = count('https://raw.githubusercontent.com/');
  return 'panel source ' + path.relative(REPO_ROOT, PANEL_FILE) + ' names https://api.github.com/ in ' + api + ' place(s) and https://raw.githubusercontent.com/ in ' + raw + ' place(s)' + (api > 0 && raw > 0 ? '' : '  <- the probe\'s targets no longer match the panel');
}

function formatPage(o) {
  if (o === undefined) return 'page: no fetch result for this host (see the PAGE-ERROR line)';
  if (!o.ok) return 'page: fetch threw ' + o.error + ' after ' + o.ms + ' ms';
  const rate = o.limit === 'not-exposed' ? '' : ' ratelimit limit=' + o.limit + ' remaining=' + o.remaining + ' used=' + o.used + ' resource=' + o.resource + ' reset=' + o.reset;
  return 'page: fetch status ' + o.status + ' after ' + o.ms + ' ms' + rate;
}

function envOrNa(name) {
  const v = process.env[name];
  return typeof v === 'string' && v !== '' ? v : 'n/a';
}

// The rehearsal passes only when the reader saw what the flags made Chrome do.
function judgeRehearsal(mode, r) {
  const problems = [];
  const want = mode === 'override' ? 'BLOCKED-LNA' : 'ALLOWED';
  if (r.verdict !== want) problems.push('verdict ' + r.verdict + ', expected ' + want);
  const s = r.summary;
  if (s === null) return problems.concat(['no request chain was found']);
  const endpoint = '127.0.0.1:' + r.apiPort;
  if (!s.remote.includes(endpoint)) problems.push('connected to ' + (s.remote.length === 0 ? 'nothing' : s.remote.join(',')) + ', expected ' + endpoint);
  const l = s.lna.length > 0 ? s.lna[0] : null;
  if (l === null) problems.push('no LOCAL_NETWORK_ACCESS_CHECK event');
  else {
    if (l.resource !== 'loopback') problems.push('resource space ' + l.resource + ', expected loopback');
    const client = mode === 'override' ? 'public' : 'loopback';
    if (l.client !== client) problems.push('client space ' + l.client + ', expected ' + client);
  }
  if (mode === 'override') {
    if (!s.perm.some((p) => p.result === 'denied')) problems.push('no denied permission event');
    if (r.page.ok) problems.push('the page fetch succeeded, expected it to throw');
  } else if (!r.page.ok || r.page.status !== 200) {
    problems.push('the page fetch did not return status 200');
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------------------------------
// Self-test. Fixtures are built from the events Chrome 157 wrote on 2026-12-21: in the local rig (one blocked fetch, one
// allowed, one through a loopback proxy) and in runs against a local HTTPS server and the sandbox's resolver (a HEAD's
// cache lookup ending -2, a certificate job ending -202 on a connection that was used, the resolver job's events). Event ids
// are invented; the event names, phases, param keys and the order of events in the file are the real ones.
// ---------------------------------------------------------------------------------------------------------------------

const FX = {
  logEventTypes: { REQUEST_ALIVE: 11, URL_REQUEST_START_JOB: 12, HTTP_STREAM_JOB_CONTROLLER_BOUND: 13, HTTP_STREAM_REQUEST_STARTED_JOB: 14, SOCKET_POOL_BOUND_TO_SOCKET: 15, TCP_CONNECT: 16, SSL_CONNECT: 17, URL_REQUEST_DELEGATE_CONNECTED: 18, LOCAL_NETWORK_ACCESS_CHECK: 19, LOCAL_NETWORK_ACCESS_PERMISSION_REQUESTED: 20, CORS_REQUEST: 21, HOST_RESOLVER_MANAGER_JOB: 22, HTTP_CACHE_OPEN_OR_CREATE_ENTRY: 23, CERT_VERIFIER_REQUEST_BOUND_TO_JOB: 24, CERT_VERIFIER_JOB: 25, HOST_RESOLVER_MANAGER_JOB_REQUEST_ATTACH: 26, HOST_RESOLVER_SYSTEM_TASK: 27, HOST_RESOLVER_MANAGER_JOB_STARTED: 28 },
  logSourceType: { URL_REQUEST: 1, SOCKET: 10, HTTP_STREAM_JOB: 17, HTTP_STREAM_JOB_CONTROLLER: 32, HOST_RESOLVER_IMPL_JOB: 5, CERT_VERIFIER_JOB: 40 },
  logEventPhase: { PHASE_NONE: 0, PHASE_BEGIN: 1, PHASE_END: 2 },
  netError: { ERR_FAILED: -2, ERR_NAME_NOT_RESOLVED: -105, ERR_CONNECTION_REFUSED: -102, ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS: -385, ERR_CERT_AUTHORITY_INVALID: -202 },
};

function fxTransportInfo(type, endpoint) {
  return 'TransportInfo{ type = TransportType::' + type + ', endpoint = ' + endpoint + ', accept_ch_frame = , cert_is_issued_by_known_root = false, negotiated_protocol = unknown }';
}

// One request's events in the order Chrome wrote them: the request, its stream-job controller (which links back to the
// request), the stream job, the socket's connect, the connected callback, the check, the permission request, the ends.
function fxChain(o) {
  const rid = o.sid;
  const ctl = rid + 2;
  const job = rid + 3;
  const sock = rid + 5;
  const cert = rid + 7;
  const ev = [];
  const add = (stype, sid, type, phase, params) => { ev.push({ stype, sid, type, phase, params }); };
  const endParams = o.netError === undefined ? null : { net_error: o.netError };
  const startParams = { initiator: o.initiator, method: o.method, request_type: 'other', url: o.url };
  if (o.secret !== undefined) startParams.headers = ['Authorization: Bearer ' + o.secret];
  add('URL_REQUEST', rid, 'REQUEST_ALIVE', 'begin', { priority: 'MEDIUM', url: o.url });
  add('URL_REQUEST', rid, 'URL_REQUEST_START_JOB', 'begin', startParams);
  if (o.cacheMiss === true) {
    add('URL_REQUEST', rid, 'HTTP_CACHE_OPEN_OR_CREATE_ENTRY', 'begin', null);
    add('URL_REQUEST', rid, 'HTTP_CACHE_OPEN_OR_CREATE_ENTRY', 'end', { net_error: -2 });
  }
  add('URL_REQUEST', rid, 'HTTP_STREAM_JOB_CONTROLLER_BOUND', 'none', { source_dependency: { id: ctl, type: 32 } });
  add('HTTP_STREAM_JOB_CONTROLLER', ctl, 'HTTP_STREAM_JOB_CONTROLLER_BOUND', 'none', { source_dependency: { id: rid, type: 1 } });
  add('HTTP_STREAM_JOB_CONTROLLER', ctl, 'HTTP_STREAM_REQUEST_STARTED_JOB', 'none', { source_dependency: { id: job, type: 17 } });
  add('SOCKET', sock, 'TCP_CONNECT', 'begin', { address_list: o.tried, aliases: [] });
  if (o.connect !== undefined) add('SOCKET', sock, 'TCP_CONNECT', 'end', { local_address: '127.0.0.1:39682', remote_address: o.connect });
  else add('SOCKET', sock, 'TCP_CONNECT', 'end', { net_error: o.connectError });
  add('HTTP_STREAM_JOB', job, 'SOCKET_POOL_BOUND_TO_SOCKET', 'none', { source_dependency: { id: sock, type: 10 } });
  if (o.certAccepted === true) {
    add('SOCKET', sock, 'CERT_VERIFIER_REQUEST_BOUND_TO_JOB', 'none', { source_dependency: { id: cert, type: 40 } });
    add('CERT_VERIFIER_JOB', cert, 'CERT_VERIFIER_JOB', 'begin', { host: 'api.github.com' });
    add('CERT_VERIFIER_JOB', cert, 'CERT_VERIFIER_JOB', 'end', { net_error: -202 });
  }
  if (o.sslAfterCheck !== true && o.tls === true) { add('SOCKET', sock, 'SSL_CONNECT', 'begin', null); add('SOCKET', sock, 'SSL_CONNECT', 'end', null); }
  if (o.connect !== undefined) {
    add('URL_REQUEST', rid, 'URL_REQUEST_DELEGATE_CONNECTED', 'begin', null);
    if (o.lna !== undefined) {
      add('URL_REQUEST', rid, 'LOCAL_NETWORK_ACCESS_CHECK', 'none', { address_space_overrides: o.lna.overrides, client_address_space: o.lna.client, resource_address_space: o.lna.resource, result: o.lna.result, transport_info: fxTransportInfo(o.lna.transport, o.lna.endpoint) });
    }
    if (o.perm !== undefined) add('URL_REQUEST', rid, 'LOCAL_NETWORK_ACCESS_PERMISSION_REQUESTED', 'none', { address_space: o.perm.space, result: o.perm.result, transport_type: 'direct' });
    add('URL_REQUEST', rid, 'URL_REQUEST_DELEGATE_CONNECTED', 'end', endParams);
  }
  if (o.sslAfterCheck === true) { add('SOCKET', sock, 'SSL_CONNECT', 'begin', null); add('SOCKET', sock, 'SSL_CONNECT', 'end', null); }
  if (o.unfinished !== true) {
    add('URL_REQUEST', rid, 'URL_REQUEST_START_JOB', 'end', endParams);
    add('URL_REQUEST', rid, 'REQUEST_ALIVE', 'end', endParams);
  }
  return ev;
}

function fxInterleave(a, b) {
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
}

// Every event gets the same timestamp: ordering must come from the file, never from time.
function fxLog(events) {
  return {
    constants: { logEventTypes: FX.logEventTypes, logSourceType: FX.logSourceType, logEventPhase: FX.logEventPhase, netError: FX.netError },
    events: events.map((e) => {
      const out = { phase: FX.logEventPhase[e.phase === 'begin' ? 'PHASE_BEGIN' : (e.phase === 'end' ? 'PHASE_END' : 'PHASE_NONE')], source: { id: e.sid, start_time: '5000', type: FX.logSourceType[e.stype] }, time: '5000', type: FX.logEventTypes[e.type] };
      if (e.params !== null) out.params = e.params;
      return out;
    }),
  };
}

const API_RATE = { host: 'api.github.com', method: 'GET', url: 'https://api.github.com/rate_limit' };
const LIVE_INITIATOR = 'https://jubilant-bassoon.jeffunglesbee.workers.dev';
const fxBlocked = (sid, extra) => fxChain(Object.assign({ sid, url: API_RATE.url, method: 'GET', initiator: LIVE_INITIATOR, tried: ['127.0.0.1:443'], connect: '127.0.0.1:443', lna: { overrides: '', client: 'public', resource: 'loopback', result: 'lna-permission-required', transport: 'kDirect', endpoint: '127.0.0.1:443' }, perm: { space: 'loopback', result: 'denied' }, netError: -385 }, extra));
const fxAllowed = (sid, extra) => fxChain(Object.assign({ sid, url: API_RATE.url, method: 'GET', initiator: LIVE_INITIATOR, tried: ['203.0.113.10:443'], connect: '203.0.113.10:443', lna: { overrides: '', client: 'public', resource: 'public', result: 'allowed-no-less-public', transport: 'kDirect', endpoint: '203.0.113.10:443' } }, extra));

function readFx(events) { return indexNetLog(JSON.parse(JSON.stringify(fxLog(events)))); }
function linesOf(ix, target, pageText) { return reportTarget(ix, target, 'sample 1/1', 'VERDICT', pageText === undefined ? 'page: n/a' : pageText).lines; }

function selfTest() {
  const results = [];
  // A case passes only when its function returns true. Anything else, including a throw, is a FAIL line that carries the
  // detail, and the cases after it still run.
  const check = (id, text, fn) => {
    let outcome;
    try { outcome = fn(); } catch (e) { outcome = 'threw: ' + firstLine(e); }
    const ok = outcome === true;
    results.push(ok);
    say((ok ? 'PASS  ' : 'FAIL  ') + id + ' ' + text + (ok ? '' : '  <- ' + (outcome === false ? 'assertion false' : String(outcome).slice(0, 400))));
  };
  const has = (lines, needle) => lines.some((l) => l.includes(needle));
  const throwsWith = (fn, re) => { try { fn(); return false; } catch (e) { return re.test(String(e.message)); } };
  const show = (lines) => lines.join(' | ').slice(0, 400);
  const holds = (cond, detail) => (cond ? true : detail);

  check('S1', 'blocked fetch reads BLOCKED-LNA with the loopback facts, the tried address and the transport info', () => {
    const l = linesOf(readFx(fxBlocked(22)), API_RATE);
    return holds(has(l, 'VERDICT api.github.com GET sample 1/1: BLOCKED-LNA') && has(l, 'resource=loopback') && has(l, 'client=public') && has(l, 'result=lna-permission-required') && has(l, 'permission=denied') && has(l, 'net_error=-385 ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS') && has(l, 'connect=127.0.0.1:443') && has(l, 'tried=127.0.0.1:443') && has(l, 'transport=kDirect') && has(l, 'details (the verdict is not ALLOWED)') && has(l, 'cert_is_issued_by_known_root = false'), show(l));
  });

  check('S2', 'allowed fetch reads ALLOWED with no detail block', () => {
    const l = linesOf(readFx(fxAllowed(22)), API_RATE);
    return holds(has(l, ': ALLOWED resource=public client=public result=allowed-no-less-public permission=none net_error=0 connect=203.0.113.10:443') && !has(l, 'details'), show(l));
  });

  check('S3', 'a fetch through a loopback proxy reads ALLOWED with resource=unknown transport=kProxied', () => {
    const l = linesOf(readFx(fxAllowed(22, { tried: ['127.0.0.1:3128'], connect: '127.0.0.1:3128', lna: { overrides: '', client: 'public', resource: 'unknown', result: 'allowed-no-less-public', transport: 'kProxied', endpoint: '127.0.0.1:3128' } })), API_RATE);
    return holds(has(l, ': ALLOWED resource=unknown') && has(l, 'transport=kProxied') && has(l, 'connect=127.0.0.1:3128'), show(l));
  });

  check('S4', 'no request for the probe\'s URL reads NO-REQUEST and counts the host\'s other requests', () => {
    const l = linesOf(readFx(fxAllowed(22, { url: 'https://api.github.com/repos/x/actions/runs?per_page=3' })), API_RATE);
    return holds(has(l, ': NO-REQUEST (no URL_REQUEST began GET https://api.github.com/rate_limit; 1 URL_REQUEST source(s) in this log began a request to api.github.com)'), show(l));
  });

  check('S4b', 'a request with the right URL and another method is not matched', () => {
    const l = linesOf(readFx(fxAllowed(22, { method: 'HEAD' })), API_RATE);
    return holds(has(l, ': NO-REQUEST (no URL_REQUEST began GET https://api.github.com/rate_limit; 1 URL_REQUEST source(s)') && !has(l, ': ALLOWED'), show(l));
  });

  check('S5', 'two matching requests give two verdict lines and the chains do not mix', () => {
    const l = linesOf(readFx(fxInterleave(fxBlocked(22), fxAllowed(60))), API_RATE);
    const a = l.findIndex((x) => x.includes('request 1 of 2: BLOCKED-LNA'));
    const b = l.findIndex((x) => x.includes('request 2 of 2: ALLOWED'));
    return holds(a >= 0 && b > a && !l[b].includes('permission=denied') && l[b].includes('connect=203.0.113.10:443') && l[a].includes('connect=127.0.0.1:443'), show(l));
  });

  check('S6', 'a log without constants, logEventTypes, events or the phase constants throws', () => holds(
    throwsWith(() => indexNetLog({ events: [] }), /constants missing/) && throwsWith(() => indexNetLog({ constants: { logSourceType: {}, logEventPhase: {} }, events: [] }), /constants\.logEventTypes missing/) && throwsWith(() => indexNetLog({ constants: FX }), /events missing/) && throwsWith(() => indexNetLog({ constants: { logEventTypes: {}, logSourceType: {}, logEventPhase: {} }, events: [] }), /PHASE_BEGIN/),
    'a malformed log was accepted'));

  check('S7', 'LIVE_URL is read from the test file\'s own spacing; a missing line and a non-URL throw', () => {
    const line = 'const LIVE_URL    = \'https://jubilant-bassoon.jeffunglesbee.workers.dev\';';
    return holds(extractLiveUrl('x\n' + line + '\ny') === 'https://jubilant-bassoon.jeffunglesbee.workers.dev' && throwsWith(() => extractLiveUrl('const OTHER = 1;'), /LIVE_URL not found/) && throwsWith(() => extractLiveUrl('const LIVE_URL = \'not a url\';'), /Invalid URL/), 'LIVE_URL handling is wrong');
  });

  check('S8', 'the order line follows the file, not the timestamps (all timestamps equal)', () => {
    const l = linesOf(readFx(fxBlocked(22)), API_RATE);
    return holds(has(l, '  order: TCP_CONNECT.end < DELEGATE_CONNECTED < LNA_CHECK < LNA_PERMISSION'), show(l));
  });

  check('S8b', 'an event that the file places after the check is ordered after it', () => {
    const l = linesOf(readFx(fxAllowed(22, { tls: true, sslAfterCheck: true })), API_RATE);
    return holds(has(l, '  order: TCP_CONNECT.end < DELEGATE_CONNECTED < LNA_CHECK < SSL_CONNECT.end'), show(l));
  });

  check('S9', 'a check result the reader does not know reads LNA-UNEXPECTED, never ALLOWED', () => {
    const l = linesOf(readFx(fxAllowed(22, { lna: { overrides: '', client: 'public', resource: 'public', result: 'something-new', transport: 'kDirect', endpoint: '203.0.113.10:443' } })), API_RATE);
    return holds(has(l, ': LNA-UNEXPECTED ') && !has(l, ': ALLOWED '), show(l));
  });

  check('S10', 'a refused connection reads OTHER-ERROR with the request\'s own error and no connect address', () => {
    const l = linesOf(readFx(fxChain({ sid: 22, url: API_RATE.url, method: 'GET', initiator: LIVE_INITIATOR, tried: ['127.0.0.1:443'], connectError: -102, netError: -102 })), API_RATE);
    return holds(has(l, ': OTHER-ERROR ') && has(l, 'net_error=-102 ERR_CONNECTION_REFUSED') && has(l, 'connect=none'), show(l));
  });

  check('S11', 'a request that finished with no check event reads NO-CHECK-EVENT', () => {
    const l = linesOf(readFx(fxAllowed(22, { lna: undefined })), API_RATE);
    return holds(has(l, ': NO-CHECK-EVENT resource=no-check'), show(l));
  });

  check('S12', 'the LNA net error alone, named by the log\'s own constants, reads BLOCKED-LNA', () => {
    const l = linesOf(readFx(fxBlocked(22, { perm: undefined })), API_RATE);
    return holds(has(l, ': BLOCKED-LNA ') && has(l, 'permission=none'), show(l));
  });

  check('S13', 'a header carried in an event\'s params is never printed', () => {
    const text = linesOf(readFx(fxBlocked(22, { secret: 'SECRETVALUE' })), API_RATE).join('\n');
    return holds(!text.includes('SECRETVALUE') && !text.includes('Authorization') && text.includes('START_JOB'), 'the secret reached the output');
  });

  check('S14', 'the listener filter keeps :80 and :443 and drops :8443, :8080 and :53', () => {
    const hits = parseListeners('State  Recv-Q Send-Q Local Address:Port Peer Address:Port\nLISTEN 0 4096 127.0.0.1:443 0.0.0.0:*\nLISTEN 0 511 0.0.0.0:80 0.0.0.0:*\nLISTEN 0 128 [::]:443 [::]:*\nLISTEN 0 4096 127.0.0.1:8443 0.0.0.0:*\nLISTEN 0 128 [::1]:80 [::]:*\nLISTEN 0 4096 127.0.0.53%lo:53 0.0.0.0:*\nLISTEN 0 511 0.0.0.0:8080 0.0.0.0:*\n');
    return holds(hits.length === 4 && hits.every((x) => /:(443|80) /.test(x)), JSON.stringify(hits));
  });

  check('S15', 'the panel-hosts line counts both hosts and warns when one is missing', () => {
    const ph = panelHostsLine('fetch("https://api.github.com/repos/a"); fetch("https://raw.githubusercontent.com/a"); fetch("https://raw.githubusercontent.com/b")');
    return holds(ph.includes('in 1 place(s) and') && ph.includes('in 2 place(s)') && !ph.includes('no longer match') && panelHostsLine('nothing here').includes('no longer match'), ph);
  });

  check('S16', 'the page line shows status, time and the allowance, and a throw shows its error', () => {
    const ok = formatPage({ host: 'api.github.com', ok: true, status: 200, ms: 143, limit: '60', remaining: '57', used: '3', resource: 'core', reset: '1766350000' });
    const bad = formatPage({ host: 'h', ok: false, error: 'TypeError: Failed to fetch', ms: 12 });
    return holds(ok === 'page: fetch status 200 after 143 ms ratelimit limit=60 remaining=57 used=3 resource=core reset=1766350000' && bad === 'page: fetch threw TypeError: Failed to fetch after 12 ms', ok + ' / ' + bad);
  });

  const rehearsalResult = (events) => reportTarget(readFx(events), API_RATE, 'x', 'REHEARSE', 'p').results[0];
  const rehBlocked = () => rehearsalResult(fxBlocked(22, { tried: ['127.0.0.1:4100'], connect: '127.0.0.1:4100', lna: { overrides: '127.0.0.1:4000=public', client: 'public', resource: 'loopback', result: 'lna-permission-required', transport: 'kDirect', endpoint: '127.0.0.1:4100' } }));
  const rehAllowed = () => rehearsalResult(fxAllowed(22, { tried: ['127.0.0.1:4100'], connect: '127.0.0.1:4100', lna: { overrides: '', client: 'loopback', resource: 'loopback', result: 'allowed-no-less-public', transport: 'kDirect', endpoint: '127.0.0.1:4100' } }));
  const threw = { ok: false, error: 'TypeError: Failed to fetch', ms: 5 };
  const got200 = { ok: true, status: 200, ms: 5 };
  const judged = (mode, res, page) => judgeRehearsal(mode, { verdict: res.verdict, summary: res.summary, page, apiPort: 4100 });

  check('S17a', 'the rehearsal judge passes the override that blocked and the control that was allowed', () => {
    const o = judged('override', rehBlocked(), threw);
    const c = judged('control', rehAllowed(), got200);
    return holds(o.length === 0 && c.length === 0, JSON.stringify([o, c]));
  });

  check('S17b', 'the rehearsal judge fails each direction when the browser did the other thing', () => {
    const a = judged('override', rehAllowed(), got200);
    const b = judged('control', rehBlocked(), threw);
    const c = judged('override', rehBlocked(), got200);
    const d = judged('control', rehAllowed(), threw);
    return holds(a.length > 0 && b.length > 0 && c.length > 0 && d.length > 0, JSON.stringify([a, b, c, d]));
  });

  check('S17c', 'the rehearsal judge fails an override whose client space is not public', () => {
    const wrong = rehearsalResult(fxBlocked(22, { tried: ['127.0.0.1:4100'], connect: '127.0.0.1:4100', lna: { overrides: '127.0.0.1:4000=public', client: 'loopback', resource: 'loopback', result: 'lna-permission-required', transport: 'kDirect', endpoint: '127.0.0.1:4100' } }));
    const p = judged('override', wrong, threw);
    return holds(p.length > 0 && p.some((x) => x.includes('client space')), JSON.stringify(p));
  });

  check('S17d', 'the rehearsal judge fails a connection to another server and a log with no request', () => {
    const elsewhere = rehearsalResult(fxBlocked(22, { tried: ['127.0.0.1:4999'], connect: '127.0.0.1:4999', lna: { overrides: '127.0.0.1:4000=public', client: 'public', resource: 'loopback', result: 'lna-permission-required', transport: 'kDirect', endpoint: '127.0.0.1:4999' } }));
    const a = judged('override', elsewhere, threw);
    const b = judged('override', { verdict: 'NO-REQUEST', summary: null }, threw);
    return holds(a.some((x) => x.includes('connected to 127.0.0.1:4999, expected 127.0.0.1:4100')) && b.some((x) => x.includes('no request chain was found')), JSON.stringify([a, b]));
  });

  check('S18', 'resolver events are found by the host; the same job\'s other events with params come with them and another host\'s job does not', () => {
    const job = (sid, host, addr) => [
      { stype: 'HOST_RESOLVER_IMPL_JOB', sid, type: 'HOST_RESOLVER_MANAGER_JOB', phase: 'begin', params: { dns_query_types: ['A', 'HTTPS'], host: 'https://' + host, network_anonymization_key: 'null', secure_dns_mode: 0, tasks: [0] } },
      { stype: 'HOST_RESOLVER_IMPL_JOB', sid, type: 'HOST_RESOLVER_MANAGER_JOB_REQUEST_ATTACH', phase: 'none', params: { priority: 'MEDIUM' } },
      { stype: 'HOST_RESOLVER_IMPL_JOB', sid, type: 'HOST_RESOLVER_MANAGER_JOB_STARTED', phase: 'none', params: null },
      { stype: 'HOST_RESOLVER_IMPL_JOB', sid, type: 'HOST_RESOLVER_SYSTEM_TASK', phase: 'begin', params: null },
      { stype: 'HOST_RESOLVER_IMPL_JOB', sid, type: 'HOST_RESOLVER_SYSTEM_TASK', phase: 'end', params: { address_list: [addr], aliases: [] } },
      { stype: 'HOST_RESOLVER_IMPL_JOB', sid, type: 'HOST_RESOLVER_MANAGER_JOB', phase: 'end', params: null },
    ];
    const l = linesOf(readFx(fxBlocked(22).concat(job(90, 'api.github.com', '127.0.0.1:0'), job(91, 'raw.githubusercontent.com', '185.199.108.133:0'))), API_RATE);
    return holds(has(l, 'resolver events that name api.github.com: 3') && has(l, '"address_list":["127.0.0.1:0"]') && !has(l, '185.199.108.133'), show(l));
  });

  check('S19', 'a HEAD whose cache lookup ended -2 and whose request succeeded reads ALLOWED with net_error=0', () => {
    const raw = TARGETS.find((t) => t.host === 'raw.githubusercontent.com');
    const l = linesOf(readFx(fxAllowed(22, { url: raw.url, method: 'HEAD', cacheMiss: true })), raw);
    return holds(has(l, ': ALLOWED ') && has(l, 'net_error=0 connect=203.0.113.10:443'), show(l));
  });

  check('S19b', 'a certificate job that ended -202 on a connection the request went on to use is not the request\'s error', () => {
    const l = linesOf(readFx(fxAllowed(22, { certAccepted: true })), API_RATE);
    return holds(has(l, ': ALLOWED ') && has(l, 'net_error=0 connect=203.0.113.10:443'), show(l));
  });

  check('S20', 'a request with no end of REQUEST_ALIVE prints net_error=unfinished, never 0', () => {
    const l = linesOf(readFx(fxAllowed(22, { unfinished: true })), API_RATE);
    return holds(has(l, ': ALLOWED ') && has(l, 'net_error=unfinished connect=203.0.113.10:443') && !has(l, 'net_error=0'), show(l));
  });

  const passed = results.filter((r) => r).length;
  say('self-test: ' + passed + '/' + results.length);
  return { passed, total: results.length, ok: passed === results.length };
}

// ---------------------------------------------------------------------------------------------------------------------
// Browser side
// ---------------------------------------------------------------------------------------------------------------------

function loadPlaywright() {
  let pkgVersion = 'unknown';
  try {
    const dir = path.dirname(require.resolve('@playwright/test'));
    pkgVersion = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
  } catch (e) {
    pkgVersion = 'unknown (' + firstLine(e) + ')';
  }
  const pw = require('@playwright/test');
  if (typeof pw.chromium !== 'object' || pw.chromium === null) throw new Error('@playwright/test did not export chromium');
  return { chromium: pw.chromium, version: pkgVersion };
}

async function closeBrowser(browser) {
  let timer = null;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve('close timed out after ' + CLOSE_MS + ' ms'), CLOSE_MS); });
  const done = browser.close().then(() => 'closed', (e) => 'close failed: ' + firstLine(e));
  const outcome = await Promise.race([done, timeout]);
  clearTimeout(timer);
  return outcome;
}

function readNetLog(file) {
  const size = fs.statSync(file).size;
  if (size > MAX_NETLOG_BYTES) throw new Error('netlog is ' + size + ' bytes, over the ' + MAX_NETLOG_BYTES + ' byte limit, not parsed');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Runs in the page: the fetches Chrome's own address-space check applies to. A GET carries the Accept header the panel
// sends to api.github.com. Each fetch has its own timeout.
async function pageFetches(page, targets) {
  const list = targets.map((t) => ({ host: t.host, method: t.method, url: t.url }));
  return page.evaluate(async (arg) => {
    const one = async (t) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), arg.fetchMs);
      const t0 = performance.now();
      try {
        const init = { method: t.method, signal: ctl.signal };
        if (t.method === 'GET') init.headers = { Accept: 'application/vnd.github+json' };
        const res = await fetch(t.url, init);
        const h = (name) => { const v = res.headers.get(name); return v === null ? 'not-exposed' : v; };
        return { host: t.host, ok: true, status: res.status, ms: Math.round(performance.now() - t0), limit: h('x-ratelimit-limit'), remaining: h('x-ratelimit-remaining'), used: h('x-ratelimit-used'), resource: h('x-ratelimit-resource'), reset: h('x-ratelimit-reset') };
      } catch (e) {
        return { host: t.host, ok: false, error: String(e), ms: Math.round(performance.now() - t0) };
      } finally {
        clearTimeout(timer);
      }
    };
    return Promise.all(arg.list.map(one));
  }, { list, fetchMs: FETCH_MS });
}

function serve(handler) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handler);
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function rehearseOnce(chromium, mode, tmp) {
  const host = 'rehearsal-api.test';
  const api = await serve((req, res) => { res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }); res.end('{"ok":true}'); });
  const doc = await serve((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><title>rehearsal</title>'); });
  const apiPort = api.address().port;
  const docPort = doc.address().port;
  const netlog = path.join(tmp, 'rehearsal-' + mode + '.json');
  // --proxy-server=direct:// is the flag this Chrome honors; --no-proxy-server did not stop an http_proxy variable from
  // routing the rehearsal's request through a proxy (measured 2026-12-21, Chrome 157 headless shell).
  const args = ['--log-net-log=' + netlog, '--net-log-capture-mode=Default', '--host-resolver-rules=MAP ' + host + ' 127.0.0.1', '--proxy-server=direct://'];
  if (mode === 'override') args.push('--ip-address-space-overrides=127.0.0.1:' + docPort + '=public');
  const target = { host, method: 'GET', url: 'http://' + host + ':' + apiPort + '/x' };
  let page = null;
  let closed = 'not launched';
  const browser = await chromium.launch({ args });
  try {
    const p = await browser.newPage();
    await p.goto('http://127.0.0.1:' + docPort + '/', { waitUntil: 'domcontentloaded', timeout: GOTO_MS });
    const out = await pageFetches(p, [target]);
    page = out[0];
  } finally {
    closed = await closeBrowser(browser);
    api.closeAllConnections();
    api.close();
    doc.closeAllConnections();
    doc.close();
  }
  if (page === null) throw new Error('rehearsal ' + mode + ': the page produced no fetch result (' + closed + ')');
  const rep = reportTarget(indexNetLog(readNetLog(netlog)), target, 'rehearsal ' + mode, 'REHEARSE', formatPage(page));
  return { rep, page, apiPort, closed };
}

async function rehearse(chromium, tmp) {
  const problems = [];
  for (const mode of ['override', 'control']) {
    const r = await rehearseOnce(chromium, mode, tmp);
    r.rep.lines.forEach((l) => say(l));
    const res = r.rep.results[0];
    const found = judgeRehearsal(mode, { verdict: res.verdict, summary: res.summary, page: r.page, apiPort: r.apiPort });
    for (const p of found) problems.push(mode + ': ' + p);
  }
  say('rehearsal: ' + (problems.length === 0 ? 'PASS (override read BLOCKED-LNA with resource=loopback, control read ALLOWED)' : 'FAIL ' + problems.join('; ')));
  return problems.length === 0;
}

async function liveSample(chromium, liveUrl, k, total, tmp) {
  const tag = 'sample ' + k + '/' + total;
  const netlog = path.join(tmp, 'sample-' + k + '.json');
  const consoleErrors = [];
  let outcomes = [];
  say('-- ' + tag);
  const browser = await chromium.launch({ args: ['--log-net-log=' + netlog, '--net-log-capture-mode=Default'] });
  say('  chrome ' + browser.version());
  try {
    const page = await browser.newPage();
    page.on('console', (m) => {
      const text = m.text();
      if (m.type() === 'error' && /api\.github\.com|raw\.githubusercontent\.com|loopback|local network/i.test(text)) consoleErrors.push(text.slice(0, 300));
    });
    try {
      const resp = await page.goto(liveUrl, { waitUntil: 'domcontentloaded', timeout: GOTO_MS });
      say('  document ' + liveUrl + ' ' + (resp === null ? 'no response object' : 'status ' + resp.status()));
      outcomes = await pageFetches(page, TARGETS);
    } catch (e) {
      say('PAGE-ERROR ' + tag + ': ' + firstLine(e));
    }
  } finally {
    say('  browser ' + await closeBrowser(browser));
  }
  let ix = null;
  try {
    ix = indexNetLog(readNetLog(netlog));
  } catch (e) {
    for (const t of TARGETS) say('VERDICT ' + t.host + ' ' + t.method + ' ' + tag + ': NETLOG-UNREADABLE ' + firstLine(e));
    process.exitCode = 1;
    return;
  }
  for (const t of TARGETS) {
    const rep = reportTarget(ix, t, tag, 'VERDICT', formatPage(outcomes.find((o) => o.host === t.host)));
    rep.lines.forEach((l) => say(l));
  }
  const doc = findRequests(ix, 'GET', new URL(liveUrl).href);
  if (doc.length === 0) say('  document request: none began GET ' + new URL(liveUrl).href + ' in the NetLog');
  else {
    const s = summarizeRequest(ix, doc[0]);
    say('  document request (information only): ' + facts(s));
  }
  consoleErrors.slice(0, 4).forEach((c) => say('  console: ' + c));
}

async function main() {
  const argv = process.argv.slice(2);
  const opts = { selfTest: false, rehearse: false, live: false, label: 'run', samples: 3 };
  for (const a of argv) {
    const label = /^--label=([A-Za-z0-9_-]{1,20})$/.exec(a);
    const samples = /^--samples=(\d{1,2})$/.exec(a);
    if (a === '--self-test') opts.selfTest = true;
    else if (a === '--rehearse') opts.rehearse = true;
    else if (a === '--live') opts.live = true;
    else if (label !== null) opts.label = label[1];
    else if (samples !== null && Number(samples[1]) >= 1 && Number(samples[1]) <= 10) opts.samples = Number(samples[1]);
    else { say('unknown argument: ' + a + '  (usage: --self-test --rehearse --live --label=<word> --samples=<1-10>)'); process.exitCode = 2; return; }
  }
  if (!opts.selfTest && !opts.rehearse && !opts.live) opts.live = true;

  const watchdog = setTimeout(() => { say('WATCHDOG: no result after ' + WATCHDOG_MS + ' ms, stopping'); process.exit(1); }, WATCHDOG_MS);
  watchdog.unref();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blp-'));
  const proof = { selfTest: 'not run', rehearsal: 'not run' };
  try {
    if (opts.selfTest) {
      const r = selfTest();
      proof.selfTest = r.passed + '/' + r.total;
      if (!r.ok) process.exitCode = 1;
    }
    let pw = null;
    if (opts.rehearse || opts.live) pw = loadPlaywright();
    if (opts.rehearse) {
      const ok = await rehearse(pw.chromium, tmp);
      proof.rehearsal = ok ? 'PASS' : 'FAIL';
      if (!ok) process.exitCode = 1;
    }
    if (opts.live) {
      say('browser-lookup-probe format=' + FORMAT + ' label=' + opts.label + ' time=' + new Date().toISOString() + ' node=' + process.version + ' playwright=' + pw.version + ' image=' + envOrNa('ImageVersion'));
      say('proof: self-test=' + proof.selfTest + ' rehearsal=' + proof.rehearsal);
      const liveUrl = extractLiveUrl(fs.readFileSync(TEST_FILE, 'utf8'));
      say('document: ' + liveUrl + ' (LIVE_URL in field_browser.test.js)');
      say(panelHostsLine(fs.readFileSync(PANEL_FILE, 'utf8')));
      try {
        const ss = execFileSync('ss', ['-ltn'], { encoding: 'utf8', timeout: 5000 });
        const hits = parseListeners(ss);
        say('listeners on :80/:443: ' + (hits.length === 0 ? 'none' : hits.length));
        hits.slice(0, 8).forEach((h) => say('  ' + h));
      } catch (e) {
        say('listeners on :80/:443: ss is not usable here (' + firstLine(e) + ')');
      }
      for (let k = 1; k <= opts.samples; k += 1) await liveSample(pw.chromium, liveUrl, k, opts.samples, tmp);
      say('COVERAGE: ' + opts.samples + ' fresh browser(s) x ' + TARGETS.length + ' hosts = ' + opts.samples * TARGETS.length + ' request(s), one per host per browser, started by this step (' + opts.label + '); the HEAD of smoke.js stands in for the panel\'s GET. The browser that runs the tests is NOT instrumented and the panel\'s own requests are not observed.');
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((e) => {
  say('PROBE-ERROR: ' + (e !== null && typeof e === 'object' && typeof e.stack === 'string' ? e.stack.split('\n').slice(0, 5).join(' | ') : String(e)));
  process.exitCode = 1;
});
