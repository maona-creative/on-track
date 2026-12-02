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
