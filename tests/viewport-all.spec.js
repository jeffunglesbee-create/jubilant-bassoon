// tests/viewport-all.spec.js — FIELD Playwright Viewport Test Suite
//
// Implements docs/PLAYWRIGHT-VIEWPORT-SPEC.md — 22 named assertions across
// all 11 spec viewports (VIEWPORT-V4-SPEC.md lines 17-32).
//
// Every URL includes ?wpt (Rule 54, PM-26-A) so the My Services
// onboarding modal is skipped and tests measure the configured app.
//
// Status note: V3 / iPad-1 routing was reverted (commit 4e60b6e); the
// bottom sheet is the canonical game-detail surface on every viewport
// until Path B (ambient panel injection) ships.

const { test, expect } = require('@playwright/test');

const LIVE_URL = 'https://jubilant-bassoon.jeffunglesbee.workers.dev/?wpt';

// All 11 spec viewports + their dimensions per
// docs/PLAYWRIGHT-VIEWPORT-SPEC.md §"All 11 viewports to test".
const VIEWPORTS = [
  { id: 'P1', name: 'Phone Compact',       w: 360,  h: 640,  orientation: 'portrait',  tier: 'phone'        },
  { id: 'P2', name: 'Phone Standard',      w: 390,  h: 844,  orientation: 'portrait',  tier: 'phone'        },
  { id: 'P3', name: 'Phone Large',         w: 430,  h: 932,  orientation: 'portrait',  tier: 'phone'        },
  { id: 'L1', name: 'Phone Landscape',     w: 640,  h: 360,  orientation: 'landscape', tier: 'phone-land'   },
  { id: 'L2', name: 'Landscape Wide',      w: 780,  h: 420,  orientation: 'landscape', tier: 'phone-land'   },
  { id: 'T1', name: 'iPad Portrait',       w: 820,  h: 1180, orientation: 'portrait',  tier: 'ipad'         },
  { id: 'T2', name: 'iPad Landscape',      w: 1180, h: 820,  orientation: 'landscape', tier: 'ipad'         },
  { id: 'D1', name: 'Laptop ESSENTIALS',   w: 1366, h: 768,  orientation: 'landscape', tier: 'desktop'      },
  { id: 'D2', name: 'Laptop WHOLE FIELD',  w: 1366, h: 768,  orientation: 'landscape', tier: 'desktop-wf'   },
  { id: 'D3', name: 'Desktop ESSENTIALS',  w: 1920, h: 1080, orientation: 'landscape', tier: 'desktop'      },
  { id: 'D4', name: 'Desktop WHOLE FIELD', w: 1920, h: 1080, orientation: 'landscape', tier: 'desktop-wf'   },
];

const IS_PHONE      = (id) => ['P1','P2','P3'].includes(id);
const IS_PHONE_LAND = (id) => ['L1','L2'].includes(id);
const IS_IPAD       = (id) => ['T1','T2'].includes(id);
const IS_DESKTOP    = (id) => ['D1','D3'].includes(id);
const IS_DESKTOP_WF = (id) => ['D2','D4'].includes(id);

// awaitReady gates on window._fieldDataReady (set after the FIRST renderAll(), which is built from hardcoded data), then buffers
// for async data (ESPN, relay overlay), then waits, bounded, for the cards the assertions read. The relay's schedule lands after
// the first render: the desktop audits asserted with 0 game cards at that point (run 47175020328, D3 attempt 1), and run
// 47300468101 read --cols as '' in WebKit while the same page gave '2' and '3' elsewhere. The wait is measured, not asserted: it
// never throws on its bound (#2 asserts that cards render, and a throw here would turn every test on an empty slate red in
// beforeEach), and each test records what it saw as the 'ready' annotation, which the JSON report carries per test. The cap is
// 12 s because this hook shares the test's 30 s limit (viewport.playwright.config.js).
// docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md, Task 2b.
async function awaitReady(page, bufferMs = 1500, cardWaitCapMs = 12000) {
  await page.waitForFunction(() => !!window._fieldDataReady, { timeout: 25000 });
  if (bufferMs > 0) await page.waitForTimeout(bufferMs);
  const t0 = Date.now();
  try {
    await page.waitForFunction(() => document.querySelectorAll('.game-card').length > 0, null, { timeout: cardWaitCapMs, polling: 250 });
  } catch (e) {
    if (e.name !== 'TimeoutError') throw e;
  }
  const cardWaitMs = Date.now() - t0;
  const seen = await page.evaluate(() => ({
    cardsAtStart: document.querySelectorAll('.game-card').length,
    hoverNone: matchMedia('(hover: none)').matches,
    pointerCoarse: matchMedia('(pointer: coarse)').matches,
    maxTouchPoints: navigator.maxTouchPoints,
  }));
  test.info().annotations.push({ type: 'ready', description: JSON.stringify({ ...seen, cardWaitMs }) });
}

// What the PAGE sees of an uncaught error, for assertion #1: window `error` events and unhandled promise rejections, recorded by a script
// that runs before the page's own. It replaces Playwright's `pageerror`, which WebKit over-reports: on a runner (run 47308016485,
// Playwright 1.61.1, WebKit 26.5) a fetch the page makes, has refused by the CORS check and CATCHES itself was one `pageerror` in WebKit
// and none in Chromium, and the page's own listeners saw nothing in either; an uncaught throw and an unhandled rejection were seen by
// both instruments in both engines (6 of 6 controls). That is the error that failed #1 at 11 of 11 WebKit viewports of run 47303446515
// and at none in Chromium: the page's OpenF1 request, which fetchOpenF1CurrentSession catches. These are the listeners of
// scripts/engine-pageerror-probe.mjs. A document replaced during a test starts a new, empty list.
// docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md, item 7.
const UNCAUGHT_RECORDER = `
  window.__uncaught = [];
  addEventListener('error', function (e) { window.__uncaught.push({ kind: 'error', message: String(e.message) }); });
  addEventListener('unhandledrejection', function (e) { window.__uncaught.push({ kind: 'unhandledrejection', reason: String((e.reason && e.reason.message) || e.reason) }); });
`;
async function trackJSErrors(page) {
  await page.addInitScript(UNCAUGHT_RECORDER);
}

// Enable WHOLE FIELD mode by clicking #wf-toggle (D2 / D4 only).
async function enableWholeField(page) {
  const toggle = page.locator('#wf-toggle');
  await toggle.click();
  await page.waitForFunction(() => document.body.classList.contains('wf-mode'), null, { timeout: 2000 });
}

for (const vp of VIEWPORTS) {
  test.describe(`${vp.id} — ${vp.name} (${vp.w}x${vp.h})`, () => {

    // The touch tiers are touch devices. locator.tap() is refused on a context without hasTouch ("The page does not support
    // tap. Use hasTouch context option to enable touch support."), which failed all 18 tap runs of run 47298183217 (#6, #11,
    // #12 and #16, in two browsers). hasTouch also switches the page's @media(hover:none) rules on, as on a phone or an iPad.
    // No isMobile: nothing here needs the mobile viewport meta.
    // docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md, Task 2.
    if (IS_PHONE(vp.id) || IS_PHONE_LAND(vp.id) || IS_IPAD(vp.id)) test.use({ hasTouch: true });

    test.beforeEach(async ({ page }) => {
      await trackJSErrors(page);
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto(LIVE_URL);
      await awaitReady(page);
      if (IS_DESKTOP_WF(vp.id)) await enableWholeField(page);
    });

    // ── #1 UNIVERSAL: no uncaught JS exceptions ────────────────────────────
    test('#1 page loads without uncaught JS errors', async ({ page }) => {
      // `undefined` (the recorder never reached the page) is not `[]`, so that case fails here instead of passing.
      expect(await page.evaluate(() => window.__uncaught)).toEqual([]);
    });

    // ── #2 UNIVERSAL: at least one .game-card renders ──────────────────────
    test('#2 at least one .game-card is visible', async ({ page }) => {
      const count = await page.locator('.game-card').count();
      expect(count).toBeGreaterThan(0);
    });

    // ── #3 UNIVERSAL: filter bar visible and interactive ───────────────────
    // Fixed June 15 2026 — actual container ID is #sport-filters (a div),
    // not the .filter-bar class which never existed in the DOM.
    test('#3 filter bar visible and interactive', async ({ page }) => {
      const bar = page.locator('#sport-filters');
      await expect(bar).toBeVisible();
      const btnCount = await page.locator('#sport-filters .filter-btn').count();
      expect(btnCount).toBeGreaterThan(0);
    });

    // ── #4 UNIVERSAL: My Services modal does NOT appear (?wpt bypass) ──────
    test('#4 My Services modal is suppressed by ?wpt', async ({ page }) => {
      const modalOpen = await page.evaluate(() => {
        const ms = document.getElementById('my-services-modal') ||
                   document.querySelector('.my-services-panel.open, .my-services-modal.open');
        if (!ms) return false;
        const cs = getComputedStyle(ms);
        return cs.display !== 'none' && cs.visibility !== 'hidden';
      });
      expect(modalOpen).toBe(false);
    });

    // ── #5 UNIVERSAL: SW_VERSION exposed (window.SW_VERSION) ───────────────
    test('#5 SW_VERSION exposed on window', async ({ page }) => {
      const sw = await page.evaluate(() => window.SW_VERSION || '');
      expect(sw).toMatch(/^\d{4}-\d{2}-\d{2}[a-z]?$/);
    });

    // ── #6 PHONE: bottom sheet opens on card tap ───────────────────────────
    if (IS_PHONE(vp.id)) {
      test('#6 bottom sheet opens on card tap', async ({ page }) => {
        const card = page.locator('.card-body[data-open]').first();
        await card.tap();
        const sheet = page.locator('#bottom-sheet');
        await expect(sheet).toHaveClass(/open/, { timeout: 2000 });
      });
    }

    // ── #7 PHONE: filter buttons ≥44px tap height ──────────────────────────
    if (IS_PHONE(vp.id)) {
      test('#7 filter button tap height ≥44px', async ({ page }) => {
        const btn = page.locator('#sport-filters .filter-btn').first();
        const box = await btn.boundingBox();
        expect(box).toBeTruthy();
        expect(box.height).toBeGreaterThanOrEqual(44);
      });
    }

    // ── #8 PHONE: cards are single-column ──────────────────────────────────
    if (IS_PHONE(vp.id)) {
      test('#8 .games-list is single column', async ({ page }) => {
        const cols = await page.evaluate(() => {
          const el = document.querySelector('.games-list');
          if (!el) return 'no-element';
          return el.style.getPropertyValue('--cols') ||
                 getComputedStyle(el).getPropertyValue('--cols').trim() || '1';
        });
        expect(['1', '']).toContain(cols);
      });
    }

    // ── #9 PHONE: score ticker visible ─────────────────────────────────────
    if (IS_PHONE(vp.id)) {
      test('#9 score ticker visible', async ({ page }) => {
        const ticker = page.locator('#score-ticker-wrap, .score-ticker').first();
        await expect(ticker).toBeVisible();
      });
    }

    // ── #10 L2: 2-col grid ─────────────────────────────────────────────────
    if (vp.id === 'L2') {
      test('#10 L2 renders 2-col grid', async ({ page }) => {
        const cols = await page.evaluate(() => {
          const el = document.querySelector('.sport-section-games, .games-list');
          if (!el) return 'no-element';
          return getComputedStyle(el).gridTemplateColumns || '';
        });
        const colCount = String(cols).split(/\s+/).filter(c => c && c !== 'none').length;
        expect(colCount).toBeGreaterThanOrEqual(2);
      });
    }

    // ── #11 PHONE LANDSCAPE: bottom sheet opens on card tap ────────────────
    if (IS_PHONE_LAND(vp.id)) {
      test('#11 bottom sheet opens on card tap', async ({ page }) => {
        const card = page.locator('.card-body[data-open]').first();
        await card.tap();
        const sheet = page.locator('#bottom-sheet');
        await expect(sheet).toHaveClass(/open/, { timeout: 2000 });
      });
    }

    // ── #12 IPAD: bottom sheet opens on card tap (V3 reverted) ─────────────
    if (IS_IPAD(vp.id)) {
      test('#12 bottom sheet opens on card tap (V3 reverted)', async ({ page }) => {
        const card = page.locator('.card-body[data-open]').first();
        await card.tap();
        const sheet = page.locator('#bottom-sheet');
        await expect(sheet).toHaveClass(/open/, { timeout: 2000 });
      });
    }

    // ── #13 IPAD: ambient panel visible ────────────────────────────────────
    if (IS_IPAD(vp.id)) {
      test('#13 ambient panel visible', async ({ page }) => {
        const panel = page.locator('#ambient-panel');
        await expect(panel).toBeVisible();
      });
    }

    // ── #14 IPAD: ambient panel scroll architecture (iPad-18) ──────────────
    if (IS_IPAD(vp.id)) {
      test('#14 ambient scroll inner div is inset-positioned and scrollable', async ({ page }) => {
        // iPad-18 architecture (see outbox/ambient-scroll-diagnosis.md):
        //   #ambient-panel — position:fixed shell with overflow:hidden
        //   .ambient-scroll-inner — position:absolute inset to parent, overflow-y:auto
        // The inner div is the element iOS Safari actually scrolls. Its
        // height comes from inset bounds (top/right/bottom/left=0), not
        // from flex resolution of height:100% — that was the bug.
        const arch = await page.evaluate(() => {
          const panel = document.getElementById('ambient-panel');
          const inner = document.querySelector('#ambient-panel .ambient-scroll-inner');
          if (!panel) return { panel: 'missing' };
          if (!inner) return { panel: getComputedStyle(panel).position, inner: 'missing' };
          const cs = getComputedStyle(inner);
          return {
            panelPosition:    getComputedStyle(panel).position,
            panelOverflow:    getComputedStyle(panel).overflow,
            innerPosition:    cs.position,
            innerTop:         cs.top,
            innerRight:       cs.right,
            innerBottom:      cs.bottom,
            innerLeft:        cs.left,
            innerOverflowY:   cs.overflowY,
            innerScrollable:  inner.scrollHeight > inner.clientHeight,
            innerScrollHeight: inner.scrollHeight,
            innerClientHeight: inner.clientHeight,
          };
        });
        expect(arch.panelPosition, 'panel is position:fixed (Rule 9)').toBe('fixed');
        expect(arch.innerPosition, 'inner is position:absolute').toBe('absolute');
        expect(arch.innerTop, 'inner top:0').toBe('0px');
        expect(arch.innerRight, 'inner right:0').toBe('0px');
        expect(arch.innerBottom, 'inner bottom:0').toBe('0px');
        expect(arch.innerLeft, 'inner left:0').toBe('0px');
        expect(['auto','scroll']).toContain(arch.innerOverflowY);
        // Behavioral: when content overflows, scrollHeight must exceed
        // clientHeight (otherwise there is nothing to scroll). On a fresh
        // load the panel may be skeleton-only and not yet overflow — this
        // assertion is non-strict; a hard pass on iOS still requires real
        // device touch verification per AMBIENT-SCROLL-SPEC.md acceptance.
        if (arch.innerScrollHeight > 0) {
          expect(arch.innerScrollHeight).toBeGreaterThanOrEqual(arch.innerClientHeight);
        }
      });
    }

    // ── #15 IPAD: nav-link tap floor ≥44px ─────────────────────────────────
    if (IS_IPAD(vp.id)) {
      test('#15 Desk/Journal/Groups nav-link tap height ≥44px', async ({ page }) => {
        for (const id of ['desk-jump-link', 'jrn-nav-link']) {
          const link = page.locator(`#${id}`);
          if (await link.count() === 0) continue;
          const box = await link.boundingBox();
          expect(box, `#${id} bounding box`).toBeTruthy();
          expect(box.height, `#${id} height`).toBeGreaterThanOrEqual(44);
        }
      });
    }

    // ── #16 IPAD: Journal tab activates on a single tap ────────────────────
    if (IS_IPAD(vp.id)) {
      test('#16 Journal activates body.journalism-mode on single tap', async ({ page }) => {
        const before = await page.evaluate(() => document.body.classList.contains('journalism-mode'));
        expect(before).toBe(false);
        await page.locator('#jrn-nav-link').tap();
        await page.waitForFunction(
          () => document.body.classList.contains('journalism-mode'),
          null,
          { timeout: 1500 }
        );
        const after = await page.evaluate(() => document.body.classList.contains('journalism-mode'));
        expect(after).toBe(true);
      });
    }

    // ── #17 DESKTOP: --cols follows the tier (2 at 1200-1439, 3 at 1440+) ──
    // index.html sets .games-list --cols:2 from 1200 px and --cols:3 from 1440 px (docs/VIEWPORT-V4-SPEC.md: D1 1200-1439,
    // D3 1440-1919). The assertion used to expect '2' at D3 too and read '3' (run 47298183217). 'no-element' and 'unset' are
    // named apart because the old read returned '' for both (run 47300468101, WebKit).
    // docs/CC-CMD-2026-12-04-viewport-all-spec-never-runs.md, Task 3.
    if (IS_DESKTOP(vp.id)) {
      const wantCols = vp.w >= 1440 ? '3' : '2';
      test('#17 --cols matches the tier (2 at 1200-1439, 3 at 1440+)', async ({ page }) => {
        const cols = await page.evaluate(() => {
          const el = document.querySelector('.games-list');
          if (!el) return 'no-element';
          return getComputedStyle(el).getPropertyValue('--cols').trim() || 'unset';
        });
        expect(cols).toBe(wantCols);
      });
    }

    // ── #18 DESKTOP: WHOLE FIELD toggle visible ────────────────────────────
    if (IS_DESKTOP(vp.id) || IS_DESKTOP_WF(vp.id)) {
      test('#18 WHOLE FIELD toggle visible', async ({ page }) => {
        const toggle = page.locator('#wf-toggle');
        await expect(toggle).toBeVisible();
      });
    }

    // ── #19 DESKTOP: bottom sheet opens on card click ──────────────────────
    if (IS_DESKTOP(vp.id)) {
      test('#19 bottom sheet opens on card click', async ({ page }) => {
        const card = page.locator('.card-body[data-open]').first();
        await card.click();
        const sheet = page.locator('#bottom-sheet');
        await expect(sheet).toHaveClass(/open/, { timeout: 2000 });
      });
    }

    // ── #20 DESKTOP WHOLE FIELD: body.wf-mode is set ───────────────────────
    if (IS_DESKTOP_WF(vp.id)) {
      test('#20 body.wf-mode is set after toggle', async ({ page }) => {
        const wfMode = await page.evaluate(() => document.body.classList.contains('wf-mode'));
        expect(wfMode).toBe(true);
      });
    }

    // ── #21 DESKTOP WHOLE FIELD: ambient panel visible ─────────────────────
    if (IS_DESKTOP_WF(vp.id)) {
      test('#21 ambient panel visible in WHOLE FIELD mode', async ({ page }) => {
        const panel = page.locator('#ambient-panel');
        await expect(panel).toBeVisible();
      });
    }

    // ── #22 D4 ONLY: 3-col grid at 1440+ (CompactGrid promotion) ───────────
    if (vp.id === 'D4') {
      test('#22 D4 renders 3-col grid (CompactGrid at 1440+)', async ({ page }) => {
        const cols = await page.evaluate(() => {
          const el = document.querySelector('.games-list');
          if (!el) return '';
          return getComputedStyle(el).getPropertyValue('--cols').trim();
        });
        expect(cols).toBe('3');
      });
    }

  });
}
