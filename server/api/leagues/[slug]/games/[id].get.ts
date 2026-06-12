/* ===========================================================================
 * [id].get.ts — GET /api/leagues/:slug/games/:id
 *
 * The editable shape of a single game, for the edit form. Manage-gated (same
 * rule as PATCH/DELETE). Returns raw selections — `participants` (player ids +
 * scores) for individual modes, `sides` (player pairs + scores) for Sapphire.
 * ========================================================================= */

import { and, eq } from 'drizzle-orm'

import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import { loadGameForManage } from './manage'
import type { GameEditDetail } from './types'

export default defineEventHandler(async (event): Promise<GameEditDetail> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  const gameId = getRouterParam(event, 'id')
  if (!slug || !gameId)
    throw createError({ statusCode: 400, statusMessage: 'Missing route params' })

  try {
    const league = await loadLeagueBySlug(slug)
    const membership = await requireMembership(league.id, user.id)
    const game = await loadGameForManage({
      leagueId: league.id,
      gameId,
      userId: user.id,
      membership,
    })

    const db = useDb()
    const detail = await db.query.games.findFirst({
      where: (g) => and(eq(g.id, gameId), eq(g.leagueId, league.id)),
      with: { participants: { with: { team: { with: { members: true } } } } },
    })
    if (!detail) throw new LeaguesError(LeaguesErrorCode.NotFound, 'Game not found')

    const seats = [...detail.participants].sort((a, b) => a.seat - b.seat)

    if (game.mode === 'sapphire') {
      return {
        id: game.id,
        mode: game.mode,
        targetScore: game.targetScore,
        participants: [],
        sides: seats.map((p) => ({
          playerIds: (p.team?.members ?? []).map((m) => m.playerId),
          score: p.finalScore ?? 0,
        })),
      }
    }

    return {
      id: game.id,
      mode: game.mode,
      targetScore: game.targetScore,
      participants: seats.map((p) => ({ playerId: p.playerId!, score: p.finalScore ?? 0 })),
      sides: [],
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
