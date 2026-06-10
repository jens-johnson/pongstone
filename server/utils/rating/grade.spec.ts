/* ===========================================================================
 * grade.spec.ts — tests for the clarity-grade ladder
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { clarityGradeFor } from './grade'

describe('clarityGradeFor', () => {
  it('is provisional (null) below the games threshold', () => {
    expect(clarityGradeFor(1960, 2)).toBeNull()
  })

  it('grades the baseline rating as VS', () => {
    expect(clarityGradeFor(1500, 5)).toBe('VS')
  })

  it('maps the top band to Flawless and the bottom to I', () => {
    expect(clarityGradeFor(2000, 5)).toBe('FL')
    expect(clarityGradeFor(1000, 5)).toBe('I')
  })

  it('respects each threshold boundary', () => {
    expect(clarityGradeFor(1749, 5)).toBe('VVS')
    expect(clarityGradeFor(1750, 5)).toBe('IF')
  })
})
