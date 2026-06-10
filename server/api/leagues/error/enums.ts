/* ===========================================================================
 * enums.ts — error codes for the /api/leagues feature module
 *
 * Symmetrical (keys === values) so Object.keys works as a type guard.
 * Scoped to this feature; never shared across modules.
 * ========================================================================= */

// ---------------------------------------------------------------------------
// LeaguesErrorCode
// ---------------------------------------------------------------------------

export enum LeaguesErrorCode {
  NotFound = 'NotFound',
  Forbidden = 'Forbidden',
  SlugConflict = 'SlugConflict',
}
