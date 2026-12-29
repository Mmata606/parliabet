import { sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('member'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const leagues = pgTable('leagues', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const teams = pgTable('teams', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const matches = pgTable(
  'matches',
  {
    id: serial('id').primaryKey(),
    leagueId: integer('league_id').notNull(),
    homeTeamId: integer('home_team_id').notNull(),
    awayTeamId: integer('away_team_id').notNull(),
    kickoff: timestamp('kickoff', { withTimezone: true }).notNull(),
    homeGoals: integer('home_goals'),
    awayGoals: integer('away_goals'),
    homeOdds: numeric('home_odds', { precision: 8, scale: 3 }),
    drawOdds: numeric('draw_odds', { precision: 8, scale: 3 }),
    awayOdds: numeric('away_odds', { precision: 8, scale: 3 }),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('matches_unique_fixture').on(
      table.leagueId,
      table.homeTeamId,
      table.awayTeamId,
      sql`((kickoff AT TIME ZONE 'Africa/Johannesburg')::date)`,
    ),
    index('matches_kickoff_idx').on(table.kickoff),
  ],
)

export const indicatorPresets = pgTable('indicator_presets', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  name: text('name').notNull(),
  config: jsonb('config').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const predictions = pgTable(
  'predictions',
  {
    id: serial('id').primaryKey(),
    matchId: integer('match_id').notNull(),
    userId: uuid('user_id').notNull(),
    outcome: text('outcome').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique('predictions_match_user_unique').on(table.matchId, table.userId)],
)
