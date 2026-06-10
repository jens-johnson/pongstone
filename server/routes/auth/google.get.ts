/* ===========================================================================
 * google.get.ts — Google OIDC callback (route: /auth/google)
 *
 * Registered redirect URI: http://localhost:3000/auth/google (+ the prod URL
 * in the Google Cloud OAuth client). nuxt-auth-utils handles the redirect and
 * token exchange; we upsert the user and seal the session.
 * ========================================================================= */

import type { OAuthProfile } from '../../utils/auth'
import { upsertUserFromOAuth } from '../../utils/auth'

/** The Google userinfo fields we read (the driver passes the response through). */
interface GoogleUser {
  sub: string
  email?: string
  name?: string
  given_name?: string
  family_name?: string
  picture?: string
}

export default defineOAuthGoogleEventHandler({
  config: { scope: ['openid', 'email', 'profile'] },

  async onSuccess(event, { user }) {
    const g = user as GoogleUser
    if (!g.email) return sendRedirect(event, '/login?error=email')

    const profile: OAuthProfile = {
      provider: 'google',
      providerAccountId: g.sub,
      email: g.email,
      displayName: g.name ?? g.email,
      firstName: g.given_name ?? null,
      lastName: g.family_name ?? null,
      avatarUrl: g.picture ?? null,
    }

    const sessionUser = await upsertUserFromOAuth(profile)
    await setUserSession(event, { user: sessionUser })
    // New users (no username yet) land on onboarding first.
    return sendRedirect(event, sessionUser.username ? '/' : '/onboarding')
  },

  onError(event, error) {
    console.error('[auth:google]', error)
    return sendRedirect(event, '/login?error=oauth')
  },
})
