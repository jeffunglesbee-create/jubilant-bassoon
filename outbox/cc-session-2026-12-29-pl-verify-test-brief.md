# Session 2026-12-29: the post-deploy browser check no longer stores briefs

**Found:** the archive held `night_owl_2026-12-29_pl-verify-game`, written 12:22 UTC by the run of `pl-client-verify.yml`
that followed this day's deploy. Its game is synthetic (injected by `pl_client_verify.js`), its text is invented, and the
relay's day list for 2026-12-29 served it. 13 older rows carry the same game id.

**Changed:** `pl_client_verify.js` answers every `POST /archive/*` itself, so nothing the run generates is stored. Service
workers are blocked in that browser context so the interception sees the requests. It prints `archive posts held back: N`.

**Checked:** the unchanged file, run against two local stub servers, let `/archive/brief` and `/archive/game` posts reach
the server; the changed file held both (2) and let its other requests through.

**Not checked:** the run against the deployed app (this container cannot reach it). It happens after the next deploy; a new
row with `game_id = 'pl-verify-game'` would mean the hold failed.

**Not changed:** the rows already stored. Removing them is the owner's call.
