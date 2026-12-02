import pg from 'pg'

// One pool for the whole server. DATABASE_URL comes from server/.env
// (loaded by `node --env-file=.env`), so no password lives in the code.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

await pool.query(`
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
`)

// ── Seed ──────────────────────────────────────────────────────────────────────
// Runs on every start, but inserts only when the plans table is empty.

const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM plans')

if (rows[0].count === 0) {
  // A transaction needs ONE connection for all its queries, so we borrow a client from the pool.
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const plan = await client.query(
      'INSERT INTO plans (name, label) VALUES ($1, $2) RETURNING id',
      ['Plan A', 'Fullbody']
    )
    const planId = plan.rows[0].id
    const exercises = [
      ['Lateral raise', 'shoulders'],
      ['Overhead triceps extension', 'triceps'],
      ['Bent-over row', 'back'],
      ['Push-up', 'chest'],
      ['Single-leg RDL', 'hamstrings'],
      ['Bulgarian split squat', 'quads'],
      ['Dead bug', 'core'],
    ]
    for (const [i, [name, muscle]] of exercises.entries()) {
      await client.query(
        'INSERT INTO plan_exercises (plan_id, exercise_name, muscle_group, order_index) VALUES ($1, $2, $3, $4)',
        [planId, name, muscle, i]
      )
    }
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export default pool
