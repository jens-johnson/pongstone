/* ===========================================================================
 * utils.ts — apply a finished game to its participants' Glicko-2 ratings
 *
 * One rating period per player; every other participant is an opponent, scored
 * by relative placement (handles Peridot's 1v1v1 as two opponents). All updates
 * read the PRE-game snapshot, then persist. Rating rows are created on a
 * player's first game. Best-effort: the caller logs the game first, so a failed
 * rating update never loses the game (recompute can rebuild from games later).
 * ========================================================================= */

import { and, eq, inArray } from 'drizzle-orm'

import { games, ratings } from '../../database/schema'
import { useDb } from '../db'
import { rate } from './glicko'
import { clarityGradeFor } from './grade'

export interface GameParticipantResult {
  playerId: string
  /** 1-based placement (1 = winner). */
  placement: number
}

export async function updateRatingsForGame(opts: {
  leagueId: string
  mode: 'opal' | 'peridot'
  participants: GameParticipantResult[]
}): Promise<void> {
  const { leagueId, mode, participants } = opts
  const db = useDb()
  const playerIds = participants.map((p) => p.playerId)

  // Pre-game snapshot; defaults (1500 / 350 / 0.06) for a player's first game.
  const existing = await db
    .select()
    .from(ratings)
    .where(
      and(
        eq(ratings.leagueId, leagueId),
        eq(ratings.mode, mode),
        inArray(ratings.playerId, playerIds),
      ),
    )
  const byPlayer = new Map(existing.map((r) => [r.playerId, r]))

  const snapshot = new Map(
    participants.map((p) => {
      const r = byPlayer.get(p.playerId)
      return [
        p.playerId,
        {
          rowId: r?.id ?? null,
          rating: r?.rating ?? 1500,
          rd: r?.ratingDeviation ?? 350,
          vol: r?.volatility ?? 0.06,
          gamesPlayed: r?.gamesPlayed ?? 0,
          wins: r?.wins ?? 0,
          peak: r?.peakRating ?? null,
        },
      ]
    }),
  )

  // Compute every player's new rating from the shared snapshot.
  const writes = participants.map((p) => {
    const me = snapshot.get(p.playerId)!
    const results = participants
      .filter((o) => o.playerId !== p.playerId)
      .map((o) => {
        const opp = snapshot.get(o.playerId)!
        const score = p.placement < o.placement ? 1 : p.placement > o.placement ? 0 : 0.5
        return { opponentRating: opp.rating, opponentRd: opp.rd, score }
      })
    const next = rate({ rating: me.rating, rd: me.rd, vol: me.vol }, results)
    const gamesPlayed = me.gamesPlayed + 1
    return {
      rowId: me.rowId,
      playerId: p.playerId,
      next,
      gamesPlayed,
      wins: me.wins + (p.placement === 1 ? 1 : 0),
      peakRating: Math.max(me.peak ?? next.rating, next.rating),
      grade: clarityGradeFor(next.rating, gamesPlayed),
    }
  })

  // Persist (sequential — at most 3 small writes per game).
  for (const w of writes) {
    if (w.rowId) {
      await db
        .update(ratings)
        .set({
          rating: w.next.rating,
          ratingDeviation: w.next.rd,
          volatility: w.next.vol,
          gamesPlayed: w.gamesPlayed,
          wins: w.wins,
          peakRating: w.peakRating,
          grade: w.grade,
          updatedAt: new Date(),
        })
        .where(eq(ratings.id, w.rowId))
    } else {
      await db.insert(ratings).values({
        leagueId,
        playerId: w.playerId,
        mode,
        rating: w.next.rating,
        ratingDeviation: w.next.rd,
        volatility: w.next.vol,
        gamesPlayed: w.gamesPlayed,
        wins: w.wins,
        peakRating: w.peakRating,
        grade: w.grade,
      })
    }
  }
}

/**
 * Rebuild a league's ratings from scratch by replaying every completed game in
 * chronological order. The source of truth is the games themselves, so this
 * also backfills games logged before ratings existed and recovers from any
 * skipped best-effort update. Individual-player modes only for now.
 */
export async function recomputeLeagueRatings(leagueId: string): Promise<void> {
  const db = useDb()

  // Start clean, then replay oldest-first so each update sees prior results.
  await db.delete(ratings).where(eq(ratings.leagueId, leagueId))

  const played = await db.query.games.findMany({
    where: and(eq(games.leagueId, leagueId), eq(games.status, 'completed')),
    orderBy: (g, { asc }) => asc(g.startedAt),
    with: { participants: true },
  })

  for (const game of played) {
    if (game.mode !== 'opal' && game.mode !== 'peridot') continue
    const parts = game.participants.filter((p) => p.playerId !== null && p.placement !== null)
    if (parts.length < 2) continue
    await updateRatingsForGame({
      leagueId,
      mode: game.mode,
      participants: parts.map((p) => ({ playerId: p.playerId!, placement: p.placement! })),
    })
  }
}
