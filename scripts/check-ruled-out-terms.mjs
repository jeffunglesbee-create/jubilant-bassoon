#!/usr/bin/env node
/**
 * Whoop is not part of FIELD. The owner ruled it out on 2026-09-19 ("Rip out whoop entirely") and again on 2026-12-02 ("Whoop should never be associated with field").
 *
 * WHY THIS EXISTS. The first removal took Whoop out of the relay and not out of THIS repository, where three workflows kept running it (a daily fetch, a weekly headless login to a
 * personal account from an email and a password held as secrets, and the fetch's own self-heal) for months, green, in a PUBLIC repository, while nothing noticed: every guard here asks
 * whether code is correct, and none asked whether it belongs. field-relay-nba has the same kind of guard (scripts/check-no-foreign-domain.mjs, a declared list), and this repository had none.
 *
 * WHAT IT CHECKS. No tracked file's NAME or CONTENT mentions "whoop" (case-insensitive), except the records of what was built and removed (docs/ and outbox/) and this file. It is one declared
 * term, not a classifier. Binary files are checked by name only (their bytes are not read as text). READ-ONLY.
 *
 *   node scripts/check-ruled-out-terms.mjs --self-test
 *   node scripts/check-ruled-out-terms.mjs
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

export const TERM = 'whoop'
// History is not association: docs/ and outbox/ hold the records of what was built and removed, and git history holds the rest. This file has to name the term to check for it.
export const EXEMPT = [/^docs\//, /^outbox\//, /^scripts\/check-ruled-out-terms\.mjs$/]
const isText = (buf) => !buf.includes(0)

// files: tracked paths. read(path) -> Buffer. Pure over both, so the self-test needs no repository.
export function offenders(files, read) {
  const out = []
  for (const f of files) {
    if (EXEMPT.some((re) => re.test(f))) continue
    if (f.toLowerCase().includes(TERM)) { out.push({ file: f, in: 'name' }); continue }
    const buf = read(f)
    if (isText(buf) && buf.toString('utf8').toLowerCase().includes(TERM)) out.push({ file: f, in: 'content' })
  }
  return out
}

// An empty scan is a FAILURE: a matcher that read no files finds nothing, which looks exactly like a clean tree.
export function verdict(scanned, found) {
  if (scanned === 0) return 'nothing-scanned'
  return found.length ? 'whoop-present' : 'ok'
}

if (process.argv.includes('--self-test')) {
  let bad = 0, n = 0
  const one = (label, got, want) => { n++; if (JSON.stringify(got) === JSON.stringify(want)) console.log(`  PASS  ${label}`); else { bad++; console.log(`  FAIL  ${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`) } }
  const tree = (m) => ({ files: Object.keys(m), read: (f) => Buffer.from(m[f]) })
  const run = (m) => { const t = tree(m); return offenders(t.files, t.read) }
  one('a workflow named for it is found by NAME', run({ '.github/workflows/whoop-fetch.yml': 'name: x' }).map((o) => o.in), ['name'])
  one('a script that only mentions it in its content is found by CONTENT', run({ 'scripts/x.mjs': "fetch('https://api.prod.WhOoP.com')" }).map((o) => o.in), ['content'])
  one('case does not hide it', run({ 'a.yml': 'WHOOP_PASSWORD' }).length, 1)
  one('a clean tree has no offender', run({ 'index.html': '<html></html>', 'scripts/a.mjs': 'x' }).length, 0)
  one('docs/ is a record, not an association', run({ 'docs/CC-CMD-x.md': 'whoop was removed' }).length, 0)
  one('outbox/ is a record, not an association', run({ 'outbox/whoop-auth-log.txt': 'whoop' }).length, 0)
  one('this file is exempt, because it has to name the term', run({ 'scripts/check-ruled-out-terms.mjs': 'whoop' }).length, 0)
  one('a look-alike path is NOT exempt', run({ 'docsx/a.md': 'whoop', 'xoutbox/a.txt': 'whoop' }).length, 2)
  one('a binary file is not read as text', offenders(['a.png'], () => Buffer.concat([Buffer.from([0x89, 0x50, 0x00]), Buffer.from('whoop')])).length, 0)
  one('but a binary file NAMED for it is found', offenders(['whoop-auth-1.png'], () => Buffer.from([0, 1, 2])).map((o) => o.in), ['name'])
  one('nothing scanned is a failure', verdict(0, []), 'nothing-scanned')
  one('a hit fails', verdict(3, [{ file: 'x', in: 'name' }]), 'whoop-present')
  one('clean passes', verdict(3, []), 'ok')
  console.log(bad ? `\n${bad} FAILED` : `\nself-test: ${n}/${n}`)
  process.exit(bad ? 1 : 0)
}

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean)
const exempt = files.filter((f) => EXEMPT.some((re) => re.test(f))).length
const found = offenders(files, (f) => readFileSync(f))
const v = verdict(files.length, found)
for (const o of found) console.log(`  ${o.file}  (${o.in})`)
console.log(`COVERAGE: ${files.length} tracked files, ${exempt} exempt (docs/, outbox/, this file); the other ${files.length - exempt} were checked by name and, when text, by content. History (git log) is not scanned.`)
console.log(v === 'ok' ? 'PASS: nothing in this repository outside its records mentions Whoop.' : v === 'nothing-scanned' ? 'FAIL: no file was scanned.' : `FAIL: ${found.length} file(s) mention Whoop. It is not part of FIELD.`)
process.exit(v === 'ok' ? 0 : 1)
