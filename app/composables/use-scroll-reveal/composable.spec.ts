/* ===========================================================================
 * composable.spec.ts — tests for the scroll-reveal composable
 *
 * Stubs matchMedia (reduced-motion) + IntersectionObserver, mirroring the
 * use-reduced-motion spec's approach to browser-API composables.
 * ========================================================================= */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { useScrollReveal } from './composable'

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  )
}

describe('useScrollReveal', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('reveals immediately under reduced motion', () => {
    stubMatchMedia(true)
    const { visible } = useScrollReveal()
    expect(visible.value).toBe(true)
  })

  it('stays hidden until the target enters the viewport, then reveals once', async () => {
    stubMatchMedia(false)

    const observe = vi.fn()
    const unobserve = vi.fn()
    let fire: (() => void) | undefined
    class MockObserver {
      private cb: (entries: { isIntersecting: boolean; target: Element }[]) => void
      constructor(cb: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
        this.cb = cb
      }
      observe(el: Element) {
        observe(el)
        fire = () => this.cb([{ isIntersecting: true, target: el }])
      }
      unobserve(el: Element) {
        unobserve(el)
      }
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', MockObserver)

    const { target, visible } = useScrollReveal()
    expect(visible.value).toBe(false)

    target.value = document.createElement('div')
    await nextTick()
    expect(observe).toHaveBeenCalledOnce()

    fire?.()
    expect(visible.value).toBe(true)
    expect(unobserve).toHaveBeenCalledOnce()
  })
})
