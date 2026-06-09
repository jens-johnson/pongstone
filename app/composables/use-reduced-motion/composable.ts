/* ===========================================================================
 * use-reduced-motion/composable.ts — reactive prefers-reduced-motion check
 *
 * Returns a readonly ref that is `true` when the user has requested reduced
 * motion via OS-level settings. Use it to gate animations and transitions.
 * SSR-safe: returns `false` on the server and updates after hydration.
 * ========================================================================= */

// ---------------------------------------------------------------------------
// Composable
// ---------------------------------------------------------------------------

/**
 * Reactive `prefers-reduced-motion` check.
 *
 * @example
 * const reduceMotion = useReducedMotion()
 * const transition = computed(() => reduceMotion.value ? 'none' : 'all 200ms')
 */
export function useReducedMotion() {
  const reduced = ref(false)

  // Browser-only — server-side rendering returns the default (false).
  if (import.meta.client) {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    reduced.value = media.matches

    // Keep the ref in sync with OS-level preference changes.
    function onChange(e: MediaQueryListEvent) {
      reduced.value = e.matches
    }
    media.addEventListener('change', onChange)

    // Tear down the listener when the consuming scope disposes.
    onScopeDispose(() => media.removeEventListener('change', onChange))
  }

  return readonly(reduced)
}
