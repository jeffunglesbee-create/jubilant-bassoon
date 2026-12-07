// layer2_gate.js — does Layer 2 (a vision call per screenshot, four per run) run for THIS workflow run?
//
// Owner, 2026-12-07: "everything else go with Claude's best recommendations". The recommendation (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md item 4, and
// field-relay-nba docs/CC-CMD-2026-12-03-courier-layer2-hop-1042.md): Layer 2 runs when a person asks (workflow_dispatch) and when a push changed a file that deploys,
// because only then are the screenshots of a page that differs from the last one a human read. Every other push skips it, and says so. The cost per run was never
// measured (no call had succeeded before the Courier's model id was fixed), so this bounds the spend rather than estimates it.
//
// The changed files come from GitHub's compare API (the whole push, not only its last commit). When they cannot be read (a new branch has an all-zero `before`, a
// force-push leaves a `before` that no longer exists, the API errors) the answer is RUN, with the reason printed: a named outcome in the direction that shows more,
// not a silent substitute for the missing list.
//
//   node layer2_gate.js              CI: reads the event from the environment, prints the decision, writes `run=true|false` to $GITHUB_OUTPUT
//   node layer2_gate.js --self-test  the decision over enumerated cases
'use strict';

// The files whose push triggers a deploy (CLAUDE.md "Deploy": .github/workflows/deploy-gate.yml, trigger paths). Exact names, not prefixes.
const DEPLOY_PATHS = ['index.html', 'sw.js', 'field_utils.js', 'wrangler.jsonc'];

function decide({ event, changed, unknownWhy }) {
  if (event === 'workflow_dispatch') return { run: true, reason: 'a person dispatched the workflow' };
  if (event !== 'push') return { run: false, reason: `the event is ${event || 'unknown'}, not a push or a dispatch` };
  if (changed === null || changed === undefined) return { run: true, reason: `the push's changed files could not be read (${unknownWhy || 'no reason given'}), so Layer 2 runs rather than skipping on a guess` };
  const hit = changed.filter((f) => DEPLOY_PATHS.includes(f));
  if (hit.length > 0) return { run: true, reason: `the push changed a deploying file: ${hit.join(', ')}` };
  return { run: false, reason: `the push changed ${changed.length} file(s) and none of them deploys (${DEPLOY_PATHS.join(', ')})` };
}

async function changedFiles({ repo, before, sha, token, fetchImpl = fetch }) {
  if (!before || /^0+$/.test(before)) return { changed: null, why: 'the push has no `before` commit (a new branch)' };
  try {
    const r = await fetchImpl(`https://api.github.com/repos/${repo}/compare/${before}...${sha}?per_page=100`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) return { changed: null, why: `the compare API answered ${r.status}` };
    const j = await r.json();
    const files = Array.isArray(j.files) ? j.files.map((f) => f.filename) : null;
    if (files === null) return { changed: null, why: 'the compare answer carried no files list' };
    if (files.length >= 100) return { changed: null, why: 'the compare answer is paged at 100 files and the rest were not read' };
    return { changed: files, why: null };
  } catch (e) {
    return { changed: null, why: `the compare request failed: ${String(e && e.message || e).slice(0, 80)}` };
  }
}

const CASES = [
  ['a dispatch runs', { event: 'workflow_dispatch', changed: [] }, true],
  ['a dispatch runs even when the changed list is unknown', { event: 'workflow_dispatch', changed: null }, true],
  ['index.html deploys', { event: 'push', changed: ['docs/a.md', 'index.html'] }, true],
  ['sw.js deploys', { event: 'push', changed: ['sw.js'] }, true],
  ['field_utils.js deploys', { event: 'push', changed: ['field_utils.js'] }, true],
  ['wrangler.jsonc deploys', { event: 'push', changed: ['wrangler.jsonc'] }, true],
  ['a docs-and-workflow push does not', { event: 'push', changed: ['docs/a.md', '.github/workflows/smoke-and-verify.yml', 'layer2_gate.js'] }, false],
  ['an outbox-only push does not', { event: 'push', changed: ['outbox/x.json'] }, false],
  ['a push with no files does not', { event: 'push', changed: [] }, false],
  ['a nested index.html is not the deploying one', { event: 'push', changed: ['src/legacy/index.html'] }, false],
  ['a name that merely starts like a deploying file is not one', { event: 'push', changed: ['index.html.bak', 'sw.jsx'] }, false],
  ['src/legacy/field.js alone does not (the hook syncs it into index.html, which then appears in the push)', { event: 'push', changed: ['src/legacy/field.js'] }, false],
  ['an unreadable changed list runs, and says why', { event: 'push', changed: null, unknownWhy: 'the compare API answered 404' }, true],
  ['a schedule does not', { event: 'schedule', changed: ['index.html'] }, false],
  ['a pull request does not', { event: 'pull_request', changed: ['index.html'] }, false],
  ['no event does not', { event: undefined, changed: ['index.html'] }, false],
];

// The compare reader, against a stub that records what it was asked and answers what each case says.
async function readerCases() {
  const ok = (body) => ({ ok: true, status: 200, json: async () => body });
  const many = Array.from({ length: 100 }, (_, i) => ({ filename: `f${i}.md` }));
  const base = { repo: 'o/r', before: 'a'.repeat(40), sha: 'b'.repeat(40), token: 'TOKEN' };
  const run = async (answer, over = {}) => {
    const asked = [];
    const fetchImpl = async (url, init) => { asked.push({ url, auth: init && init.headers && init.headers.Authorization }); if (answer instanceof Error) throw answer; return answer; };
    try {
      const r = await changedFiles({ ...base, ...over, fetchImpl });
      return { ...r, asked };
    } catch (e) {
      return { changed: undefined, why: null, threw: String(e && e.message || e), asked };   // a throw is a failed check with a FAIL line, not a crash
    }
  };
  const files = await run(ok({ files: [{ filename: 'index.html' }, { filename: 'docs/a.md' }] }));
  const zero = await run(ok({ files: [] }), { before: '0'.repeat(40) });
  const none = await run(ok({ files: [] }), { before: '' });
  const nf = await run({ ok: false, status: 404, json: async () => ({}) });
  const thrown = await run(new Error('socket hang up'));
  const nolist = await run(ok({}));
  const paged = await run(ok({ files: many }));
  const nearly = await run(ok({ files: many.slice(0, 99) }));
  return [
    ['the compare reads the files of the whole push', files, (r) => r.changed && r.changed.join() === 'index.html,docs/a.md' && r.why === null],
    ['the compare asks for before...sha, with the token, of the repository', files, (r) => r.asked.length === 1 && r.asked[0].url.startsWith(`https://api.github.com/repos/o/r/compare/${'a'.repeat(40)}...${'b'.repeat(40)}`) && r.asked[0].auth === 'Bearer TOKEN'],
    ['an all-zero before is a new branch, and is not asked', zero, (r) => r.changed === null && /new branch/.test(r.why) && r.asked.length === 0],
    ['no before is not asked either', none, (r) => r.changed === null && r.asked.length === 0],
    ['a 404 is unreadable and names the status', nf, (r) => r.changed === null && /404/.test(r.why)],
    ['a thrown request is unreadable and says it failed', thrown, (r) => r.changed === null && /request failed: socket hang up/.test(r.why)],
    ['an answer with no files list is unreadable', nolist, (r) => r.changed === null && /no files list/.test(r.why)],
    ['100 files may be a page, not the push: unreadable', paged, (r) => r.changed === null && /paged at 100/.test(r.why)],
    ['99 files are read whole', nearly, (r) => Array.isArray(r.changed) && r.changed.length === 99],
  ];
}

async function selfTest() {
  let bad = 0;
  for (const [name, input, want] of CASES) {
    const got = decide(input);
    if (got.run !== want || typeof got.reason !== 'string' || got.reason === '') { bad++; console.error(`FAIL ${name}: run=${got.run}, wanted ${want}; reason "${got.reason}"`); } else console.log(`ok   ${name}`);
  }
  const named = decide({ event: 'push', changed: ['docs/a.md', 'sw.js'] }).reason;
  if (!/sw\.js/.test(named) || /docs\/a\.md/.test(named)) { bad++; console.error(`FAIL a deploying push's reason does not name the deploying file alone: "${named}"`); }
  const why = decide({ event: 'push', changed: null, unknownWhy: 'the compare API answered 404' }).reason;
  if (!/the compare API answered 404/.test(why)) { bad++; console.error(`FAIL an unreadable list's reason does not carry the cause: "${why}"`); }
  if (DEPLOY_PATHS.length !== 4) { bad++; console.error(`FAIL the deploying files are ${DEPLOY_PATHS.length}, not the four CLAUDE.md names`); }
  const reader = await readerCases();
  for (const [name, got, check] of reader) {
    if (!check(got)) { bad++; console.error(`FAIL ${name}: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`);
  }
  const total = CASES.length + 3 + reader.length;
  if (bad) { console.error(`FAIL ${bad} of ${total} checks`); process.exit(1); }
  console.log(`self-test: ${total} of ${total} checks`);
}

async function main() {
  if (process.argv.includes('--self-test')) return selfTest();
  const event = process.env.GITHUB_EVENT_NAME;
  let changed = null, why = null;
  if (event === 'push') ({ changed, why } = await changedFiles({ repo: process.env.GITHUB_REPOSITORY, before: process.env.BEFORE, sha: process.env.GITHUB_SHA, token: process.env.GH_TOKEN }));
  const d = decide({ event, changed, unknownWhy: why });
  console.log(`${d.run ? 'Layer 2 runs' : 'Layer 2 skipped'}: ${d.reason}.`);
  if (process.env.GITHUB_OUTPUT) require('fs').appendFileSync(process.env.GITHUB_OUTPUT, `run=${d.run}\n`);
}

if (require.main === module) main().catch((e) => { console.error(`layer2_gate: ${e && e.message || e}`); process.exit(1); });
module.exports = { decide, DEPLOY_PATHS };
