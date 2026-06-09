/* ===========================================================================
 * migrate.mjs — apply Drizzle migrations via the neon-http (HTTPS) driver
 *
 * Run by `pnpm db:migrate`. We use the HTTP driver — the same one the app
 * uses at runtime — instead of drizzle-kit's WebSocket-based migrate, because:
 *   - it works in sandboxed / CI environments that block raw WebSockets, and
 *   - there's one fewer connection mode to reason about.
 *
 * Env: reads DATABASE_URL_UNPOOLED (direct connection, preferred for DDL),
 * falling back to DATABASE_URL. Loaded from .env locally via Node's
 * --env-file-if-exists flag (see package.json); inherited from the platform
 * env in CI / Vercel.
 * ========================================================================= */

import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { migrate } from 'drizzle-orm/neon-http/migrator'

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
if (!url) {
  console.error('[db:migrate] DATABASE_URL_UNPOOLED (or DATABASE_URL) is required.')
  process.exit(1)
}

const db = drizzle(neon(url))
await migrate(db, { migrationsFolder: './server/database/migrations' })
console.log('✓ migrations applied')
