// Component test — uses @nuxt/test-utils' mountSuspended to handle Nuxt's
// auto-imports + async setup correctly. Requires the `nuxt` environment so
// the underlying NuxtApp instance is available to mountSuspended.

// @vitest-environment nuxt

import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'

import ThemePreview from './index.vue'

describe('ThemePreview', () => {
  it('renders all eight color tokens', async () => {
    const wrapper = await mountSuspended(ThemePreview)
    const tokens = wrapper.findAll('[class*="bg-"]')
    // 8 color tokens × 1 swatch each = 8 li elements with bg-* utility classes.
    expect(tokens.length).toBeGreaterThanOrEqual(8)
  })

  it('exposes a heading associated via aria-labelledby', async () => {
    const wrapper = await mountSuspended(ThemePreview)
    const article = wrapper.find('article')
    const heading = wrapper.find('h2')
    expect(article.attributes('aria-labelledby')).toBe(heading.attributes('id'))
  })
})
