import pg from 'pg'
import { readFile } from 'node:fs/promises'

// One pool for the whole server. DATABASE_URL comes from server/.env
// (loaded by `node --env-file=.env`), so no password lives in the code.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

// The tables are defined in schema.sql (single source of truth).
const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
await pool.query(schema)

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
      ['Lateral raise', 'shoulders', 90],
      ['Overhead triceps extension', 'triceps', 90],
      ['Single-arm row', 'back', 150],
      ['Push-up', 'chest', 120],
      ['Single-leg RDL', 'hamstrings', 150],
      ['Bulgarian split squat', 'quads', 180],
      ['Dead bug', 'core', 60],
    ]
    for (const [i, [name, muscle, rest]] of exercises.entries()) {
      await client.query(
        'INSERT INTO plan_exercises (plan_id, exercise_name, muscle_group, order_index, rest_seconds) VALUES ($1, $2, $3, $4, $5)',
        [planId, name, muscle, i, rest]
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
