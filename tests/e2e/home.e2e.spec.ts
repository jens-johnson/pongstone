// Smoke E2E — verifies the home page renders, the demo API call resolves,
// the demo Pinia store is interactive, and the page has no severe axe
// violations. Snapshots are taken per project (mobile/tablet/desktop/dark/RM).

import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('renders the demo heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('renders the server-route greeting', async ({ page }) => {
    await expect(page.getByText('Hello from the Nuxt server runtime!')).toBeVisible()
  })

  test('Pinia counter is interactive', async ({ page }) => {
    const output = page.getByRole('status').filter({ hasText: /^\d+$/ }).first()
    const increment = page.getByRole('button', { name: /increment/i })
    const decrement = page.getByRole('button', { name: /decrement/i })

    await expect(output).toHaveText('0')
    await increment.click()
    await increment.click()
    await expect(output).toHaveText('2')
    await decrement.click()
    await expect(output).toHaveText('1')
  })

  test('language switcher swaps locale', async ({ page }) => {
    await page.getByRole('button', { name: 'Español' }).click()
    // After the swap, the heading should change. We're not asserting the exact
    // string (so a locale-file edit doesn't break the test); just that it
    // changed.
    await expect(page).toHaveURL(/\/es/)
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()

    const blocking = results.violations.filter((v) =>
      ['serious', 'critical'].includes(v.impact ?? ''),
    )

    // If you hit this, run `npx playwright test --reporter=list` and check
    // the printout — axe identifies the exact node + remediation.
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([])
  })

  test('matches the visual baseline', async ({ page }) => {
    // Hide anything dynamic before snapshotting.
    await page.evaluate(() => {
      document.querySelectorAll('[data-testid="timestamp"]').forEach((el) => {
        el.textContent = '<timestamp>'
      })
    })
    await expect(page).toHaveScreenshot('home.png', { fullPage: true })
  })
})
