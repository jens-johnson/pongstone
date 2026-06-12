/* ===========================================================================
 * types.ts — the payload the GameForm widget emits on submit
 *
 * Mirrors the server's createGameSchema body: `participants` for individual
 * modes (Opal/Peridot), `sides` for Sapphire. The page posts/patches it as-is.
 * ========================================================================= */

export type GameFormMode = 'opal' | 'sapphire' | 'peridot'

export interface GameFormPayload {
  mode: GameFormMode
  targetScore: 11 | 21
  participants?: { playerId: string; score: number }[]
  sides?: { playerIds: string[]; score: number }[]
}
