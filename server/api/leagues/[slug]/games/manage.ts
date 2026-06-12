/* ===========================================================================
 * manage.ts — authorization guard for editing/deleting a game
 *
 * A game is manageable by a league commissioner or by the member who logged it
 * (its `createdBy`). Shared by the GET/PATCH/DELETE :id handlers. Caller passes
 * the already-resolved membership so we don't re-query it.
 * ========================================================================= */

import { and, eq } from 'drizzle-orm'

import { games } from '../../../../database/schema'
import type { Game, LeagueMembership } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'

/**
 * Load a game the caller is allowed to change: it must belong to `leagueId`,
 * and the caller must be a commissioner or the game's creator. Throws
 * LeaguesError.NotFound / .Forbidden otherwise.
 */
export async function loadGameForManage(opts: {
  leagueId: string
  gameId: string
  userId: string
  membership: LeagueMembership
}): Promise<Game> {
  const { leagueId, gameId, userId, membership } = opts
  const db = useDb()

  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.id, gameId), eq(games.leagueId, leagueId)))
    .limit(1)
  if (!game) throw new LeaguesError(LeaguesErrorCode.NotFound, 'Game not found')

  const canManage = membership.role === 'commissioner' || game.createdBy === userId
  if (!canManage) {
    throw new LeaguesError(
      LeaguesErrorCode.Forbidden,
      'Only a commissioner or the member who logged this game can change it',
    )
  }
  return game
}
