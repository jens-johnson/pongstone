/* ===========================================================================
 * role.ts — example enum→type module
 *
 * Canonical demonstration of the enum→type literal pattern used in this
 * project (see CLAUDE.md §4.6). This file is a living example; replace or
 * delete it once you have real domain types.
 * ========================================================================= */

// ---------------------------------------------------------------------------
// Enum — symmetrical (value === key) so Object.keys works as a type guard
// ---------------------------------------------------------------------------

export enum Role {
  Admin = 'Admin',
  Editor = 'Editor',
  Viewer = 'Viewer',
}

// ---------------------------------------------------------------------------
// Types — extracted from the enum via template literal types
// ---------------------------------------------------------------------------

// 'Admin' | 'Editor' | 'Viewer'
export type TRole = `${Role}`

// ---------------------------------------------------------------------------
// Type guards
// ---------------------------------------------------------------------------

/**
 * Narrows an arbitrary string to a known Role value.
 *
 * @example
 * const input: string = JSON.parse(payload).role
 * if (isRole(input)) {
 *   // input is now TRole here
 * }
 */
export function isRole(value: string): value is TRole {
  return Object.keys(Role).includes(value)
}
