#!/usr/bin/env python3
# Rule 90: an assertion is not trusted until it has failed on purpose.
# Breaks scripts/drama_seasons.py one way at a time and requires `--self-test` to go red
# BECAUSE OF A FAIL LINE (not a crash). Every anchor must occur exactly once and be applied
# (the corollary: NOT CAUGHT with no mutation applied is worse than no test).
#
# Three layers of the self-test are exercised separately so neither is credited for the other:
#   both        the file as written
#   table-only  the 21-year loop disabled   (`while d <= end:` -> `while False:`)
#   loop-only   the date table disabled     (the `for ... in table:` check loop replaced by `pass`)
#
# usage (from the repository root):
#   python3 outbox/drama-seasons-mutation-proof-2026-12-03.py scripts/drama_seasons.py
# Recorded run: outbox/drama-seasons-mutation-proof-2026-12-03.log (36 runs, ALL AS EXPECTED).
# Evidence for outbox/cc-session-2026-12-03-drama-window.md, not a gate: nothing in CI calls it.

import os, subprocess, sys, tempfile

SRC = sys.argv[1]
src = open(SRC).read()
applied_log = []


def apply(text, anchor, repl):
    n = text.count(anchor)
    if n != 1:
        print(f'ABORT: anchor occurs {n} times, need exactly 1: {anchor!r}')
        sys.exit(2)
    out = text.replace(anchor, repl)
    if out == text:
        print(f'ABORT: replacement changed nothing: {anchor!r}')
        sys.exit(2)
    return out


def run(text):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'drama_seasons.py')
        with open(p, 'w') as f:
            f.write(text)
        r = subprocess.run([sys.executable, '-I', p, '--self-test'], capture_output=True, text=True, timeout=120)
        return r.returncode, r.stdout, r.stderr


def classify(rc, out, err):
    if rc == 0:
        return 'NOT CAUGHT'
    if 'Traceback' in err or 'SyntaxError' in err:
        return 'CRASH'
    return 'CAUGHT' if 'FAIL' in out else 'RED-NO-FAIL-LINE'


LAYERS = {
    'both': lambda t: t,
    'table-only': lambda t: apply(t, 'while d <= end:', 'while False:'),
    'loop-only': lambda t: apply(
        t,
        '    for d, want, why in table:\n        check(d.isoformat(), default_seasons(d), want, why)\n',
        '    pass\n'),
}

# product-side mutants: the rule itself is broken; every layer that is on must notice
PRODUCT = [
    ('boundary >= 3 -> > 3', 'today.month >= 3', 'today.month > 3'),
    ('boundary >= 3 -> >= 2', 'today.month >= 3', 'today.month >= 2'),
    ('boundary >= 3 -> >= 4', 'today.month >= 3', 'today.month >= 4'),
    ('after boundary: year - 1 -> year', 'today.year - 1 if', 'today.year if'),
    ('before boundary: year - 2 -> year - 1', 'else today.year - 2', 'else today.year - 1'),
    ('window reversed (recency weights would invert)', '[last - 2, last - 1, last]', '[last, last - 1, last - 2]'),
    ('window one season behind', '[last - 2, last - 1, last]', '[last - 3, last - 2, last - 1]'),
    ('window one season ahead', '[last - 2, last - 1, last]', '[last - 1, last, last + 1]'),
    ('window of two seasons', '[last - 2, last - 1, last]', '[last - 1, last]'),
    ('window of four seasons', '[last - 2, last - 1, last]', '[last - 3, last - 2, last - 1, last]'),
]
# checker-side mutant: the invariant loop's own definition of "complete" is wrong while the product is right;
# it must turn the loop red (so the loop is sensitive), and cannot turn the table red
CHECKER = [
    ('loop invariant: complete from Feb 1 instead of Mar 1', 'date(s + 1, 3, 1)', 'date(s + 1, 2, 1)'),
]

bad = 0
total_runs = 0
print('baselines (each layer on the unmutated file must pass, or its CAUGHT results mean nothing):')
layer_src = {}
for name, fn in LAYERS.items():
    t = fn(src)
    layer_src[name] = t
    rc, out, err = run(t)
    total_runs += 1
    ok = rc == 0
    print(f'  {name:11s} exit {rc}  {"PASS" if ok else "FAIL <- baseline broken"}')
    if not ok:
        bad += 1

print('\nproduct-side mutants (expect CAUGHT in every layer):')
for label, anchor, repl in PRODUCT:
    cells = []
    for lname in LAYERS:
        t = apply(layer_src[lname], anchor, repl)
        rc, out, err = run(t)
        total_runs += 1
        c = classify(rc, out, err)
        cells.append(f'{lname}={c}')
        if c != 'CAUGHT':
            bad += 1
    print(f'  {label:52s} ' + '  '.join(cells))

print('\nchecker-side mutant (expect CAUGHT by both and loop-only, NOT CAUGHT by table-only):')
for label, anchor, repl in CHECKER:
    for lname, want in (('both', 'CAUGHT'), ('loop-only', 'CAUGHT'), ('table-only', 'NOT CAUGHT')):
        t = apply(layer_src[lname], anchor, repl)
        rc, out, err = run(t)
        total_runs += 1
        c = classify(rc, out, err)
        ok = c == want
        print(f'  {label:52s} {lname:10s} -> {c:10s} (want {want}) {"ok" if ok else "WRONG"}')
        if not ok:
            bad += 1

n_prod = len(PRODUCT)
print(f'\ncoverage: {n_prod} product mutants x {len(LAYERS)} layers + {len(CHECKER)} checker mutant x 3 layers + {len(LAYERS)} baselines = {total_runs} runs; anchors all unique and applied')
print('RESULT: ' + ('ALL AS EXPECTED' if bad == 0 else f'{bad} UNEXPECTED'))
sys.exit(1 if bad else 0)
