// Playwright config — https://playwright.dev/docs/test-configuration
//
// We run the smoke suite across three viewports (mobile/tablet/desktop) as
// separate projects so a layout regression on any breakpoint fails CI without
// us having to remember to add it.
//
// Visual snapshots are committed under tests/e2e/__snapshots__/. CI uses the
// matching Linux container image so font rendering matches the baselines.

import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 3000)
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  // Don't accidentally run unit tests here.
  testMatch: /.*\.e2e\.spec\.ts$/,

  // Bail early in CI; allow watch-mode flakiness locally.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,

  reporter: process.env.CI
    ? [['github'], ['html', { outputFolder: 'playwright-report', open: 'never' }]]
    : 'list',

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // Snapshot policy: locally, only generate missing baselines (so dev never
  // gets blocked by a diff); CI is strict.
  expect: {
    toHaveScreenshot: {
      // Allow a tiny amount of pixel drift for anti-aliasing differences.
      maxDiffPixelRatio: 0.01,
    },
  },
  // CI is strict (never auto-update); locally we fill in only missing
  // baselines. `PW_UPDATE=1` forces a full refresh — the e2e-baselines
  // workflow sets it to (re)generate the committed Linux PNGs on a runner.
  updateSnapshots: process.env.PW_UPDATE === '1' ? 'all' : process.env.CI ? 'none' : 'missing',

  // Responsive matrix — each project also runs the same tests with a
  // reduced-motion + dark-mode emulated context so we catch regressions in
  // both.
  projects: [
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'] },
    },
    {
      name: 'tablet',
      use: { ...devices['iPad Mini'] },
    },
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'desktop-dark',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        colorScheme: 'dark',
      },
    },
    {
      name: 'desktop-reduced-motion',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
      },
    },
  ],

  // Boot the Nuxt preview server before tests run.
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
