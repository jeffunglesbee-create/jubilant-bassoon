#!/usr/bin/env python3
"""
drive-upload-select-sim-2026-12-21.py -- runs the REAL "Find new outbox .md files" step and the REAL
"Upload to Drive via Apps Script" step of jubilant-bassoon's drive-upload-outbox.yml against a scratch git
repository, with a local HTTP server standing in for the Apps Script. It reads the step text out of the workflow
file given on the command line, so a mutation of that file changes what runs.

  python3 drive-upload-select-sim-2026-12-21.py <workflow.yml> [--mutants] [--pipefail]   (needs python3, git, bash and PyYAML)

Method taken from field-relay-nba's sim_drive_select.py (its outbox/drive-upload-select-sim-2026-12-15.log),
adapted to this repository's workflow, which has no schedule path, no ledger step and no ledger file. Added here:
a push that only edits one doc (the defect itself), a push that changes no .md doc, a nested doc, a revised doc whose
first line is empty (titled by its basename), a doc edited in two commits of one push, a dispatch with no pattern,
the payload keys of the POST, one row on a dirty /tmp (the only environment in which `>` and `>>` on the revised list differ; a
hosted runner never has one), and a second pass under `bash --noprofile --norc -eo pipefail` (GitHub's shell when a
step names `shell: bash`; the default for a step that names none is `bash -e {0}`).

What is simulated: the four branches of the select step -- workflow_dispatch with a pattern, workflow_dispatch
without one, push with an all-zero BEFORE, push over a range (run for three different pushes) -- and, after each, the
upload step, which posts to the local server. The server records the body of every POST and answers {"id": "sim-N"}.

What is NOT simulated (printed with the result, Rule 91): GitHub's `paths:` filter that decides whether a push starts
the workflow at all, the real Apps Script, Drive, the GitHub-hosted runner image and its locale, a force push (a BEFORE
that is not reachable). The only rewrite of step text is /tmp/ -> a scratch directory and ${{ ... }} -> literal values;
both are counted and asserted. The bash processes get a minimal environment (PATH, HOME, locale, and the variables the
real step receives): no token or credential of the host is passed, and the secret is the dummy value "sim-secret".

Exit 0 when every assertion passes, 1 otherwise. With --mutants it also applies each mutant to a copy of the
workflow, asserts the anchor is unique and was applied, and requires the run to go red; it exits 1 if any mutant is
NOT CAUGHT, and it does not run them at all when the unmutated workflow is red (a mutant on a red base proves nothing).
"""
import hashlib
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading

import yaml

ZERO = "0" * 40
EMDASH = "\u2014"
FOLDER = "0ABxH84VndHL7Uk9PVA"  # the folderId the workflow sends; pinned so a change to the payload is seen
SHELLS = {
    "bash -e": ["bash", "-e", "-c"],
    "bash --noprofile --norc -eo pipefail": ["bash", "--noprofile", "--norc", "-eo", "pipefail", "-c"],
}


# ---------------------------------------------------------------- step text
def load_steps(workflow_path):
    wf = yaml.safe_load(open(workflow_path, encoding="utf-8"))
    steps = wf["jobs"]["upload"]["steps"]
    files = [s for s in steps if s.get("id") == "files"]
    upload = [s for s in steps if s.get("name") == "Upload to Drive via Apps Script"]
    assert len(files) == 1, f"expected exactly one step with id 'files', found {len(files)}"
    assert len(upload) == 1, f"expected exactly one upload step, found {len(upload)}"
    return files[0]["run"], upload[0]["run"]


def render(text, simtmp, exprs):
    """Replace ${{ expr }} with literal values and /tmp/ with the scratch dir."""
    def sub_expr(m):
        key = m.group(1).strip()
        assert key in exprs, f"unmapped expression ${{{{ {key} }}}}"
        return exprs[key]
    out = re.sub(r"\$\{\{(.*?)\}\}", sub_expr, text)
    assert "${{" not in out, "an expression was left unrendered"
    n = out.count("/tmp/")
    assert n > 0, "no /tmp/ path found to redirect: the step text changed shape"
    out = out.replace("/tmp/", simtmp + "/")
    assert "/tmp/" not in out.replace(simtmp, ""), "a /tmp/ path survived the redirect"
    return out


# ------------------------------------------------------------- scratch repo
def git(repo, *args):
    e = {"PATH": os.environ["PATH"], "HOME": repo, "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1"}
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, env=e)
    assert r.returncode == 0, f"git {' '.join(args)} failed: {r.stderr.strip()}"
    return r.stdout.strip()


def write(repo, rel, text):
    p = os.path.join(repo, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)


def commit(repo, msg):
    git(repo, "add", "-A")
    git(repo, "commit", "-q", "-m", msg)
    return git(repo, "rev-parse", "HEAD")


def make_repo(root):
    repo = os.path.join(root, "repo")
    os.makedirs(repo)
    git(repo, "init", "-q")
    git(repo, "config", "user.name", "sim")
    git(repo, "config", "user.email", "sim@example.invalid")
    # c1: the state before the first push
    write(repo, "outbox/a.md", "# Doc A\nv1\n")
    write(repo, "outbox/b.md", "# Doc B\nv1\n")
    write(repo, "outbox/r.md", "# Doc R\nv1\n")
    write(repo, "outbox/x.log", "log v1\n")
    write(repo, "outbox/q.md.md", "# Doc QQ\nv1\n")
    write(repo, "outbox/sub/e.md", "# Doc E\nv1\n")
    write(repo, "outbox/blank.md", "\nbody v1\n")
    c1 = commit(repo, "c1 base")
    # c2: modify a; add c; modify the log; delete b; modify r; add q (a substring of q.md.md); modify q.md.md;
    #     add n; modify the nested e; add the nested f; modify blank (its first line is empty)
    write(repo, "outbox/a.md", "# Doc A\nv2\n")
    write(repo, "outbox/c.md", "# Doc C\nv1\n")
    write(repo, "outbox/x.log", "log v2\n")
    os.remove(os.path.join(repo, "outbox/b.md"))
    write(repo, "outbox/r.md", "# Doc R\nv2\n")
    write(repo, "outbox/q.md", "# Doc Q\nv1\n")
    write(repo, "outbox/q.md.md", "# Doc QQ\nv2\n")
    write(repo, "outbox/n.md", "# Doc N\nv1\n")
    write(repo, "outbox/sub/e.md", "# Doc E\nv2\n")
    write(repo, "outbox/sub/f.md", "# Doc F\nv1\n")
    write(repo, "outbox/blank.md", "\nbody v2\n")
    commit(repo, "c2 edits and adds")
    # c3: revert r (no net change against c1); edit n, which c2 added; edit q.md.md a second time in this push
    write(repo, "outbox/r.md", "# Doc R\nv1\n")
    write(repo, "outbox/n.md", "# Doc N\nv2\n")
    write(repo, "outbox/q.md.md", "# Doc QQ\nv3\n")
    commit(repo, "c3 revert r, edit n, edit q.md.md again")
    # c4: edit c, which c2 added
    write(repo, "outbox/c.md", "# Doc C\nv2\n")
    c4 = commit(repo, "c4 edit c")
    # c5: a push that only edits one doc (the defect this workflow change exists for)
    write(repo, "outbox/c.md", "# Doc C\nv3\n")
    c5 = commit(repo, "c5 edit c only")
    # c6: a push that changes no .md doc
    write(repo, "outbox/x.log", "log v3\n")
    c6 = commit(repo, "c6 edit the log only")
    return repo, {"c1": c1, "c4": c4, "c5": c5, "c6": c6}


# ------------------------------------------------------------- fake Apps Script
class Recorder(http.server.BaseHTTPRequestHandler):
    posts = []

    def do_POST(self):
        n = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(n).decode("utf-8"))
        Recorder.posts.append(body)
        out = json.dumps({"id": f"sim-{len(Recorder.posts)}"}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def log_message(self, *a):
        pass


def start_server():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Recorder)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv


# ------------------------------------------------------------------- runner
def run_bash(shell, script, cwd, simtmp, env):
    e = {"PATH": os.environ["PATH"], "HOME": simtmp, "LC_ALL": "C.UTF-8",
         "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1",
         "NO_PROXY": "127.0.0.1,localhost", "no_proxy": "127.0.0.1,localhost"}
    e.update(env)
    return subprocess.run(shell + [script], cwd=cwd, env=e, capture_output=True, text=True)


def read_lines(path):
    if not os.path.exists(path):
        return None
    return [x for x in open(path, encoding="utf-8").read().split("\n") if x]


def scenario(label, shell, workflow_steps, repo, before, head, event, pattern, port, root, seed_revised=None):
    """Run both steps for one trigger path; return a dict of what happened.

    seed_revised: lines to leave in /tmp/revised.txt before the select step runs (a dirty /tmp). A GitHub-hosted
    runner starts every job on a fresh machine, so its select step never sees such a file; the one row that uses this
    exists because it is the only environment in which `>` and `>>` on that file differ.
    """
    files_text, upload_text = workflow_steps
    simtmp = os.path.join(root, "tmp-" + label)
    shutil.rmtree(simtmp, ignore_errors=True)
    os.makedirs(simtmp)
    gh_out = os.path.join(simtmp, "gh_output")
    open(gh_out, "w").close()
    if seed_revised is not None:
        with open(os.path.join(simtmp, "revised.txt"), "w", encoding="utf-8") as f:
            f.write("".join(x + "\n" for x in seed_revised))
    git(repo, "checkout", "-q", "--detach", head)
    exprs = {
        "github.event_name": event,
        "github.event.before": before,
        "github.event.inputs.file_pattern": pattern,
    }
    sel = render(files_text, simtmp, exprs)
    r1 = run_bash(shell, sel, repo, simtmp, {"GITHUB_OUTPUT": gh_out, "GITHUB_SHA": head})
    out = {"select_rc": r1.returncode, "select_stdout": r1.stdout, "select_stderr": r1.stderr}
    out["found"] = "found=true" in open(gh_out).read()
    out["new"] = read_lines(os.path.join(simtmp, "new-files.txt")) or []
    out["revised"] = read_lines(os.path.join(simtmp, "revised.txt"))  # None when no step wrote the file
    Recorder.posts = []
    out["posts"] = []
    out["upload_rc"] = None
    out["upload_stdout"] = ""
    out["upload_stderr"] = ""
    if out["found"]:
        up = render(upload_text, simtmp, {})
        r2 = run_bash(shell, up, repo, simtmp, {
            "APPS_SCRIPT_URL": f"http://127.0.0.1:{port}/exec",
            "APPS_SCRIPT_SECRET": "sim-secret",
            "GITHUB_SHA": head,
        })
        out["upload_rc"] = r2.returncode
        out["upload_stdout"] = r2.stdout
        out["upload_stderr"] = r2.stderr
        out["posts"] = list(Recorder.posts)
    return out


class Asserts:
    def __init__(self):
        self.rows = []

    def check(self, name, ok, detail=""):
        self.rows.append((name, bool(ok), detail))

    @property
    def failed(self):
        return [r for r in self.rows if not r[1]]


def by_content(posts):
    """Map the POSTed file text to the POSTed title (the texts in the scratch repo are all distinct)."""
    return {p["content"]: p["title"] for p in posts}


def evaluate(workflow_path, shell):
    A = Asserts()
    steps = load_steps(workflow_path)
    root = tempfile.mkdtemp(prefix="drive-sim-", dir=os.environ.get("SIM_ROOT"))
    try:
        repo, sha = make_repo(root)
        srv = start_server()
        port = srv.server_address[1]
        try:
            # ------------------------------------------ push over a range
            head = sha["c4"]
            s7 = head[:7]
            s = scenario("range", shell, steps, repo, sha["c1"], head, "push", "", port, root)
            A.check("range push: select step exits 0", s["select_rc"] == 0, s["select_stderr"][-200:])
            want_sel = {"outbox/a.md", "outbox/blank.md", "outbox/c.md", "outbox/n.md", "outbox/q.md",
                        "outbox/q.md.md", "outbox/sub/e.md", "outbox/sub/f.md"}
            A.check("range push: selects the added and the modified .md docs, nested ones included, and nothing else",
                    set(s["new"]) == want_sel and len(s["new"]) == len(want_sel), f"got {s['new']}")
            A.check("range push: a doc deleted in the push (b.md) is not selected", "outbox/b.md" not in s["new"])
            A.check("range push: a doc edited then reverted (r.md) is not selected", "outbox/r.md" not in s["new"])
            A.check("range push: a non-.md file (x.log) is not selected", "outbox/x.log" not in s["new"])
            A.check("range push: the revised list is exactly the docs modified against BEFORE",
                    s["revised"] is not None and set(s["revised"]) == {
                        "outbox/a.md", "outbox/blank.md", "outbox/q.md.md", "outbox/sub/e.md"}
                    and len(s["revised"]) == 4, f"got {s['revised']}")
            want_titles = {
                "# Doc A\nv2\n": "Doc A " + EMDASH + " rev " + s7,
                "\nbody v2\n": "blank " + EMDASH + " rev " + s7,
                "# Doc C\nv2\n": "Doc C",
                "# Doc N\nv2\n": "Doc N",
                "# Doc Q\nv1\n": "Doc Q",
                "# Doc QQ\nv3\n": "Doc QQ " + EMDASH + " rev " + s7,
                "# Doc E\nv2\n": "Doc E " + EMDASH + " rev " + s7,
                "# Doc F\nv1\n": "Doc F",
            }
            got = by_content(s["posts"])
            A.check("range push: every upload carries the HEAD text of its file and the right title "
                    "(modified docs end ' " + EMDASH + " rev <sha7>', added docs are plain)",
                    got == want_titles, f"got {got}")
            A.check("range push: one upload per selected doc, no duplicates (q.md.md was edited in two commits)",
                    len(s["posts"]) == 8 and len({p['content'] for p in s["posts"]}) == 8, f"posts={len(s['posts'])}")
            A.check("range push: an added-then-edited doc (n.md) and a substring name (q.md beside q.md.md) stay plain",
                    got.get("# Doc N\nv2\n") == "Doc N" and got.get("# Doc Q\nv1\n") == "Doc Q")
            A.check("range push: a revised doc with an empty first line is titled by its basename and tagged",
                    got.get("\nbody v2\n") == "blank " + EMDASH + " rev " + s7, f"got {got.get(chr(10) + 'body v2' + chr(10))!r}")
            A.check("range push: the POST payload keeps its four keys, the folder id and the secret from the environment",
                    bool(s["posts"]) and all(set(p) == {"secret", "title", "content", "folderId"}
                                             and p["folderId"] == FOLDER and p["secret"] == "sim-secret"
                                             for p in s["posts"]), f"keys={[sorted(p) for p in s['posts'][:1]]}")
            A.check("range push: upload step exits 0 with tagged and plain docs mixed",
                    s["upload_rc"] == 0, (s.get("upload_stderr") or "")[-200:])
            A.check("range push: the upload step reports every upload and no failure",
                    "Results: 8 uploaded, 0 failed" in s["upload_stdout"], s["upload_stdout"][-160:])
            # ---------- push over a range on a dirty /tmp (not the hosted runner's condition; see scenario())
            dz = scenario("dirty", shell, steps, repo, sha["c1"], head, "push", "", port, root, seed_revised=["outbox/c.md"])
            got_dz = by_content(dz["posts"])
            A.check("range push on a dirty /tmp: a stale revised list is overwritten, not appended to "
                    "(c.md was left on it by an earlier run and must stay plain)",
                    dz["revised"] is not None and set(dz["revised"]) == {
                        "outbox/a.md", "outbox/blank.md", "outbox/q.md.md", "outbox/sub/e.md"}
                    and got_dz.get("# Doc C\nv2\n") == "Doc C", f"revised={dz['revised']} c.md title={got_dz.get(chr(35) + ' Doc C' + chr(10) + 'v2' + chr(10))!r}")
            # ------------------------------ push that only edits one doc
            e = scenario("editonly", shell, steps, repo, sha["c4"], sha["c5"], "push", "", port, root)
            A.check("edit-only push: the edited doc is selected (this is the defect the change exists for)",
                    e["found"] and e["new"] == ["outbox/c.md"], f"found={e['found']} new={e['new']}")
            A.check("edit-only push: it is the only doc on the revised list",
                    e["revised"] == ["outbox/c.md"], f"got {e['revised']}")
            A.check("edit-only push: one upload, titled with the first line and the head commit, carrying the HEAD text",
                    [(p["title"], p["content"]) for p in e["posts"]]
                    == [("Doc C " + EMDASH + " rev " + sha["c5"][:7], "# Doc C\nv3\n")],
                    f"got {[(p['title'], p['content']) for p in e['posts']]}")
            # --------------------------------- push that changes no .md doc
            n = scenario("nomd", shell, steps, repo, sha["c5"], sha["c6"], "push", "", port, root)
            A.check("no-.md push: nothing is selected, found stays false and nothing is posted",
                    n["select_rc"] == 0 and not n["found"] and n["new"] == [] and n["posts"] == [],
                    f"rc={n['select_rc']} found={n['found']} new={n['new']} posts={len(n['posts'])}")
            # ------------------------------ push, first push (all-zero BEFORE)
            all_md = {"outbox/a.md", "outbox/blank.md", "outbox/c.md", "outbox/n.md", "outbox/q.md",
                      "outbox/q.md.md", "outbox/r.md", "outbox/sub/e.md", "outbox/sub/f.md"}
            z = scenario("zero", shell, steps, repo, ZERO, sha["c6"], "push", "", port, root)
            A.check("first push (all-zero BEFORE): selects every .md at HEAD",
                    set(z["new"]) == all_md and len(z["new"]) == len(all_md), f"got {z['new']}")
            A.check("first push: no revised list is written and no title carries a tag",
                    z["revised"] is None and z["posts"] != [] and all("rev" not in p["title"] for p in z["posts"]),
                    f"revised={z['revised']} titles={[p['title'] for p in z['posts']]}")
            # ------------------------------------------- workflow_dispatch
            d = scenario("dispatch", shell, steps, repo, sha["c1"], sha["c6"], "workflow_dispatch", "a.md", port, root)
            A.check("dispatch with a pattern: the basename pattern selects its file only",
                    d["new"] == ["outbox/a.md"], f"got {d['new']}")
            A.check("dispatch with a pattern: no revised list and a plain title carrying the HEAD text",
                    d["revised"] is None and [(p["title"], p["content"]) for p in d["posts"]]
                    == [("Doc A", "# Doc A\nv2\n")],
                    f"revised={d['revised']} posts={[(p['title'], p['content']) for p in d['posts']]}")
            da = scenario("dispatchall", shell, steps, repo, sha["c1"], sha["c6"], "workflow_dispatch", "", port, root)
            A.check("dispatch with no pattern: every .md at HEAD is selected",
                    set(da["new"]) == all_md and len(da["new"]) == len(all_md), f"got {da['new']}")
            A.check("dispatch with no pattern: no revised list and no tag in any title",
                    da["revised"] is None and da["posts"] != [] and all("rev" not in p["title"] for p in da["posts"]),
                    f"revised={da['revised']} titles={[p['title'] for p in da['posts']]}")
        finally:
            srv.shutdown()
    finally:
        shutil.rmtree(root, ignore_errors=True)
    return A


# ------------------------------------------------------------------ mutants
SEL = "--diff-filter=AM \"$BEFORE\" HEAD -- 'outbox/*.md' 2>/dev/null || echo \"\""
TAG = "grep -qxF \"$FILE\" /tmp/revised.txt 2>/dev/null && TITLE=\"$TITLE " + EMDASH + " rev ${GITHUB_SHA:0:7}\""
MUTANTS = [
    ("M1 select added only (the old filter)", SEL, SEL.replace("AM", "A")),
    ("M2 tag line removed", "            " + TAG + "\n", ""),
    ("M3 revised list written nowhere", "> /tmp/revised.txt 2>/dev/null || true", "> /dev/null 2>/dev/null || true"),
    ("M4 revised list holds the added docs, not the modified ones",
     "git diff --name-only --diff-filter=M \"$BEFORE\" HEAD -- 'outbox/*.md' > /tmp/revised.txt",
     "git diff --name-only --diff-filter=A \"$BEFORE\" HEAD -- 'outbox/*.md' > /tmp/revised.txt"),
    ("M5 whole-line match dropped (-x)", "grep -qxF \"$FILE\" /tmp/revised.txt", "grep -qF \"$FILE\" /tmp/revised.txt"),
    ("M6 every upload tagged", "grep -qxF \"$FILE\" /tmp/revised.txt 2>/dev/null &&", "true &&"),
    ("M7 deleted docs selected too", SEL, SEL.replace("AM", "AMD")),
    ("M8 pathspec widened past .md", SEL, SEL.replace("'outbox/*.md'", "'outbox/*'")),
    ("M9 the tag test stands alone (no && guard): `set -e` stops the loop at the first untagged doc",
     "grep -qxF \"$FILE\" /tmp/revised.txt 2>/dev/null && TITLE=",
     "grep -qxF \"$FILE\" /tmp/revised.txt 2>/dev/null\n            TITLE="),
    ("M10 tag shortened to six characters", "${GITHUB_SHA:0:7}", "${GITHUB_SHA:0:6}"),
    ("M11 the em dash becomes a hyphen", " " + EMDASH + " rev ${GITHUB_SHA", " - rev ${GITHUB_SHA"),
    ("M12 the first-push path also writes a revised list (every first-push title tagged)",
     "if [ \"$BEFORE\" = \"0000000000000000000000000000000000000000\" ]; then\n"
     "              NEW=$(find outbox -name '*.md' -type f 2>/dev/null | sort)",
     "if [ \"$BEFORE\" = \"0000000000000000000000000000000000000000\" ]; then\n"
     "              NEW=$(find outbox -name '*.md' -type f 2>/dev/null | sort); echo \"$NEW\" > /tmp/revised.txt"),
    ("M13 the dispatch path with a pattern also writes a revised list",
     "NEW=$(find outbox -name \"$PATTERN\" -type f 2>/dev/null | sort)",
     "NEW=$(find outbox -name \"$PATTERN\" -type f 2>/dev/null | sort); echo \"$NEW\" > /tmp/revised.txt"),
    ("M14 the revised list is appended to instead of written (equivalent on a fresh runner; caught only by the dirty /tmp row)",
     "> /tmp/revised.txt 2>/dev/null || true", ">> /tmp/revised.txt 2>/dev/null || true"),
    ("M15 the range starts at HEAD~1, the 2026-06-17 bug this workflow's first FIX paragraph describes",
     SEL, SEL.replace("\"$BEFORE\"", "HEAD~1")),
    ("M16 the tag takes characters 1 to 7 of the sha (off by one)", "${GITHUB_SHA:0:7}", "${GITHUB_SHA:1:7}"),
]


def apply_mutant(src, anchor, repl):
    n = src.count(anchor)
    assert n == 1, f"mutant anchor matched {n} times, expected exactly 1"
    out = src.replace(anchor, repl)
    assert out != src, "mutant applied but changed nothing"
    return out


def sha256(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    path = sys.argv[1]
    flags = sys.argv[2:]
    run_mutants = "--mutants" in flags
    both_shells = "--pipefail" in flags
    print(f"SIM {path}")
    print(f"workflow sha256 {sha256(path)}")
    rc = 0
    primary = "bash -e"
    A = evaluate(path, SHELLS[primary])
    for name, ok, detail in A.rows:
        print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"\n        -> {detail}"))
    print(f"TOTAL [{primary}]: {len(A.rows) - len(A.failed)} passed, {len(A.failed)} failed, of {len(A.rows)} assertions")
    if A.failed:
        rc = 1
    if both_shells:
        second = "bash --noprofile --norc -eo pipefail"
        B = evaluate(path, SHELLS[second])
        for name, ok, detail in B.failed:
            print("FAIL  " + name + f"\n        -> {detail}")
        print(f"TOTAL [{second}]: {len(B.rows) - len(B.failed)} passed, {len(B.failed)} failed, of {len(B.rows)} assertions")
        if B.failed:
            rc = 1
    print("COVERAGE: 4 of 4 branches of the select step (workflow_dispatch with a pattern, workflow_dispatch "
          "without one, push with an all-zero BEFORE, push over a range, the range branch run for three pushes: "
          "mixed, edit-only, no .md change), each followed by the real upload step against a local stand-in for "
          "the Apps Script. NOT simulated: GitHub's paths filter that decides whether a push starts the workflow, "
          "the real Apps Script, Drive, the GitHub-hosted runner image and its locale, a force push.")
    if run_mutants:
        if rc != 0:
            print("\nMUTANTS not run: the unmutated workflow is red, so a red mutant would prove nothing")
            return rc
        base = open(path, encoding="utf-8").read()
        not_caught = 0
        print(f"\nMUTANTS ({len(MUTANTS)}), each applied to a copy of {path}; anchor unique and applied is asserted")
        for label, anchor, repl in MUTANTS:
            mut = apply_mutant(base, anchor, repl)
            tmp = tempfile.NamedTemporaryFile("w", suffix=".yml", delete=False, encoding="utf-8")
            tmp.write(mut)
            tmp.close()
            try:
                M = evaluate(tmp.name, SHELLS[primary])
            finally:
                os.unlink(tmp.name)
            if M.failed:
                print(f"RED  {label}: {len(M.failed)} of {len(M.rows)} assertions failed, e.g. {M.failed[0][0]!r}")
            else:
                print(f"NOT CAUGHT  {label}")
                not_caught += 1
        print(f"MUTANT TOTAL: {len(MUTANTS) - not_caught} of {len(MUTANTS)} caught, {not_caught} not caught")
        if not_caught:
            rc = 1
    return rc


if __name__ == "__main__":
    sys.exit(main())
