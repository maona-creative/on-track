-- on-track schema (PostgreSQL)
-- Safe to run many times: every statement uses IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS plans (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  label TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS plan_exercises (
  id SERIAL PRIMARY KEY,
  plan_id INTEGER NOT NULL REFERENCES plans(id),
  exercise_name TEXT NOT NULL,
  muscle_group TEXT NOT NULL,
  order_index INTEGER NOT NULL
);

-- Default rest after a set of this exercise (legs ~180, arms ~90).
ALTER TABLE plan_exercises ADD COLUMN IF NOT EXISTS rest_seconds INTEGER NOT NULL DEFAULT 120;

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  date TEXT NOT NULL,
  plan_id INTEGER,
  started_at TEXT,
  finished_at TEXT,
  feeling TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS sets (
  id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES sessions(id),
  exercise_name TEXT NOT NULL,
  muscle_group TEXT NOT NULL,
  is_rehab INTEGER DEFAULT 0,
  weight REAL,
  weight_label TEXT,
  reps TEXT NOT NULL,
  duration_seconds INTEGER,
  rest_seconds INTEGER,
  notes TEXT,
  logged_at TEXT NOT NULL
);

-- Which side was trained: both arms/legs together, or one side at a time.
ALTER TABLE sets ADD COLUMN IF NOT EXISTS side TEXT NOT NULL DEFAULT 'both'
  CHECK (side IN ('both', 'left', 'right'));

-- ── Body measurements ────────────────────────────────────────────────────────
-- One row per day. Weight is daily; tape measurements (cm) are optional (NULL).

CREATE TABLE IF NOT EXISTS measurements (
  id SERIAL PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  weight REAL,
  neck REAL,
  chest REAL,
  under_chest REAL,
  arms REAL,
  thighs REAL
);

-- hips, belly and calf were added later: the table already exists, so IF NOT EXISTS above would skip it.
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS hips REAL;
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS belly REAL;
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS calf REAL;
-- waist = narrowest point of the torso; belly = at the navel
ALTER TABLE measurements ADD COLUMN IF NOT EXISTS waist REAL;

-- ── Auth ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  -- NULL for users who sign in only with Google
  password_hash TEXT,
  google_id TEXT UNIQUE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  -- one-time tokens: store only the hash, send the raw token by email
  verification_token_hash TEXT,
  verification_expires_at TIMESTAMPTZ,
  reset_token_hash TEXT,
  reset_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Added after the table first existed, so it needs ALTER (CREATE ... IF NOT EXISTS
-- skips a table that is already there). FALSE = user still has to do onboarding.
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;

-- Emails are unique regardless of upper/lower case (Anna@x.com = anna@x.com)
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- hash of the token, never the token itself
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS refresh_tokens_user_id_idx ON refresh_tokens (user_id);

-- ── Exercise library ─────────────────────────────────────────────────────────
-- Imported from free-exercise-db (public domain) by importExercises.js.

CREATE TABLE IF NOT EXISTS exercises (
  id SERIAL PRIMARY KEY,
  -- id from the dataset; UNIQUE lets the import run many times without duplicates
  source_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  equipment TEXT,
  level TEXT,
  mechanic TEXT,
  category TEXT,
  instructions TEXT,
  -- our own text, the dataset does not have it
  common_mistakes TEXT
);

-- Photo paths from the dataset, one per line ("3_4_Sit-Up/0.jpg"); the client builds the URL.
ALTER TABLE exercises ADD COLUMN IF NOT EXISTS images TEXT;

-- Many-to-many: one exercise trains several muscles, one muscle is trained by many exercises.
-- factor: 1 = primary, 0.5 / 0.25 = secondary (counts less in the weekly sets).
CREATE TABLE IF NOT EXISTS exercise_muscles (
  exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  muscle TEXT NOT NULL,
  factor REAL NOT NULL,
  PRIMARY KEY (exercise_id, muscle)
);
