/* ===========================================================================
 * types.ts — payload schema + DTOs for league game registration
 *
 * MVP covers retroactive registration of Opal (1v1) and Peridot (1v1v1) —
 * both individual-player modes. Sapphire (2v2 teams) + live capture come
 * later, so the create schema deliberately rejects them.
 * ========================================================================= */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// Request payload (zod-validated)
// ---------------------------------------------------------------------------

/** Participant count required per supported mode. */
export const MODE_PARTICIPANTS = { opal: 2, peridot: 3 } as const

/** Body for POST /api/leagues/:slug/games. */
export const createGameSchema = z
  .object({
    mode: z.enum(['opal', 'peridot']),
    targetScore: z.union([z.literal(11), z.literal(21)]).default(11),
    participants: z
      .array(z.object({ playerId: z.string().uuid(), score: z.number().int().min(0).max(99) }))
      .min(2)
      .max(3),
  })
  .superRefine((val, ctx) => {
    // Participant count must match the mode.
    const expected = MODE_PARTICIPANTS[val.mode]
    if (val.participants.length !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${val.mode} needs exactly ${expected} players`,
        path: ['participants'],
      })
    }
    // No player listed twice.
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
  playerId: string | null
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
}
