# 2026-12-15 — `CONTRACTS.md`: `context.briefType`, and where `field.gio.v1` is served (jubilant-bassoon)

`CONTRACTS.md` synced byte for byte with `field-relay-nba` (Rule 86). Changes to the `field.gio.v1` section only: the object is served by the relay at `GET /v2/gio?sport=&date=&event=`;
`context.briefType` (the brief's `brief_type`) sits beside `context.brief`; which brief is chosen (the one `/context/game/{id}` lists first) and that the game row's `note` is never used for it;
the `impliedWinProb` example now matches what the code computes for -316 / +255 (0.729 / 0.271, was 0.728 / 0.272); the consumer line says the Story Portal block is to read `/v2/gio` and is STAGED until it does.
Owner, 2026-12-15: "Besides the text" and "Serve from the relay". Full record: `field-relay-nba` `outbox/cc-session-2026-12-15-gio-brief-type.md`.
No `index.html`, no `sw.js`, no deploy: `deploy-gate.yml` does not trigger on `CONTRACTS.md`. The client consumer (`prototype.html`, `updatePortalGio`) is not changed here.
