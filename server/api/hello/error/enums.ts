/* ===========================================================================
 * enums.ts — error codes for the /api/hello feature module
 *
 * Symmetrical (keys === values) so Object.keys works as a type guard.
 * Scoped to this feature; never shared across modules.
 * ========================================================================= */

// ---------------------------------------------------------------------------
// HelloErrorCode
// ---------------------------------------------------------------------------

export enum HelloErrorCode {
  Greeting = 'Greeting',
  Internal = 'Internal',
}
