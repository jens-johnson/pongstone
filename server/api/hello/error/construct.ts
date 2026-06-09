/* ===========================================================================
 * construct.ts — error class for the /api/hello feature module
 *
 * Carries a typed `code` attribute so boundary catches can branch by
 * specific failure without parsing message strings.
 * ========================================================================= */

import type { HelloErrorCode } from './enums'

// ---------------------------------------------------------------------------
// HelloError
// ---------------------------------------------------------------------------

/**
 * Domain error class for the /api/hello feature.
 *
 * @example
 * throw new HelloError(HelloErrorCode.Greeting, 'Empty greeting')
 */
export default class HelloError extends Error {
  readonly code: HelloErrorCode
  override readonly cause?: unknown

  constructor(code: HelloErrorCode, message: string, options?: { cause?: unknown }) {
    super(message)
    this.name = 'HelloError'
    this.code = code
    this.cause = options?.cause
  }
}
