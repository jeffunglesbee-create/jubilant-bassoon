# CC session 2026-12-21: full-frame capture of the 2022 BDB archive, for the playground drive-chart prototype

**Repo:** jubilant-bassoon. **Branch:** main (owner approved the push to main this session).
**HEAD:** 4acacad at the start. Commits are listed under "What was built".
**No CC-CMD.** Direct owner instruction in session ("yes, build and dispatch it"), following a search of Drive, the relay and this repo for updated NGS information (`docs/NGS-SOURCES-2026-12-20.md`, both repos).
**SW_VERSION:** unchanged. No deploy-trigger path is touched.

## Why this exists

`field-playground/prototypes/nfl-drive-chart-3d` draws 22 players on 545 of 1,066 plays of 2022 week 2, at two frames per play (`ball_snap`, `pass_forward`), from `bdb_event_frames.json`. That file is a 2-frame cut of the Kaggle archive: dropbacks only, under a 2,000,000-byte ceiling, no orientation, speed, acceleration or heading. The 2026-12-20 NGS sources doc was read for a way past that and found none: `microsite/chart` is JPEG images (coordinates never extracted; the doc's own image fetch failed on a protocol-relative URL), `statboard` is aggregates, ESPN is one-dimensional. The route to more frames is the archive already wired here.

## Where it lives, and why not the laboratory

The Kaggle credentials (`KAGGLE_USERNAME`, `KAGGLE_KEY`) are this repository's secrets; `build-bdb-frames.py` and `bdb-update.yml` run here for that reason (`CC-CMD-2026-10-15-build-bdb-frames`, ruled 2026-10-16). The laboratory has no Kaggle reference anywhere (grep of `.github`, `scripts`, `docs`, `outbox`, `CLAUDE.md`, `HANDOFF.md`: only two data-verification docs in `docs/` mention the word, and they were not read for this). LAB-FIRST-A leaves "the captures that feed this repo" to the client and says where work can live in one repo only, that repo decides. This is a capture; the computation on it goes to the playground and the laboratory.

## BUILD-ON-A: what was read first

- `CC-CMD-2026-10-15-build-bdb-frames` (relay), Status DONE 2026-10-16, rulings read. Its 2,000,000-byte ceiling and "one row per named event frame, never per tick" govern the artifact the relay SERVES (measured on the served response, fetched on demand by phones). This capture is not served: no R2 write, no relay route, no client consumer, never bundled. It does not undo or work around those rulings. Its instruction "do not modify the six existing BDB files or their builders" holds: `build-bdb-frames.py` is imported, not changed. Its note that The Root needs a span from `snap` to `pass_forward`, which two frames cannot give, is a use of this capture.
- `CC-CMD-2026-10-16-bdb-vintage-retrofit` (client), Status DONE 2026-10-18. The capture carries `season: 2022` and `sourceDataset` on its envelope and no `targetYear`, as `bdb_event_frames.json` does.
- `docs/data-sourcing-legitimacy-2026-05-29.md` rates Big Data Bowl YELLOW (commercial productization not granted; research and derived metrics only). Rule 45: no legal verdict is made here. The capture is raw coordinates, as `bdb_event_frames.json` already is (committed under `outbox/nfl/`, mirrored in the laboratory), for 7 of the archive's 136 games; the volume is unmeasured until the full run reports it. It is for a playground prototype that ships nothing. **Flag for the owner:** whether raw per-frame tracking may be committed here is the owner's call, and the answer decides whether the full run's file stays.

## What was built

- `scripts/capture-bdb-full-frames.py`: `--mode probe` (first `--max-rows` rows of week 2, no game filter, report only) and `--mode full` (whole week file, `--games`, writes `outbox/bdb-full-frames/bdb-full-frames-2022-w2.json.gz`). Imports `build-bdb-frames.py` for the Kaggle reader, `season_of`, `plays_index`, `standardise`, the source string and the declared position convention.
- `.github/workflows/bdb-full-frames-capture.yml`: dispatch-only, inputs `mode`, `games`, `max_rows`; runs both self-tests first; commits the report and the capture with the bot's usual retry and `is-ancestor` landing check.
- Per play: every frame, 22 players plus the football, `x, y, s, a, o, dir`, events and frame types by index, club per entity, offense and defense from `plays.csv`. Positions are the builder's offense-right frame; `o` and `dir` get the same 180 degree rotation on left plays. Entity-major arrays, delta coded per entity, angles in tenths of a degree with a wrapped difference.
- It fails, with the measured numbers in the report, on: a header without a needed column; a requested game absent from week 2 or without tracking rows; `dir` agreeing with the player's own displacement on under 90% of moving samples, on left or right plays; `o` within 45 degrees of `dir` on under 70% of sprinting samples; over 2% of tracked plays excluded; a file that decodes to different values than were built; a gzipped file over 20,000,000 bytes. Nothing is shrunk to fit.
- A play whose entities do not share one run of consecutive frames, or whose frame carries two events, or whose series is partly absent, is excluded with a named reason and counted. It is never repaired.

## Verified, and how

| claim | artifact | result |
|---|---|---|
| analysers and an end-to-end pass behave | `python3 scripts/capture-bdb-full-frames.py --self-test` on synthetic rows | 0 failed |
| the self-test can fail (Rule 90) | 27 mutants of the script, each with a unique applied anchor, run through the self-test | 27 of 27 caught; 5 first survived (consecutive-frame check, speed floor, sprint floor, round-trip guard, checksum over angle fields) and each got a test; 3 are caught by a crash rather than an assertion |
| the whole path writes and reads back | dry run of `run()` against synthetic Kaggle files, full mode | exit 0; report and `.json.gz` written; checksum built equals checksum decoded |
| the failure paths exit 1 | same dry run | game absent from week 2; game with no tracking rows; heading 90 degrees off |
| no BallDontLie token | `node scripts/check-no-bdl.mjs` | PASS, 0 hits |

## NOT verified (STAGED, Rule 74)

Nothing above touched the real archive: Kaggle is not reachable from this sandbox, so the structure of the real file is still a premise.

- **Premises the probe run tests** (`mode=probe`): the header holds the columns the script needs; the football's `o` and `dir` are NA (the script lists them in `nul` rather than assuming); every play has the same frames for every entity; `frameId` steps by one; the step is 100 ms; the values of `event` and `frameType`; `dir` follows the declared convention on left and right plays; `o` follows `dir`.
- **Unblocked by:** `workflow_dispatch` of `bdb-full-frames-capture.yml` on main with `mode=probe`, then reading `outbox/bdb-full-frames/bdb-full-frames-probe-latest.json`.
- **Then:** `mode=full` with the prototype's seven games, reading `bdb-full-frames-build-latest.json`. Done condition for the capture: `failure` absent, `plays_emitted` against `plays_in_plays_csv_for_these_games` stated with its denominator, `artifact.readback.matches` true, `artifact.bytes_gz` under 20,000,000.
- **Not decided:** whether the prototype's 1,066 plays are all covered. That is compared when the file lands, in the playground's verifier, not here.
