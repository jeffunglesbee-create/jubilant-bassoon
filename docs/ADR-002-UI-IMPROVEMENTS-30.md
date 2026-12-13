# 30 ADR-002-Compliant UI Improvements for FIELD (`jubilant-bassoon`)

All 30 improvements below are designed to elevate visual hierarchy, scannability, live-action clarity, and interactive depth while remaining strictly compliant with **ADR-002** ([`docs/ADR-002-CONTEXT.md`](./ADR-002-CONTEXT.md)):
- **Defense 1 (Drama Dial)**: User-controlled threshold in `localStorage` (`field_drama_dial`), never system-determined and never sent to any server.
- **Defense 2 (Pull-Only / No Autonomous Push)**: All state, telemetry, and updates are user-pulled on page view or user-initiated socket/SSE, never autonomous threshold-triggered push alerts.
- **Defense 3 (Named Binary Conditions / VIBE-A)**: Factual, deterministic boolean game-state labels (`CRUNCH TIME`, `VOLATILE`, `TOURNAMENT`, `MISSION`, `WATCHABLE`) — never raw composite drama scores or prescriptive "watch/skip" commands.

---

## I. Game Cards & Matchup Hierarchy (#1–#7)

1. **Two-Target Card Interaction**: Separate the card body (expand/collapse inline brief) from the top-right Vibe Pill (`↗` opens the Story Portal modal), preventing accidental modal opens when scanning.
2. **VIBE-A Named Binary State Pills**: Replace any numeric drama/excitement indicator with factual boolean state pills (`CRUNCH TIME`, `VOLATILE`, `TOURNAMENT`, `MISSION`, `WATCHABLE`) with hover rules explaining the exact factual trigger.
3. **Team-Colored Live Win Probability Split Bar & Momentum Chart**: Render a horizontal WP split bar on cards and a segmented live-action WP sparkline in the Story Portal using team primary/alternate colors (auto-adjusted for dark-background contrast), coloring each segment by live WP shift direction.
4. **Live Status Accent Borders**: Left-border color coding by factual game state (live red `#ff3b3b`, upcoming gold `#c9a84c`, final muted `#7e7ea0`).
5. **Tabular-Nums Score & Clock Alignment**: Enforce `tabular-nums` on all scores, clocks, spreads, ratings, and WP percentages so live ticks never jitter layout.
6. **Card Density Modes (`Featured` / `Standard` / `Compact`)**: User-selectable density toggle in the header so power users can scan a dense 30-game slate or focus on rich featured cards.
7. **Rank & Seed Badges (`curatedRank`)**: Display `#rank` badges inline next to ranked college/tournament teams without altering alphabetical or chronological sort invariants.

---

## II. Drama Dial & User-Owned Filtering (#8–#12)

8. **Client-Side Drama Dial (`localStorage.field_drama_dial`)**: Interactive 4-step threshold slider (`All Games`, `Close / Late`, `Volatile / Crunch`, `Clutch Only`) that dims or filters games locally without ever transmitting the threshold to a server.
9. **Live Dial Match Counter & Quick Presets**: Show `"X of Y games match your dial"` in real time alongside one-tap presets (`Slate`, `Close`, `Crunch`).
10. **Sticky Sport & State Filter Bar**: Horizontal sport pills with live counts + state filters (`All`, `Live`, `Upcoming`, `Final`) that stay accessible on scroll without horizontal page overflow on mobile.
11. **My Teams Conflict & Star Strip**: Client-side `localStorage.field_my_teams` starring with a dedicated conflict/active strip surfacing starred teams playing now or overlapping.
12. **4-Tier Overarching Architecture (League/Sport → Slate/State → Card Brief → Story Portal)**: Organize navigation and card depth around an overarching League/Sport tier above state, card brief, and deep portal layers.

---

## III. Ambient Panel, OTW & Real-Time Feeds (#13–#17)

13. **380px Fixed Desktop Ambient Panel (`>= 1024px`)**: Persistent right-hand rail showing live Ambient SSE status, Next-90-Minute tipoffs/kickoffs, Amnesty Zone recaps, and Free OTA highlights.
14. **OTW (On The Wire) 5-State Marquee Banner**: Deterministic 5-state banner (`LIVE`, `FIRE`, `TONIGHT`, `QUIET`, `OFFLINE`) driven by factual live/scheduled game states rather than editorial "must-watch" commands.
15. **Pull-Only Real-Time Streams (`AmbientDO` SSE & `GameDO` WS)**: Connect to `AmbientDO` SSE for board refreshes and `GameDO` WebSocket inside open Story Portals for live clock/score ticks, with explicit connection status badges.
16. **ESSENTIALS vs. WHOLE FIELD Toggle**: User-controlled scope toggle to switch between curated major leagues and the full 16+ sport slate.
17. **Wikipedia Trending Spike Badges**: Surface factual `Wiki Xx` traffic-spike pills on cards/briefs when a team's Wikipedia pageviews spike (`>= 1.25x`), giving cultural context without composite scoring.

---

## IV. Generalized Tournament, Standings & Projections (#18–#20)

18. **Differentiated Standings (Conference vs. Division vs. Playoff Races)**: Separate league tables cleanly by conference, division, and playoff-seed race lines instead of flattening all teams into one list.
19. **Generalized Tournament Hub & `BracketDO` Tree**: Support multi-round tournament structures (group tables + interactive knockout/playoff bracket tree with `Selected Series Brief`) that work across World Cup, NBA/NHL Playoffs, and College Tournaments.
20. **Projections Tab Cleanup ("Playing Today" Tap)**: Pair playoff/championship projections with a clean `Playing Today` tap that links projected contenders directly to tonight's live slate.

---

## V. Story Portal, Journal & Post-Game Amnesty (#21–#25)

21. **Mobile-First Story Portal Bottom Sheet / Modal**: Slide-up sheet on mobile (`max-h-[85vh]`) and centered modal on desktop for deep game context without leaving the slate.
22. **Post-Game Amnesty Zone & WP/Drama Arc**: Dedicated post-game view showing final linescores, full WP swing arc, and debrief context after a game concludes.
23. **Journal Surface with JQ Gate Provenance**: Separate `Journal` tab displaying `/journalism/tonight` briefs, `/circadian/preview` recaps, and explicit JQ Gate source-verification badges.
24. **Sport-Specific Deep Telemetry in Story Portal**: Lazy-load sport-appropriate context on portal open — ESPN `boxscore.teams` & full `leaders`, CFB `scoringPlays`, NBA/NHL injuries, NBA Clutch, NHL Goalie GSAx, EPL FPL Form, FBref xG, NFL Next Gen Passing, MLB Statcast `xwOBA`, CBBD Adjusted Ratings, and CFBD 6-file Ratings (`Elo · SRS · SP+ · FPI · Core · WEPA`).
25. **Outdoor Venue Weather & Air Quality**: Lazy-fetch Open-Meteo temperature, wind speed, and US AQI for outdoor stadiums inside the Story Portal.

---

## VI. Streaming, Picks, Push & Accessibility (#26–#30)

26. **Service-Aware Streaming Discovery (`localStorage.field_my_services`)**: Let users toggle their active TV/streaming subscriptions to highlight `Free Tonight (OTA)`, `Covered`, and `Unlockable` games on tonight's slate.
27. **OTA Free-Watch Highlights**: Surface free over-the-air broadcasts (`NBC`, `CBS`, `ABC`, `FOX`, `CW`, `ION`) with distinct teal pills and direct watch-tracking links.
28. **Cache, Poll & Freshness Status Pill**: Transparent header indicator showing live sync state, last poll timestamp, and offline/stale-cache fallback status.
29. **Keyboard Navigation & ARIA Semantics**: Full `role="tablist"`, `aria-selected`, `aria-expanded`, `Escape`-to-close modal handling, and focus rings across tabs, cards, and portals.
30. **User-Initiated `UserDO` Pick'em & Opt-In Web Push**: Client-driven Pick'em lock/reveal (`UserDO`) and strictly user-opted-in `/push/subscribe` controls (never triggered by system drama thresholds).
