/* ===========================================================================
 * types.ts — DTOs for the league leaderboard
 * ========================================================================= */

import type { ClarityGrade } from '../../../../utils/rating/grade'

/** One ranked entry in a mode's leaderboard. */
export interface LeaderboardRow {
  rank: number
  playerId: string
  displayName: string
  rating: number
  /** Null while provisional (too few games to grade). */
  grade: ClarityGrade | null
  gamesPlayed: number
  wins: number
}

/** Per-mode standings (individual-player modes for now). */
export interface Leaderboard {
  opal: LeaderboardRow[]
  peridot: LeaderboardRow[]
}
