/* ===========================================================================
 * index.get.ts — GET /api/leagues/:slug/games
 *
 * The league's most recent games (member-gated), newest first, with each
 * participant's name + score for the feed.
 * ========================================================================= */

import { eq } from 'drizzle-orm'

import { games } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import type { GameSummary } from './types'

export default defineEventHandler(async (event): Promise<GameSummary[]> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  try {
    const league = await loadLeagueBySlug(slug)
    await requireMembership(league.id, user.id)

    const db = useDb()
    const rows = await db.query.games.findMany({
      where: eq(games.leagueId, league.id),
      orderBy: (g, { desc }) => desc(g.startedAt),
      limit: 20,
      with: { participants: { with: { player: true } } },
    })

    return rows.map((g) => ({
      id: g.id,
      mode: g.mode,
      targetScore: g.targetScore,
      startedAt: g.startedAt.toISOString(),
      participants: [...g.participants]
        .sort((a, b) => a.seat - b.seat)
        .map((p) => ({
          playerId: p.playerId,
          displayName: p.player?.displayName ?? '—',
          seat: p.seat,
          finalScore: p.finalScore,
          placement: p.placement,
          isWinner: p.isWinner,
        })),
    }))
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
