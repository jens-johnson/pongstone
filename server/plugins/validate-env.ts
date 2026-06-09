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
  validateEnv({
    public: config.public,
    // Add server-only fields here as the schema grows.
  })

  // Successful validation gets a single confirmation log so first-boot is
  // legible in CI/Vercel build output.

  console.info('[env] runtimeConfig validated against schema')
})
