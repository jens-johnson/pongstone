/* ===========================================================================
 * roster.ts — validate game participants against the league roster
 *
 * Shared by game create + edit: every referenced player must be a live
 * (non-deleted) roster entry of THIS league. Returns a name-by-id map so the
 * handler can build display names without a second query.
 * ========================================================================= */

import { and, eq, inArray, isNull } from 'drizzle-orm'

import { players } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'

/**
 * Resolve `playerIds` to their display names, asserting each is a live roster
 * entry of `leagueId`. Throws LeaguesError.NotFound if any id is missing,
 * foreign, or soft-deleted.
 */
export async function loadRosterNames(
  leagueId: string,
  playerIds: string[],
): Promise<Map<string, string>> {
  const db = useDb()
  const ids = [...new Set(playerIds)]

  const roster = await db
    .select({ id: players.id, displayName: players.displayName })
    .from(players)
    .where(and(eq(players.leagueId, leagueId), inArray(players.id, ids), isNull(players.deletedAt)))

  if (roster.length !== ids.length) {
    throw new LeaguesError(
      LeaguesErrorCode.NotFound,
      'One or more players are not on this league roster',
    )
  }
  return new Map(roster.map((r) => [r.id, r.displayName]))
}
