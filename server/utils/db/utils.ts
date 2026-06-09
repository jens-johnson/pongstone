/* ===========================================================================
 * utils.ts — the Drizzle/Neon (HTTP) client for the db server-util module
 *
 * Exposes `useDb()` — a lazily-initialized, module-cached Drizzle client bound
 * to the project schema. We use the Neon HTTP driver (stateless per query);
 * the cache just avoids rebuilding the Drizzle wrapper on every invocation.
 *
 * NOTE: the HTTP driver does not support interactive transactions or
 * session-scoped advisory locks. Game dedup is enforced declaratively by an
 * EXCLUDE constraint in the migrations instead. If we ever need interactive
 * transactions, switch to `drizzle-orm/neon-serverless` (WebSocket Pool).
 * ========================================================================= */

import { neon, type NeonQueryFunction } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { useRuntimeConfig } from 'nitropack/runtime'

import * as schema from '../../database/schema'
import type { Db } from './types'

// ---------------------------------------------------------------------------
// Client singleton
// ---------------------------------------------------------------------------

/**
 * Module-scoped cache. Reset on cold start; reused for every query in a given
 * worker lifetime so we don't churn Drizzle wrappers per request.
 */
let cached: Db | null = null

/**
 * Return the shared, schema-aware Drizzle client. Lazy so the driver is never
 * touched at module-load time (matters for tests and for boot ordering —
 * `validate-env` runs before any route calls `useDb`).
 *
 * @example
 * import { useDb, schema } from '~/server/utils/db'
 * import { eq } from 'drizzle-orm'
 *
 * const db = useDb()
 * const [league] = await db.select().from(schema.leagues)
 *   .where(eq(schema.leagues.slug, slug)).limit(1)
 */
export function useDb(): Db {
  if (!cached) cached = createClient()
  return cached
}

/**
 * Construct a fresh client bound to the (pooled) `DATABASE_URL`. Throws a
 * scoped error if it's unset — `validateEnv()` enforces this at boot, but a
 * bad override could still slip through, and we fail loudly here rather than
 * letting `neon()` throw something opaque mid-query.
 */
function createClient(): Db {
  const url = useRuntimeConfig().databaseUrl

  if (!url) {
    throw new Error(
      '[server utils | db] DATABASE_URL is not set. Configure it in .env (see .env.example) or your Vercel project settings.',
    )
  }

  const sql: NeonQueryFunction<false, false> = neon(url)
  return drizzle(sql, { schema })
}

// Re-export the schema so callsites can `import { schema } from '~/server/utils/db'`
// (or pull individual tables) without a second import path.
export { schema }
