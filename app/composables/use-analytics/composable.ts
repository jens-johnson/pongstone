/* ===========================================================================
 * use-analytics/composable.ts — unified analytics wrapper
 *
 * Fires events to both Vercel Analytics and GA4 with one call. Both backends
 * no-op when not configured (Vercel auto-disables off-Vercel; GA4 disables
 * when NUXT_PUBLIC_GTAG_ID is empty), so this is safe to call anywhere
 * without env-guarding at call sites.
 * ========================================================================= */

import { track as vercelTrack } from '@vercel/analytics'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// Vercel's allowed property value types — kept here so we don't depend on
// the SDK's internal type names.
type AnalyticsValue = string | number | boolean | null
type AnalyticsProps = Record<string, AnalyticsValue>

// ---------------------------------------------------------------------------
// Composable
// ---------------------------------------------------------------------------

/**
 * Unified analytics wrapper — fires to Vercel Analytics + GA4.
 *
 * @example
 * const { track } = useAnalytics()
 * track('signup_clicked', { source: 'hero' })
 */
export function useAnalytics() {
  const { gtag } = useGtag()

  function track(event: string, properties?: AnalyticsProps) {
    // Vercel Analytics — swallow if not initialized (e.g. off-Vercel local dev).
    try {
      vercelTrack(event, properties)
    } catch {
      /* Vercel SDK not initialized — safe to ignore. */
    }

    // GA4 — swallow if nuxt-gtag isn't configured.
    try {
      gtag('event', event, properties)
    } catch {
      /* gtag not initialized — safe to ignore. */
    }
  }

  return { track }
}
