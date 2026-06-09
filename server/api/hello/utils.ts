/* ===========================================================================
 * utils.ts — feature-local helpers for /api/hello
 *
 * Keeping handlers thin (CLAUDE.md §4.14): non-trivial logic lives here so
 * the route file stays a wiring layer.
 * ========================================================================= */

import { HelloError, HelloErrorCode } from './error'
import type { HelloResponse } from './types'

// ---------------------------------------------------------------------------
// Greeting generation
// ---------------------------------------------------------------------------

/**
 * Build the greeting payload returned by GET /api/hello.
 *
 * Throws `HelloError(Greeting)` if the source greeting is empty — surfaces
 * the error pattern even though this happy path can't currently trip it.
 *
 * @example
 * buildGreeting()
 * // → { message: 'Hello from the Nuxt server runtime!', timestamp: '2026-…' }
 */
export function buildGreeting(): HelloResponse {
  const message = 'Hello from the Nuxt server runtime!'

  if (!message) {
    throw new HelloError(HelloErrorCode.Greeting, 'Greeting source is empty')
  }

  return {
    message,
    timestamp: new Date().toISOString(),
  }
}
