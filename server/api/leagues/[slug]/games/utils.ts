/* ===========================================================================
 * utils.ts — pure helpers for game registration
 *
 * Standings + the dedup key. The dedup key feeds the games_dedupe_window_excl
 * EXCLUDE constraint (same player-set + mode within 5 min = the same game).
 * ========================================================================= */

// ---------------------------------------------------------------------------
// Standings
// ---------------------------------------------------------------------------

/**
 * Rank participants by final score. Placement is 1-based (1 = best); ties
 * share a placement. A participant wins iff they share the top score.
 *
 * @example
 * computeStandings([11, 7])        // [{placement:1,isWinner:true}, {placement:2,isWinner:false}]
 * computeStandings([11, 9, 11])    // both 11s → placement 1 + isWinner; the 9 → placement 3
 */
export function computeStandings(scores: number[]): { placement: number; isWinner: boolean }[] {
  const max = Math.max(...scores)
  return scores.map((score) => ({
    // Standard competition ranking: 1 + (count of strictly-higher scores).
    placement: 1 + scores.filter((other) => other > score).length,
    isWinner: score === max,
  }))
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

/**
 * A team's display name from its members' names — e.g. "Alice & Bob". Empty
 * names are dropped; falls back to an em dash if nothing's left.
 */
export function teamDisplayName(names: string[]): string {
  return names.filter(Boolean).join(' & ') || '—'
}

// ---------------------------------------------------------------------------
// Dedup
// ---------------------------------------------------------------------------

/**
 * Normalized dedup key: mode + the sorted entity ids (players for Opal/Peridot,
 * teams for Sapphire). Order-independent so "Alice vs Bob" and "Bob vs Alice"
 * collide within the 5-minute window.
 */
export function buildDedupeKey(mode: string, ids: string[]): string {
  return `${mode}:${[...ids].sort().join(',')}`
}

/**
 * True if a thrown DB error is a Postgres exclusion-constraint violation
 * (SQLSTATE 23P01) — i.e. our dedup window rejected the insert. Drizzle wraps
 * the driver error, so the code can be on the error or its `cause`.
 */
export function isExclusionViolation(err: unknown): boolean {
  const code = (e: unknown): string | undefined =>
    typeof e === 'object' && e !== null && 'code' in e
      ? String((e as { code: unknown }).code)
      : undefined
  if (err && typeof err === 'object') {
    if (code(err) === '23P01') return true
    if ('cause' in err && code((err as { cause: unknown }).cause) === '23P01') return true
  }
  return false
}
