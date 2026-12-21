#!/usr/bin/env python3
"""BDB full frames: every 10 Hz frame of every play of chosen games, one week.

A capture for the prototype in field-playground prototypes/nfl-drive-chart-3d,
which today draws 22 players at two frames per play (bdb_event_frames.json:
ball_snap and pass_forward, dropbacks only, under a 2,000,000-byte ceiling).
This reads the same Kaggle archive, the same week, and keeps what that cut
dropped: every frame, every play, and speed, acceleration, orientation and
direction of motion beside x and y.

Reuses build-bdb-frames.py (imported, not copied, and not changed): the Kaggle
reader, season_of, plays_index, standardise, the source dataset string and the
declared coordinate convention. Credentials are the ones that script reads.

Two modes, because the structure of the file is a premise and a premise is
tested before it is built on (field-relay-nba CLAUDE.md Rule 100):

  probe  reads the first --max-rows rows of the week, no game filter, writes
         nothing but a report. It measures: the header, which columns are NA
         for the football, how many entities a play holds, whether every
         entity has the same frames, whether frameId steps by one, the time
         between frames, which event and frameType values exist, and whether
         dir and o follow the convention declared below.
  full   reads the whole week file, keeps --games, and writes one file per
         game, bdb-full-frames-2022-w2-<gameId>.json.gz, plus the report. It exits non-zero on
         a header without the columns it needs, a requested game absent from
         the week, a convention the data does not support, a round trip that
         changes a value, more than 2% of tracked plays excluded, or a
         file over its ceiling (12 MB gzipped per game, 40 MB in all). Nothing is
         shrunk to fit: over a ceiling is a failure with the measured sizes in
         the report and no file written.

Convention. Positions are the builder's offense-right frame (x 0..120 along the
field in the offense's direction of play, y 0..53.3 increasing to the offense's
left; plays whose source playDirection is 'left' are rotated 180 degrees about
the field centre). Angles are rotated with them: a 180 degree rotation adds 180
to o and dir. Angle convention (declared, then measured, never assumed): 0 is
the +y axis and angles grow clockwise, so motion toward +x is 90. The build
fails unless dir agrees with the direction of the player's own displacement on
at least 90% of moving samples, on left plays and on right plays separately.

Encoding. Arrays are entity-major: for E entities and N frames, entity e at
frame i is index e*N+i. Each entity's series is its first value, then the
difference to the previous value. Angles are tenths of a degree and their
differences wrap into [-1800, 1800). Scales: x, y, s, a x100; o, d x10.
Entity order: players by nflId, football last (id 0). A series that is absent
for a whole play (the football's o and dir, if the data says so) is listed in
`nul` and stored as zeros; a series with only some values absent excludes the
play, named, rather than being filled.

`--self-test` runs the analysers and an end-to-end pass on synthetic rows.
"""
import argparse, csv, gzip, hashlib, importlib.util, io, json, math, os, statistics, sys, time
from collections import Counter, defaultdict
from datetime import datetime, timezone

_HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("bdb_frames_builder", os.path.join(_HERE, "build-bdb-frames.py"))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)

WEEK = B.WEEK
DEFAULT_GAMES = "2022091500,2022091800,2022091801,2022091802,2022091803,2022091804,2022091805"
DEFAULT_PROBE_ROWS = 400_000
PER_FILE_CEILING_BYTES = 12_000_000     # one game, gzipped
TOTAL_CEILING_BYTES = 40_000_000        # all games, gzipped
OUT_DIR = "outbox/bdb-full-frames"
FILE_PATTERN = "bdb-full-frames-2022-w2-{game}.json.gz"
REQUIRED = ("gameId", "playId", "nflId", "frameId", "frameType", "time", "club", "playDirection",
            "x", "y", "s", "a", "o", "dir", "event")
NA = ("", "NA")
FIELDS = ("x", "y", "s", "a", "o", "d")
SRC_COL = {"x": "x", "y": "y", "s": "s", "a": "a", "o": "o", "d": "dir"}
SCALE = {"x": 100, "y": 100, "s": 100, "a": 100, "o": 10, "d": 10}
ANGLE_FIELDS = ("o", "d")
ANGLE_WRAP = 3600            # tenths of a degree in a full turn
MOVE_MIN_S = 2.0             # yards/second: slower samples have no reliable heading
ALIGN_DEG = 20.0
SPRINT_S = 5.0
FACE_DEG = 45.0
MIN_DECLARED = 0.9
MIN_FACING = 0.7
MIN_SAMPLES = 1000           # samples per direction before a convention reading is trusted
MAX_EXCLUDED_SHARE = 0.02

ENCODING = {
    "layout": "entity-major: entity e at frame i is index e*N+i; entities are players by nflId, then the football (id 0)",
    "delta": "each entity's series is its first value, then the difference to the previous value",
    "scale": SCALE,
    "angleUnit": "tenths of a degree; differences wrap into [-1800, 1800)",
    "nul": "entity indexes whose series is absent for the whole play, per field; stored as zeros",
}
ANGLES = {
    "zero": "the +y axis (toward the offense's left)",
    "direction": "clockwise, so motion toward +x (the offense's direction of play) is 90",
    "rotation": "plays whose source playDirection is 'left' have 180 degrees added to o and dir with the 180 degree rotation of x and y",
}


# ── pure analysers (self-tested) ────────────────────────────────────────────

def num(s):
    """A CSV cell -> float, or None for the NA tokens. Anything else that does not parse raises."""
    return None if s in NA else float(s)


def std_angle(deg, direction):
    """Degrees in the source frame -> degrees in the offense-right frame."""
    if deg is None:
        return None
    if direction == "left":
        return (deg + 180.0) % 360.0
    if direction == "right":
        return deg % 360.0
    raise ValueError(f"unknown playDirection {direction!r}")


def qint(v, scale, wrap=None):
    q = int(round(v * scale))
    return q % wrap if wrap else q


def enc_series(vals, wrap=None):
    out = [vals[0]]
    for i in range(1, len(vals)):
        d = vals[i] - vals[i - 1]
        if wrap:
            d = ((d + wrap // 2) % wrap) - wrap // 2
        out.append(d)
    return out


def dec_series(enc, wrap=None):
    out = [enc[0]]
    for d in enc[1:]:
        v = out[-1] + d
        if wrap:
            v %= wrap
        out.append(v)
    return out


def angdiff(a, b):
    d = abs(a - b) % 360.0
    return min(d, 360.0 - d)


def bearings(dx, dy):
    """The direction of a displacement under each candidate angle convention."""
    return {
        "declared: 0 = +y, clockwise": math.degrees(math.atan2(dx, dy)) % 360.0,
        "0 = +x, counter-clockwise": math.degrees(math.atan2(dy, dx)) % 360.0,
        "0 = +x, clockwise": math.degrees(math.atan2(-dy, dx)) % 360.0,
        "0 = -y, clockwise": math.degrees(math.atan2(-dx, -dy)) % 360.0,
    }


def new_counters():
    names = list(bearings(1.0, 1.0)) + ["declared, dir left unrotated"]
    return {"conv": {n: {"left": [0, 0], "right": [0, 0]} for n in names},
            "face": {"left": [0, 0], "right": [0, 0]}}


def merge_counters(into, add):
    for n, per in add["conv"].items():
        for d, (a, o) in per.items():
            into["conv"][n][d][0] += a
            into["conv"][n][d][1] += o
    for d, (a, o) in add["face"].items():
        into["face"][d][0] += a
        into["face"][d][1] += o


def convention_samples(direction, xs, ys, ss, ds, os_):
    """One entity's standardised series -> agreement counters for one play.
    Sample i uses the displacement from frame i to frame i+1 and the speed and
    heading reported at frame i."""
    c = new_counters()
    for i in range(len(xs) - 1):
        s, d = ss[i], ds[i]
        if s is None or d is None or s < MOVE_MIN_S:
            continue
        dx, dy = xs[i + 1] - xs[i], ys[i + 1] - ys[i]
        if dx == 0.0 and dy == 0.0:
            continue
        for name, b in bearings(dx, dy).items():
            c["conv"][name][direction][1] += 1
            c["conv"][name][direction][0] += angdiff(b, d) <= ALIGN_DEG
        if direction == "left":
            raw_d = (d + 180.0) % 360.0
            n = "declared, dir left unrotated"
            c["conv"][n]["left"][1] += 1
            c["conv"][n]["left"][0] += angdiff(bearings(dx, dy)["declared: 0 = +y, clockwise"], raw_d) <= ALIGN_DEG
        o = os_[i]
        if o is not None and s >= SPRINT_S:
            c["face"][direction][1] += 1
            c["face"][direction][0] += angdiff(o, d) <= FACE_DEG
    return c


def rate(pair):
    return None if not pair[1] else pair[0] / pair[1]


def convention_verdict(counters):
    declared = counters["conv"]["declared: 0 = +y, clockwise"]
    face = counters["face"]
    per = {d: {"agree": declared[d][0], "of": declared[d][1], "rate": rate(declared[d])} for d in ("left", "right")}
    face_all = [face["left"][0] + face["right"][0], face["left"][1] + face["right"][1]]
    holds = all(per[d]["of"] >= MIN_SAMPLES and per[d]["rate"] >= MIN_DECLARED for d in per)
    faces = face_all[1] >= MIN_SAMPLES and rate(face_all) >= MIN_FACING
    return {"declared": per, "facing": {"agree": face_all[0], "of": face_all[1], "rate": rate(face_all)},
            "thresholds": {"declared": MIN_DECLARED, "facing": MIN_FACING, "min_samples": MIN_SAMPLES,
                           "align_deg": ALIGN_DEG, "move_min_yd_per_s": MOVE_MIN_S,
                           "face_deg": FACE_DEG, "sprint_yd_per_s": SPRINT_S},
            "declared_holds": holds, "facing_holds": faces}


def build_play(g, p, ents, direction, clubs, meta):
    """ents: {entity: [(frameId, x, y, s, a, o, dir, event, frameType, time), ...]}.
    Returns (play | None, reason | None, extras). A play that does not fit the
    structure is excluded with a reason, never repaired."""
    order = sorted((e for e in ents if e != "ball"), key=int) + (["ball"] if "ball" in ents else [])
    series = {e: sorted(ents[e], key=lambda r: r[0]) for e in order}
    ref = [r[0] for r in series[order[0]]]
    n = len(ref)
    for e in order:
        if [r[0] for r in series[e]] != ref:
            return None, "frame-sets-differ", {}
    if ref != list(range(ref[0], ref[0] + n)):
        return None, "frames-not-consecutive", {}

    ev, ft = [], []
    for i in range(n):
        evs = {series[e][i][7] for e in order} - {""}
        fts = {series[e][i][8] for e in order}
        if len(evs) > 1:
            return None, "event-conflict", {}
        if len(fts) != 1:
            return None, "frameType-conflict", {}
        ev.append(next(iter(evs)) if evs else "")
        ft.append(next(iter(fts)))
    events = [[i, v] for i, v in enumerate(ev) if v]
    ftypes = [[i, v] for i, v in enumerate(ft) if i == 0 or v != ft[i - 1]]

    cols = {f: [] for f in FIELDS}      # field -> [entity series of quantised ints]
    nul = {f: [] for f in FIELDS}
    counters = new_counters()
    for k, e in enumerate(order):
        std = {}
        for f, idx in (("x", 1), ("y", 2), ("s", 3), ("a", 4), ("o", 5), ("d", 6)):
            std[f] = [r[idx] for r in series[e]]
        present = {f: [v is not None for v in std[f]] for f in FIELDS}
        for f in FIELDS:
            if all(present[f]):
                continue
            if not any(present[f]):
                nul[f].append(k)
                continue
            return None, f"partial-missing-{f}", {}
        xs, ys = [], []
        if "x" not in [f for f in FIELDS if k in nul[f]] and "y" not in [f for f in FIELDS if k in nul[f]]:
            for xv, yv in zip(std["x"], std["y"]):
                sx, sy = B.standardise(xv, yv, direction)
                xs.append(sx)
                ys.append(sy)
            std["x"], std["y"] = xs, ys
        for f in ANGLE_FIELDS:
            if k not in nul[f]:
                std[f] = [std_angle(v, direction) for v in std[f]]
        for f in FIELDS:
            if k in nul[f]:
                cols[f].append([0] * n)
                continue
            wrap = ANGLE_WRAP if f in ANGLE_FIELDS else None
            cols[f].append([qint(v, SCALE[f], wrap) for v in std[f]])
        if e != "ball" and not any(k in nul[f] for f in FIELDS):
            merge_counters(counters, convention_samples(direction, std["x"], std["y"], std["s"], std["d"], std["o"]))

    flat = {}
    for f in FIELDS:
        wrap = ANGLE_WRAP if f in ANGLE_FIELDS else None
        enc = [enc_series(sv, wrap) for sv in cols[f]]
        back = [dec_series(es, wrap) for es in enc]
        if back != cols[f]:
            return None, f"roundtrip-differs-{f}", {}
        flat[f] = [v for es in enc for v in es]

    dts = []
    try:
        t = [datetime.fromisoformat(r[9]) for r in series[order[0]]]
        dts = [round((t[i + 1] - t[i]).total_seconds() * 1000) for i in range(n - 1)]
    except ValueError:
        dts = None
    play = {"g": int(g), "p": int(p), "pd": direction,
            "off": (meta or {}).get("off"), "def": (meta or {}).get("def"),
            "n": n, "f0": ref[0],
            "ids": [0 if e == "ball" else int(e) for e in order],
            "clubs": [clubs.get((g, p, e)) for e in order],
            "ev": events, "ft": ftypes, "nul": {f: v for f, v in nul.items() if v}}
    play.update(flat)
    return play, None, {"counters": counters, "dts": dts, "entities": len(order), "frames": n,
                        "quantised": cols}


def decode_play(play):
    """The reference decoder: a play -> {field: [entity series of quantised ints]}.
    The prototype's JavaScript decoder is written against this."""
    e, n = len(play["ids"]), play["n"]
    out = {}
    for f in FIELDS:
        wrap = ANGLE_WRAP if f in ANGLE_FIELDS else None
        out[f] = [dec_series(play[f][k * n:(k + 1) * n], wrap) for k in range(e)]
    return out


def checksum(quantised_by_play):
    h = hashlib.sha256()
    for key in sorted(quantised_by_play):
        h.update(repr(key).encode())
        for f in FIELDS:
            for series in quantised_by_play[key][f]:
                h.update((",".join(map(str, series)) + ";").encode())
    return h.hexdigest()


# ── reading ────────────────────────────────────────────────────────────────

class Capture:
    """Feed it the tracking file's rows; it keeps the games asked for, every row."""

    def __init__(self, wanted, max_rows=None):
        self.wanted, self.max_rows = wanted, max_rows
        self.rows = self.kept = self.malformed = 0
        self.plays = defaultdict(lambda: defaultdict(list))
        self.direction, self.clubs = {}, {}
        self.direction_conflicts = self.club_conflicts = 0
        self.na = Counter()
        self.ftypes, self.events = Counter(), Counter()
        self.header = None

    def feed(self, reader):
        header = next(reader)
        self.header = header
        missing = [c for c in REQUIRED if c not in header]
        if missing:
            raise ValueError(f"tracking header lacks {missing}; header is {header}")
        ix = {c: header.index(c) for c in REQUIRED}
        ig, ip, ino = ix["gameId"], ix["playId"], ix["nflId"]
        width = len(header)
        for row in reader:
            self.rows += 1
            if self.max_rows and self.rows > self.max_rows:
                break
            if len(row) != width:
                self.malformed += 1
                continue
            g = row[ig]
            if self.wanted is not None and g not in self.wanted:
                continue
            self.kept += 1
            nid = row[ino]
            ball = nid in NA
            ent = "ball" if ball else nid
            key = (g, row[ip])
            pd = row[ix["playDirection"]]
            if self.direction.setdefault(key, pd) != pd:
                self.direction_conflicts += 1
            ck = (g, row[ip], ent)
            if self.clubs.setdefault(ck, row[ix["club"]]) != row[ix["club"]]:
                self.club_conflicts += 1
            vals = []
            for c in ("x", "y", "s", "a", "o", "dir"):
                v = row[ix[c]]
                if v in NA:
                    self.na[("football" if ball else "player", c)] += 1
                    vals.append(None)
                else:
                    vals.append(float(v))
            ev = row[ix["event"]]
            ev = "" if ev in NA else ev
            ft = row[ix["frameType"]]
            self.ftypes[ft] += 1
            if ev:
                self.events[ev] += 1
            self.plays[key][ent].append((int(row[ix["frameId"]]), *vals, ev, ft, row[ix["time"]]))


def process(cap, plays_meta):
    """Capture -> accepted plays and every aggregate the report states."""
    accepted, quantised = [], {}
    excluded = []
    counters = new_counters()
    dt_hist, ent_hist, frame_counts = Counter(), Counter(), []
    time_unparsed = 0
    for key in sorted(cap.plays, key=lambda k: (int(k[0]), int(k[1]))):
        g, p = key
        play, reason, ex = build_play(g, p, cap.plays[key], cap.direction[key], cap.clubs, plays_meta.get(key))
        if play is None:
            excluded.append({"gameId": int(g), "playId": int(p), "reason": reason})
            continue
        accepted.append(play)
        quantised[(play["g"], play["p"])] = ex["quantised"]
        merge_counters(counters, ex["counters"])
        ent_hist[ex["entities"]] += 1
        frame_counts.append(ex["frames"])
        if ex["dts"] is None:
            time_unparsed += 1
        else:
            for d in ex["dts"]:
                dt_hist[round(d / 10) * 10] += 1
    return {"accepted": accepted, "quantised": quantised, "excluded": excluded, "counters": counters,
            "dt_hist": dt_hist, "entities_per_play": ent_hist, "frame_counts": frame_counts,
            "time_unparsed_plays": time_unparsed}


def frame_interval(dt_hist):
    """The median step between frames, and the share of steps within 10 ms of it."""
    total = sum(dt_hist.values())
    if not total:
        return None
    seq = sorted(dt_hist.elements())
    med = seq[len(seq) // 2]
    near = sum(c for k, c in dt_hist.items() if abs(k - med) <= 10)
    return {"median_ms": med, "share_within_10ms": round(near / total, 4), "steps": total}


def summarise(cap, res, plays_meta):
    fc = res["frame_counts"]
    verdict = convention_verdict(res["counters"])
    return {
        "tracking_rows_read": cap.rows, "rows_kept": cap.kept, "rows_malformed": cap.malformed,
        "plays_with_tracking": len(cap.plays), "plays_emitted": len(res["accepted"]),
        "plays_excluded": len(res["excluded"]),
        "excluded_share": round(len(res["excluded"]) / len(cap.plays), 4) if cap.plays else None,
        "excluded_reasons": dict(Counter(e["reason"] for e in res["excluded"])),
        "excluded_examples": res["excluded"][:10],
        "plays_without_plays_csv_row": sum(1 for k in cap.plays if k not in plays_meta),
        "direction_conflicts": cap.direction_conflicts, "club_conflicts": cap.club_conflicts,
        "entities_per_play": {str(k): v for k, v in sorted(res["entities_per_play"].items())},
        "frames_per_play": ({"min": min(fc), "median": int(statistics.median(fc)), "max": max(fc),
                             "total": sum(fc)} if fc else None),
        "player_frames": sum(p["n"] * len(p["ids"]) for p in res["accepted"]),
        "frame_interval": frame_interval(res["dt_hist"]),
        "time_unparsed_plays": res["time_unparsed_plays"],
        "na_by_entity_kind": {f"{k[0]}:{k[1]}": v for k, v in sorted(cap.na.items())},
        "frameType_values": dict(cap.ftypes), "event_values": dict(cap.events),
        "convention": {"verdict": verdict,
                       "agreement": {n: {d: {"agree": v[0], "of": v[1], "rate": rate(v)} for d, v in per.items()}
                                     for n, per in res["counters"]["conv"].items()},
                       "angles": ANGLES},
    }


# ── IO ─────────────────────────────────────────────────────────────────────

def serialise(season, accepted, scope, updated, interval):
    env = {"updated": updated, "season": season, "sourceDataset": B.SOURCE_DATASET, "week": WEEK,
           "metric": "full_frames", "frameIntervalMs": interval["median_ms"] if interval else None,
           "coordinateConvention": B.CONVENTION, "angleConvention": ANGLES, "encoding": ENCODING,
           "scope": scope, "data": accepted}
    return json.dumps(env, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def package(season, accepted, quantised, game_ids, week_game_count, plays_in_csv, plays_with_tracking, updated,
            interval, per_file=PER_FILE_CEILING_BYTES, total_cap=TOTAL_CEILING_BYTES):
    """Accepted plays -> one gzipped file per game, each read back and compared with what was built.
    Returns (entries, blobs, problems). Nothing is written here and nothing is shrunk to fit: a game
    with no play, a file that decodes to other values, a file over its ceiling, or a total over its
    ceiling is a problem, named, with the sizes in the entries."""
    by_game = defaultdict(list)
    for pl in accepted:
        by_game[pl["g"]].append(pl)
    entries, blobs, problems = [], {}, []
    for g in game_ids:
        plays_g = by_game.get(g, [])
        if not plays_g:
            problems.append(f"game {g} has no play that fits the structure")
            continue
        scope = {"gameIds": [g], "gamesInWeek": week_game_count, "playsEmitted": len(plays_g),
                 "playsInPlaysCsvForThisGame": plays_in_csv.get(g), "playsWithTrackingForThisGame": plays_with_tracking.get(g),
                 "cut": "one game; every play with tracking, none dropped for size"}
        raw = serialise(season, plays_g, scope, updated, interval)
        gz = gzip.compress(raw, compresslevel=9, mtime=0)
        back = json.loads(gzip.decompress(gz))
        got = {(q["g"], q["p"]): decode_play(q) for q in back["data"]}
        built = {k: v for k, v in quantised.items() if k[0] == g}
        built_sum, got_sum = checksum(built), checksum(got)
        entries.append({"gameId": g, "file": FILE_PATTERN.format(game=g), "plays": len(plays_g),
                        "bytes_raw": len(raw), "bytes_gz": len(gz), "sha256_gz": hashlib.sha256(gz).hexdigest(),
                        "raw_bytes_by_field": field_bytes(plays_g),
                        "readback": {"plays": len(got), "checksum_built": built_sum, "checksum_decoded": got_sum,
                                     "matches": built_sum == got_sum and len(got) == len(built)}})
        blobs[g] = gz
        if not entries[-1]["readback"]["matches"]:
            problems.append(f"game {g}: the file decodes to different values than were built")
        if len(gz) > per_file:
            problems.append(f"game {g}: {len(gz)} bytes gzipped ({len(raw)} raw), over {per_file} per file")
    total = sum(e["bytes_gz"] for e in entries)
    if total > total_cap:
        problems.append(f"all games: {total} bytes gzipped, over {total_cap} in total")
    return entries, blobs, problems


def field_bytes(accepted):
    return {f: sum(len(json.dumps(p[f], separators=(",", ":"))) for p in accepted) for f in FIELDS}


def run(mode, games, max_rows):
    t0 = time.time()
    now = datetime.now(timezone.utc)
    updated = now.isoformat(timespec="seconds")
    report = {"builder": "capture-bdb-full-frames", "mode": mode, "generated": updated, "week": WEEK,
              "ceilingBytes": {"perFile": PER_FILE_CEILING_BYTES, "total": TOTAL_CEILING_BYTES}}
    name = "bdb-full-frames-probe-latest.json" if mode == "probe" else "bdb-full-frames-build-latest.json"

    def finish(code, why=None):
        if why:
            report["failure"] = why
        report["elapsed_sec"] = round(time.time() - t0, 1)
        os.makedirs(OUT_DIR, exist_ok=True)
        with open(os.path.join(OUT_DIR, name), "w") as fh:
            json.dump(report, fh, indent=2, default=str)
            fh.write("\n")
        brief = {k: report.get(k) for k in ("mode", "failure", "plays_with_tracking", "plays_emitted",
                                             "plays_excluded", "artifact_total")}
        print(json.dumps(brief, indent=2, default=str))
        print(f"report: {OUT_DIR}/{name}")
        sys.exit(code)

    r, rd = B._rows(B.PFX + "games.csv")
    with r:
        season, week_of = B.season_of(rd)
    r, rd = B._rows(B.PFX + "plays.csv")
    with r:
        plays_meta = B.plays_index(rd, week_of, WEEK)
    report["season"] = season

    wanted = None
    if mode == "full":
        wanted = [g.strip() for g in games.split(",") if g.strip()]
        absent = [g for g in wanted if week_of.get(g) != WEEK]
        report["games_requested"] = wanted
        if absent:
            finish(1, f"requested games not in week {WEEK} of games.csv: {absent}")
        plays_meta = {k: v for k, v in plays_meta.items() if k[0] in set(wanted)}
        report["plays_in_plays_csv_for_these_games"] = len(plays_meta)

    cap = Capture(set(wanted) if wanted else None, max_rows if mode == "probe" else None)
    r = B._kaggle(B.PFX + f"tracking_week_{WEEK}.csv")
    try:
        with r:
            cap.feed(csv.reader(io.TextIOWrapper(r, encoding="utf-8", newline="")))
    except ValueError as e:
        report["header"] = cap.header
        finish(1, str(e))
    report["header"] = cap.header
    if mode == "probe":
        report["rows_read_limit"] = max_rows
    if wanted:
        seen = {k[0] for k in cap.plays}
        missing = [g for g in wanted if g not in seen]
        report["games_with_tracking"] = sorted(seen)
        if missing:
            finish(1, f"requested games with no tracking rows: {missing}")

    res = process(cap, plays_meta)
    report.update(summarise(cap, res, plays_meta))
    verdict = report["convention"]["verdict"]

    if mode == "probe":
        # A probe reports what the data does; the full run is what gates. The last play of a
        # truncated read is incomplete by construction and is expected among the exclusions.
        finish(0 if res["accepted"] else 1, None if res["accepted"] else "no play of the sample fits the structure")

    if not verdict["declared_holds"]:
        finish(1, "the declared angle convention is not supported by this week's plays")
    if not verdict["facing_holds"]:
        finish(1, "orientation (o) does not follow the heading (dir) on sprinting samples")
    if report["excluded_share"] is not None and report["excluded_share"] > MAX_EXCLUDED_SHARE:
        finish(1, f"{report['plays_excluded']} of {report['plays_with_tracking']} tracked plays excluded, over {MAX_EXCLUDED_SHARE:.0%}")
    if not res["accepted"]:
        finish(1, "no play fits the structure")

    ids = [int(g) for g in wanted]
    per_game = lambda keys: dict(Counter(int(k[0]) for k in keys))
    entries, blobs, problems = package(
        season, res["accepted"], res["quantised"], ids, len([g for g, w in week_of.items() if w == WEEK]),
        per_game(plays_meta), per_game(cap.plays), updated, report["frame_interval"])
    report["artifacts"] = entries
    report["artifact_total"] = {"files": len(entries), "plays": sum(e["plays"] for e in entries),
                                "bytes_raw": sum(e["bytes_raw"] for e in entries),
                                "bytes_gz": sum(e["bytes_gz"] for e in entries),
                                "plays_with_tracking": len(cap.plays),
                                "plays_in_plays_csv_for_these_games": len(plays_meta)}
    if problems:
        finish(1, "; ".join(problems) + "; nothing was shrunk to fit and no file was written")
    os.makedirs(OUT_DIR, exist_ok=True)
    for g, gz in blobs.items():
        with open(os.path.join(OUT_DIR, FILE_PATTERN.format(game=g)), "wb") as fh:
            fh.write(gz)
    finish(0)


# ── self-test ──────────────────────────────────────────────────────────────

HEADER = ["gameId", "playId", "nflId", "displayName", "frameId", "frameType", "time", "jerseyNumber", "club",
          "playDirection", "x", "y", "s", "a", "dis", "o", "dir", "event"]


def synth_rows(game, play, direction, frames=12, drop=None, partial_o=False, ball_o="NA", event_at=None, x0=30.0,
               speed="6.0", gap=None):
    """Two players (one per club) and a football, moving the way the offense plays.
    On a 'right' play offense moves +x with dir 90; on a 'left' play raw x falls and raw dir is 270."""
    rows = []
    for i in range(frames):
        t = f"2022-09-15 00:19:{26 + (i // 10):02d}.{i % 10}"
        sign = 1.0 if direction == "right" else -1.0
        raw_dir = 90.0 if direction == "right" else 270.0
        ev = event_at.get(i, "") if event_at else ""
        ft = "BEFORE_SNAP" if i < 3 else "SNAP" if i == 3 else "AFTER_SNAP"
        for nid, club, dx, dy in (("101", "AAA", 0.0, 0.0), ("202", "BBB", 1.5, 0.5), ("NA", "football", 0.5, 0.2)):
            if drop == (nid, i) or gap == i:
                continue
            x = x0 + dx + sign * 0.6 * i
            y = 20.0 + dy
            o = "NA" if nid == "NA" and ball_o == "NA" else (str(raw_dir - 10.0) if nid != "NA" else ball_o)
            if partial_o and nid == "101" and i == 5:
                o = "NA"
            rows.append([str(game), str(play), nid, "n", str(i + 1), ft, t, "1", club, direction,
                         f"{x:.2f}", f"{y:.2f}", speed, "1.0", "0.6", o,
                         "NA" if nid == "NA" else str(raw_dir), ev])
    return rows


def self_test():
    global dec_series
    fails = []

    def check(name, cond):
        print(("PASS  " if cond else "FAIL  ") + name)
        if not cond:
            fails.append(name)

    # angles
    check("a left play adds 180 to an angle", std_angle(270.0, "left") == 90.0 and std_angle(10.0, "left") == 190.0)
    check("a right play leaves an angle alone", std_angle(270.0, "right") == 270.0)
    check("an angle past 360 wraps", std_angle(350.0, "left") == 170.0)
    check("an absent angle stays absent", std_angle(None, "left") is None)
    try:
        std_angle(1.0, "up")
        check("an unknown direction fails", False)
    except ValueError:
        check("an unknown direction fails", True)
    check("angdiff is the short way round", angdiff(350.0, 10.0) == 20.0 and angdiff(10.0, 350.0) == 20.0
          and angdiff(90.0, 270.0) == 180.0)
    check("a quantised angle never reaches a full turn", qint(359.97, 10, ANGLE_WRAP) == 0)

    # delta coding
    pos = [12000, 12010, 11990, 5330, 0]
    check("positions round-trip", dec_series(enc_series(pos)) == pos and enc_series(pos)[:3] == [12000, 10, -20])
    ang = [3590, 10, 3000, 1800, 0]
    check("angles round-trip across the wrap", dec_series(enc_series(ang, ANGLE_WRAP), ANGLE_WRAP) == ang)
    check("an angle step across 0 is the short way", enc_series([3590, 10], ANGLE_WRAP) == [3590, 20])
    check("a half turn survives", dec_series(enc_series([0, 1800, 0], ANGLE_WRAP), ANGLE_WRAP) == [0, 1800, 0])

    # candidate conventions tell each other apart
    b = bearings(1.0, 0.0)   # moving toward +x
    check("moving +x is 90 under the declared convention", abs(b["declared: 0 = +y, clockwise"] - 90.0) < 1e-9)
    check("the other conventions disagree on +x", abs(b["0 = +x, counter-clockwise"]) < 1e-9
          and abs(b["0 = +x, clockwise"]) < 1e-9 and abs(b["0 = -y, clockwise"] - 270.0) < 1e-9)
    b = bearings(0.0, 1.0)
    check("moving +y is 0 under the declared convention", abs(b["declared: 0 = +y, clockwise"]) < 1e-9)

    # one play, end to end
    meta = {("1", "1"): {"off": "AAA", "def": "BBB"}}

    def run_rows(rows, wanted=None):
        cap = Capture(wanted)
        cap.feed(iter([HEADER] + rows))
        return cap, process(cap, meta)

    cap, res = run_rows(synth_rows(1, 1, "right", event_at={3: "ball_snap", 9: "pass_forward"}))
    p = res["accepted"][0] if res["accepted"] else None
    check("a clean play is accepted", p is not None and not res["excluded"])
    check("the entities are players by id, then the football", p and p["ids"] == [101, 202, 0])
    check("the clubs follow the entities", p and p["clubs"] == ["AAA", "BBB", "football"])
    check("offense and defense come from plays.csv", p and p["off"] == "AAA" and p["def"] == "BBB")
    check("the events carry their frame index", p and p["ev"] == [[3, "ball_snap"], [9, "pass_forward"]])
    check("frame types are run-length", p and p["ft"] == [[0, "BEFORE_SNAP"], [3, "SNAP"], [4, "AFTER_SNAP"]])
    check("the football's absent angles are listed, not invented", p and p["nul"] == {"o": [2], "d": [2]})
    check("the first frame is the first frameId", p and p["f0"] == 1 and p["n"] == 12)
    dec = decode_play(p) if p else None
    check("x decodes to the source, hundredths", dec and dec["x"][0][0] == 3000 and dec["x"][0][11] == 3660)
    check("y decodes", dec and dec["y"][1][0] == 2050)
    check("speed decodes", dec and dec["s"][0][0] == 600)
    check("dir decodes to tenths of a degree", dec and dec["d"][0][0] == 900)
    check("o decodes to tenths of a degree", dec and dec["o"][0][0] == 800)
    check("a play carries a 100 ms step", frame_interval(res["dt_hist"]) is not None and frame_interval(res["dt_hist"])["median_ms"] == 100)

    # a left play lands in the same frame as a right one
    capl, resl = run_rows(synth_rows(1, 1, "left", x0=90.0, event_at={3: "ball_snap"}))
    pl = resl["accepted"][0]
    dl = decode_play(pl)
    check("a left play is rotated: x runs 120 - x", dl["x"][0][0] == 3000 and dl["x"][0][11] == 3660)
    check("a left play is rotated: y runs 53.3 - y", dl["y"][1][0] == 3280)
    check("a left play's angles are rotated with it", dl["d"][0][0] == 900 and dl["o"][0][0] == 800)

    # the convention check can fail, and tells the readings apart
    for direction in ("right", "left"):
        cap2, res2 = run_rows(synth_rows(1, 1, direction, frames=40, x0=30.0 if direction == "right" else 90.0))
        c = res2["counters"]["conv"]
        decl = c["declared: 0 = +y, clockwise"][direction]
        check(f"{direction}: the declared reading agrees on every moving sample", decl[1] > 0 and decl[0] == decl[1])
        check(f"{direction}: the counter-clockwise reading does not", c["0 = +x, counter-clockwise"][direction][0] == 0)
        check(f"{direction}: the clockwise-from-x reading does not", c["0 = +x, clockwise"][direction][0] == 0)
        check(f"{direction}: the from-minus-y reading does not", c["0 = -y, clockwise"][direction][0] == 0)
    capl2, resl2 = run_rows(synth_rows(1, 1, "left", frames=40, x0=90.0))
    nr = resl2["counters"]["conv"]["declared, dir left unrotated"]["left"]
    check("leaving dir unrotated on a left play disagrees on every sample", nr[1] > 0 and nr[0] == 0)
    fc = resl2["counters"]["face"]["left"]
    check("o sits within 45 degrees of dir on sprinting samples", fc[1] > 0 and fc[0] == fc[1])
    v = convention_verdict(res2["counters"])
    check("a verdict needs samples on both directions", not v["declared_holds"])
    big = new_counters()
    for d in ("left", "right"):
        big["conv"]["declared: 0 = +y, clockwise"][d] = [1000, 1000]
    big["face"]["left"] = [900, 1000]
    check("a verdict holds on enough agreeing samples", convention_verdict(big)["declared_holds"]
          and convention_verdict(big)["facing_holds"])
    big["conv"]["declared: 0 = +y, clockwise"]["left"] = [850, 1000]
    check("a verdict fails under the threshold", not convention_verdict(big)["declared_holds"])

    # slow samples carry no heading and are not counted
    _, slow = run_rows(synth_rows(1, 1, "right", frames=40, speed="1.0"))
    check("samples under the speed floor are not counted", slow["counters"]["conv"]["declared: 0 = +y, clockwise"]["right"][1] == 0)
    _, mid = run_rows(synth_rows(1, 1, "right", frames=40, speed="3.0"))
    check("moving samples under the sprint floor count for heading but not for facing",
          mid["counters"]["conv"]["declared: 0 = +y, clockwise"]["right"][1] > 0 and mid["counters"]["face"]["right"][1] == 0)

    # exclusions are named, never repaired
    _, r1 = run_rows(synth_rows(1, 1, "right", drop=("202", 5)))
    check("a missing frame excludes the play", r1["excluded"] and r1["excluded"][0]["reason"] == "frame-sets-differ")
    _, r2 = run_rows(synth_rows(1, 1, "right", partial_o=True))
    check("a partly absent series excludes the play", r2["excluded"] and r2["excluded"][0]["reason"] == "partial-missing-o")
    rows = synth_rows(1, 1, "right")
    rows = [r for r in rows if not (r[2] == "101" and r[4] == "5")] + [r for r in rows if r[2] == "101" and r[4] == "5"]
    _, r3 = run_rows(rows)
    check("rows out of order are sorted, not rejected", r3["accepted"] and not r3["excluded"])
    _, r3b = run_rows(synth_rows(1, 1, "right", gap=5))
    check("a gap in every entity's frames excludes the play", r3b["excluded"]
          and r3b["excluded"][0]["reason"] == "frames-not-consecutive")
    real_dec = dec_series
    dec_series = lambda enc, wrap=None: real_dec(enc, wrap)[:-1] + [real_dec(enc, wrap)[-1] + 1]
    try:
        _, r3c = run_rows(synth_rows(1, 1, "right"))
    finally:
        dec_series = real_dec
    check("a decoder that disagrees with the encoder excludes the play, named",
          r3c["excluded"] and r3c["excluded"][0]["reason"].startswith("roundtrip-differs-"))
    rows = synth_rows(1, 1, "right")
    for r in rows:
        if r[2] == "101" and r[4] == "8":
            r[4] = "9"
    _, r4 = run_rows(rows)
    check("a repeated frame excludes the play", r4["excluded"] and r4["excluded"][0]["reason"] in
          ("frame-sets-differ", "frames-not-consecutive"))
    rows = synth_rows(1, 1, "right", event_at={3: "ball_snap"})
    for r in rows:
        if r[2] == "202" and r[4] == "4":
            r[17] = "tackle"
    _, r5 = run_rows(rows)
    check("two events on one frame exclude the play", r5["excluded"] and r5["excluded"][0]["reason"] == "event-conflict")

    # reading
    cap6 = Capture({"2"})
    cap6.feed(iter([HEADER] + synth_rows(1, 1, "right") + synth_rows(2, 1, "right")))
    check("only the games asked for are kept", set(g for g, _p in cap6.plays) == {"2"})
    cap7 = Capture(None, max_rows=10)
    cap7.feed(iter([HEADER] + synth_rows(1, 1, "right")))
    check("a row limit stops the read", cap7.rows == 11 and cap7.kept == 10)
    try:
        Capture(None).feed(iter([[c for c in HEADER if c != "o"]]))
        check("a header without a needed column fails", False)
    except ValueError:
        check("a header without a needed column fails", True)
    cap8 = Capture(None)
    cap8.feed(iter([HEADER] + synth_rows(1, 1, "right")))
    check("NA cells are counted by entity kind", cap8.na[("football", "o")] == 12 and cap8.na[("player", "o")] == 0)

    # file round trip
    capf, resf = run_rows(synth_rows(1, 1, "left", x0=90.0) + synth_rows(1, 2, "right"))
    meta[("1", "2")] = {"off": "AAA", "def": "BBB"}
    capf, resf = run_rows(synth_rows(1, 1, "left", x0=90.0) + synth_rows(1, 2, "right"))
    raw = serialise(2022, resf["accepted"], {"gameIds": [1]}, "now", frame_interval(resf["dt_hist"]))
    back = json.loads(gzip.decompress(gzip.compress(raw, mtime=0)))
    got = {(p["g"], p["p"]): decode_play(p) for p in back["data"]}
    check("the file decodes to what was built", checksum(got) == checksum(resf["quantised"]) and len(got) == 2)
    mutated = {k: {f: [list(s) for s in v] for f, v in d.items()} for k, d in got.items()}
    mutated[(1, 1)]["x"][0][3] += 1
    check("the checksum sees a changed value", checksum(mutated) != checksum(got))
    for f in FIELDS:
        m2 = {k: {ff: [list(s) for s in v] for ff, v in d.items()} for k, d in got.items()}
        m2[(1, 1)][f][1][4] += 1
        check(f"the checksum sees a changed {f}", checksum(m2) != checksum(got))
    check("the envelope states the sources it read", back["sourceDataset"] == B.SOURCE_DATASET and back["season"] == 2022
          and back["metric"] == "full_frames" and back["frameIntervalMs"] == 100)

    # packaging: one file per game, each read back
    capp, resp = run_rows(synth_rows(1, 1, "right") + synth_rows(2, 1, "left", x0=90.0))
    iv = frame_interval(resp["dt_hist"])
    args = (2022, resp["accepted"], resp["quantised"])
    counts = ({1: 1, 2: 1}, {1: 1, 2: 1})
    ents, blobs, probs = package(*args, [1, 2], 16, *counts, "now", iv)
    check("two games make two files", len(ents) == 2 and sorted(blobs) == [1, 2] and probs == [])
    check("a file is named for its game", [e["file"] for e in ents] == [
        "bdb-full-frames-2022-w2-1.json.gz", "bdb-full-frames-2022-w2-2.json.gz"])
    only = [json.loads(gzip.decompress(blobs[g]))["data"] for g in (1, 2)]
    check("a game's file holds that game's plays only", [q["g"] for q in only[0]] == [1] and [q["g"] for q in only[1]] == [2])
    check("the entry states the bytes of the file", all(e["bytes_gz"] == len(blobs[e["gameId"]]) for e in ents))
    check("every file reads back to what was built", all(e["readback"]["matches"] for e in ents))
    _, _, p2 = package(*args, [1, 3], 16, *counts, "now", iv)
    check("a game with no play is a problem, named", any("game 3 has no play" in x for x in p2))
    _, _, p3 = package(*args, [1, 2], 16, *counts, "now", iv, per_file=10)
    check("a file over its ceiling is a problem, named", sum("over 10 per file" in x for x in p3) == 2)
    _, _, p4 = package(*args, [1, 2], 16, *counts, "now", iv, total_cap=10)
    check("a total over its ceiling is a problem, named", any("in total" in x for x in p4) and not any("per file" in x for x in p4))
    wrong = {k: {f: [list(sv) for sv in v] for f, v in d.items()} for k, d in resp["quantised"].items()}
    wrong[(2, 1)]["s"][0][2] += 1
    _, _, p5 = package(2022, resp["accepted"], wrong, [1, 2], 16, *counts, "now", iv)
    check("a file that decodes to other values is a problem, named", any("different values" in x for x in p5))

    print(f"\n{len(fails)} failed")
    return 1 if fails else 0


def main(argv):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--mode", choices=("probe", "full"), default="probe")
    ap.add_argument("--games", default=DEFAULT_GAMES)
    ap.add_argument("--max-rows", type=int, default=DEFAULT_PROBE_ROWS)
    a = ap.parse_args(argv)
    if a.self_test:
        return self_test()
    return run(a.mode, a.games, a.max_rows)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
