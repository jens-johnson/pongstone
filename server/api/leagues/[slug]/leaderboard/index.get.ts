/* ===========================================================================
 * index.get.ts — GET /api/leagues/:slug/leaderboard
 *
 * Per-mode standings (member-gated): entities ranked by Glicko-2 rating, with
 * their clarity grade + record. Opal/Peridot rank players; Sapphire ranks
 * teams (rendered as their "A & B" pairing).
 * ========================================================================= */

import { and, eq, isNotNull } from 'drizzle-orm'

import { players, ratings } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import { teamDisplayName } from '../games/utils'
import type { Leaderboard, LeaderboardRow } from './types'

export default defineEventHandler(async (event): Promise<Leaderboard> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  try {
    const league = await loadLeagueBySlug(slug)
    await requireMembership(league.id, user.id)

    const db = useDb()

    // Player-keyed ratings (Opal/Peridot). innerJoin → individual rows only.
    const playerRows = await db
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
      .innerJoin(players, eq(ratings.playerId, players.id))
      .where(eq(ratings.leagueId, league.id))

    // Team-keyed ratings (Sapphire) — load members for the pairing name.
    const teamRows = await db.query.ratings.findMany({
      where: (r) => and(eq(r.leagueId, league.id), isNotNull(r.teamId)),
      with: { team: { with: { members: { with: { player: true } } } } },
    })

    // Standard competition ranking by rating, descending.
    const rankBy = <T extends { rating: number }>(items: T[]): (T & { rank: number })[] =>
      [...items].sort((a, b) => b.rating - a.rating).map((r, i) => ({ ...r, rank: i + 1 }))

    const players_ = (mode: 'opal' | 'peridot'): LeaderboardRow[] =>
      rankBy(playerRows.filter((r) => r.mode === mode)).map((r) => ({
        rank: r.rank,
        id: r.playerId!,
        displayName: r.displayName,
        rating: Math.round(r.rating),
        grade: r.grade,
        gamesPlayed: r.gamesPlayed,
        wins: r.wins,
      }))

    const sapphire: LeaderboardRow[] = rankBy(teamRows.filter((r) => r.mode === 'sapphire')).map(
      (r) => ({
        rank: r.rank,
        id: r.teamId!,
        displayName:
          r.team?.name ?? teamDisplayName((r.team?.members ?? []).map((m) => m.player.displayName)),
        rating: Math.round(r.rating),
        grade: r.grade,
        gamesPlayed: r.gamesPlayed,
        wins: r.wins,
      }),
    )

    return { opal: players_('opal'), sapphire, peridot: players_('peridot') }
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
