/* ===========================================================================
 * types.ts — types for the db server-util module
 * ========================================================================= */

import type { NeonHttpDatabase } from 'drizzle-orm/neon-http'

import type * as schema from '../../database/schema'

/**
 * The schema-aware Drizzle client type. Aliased so the singleton cache and
 * consumers don't repeat the full `NeonHttpDatabase<typeof schema>` signature:
 * `import type { Db } from '~/server/utils/db'`.
 */
export type Db = NeonHttpDatabase<typeof schema>
