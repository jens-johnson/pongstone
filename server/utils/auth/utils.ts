/* ===========================================================================
 * utils.ts — resolve an OAuth login to a Pongstone user (create / link)
 *
 * Implements the User/Player split's account side: an authenticated *User* may
 * sign in with Google today and GitHub tomorrow and still resolve to one row.
 * Player roster entries (and the claim flow) are layered on top of this later.
 * ========================================================================= */

import { and, eq } from 'drizzle-orm'

import { oauthAccounts, users } from '../../database/schema'
import type { User } from '../../database/schema'
import { useDb } from '../db'
import type { OAuthProfile, SessionUser } from './types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Project a full user row down to the session-cookie shape. */
function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    username: user.username,
    avatarUrl: user.avatarUrl,
  }
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

/**
 * Resolve an OAuth profile to a user, creating or linking as needed:
 *   1. Known identity (provider + account id) → that user.
 *   2. Else a user with the same email → link this new provider to them.
 *   3. Else create a fresh user.
 * Then ensure the identity row exists (idempotent). Returns the session user.
 *
 * @example
 * const sessionUser = await upsertUserFromOAuth({
 *   provider: 'google', providerAccountId: sub, email, displayName: name,
 * })
 * await setUserSession(event, { user: sessionUser })
 */
export async function upsertUserFromOAuth(profile: OAuthProfile): Promise<SessionUser> {
  const db = useDb()

  // 1. Known identity?
  const [link] = await db
    .select()
    .from(oauthAccounts)
    .where(
      and(
        eq(oauthAccounts.provider, profile.provider),
        eq(oauthAccounts.providerAccountId, profile.providerAccountId),
      ),
    )
    .limit(1)

  if (link) {
    const [linked] = await db.select().from(users).where(eq(users.id, link.userId)).limit(1)
    if (!linked) {
      throw new Error(`[auth] oauth_account ${link.id} references missing user ${link.userId}`)
    }
    return toSessionUser(linked)
  }

  // 2. Existing user by email (link new provider), else 3. create one.
  const [byEmail] = await db.select().from(users).where(eq(users.email, profile.email)).limit(1)

  let user = byEmail
  if (!user) {
    const [created] = await db
      .insert(users)
      .values({
        email: profile.email,
        displayName: profile.displayName,
        firstName: profile.firstName ?? null,
        lastName: profile.lastName ?? null,
        avatarUrl: profile.avatarUrl ?? null,
      })
      .returning()
    if (!created) throw new Error('[auth] failed to create user')
    user = created
  }

  // Link the identity — idempotent on the unique (provider, account) index.
  await db
    .insert(oauthAccounts)
    .values({
      userId: user.id,
      provider: profile.provider,
      providerAccountId: profile.providerAccountId,
    })
    .onConflictDoNothing()

  return toSessionUser(user)
}
