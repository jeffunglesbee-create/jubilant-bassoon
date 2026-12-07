#!/usr/bin/env node
/**
 * Rule 90 for layer2_gate.js: each mutation breaks ONE thing in a copy of the file and the copy's own --self-test must go red. CAUGHT = exit 1 with a FAIL line; a crash or any other
 * exit is a harness error; an anchor that is missing or not unique applies nothing and fails the harness by name.
 *
 * DECLARED BEFORE THE FIRST RUN: every mutation below must be CAUGHT.
 * NOT COVERED, stated where the result is read (Rule 91): the real GitHub compare API (the reader runs against a stub: smoke-and-verify.yml's first push after this lands is the
 * live read, and its log line is the artifact), the 20-second timeout, and the $GITHUB_OUTPUT write (a mutant of it is not exercised by --self-test).
 */
import { readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const SRC = 'layer2_gate.js'
const src = readFileSync(SRC, 'utf8')
const dir = mkdtempSync(join(tmpdir(), 'mutate-layer2-gate-'))
process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
const run = (file) => new Promise((resolve) => {
  execFile(process.execPath, [file, '--self-test'], { encoding: 'utf8', timeout: 120000 }, (err, stdout, stderr) => {
    if (err === null) { resolve('pass'); return }
    resolve(err.code === 1 && /^FAIL /m.test(String(stderr)) ? 'red' : 'error')
  })
})
const copy = join(dir, 'clean.js'); writeFileSync(copy, src)
const [onSource, onCopy] = await Promise.all([run(SRC), run(copy)])
if (onSource !== 'pass' || onCopy !== 'pass') { console.log(`FAIL: the self-test is not green on clean source (source: ${onSource}, copy: ${onCopy}).`); process.exit(1) }
console.log('baseline: the self-test passes on the source and on an unmutated copy\n')

const M = [
  // the decision
  ['sw.js is not a deploying file', "const DEPLOY_PATHS = ['index.html', 'sw.js', 'field_utils.js', 'wrangler.jsonc']", "const DEPLOY_PATHS = ['index.html', 'field_utils.js', 'wrangler.jsonc']"],
  ['wrangler.jsonc is not a deploying file', "'field_utils.js', 'wrangler.jsonc']", "'field_utils.js']"],
  ['field_utils.js is not a deploying file', "'sw.js', 'field_utils.js', 'wrangler.jsonc']", "'sw.js', 'wrangler.jsonc']"],
  ['index.html is not a deploying file', "['index.html', 'sw.js',", "['sw.js',"],
  ['a docs file is a deploying file', "'field_utils.js', 'wrangler.jsonc']", "'field_utils.js', 'wrangler.jsonc', 'layer2_gate.js']"],
  ['a deploying file is found by containing its name', "const hit = changed.filter((f) => DEPLOY_PATHS.includes(f))", "const hit = changed.filter((f) => DEPLOY_PATHS.some((p) => f.includes(p)))"],
  ['a deploying file is found by starting with its name', "const hit = changed.filter((f) => DEPLOY_PATHS.includes(f))", "const hit = changed.filter((f) => DEPLOY_PATHS.some((p) => f.startsWith(p)))"],
  ['a deploying file is found by ending with its name', "const hit = changed.filter((f) => DEPLOY_PATHS.includes(f))", "const hit = changed.filter((f) => DEPLOY_PATHS.some((p) => f.endsWith(p)))"],
  ['a dispatch does not run', "return { run: true, reason: 'a person dispatched the workflow' }", "return { run: false, reason: 'a person dispatched the workflow' }"],
  ['a schedule or a pull request runs', "if (event !== 'push') return { run: false,", "if (event !== 'push') return { run: true,"],
  ['an unreadable list skips', "if (changed === null || changed === undefined) return { run: true,", "if (changed === null || changed === undefined) return { run: false,"],
  ['an empty list runs', "return { run: false, reason: `the push changed ${changed.length} file(s)", "return { run: true, reason: `the push changed ${changed.length} file(s)"],
  ['an unreadable list does not say why', "(${unknownWhy || 'no reason given'})", "(unknown)"],
  ['a deploying push does not say which file', "the push changed a deploying file: ${hit.join(', ')}", "the push changed a deploying file"],
  // the reader
  ['the reader asks for two dots', "compare/${before}...${sha}", "compare/${before}..${sha}"],
  ['the reader asks for after...before', "compare/${before}...${sha}", "compare/${sha}...${before}"],
  ['the reader sends no token', "Authorization: `Bearer ${token}`, ", ""],
  ['the reader asks the wrong repository', "repos/${repo}/compare", "repos/${repo}x/compare"],
  ['the reader asks for a new branch', "if (!before || /^0+$/.test(before))", "if (!before)"],
  ['the reader asks when there is no before', "if (!before || /^0+$/.test(before))", "if (/^0+$/.test(before))"],
  ['the reader treats a 404 as no files', "if (!r.ok) return { changed: null, why: `the compare API answered ${r.status}` }", "if (!r.ok) return { changed: [], why: null }"],
  ['the reader names no status', "the compare API answered ${r.status}", "the compare API answered"],
  ['the reader lets a thrown request escape', "} catch (e) {\n    return { changed: null, why: `the compare request failed", "} catch (e) {\n    throw e; return { changed: null, why: `the compare request failed"],
  ['the reader treats a missing files list as empty', "const files = Array.isArray(j.files) ? j.files.map((f) => f.filename) : null", "const files = Array.isArray(j.files) ? j.files.map((f) => f.filename) : []"],
  ['the reader reads 100 files as the whole push', "if (files.length >= 100)", "if (files.length > 100)"],
  ['the reader never pages', "if (files.length >= 100)", "if (false)"],
  ['the reader reads the wrong field', "j.files.map((f) => f.filename)", "j.files.map((f) => f.sha)"],
]

let caught = 0, survived = 0, errors = 0, notApplied = 0, i = 0
for (const [name, find, replace] of M) {
  i++
  const n = src.split(find).length - 1
  if (n !== 1) { notApplied++; console.log(`NOT APPLIED ${name}: the anchor occurs ${n} times, not once`); continue }
  const file = join(dir, `m${i}.js`)
  writeFileSync(file, src.replace(find, () => replace))
  const verdict = await run(file)
  if (verdict === 'red') { caught++; console.log(`CAUGHT     ${name}`) }
  else if (verdict === 'pass') { survived++; console.log(`SURVIVED   ${name}`) }
  else { errors++; console.log(`ERROR      ${name}`) }
}
console.log(`\n${M.length} mutations: ${caught} caught, ${survived} survived, ${errors} harness errors, ${notApplied} not applied`)
process.exit(survived + errors + notApplied === 0 ? 0 : 1)
