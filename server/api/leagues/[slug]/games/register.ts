/* ===========================================================================
 * register.ts — turn a validated game payload into the rows to persist
 *
 * Shared by game create (POST) and edit (PATCH). Branches on mode once: Opal/
 * Peridot key participants by player; Sapphire resolves each side's pair to a
 * persistent team (see resolveTeam) and keys by team. Returns the dedupe key,
 * the participant rows, the rating inputs, and the response participants — so
 * the handlers stay thin.
 * ========================================================================= */

import type { GameParticipantResult } from '../../../../utils/rating/utils'
import { resolveTeam } from './teams'
import type { CreateGamePayload, GameParticipantDto } from './types'
import { buildDedupeKey, computeStandings, teamDisplayName } from './utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A row ready to insert into game_participants (player XOR team). */
interface ParticipantRow {
  playerId?: string
  teamId?: string
  seat: number
  finalScore: number
  placement: number
  isWinner: boolean
}

export interface PreparedGame {
  dedupeKey: string
  participantRows: ParticipantRow[]
  ratingParticipants: GameParticipantResult[]
  summaryParticipants: GameParticipantDto[]
}

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

/** Every player id a payload references (4 for Sapphire, 2–3 otherwise). */
export function playerIdsForPayload(payload: CreateGamePayload): string[] {
  return payload.mode === 'sapphire'
    ? payload.sides!.flatMap((s) => s.playerIds)
    : payload.participants!.map((p) => p.playerId)
}

/**
 * Resolve a validated payload into the writes + response data for a game.
 * Sapphire pairs are found-or-created as teams here (async). `nameById` maps
 * every referenced player id to its display name (from the roster check).
 */
export async function prepareGame(opts: {
  leagueId: string
  payload: CreateGamePayload
  nameById: Map<string, string>
}): Promise<PreparedGame> {
  const { leagueId, payload, nameById } = opts
  const { mode } = payload

  // Sapphire — two teams, found-or-created from each side's pair.
  if (mode === 'sapphire') {
    const sides = payload.sides!
    const teamIds = await Promise.all(
      sides.map((s) => resolveTeam(leagueId, [s.playerIds[0]!, s.playerIds[1]!])),
    )
    const standings = computeStandings(sides.map((s) => s.score))

    return {
      dedupeKey: buildDedupeKey(mode, teamIds),
      participantRows: sides.map((s, i) => ({
        teamId: teamIds[i]!,
        seat: i,
        finalScore: s.score,
        placement: standings[i]!.placement,
        isWinner: standings[i]!.isWinner,
      })),
      ratingParticipants: sides.map((_, i) => ({
        teamId: teamIds[i]!,
        placement: standings[i]!.placement,
      })),
      summaryParticipants: sides.map((s, i) => ({
        playerId: null,
        teamId: teamIds[i]!,
        displayName: teamDisplayName(s.playerIds.map((id) => nameById.get(id) ?? '')),
        seat: i,
        finalScore: s.score,
        placement: standings[i]!.placement,
        isWinner: standings[i]!.isWinner,
      })),
    }
  }

  // Individual modes — one player per seat.
  const participants = payload.participants!
  const standings = computeStandings(participants.map((p) => p.score))

  return {
    dedupeKey: buildDedupeKey(
      mode,
      participants.map((p) => p.playerId),
    ),
    participantRows: participants.map((p, i) => ({
      playerId: p.playerId,
      seat: i,
      finalScore: p.score,
      placement: standings[i]!.placement,
      isWinner: standings[i]!.isWinner,
    })),
    ratingParticipants: participants.map((p, i) => ({
      playerId: p.playerId,
      placement: standings[i]!.placement,
    })),
    summaryParticipants: participants.map((p, i) => ({
      playerId: p.playerId,
      teamId: null,
      displayName: nameById.get(p.playerId) ?? '',
      seat: i,
      finalScore: p.score,
      placement: standings[i]!.placement,
      isWinner: standings[i]!.isWinner,
    })),
  }
}
