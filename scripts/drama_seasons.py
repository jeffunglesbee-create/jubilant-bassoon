#!/usr/bin/env python3
# FIELD — which NFL seasons the drama profile builder reads when nobody names them.
#
# A season is complete once its playoffs end (the Super Bowl is in February), so from
# March 1 of the following year it is the LAST COMPLETED season. The default window is
# that season and the two before it, oldest first. drama_profile_builder.py weights the
# seasons 0.20 / 0.35 / 0.45 IN THE ORDER GIVEN, so the order is load-bearing.
#
# Why this is a rule and not a list: the window used to be the literal 2022,2023,2024,
# written in update-drama-profiles.yml and again in the builder. A scheduled run carries
# no inputs, so every September it re-read the same three seasons and could never
# advance (found 2026-12-03). It was rolled to 2023-2025 at the owner's word that day;
# this rule gives 2023-2025 for every date from 2026-03-01 to 2027-02-28 and then moves
# on by itself (2027-09-01, the cron day, gives 2024-2026).
#
# `seasons` on a manual dispatch (and DRAMA_SEASONS in the environment) still names any
# window by hand and wins over this.
#
# Stdlib only, so `python scripts/drama_seasons.py --self-test` runs before pip installs
# anything. Self-test style follows scripts/check-push-lands.py.

import sys
from datetime import date, timedelta


def last_completed_season(today):
    return today.year - 1 if today.month >= 3 else today.year - 2


def default_seasons(today):
    last = last_completed_season(today)
    return [last - 2, last - 1, last]


if '--self-test' in sys.argv:
    bad = 0

    def check(label, got, want, why):
        global bad
        if got == want:
            print(f'  PASS  {label} -> {got!r}  ({why})')
        else:
            bad += 1
            print(f'  FAIL  {label}: got {got!r} want {want!r}  ({why})')

    table = [
        (date(2026, 12, 3), [2023, 2024, 2025], 'the day the owner rolled the window'),
        (date(2026, 3, 1), [2023, 2024, 2025], 'first day the 2025 season counts as complete'),
        (date(2026, 2, 28), [2022, 2023, 2024], 'the day before: 2025 is still the season in its playoffs'),
        (date(2026, 1, 1), [2022, 2023, 2024], 'January belongs to the season that began the autumn before'),
        (date(2026, 12, 31), [2023, 2024, 2025], 'last day of the year'),
        (date(2027, 9, 1), [2024, 2025, 2026], 'the cron day (0 10 1 9 *) a year on'),
        (date(2027, 3, 1), [2024, 2025, 2026], 'the next year boundary'),
        (date(2028, 2, 29), [2024, 2025, 2026], 'a leap day is still February: 2027 is not complete'),
        (date(2028, 3, 1), [2025, 2026, 2027], 'the day after it'),
    ]
    for d, want, why in table:
        check(d.isoformat(), default_seasons(d), want, why)

    # The same rule restated through date comparison instead of month arithmetic: season s
    # is complete from March 1 of s+1. The window must end on the newest complete season,
    # be three consecutive seasons, and be oldest first. Every day of 21 years.
    d, end, mismatches, first_bad = date(2020, 1, 1), date(2040, 12, 31), 0, None
    days = 0
    while d <= end:
        days += 1
        w = default_seasons(d)
        complete = lambda s: d >= date(s + 1, 3, 1)
        ok = (len(w) == 3 and w == sorted(w) and w[1] == w[0] + 1 and w[2] == w[1] + 1
              and complete(w[2]) and not complete(w[2] + 1))
        if not ok:
            mismatches += 1
            first_bad = first_bad or (d.isoformat(), w)
        d += timedelta(days=1)
    check(f'{days} days 2020-01-01..2040-12-31 hold the window invariants', (mismatches, first_bad), (0, None),
          'three consecutive seasons, oldest first, newest = the last season complete on that day')

    print(f'\n{bad} FAILED' if bad else f'\nself-test: {len(table) + 1}/{len(table) + 1}')
    sys.exit(1 if bad else 0)
