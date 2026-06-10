/* ===========================================================================
 * env.ts — runtime config schema (source of truth for env vars)
 *
 * Every env var the app reads MUST appear here. The schema is checked at
 * boot by server/plugins/validate-env.ts; missing or malformed values throw
 * before the server starts handling requests.
 *
 * Naming convention:
 *   - NUXT_PUBLIC_* maps into runtimeConfig.public  → exposed to the browser
 *   - everything else stays server-only
 * ========================================================================= */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

/**
 * Root schema for `runtimeConfig`. Mirrors the nuxt.config.ts shape; if you
 * add a field there, add it here (and to `.env.example`).
 */
export const envSchema = z.object({
  public: z.object({
    /** Public base URL of the deployed site (used for SEO canonical, OG tags). */
    siteUrl: z.string().url(),
    /** GA4 measurement ID, e.g. `G-XXXXXXXXXX`. Empty string disables GA4. */
    gtagId: z
      .string()
      .regex(/^G-[A-Z0-9]+$/, 'gtagId must look like G-XXXXXXXXXX')
      .or(z.literal(''))
      .default(''),
  }),

  /** Neon Postgres pooled connection string (server-only). */
  databaseUrl: z.string().url('DATABASE_URL must be a valid connection URL'),

  /** nuxt-auth-utils session cookie secret (NUXT_SESSION_PASSWORD). */
  session: z.object({
    password: z.string().min(32, 'NUXT_SESSION_PASSWORD must be at least 32 characters'),
  }),

  /** OAuth provider credentials (Google + GitHub OIDC). */
  oauth: z.object({
    google: z.object({
      clientId: z.string().min(1, 'NUXT_OAUTH_GOOGLE_CLIENT_ID is required'),
      clientSecret: z.string().min(1, 'NUXT_OAUTH_GOOGLE_CLIENT_SECRET is required'),
    }),
    github: z.object({
      clientId: z.string().min(1, 'NUXT_OAUTH_GITHUB_CLIENT_ID is required'),
      clientSecret: z.string().min(1, 'NUXT_OAUTH_GITHUB_CLIENT_SECRET is required'),
    }),
  }),
})

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Env = z.infer<typeof envSchema>

// ---------------------------------------------------------------------------
// Validation helper
// ---------------------------------------------------------------------------

/**
 * Validate a runtime-config-shaped value. Throws a concise, multi-line
 * error if the shape is wrong — designed for boot-time failure.
 *
 * Called from server/plugins/validate-env.ts on Nitro startup.
 */
export function validateEnv(input: unknown): Env {
  const result = envSchema.safeParse(input)
  if (result.success) return result.data

  const issues = result.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n')

  throw new Error(
    `Environment validation failed. Fix these before the server can start:\n${issues}\n` +
      `\nSchema: server/utils/env.ts • Reference: .env.example`,
  )
}
