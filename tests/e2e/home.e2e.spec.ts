// Smoke E2E — verifies the public landing page renders, the sign-in CTA
// points at the login route, the language switcher works, and the page has no
// severe axe violations. Snapshots are taken per project
// (mobile/tablet/desktop/dark/RM).

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('landing page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('renders the brand heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Pongstone' })).toBeVisible()
  })

  test('sign-in CTA points at the login route', async ({ page }) => {
    const cta = page.getByRole('link', { name: /get started/i })
    await expect(cta).toBeVisible()
    await expect(cta).toHaveAttribute('href', /\/login$/)
  })

  test('language switcher swaps locale', async ({ page }) => {
    await page.getByRole('button', { name: 'Español' }).click()
    // Not asserting exact copy (so a locale edit doesn't break this) — just
    // that the route switched into the Spanish prefix.
    await expect(page).toHaveURL(/\/es/)
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()

    const blocking = results.violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    )

    // If you hit this, run `npx playwright test --reporter=list` — axe prints
    // the exact node + remediation.
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([])
  })

  test('matches the visual baseline', async ({ page }) => {
    await expect(page).toHaveScreenshot('home.png', { fullPage: true })
  })
})
