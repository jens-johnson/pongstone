/* ===========================================================================
 * use-parallax/composable.ts — scroll-driven parallax offsets
 *
 * Tracks window scroll (rAF-throttled) and turns it into per-layer translate
 * offsets so decorative layers can drift at different speeds. SSR-safe (no
 * tracking on the server) and reduced-motion aware (offsets collapse to 0).
 * ========================================================================= */

import { useReducedMotion } from '~/composables/use-reduced-motion'

// ---------------------------------------------------------------------------
// Pure helper
// ---------------------------------------------------------------------------

/**
 * Parallax translate, in px, for a layer moving at `speed` relative to scroll.
 * Positive drifts down with the scroll (slower foreground), negative rises
 * faster than content. Always 0 when reduced motion is requested.
 *
 * @example
 * parallaxOffset(200, 0.3, false)  // 60
 * parallaxOffset(200, 0.3, true)   // 0  (reduced motion)
 */
export function parallaxOffset(scrollY: number, speed: number, reduced: boolean): number {
  return reduced ? 0 : Math.round(scrollY * speed)
}

// ---------------------------------------------------------------------------
// Composable
// ---------------------------------------------------------------------------

/**
 * Reactive scroll position + an `offset(speed)` helper for parallax layers.
 * Bind it as `:style="{ transform: \`translateY(${offset(0.3)}px)\` }"`.
 */
export function useParallax() {
  const reduced = useReducedMotion()
  const scrollY = ref(0)

  // Browser-only; under reduced motion we never attach the listener so offsets
  // stay pinned at 0.
  if (import.meta.client) {
    let frame = 0
    const update = () => {
      scrollY.value = window.scrollY
      frame = 0
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    if (!reduced.value) {
      window.addEventListener('scroll', onScroll, { passive: true })
      scrollY.value = window.scrollY
    }

    onScopeDispose(() => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    })
  }

  function offset(speed: number): number {
    return parallaxOffset(scrollY.value, speed, reduced.value)
  }

  return { scrollY: readonly(scrollY), offset }
}
