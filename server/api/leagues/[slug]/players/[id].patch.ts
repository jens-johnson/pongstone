/* ===========================================================================
 * [id].patch.ts — PATCH /api/leagues/:slug/players/:id
 *
 * Claim a roster entry for the authenticated user (the User→Player link). Only
 * an unclaimed, non-deleted entry can be claimed, and a user may hold at most
 * one player per league. The conditional UPDATE (userId IS NULL) makes the
 * claim atomic under concurrent attempts.
 * ========================================================================= */

import { and, eq, isNull } from 'drizzle-orm'

import { players } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import type { PlayerDto } from '../../types'
import { loadLeagueBySlug, requireMembership } from '../../utils'

export default defineEventHandler(async (event): Promise<PlayerDto> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  const playerId = getRouterParam(event, 'id')
  if (!slug || !playerId)
    throw createError({ statusCode: 400, statusMessage: 'Missing route params' })

  try {
    const league = await loadLeagueBySlug(slug)
    await requireMembership(league.id, user.id)

    const db = useDb()

    // One claimed player per user per league.
    const [existing] = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.leagueId, league.id), eq(players.userId, user.id)))
      .limit(1)
    if (existing) {
      throw new LeaguesError(LeaguesErrorCode.Forbidden, 'You already have a player in this league')
    }

    // Claim only an unclaimed, non-deleted entry of this league (atomic).
    const [claimed] = await db
      .update(players)
      .set({ userId: user.id, updatedAt: new Date() })
      .where(
        and(
          eq(players.id, playerId),
          eq(players.leagueId, league.id),
          isNull(players.userId),
          isNull(players.deletedAt),
        ),
      )
      .returning()
    if (!claimed) {
      throw new LeaguesError(LeaguesErrorCode.NotFound, 'That roster entry is unavailable to claim')
    }

    return {
      id: claimed.id,
      displayName: claimed.displayName,
      userId: claimed.userId,
      claimed: claimed.userId !== null,
      createdAt: claimed.createdAt.toISOString(),
    }
  } catch (err) {
    if (err instanceof LeaguesError) {
      throw createError({
        statusCode: err.code === LeaguesErrorCode.NotFound ? 404 : 403,
        statusMessage: err.message,
      })
    }
    throw err
  }
})
