/* ===========================================================================
 * utils.ts — feature-local helpers for /api/leagues
 *
 * Slug generation + the membership/commissioner authorization guards. Guards
 * throw LeaguesError; route handlers translate to HTTP at the boundary.
 * ========================================================================= */

import { randomUUID } from 'node:crypto'

import { and, eq } from 'drizzle-orm'

import { leagueMemberships, leagues } from '../../database/schema'
import type { League, LeagueMembership } from '../../database/schema'
import { useDb } from '../../utils/db'
import { LeaguesError, LeaguesErrorCode } from './error'

// ---------------------------------------------------------------------------
// Slugs
// ---------------------------------------------------------------------------

/**
 * Turn a league name into a URL-safe slug: lowercase, non-alphanumerics
 * collapsed to single hyphens, trimmed. Falls back to `league` if the name
 * has no usable characters (e.g. all emoji).
 *
 * @example
 * slugify('GIA Carlsbad!')   // 'gia-carlsbad'
 * slugify('  Déjà Vu  ')     // 'd-j-vu'
 * slugify('🏓')              // 'league'
 */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'league'
}

/**
 * Produce a slug guaranteed unique across the leagues table. Tries the bare
 * slugified name first; on collision, appends a short random suffix.
 */
export async function generateUniqueSlug(name: string): Promise<string> {
  const db = useDb()
  const base = slugify(name)

  // Bare slug if free, else base-xxxx (a few attempts before giving up).
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = attempt === 0 ? base : `${base}-${randomUUID().slice(0, 4)}`
    const [existing] = await db
      .select({ id: leagues.id })
      .from(leagues)
      .where(eq(leagues.slug, candidate))
      .limit(1)
    if (!existing) return candidate
  }

  // Extremely unlikely — fall back to a fully random slug.
  return `${base}-${randomUUID().slice(0, 8)}`
}

// ---------------------------------------------------------------------------
// Authorization guards
// ---------------------------------------------------------------------------

/** Load a league by slug or throw NotFound. */
export async function loadLeagueBySlug(slug: string): Promise<League> {
  const db = useDb()
  const [league] = await db.select().from(leagues).where(eq(leagues.slug, slug)).limit(1)
  if (!league) throw new LeaguesError(LeaguesErrorCode.NotFound, `League "${slug}" not found`)
  return league
}

/** Require the user to be a member of the league; returns the membership. */
export async function requireMembership(
  leagueId: string,
  userId: string,
): Promise<LeagueMembership> {
  const db = useDb()
  const [membership] = await db
    .select()
    .from(leagueMemberships)
    .where(and(eq(leagueMemberships.leagueId, leagueId), eq(leagueMemberships.userId, userId)))
    .limit(1)
  if (!membership) {
    throw new LeaguesError(LeaguesErrorCode.Forbidden, 'You are not a member of this league')
  }
  return membership
}

/** Require the user to be a commissioner of the league; returns the membership. */
export async function requireCommissioner(
  leagueId: string,
  userId: string,
): Promise<LeagueMembership> {
  const membership = await requireMembership(leagueId, userId)
  if (membership.role !== 'commissioner') {
    throw new LeaguesError(LeaguesErrorCode.Forbidden, 'Only commissioners can do that')
  }
  return membership
}
