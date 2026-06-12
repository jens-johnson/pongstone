/* ===========================================================================
 * types.ts — DTOs for the league leaderboard
 * ========================================================================= */

import type { ClarityGrade } from '../../../../utils/rating/grade'

/** One ranked entry in a mode's leaderboard (a player, or a Sapphire team). */
export interface LeaderboardRow {
  rank: number
  /** The rated entity's id — a player id (Opal/Peridot) or team id (Sapphire). */
  id: string
  /** Player name, or the team's "A & B" pairing for Sapphire. */
  displayName: string
  rating: number
  /** Null while provisional (too few games to grade). */
  grade: ClarityGrade | null
  gamesPlayed: number
  wins: number
}

/** Per-mode standings. */
export interface Leaderboard {
  opal: LeaderboardRow[]
  sapphire: LeaderboardRow[]
  peridot: LeaderboardRow[]
}
