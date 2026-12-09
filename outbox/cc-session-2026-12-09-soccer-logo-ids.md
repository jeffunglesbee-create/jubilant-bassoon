# CC session 2026-12-09: the soccer logo ids read against ESPN — F03's two 404 crests were two of 200 wrong ids; repaired and proven on the deployed page (task #127)

**Date:** 2026-12-09 UTC. F03 was red in all four jobs read in `outbox/cc-session-2026-12-09-null-window-read.md` (09:18Z to 09:44Z); the census was dispatched 10:10Z, the fix was committed 10:18Z, the deployed page was read 10:28Z to 10:31Z. **Repos:** jubilant-bassoon (the map) and field-laboratory (the instrument, LAB-FIRST-A). **CC-CMD:** `docs/CC-CMD-2026-12-09-soccer-logo-ids.md` (BUILT AND PROVEN; it carries the premises table, the done condition, the four owner decisions and the integration status).

## HEAD progression

| repo | commits | what |
|---|---|---|
| jubilant-bassoon | `4885aa32` (start) to `0b4201d8` | `SOCCER_ESPNID` ids rewritten (59 map lines plus the `SW_VERSION` line in `src/legacy/field.js` and `index.html`; `sw.js` one line), `SW_VERSION` `2026-12-09d`. Then this docs commit (CC-CMD, this session doc, HANDOFF, one pointer line appended to the null-window session doc). |
| field-laboratory | `e7153a90`, `0bf80cc0` | the census (script, dispatch-only workflow, mutation harness at 33 rows, note) and its first live evidence (bot commit of run 48278287514) |
| field-laboratory | `f202c84a` | two instrument defects fixed red first (below), harness at 37 rows, the repair tool `outbox/espn-soccer-logo-repair-2026-12-09.mjs`, the offline regrade log |
| field-laboratory | `8b253cfc`, `3920c823` | the served run's evidence (bot, run 48281838771), then the records: the note's Results and Candidate E follow-up 2 of 6 |

Smoke: end 1329 passed, 0 failed, measured at `0b4201d8` and again on the current tree before this document was written. A start count was not recorded; `smoke.js` was not changed.

## What each step found

1. **The census read the whole table, not the two ids F03 named.** 260 entries on 141 ids: 54 MATCH, 4 MATCH-WEAK, 2 ALIAS-UNVERIFIED, 200 failing (132 keys on 73 ids answer 404 at the CDN, 59 name another club, 7 sit in a group no record confirms, 2 name id 5765, an NCAA record). Sunderland and Leicester City had one id between them, a wrong crest no 404 judge sees.
2. **The repair came from ESPN's own lists.** 59 keys kept, 174 took the id ESPN's list gives, 18 aliases followed a sibling key (each reason written in the tool), 8 keys removed because no id could be confirmed for them. The tool writes nothing if any failing key is unclassified.
3. **Proof, in the order it was read.** Offline regrade PASS 252 of 252 (`outbox/espn-soccer-logo-regrade-20261209T102711Z.txt` in the lab); the live census with `--served` PASS, `served     252 of 252`, 431 reads and none retried or errored; Layer 3 F03 `✓` on the deployed page with `87 recorded ... 15 accounted for by KNOWN_RESPONSES, 0 not` (run 48279974629, job 148223814797); six workflows green on `0b4201d8`.

## Defects in my own work, and how they were found

- **The grader proposed nothing for a LOGO-MISMATCH row.** Found by the first live run (the two Lyon keys). Fixed red first: 81 of 82, then 82 of 82; mutation row 34, floor declared before the check existed.
- **The served check could not have read the deployed page.** The deploy workflow bundles with esbuild, which writes `"alavés"` as `"alav\xE9s"`; 8 accented keys would have read as missing from a page that carries them. Found before the first served dispatch by running the workflow's two build steps in a scratch copy of the client and applying the check to the output. Fixed red first (83 of 84, then 84 of 84); mutation rows 35 to 37. This is the Rule 100 premise ("the check can read the page") refuted by one command before it was used.
- **The client's own guards stopped the first sync.** The divergence guard in `scripts/sync-source.mjs` refused a second sync because my first, uncommitted sync made `index.html` differ from both `field.js` and the last committed block, and smoke A190 failed on the `sw.js` / `index.html` `SW_VERSION` mismatch. Fixed with `git checkout -- index.html` and a re-sync; nothing bypassed.
- **A mutation first run of 30 of 33** (earlier, in the lab note): a self-test that crashed on a null, a vacuous run-level check, and a floor of mine that was wrong. Kept as `outbox/espn-soccer-logo-census-mutation-first-run-2026-12-09.txt` in the lab.

## Verified end to end, and what is not

VERIFIED (2026-12-09, deployed page of `0b4201d8`): every `"key": id` pair of the map stands in the served page (252 of 252); every id's crest answered 200 with a PNG signature and every id is confirmed by at least one key whose own name matches the id's core record (the 24 keys that matched only weakly, or by alias, are listed for a person); F03 passes on a deployed Layer 3 job. UNTESTED: what a card draws on screen beyond "no 4xx and the record names the club" (the pixels of a crest are not decoded), and ESPN after the read.

## Seen, not touched (Rule 69)

`sportsdbTeamLogos` is read first by `getTeamLogo`, is declared `{}` and is never assigned (3 occurrences in `src/legacy/field.js`, measured 2026-12-09). It is a dead lookup. Removing it is its own change.

## Open

Nothing unowned. Four decisions are the owner's and stand in the CC-CMD's "Not built": crest coverage for the 8 removed keys, a standing census (Actions budget), a second read of the keys a person judged, a rendered check of the pixels.
