/* ===========================================================================
 * utils.ts — apply a finished game to its participants' Glicko-2 ratings
 *
 * One rating period per entity; every other participant is an opponent, scored
 * by relative placement (handles Peridot's 1v1v1 as two opponents). All updates
 * read the PRE-game snapshot, then persist. Rating rows are created on an
 * entity's first game. Best-effort: the caller logs the game first, so a failed
 * rating update never loses the game (recompute can rebuild from games later).
 *
 * An "entity" is a player (Opal/Peridot) or a team (Sapphire). A single game is
 * all-player or all-team — `mode` tells us which column keys the rating row.
 * ========================================================================= */

import { and, eq, inArray } from 'drizzle-orm'

import { games, ratings } from '../../database/schema'
import { useDb } from '../db'
import { rate } from './glicko'
import { clarityGradeFor } from './grade'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** All game modes that carry ratings (every mode, currently). */
export type RatingMode = 'opal' | 'sapphire' | 'peridot'

export interface GameParticipantResult {
  /** Set for individual modes (Opal/Peridot). */
  playerId?: string | null
  /** Set for team modes (Sapphire). */
  teamId?: string | null
  /** 1-based placement (1 = winner). */
  placement: number
}

/** Which entity column a mode's rating rows are keyed by. */
type EntityKind = 'player' | 'team'

// ---------------------------------------------------------------------------
// Entity helpers — collapse the player/team polymorphism to a single id.
// ---------------------------------------------------------------------------

/** Sapphire rates teams; the individual modes rate players. */
function entityKindFor(mode: RatingMode): EntityKind {
  return mode === 'sapphire' ? 'team' : 'player'
}

/** The rated entity's id for this mode, or throw if the wrong id is set. */
function entityIdOf(p: GameParticipantResult, kind: EntityKind): string {
  const id = kind === 'team' ? p.teamId : p.playerId
  if (!id) throw new Error(`rating participant is missing its ${kind} id`)
  return id
}

// ---------------------------------------------------------------------------
// Public — apply / recompute
// ---------------------------------------------------------------------------

/**
 * Apply one finished game to its participants' Glicko-2 ratings.
 *
 * Works for both individual modes (player-keyed) and Sapphire (team-keyed);
 * the Glicko math is identical — only the rating row's key column differs.
 * Reads a single pre-game snapshot so every participant updates against the
 * others' ratings as they stood before the game.
 */
export async function updateRatingsForGame(opts: {
  leagueId: string
  mode: RatingMode
  participants: GameParticipantResult[]
}): Promise<void> {
  const { leagueId, mode, participants } = opts
  const db = useDb()
  const kind = entityKindFor(mode)
  const ids = participants.map((p) => entityIdOf(p, kind))

  // Pre-game snapshot; defaults (1500 / 350 / 0.06) for an entity's first game.
  const existing = await db
    .select()
    .from(ratings)
    .where(
      and(
        eq(ratings.leagueId, leagueId),
        eq(ratings.mode, mode),
        kind === 'team' ? inArray(ratings.teamId, ids) : inArray(ratings.playerId, ids),
      ),
    )
  const byEntity = new Map(
    existing.map((r) => [kind === 'team' ? r.teamId : r.playerId, r] as const),
  )

  const snapshot = new Map(
    participants.map((p) => {
      const id = entityIdOf(p, kind)
      const r = byEntity.get(id)
      return [
        id,
        {
          rowId: r?.id ?? null,
          rating: r?.rating ?? 1500,
          rd: r?.ratingDeviation ?? 350,
          vol: r?.volatility ?? 0.06,
          gamesPlayed: r?.gamesPlayed ?? 0,
          wins: r?.wins ?? 0,
          peak: r?.peakRating ?? null,
        },
      ] as const
    }),
  )

  // Compute every entity's new rating from the shared snapshot.
  const writes = participants.map((p) => {
    const id = entityIdOf(p, kind)
    const me = snapshot.get(id)!
    const results = participants
      .filter((o) => entityIdOf(o, kind) !== id)
      .map((o) => {
        const opp = snapshot.get(entityIdOf(o, kind))!
        const score = p.placement < o.placement ? 1 : p.placement > o.placement ? 0 : 0.5
        return { opponentRating: opp.rating, opponentRd: opp.rd, score }
      })
    const next = rate({ rating: me.rating, rd: me.rd, vol: me.vol }, results)
    const gamesPlayed = me.gamesPlayed + 1
    return {
      rowId: me.rowId,
      entityId: id,
      next,
      gamesPlayed,
      wins: me.wins + (p.placement === 1 ? 1 : 0),
      peakRating: Math.max(me.peak ?? next.rating, next.rating),
      grade: clarityGradeFor(next.rating, gamesPlayed),
    }
  })

  // Persist (sequential — at most a handful of small writes per game).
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
        // Polymorphic key — exactly one of player/team per the schema XOR check.
        ...(kind === 'team' ? { teamId: w.entityId } : { playerId: w.entityId }),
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
 * also backfills games logged before ratings existed, recovers from any skipped
 * best-effort update, and is the correct way to settle ratings after a game is
 * edited or deleted. Covers all modes (Opal/Peridot player ratings + Sapphire
 * team ratings).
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
    const mode = game.mode as RatingMode
    const kind = entityKindFor(mode)

    // Keep only participants with a placement and the id this mode rates.
    const parts = game.participants.filter(
      (p) => p.placement !== null && (kind === 'team' ? p.teamId !== null : p.playerId !== null),
    )
    if (parts.length < 2) continue

    await updateRatingsForGame({
      leagueId,
      mode,
      participants: parts.map((p) => ({
        playerId: p.playerId,
        teamId: p.teamId,
        placement: p.placement!,
      })),
    })
  }
}
