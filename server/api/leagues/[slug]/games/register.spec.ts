/* ===========================================================================
 * register.spec.ts — tests for the pure payload helpers in register.ts
 *
 * (prepareGame does DB I/O via resolveTeam, so it's exercised by integration,
 * not here; playerIdsForPayload is pure and worth pinning down.)
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { playerIdsForPayload } from './register'
import type { CreateGamePayload } from './types'

describe('playerIdsForPayload', () => {
  it('lists the participant ids for individual modes', () => {
    const payload: CreateGamePayload = {
      mode: 'peridot',
      targetScore: 11,
      participants: [
        { playerId: 'a', score: 11 },
        { playerId: 'b', score: 9 },
        { playerId: 'c', score: 7 },
      ],
    }
    expect(playerIdsForPayload(payload)).toEqual(['a', 'b', 'c'])
  })

  it('flattens both sides for Sapphire', () => {
    const payload: CreateGamePayload = {
      mode: 'sapphire',
      targetScore: 21,
      sides: [
        { playerIds: ['a', 'b'], score: 21 },
        { playerIds: ['c', 'd'], score: 18 },
      ],
    }
    expect(playerIdsForPayload(payload)).toEqual(['a', 'b', 'c', 'd'])
  })
})
