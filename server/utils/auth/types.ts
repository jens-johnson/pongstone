/* ===========================================================================
 * types.ts — types for the auth server-util module
 * ========================================================================= */

import type { User } from '../../database/schema'

/** Provider keys — mirror the `auth_provider` Postgres enum values. */
export type AuthProvider = 'google' | 'github'

/**
 * Normalized profile extracted from any OAuth provider before we upsert.
 * `email` is required — the User row needs it and it's our cross-provider
 * identity key — so handlers must resolve it (or bail) before building this.
 */
export interface OAuthProfile {
  provider: AuthProvider
  providerAccountId: string
  email: string
  displayName: string
  firstName?: string | null
  lastName?: string | null
  avatarUrl?: string | null
}

/** The subset of the user row we seal into the session cookie. */
export type SessionUser = Pick<User, 'id' | 'email' | 'displayName' | 'username' | 'avatarUrl'>
