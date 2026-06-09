/* ===========================================================================
 * role.spec.ts — tests for the example Role type module
 *
 * Verifies the canonical enum→type pattern works end-to-end: symmetrical
 * enum values, template-literal type extraction, Object.keys type guard.
 * ========================================================================= */

// @vitest-environment node

import { describe, expect, it } from 'vitest'

import { isRole, Role } from './role'

describe('Role enum', () => {
  it('has symmetrical key/value pairs', () => {
    // The whole pattern depends on this; assert explicitly so a future edit
    // that breaks symmetry fails CI loudly.
    for (const key of Object.keys(Role)) {
      expect(Role[key as keyof typeof Role]).toBe(key)
    }
  })
})

describe('isRole', () => {
  it('returns true for known role strings', () => {
    expect(isRole('Admin')).toBe(true)
    expect(isRole('Editor')).toBe(true)
    expect(isRole('Viewer')).toBe(true)
  })

  it('returns false for unknown strings', () => {
    expect(isRole('admin')).toBe(false) // case-sensitive
    expect(isRole('SuperAdmin')).toBe(false)
    expect(isRole('')).toBe(false)
  })

  it('narrows the input type', () => {
    const input: string = 'Admin'
    if (isRole(input)) {
      // If this compiles, narrowing works. The runtime check is the prior `it`.
      const role: `${Role}` = input
      expect(role).toBe('Admin')
    }
  })
})
