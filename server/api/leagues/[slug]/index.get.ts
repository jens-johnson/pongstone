/* ===========================================================================
 * [slug]/index.get.ts — GET /api/leagues/:slug
 *
 * Full league view (members + roster) for any member of the league. One
 * relational query; membership is derived from the loaded members.
 * ========================================================================= */

import { useDb } from '../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../error'
import type { LeagueDetail } from '../types'

export default defineEventHandler(async (event): Promise<LeagueDetail> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  try {
    const db = useDb()
    const league = await db.query.leagues.findFirst({
      where: (l, { eq }) => eq(l.slug, slug),
      with: {
        memberships: { with: { user: true } },
        players: true,
      },
    })
    if (!league) throw new LeaguesError(LeaguesErrorCode.NotFound, `League "${slug}" not found`)

    // Membership gates access and supplies the caller's role.
    const mine = league.memberships.find((m) => m.userId === user.id)
    if (!mine) {
      throw new LeaguesError(LeaguesErrorCode.Forbidden, 'You are not a member of this league')
    }

    return {
      id: league.id,
      name: league.name,
      slug: league.slug,
      description: league.description,
      role: mine.role,
      createdAt: league.createdAt.toISOString(),
      // Only commissioners get the invite token (it's the join secret).
      inviteToken: mine.role === 'commissioner' ? league.inviteToken : null,
      members: league.memberships.map((m) => ({
        userId: m.user.id,
        displayName: m.user.displayName,
        avatarUrl: m.user.avatarUrl,
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
      })),
      // Hide soft-deleted roster entries.
      roster: league.players
        .filter((p) => !p.deletedAt)
        .map((p) => ({
          id: p.id,
          displayName: p.displayName,
          userId: p.userId,
          claimed: p.userId !== null,
          createdAt: p.createdAt.toISOString(),
        })),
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
