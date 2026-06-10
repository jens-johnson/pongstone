/* ===========================================================================
 * grade.ts — map a Glicko-2 rating to a GIA clarity tier (the headline rank)
 *
 * Players with fewer than MIN_GAMES_FOR_GRADE games are "provisional" (null)
 * until their rating settles. Thresholds are provisional, centered on the
 * 1500 baseline; tune as real data accrues. See the 4 Cs (kickoff §3).
 * ========================================================================= */

/** GIA clarity ladder, best → worst. Mirrors the `clarity_grade` pg enum. */
export type ClarityGrade = 'FL' | 'IF' | 'VVS' | 'VS' | 'SI' | 'I'

const MIN_GAMES_FOR_GRADE = 3

const THRESHOLDS: { min: number; grade: ClarityGrade }[] = [
  { min: 1900, grade: 'FL' },
  { min: 1750, grade: 'IF' },
  { min: 1620, grade: 'VVS' },
  { min: 1500, grade: 'VS' },
  { min: 1380, grade: 'SI' },
  { min: -Infinity, grade: 'I' },
]

/**
 * The clarity grade for a rating, or `null` while the player is provisional
 * (too few games to grade yet).
 *
 * @example
 * clarityGradeFor(1960, 10)  // 'FL'
 * clarityGradeFor(1500, 10)  // 'VS'
 * clarityGradeFor(1960, 2)   // null  (provisional)
 */
export function clarityGradeFor(rating: number, gamesPlayed: number): ClarityGrade | null {
  if (gamesPlayed < MIN_GAMES_FOR_GRADE) return null
  return THRESHOLDS.find((t) => rating >= t.min)!.grade
}
