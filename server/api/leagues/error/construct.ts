/* ===========================================================================
 * construct.ts — error class for the /api/leagues feature module
 *
 * Carries a typed `code` so boundary catches can map to HTTP status without
 * parsing message strings (CLAUDE.md §4.9).
 * ========================================================================= */

import type { LeaguesErrorCode } from './enums'

// ---------------------------------------------------------------------------
// LeaguesError
// ---------------------------------------------------------------------------

/**
 * Domain error for the /api/leagues feature.
 *
 * @example
 * throw new LeaguesError(LeaguesErrorCode.Forbidden, 'Not a commissioner')
 */
export default class LeaguesError extends Error {
  readonly code: LeaguesErrorCode
  override readonly cause?: unknown

  constructor(code: LeaguesErrorCode, message: string, options?: { cause?: unknown }) {
    super(message)
    this.name = 'LeaguesError'
    this.code = code
    this.cause = options?.cause
  }
}
