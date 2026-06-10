/* ===========================================================================
 * schema.ts — Drizzle schema (source of truth for the Pongstone DB)
 *
 * Postgres (Neon). One module exports every table, enum, relation, and the
 * row/insert types. `pnpm db:generate` diffs this against
 * server/database/migrations/ to emit the next SQL migration.
 *
 * Domain shape (see .claude/project-planning/project-kickoff.md §2):
 *   users ──< oauth_accounts                  (auth identities, multi-provider)
 *   users ──< league_memberships >── leagues  (role: commissioner | member)
 *   leagues ──< players (roster; userId set once "claimed")
 *   leagues ──< teams ──< team_members >── players   (Sapphire doubles pairs)
 *   leagues ──< games ──< game_participants (player XOR team; seat; score)
 *                    └──< rally_events       (live games: the possession log)
 *   leagues ──< ratings (Glicko-2 per player|team per mode → clarity grade)
 *
 * Conventions (match earshot): uuid PKs (defaultRandom), timestamptz
 * created/updated, explicit FKs, named indexes/uniques, $infer* type exports.
 * ========================================================================= */

import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

// ---------------------------------------------------------------------------
// Enums — Postgres native enums. Values are the wire format the app uses.
// ---------------------------------------------------------------------------

/** Game modes, gem-named. Opal=1v1, Sapphire=2v2 teams, Peridot=1v1v1. */
export const gameMode = pgEnum('game_mode', ['opal', 'sapphire', 'peridot'])

/** Lifecycle of a game row. Retroactive games are created `completed`. */
export const gameStatus = pgEnum('game_status', ['in_progress', 'completed', 'abandoned'])

/** How the game was recorded — drives whether a rally log is expected. */
export const captureType = pgEnum('capture_type', ['live', 'retroactive'])

/** A user's role within a single league. */
export const leagueRole = pgEnum('league_role', ['commissioner', 'member'])

/** OIDC providers we support. */
export const authProvider = pgEnum('auth_provider', ['google', 'github'])

/** Possession-level event types in a live game's rally log. */
export const rallyEventType = pgEnum('rally_event_type', [
  'point', // a point was scored (scoringParticipantId set)
  'let', // serve touched the net — voided, re-serve
  'airball', // whiffed contact
  'fault', // illegal serve / other fault
  'timeout',
])

/** GIA clarity ladder — the headline rank, best→worst. See 4 Cs (§3). */
export const clarityGrade = pgEnum('clarity_grade', ['FL', 'IF', 'VVS', 'VS', 'SI', 'I'])

// ---------------------------------------------------------------------------
// Users — one row per authenticated account (Google/GitHub OIDC).
//
// A User is the *person*. Their participation in any given league is a
// `players` row (see below) — which may exist before the person ever signs in.
// ---------------------------------------------------------------------------

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  /** Chosen handle, unique once set. Null until the user picks one. */
  username: text('username').unique(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  /** Always present — falls back to provider name/email local-part on signup. */
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// OAuth accounts — links a user to one or more provider identities.
//
// nuxt-auth-utils keeps the *session* in a sealed cookie (no DB session table
// needed); we persist the identity link here so the same person who signs in
// with Google today and GitHub tomorrow resolves to one User.
// ---------------------------------------------------------------------------

export const oauthAccounts = pgTable(
  'oauth_accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: authProvider('provider').notNull(),
    /** The provider's stable subject id (`sub` / numeric id). */
    providerAccountId: text('provider_account_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One identity per (provider, account) — the login lookup key.
    unique('oauth_accounts_provider_account_uq').on(t.provider, t.providerAccountId),
    index('oauth_accounts_user_id_idx').on(t.userId),
  ],
)

// ---------------------------------------------------------------------------
// Leagues — the group everything is scoped to. The aggregate root: deleting a
// league cascades to its members, players, teams, games, and ratings.
// ---------------------------------------------------------------------------

export const leagues = pgTable('leagues', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** URL-safe identifier for routes (e.g. /l/gia-carlsbad). Unique. */
  slug: text('slug').notNull().unique(),
  /**
   * Shareable invite token — members join via /join/<token>. DB-generated so
   * existing rows backfill on migration; rotate by updating this column.
   */
  inviteToken: text('invite_token')
    .notNull()
    .unique()
    .default(sql`gen_random_uuid()::text`),
  description: text('description'),
  createdBy: uuid('created_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// League memberships — which authenticated users belong to a league, and their
// role. Distinct from `players`: this gates *permissions* (commissioner vs
// member); `players` are the *roster* (which may include unclaimed people).
// ---------------------------------------------------------------------------

export const leagueMemberships = pgTable(
  'league_memberships',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: leagueRole('role').notNull().default('member'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('league_memberships_league_user_uq').on(t.leagueId, t.userId),
    index('league_memberships_user_id_idx').on(t.userId),
    index('league_memberships_league_id_idx').on(t.leagueId),
  ],
)

// ---------------------------------------------------------------------------
// Players — a roster entry *within a league*. The core User/Player split:
// a commissioner can create a player (unclaimed, userId null) before that
// person signs in; the row is later "claimed" by setting userId. A given User
// has at most one player per league.
// ---------------------------------------------------------------------------

export const players = pgTable(
  'players',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    /** Null while unclaimed; set to the User who claims this roster entry. */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    /** Roster display name — works for unclaimed "ghost" players too. */
    displayName: text('display_name').notNull(),
    /** Soft-delete: keep game history intact when a player leaves. */
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // A user claims at most one roster entry per league (partial — unclaimed
    // rows have null userId and are exempt).
    uniqueIndex('players_league_user_uq')
      .on(t.leagueId, t.userId)
      .where(sql`${t.userId} is not null`),
    index('players_league_id_idx').on(t.leagueId),
  ],
)

// ---------------------------------------------------------------------------
// Teams — a Sapphire (doubles) pairing within a league, with an optional alias.
// Membership is two `team_members` rows (enforced =2 at the API layer).
// ---------------------------------------------------------------------------

export const teams = pgTable(
  'teams',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    /** Optional team alias (e.g. "The Carat Crushers"). */
    name: text('name'),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('teams_league_id_idx').on(t.leagueId)],
)

export const teamMembers = pgTable(
  'team_members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    teamId: uuid('team_id')
      .notNull()
      .references(() => teams.id, { onDelete: 'cascade' }),
    playerId: uuid('player_id')
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
  },
  (t) => [
    unique('team_members_team_player_uq').on(t.teamId, t.playerId),
    index('team_members_player_id_idx').on(t.playerId),
  ],
)

// ---------------------------------------------------------------------------
// Games — one row per match. One schema, three shapes (discriminated on
// `mode`). Participants + their seats/scores live in `game_participants`; live
// games additionally have a `rally_events` log.
//
// Dedup/atomicity: a normalized `dedupeKey` (sorted participant identity +
// mode) plus an EXCLUDE constraint added in a follow-up migration prevents two
// games with the same key from being logged within 5 minutes of each other.
// ---------------------------------------------------------------------------

export const games = pgTable(
  'games',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    mode: gameMode('mode').notNull(),
    status: gameStatus('status').notNull().default('in_progress'),
    capture: captureType('capture').notNull(),
    /** 11 or 21. Stored so per-game rules survive league setting changes. */
    targetScore: integer('target_score').notNull().default(11),
    winByTwo: boolean('win_by_two').notNull().default(true),
    /** Sorted participant identity + mode; the dedup discriminator. */
    dedupeKey: text('dedupe_key').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    /** Live-game run time, ms. Null for retroactive. */
    durationMs: integer('duration_ms'),
    notes: text('notes'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('games_league_started_idx').on(t.leagueId, t.startedAt),
    index('games_league_mode_idx').on(t.leagueId, t.mode),
    index('games_status_idx').on(t.status),
  ],
)

// ---------------------------------------------------------------------------
// Game participants — polymorphic: a participant is a player (Opal/Peridot) OR
// a team (Sapphire), never both. `seat` orders sides (0/1 for Opal/Sapphire,
// 0/1/2 for Peridot rotation). `placement` (1st/2nd/3rd) feeds the rating
// engine — especially Peridot's 3-way result.
// ---------------------------------------------------------------------------

export const gameParticipants = pgTable(
  'game_participants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    playerId: uuid('player_id').references(() => players.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }),
    /** Side/rotation order within the game. Unique per game. */
    seat: integer('seat').notNull(),
    /** Final points for this participant (set when completed). */
    finalScore: integer('final_score'),
    /** 1 = winner. Feeds Peridot's 3-way placement and ratings. */
    placement: integer('placement'),
    isWinner: boolean('is_winner').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Exactly one of player / team is set (polymorphic XOR).
    check(
      'game_participants_player_xor_team',
      sql`(${t.playerId} is not null) <> (${t.teamId} is not null)`,
    ),
    unique('game_participants_game_seat_uq').on(t.gameId, t.seat),
    index('game_participants_game_id_idx').on(t.gameId),
    index('game_participants_player_id_idx').on(t.playerId),
    index('game_participants_team_id_idx').on(t.teamId),
  ],
)

// ---------------------------------------------------------------------------
// Rally events — the event-sourced log for LIVE games. One row per possession.
// Box score, run-time, and advanced stats are projections over this log.
// Retroactive games store only the final score (no rows here).
// ---------------------------------------------------------------------------

export const rallyEvents = pgTable(
  'rally_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    gameId: uuid('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    /** 1-based order within the game. Unique per game. */
    sequence: integer('sequence').notNull(),
    type: rallyEventType('type').notNull(),
    /** Who scored (point events). Null for lets/airballs/faults/timeouts. */
    scoringParticipantId: uuid('scoring_participant_id').references(() => gameParticipants.id, {
      onDelete: 'cascade',
    }),
    /** Who served this rally. */
    servingParticipantId: uuid('serving_participant_id').references(() => gameParticipants.id, {
      onDelete: 'cascade',
    }),
    /** Optional running score / extra stats snapshot for fast box-score render. */
    metadata: jsonb('metadata'),
    /** Wall-clock of the event — powers pacing/timing stats. */
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('rally_events_game_sequence_uq').on(t.gameId, t.sequence),
    index('rally_events_game_id_idx').on(t.gameId),
  ],
)

// ---------------------------------------------------------------------------
// Ratings — Glicko-2 state per (player|team, mode), league-scoped. The headline
// `clarityGrade` is denormalized off the rating for fast leaderboards; the full
// 4 Cs "Pongstone Report" is computed in the app layer (§3 of the kickoff doc).
// ---------------------------------------------------------------------------

export const ratings = pgTable(
  'ratings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leagueId: uuid('league_id')
      .notNull()
      .references(() => leagues.id, { onDelete: 'cascade' }),
    playerId: uuid('player_id').references(() => players.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'cascade' }),
    mode: gameMode('mode').notNull(),
    /** Glicko-2 rating (μ). */
    rating: doublePrecision('rating').notNull().default(1500),
    /** Glicko-2 rating deviation (φ / RD) — confidence; lower = more certain. */
    ratingDeviation: doublePrecision('rating_deviation').notNull().default(350),
    /** Glicko-2 volatility (σ). */
    volatility: doublePrecision('volatility').notNull().default(0.06),
    gamesPlayed: integer('games_played').notNull().default(0),
    /** Count of games this player/team won (for leaderboard win rate). */
    wins: integer('wins').notNull().default(0),
    peakRating: doublePrecision('peak_rating'),
    /** Denormalized headline rank, recomputed on each rating update. */
    grade: clarityGrade('grade'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('ratings_player_xor_team', sql`(${t.playerId} is not null) <> (${t.teamId} is not null)`),
    uniqueIndex('ratings_league_player_mode_uq')
      .on(t.leagueId, t.playerId, t.mode)
      .where(sql`${t.playerId} is not null`),
    uniqueIndex('ratings_league_team_mode_uq')
      .on(t.leagueId, t.teamId, t.mode)
      .where(sql`${t.teamId} is not null`),
    // Leaderboard: top of a league for a mode.
    index('ratings_league_mode_rating_idx').on(t.leagueId, t.mode, t.rating),
  ],
)

// ---------------------------------------------------------------------------
// Relations — enable the relational query API (db.query.*.findMany({ with })).
// ---------------------------------------------------------------------------

export const usersRelations = relations(users, ({ many }) => ({
  oauthAccounts: many(oauthAccounts),
  memberships: many(leagueMemberships),
  players: many(players),
}))

export const oauthAccountsRelations = relations(oauthAccounts, ({ one }) => ({
  user: one(users, { fields: [oauthAccounts.userId], references: [users.id] }),
}))

export const leaguesRelations = relations(leagues, ({ one, many }) => ({
  creator: one(users, { fields: [leagues.createdBy], references: [users.id] }),
  memberships: many(leagueMemberships),
  players: many(players),
  teams: many(teams),
  games: many(games),
  ratings: many(ratings),
}))

export const leagueMembershipsRelations = relations(leagueMemberships, ({ one }) => ({
  league: one(leagues, { fields: [leagueMemberships.leagueId], references: [leagues.id] }),
  user: one(users, { fields: [leagueMemberships.userId], references: [users.id] }),
}))

export const playersRelations = relations(players, ({ one, many }) => ({
  league: one(leagues, { fields: [players.leagueId], references: [leagues.id] }),
  user: one(users, { fields: [players.userId], references: [users.id] }),
  teamMemberships: many(teamMembers),
  participations: many(gameParticipants),
  ratings: many(ratings),
}))

export const teamsRelations = relations(teams, ({ one, many }) => ({
  league: one(leagues, { fields: [teams.leagueId], references: [leagues.id] }),
  members: many(teamMembers),
  participations: many(gameParticipants),
  ratings: many(ratings),
}))

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  team: one(teams, { fields: [teamMembers.teamId], references: [teams.id] }),
  player: one(players, { fields: [teamMembers.playerId], references: [players.id] }),
}))

export const gamesRelations = relations(games, ({ one, many }) => ({
  league: one(leagues, { fields: [games.leagueId], references: [leagues.id] }),
  participants: many(gameParticipants),
  rallyEvents: many(rallyEvents),
}))

export const gameParticipantsRelations = relations(gameParticipants, ({ one }) => ({
  game: one(games, { fields: [gameParticipants.gameId], references: [games.id] }),
  player: one(players, { fields: [gameParticipants.playerId], references: [players.id] }),
  team: one(teams, { fields: [gameParticipants.teamId], references: [teams.id] }),
}))

export const rallyEventsRelations = relations(rallyEvents, ({ one }) => ({
  game: one(games, { fields: [rallyEvents.gameId], references: [games.id] }),
  scoringParticipant: one(gameParticipants, {
    fields: [rallyEvents.scoringParticipantId],
    references: [gameParticipants.id],
    relationName: 'scoringParticipant',
  }),
  servingParticipant: one(gameParticipants, {
    fields: [rallyEvents.servingParticipantId],
    references: [gameParticipants.id],
    relationName: 'servingParticipant',
  }),
}))

export const ratingsRelations = relations(ratings, ({ one }) => ({
  league: one(leagues, { fields: [ratings.leagueId], references: [leagues.id] }),
  player: one(players, { fields: [ratings.playerId], references: [players.id] }),
  team: one(teams, { fields: [ratings.teamId], references: [teams.id] }),
}))

// ---------------------------------------------------------------------------
// Row / insert types — import these instead of re-deriving $infer* at callsites.
// ---------------------------------------------------------------------------

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type OauthAccount = typeof oauthAccounts.$inferSelect
export type NewOauthAccount = typeof oauthAccounts.$inferInsert
export type League = typeof leagues.$inferSelect
export type NewLeague = typeof leagues.$inferInsert
export type LeagueMembership = typeof leagueMemberships.$inferSelect
export type NewLeagueMembership = typeof leagueMemberships.$inferInsert
export type Player = typeof players.$inferSelect
export type NewPlayer = typeof players.$inferInsert
export type Team = typeof teams.$inferSelect
export type NewTeam = typeof teams.$inferInsert
export type TeamMember = typeof teamMembers.$inferSelect
export type NewTeamMember = typeof teamMembers.$inferInsert
export type Game = typeof games.$inferSelect
export type NewGame = typeof games.$inferInsert
export type GameParticipant = typeof gameParticipants.$inferSelect
export type NewGameParticipant = typeof gameParticipants.$inferInsert
export type RallyEvent = typeof rallyEvents.$inferSelect
export type NewRallyEvent = typeof rallyEvents.$inferInsert
export type Rating = typeof ratings.$inferSelect
export type NewRating = typeof ratings.$inferInsert
