/* ===========================================================================
 * index.ts — barrel for the db server-util module
 *
 * The Drizzle/Neon client singleton (`useDb`) + schema re-export, plus the
 * `Db` client type.
 * ========================================================================= */

export { schema, useDb } from './utils'
export type { Db } from './types'
