/* ===========================================================================
 * recompute.post.ts — POST /api/leagues/:slug/leaderboard/recompute
 *
 * Commissioner-only: rebuild the league's ratings by replaying every game in
 * order. Backfills games logged before ratings existed and recovers from any
 * skipped best-effort update.
 * ========================================================================= */

import { recomputeLeagueRatings } from '../../../../utils/rating/utils'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireCommissioner } from '../../utils'

export default defineEventHandler(async (event): Promise<{ ok: true }> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  try {
    const league = await loadLeagueBySlug(slug)
    await requireCommissioner(league.id, user.id)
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
