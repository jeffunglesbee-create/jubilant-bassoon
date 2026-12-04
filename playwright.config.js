// playwright.config.js — FIELD browser test configuration
// Tests run against the LIVE deployed URL (jubilant-bassoon.jeffunglesbee.workers.dev)
// CI only: GitHub Actions has unrestricted internet access (*.workers.dev is accessible)
// Local: run manually when browser verification is needed (not on every commit)

const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testMatch: ['field_browser.test.js'],
  timeout: 60000,         // 60s per test (async data loading)
  workers: 4,             // 4x speedup: 20 sequential tests → 5 parallel groups
  fullyParallel: true,    // all tests in all describe blocks run in parallel
  retries: 1,             // one retry on flake — CI network can be intermittent
  // CI also lists every test, so the job log names each outcome (the skips included) next to the github reporter's annotations.
  reporter: process.env.CI
    ? [['list'], ['github'], ['json', { outputFile: '/tmp/field_browser_results.json' }]]
    : [['list'], ['json', { outputFile: '/tmp/field_browser_results.json' }]],
  use: {
    headless: true,
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
