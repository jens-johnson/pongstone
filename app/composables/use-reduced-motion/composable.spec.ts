/* ===========================================================================
 * use-reduced-motion.spec.ts — tests for the prefers-reduced-motion composable
 *
 * Default vitest environment (happy-dom) gives us a stubbable matchMedia
 * for these tests; no Nuxt runtime needed.
 * ========================================================================= */

import { afterEach, describe, expect, it, vi } from 'vitest'

import { useReducedMotion } from './composable'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Stub matchMedia with a given `matches` value and capture listeners so tests
// can trigger change events.
function stubMatchMedia(matches: boolean) {
  const listeners = new Set<(e: { matches: boolean }) => void>()
  const mql = {
    matches,
    addEventListener: vi.fn((_: string, cb: (e: { matches: boolean }) => void) =>
      listeners.add(cb),
    ),
    removeEventListener: vi.fn((_: string, cb: (e: { matches: boolean }) => void) =>
      listeners.delete(cb),
    ),
  }
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(mql))
  return {
    triggerChange: (next: boolean) => listeners.forEach((cb) => cb({ matches: next })),
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useReducedMotion', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns false when the user has not requested reduced motion', () => {
    stubMatchMedia(false)
    const reduced = useReducedMotion()
    expect(reduced.value).toBe(false)
  })

  it('returns true when the user has requested reduced motion', () => {
    stubMatchMedia(true)
    const reduced = useReducedMotion()
    expect(reduced.value).toBe(true)
  })

  it('reacts to changes in the media query', () => {
    const { triggerChange } = stubMatchMedia(false)
    const reduced = useReducedMotion()
    expect(reduced.value).toBe(false)
    triggerChange(true)
    expect(reduced.value).toBe(true)
    triggerChange(false)
    expect(reduced.value).toBe(false)
  })
})
