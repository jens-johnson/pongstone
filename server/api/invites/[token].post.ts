/* ===========================================================================
 * [token].post.ts — POST /api/invites/:token
 *
 * Accept an invite: add the authenticated user as a member of the league the
 * token points at. Idempotent (re-accepting is a no-op). Returns the slug so
 * the client can redirect into the league.
 * ========================================================================= */

import { eq } from 'drizzle-orm'

import { leagueMemberships, leagues } from '../../database/schema'
import { useDb } from '../../utils/db'

export default defineEventHandler(async (event): Promise<{ slug: string }> => {
  const { user } = await requireUserSession(event)
  const token = getRouterParam(event, 'token')
  if (!token) throw createError({ statusCode: 400, statusMessage: 'Missing invite token' })

  const db = useDb()
  const [league] = await db
    .select({ id: leagues.id, slug: leagues.slug })
    .from(leagues)
    .where(eq(leagues.inviteToken, token))
    .limit(1)
  if (!league) throw createError({ statusCode: 404, statusMessage: 'Invite not found or expired' })

  // Idempotent on the unique (league, user) membership index.
  await db
    .insert(leagueMemberships)
    .values({ leagueId: league.id, userId: user.id, role: 'member' })
    .onConflictDoNothing()

  return { slug: league.slug }
})
