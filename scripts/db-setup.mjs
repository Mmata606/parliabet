import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const statements = [
  `CREATE TABLE IF NOT EXISTS public.users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text NOT NULL,
    password_hash text NOT NULL,
    role text NOT NULL DEFAULT 'member',
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS public.sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS public.leagues (
    id serial PRIMARY KEY,
    name text NOT NULL UNIQUE,
    is_demo boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS public.teams (
    id serial PRIMARY KEY,
    name text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS public.matches (
    id serial PRIMARY KEY,
    league_id integer NOT NULL,
    home_team_id integer NOT NULL,
    away_team_id integer NOT NULL,
    kickoff timestamptz NOT NULL,
    home_goals integer,
    away_goals integer,
    home_odds numeric(8,3),
    draw_odds numeric(8,3),
    away_odds numeric(8,3),
    is_demo boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (home_team_id <> away_team_id),
    CHECK ((home_goals IS NULL) = (away_goals IS NULL)),
    CHECK (home_goals IS NULL OR (home_goals >= 0 AND away_goals >= 0))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS matches_unique_fixture
    ON public.matches (league_id, home_team_id, away_team_id, ((kickoff AT TIME ZONE 'Africa/Johannesburg')::date))`,
  `CREATE INDEX IF NOT EXISTS matches_kickoff_idx ON public.matches (kickoff)`,
  `CREATE TABLE IF NOT EXISTS public.indicator_presets (
    id serial PRIMARY KEY,
    user_id uuid NOT NULL,
    name text NOT NULL,
    config jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS public.predictions (
    id serial PRIMARY KEY,
    match_id integer NOT NULL,
    user_id uuid NOT NULL,
    outcome text NOT NULL CHECK (outcome IN ('home', 'draw', 'away')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (match_id, user_id)
  )`,
]

const client = await pool.connect()
try {
  for (const sql of statements) {
    await client.query(sql)
    console.log('ok:', sql.split('\n')[0].slice(0, 70))
  }
} finally {
  client.release()
  await pool.end()
}
