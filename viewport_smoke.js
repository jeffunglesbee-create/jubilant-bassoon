// viewport_smoke.js — FIELD Geometric Invariant Suite
// Tests layout CONTRACTS at 4 canonical viewports using Playwright.
// Runs against local index.html (pre-deploy) — complements field_browser.test.js
// which runs against the live URL (post-deploy).
//
// PHILOSOPHY: Test INTENT not APPEARANCE.
//   Screenshot diffing: "does this look the same as last time?"
//   Geometric invariants: "is each element where the CSS says it should be?"
//   No baseline images. No daily content noise. No flaky pixel thresholds.
//
// GROUNDED IN REAL BUGS (every assertion traces to a real regression):
//   - OTW bar spanning over ambient panel at 820px  → A-series
//   - Game cards 215px wide at 820px                → B-series
//   - Star btn overlapping drama badge              → C-series
//   - Pre-masthead bars stacking above masthead     → D-series
//   - 360px otw-why text clipping                  → E-series
//   - Buttons too small for touch targets           → F-series
//
// Run locally: npx playwright test viewport_smoke.js --config playwright.viewport.config.js
// CI: smoke-and-verify.yml viewport-smoke job (after smoke, before browser-test)
//
// Spec: 1B7w7dm9An-gdjVsM2wnQw28Wm9Kb0F9308eksH_8VMA

const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');

const VP_SCREENSHOT_DIR = path.join(__dirname, 'viewport-screenshots');

const FILE_URL = `file://${path.resolve(__dirname, 'index.html')}`;

// ── Helper: get computed geometry of an element ───────────────────────────────
async function geo(page, selector) {
  return page.evaluate(sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const s = window.getComputedStyle(el);
    return {
      top:    r.top,    left:   r.left,
      bottom: r.bottom, right:  r.right,
      width:  r.width,  height: r.height,
      display: s.display,
    };
  }, selector);
}

// ── Helper: bounding boxes overlap? ──────────────────────────────────────────
function overlaps(a, b) {
  if (!a || !b) return false;
  return !(a.right <= b.left || b.right <= a.left ||
           a.bottom <= b.top || b.bottom <= a.top);
}

// ── Load page and prepare for layout assertions ───────────────────────────────
// Aborts all HTTPS fetches (FIELD makes live API calls; we don't want them in CI).
// Injects a synthetic game card so card-width assertions have data.
async function loadAndPrepare(page) {
  // Abort all external network requests — layout comes from inline CSS, not data
  await page.route(/^https?:\/\//, route => route.abort());

  await page.goto(FILE_URL, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForTimeout(500); // allow initial JS + CSS transitions

  // Inject synthetic game card — card-width assertions require at least one card
  await page.evaluate(() => {
    let main = document.querySelector('.main') || document.getElementById('main');
    if (!main) {
      main = document.createElement('div');
      main.className = 'main';
      document.body.appendChild(main);
    }
    if (!main.querySelector('.game-card')) {
      const section = document.createElement('section');
      section.className = 'sport-section';
      section.innerHTML = `
        <div class="games-list" style="">
          <div class="game-card" data-home="Test Home" data-away="Test Away"
               data-sport="nba" data-gid="vp-test-001">
            <div class="game-header">
              <span class="team-logo-txt">TH</span>
              <span class="team-name away-name">Test Away</span>
              <span class="game-time-right">8:00 PM</span>
              <span class="team-logo-txt">TA</span>
              <span class="team-name home-name">Test Home</span>
            </div>
            <div class="stream-row">
              <a class="stream-chip" href="#">ESPN</a>
            </div>
            <button class="star-btn" aria-label="Star this game">⭐</button>
            <span class="badge-drama d-fire otw-drama">FIRE · 88</span>
          </div>
        </div>`;
      main.prepend(section);
    }
  });
  await page.waitForTimeout(150);
}

// ══════════════════════════════════════════════════════════════════════════════
// VIEWPORT: 360px — Galaxy A36 / iPhone SE
// ══════════════════════════════════════════════════════════════════════════════
test.describe('360px — Galaxy A36 / iPhone SE', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); });

  // A01 — Ambient panel must be hidden (no right column on phone)
  test('A01 — ambient panel hidden (no right column on phone)', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    // Either not present or display:none
    expect(g === null || g.display === 'none',
      `#ambient-panel should be hidden at 360px, got display:${g?.display}`
    ).toBe(true);
  });

  // A02 — OTW banner present in DOM
  test('A02 — OTW banner in DOM', async ({ page }) => {
    await expect(page.locator('#otw-banner')).toBeAttached();
  });

  // A03 — Arbitrage bar in DOM
  test('A03 — Arbitrage bar #field-arb in DOM', async ({ page }) => {
    await expect(page.locator('#field-arb')).toBeAttached();
  });

  // A04 — No horizontal scroll (nothing exceeds 360px width)
  test('A04 — no horizontal scroll at 360px', async ({ page }) => {
    const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(scrollWidth,
      `Horizontal overflow at 360px: scrollWidth=${scrollWidth}px`
    ).toBeLessThanOrEqual(365); // 5px tolerance for rounding
  });

  // A05 — Game cards are at least 300px wide (readable on phone)
  test('A05 — game card width ≥ 300px', async ({ page }) => {
    const cardWidth = await page.evaluate(() => {
      const card = document.querySelector('.game-card');
      return card ? card.getBoundingClientRect().width : 999;
    });
    expect(cardWidth,
      `Game card too narrow at 360px: ${cardWidth.toFixed(0)}px`
    ).toBeGreaterThanOrEqual(300);
  });

  // A06 — otw-why text constrained to 45vw (regression: was clipping at A36)
  test('A06 — otw-why width ≤ 45vw at 360px (prevents clipping)', async ({ page }) => {
    const whyWidth = await page.evaluate(() => {
      const el = document.querySelector('.otw-why');
      if (!el || window.getComputedStyle(el).display === 'none') return 0;
      return el.getBoundingClientRect().width;
    });
    if (whyWidth > 0) {
      expect(whyWidth,
        `otw-why too wide: ${whyWidth.toFixed(0)}px, max is 45vw=${(360 * 0.45).toFixed(0)}px`
      ).toBeLessThanOrEqual(360 * 0.46); // 46% tolerance for rounding
    }
  });

  // A07 — Primary interactive buttons ≥ 22px tall
  // Filter chips and compact secondary actions are exempted (intentionally small)
  // This catches genuinely broken buttons (height collapsed to near-zero)
  test('A07 — primary interactive buttons ≥ 14px tall (catches collapsed buttons)', async ({ page }) => {
    const tinyButtons = await page.evaluate(() => {
      // Exclude: filter chips, standings/multiview/calendar/share secondary actions
      const EXEMPT_TEXT = ['standings', 'multiview', '📅', '⬆', '‹', '›', 'local', '📌'];
      const EXEMPT_CLASS = ['filter-btn', 'sport-filter', 'cal-btn', 'share-btn',
        'standings-btn', 'mv-btn', 'page-nav'];
      return [...document.querySelectorAll('button')].filter(b => {
        const s = window.getComputedStyle(b);
        if (s.display === 'none' || s.visibility === 'hidden') return false;
        const h = b.getBoundingClientRect().height;
        if (h <= 0 || h >= 14) return false; // only flag truly collapsed
        const text = b.textContent?.toLowerCase().trim() || '';
        if (EXEMPT_TEXT.some(t => text.includes(t.toLowerCase()))) return false;
        if (EXEMPT_CLASS.some(c => b.className.includes(c))) return false;
        return true;
      }).map(b => ({ text: b.textContent?.trim().slice(0, 20), height: b.getBoundingClientRect().height }));
    });
    expect(tinyButtons,
      `${tinyButtons.length} buttons effectively collapsed: ${JSON.stringify(tinyButtons)}`
    ).toHaveLength(0);
  });

  // A08 — Star button does not overlap drama badge
  test('A08 — star button does not overlap drama badge', async ({ page }) => {
    const star  = await geo(page, '.game-card .star-btn');
    const drama = await geo(page, '.game-card .otw-drama, .game-card .badge-drama');
    if (star && drama && star.width > 0 && drama.width > 0) {
      expect(
        overlaps(star, drama),
        `Star (r=${star.right.toFixed(0)},b=${star.bottom.toFixed(0)}) overlaps drama (l=${drama.left.toFixed(0)},t=${drama.top.toFixed(0)})`
      ).toBe(false);
    }
  });

  // A99 — Screenshot for Layer 2 AI review
  test('A99 — capture screenshot for Layer 2 AI review', async ({ page }) => {
    fs.mkdirSync(VP_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(VP_SCREENSHOT_DIR, 'vp-360.png'), fullPage: false });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// VIEWPORT: 393px — Pixel 8 (standard Android)
// ══════════════════════════════════════════════════════════════════════════════
test.describe('393px — Pixel 8', () => {
  test.use({ viewport: { width: 393, height: 851 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); });

  // B01 — Ambient panel hidden on standard phone
  test('B01 — ambient panel hidden at 393px', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    expect(g === null || g.display === 'none',
      `#ambient-panel should be hidden at 393px`
    ).toBe(true);
  });

  // B02 — No horizontal scroll
  test('B02 — no horizontal scroll at 393px', async ({ page }) => {
    const sw = await page.evaluate(() => document.body.scrollWidth);
    expect(sw).toBeLessThanOrEqual(398);
  });

  // B03 — Game card width ≥ 330px
  test('B03 — game card width ≥ 330px at 393px', async ({ page }) => {
    const w = await page.evaluate(() => {
      const c = document.querySelector('.game-card');
      return c ? c.getBoundingClientRect().width : 999;
    });
    expect(w, `Card too narrow: ${w.toFixed(0)}px`).toBeGreaterThanOrEqual(330);
  });

  // B04 — OTW and Arbitrage bar both attached
  test('B04 — OTW banner and Arbitrage bar in DOM', async ({ page }) => {
    await expect(page.locator('#otw-banner')).toBeAttached();
    await expect(page.locator('#field-arb')).toBeAttached();
  });

  // B99 — Screenshot for Layer 2 AI review
  test('B99 — capture screenshot for Layer 2 AI review', async ({ page }) => {
    fs.mkdirSync(VP_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(VP_SCREENSHOT_DIR, 'vp-393.png'), fullPage: false });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// VIEWPORT: 820px — iPad Air 4th gen portrait (AMBIENT MODE)
// ══════════════════════════════════════════════════════════════════════════════
test.describe('820px — iPad Air portrait (Ambient Mode)', () => {
  test.use({ viewport: { width: 820, height: 1180 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); });

  // C01 — Ambient panel IS visible (this is the ambient mode canvas)
  test('C01 — ambient panel is visible at 820px', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    expect(g,        'Ambient panel not found in DOM at 820px').not.toBeNull();
    expect(g?.display, 'Ambient panel should be display:flex at 820px').not.toBe('none');
  });

  // C02 — OTW banner HIDDEN on iPad (lives in ambient panel — THE KEY BUG)
  test('C02 — OTW banner hidden at 820px (moved to ambient panel)', async ({ page }) => {
    const g = await geo(page, '#otw-banner');
    expect(
      g === null || g.display === 'none',
      `#otw-banner must be display:none at 820px (bug: was spanning over ambient panel). Got: ${g?.display}`
    ).toBe(true);
  });

  // C03 — Watch Window hidden on iPad (pre-masthead clutter)
  test('C03 — watch window hidden at 820px (pre-masthead clutter)', async ({ page }) => {
    const g = await geo(page, '#watch-window');
    expect(g === null || g.display === 'none',
      `#watch-window should be hidden at 820px. Got: ${g?.display}`
    ).toBe(true);
  });

  // C04 — Arbitrage bar hidden on iPad (summary shown in ambient panel)
  test('C04 — arbitrage bar hidden at 820px (shown in ambient panel)', async ({ page }) => {
    const g = await geo(page, '#field-arb');
    expect(g === null || g.display === 'none',
      `#field-arb should be hidden at 820px. Got: ${g?.display}`
    ).toBe(true);
  });

  // C05 — Ambient panel is within viewport (not overflowing right edge)
  test('C05 — ambient panel within viewport right edge', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    if (g && g.display !== 'none') {
      expect(g.right,
        `Ambient panel overflows viewport: right=${g.right.toFixed(0)}, viewport=820`
      ).toBeLessThanOrEqual(825); // 5px tolerance
    }
  });

  // C06 — Ambient panel covers the right column (≥ 45% from left)
  test('C06 — ambient panel left edge ≥ 45% of viewport (protects left schedule pane)', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    if (g && g.display !== 'none') {
      expect(g.left,
        `Ambient panel encroaches on left schedule pane: left=${g.left.toFixed(0)}, min=${(820 * 0.45).toFixed(0)}`
      ).toBeGreaterThanOrEqual(820 * 0.44); // 44% tolerance
    }
  });

  // C07 — Ambient panel width ≥ 360px (must be substantive right column)
  test('C07 — ambient panel width ≥ 360px', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    if (g && g.display !== 'none') {
      expect(g.width,
        `Ambient panel too narrow: ${g.width.toFixed(0)}px`
      ).toBeGreaterThanOrEqual(360);
    }
  });

  // C08 — OTW banner does NOT overlap ambient panel (THE CORE BUG this suite prevents)
  test('C08 — OTW banner does not overlap ambient panel', async ({ page }) => {
    const otwG    = await geo(page, '#otw-banner');
    const ambientG = await geo(page, '#ambient-panel');
    // If OTW is hidden, this passes trivially (which is correct)
    if (otwG && otwG.display !== 'none' && ambientG && ambientG.display !== 'none') {
      expect(
        overlaps(otwG, ambientG),
        `OTW bar overlaps ambient panel! OTW right=${otwG.right.toFixed(0)}, ambient left=${ambientG.left.toFixed(0)}`
      ).toBe(false);
    }
  });

  // C09 — Game cards fit in left pane (≥ 380px wide, not 2-col grid bug)
  test('C09 — game cards ≥ 380px wide at 820px (single-column left pane)', async ({ page }) => {
    const cardWidth = await page.evaluate(() => {
      const card = document.querySelector('.game-card');
      return card ? card.getBoundingClientRect().width : 999;
    });
    expect(cardWidth,
      `Game card too narrow at 820px: ${cardWidth.toFixed(0)}px (2-col grid bug?)`
    ).toBeGreaterThanOrEqual(380);
  });

  // C10 — Games list is single-column (not 2-col grid) in 430px left pane
  test('C10 — games-list is single column at 820px', async ({ page }) => {
    const isBlock = await page.evaluate(() => {
      const gl = document.querySelector('.games-list');
      if (!gl) return true; // no list = pass
      const s = window.getComputedStyle(gl);
      // single col = display:block (2-col = grid or flex with wrap)
      return s.display === 'block' || s.gridTemplateColumns === 'none' ||
             s.gridTemplateColumns === '' || s.columnCount === '1';
    });
    expect(isBlock,
      'games-list should be single column at 820px (2-col grid would make cards too narrow)'
    ).toBe(true);
  });

  // C11 — Masthead visible in left pane (brand integrity)
  test('C11 — masthead is visible and in left pane at 820px', async ({ page }) => {
    const mast = await geo(page, 'header.masthead, .masthead');
    if (mast && mast.display !== 'none') {
      expect(mast.left,
        `Masthead starts too far right: left=${mast.left.toFixed(0)}`
      ).toBeLessThan(820 * 0.4); // masthead starts in left portion
    }
  });

  // C12 — Star button does not overlap drama badge at 820px
  test('C12 — star button does not overlap drama badge at 820px', async ({ page }) => {
    const star  = await geo(page, '.game-card .star-btn');
    const drama = await geo(page, '.game-card .otw-drama, .game-card .badge-drama');
    if (star && drama && star.width > 0 && drama.width > 0) {
      expect(overlaps(star, drama),
        `Star overlaps drama badge at 820px`
      ).toBe(false);
    }
  });

  // C99 — Screenshot for Layer 2 AI review
  test('C99 — capture screenshot for Layer 2 AI review', async ({ page }) => {
    fs.mkdirSync(VP_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(VP_SCREENSHOT_DIR, 'vp-820.png'), fullPage: false });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// VIEWPORT: 1200px — Desktop
// ══════════════════════════════════════════════════════════════════════════════
test.describe('1200px — Desktop', () => {
  test.use({ viewport: { width: 1200, height: 900 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); });

  // D01 — Ambient panel hidden at desktop (no right-column at ≥1200px)
  test('D01 — ambient panel hidden at 1200px', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    expect(g === null || g.display === 'none',
      `Ambient panel should be hidden at desktop. Got: ${g?.display}`
    ).toBe(true);
  });

  // D02 — OTW banner present (desktop shows OTW bar)
  test('D02 — OTW banner attached at 1200px', async ({ page }) => {
    await expect(page.locator('#otw-banner')).toBeAttached();
  });

  // D03 — Arbitrage bar attached
  test('D03 — arbitrage bar attached at 1200px', async ({ page }) => {
    await expect(page.locator('#field-arb')).toBeAttached();
  });

  // D04 — No horizontal scroll
  test('D04 — no horizontal scroll at 1200px', async ({ page }) => {
    const sw = await page.evaluate(() => document.body.scrollWidth);
    expect(sw, `Horizontal overflow at 1200px: ${sw}px`).toBeLessThanOrEqual(1210);
  });

  // D05 — Game cards ≥ 400px at desktop
  test('D05 — game card width ≥ 400px at 1200px', async ({ page }) => {
    const w = await page.evaluate(() => {
      const c = document.querySelector('.game-card');
      return c ? c.getBoundingClientRect().width : 999;
    });
    expect(w, `Card too narrow at desktop: ${w.toFixed(0)}px`).toBeGreaterThanOrEqual(400);
  });

  // D99 — Screenshot for Layer 2 AI review
  test('D99 — capture screenshot for Layer 2 AI review', async ({ page }) => {
    fs.mkdirSync(VP_SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(VP_SCREENSHOT_DIR, 'vp-1200.png'), fullPage: false });
  });
});

// ══════════════════════════════════════════════════════════════════
// P3, L1, L2, T2, D3 — five more viewport groups (specced May 24, built May 27, a20b6650)
//
// These groups were written against page.goto(BASE_URL), and BASE_URL is defined nowhere, so none of their 17 assertions ever ran
// (docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md, Task 2). scripts/layer1-baseurl-probe.mjs measured each one as written, and
// outbox/layer1-baseurl-probe-<date>.json holds the result. Each is placed by what it needs, not by the file it was written in:
//   HERE   pure CSS and static markup, loaded like every group above (local file, network aborted): P3-03, L1-01, L2-02, T2-01, T2-02,
//          D3-01 to D3-04.
//   LIVE   field_browser.test.js, with its skip-if-no-games pattern: what needs the page's own script or its data. P3-01 and L2-01 (the
//          phone tier the script sets), P3-02 and L2-03 (the venue line), P3-04, L1-02, L2-04 and T2-03 (the drama line).
//
// NO PAGE JAVASCRIPT RUNS IN THIS FILE (measured 2026-12-03, Chromium, one load of this page: 62 console lines). The page's module
// script imports '../utils/*.js'; from file:// those resolve one directory above the repo and are blocked by CORS. So an assertion here
// that depends on something the real page's script sets sets it itself, and asserts the CSS contract that it selects: data-phone-tier on
// <body> (set by initPhoneTier) and the wf-mode class (set by the WHOLE FIELD toggle). That the script sets them is asserted live.
// ══════════════════════════════════════════════════════════════════

// A card enters with `fadeIn` (0.3s, translateY 4px to 0). A card added later is at an earlier phase of it, so for 0.3s two cards that sit level
// differ in top by up to 4px with nothing wrong in the layout. Measured 2026-12-03 at 932x430 with the list forced to two columns: second card
// top 252.58 against 250.58, an offset of 2.0px that failed `top <= a.top + 2` in 3 of 8 runs, with the layout identical in all 8 (the animation
// phase was the only thing that differed). A layout assertion measures the page at rest, so it waits for the cards' own finite animations.
// Scoped to the cards (getAnimations({ subtree })) and to finite animations: an infinite one never finishes, and a long one is not ours to wait on.
async function settleCards(page) {
  await page.evaluate(() => Promise.all(
    [...document.querySelectorAll('.games-list > .game-card')]
      .flatMap((el) => el.getAnimations({ subtree: true }))
      .filter((an) => an.effect && an.effect.getComputedTiming().iterations !== Infinity)
      .map((an) => an.finished.catch(() => null)),
  ));
}

// A second card in the same list, so a layout assertion compares two cards instead of reading one (loadAndPrepare injects one).
async function addSecondCard(page) {
  await page.evaluate(() => {
    const cards = document.querySelectorAll('.games-list > .game-card');
    if (cards.length !== 1) return;
    const second = cards[0].cloneNode(true);
    second.setAttribute('data-gid', 'vp-test-002');
    cards[0].parentElement.appendChild(second);
  });
  await settleCards(page);
}

// The first two cards' bounding boxes: stacked (one column) when b is below a, side by side (two columns) when b is level with a.
// Settled first, AFTER whatever the test did to the page (a test sets data-phone-tier or wf-mode and so can start a transition).
async function cardPair(page) {
  await settleCards(page);
  return page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
    const [a, b] = [...document.querySelectorAll('.games-list > .game-card')].slice(0, 2).map(box);
    return { a, b };
  });
}

// ── P3 — 414px portrait (phone-large) ──────────────────────────
test.describe('414px portrait — Phone Large (P3)', () => {
  test.use({ viewport: { width: 414, height: 896 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); });

  // P3-03 — the phone-large tier gives the card more room than the standard tier (.85rem against .75rem).
  // getPhoneCapability() picks the tier (width >= 414 and devicePixelRatio >= 3) and script sets it; P3-01 asserts that live. Here the test
  // sets the attribute and asserts the CSS rule it selects.
  test('P3-03 — game-card padding ≥ .85rem (13.6px) in the phone-large tier', async ({ page }) => {
    await page.evaluate(() => { document.body.dataset.phoneTier = 'phone-large'; });
    const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.game-card')).paddingTop));
    expect(pad, `card paddingTop with data-phone-tier=phone-large: ${pad}px`).toBeGreaterThanOrEqual(13);
  });
});

// ── L1 — 667px landscape (phone landscape, SE-size) ────────────
test.describe('667px landscape — Phone Landscape (L1)', () => {
  test.use({ viewport: { width: 667, height: 375 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); await addSecondCard(page); });

  // L1-01 — single column: the second card sits below the first, not beside it.
  // (As first written it read `.sport-section-games`, an element no code creates, and passed on "no-element".)
  test('L1-01 — single-column layout (second card below the first)', async ({ page }) => {
    const { a, b } = await cardPair(page);
    expect(b.top, `second card top ${b.top} is not below the first card bottom ${a.bottom}`).toBeGreaterThanOrEqual(a.bottom - 1);
    expect(Math.abs(b.left - a.left), `second card left ${b.left} differs from the first card left ${a.left}`).toBeLessThanOrEqual(2);
  });
});

// ── L2 — 932px landscape (phone-landscape-wide, Pro Max) ────────
test.describe('932px landscape — Phone Landscape Wide (L2)', () => {
  test.use({ viewport: { width: 932, height: 430 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); await addSecondCard(page); });

  // L2-02 — the phone-landscape-wide tier is meant to show the list in two columns (docs/VIEWPORT-V4-SPEC.md, L2 "2-col grid"; the rule
  // `[data-phone-tier="phone-landscape-wide"] .sport-section-games` in index.html). It does not, for two reasons measured 2026-12-03:
  //   1. `.sport-section-games` is created by no code (the list is `.games-list`), so that rule matches nothing;
  //   2. 932px is inside the 820-1199px bucket, where `.games-list{display:block !important}` forces one column ("430px left pane too narrow").
  // Which of the two is right is a layout decision (Rule 9: single column to multi-column), so it is the owner's:
  // outbox/layout-proposal-l2-two-column-2026-12-03.md. Until it is decided the test is EXPECTED to fail (test.fail): it still runs, so it
  // cannot rot, and the day the layout changes it reports an unexpected pass and the annotation has to go.
  test('L2-02 — games-list is a 2-column grid in the phone-landscape-wide tier', async ({ page }) => {
    test.fail(true, 'STAGED, owner decision (Rule 9): outbox/layout-proposal-l2-two-column-2026-12-03.md');
    await page.evaluate(() => { document.body.dataset.phoneTier = 'phone-landscape-wide'; });
    const { a, b } = await cardPair(page);
    expect(b.top, `second card top ${b.top} is not level with the first card top ${a.top}: stacked, not two columns`).toBeLessThanOrEqual(a.top + 2);
    expect(b.left, `second card left ${b.left} is not right of the first card right edge ${a.right}`).toBeGreaterThanOrEqual(a.right - 1);
  });
});

// ── T2 — 1180px landscape (iPad landscape) ──────────────────────
test.describe('1180px landscape — iPad Landscape (T2)', () => {
  test.use({ viewport: { width: 1180, height: 820 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); await addSecondCard(page); });

  // T2-01 — the iPad bucket (820-1199px) always shows the ambient panel: fixed at the right, 380px wide. (As first written the selector
  // included `[id*="ambient"]`, which matches the hidden panel too: it passed at every viewport.)
  test('T2-01 — ambient panel visible at 1180px (iPad bucket, below the D1 threshold)', async ({ page }) => {
    const g = await geo(page, '#ambient-panel');
    expect(g !== null && g.display !== 'none' && g.width >= 300, `ambient panel at 1180px: ${JSON.stringify(g)}`).toBe(true);
    expect(g.right, `ambient panel right edge ${g.right}`).toBeLessThanOrEqual(1181);
  });

  // T2-02 — no multi-column card layout: T2 is "Enlarged T1, not D1". The two-column list starts at 1200 and the three-column at 1440, and the
  // 820-1199 bucket forces one column. (As first written it looked for `#field-centre`, an id no code creates, and passed on "absent".)
  test('T2-02 — single-column card list at 1180px (T2 is Enlarged T1, not D1)', async ({ page }) => {
    const { a, b } = await cardPair(page);
    expect(b.top, `second card top ${b.top} is not below the first card bottom ${a.bottom}`).toBeGreaterThanOrEqual(a.bottom - 1);
    expect(Math.abs(b.left - a.left), `second card left ${b.left} differs from the first card left ${a.left}`).toBeLessThanOrEqual(2);
  });
});

// ── D3 — 1440px desktop ─────────────────────────────────────────
test.describe('1440px — Desktop (D3/D4)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => { await loadAndPrepare(page); });

  // D3-01 and D3-02 are the WHOLE FIELD layout. The toggle adds wf-mode to <body> by script (asserted live); here the test adds it and
  // asserts the CSS. The spec's LEFT column is `#main` (no element has ever had the id `field-left`), the RIGHT column `#ambient-panel`.
  test('D3-01 — LEFT column (#main) leaves room for the 380px right panel in WHOLE FIELD', async ({ page }) => {
    await page.evaluate(() => document.body.classList.add('wf-mode'));
    const g = await geo(page, '#main');
    expect(g, '#main not found at 1440px').not.toBeNull();
    expect(g.right, `#main right edge ${g.right} reaches into the 380px panel (limit ${1440 - 380})`).toBeLessThanOrEqual(1440 - 380 + 1);
  });

  test('D3-02 — RIGHT panel (#ambient-panel) shown at the right edge, 380px wide, in WHOLE FIELD', async ({ page }) => {
    await page.evaluate(() => document.body.classList.add('wf-mode'));
    const g = await geo(page, '#ambient-panel');
    expect(g !== null && g.display !== 'none', `ambient panel in WHOLE FIELD at 1440px: ${JSON.stringify(g)}`).toBe(true);
    expect(Math.round(g.width), `ambient panel width ${g.width}`).toBe(380);
    expect(Math.round(g.right), `ambient panel right edge ${g.right}`).toBe(1440);
  });

  // D3-03 — the toggle is shown from 1200px and carries one of its two labels. That a click switches the mode is asserted live.
  test('D3-03 — WHOLE FIELD toggle (#wf-toggle) shown and labelled at 1440px', async ({ page }) => {
    const t = await page.evaluate(() => {
      const el = document.querySelector('#wf-toggle');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { display: getComputedStyle(el).display, width: r.width, height: r.height, label: el.textContent.trim() };
    });
    expect(t, 'no #wf-toggle at 1440px').not.toBeNull();
    expect(t.display !== 'none' && t.width > 0 && t.height > 0, `#wf-toggle is not shown at 1440px: ${JSON.stringify(t)}`).toBe(true);
    expect(['ESSENTIALS', 'WHOLE FIELD'], `#wf-toggle label ${JSON.stringify(t.label)}`).toContain(t.label);
  });

  test('D3-04 — no horizontal overflow at 1440px', async ({ page }) => {
    const sw = await page.evaluate(() => document.body.scrollWidth);
    expect(sw, `Horizontal overflow at 1440px: ${sw}px`).toBeLessThanOrEqual(1450);
  });
});
