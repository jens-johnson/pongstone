/* ===========================================================================
 * index.get.ts — GET /api/leagues
 *
 * Lists every league the authenticated user belongs to, with their role in
 * each. Thin wiring layer (CLAUDE.md §4.14).
 * ========================================================================= */

import { eq } from 'drizzle-orm'

import { leagueMemberships } from '../../database/schema'
import { useDb } from '../../utils/db'
import type { LeagueSummary } from './types'

export default defineEventHandler(async (event): Promise<LeagueSummary[]> => {
  const { user } = await requireUserSession(event)
  const db = useDb()

  // Memberships → leagues, newest membership first.
  const rows = await db.query.leagueMemberships.findMany({
    where: eq(leagueMemberships.userId, user.id),
    with: { league: true },
    orderBy: (m, { desc }) => desc(m.joinedAt),
  })

  return rows.map((m) => ({
    id: m.league.id,
    name: m.league.name,
    slug: m.league.slug,
    description: m.league.description,
    role: m.role,
    createdAt: m.league.createdAt.toISOString(),
  }))
})
