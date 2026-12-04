# Claude Code Command — Client Features Phase 2: Odds Intelligence + Corpus + Crew

git pull. Read CLAUDE.md.

## CONTEXT

Relay Prompt 3 (odds layer) is shipping. It adds /archive/upsets, odds
columns on game tables, and odds context in briefs. This session builds
the client features that consume odds data plus remaining standalone features.

The relay may still be deploying. All relay fetches MUST be fire-and-forget
with .catch(() => {}). Features must render gracefully when endpoints 404.

Relay endpoints available:
- GET /archive/query — parameterized briefs read (LIVE)
- GET /archive/upsets — games where result contradicted pre-game odds (DEPLOYING)
- GET /archive/date/{iso} — all games on a date with odds columns (LIVE)

Baseline: smoke 660/0, SW_VERSION 2026-06-15e

## TASKS

### COMMIT 1 — Upset Archaeology (Journal tab section)

Add an "Upsets" section to the Journal tab, below the Archive Timeline
from Client Prompt 1.

Data source:
```javascript
fetch(V2_RELAY_BASE + '/archive/query?limit=20')
  .then(r => r.json())
  .then(data => {
    // Filter for games with odds where underdog won
    // If /archive/upsets exists, use that instead
    const upsets = data.results.filter(g =>
      g.opening_odds && g.home_score != null && g.away_score != null
    );
    renderUpsets(upsets);
  })
  .catch(() => {});
```

If the /archive/upsets endpoint exists and returns data, use it directly.
If it 404s, fall back to /archive/date with client-side filtering of games
that have opening_odds where the moneyline underdog won.

Render each upset as a compact card:
- Teams + score
- Pre-game odds context: "+1200 underdog" or "3.5-point dog"
- Date
- Sport stripe accent

Styling: use DISCOVERY tier (teal) for major upsets (moneyline > +300),
standard styling for moderate upsets.

Cache in sessionStorage key 'field_archive_upsets'.

### COMMIT 2 — Market Consensus Tracker (Journal tab section)

Add a "By the Numbers" section to the Journal tab showing aggregate
betting market outcomes.

Data: fetch all archived games with odds from /archive/query or
/archive/date endpoints. Compute client-side:
- Favorite win rate by sport
- Home vs away cover rate
- Average total vs over/under line

Render as a compact stats block:
```
MARKET WATCH
NBA Playoffs: Favorites 67% | Home 54% | Overs 48%
World Cup: Favorites 58% | Home 42% | Overs 55%
```

Use DM Sans body, Chakra Petch for the "MARKET WATCH" label.
Dim color for the stats. No sport stripes needed — this is aggregate data.

If no games have odds data yet (relay still deploying), show nothing.
Check for opening_odds !== null before including in calculations.

### COMMIT 3 — Brief Corpus Intelligence (Health panel extension)

Add a "Brief Quality" row to the existing FIELD Health panel.

Data source:
```javascript
fetch(V2_RELAY_BASE + '/archive/query?brief_type=slate&source=cron&limit=14')
  .then(r => r.json())
  .then(data => renderBriefQualityRow(data.results))
  .catch(() => {});
```

Render in the Health panel:
- "Brief Quality" label
- Average quality_score across last 14 days
- Trend arrow: ↑ if last 7 days avg > prior 7 days avg, ↓ if lower
- Brief count: "14 archived"

Use existing Health panel row styling. Green if avg > 200, amber if
150-200, red if < 150.

### COMMIT 4 — Crew Tracker (card enrichment)

When a game card renders and has crew data in its game object, show the
commentator names in a subtle chip below the broadcast bundle chip.

Implementation: in the card render function, after the streams/bundle
chip, check if the game object has a `crew` field. If so:
```javascript
if (game.crew) {
  const crewChip = document.createElement('span');
  crewChip.className = 'crew-chip';
  crewChip.textContent = game.crew;
  cardEl.querySelector('.card-streams').appendChild(crewChip);
}
```

Styling:
```css
.crew-chip {
  font-size: 0.7rem;
  color: var(--text-dim, #888);
  display: block;
  margin-top: 2px;
}
```

No relay dependency — crew data is already in the game objects for
postseason games.

### COMMIT 5 — Smoke assertions

A618 — Upset archaeology: renderUpsets function + /archive/ URL pattern
A619 — Market consensus: MARKET WATCH or market-consensus render element
A620 — Brief corpus: Brief Quality health panel row + quality trend logic
A621 — Crew tracker: crew-chip class + crew field check

### COMMIT 6 — SW_VERSION bump

Bump in index.html and sw.js per Rule 23.

## RULES

- All relay fetches fire-and-forget with .catch(() => {}).
- Features must render gracefully when endpoints 404 or return empty data.
- sessionStorage for caching. NOT localStorage.
- Mobile-first: all features at P2 (375px).
- Single-concern commits.
- Use existing styling patterns — do not invent new design tokens.

## VERIFY

Run smoke: node smoke.js index.html
Expected: 664+/0 (660 baseline + 4 new assertions)

Write findings to outbox/cc-client-features-2-2026-06-15.md.
Commit outbox + all source changes. Push when complete.

---

## ADDENDUM 2026-12-04: `/archive/upsets` has never existed on the relay

Added here and not filed as a new CC-CMD (BUILD-ON-A). Source: `docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md`, Task 5 (Layer 3 names the URL of every non-2xx response).

**Status of this addendum: OPEN, owner decision needed.** Nothing in this CC-CMD is reverted, held or voided. COMMIT 1 (Upset Archaeology) shipped and works through its own 404 fallback.

### Evidence (Rule 73: date, method, conditions)

- **Page side, 2026-12-04.** Playwright Chromium on a GitHub runner, 3 loads of the deployed page per variant: `GET https://field-relay-nba.jeffunglesbee.workers.dev/archive/upsets` answers **404**, body `Archive endpoint not found`, once a load, 3 of 3 loads (`outbox/layer3-attribution-probe-2026-12-04.json`, run 47244149848).
- **Source side, 2026-12-04.** `git grep -a archive/upsets` over `src/` and `CONTRACTS.md` at `field-relay-nba` origin/main `33ca5628` finds nothing. The relay CC-CMD `CC-CMD-2026-10-19-cfb-saturday-coverage-and-join-probe.md` (Status DONE 2026-11-01) says the same: "no `/archive/upsets` route exists".
- **This CC-CMD.** CONTEXT says Relay Prompt 3 "adds /archive/upsets" and lists it "(DEPLOYING)". It did not ship.
- **Client side, HEAD 2026-12-04.** `loadUpsets()` asks `/archive/upsets` first and, on any failure, `/archive/query?limit=20`; `renderUpsets` filters whatever it gets with `_isUpset`. So the feature works, over the 20 most recent archive rows only.

### Decision for the owner

Build the route in the relay, or remove the first call and keep the fallback. Recommendation: **build the route** (`GET /archive/upsets?limit=N`, the games whose moneyline underdog won, from the archive's opening odds, pull only). The fallback sees only the 20 newest rows, so the section can show upsets only from the last few days; the route is what lets it use the archive's depth, which is what the section is called. It is a plain selection of stored facts, but it is a new relay route (provenance, CONTRACTS entry, mutation proof) and a product choice, so it is not built here.

### Done condition (Rule 89)

`node scripts/layer3-live-probe.mjs --probe attribution --reps 3` on a runner prints no response for `/archive/upsets` with a status of 400 or more, AND the `KNOWN_RESPONSES` entry `archive-upsets-no-route` in `field_browser.test.js` is deleted in the same commit. (The suite also fails by itself, naming the entry, once the route answers 2xx while the entry still stands.)
