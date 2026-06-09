/* ===========================================================================
 * index.get.ts — GET /api/hello
 *
 * Demo server route. Exercises Nitro routing for the Playwright suite and
 * gives us something concrete to test. The actual greeting logic lives in
 * ./utils.ts; this file is the thin wiring layer per CLAUDE.md §4.14.
 * ========================================================================= */

import { HelloError, HelloErrorCode } from './error'
import { buildGreeting } from './utils'

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export default defineEventHandler(() => {
  try {
    return buildGreeting()
  } catch (err) {
    // Boundary catch — translate domain errors to HTTP responses.
    if (err instanceof HelloError && err.code === HelloErrorCode.Greeting) {
      throw createError({ statusCode: 500, statusMessage: err.message })
    }
    throw err
  }
})
