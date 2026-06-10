/* ===========================================================================
 * github.get.ts — GitHub OAuth callback (route: /auth/github)
 *
 * Registered callback URL: http://localhost:3000/auth/github (GitHub OAuth Apps
 * allow only one callback URL, so prod uses a separate app). `emailRequired`
 * makes nuxt-auth-utils fetch the primary email even when it's private.
 * ========================================================================= */

import type { OAuthProfile } from '../../utils/auth'
import { upsertUserFromOAuth } from '../../utils/auth'

/** The GitHub user fields we read. */
interface GitHubUser {
  id: number
  login: string
  name?: string | null
  email?: string | null
  avatar_url?: string
}

export default defineOAuthGitHubEventHandler({
  config: { emailRequired: true },

  async onSuccess(event, { user }) {
    const gh = user as GitHubUser
    if (!gh.email) return sendRedirect(event, '/login?error=email')

    const profile: OAuthProfile = {
      provider: 'github',
      providerAccountId: String(gh.id),
      email: gh.email,
      displayName: gh.name ?? gh.login,
      avatarUrl: gh.avatar_url ?? null,
    }

    const sessionUser = await upsertUserFromOAuth(profile)
    await setUserSession(event, { user: sessionUser })
    // New users (no username yet) land on onboarding first.
    return sendRedirect(event, sessionUser.username ? '/' : '/onboarding')
  },

  onError(event, error) {
    console.error('[auth:github]', error)
    return sendRedirect(event, '/login?error=oauth')
  },
})
