/* ===========================================================================
 * use-scroll-reveal/composable.ts — reveal an element when it scrolls into view
 *
 * Returns a template ref to attach + a `visible` flag that flips true the first
 * time the element enters the viewport (one-shot). Bind `visible` to a CSS
 * transition for fade/slide-in reveals. SSR-safe, and reveals immediately when
 * reduced motion is requested or IntersectionObserver is unavailable.
 * ========================================================================= */

import { useReducedMotion } from '~/composables/use-reduced-motion'

// ---------------------------------------------------------------------------
// Composable
// ---------------------------------------------------------------------------

/**
 * @example
 * const { target, visible } = useScrollReveal()
 * // <section ref="target" :class="visible ? 'opacity-100' : 'opacity-0'">
 */
export function useScrollReveal(options: { threshold?: number; rootMargin?: string } = {}) {
  const target = ref<HTMLElement | null>(null)
  const visible = ref(false)
  const reduced = useReducedMotion()

  if (import.meta.client) {
    // Reduced motion or no observer support → show without gating on scroll.
    if (reduced.value || typeof IntersectionObserver === 'undefined') {
      visible.value = true
    } else {
      // Wire the observer once the ref is bound to an element (post-render).
      const stop = watch(
        target,
        (el, _prev, onCleanup) => {
          if (!el) return
          const observer = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue
                visible.value = true
                observer.unobserve(entry.target)
              }
            },
            { threshold: options.threshold ?? 0.15, rootMargin: options.rootMargin ?? '0px' },
          )
          observer.observe(el)
          onCleanup(() => observer.disconnect())
        },
        { immediate: true, flush: 'post' },
      )
      onScopeDispose(stop)
    }
  }

  return { target, visible: readonly(visible) }
}
