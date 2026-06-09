/* ===========================================================================
 * drizzle.config.ts — drizzle-kit config
 *
 * Drives `pnpm db:generate` (SQL from schema) and `pnpm db:migrate` (apply
 * migrations). `generate` works offline from the schema alone; `migrate`
 * needs DATABASE_URL_UNPOOLED (loaded by direnv from .env locally, or your
 * Vercel/Neon env in CI).
 *
 * See: https://orm.drizzle.team/docs/drizzle-config-file
 * ========================================================================= */

/// <reference types="node" />

import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: 'postgresql',

  // Migrations use the UNPOOLED (direct) connection: PgBouncer/pooled
  // connections drop the session-level features (advisory locks, SET LOCAL)
  // that migration tooling relies on.
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? '',
  },

  // Log emitted SQL, and prompt before destructive ops (drops/renames).
  verbose: true,
  strict: true,
})
