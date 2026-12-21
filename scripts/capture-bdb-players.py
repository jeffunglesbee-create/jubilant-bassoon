#!/usr/bin/env python3
"""BDB players: who the tracked ids are, from the archive's own players.csv.

Companion to capture-bdb-full-frames.py. The full-frame capture carries nflIds and clubs but
no position, name, height or weight. The prototype in field-playground
prototypes/nfl-drive-chart-3d needs a position per player to pose and label it, and the
nflverse weekly roster does not serve: its position is coarse (OL, DL, LB, DB where the
archive has T, G, C, DE, DT, NT, OLB, ILB, MLB, CB, FS, SS). (An earlier version of this
docstring also said the roster has no week-2 row for 12 of the 516 ids. That was wrong: it came
from splitting the roster CSV on commas, which misaligns quoted fields. Read with a CSV
reader the roster has a week-2 row for all 516, measured 2026-12-21 in field-playground
prototypes/nfl-drive-chart-3d/scripts/build-drive-data.mjs.) This reads the archive's players.csv
(the file the lab's bdb_event_frames.json took its `pos` from) for exactly the ids the
capture holds, and writes them.

Reads  outbox/bdb-full-frames/bdb-full-frames-2022-w2-*.json.gz   (the ids; no network)
       players.csv from the Kaggle archive                         (credentials as the other scripts)
Writes outbox/bdb-full-frames/bdb-players-2022-w2.json
       outbox/bdb-full-frames/bdb-players-build-latest.json       (report)

Fails, writing no players file, when players.csv lacks a column it needs, when any capture id
is absent from it or has no position, or when the capture holds no ids. A report is written
either way. `--self-test` runs the reader on synthetic rows.
"""
import argparse, csv, glob, gzip, hashlib, io, importlib.util, json, os, sys, time
from datetime import datetime, timezone

_HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("bdb_frames_builder", os.path.join(_HERE, "build-bdb-frames.py"))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)

OUT_DIR = "outbox/bdb-full-frames"
CAPTURE_GLOB = "bdb-full-frames-2022-w2-*.json.gz"
OUT_FILE = "bdb-players-2022-w2.json"
REPORT = "bdb-players-build-latest.json"
REQUIRED = ("nflId", "position", "displayName", "height", "weight")


def capture_ids(paths):
    """The nflIds (not the football, id 0) of every play of the capture files, and the plays seen."""
    ids, plays = set(), 0
    for p in paths:
        with gzip.open(p, "rt", encoding="utf-8") as fh:
            for play in json.load(fh)["data"]:
                plays += 1
                ids.update(int(i) for i in play["ids"] if int(i) != 0)
    return ids, plays


def read_players(rd, ids):
    """players.csv rows (an iterator of dicts) -> ({nflId: record}, problems). Only the wanted ids
    are kept. A wanted id that is absent or has no position is a problem, named; nothing is filled."""
    found, problems = {}, []
    for row in rd:
        try:
            nid = int(row["nflId"])
        except (KeyError, TypeError, ValueError):
            continue
        if nid not in ids:
            continue
        w = (row.get("weight") or "").strip()
        found[nid] = {"n": (row.get("displayName") or "").strip() or None,
                      "p": (row.get("position") or "").strip() or None,
                      "h": (row.get("height") or "").strip() or None,
                      "w": int(w) if w.isdigit() else None}
    for nid in sorted(ids):
        if nid not in found:
            problems.append(f"nflId {nid} is not in players.csv")
        elif not found[nid]["p"]:
            problems.append(f"nflId {nid} has no position in players.csv")
    return found, problems


def serialise(players, updated, scope):
    env = {"updated": updated, "season": 2022, "sourceDataset": B.SOURCE_DATASET, "week": B.WEEK,
           "metric": "players", "scope": scope,
           "fields": {"n": "displayName", "p": "position (the archive's, e.g. T, G, C, DE, NT, OLB, FS)",
                      "h": "height as the archive writes it (feet-inches, e.g. 6-2)", "w": "weight, pounds"},
           "players": {str(k): players[k] for k in sorted(players)}}
    return json.dumps(env, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def run():
    t0 = time.time()
    updated = datetime.now(timezone.utc).isoformat(timespec="seconds")
    report = {"builder": "capture-bdb-players", "generated": updated, "week": B.WEEK}

    def finish(code, why=None):
        if why:
            report["failure"] = why
        report["elapsed_sec"] = round(time.time() - t0, 1)
        os.makedirs(OUT_DIR, exist_ok=True)
        with open(os.path.join(OUT_DIR, REPORT), "w") as fh:
            json.dump(report, fh, indent=2, default=str)
            fh.write("\n")
        print(json.dumps({k: report.get(k) for k in ("failure", "capture_ids", "players_found", "bytes")}, indent=2))
        sys.exit(code)

    paths = sorted(glob.glob(os.path.join(OUT_DIR, CAPTURE_GLOB)))
    report["capture_files"] = [os.path.basename(p) for p in paths]
    ids, plays = capture_ids(paths)
    report.update(capture_ids=len(ids), capture_plays=plays)
    if not ids:
        finish(1, "the capture holds no ids")
    r, rd = B._rows(B.PFX + "players.csv")
    with r:
        header = rd.fieldnames
        report["header"] = header
        missing = [c for c in REQUIRED if c not in (header or [])]
        if missing:
            finish(1, f"players.csv lacks {missing}; header is {header}")
        found, problems = read_players(rd, ids)
    report["players_found"] = len(found)
    if problems:
        report["problems"] = problems[:50]
        finish(1, f"{len(problems)} capture ids unresolved; no players file written")
    from collections import Counter
    report["positions"] = dict(Counter(v["p"] for v in found.values()).most_common())
    scope = {"gameIds": sorted({int(os.path.basename(p).split("-")[-1].split(".")[0]) for p in paths}),
             "ids": len(ids), "cut": "exactly the nflIds present in the full-frame capture files"}
    raw = serialise(found, updated, scope)
    report["bytes"] = len(raw)
    report["sha256"] = hashlib.sha256(raw).hexdigest()
    back = json.loads(raw)
    if {int(k) for k in back["players"]} != ids:
        finish(1, "the file read back holds other ids than the capture")
    with open(os.path.join(OUT_DIR, OUT_FILE), "wb") as fh:
        fh.write(raw)
    finish(0)


def self_test():
    fails, n = [], 0

    def check(name, cond):
        nonlocal n
        n += 1
        print(("ok   " if cond else "FAIL ") + name)
        if not cond:
            fails.append(name)

    head = ["nflId", "height", "weight", "birthDate", "collegeName", "position", "displayName"]

    def rows(*recs):
        return csv.DictReader(io.StringIO("\n".join([",".join(head)] + [",".join(r) for r in recs]) + "\n"))

    good = [["101", "6-2", "215", "1990-01-01", "State", "QB", "Ann Able"],
            ["202", "6-5", "310", "1991-02-02", "Tech", "T", "Bob Baker"],
            ["303", "5-11", "190", "1992-03-03", "Univ", "FS", "Cy Case"],
            ["999", "6-0", "200", "1993-04-04", "Elsewhere", "WR", "Not Wanted"]]
    got, probs = read_players(rows(*good), {101, 202, 303})
    check("every wanted id is found", sorted(got) == [101, 202, 303] and not probs)
    check("an id nobody asked for is not kept", 999 not in got)
    check("the position is the archive's own, not a group", got[202]["p"] == "T" and got[303]["p"] == "FS")
    check("name, height and weight are carried as written", got[101] == {"n": "Ann Able", "p": "QB", "h": "6-2", "w": 215})
    got2, probs2 = read_players(rows(good[0], good[1]), {101, 202, 303})
    check("a wanted id absent from the file is a named problem", probs2 == ["nflId 303 is not in players.csv"])
    check("an absent id is not filled in", 303 not in got2)
    nopos = [["101", "6-2", "215", "x", "y", "", "Ann Able"]]
    _, probs3 = read_players(rows(*nopos), {101})
    check("a blank position is a named problem", probs3 == ["nflId 101 has no position in players.csv"])
    noweight = [["101", "6-2", "", "x", "y", "QB", "Ann Able"]]
    g4, p4 = read_players(rows(*noweight), {101})
    check("a blank weight is null, not zero", g4[101]["w"] is None and not p4)
    garbage = [["abc", "6-2", "215", "x", "y", "QB", "No Id"]] + [good[0]]
    g5, p5 = read_players(rows(*garbage), {101})
    check("a row with no integer id is skipped", sorted(g5) == [101] and not p5)

    import tempfile
    with tempfile.TemporaryDirectory() as d:
        play = {"ids": [101, 202, 0]}
        p1, p2 = os.path.join(d, "a.json.gz"), os.path.join(d, "b.json.gz")
        for p, ids in ((p1, [101, 202, 0]), (p2, [202, 303, 0])):
            with gzip.open(p, "wt", encoding="utf-8") as fh:
                json.dump({"data": [{"ids": ids}, {"ids": ids}]}, fh)
        ids, plays = capture_ids([p1, p2])
        check("capture ids are the union over files, football excluded", ids == {101, 202, 303} and 0 not in ids)
        check("capture plays are counted", plays == 4)
    raw = serialise({202: {"n": "B", "p": "T", "h": "6-5", "w": 310}, 101: {"n": "A", "p": "QB", "h": "6-2", "w": 215}},
                    "2026-01-01T00:00:00+00:00", {"ids": 2})
    back = json.loads(raw)
    check("the file orders ids ascending and keys them as strings", list(back["players"]) == ["101", "202"])
    check("the file names its fields", set(back["fields"]) == {"n", "p", "h", "w"})
    print(f"\n{n - len(fails)} of {n} checks passed")
    return 1 if fails else 0


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args(argv)
    return self_test() if a.self_test else run()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
