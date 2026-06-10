/* ===========================================================================
 * index.patch.ts — PATCH /api/me
 *
 * Update the authenticated user's profile. Currently just `username` (set
 * during onboarding). Re-seals the session so the new value is reflected
 * immediately by useUserSession().
 * ========================================================================= */

import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'

import { users } from '../../database/schema'
import type { SessionUser } from '../../utils/auth'
import { useDb } from '../../utils/db'

const updateMeSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be at most 20 characters')
    .regex(/^[a-z0-9_]+$/, 'Use only lowercase letters, numbers, and underscores'),
})

export default defineEventHandler(async (event): Promise<SessionUser> => {
  const { user } = await requireUserSession(event)

  const parsed = updateMeSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Invalid payload',
    })
  }

  const db = useDb()

  // Username is unique — surface a clean 409 rather than a constraint error.
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.username, parsed.data.username), ne(users.id, user.id)))
    .limit(1)
  if (taken) throw createError({ statusCode: 409, statusMessage: 'That username is taken' })

  const [updated] = await db
    .update(users)
    .set({ username: parsed.data.username, updatedAt: new Date() })
    .where(eq(users.id, user.id))
    .returning()
  if (!updated) throw createError({ statusCode: 500, statusMessage: 'Failed to update profile' })

  const sessionUser: SessionUser = {
    id: updated.id,
    email: updated.email,
    displayName: updated.displayName,
    username: updated.username,
    avatarUrl: updated.avatarUrl,
  }
  await setUserSession(event, { user: sessionUser })
  return sessionUser
})
