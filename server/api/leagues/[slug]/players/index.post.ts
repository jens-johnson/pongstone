/* ===========================================================================
 * [slug]/players/index.post.ts — POST /api/leagues/:slug/players
 *
 * A commissioner adds a roster entry. Created unclaimed (userId null) — the
 * person can claim it later. Commissioner-only.
 * ========================================================================= */

import { players } from '../../../../database/schema'
import { useDb } from '../../../../utils/db'
import { LeaguesError, LeaguesErrorCode } from '../../error'
import { addPlayerSchema } from '../../types'
import type { PlayerDto } from '../../types'
import { loadLeagueBySlug, requireCommissioner } from '../../utils'

export default defineEventHandler(async (event): Promise<PlayerDto> => {
  const { user } = await requireUserSession(event)
  const slug = getRouterParam(event, 'slug')
  if (!slug) throw createError({ statusCode: 400, statusMessage: 'Missing league slug' })

  const parsed = addPlayerSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Invalid payload',
    })
  }

  try {
    const league = await loadLeagueBySlug(slug)
    await requireCommissioner(league.id, user.id)

    const db = useDb()
    const [player] = await db
      .insert(players)
      .values({ leagueId: league.id, displayName: parsed.data.displayName, createdBy: user.id })
      .returning()
    if (!player) throw createError({ statusCode: 500, statusMessage: 'Failed to add player' })

    return {
      id: player.id,
      displayName: player.displayName,
      userId: player.userId,
      claimed: player.userId !== null,
      createdAt: player.createdAt.toISOString(),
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
