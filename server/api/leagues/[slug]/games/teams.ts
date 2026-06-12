/* ===========================================================================
 * teams.ts — resolve a Sapphire player-pair to a persistent team id
 *
 * A team IS its unordered pair of players, so registering a doubles game never
 * requires managing teams by hand: pick four players, and each side's pair is
 * found-or-created here. The same pair always resolves to the same team row, so
 * a duplo's rating accrues across every game they play together.
 *
 * (Low-concurrency MVP: a simultaneous first game for the same brand-new pair
 * could create two team rows; harmless and recompute-able. Revisit with a
 * member-set unique constraint if it ever matters.)
 * ========================================================================= */

import { randomUUID } from 'node:crypto'

import { and, eq, isNull } from 'drizzle-orm'

import { teamMembers, teams } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'

/** Order-independent key for a pair of player ids. */
function pairKey(playerIds: readonly string[]): string {
  return [...playerIds].sort().join(',')
}

/**
 * Find the league's team for exactly this pair of players, creating it (plus
 * its two `team_members`) if none exists yet. Returns the team id.
 *
 * @param playerIds exactly two distinct roster player ids (caller validates
 *   roster membership + distinctness).
 */
export async function resolveTeam(leagueId: string, playerIds: [string, string]): Promise<string> {
  const db = useDb()

  // Match against existing (non-deleted) teams by exact member set.
  const existing = await db.query.teams.findMany({
    where: (t) => and(eq(t.leagueId, leagueId), isNull(t.deletedAt)),
    with: { members: true },
  })
  const wanted = pairKey(playerIds)
  const match = existing.find(
    (t) => t.members.length === 2 && pairKey(t.members.map((m) => m.playerId)) === wanted,
  )
  if (match) return match.id

  // First time these two have teamed up — create the team + memberships.
  const teamId = randomUUID()
  await db.batch([
    db.insert(teams).values({ id: teamId, leagueId }),
    db.insert(teamMembers).values({ teamId, playerId: playerIds[0] }),
    db.insert(teamMembers).values({ teamId, playerId: playerIds[1] }),
  ])
  return teamId
}
