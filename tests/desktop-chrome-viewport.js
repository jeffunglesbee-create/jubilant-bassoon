#!/usr/bin/env node
// tests/desktop-chrome-viewport.js — Desktop Chrome Viewport Audit (WebDriverIO + chromedriver)
//
// Tests at D1 (1366x768) and D3 (1920x1080). Pairs with the deploy-gate
// Playwright suite — this provides Chrome-engine coverage of the A612
// desktop-layout invariants (wc-mode full-viewport swap, journalism-mode additive
// at >=1200px; ESSENTIALS/WHOLE FIELD toggle controls ambient panel).
//
// Requires: chromedriver on PATH (e.g. via chromedriver service or apt).
// ENV: DEVICE_ID (D1 or D3)
//
// Usage: DEVICE_ID=D1 node tests/desktop-chrome-viewport.js
// Output: JSON to stdout, status logs to stderr.

const { remote } = require('webdriverio');

const LIVE_URL = 'https://jubilant-bassoon.jeffunglesbee.workers.dev/?wpt';

const DEVICE_ID = process.env.DEVICE_ID || 'D1';
const VIEWPORTS = {
  D1: { width: 1366, height: 768,  label: 'Laptop ESSENTIALS' },
  D3: { width: 1920, height: 1080, label: 'Desktop ESSENTIALS' },
};
const VP = VIEWPORTS[DEVICE_ID] || VIEWPORTS.D1;

// ── Universal assertions ──────────────────────────────────────────────────────
const UNIVERSAL = [
  {
    id: '#1', name: 'no uncaught JS errors',
    fn: async (browser) => {
      // Only inspect the FIELD-side window._fieldErrors catcher (matches the
      // iOS Safari + Android Chrome suites + the Playwright spec — Playwright
      // uses page.on('pageerror') which is uncaught exceptions only). The
      // earlier chromedriver getLogs('browser') SEVERE inspection was too
      // broad: SEVERE-level entries on a real production page include
      // resource 404s (favicon, manifest, optional relay endpoints), CSP
      // warnings, and deprecated-API notices — none of which are uncaught
      // JS exceptions that would surface to a user.
      const fieldErrors = await browser.execute(() => window._fieldErrors || []);
      return { pass: fieldErrors.length === 0, actual: fieldErrors.length === 0 ? 'clean' : fieldErrors };
    }
  },
  {
    id: '#2', name: 'game-card visible',
    fn: async (browser) => {
      const count = await browser.execute(() => document.querySelectorAll('.game-card').length);
      return { pass: count > 0, actual: count };
    }
  },
  {
    id: '#3', name: 'sport filters render and are visible',
    fn: async (browser) => {
      const result = await browser.execute(() => {
        const bar = document.querySelector('#sport-filters');
        if (!bar) return { visible: false, btnCount: 0 };
        const cs = getComputedStyle(bar);
        const visible = cs.display !== 'none' && cs.visibility !== 'hidden';
        const btnCount = bar.querySelectorAll('.filter-btn').length;
        return { visible, btnCount };
      });
      return { pass: result.visible && result.btnCount > 0, actual: result };
    }
  },
  {
    id: '#4', name: 'My Services modal suppressed by ?wpt',
    fn: async (browser) => {
      const modalOpen = await browser.execute(() => {
        const ms = document.getElementById('my-services-modal') ||
                   document.querySelector('.my-services-panel.open, .my-services-modal.open');
        if (!ms) return false;
        const cs = getComputedStyle(ms);
        return cs.display !== 'none' && cs.visibility !== 'hidden';
      });
      return { pass: !modalOpen, actual: modalOpen ? 'modal open (FAIL)' : 'suppressed' };
    }
  },
  {
    id: '#5', name: 'SW_VERSION exposed on window',
    fn: async (browser) => {
      const sw = await browser.execute(() => window.SW_VERSION || '');
      const valid = /^\d{4}-\d{2}-\d{2}[a-z]?$/.test(sw);
      return { pass: valid, actual: sw };
    }
  },
];

// ── Desktop assertions (D1 + D3) ──────────────────────────────────────────────
const DESKTOP = [
  {
    id: '#17', name: 'game grid --cols matches viewport tier',
    fn: async (browser) => {
      // D1 (1366px, laptop tier): --cols = 2
      // D3 (1920px, desktop tier ≥1440): --cols = 3 (CompactGrid promotion)
      // The Playwright spec asserts #17=2 for both because its IS_DESKTOP set
      // is {D1,D3} — but the CSS demonstrably promotes to 3 at 1440+ on real
      // browsers. Matched against the actual CSS contract here.
      const cols = await browser.execute(() => {
        const el = document.querySelector('.games-list');
        if (!el) return '';
        return getComputedStyle(el).getPropertyValue('--cols').trim() || '';
      });
      const expected = DEVICE_ID === 'D3' ? '3' : '2';
      return { pass: cols === expected, actual: `${cols || '(empty)'} (expected ${expected})` };
    }
  },
  {
    id: '#18', name: 'WHOLE FIELD toggle visible',
    fn: async (browser) => {
      const visible = await browser.execute(() => {
        const t = document.getElementById('wf-toggle');
        if (!t) return false;
        const cs = getComputedStyle(t);
        return cs.display !== 'none' && cs.visibility !== 'hidden';
      });
      return { pass: visible, actual: visible ? 'visible' : 'hidden/missing' };
    }
  },
  {
    id: '#WF1', name: 'ESSENTIALS → WHOLE FIELD: wf-mode added, ambient panel visible',
    fn: async (browser) => {
      // Ensure clean state first.
      await browser.execute(() => {
        document.body.classList.remove('wf-mode', 'wc-mode', 'journalism-mode');
        try { localStorage.setItem('field_desktop_mode', 'essentials'); } catch(_) {}
      });
      const before = await browser.execute(() => document.body.classList.contains('wf-mode'));
      if (before) return { pass: false, actual: 'wf-mode already on before click' };
      const btn = await browser.$('#wf-toggle');
      if (!await btn.isExisting()) return { pass: false, actual: '#wf-toggle missing' };
      await btn.click();
      await browser.pause(600);
      const result = await browser.execute(() => {
        const hasWf = document.body.classList.contains('wf-mode');
        const panel = document.getElementById('ambient-panel');
        const cs = panel ? getComputedStyle(panel) : null;
        const panelVisible = cs && cs.display !== 'none' && cs.visibility !== 'hidden';
        return { hasWf, panelVisible };
      });
      return { pass: result.hasWf && result.panelVisible, actual: result };
    }
  },
  {
    id: '#WF2', name: 'WHOLE FIELD → ESSENTIALS: wf-mode removed, ambient panel hidden',
    fn: async (browser) => {
      // Re-click to toggle back. Test assumes #WF1 ran first; if wf-mode is
      // not set, force it on so the toggle returns to ESSENTIALS.
      await browser.execute(() => {
        if (!document.body.classList.contains('wf-mode')) {
          document.body.classList.add('wf-mode');
          try { localStorage.setItem('field_desktop_mode', 'whole'); } catch(_) {}
        }
      });
      const btn = await browser.$('#wf-toggle');
      await btn.click();
      await browser.pause(600);
      const result = await browser.execute(() => {
        const hasWf = document.body.classList.contains('wf-mode');
        const panel = document.getElementById('ambient-panel');
        const cs = panel ? getComputedStyle(panel) : null;
        const panelHidden = !cs || cs.display === 'none' || cs.visibility === 'hidden';
        return { hasWf, panelHidden };
      });
      return { pass: !result.hasWf && result.panelHidden, actual: result };
    }
  },
  {
    id: '#WC1', name: 'WC tab enters own viewport: wc-mode + wc-section visible + .main hidden',
    fn: async (browser) => {
      // Ensure clean state; force #wc-nav-link visible (initWCNav only clears
      // inline display:none if wcActive — bypass by clearing inline style).
      await browser.execute(() => {
        document.body.classList.remove('wf-mode', 'wc-mode', 'journalism-mode');
        const link = document.getElementById('wc-nav-link');
        if (link) link.style.display = '';
      });
      // Toggle wc-mode via the public function (avoids click-target hidden
      // states under #wc-nav-link). Same code path the click would take.
      const toggled = await browser.execute(() => {
        if (typeof toggleWCView !== 'function') return false;
        toggleWCView();
        return true;
      });
      if (!toggled) return { pass: false, actual: 'toggleWCView not defined' };
      await browser.pause(600);
      const state = await browser.execute(() => {
        const hasWc = document.body.classList.contains('wc-mode');
        const wcSec = document.getElementById('wc-section');
        const main = document.querySelector('main.main, #main');
        const wcCs = wcSec ? getComputedStyle(wcSec) : null;
        const mainCs = main ? getComputedStyle(main) : null;
        return {
          hasWc,
          wcSectionVisible: !!wcCs && wcCs.display !== 'none' && wcCs.visibility !== 'hidden',
          mainHidden: !mainCs || mainCs.display === 'none',
        };
      });
      return {
        pass: state.hasWc && state.wcSectionVisible && state.mainHidden,
        actual: state,
      };
    }
  },
  {
    id: '#JRN1', name: 'Journalism tab at >=1200px is additive: journalism-mode + section visible + .main still visible',
    fn: async (browser) => {
      // CONTRACT (index.html "Journalism-mode visibility rules", commit 1eb7d534, 2026-06-17): the hide list is gated
      // inside @media(max-width:1199px), so at >=1200px journalism co-resides with the schedule. D1 (1366) and D3 (1920)
      // are both above the gate, so .main must NOT be display:none here; the full-viewport swap (.main hidden) is the
      // mobile/iPad contract. This asserted the swap from 2026-06-15 and failed on every run from 2026-06-17.
      // Clean state first.
      await browser.execute(() => {
        if (document.body.classList.contains('wc-mode') && typeof toggleWCView === 'function') {
          toggleWCView(); // dismiss wc-mode
        }
        document.body.classList.remove('wf-mode', 'journalism-mode');
      });
      await browser.pause(300);
      const toggled = await browser.execute(() => {
        if (typeof toggleJournalismView !== 'function') return false;
        toggleJournalismView();
        return true;
      });
      if (!toggled) return { pass: false, actual: 'toggleJournalismView not defined' };
      await browser.pause(600);
      const state = await browser.execute(() => {
        const hasJrn = document.body.classList.contains('journalism-mode');
        const jrnSec = document.getElementById('field-journalism-section');
        const main = document.querySelector('main.main, #main');
        const jrnCs = jrnSec ? getComputedStyle(jrnSec) : null;
        const mainCs = main ? getComputedStyle(main) : null;
        return {
          hasJrn,
          jrnVisible: !!jrnCs && jrnCs.display !== 'none' && jrnCs.visibility !== 'hidden',
          mainHidden: !mainCs || mainCs.display === 'none',
          width: window.innerWidth,
        };
      });
      return {
        // width >= 1200 pins which side of the gate this run is on; a narrower window would hide .main by design.
        pass: state.width >= 1200 && state.hasJrn && state.jrnVisible && !state.mainHidden,
        actual: state,
      };
    }
  },
  {
    id: '#MEX', name: 'Mode mutual exclusion: opening wc-mode while in journalism-mode dismisses journalism',
    fn: async (browser) => {
      // Setup: enter journalism-mode.
      await browser.execute(() => {
        document.body.classList.remove('wc-mode');
        if (!document.body.classList.contains('journalism-mode') && typeof toggleJournalismView === 'function') {
          toggleJournalismView();
        }
      });
      await browser.pause(400);
      // Now open wc-mode.
      await browser.execute(() => { if (typeof toggleWCView === 'function') toggleWCView(); });
      await browser.pause(400);
      const state = await browser.execute(() => ({
        hasWc:  document.body.classList.contains('wc-mode'),
        hasJrn: document.body.classList.contains('journalism-mode'),
      }));
      return {
        pass: state.hasWc && !state.hasJrn,
        actual: state,
      };
    }
  },
  {
    id: '#CLS', name: 'CLS below 0.1 threshold (PerformanceObserver)',
    fn: async (browser) => {
      // Use the PerformanceObserver collected since page load. If FIELD
      // surfaces _fieldCLS, prefer that. Otherwise query the entries directly.
      const cls = await browser.execute(() => {
        if (typeof window._fieldCLS === 'number') return window._fieldCLS;
        try {
          const entries = performance.getEntriesByType('layout-shift') || [];
          return entries.filter(e => !e.hadRecentInput).reduce((s, e) => s + (e.value || 0), 0);
        } catch (_) { return null; }
      });
      if (cls === null) return { pass: true, actual: 'unsupported (skipped)' };
      return { pass: cls < 0.1, actual: cls.toFixed(4) };
    }
  },
];

// ── Runner ────────────────────────────────────────────────────────────────────
async function run() {
  const assertions = [...UNIVERSAL, ...DESKTOP];
  console.error(`[desktop-chrome] ${DEVICE_ID} (${VP.label}) ${VP.width}x${VP.height}, ${assertions.length} assertions`);

  let browser;
  try {
    browser = await remote({
      hostname: '127.0.0.1',
      port: 9515, // chromedriver default
      path: '/',
      logLevel: 'warn',
      // Force classic WebDriver protocol — WebDriverIO 9 auto-upgrades to
      // BiDi when chromedriver advertises support, but BiDi was losing
      // page context at the D3 (1920x1080) viewport on June-15 run
      // (script.callFunction "Cannot find context with specified id" at
      // the first browser.execute call). Classic WebDriver is sufficient
      // for our execute()-based assertions and matches the iOS / Android
      // suite protocols.
      automationProtocol: 'webdriver',
      capabilities: {
        browserName: 'chrome',
        webSocketUrl: false, // belt-and-suspenders BiDi opt-out
        'goog:chromeOptions': {
          args: [
            '--headless=new',
            '--disable-gpu',
            '--no-sandbox',
            '--disable-dev-shm-usage',
            `--window-size=${VP.width},${VP.height}`,
          ],
        },
      },
    });

    await browser.setWindowSize(VP.width, VP.height);
    await browser.url(LIVE_URL);

    // Wait for FIELD ready flag
    let ready = false;
    for (let i = 0; i < 50; i++) {
      ready = await browser.execute(() => !!window._fieldDataReady);
      if (ready) break;
      await browser.pause(500);
    }
    if (!ready) console.error('[desktop-chrome] WARNING: _fieldDataReady never became true');
    await browser.pause(2000);
    // _fieldDataReady is set after the FIRST render, which is built from hardcoded data; the relay's schedule lands
    // after it. D3 attempt 1 on run 47175020328 asserted at this point with 0 game cards, 0 filter buttons and no
    // .games-list (and passed #1 only because nothing had rendered yet). Wait, bounded, for the cards the assertions
    // read, and print the wait: cardsAtStart 0 with cardWaitMs 20000 means the cards never came.
    let cardsAtStart = 0, cardWaitMs = 0;
    for (;;) {
      cardsAtStart = await browser.execute(() => document.querySelectorAll('.game-card').length);
      if (cardsAtStart > 0 || cardWaitMs >= 20000) break;
      await browser.pause(500);
      cardWaitMs += 500;
    }

    const results = [];
    for (const a of assertions) {
      try {
        const r = await a.fn(browser);
        results.push({ id: a.id, name: a.name, ...r });
      } catch (err) {
        results.push({ id: a.id, name: a.name, pass: false, actual: `ERROR: ${err.message}` });
      }
    }

    const output = {
      engine: 'chromium',
      deviceId: DEVICE_ID,
      label: VP.label,
      viewport: { width: VP.width, height: VP.height },
      timestamp: new Date().toISOString(),
      dataReady: ready,
      cardsAtStart,
      cardWaitMs,
      total: results.length,
      passed: results.filter(r => r.pass).length,
      failed: results.filter(r => !r.pass).length,
      results,
    };
    console.log(JSON.stringify(output, null, 2));
    return output.failed;
  } catch (err) {
    console.error(`[desktop-chrome] FATAL: ${err.stack || err.message}`);
    console.log(JSON.stringify({ engine: 'chromium', deviceId: DEVICE_ID, error: err.message, results: [] }, null, 2));
    return 1;
  } finally {
    if (browser) await browser.deleteSession().catch(() => {});
  }
}

run().then(f => process.exit(f > 0 ? 1 : 0));
