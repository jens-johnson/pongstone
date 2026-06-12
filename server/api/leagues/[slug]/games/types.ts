/* ===========================================================================
 * types.ts — payload schema + DTOs for league game registration
 *
 * Retroactive registration of all three modes: Opal (1v1) and Peridot (1v1v1)
 * send `participants` (individual players); Sapphire (2v2) sends `sides` (two
 * player pairs). Live capture (rally log) still comes later.
 * ========================================================================= */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// Request payload (zod-validated)
// ---------------------------------------------------------------------------

/** Player count required per individual-player mode. */
export const MODE_PARTICIPANTS = { opal: 2, peridot: 3 } as const

const scoreSchema = z.number().int().min(0).max(99)

/** One individual participant (Opal/Peridot). */
const individualParticipantSchema = z.object({
  playerId: z.string().uuid(),
  score: scoreSchema,
})

/** One Sapphire side: a pair of players + their shared score. */
const sapphireSideSchema = z.object({
  playerIds: z.array(z.string().uuid()).length(2),
  score: scoreSchema,
})

/**
 * Body for POST/PATCH /api/leagues/:slug/games[/:id]. `participants` carries
 * the individual modes; `sides` carries Sapphire. `superRefine` enforces the
 * right field is present for the mode and that no player appears twice.
 */
export const createGameSchema = z
  .object({
    mode: z.enum(['opal', 'sapphire', 'peridot']),
    targetScore: z.union([z.literal(11), z.literal(21)]).default(11),
    participants: z.array(individualParticipantSchema).min(2).max(3).optional(),
    sides: z.array(sapphireSideSchema).length(2).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.mode === 'sapphire') {
      // Sapphire wants exactly two sides and four distinct players.
      if (!val.sides) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Sapphire needs two teams of two',
          path: ['sides'],
        })
        return
      }
      const ids = val.sides.flatMap((s) => s.playerIds)
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'A player can only appear once',
          path: ['sides'],
        })
      }
      return
    }

    // Individual modes: participant count must match the mode, no repeats.
    const expected = MODE_PARTICIPANTS[val.mode]
    if (!val.participants || val.participants.length !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${val.mode} needs exactly ${expected} players`,
        path: ['participants'],
      })
      return
    }
    const ids = val.participants.map((p) => p.playerId)
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A player can only appear once',
        path: ['participants'],
      })
    }
  })

export type CreateGamePayload = z.infer<typeof createGameSchema>

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

export type GameModeValue = 'opal' | 'sapphire' | 'peridot'

export interface GameParticipantDto {
  /** Set for individual modes; null for Sapphire teams. */
  playerId: string | null
  /** Set for Sapphire; null for individual modes. */
  teamId: string | null
  /** Player name, or the team's "A & B" pairing for Sapphire. */
  displayName: string
  seat: number
  finalScore: number | null
  placement: number | null
  isWinner: boolean
}

export interface GameSummary {
  id: string
  mode: GameModeValue
  targetScore: number
  startedAt: string
  participants: GameParticipantDto[]
  /** True when the current caller may edit/delete this game. */
  canManage: boolean
}

/**
 * A game's editable shape, returned by GET /:id for the edit form. Carries the
 * raw selections (player ids + scores) rather than display rows — `participants`
 * for individual modes, `sides` for Sapphire.
 */
export interface GameEditDetail {
  id: string
  mode: GameModeValue
  targetScore: number
  participants: { playerId: string; score: number }[]
  sides: { playerIds: string[]; score: number }[]
}
