#!/usr/bin/env python3
"""Rule 90 for build_ngs_data.aggregate_team_epa_recent (scripts/build-ngs-data.py, 7b).

docs/CC-CMD-2026-12-03-cross-sport-relay-plan.md item 2 (field-relay-nba). Offline: no network, no pyarrow
needed (a stub stands in when it is missing; the aggregation is pure).

THE SEASON IS SYNTHETIC AND THE EXPECTED NUMBERS ARE DERIVED BY HAND, not by running the function:
  AAA v BBB, weeks 1 to 8, 60 plays each side per game.
    AAA offense: epa = week / 10 (0.1 .. 0.8); success 30 of 60 in weeks 1-4, 36 of 60 in weeks 5-8.
    BBB offense: epa = -0.05 * week; success 24 of 60 every week.
    So (window = weeks 5..8): AAA offense recent 0.65, season 0.45, delta 0.2; AAA success 0.6 recent,
    0.55 season over the 480 weekly plays; AAA DEFENSE = BBB's offense: recent -0.325, season -0.225, delta -0.1;
    BBB DEFENSE = AAA's offense: recent 0.65, season 0.45, delta 0.2.
  CCC v DDD, weeks 1-4 and 7-8 (a bye in 5 and 6), 60 plays each side:
    CCC offense epa 0.2 in weeks 1-4, 0.4 in weeks 7-8: recent 0.4 over 2 games, season 0.2667, delta 0.133.
  AAA also has 10 plays with NO week (epa 0.45, success 1): season-to-date only, never the window.
  EEE v FFF, week 8 only, 40 plays each side: under 50 plays, so both are left out.
  Junk that must change nothing: play = 0, a play that is neither pass nor rush (special teams), an epa that is
  None or NaN, all with an extreme epa of 99 for AAA inside the window.
Every mutant below changes ONE thing in a copy of the builder's source and must turn at least one check red;
a mutation whose anchor is missing or not unique fails the run by name (the 2026-09-05 lesson in field-relay-nba)."""
import importlib.util, math, os, sys, types

HERE = os.path.dirname(os.path.abspath(__file__))
SRC_PATH = os.path.join(HERE, "build-ngs-data.py")

try:
    import pyarrow  # noqa: F401
except ImportError:
    pa = types.ModuleType("pyarrow"); pq = types.ModuleType("pyarrow.parquet")
    pa.parquet = pq
    sys.modules["pyarrow"] = pa; sys.modules["pyarrow.parquet"] = pq

def load(source):
    mod = types.ModuleType("build_ngs_data_under_test")
    mod.__file__ = SRC_PATH
    exec(compile(source, SRC_PATH, "exec"), mod.__dict__)
    return mod

def season_df():
    cols = {k: [] for k in ("posteam", "defteam", "epa", "play", "success", "pass", "rush", "week")}
    def add(week, pos, dfn, epa, success=0, play=1, passv=1, rushv=0):
        for k, v in zip(cols, (pos, dfn, epa, play, success, passv, rushv, week)):
            cols[k].append(v)
    def game(week, a, b, a_epa, a_succ, b_epa, b_succ, plays=60):
        for i in range(plays):
            add(week, a, b, a_epa, 1 if i < a_succ else 0, passv=1 if i % 2 else 0, rushv=0 if i % 2 else 1)
        for i in range(plays):
            add(week, b, a, b_epa, 1 if i < b_succ else 0, passv=1 if i % 2 else 0, rushv=0 if i % 2 else 1)
    for w in range(1, 9):
        game(w, "AAA", "BBB", w / 10, 30 if w <= 4 else 36, -0.05 * w, 24)
    for w in (1, 2, 3, 4):
        game(w, "CCC", "DDD", 0.2, 30, 0.0, 30)
    for w in (7, 8):
        game(w, "CCC", "DDD", 0.4, 30, 0.0, 30)
    game(8, "EEE", "FFF", 0.1, 20, 0.1, 20, plays=40)
    for _ in range(10):
        add(None, "AAA", None, 0.45, success=1)                           # no week: season-to-date only
    add(8, "AAA", "BBB", 99.0, play=0)                                    # not a play
    add(8, "AAA", "BBB", 99.0, passv=0, rushv=0)                          # special teams: neither pass nor rush
    add(8, "AAA", "BBB", None)                                            # no epa
    add(8, "AAA", "BBB", float("nan"))                                    # NaN epa
    return cols, len(cols["epa"])

def check_all(mod):
    """Returns a list of (name, ok, detail)."""
    out = []
    def check(name, ok, detail=""): out.append((name, bool(ok), detail))
    df, n = season_df()
    try:
        data, window = mod.aggregate_team_epa_recent(df, n)
    except Exception as e:  # a mutant that crashes is red, with the reason shown
        return [("the aggregation runs", False, f"{type(e).__name__}: {e}")]
    near = lambda a, b: a is not None and b is not None and math.isclose(a, b, abs_tol=0.0005)
    check("the window is the 4 most recent weeks: 5 to 8", window == {"fromWeek": 5, "toWeek": 8}, str(window))
    check("teams under 50 offensive plays (EEE, FFF: 40 each) are left out; the other four are kept",
          sorted(data) == ["AAA", "BBB", "CCC", "DDD"], str(sorted(data)))
    a = data.get("AAA", {})
    check("AAA offense: recent 0.65, season-to-date 0.45, delta 0.2",
          near(a.get("recent", {}).get("offEpaPerPlay"), 0.65) and near(a.get("seasonToDate", {}).get("offEpaPerPlay"), 0.45) and near(a.get("delta", {}).get("offEpaPerPlay"), 0.2), str(a))
    check("AAA plays: 240 in the window (4 games of 60), 490 season-to-date (480 plus the 10 with no week)",
          a.get("recent", {}).get("offPlays") == 240 and a.get("seasonToDate", {}).get("offPlays") == 490, str(a))
    check("AAA success rate: recent 0.6; season-to-date 274 of 490 = 0.559 (the no-week plays count there only); delta 0.041",
          near(a.get("recent", {}).get("offSuccessRate"), 0.6) and near(a.get("seasonToDate", {}).get("offSuccessRate"), 0.559) and near(a.get("delta", {}).get("offSuccessRate"), 0.041), str(a))
    check("AAA defense is BBB's offense: recent -0.325, season-to-date -0.225, delta -0.1",
          near(a.get("recent", {}).get("defEpaPerPlay"), -0.325) and near(a.get("seasonToDate", {}).get("defEpaPerPlay"), -0.225) and near(a.get("delta", {}).get("defEpaPerPlay"), -0.1), str(a))
    b = data.get("BBB", {})
    check("BBB defense is AAA's offense: recent 0.65, season-to-date 0.45, delta 0.2 (the no-week plays carry no defteam)",
          near(b.get("recent", {}).get("defEpaPerPlay"), 0.65) and near(b.get("seasonToDate", {}).get("defEpaPerPlay"), 0.45) and near(b.get("delta", {}).get("defEpaPerPlay"), 0.2), str(b))
    check("AAA played 4 games in the window", a.get("window", {}).get("games") == 4, str(a.get("window")))
    c = data.get("CCC", {})
    check("CCC had a bye in weeks 5 and 6: 2 games in the window, recent 0.4, season-to-date 0.267, delta 0.133",
          c.get("window", {}).get("games") == 2 and near(c.get("recent", {}).get("offEpaPerPlay"), 0.4) and near(c.get("seasonToDate", {}).get("offEpaPerPlay"), 0.2667) and near(c.get("delta", {}).get("offEpaPerPlay"), 0.1333), str(c))
    check("every row carries its window and all three blocks, and nothing else",
          all(sorted(r) == ["delta", "recent", "seasonToDate", "team", "window"] for r in data.values()), str([sorted(r) for r in data.values()][:1]))
    # an unreadable or absent week: nothing to window
    nw = dict(df); nw["week"] = [None] * n
    check("with no week on any play there is no window and nothing is published", mod.aggregate_team_epa_recent(nw, n) == ({}, None), "not empty")
    d2, w2 = mod.aggregate_team_epa_recent(df, n, recent_weeks=20)
    check("a window longer than the data starts at week 1 (delta of the EPA mean is 0 for AAA: the same plays but the no-week ones)",
          w2 == {"fromWeek": 1, "toWeek": 8} and near(d2.get("AAA", {}).get("delta", {}).get("offEpaPerPlay"), 0.0), str(w2))
    return out

# ── mutants of the builder's source ────────────────────────────────────────────────────────────────────────
MUTANTS = [
    ("the window starts one week early", "from_week = max(1, max_week - recent_weeks + 1)", "from_week = max(1, max_week - recent_weeks)"),
    ("the window starts one week late", "from_week = max(1, max_week - recent_weeks + 1)", "from_week = max(1, max_week - recent_weeks + 2)"),
    ("delta is season minus recent", 'delta(mr["off"], ms["off"])', 'delta(ms["off"], mr["off"])'),
    ("a play with no week counts in the window", "in_window = wk is not None and wk >= from_week", "in_window = wk is None or wk >= from_week"),
    ("the season-to-date side only sees the window", "for tbl in ((season, recent) if in_window else (season,)):", "for tbl in ((recent,) if in_window else (season,)):"),
    ("games is the number of plays, not weeks", '"games": len(sr["weeks"])', '"games": sr["off_n"]'),
    ("the 50-play floor is gone", 'if ss is None or sr["off_n"] < 50 or ss["off_n"] < 50:', "if ss is None:"),
    ("special-teams plays count (neither pass nor rush)", "        if safe_int(passv[i], 0) != 1 and safe_int(rushv[i], 0) != 1:\n            continue\n        ef = safe_float(epa[i], 4)\n        if ef is None:\n            continue\n        wk = safe_int(weekv[i], 0)", "        ef = safe_float(epa[i], 4)\n        if ef is None:\n            continue\n        wk = safe_int(weekv[i], 0)"),
    ("rows that are not plays count", "        if safe_int(play[i], 0) != 1:\n            continue\n        if safe_int(passv[i], 0) != 1 and safe_int(rushv[i], 0) != 1:\n            continue\n        ef = safe_float(epa[i], 4)\n        if ef is None:\n            continue\n        wk = safe_int(weekv[i], 0)", "        if safe_int(passv[i], 0) != 1 and safe_int(rushv[i], 0) != 1:\n            continue\n        ef = safe_float(epa[i], 4)\n        if ef is None:\n            continue\n        wk = safe_int(weekv[i], 0)"),
    ("the defensive side is added to the offensive tally", 's = slot(tbl, str(dt)); s["def_epa"] += ef; s["def_n"] += 1', 's = slot(tbl, str(dt)); s["off_epa"] += ef; s["off_n"] += 1'),
    ("every play counts as a success", 's = slot(tbl, str(pt)); s["off_epa"] += ef; s["off_n"] += 1; s["succ"] += sc; s["succ_n"] += 1', 's = slot(tbl, str(pt)); s["off_epa"] += ef; s["off_n"] += 1; s["succ"] += 1; s["succ_n"] += 1'),
    ("epa is rounded to one place, not four", "ef = safe_float(epa[i], 4)\n        if ef is None:\n            continue\n        wk = safe_int(weekv[i], 0)", "ef = safe_float(epa[i], 1)\n        if ef is None:\n            continue\n        wk = safe_int(weekv[i], 0)"),
    ("the window is never reported", 'return data, {"fromWeek": from_week, "toWeek": max_week}', "return data, None"),
]

def main():
    source = open(SRC_PATH, encoding="utf-8").read()
    base = check_all(load(source))
    for name, ok, detail in base:
        print(f"{'PASS' if ok else 'FAIL'}  {name}" + ("" if ok else f"\n      -> {detail}"))
    passed = sum(1 for _, ok, _ in base if ok)
    print(f"\n{passed}/{len(base)} checks passed")
    if passed != len(base):
        return 1
    survived = harness = 0
    for name, old, new in MUTANTS:
        if source.count(old) != 1:
            print(f"HARNESS ERROR  {name}: its anchor occurs {source.count(old)} times, not once; nothing was mutated")
            harness += 1
            continue
        red = [n for n, ok, _ in check_all(load(source.replace(old, new))) if not ok]
        print(f"{'CAUGHT  ' if red else 'SURVIVED'} {name} ({len(red)} red)")
        if not red:
            survived += 1
    print(f"\nmutation: {len(MUTANTS) - survived - harness}/{len(MUTANTS)} caught; {survived} survived; {harness} harness error(s)")
    return 0 if survived == 0 and harness == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
