/* ===========================================================================
 * types.ts — payload schemas + response DTOs for the /api/leagues feature
 *
 * zod schemas validate untrusted request bodies; the DTO interfaces describe
 * what handlers return to the client (timestamps serialized to ISO strings).
 * ========================================================================= */

import { z } from 'zod'

// ---------------------------------------------------------------------------
// Request payloads (zod-validated)
// ---------------------------------------------------------------------------

/** Body for POST /api/leagues. */
export const createLeagueSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
  description: z.string().trim().max(280).optional(),
})
export type CreateLeaguePayload = z.infer<typeof createLeagueSchema>

/** Body for POST /api/leagues/:slug/players. */
export const addPlayerSchema = z.object({
  displayName: z.string().trim().min(1, 'A name is required').max(50),
})
export type AddPlayerPayload = z.infer<typeof addPlayerSchema>

// ---------------------------------------------------------------------------
// Response DTOs
// ---------------------------------------------------------------------------

/** A league's role keys (mirror of the `league_role` enum values). */
export type LeagueRoleValue = 'commissioner' | 'member'

/** A league as it appears in the current user's list. */
export interface LeagueSummary {
  id: string
  name: string
  slug: string
  description: string | null
  /** The *current user's* role in this league. */
  role: LeagueRoleValue
  createdAt: string
}

/** A member (authenticated user) of a league. */
export interface LeagueMemberDto {
  userId: string
  displayName: string
  avatarUrl: string | null
  role: LeagueRoleValue
  joinedAt: string
}

/** A roster entry — claimed (linked to a user) or an unclaimed "ghost". */
export interface PlayerDto {
  id: string
  displayName: string
  userId: string | null
  claimed: boolean
  createdAt: string
}

/** Full league view returned by GET /api/leagues/:slug. */
export interface LeagueDetail extends LeagueSummary {
  /** Invite token — only populated for commissioners; null otherwise. */
  inviteToken: string | null
  members: LeagueMemberDto[]
  roster: PlayerDto[]
}

/** Public preview of an invite, shown on the join page before accepting. */
export interface InvitePreview {
  leagueName: string
  leagueSlug: string
  /** True if the (authenticated) caller already belongs to the league. */
  alreadyMember: boolean
}
