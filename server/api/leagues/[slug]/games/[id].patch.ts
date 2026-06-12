/* ===========================================================================
 * [id].patch.ts — PATCH /api/leagues/:slug/games/:id
 *
 * Edit a logged game's scores and/or participants (commissioner or the member
 * who logged it). The game keeps its id + startedAt; its participants are
 * replaced and ratings recomputed from the full history. Mode is fixed — to
 * change it, delete and re-register. Same dedup window applies (→ 409).
 * ========================================================================= */

import { eq } from 'drizzle-orm'

import { gameParticipants, games } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { recomputeLeagueRatings } from '../../../../utils/rating/utils'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import { loadGameForManage } from './manage'
import { playerIdsForPayload, prepareGame } from './register'
import { loadRosterNames } from './roster'
import { createGameSchema } from './types'
import type { GameSummary } from './types'
import { isExclusionViolation } from './utils'

export default defineEventHandler(async (event): Promise<GameSummary> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  const gameId = getRouterParam(event, 'id')
  if (!slug || !gameId)
    throw createError({ statusCode: 400, statusMessage: 'Missing route params' })

  const parsed = createGameSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Invalid payload',
    })
  }

  try {
    const league = await loadLeagueBySlug(slug)
    const membership = await requireMembership(league.id, user.id)
    const existing = await loadGameForManage({
      leagueId: league.id,
      gameId,
      userId: user.id,
      membership,
    })

    const payload = parsed.data
    // Mode is immutable — switching arity is a delete-and-re-register.
    if (payload.mode !== existing.mode) {
      throw createError({
        statusCode: 400,
        statusMessage: "A game's mode can't be changed — delete it and register a new one instead.",
      })
    }

    const nameById = await loadRosterNames(league.id, playerIdsForPayload(payload))
    const prepared = await prepareGame({ leagueId: league.id, payload, nameById })

    const db = useDb()
    // Replace participants + refresh the dedupe key; keep id + startedAt.
    await db.batch([
      db.delete(gameParticipants).where(eq(gameParticipants.gameId, gameId)),
      db
        .update(games)
        .set({
          targetScore: payload.targetScore,
          dedupeKey: prepared.dedupeKey,
          updatedAt: new Date(),
        })
        .where(eq(games.id, gameId)),
      ...prepared.participantRows.map((r) => db.insert(gameParticipants).values({ gameId, ...r })),
    ])

    // Editing a past game shifts everything downstream — rebuild ratings.
    await recomputeLeagueRatings(league.id)

    return {
      id: gameId,
      mode: payload.mode,
      targetScore: payload.targetScore,
      startedAt: existing.startedAt.toISOString(),
      canManage: true,
      participants: prepared.summaryParticipants,
    }
  } catch (err) {
    if (isExclusionViolation(err)) {
      throw createError({
        statusCode: 409,
        statusMessage:
          'Another game with these players sits within the same 5-minute window — adjust it instead.',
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
