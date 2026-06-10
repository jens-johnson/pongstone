/* ===========================================================================
 * index.get.ts — GET /api/leagues/:slug/leaderboard
 *
 * Per-mode standings (member-gated): players ranked by Glicko-2 rating, with
 * their clarity grade + record.
 * ========================================================================= */

import { eq } from 'drizzle-orm'

import { players, ratings } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import type { Leaderboard, LeaderboardRow } from './types'

export default defineEventHandler(async (event): Promise<Leaderboard> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  try {
    const league = await loadLeagueBySlug(slug)
    await requireMembership(league.id, user.id)

    const db = useDb()
    const rows = await db
      .select({
        mode: ratings.mode,
        playerId: ratings.playerId,
        rating: ratings.rating,
        grade: ratings.grade,
        gamesPlayed: ratings.gamesPlayed,
        wins: ratings.wins,
        displayName: players.displayName,
      })
      .from(ratings)
      // innerJoin on playerId → only individual-player ratings (no team rows).
      .innerJoin(players, eq(ratings.playerId, players.id))
      .where(eq(ratings.leagueId, league.id))

    const build = (mode: 'opal' | 'peridot'): LeaderboardRow[] =>
      rows
        .filter((r) => r.mode === mode)
        .sort((a, b) => b.rating - a.rating)
        .map((r, i) => ({
          rank: i + 1,
          playerId: r.playerId!,
          displayName: r.displayName,
          rating: Math.round(r.rating),
          grade: r.grade,
          gamesPlayed: r.gamesPlayed,
          wins: r.wins,
        }))

    return { opal: build('opal'), peridot: build('peridot') }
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
