/* ===========================================================================
 * index.post.ts — POST /api/leagues/:slug/games
 *
 * Register a retroactive game (Opal/Peridot). Any league member may log one.
 * Game + participants are inserted atomically; the dedup EXCLUDE constraint
 * rejects a same-player-set + mode within 5 minutes (surfaced as 409).
 * ========================================================================= */

import { randomUUID } from 'node:crypto'

import { and, eq, inArray, isNull } from 'drizzle-orm'

import { gameParticipants, games, players } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { updateRatingsForGame } from '../../../../utils/rating/utils'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { loadLeagueBySlug, requireMembership } from '../../utils'
import { createGameSchema } from './types'
import type { GameSummary } from './types'
import { buildDedupeKey, computeStandings, isExclusionViolation } from './utils'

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

    const db = useDb()
    const { mode, targetScore, participants } = parsed.data
    const playerIds = participants.map((p) => p.playerId)

    // Every participant must be a live roster entry of THIS league.
    const roster = await db
      .select({ id: players.id, displayName: players.displayName })
      .from(players)
      .where(
        and(
          eq(players.leagueId, league.id),
          inArray(players.id, playerIds),
          isNull(players.deletedAt),
        ),
      )
    if (roster.length !== playerIds.length) {
      throw new LeaguesError(
        LeaguesErrorCode.NotFound,
        'One or more players are not on this league roster',
      )
    }
    const nameById = new Map(roster.map((r) => [r.id, r.displayName]))

    const standings = computeStandings(participants.map((p) => p.score))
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
        dedupeKey: buildDedupeKey(mode, playerIds),
        startedAt,
        createdBy: user.id,
      }),
      ...participants.map((p, i) =>
        db.insert(gameParticipants).values({
          gameId,
          playerId: p.playerId,
          seat: i,
          finalScore: p.score,
          placement: standings[i]!.placement,
          isWinner: standings[i]!.isWinner,
        }),
      ),
    ])

    // Update Glicko-2 ratings — best-effort; the game is already logged.
    try {
      await updateRatingsForGame({
        leagueId: league.id,
        mode,
        participants: participants.map((p, i) => ({
          playerId: p.playerId,
          placement: standings[i]!.placement,
        })),
      })
    } catch (ratingErr) {
      console.error('[games] rating update failed (game still logged):', ratingErr)
    }

    return {
      id: gameId,
      mode,
      targetScore,
      startedAt: startedAt.toISOString(),
      participants: participants.map((p, i) => ({
        playerId: p.playerId,
        displayName: nameById.get(p.playerId) ?? '',
        seat: i,
        finalScore: p.score,
        placement: standings[i]!.placement,
        isWinner: standings[i]!.isWinner,
      })),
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
