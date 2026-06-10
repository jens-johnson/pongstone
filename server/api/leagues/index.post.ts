/* ===========================================================================
 * index.post.ts — POST /api/leagues
 *
 * Creates a league. The creator becomes its commissioner and gets a claimed
 * roster entry, all in one batch so a league never exists without an owner.
 * ========================================================================= */

import { randomUUID } from 'node:crypto'

import { leagueMemberships, leagues, players } from '../../database/schema'
import { useDb } from '../../utils/db'
import { createLeagueSchema } from './types'
import type { LeagueSummary } from './types'
import { generateUniqueSlug } from './utils'

export default defineEventHandler(async (event): Promise<LeagueSummary> => {
  const { user } = await requireUserSession(event)

  // Validate the untrusted body.
  const parsed = createLeagueSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Invalid payload',
    })
  }

  const db = useDb()
  const slug = await generateUniqueSlug(parsed.data.name)
  const id = randomUUID()
  const description = parsed.data.description ?? null

  // League + commissioner membership + the creator's (claimed) player.
  await db.batch([
    db
      .insert(leagues)
      .values({ id, name: parsed.data.name, slug, description, createdBy: user.id }),
    db.insert(leagueMemberships).values({ leagueId: id, userId: user.id, role: 'commissioner' }),
    db
      .insert(players)
      .values({ leagueId: id, userId: user.id, displayName: user.displayName, createdBy: user.id }),
  ])

  return {
    id,
    name: parsed.data.name,
    slug,
    description,
    role: 'commissioner',
    createdAt: new Date().toISOString(),
  }
})
