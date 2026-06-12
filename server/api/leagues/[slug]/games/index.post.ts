/* ===========================================================================
 * index.post.ts — POST /api/leagues/:slug/games
 *
 * Register a retroactive game (Opal/Sapphire/Peridot). Any league member may
 * log one. Game + participants are inserted atomically; the dedup EXCLUDE
 * constraint rejects a same-entity-set + mode within 5 minutes (surfaced 409).
 * ========================================================================= */

import { randomUUID } from 'node:crypto'

import { gameParticipants, games } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { updateRatingsForGame } from '../../../../utils/rating/utils'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import { playerIdsForPayload, prepareGame } from './register'
import { loadRosterNames } from './roster'
import { createGameSchema } from './types'
import type { GameSummary } from './types'
import { isExclusionViolation } from './utils'

export default defineEventHandler(async (event): Promise<GameSummary> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  const parsed = createGameSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Invalid payload',
    })
  }

  try {
    const league = await loadLeagueBySlug(slug)
    await requireMembership(league.id, user.id)

    const payload = parsed.data
    const { mode, targetScore } = payload

    // Validate the roster, then resolve the payload into rows (teams included).
    const nameById = await loadRosterNames(league.id, playerIdsForPayload(payload))
    const prepared = await prepareGame({ leagueId: league.id, payload, nameById })

    const db = useDb()
    const gameId = randomUUID()
    const startedAt = new Date()

    // Game + participants together; dedup constraint guards double-logging.
    await db.batch([
      db.insert(games).values({
        id: gameId,
        leagueId: league.id,
        mode,
        status: 'completed',
        capture: 'retroactive',
        targetScore,
        dedupeKey: prepared.dedupeKey,
        startedAt,
        createdBy: user.id,
      }),
      ...prepared.participantRows.map((r) => db.insert(gameParticipants).values({ gameId, ...r })),
    ])

    // Update Glicko-2 ratings — best-effort; the game is already logged.
    try {
      await updateRatingsForGame({
        leagueId: league.id,
        mode,
        participants: prepared.ratingParticipants,
      })
    } catch (ratingErr) {
      console.error('[games] rating update failed (game still logged):', ratingErr)
    }

    return {
      id: gameId,
      mode,
      targetScore,
      startedAt: startedAt.toISOString(),
      canManage: true,
      participants: prepared.summaryParticipants,
    }
  } catch (err) {
    if (isExclusionViolation(err)) {
      throw createError({
        statusCode: 409,
        statusMessage:
          'A game with these players was just logged — check recent games or try again in a few minutes.',
      })
    }
    if (err instanceof LeaguesError) {
      throw createError({
        statusCode: err.code === LeaguesErrorCode.NotFound ? 404 : 403,
        statusMessage: err.message,
      })
    }
    throw err
  }
})
