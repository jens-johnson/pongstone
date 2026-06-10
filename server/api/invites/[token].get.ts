/* ===========================================================================
 * [token].get.ts — GET /api/invites/:token
 *
 * Public preview of an invite so the join page can show what you're joining
 * before you commit (and whether you're already in). No session required.
 * ========================================================================= */

import { and, eq } from 'drizzle-orm'

import { leagueMemberships, leagues } from '../../database/schema'
import { useDb } from '../../utils/db'
import type { InvitePreview } from '../leagues/types'

export default defineEventHandler(async (event): Promise<InvitePreview> => {
  const token = getRouterParam(event, 'token')
  if (!token) throw createError({ statusCode: 400, statusMessage: 'Missing invite token' })

  const db = useDb()
  const [league] = await db
    .select({ id: leagues.id, name: leagues.name, slug: leagues.slug })
    .from(leagues)
    .where(eq(leagues.inviteToken, token))
    .limit(1)
  if (!league) throw createError({ statusCode: 404, statusMessage: 'Invite not found or expired' })

  // Optional session — tell a signed-in caller whether they're already in.
  const session = await getUserSession(event)
  let alreadyMember = false
  if (session.user) {
    const [membership] = await db
      .select({ id: leagueMemberships.id })
      .from(leagueMemberships)
      .where(
        and(
          eq(leagueMemberships.leagueId, league.id),
          eq(leagueMemberships.userId, session.user.id),
        ),
      )
      .limit(1)
    alreadyMember = Boolean(membership)
  }

  return { leagueName: league.name, leagueSlug: league.slug, alreadyMember }
})
