/* ===========================================================================
 * types.spec.ts — validation tests for createGameSchema (incl. Sapphire)
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { createGameSchema } from './types'

// Stable uuids for the fixtures below.
const A = '11111111-1111-1111-1111-111111111111'
const B = '22222222-2222-2222-2222-222222222222'
const C = '33333333-3333-3333-3333-333333333333'
const D = '44444444-4444-4444-4444-444444444444'

describe('createGameSchema', () => {
  it('accepts a valid Opal game (two players)', () => {
    const r = createGameSchema.safeParse({
      mode: 'opal',
      participants: [
        { playerId: A, score: 11 },
        { playerId: B, score: 7 },
      ],
    })
    expect(r.success).toBe(true)
  })

  it('rejects an Opal game with the wrong player count', () => {
    const r = createGameSchema.safeParse({
      mode: 'opal',
      participants: [
        { playerId: A, score: 11 },
        { playerId: B, score: 7 },
        { playerId: C, score: 5 },
      ],
    })
    expect(r.success).toBe(false)
  })

  it('accepts a valid Sapphire game (two pairs)', () => {
    const r = createGameSchema.safeParse({
      mode: 'sapphire',
      sides: [
        { playerIds: [A, B], score: 11 },
        { playerIds: [C, D], score: 9 },
      ],
    })
    expect(r.success).toBe(true)
  })

  it('rejects Sapphire when a player appears on both sides', () => {
    const r = createGameSchema.safeParse({
      mode: 'sapphire',
      sides: [
        { playerIds: [A, B], score: 11 },
        { playerIds: [A, C], score: 9 },
      ],
    })
    expect(r.success).toBe(false)
  })

  it('rejects Sapphire sent with individual participants instead of sides', () => {
    const r = createGameSchema.safeParse({
      mode: 'sapphire',
      participants: [
        { playerId: A, score: 11 },
        { playerId: B, score: 9 },
      ],
    })
    expect(r.success).toBe(false)
  })

  it('defaults the target score to 11', () => {
    const r = createGameSchema.safeParse({
      mode: 'opal',
      participants: [
        { playerId: A, score: 11 },
        { playerId: B, score: 7 },
      ],
    })
    expect(r.success && r.data.targetScore).toBe(11)
  })
})
