/* ===========================================================================
 * [id].delete.ts — DELETE /api/leagues/:slug/games/:id
 *
 * Remove a logged game (commissioner or the member who logged it). Participants
 * cascade with the row; ratings are then recomputed from the remaining games,
 * since every rating downstream of this game is now stale.
 * ========================================================================= */

import { and, eq } from 'drizzle-orm'

import { games } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { recomputeLeagueRatings } from '../../../../utils/rating/utils'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import { loadGameForManage } from './manage'

export default defineEventHandler(async (event): Promise<{ ok: true }> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  const gameId = getRouterParam(event, 'id')
  if (!slug || !gameId)
    throw createError({ statusCode: 400, statusMessage: 'Missing route params' })

  try {
    const league = await loadLeagueBySlug(slug)
    const membership = await requireMembership(league.id, user.id)
    await loadGameForManage({ leagueId: league.id, gameId, userId: user.id, membership })

    const db = useDb()
    // Participants cascade (FK onDelete: cascade).
    await db.delete(games).where(and(eq(games.id, gameId), eq(games.leagueId, league.id)))

    // Ratings depend on the full game history — rebuild from what remains.
    await recomputeLeagueRatings(league.id)

    return { ok: true }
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
