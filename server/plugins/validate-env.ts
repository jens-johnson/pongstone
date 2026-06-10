/* ===========================================================================
 * validate-env.ts — Nitro plugin: validate runtimeConfig at boot
 *
 * Runs once when the server starts. If the env schema doesn't validate, we
 * throw before serving any requests — so the failure surfaces at startup
 * instead of as a confusing runtime bug deep in a handler.
 *
 * Schema lives in server/utils/env.ts (source of truth).
 * ========================================================================= */

import { validateEnv } from '../utils/env'

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

export default defineNitroPlugin((_nitroApp) => {
  const config = useRuntimeConfig()

  // Validate and throw on failure — Nitro will surface the message and abort.
  // Auth secrets are read straight from process.env (the source of truth) so
  // this doesn't couple to nuxt-auth-utils' runtimeConfig shape.
  validateEnv({
    public: config.public,
    databaseUrl: config.databaseUrl,
    session: { password: process.env.NUXT_SESSION_PASSWORD ?? '' },
    oauth: {
      google: {
        clientId: process.env.NUXT_OAUTH_GOOGLE_CLIENT_ID ?? '',
        clientSecret: process.env.NUXT_OAUTH_GOOGLE_CLIENT_SECRET ?? '',
      },
      github: {
        clientId: process.env.NUXT_OAUTH_GITHUB_CLIENT_ID ?? '',
        clientSecret: process.env.NUXT_OAUTH_GITHUB_CLIENT_SECRET ?? '',
      },
    },
  })

  // Successful validation gets a single confirmation log so first-boot is
  // legible in CI/Vercel build output.

  console.info('[env] runtimeConfig validated against schema')
})
