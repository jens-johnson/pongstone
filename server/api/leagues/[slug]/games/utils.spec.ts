/* ===========================================================================
 * utils.spec.ts — tests for the pure game-registration helpers
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { buildDedupeKey, computeStandings, teamDisplayName } from './utils'

describe('computeStandings', () => {
  it('ranks a 1v1 by score', () => {
    expect(computeStandings([11, 7])).toEqual([
      { placement: 1, isWinner: true },
      { placement: 2, isWinner: false },
    ])
  })

  it('ranks a 3-way and marks only the top score the winner', () => {
    expect(computeStandings([11, 5, 9])).toEqual([
      { placement: 1, isWinner: true },
      { placement: 3, isWinner: false },
      { placement: 2, isWinner: false },
    ])
  })

  it('lets tied top scores share placement 1 as co-winners', () => {
    expect(computeStandings([11, 11, 4])).toEqual([
      { placement: 1, isWinner: true },
      { placement: 1, isWinner: true },
      { placement: 3, isWinner: false },
    ])
  })
})

describe('buildDedupeKey', () => {
  it('is order-independent for the same player set + mode', () => {
    expect(buildDedupeKey('opal', ['b', 'a'])).toBe(buildDedupeKey('opal', ['a', 'b']))
  })

  it('differs by mode', () => {
    expect(buildDedupeKey('opal', ['a', 'b'])).not.toBe(buildDedupeKey('peridot', ['a', 'b']))
  })

  it('keys Sapphire by its (order-independent) team ids', () => {
    expect(buildDedupeKey('sapphire', ['t2', 't1'])).toBe(buildDedupeKey('sapphire', ['t1', 't2']))
  })
})

describe('teamDisplayName', () => {
  it('joins two member names with an ampersand', () => {
    expect(teamDisplayName(['Alice', 'Bob'])).toBe('Alice & Bob')
  })

  it('drops empty names and falls back to an em dash', () => {
    expect(teamDisplayName(['Alice', ''])).toBe('Alice')
    expect(teamDisplayName(['', ''])).toBe('—')
  })
})
