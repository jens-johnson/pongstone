/* ===========================================================================
 * composable.spec.ts — tests for the parallax offset math
 *
 * The composable itself wires browser scroll + reduced-motion; the interesting,
 * deterministic logic is the pure `parallaxOffset` helper, tested here.
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { parallaxOffset } from './composable'

describe('parallaxOffset', () => {
  it('scales scroll position by the layer speed', () => {
    expect(parallaxOffset(200, 0.3, false)).toBe(60)
    expect(parallaxOffset(1000, 0.1, false)).toBe(100)
  })

  it('supports negative speeds (rises faster than content)', () => {
    expect(parallaxOffset(200, -0.5, false)).toBe(-100)
  })

  it('rounds to whole pixels', () => {
    expect(parallaxOffset(333, 0.3, false)).toBe(100)
  })

  it('collapses to 0 under reduced motion', () => {
    expect(parallaxOffset(9999, 0.5, true)).toBe(0)
  })

  it('is 0 at the top of the page', () => {
    expect(parallaxOffset(0, 0.4, false)).toBe(0)
  })
})
