import express from 'express'
import cors from 'cors'
import bcrypt from 'bcrypt'
import pool from './database.js'

const app = express()
app.use(cors())
app.use(express.json())

// ── Auth ──────────────────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body

  if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email' })
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` })
  }

  try {
    // 10 = cost: how many times bcrypt repeats its work (slow on purpose, against brute force)
    const passwordHash = await bcrypt.hash(password, 10)
    await pool.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2)',
      [email, passwordHash]
    )
    // email_verified and onboarding_completed start as FALSE (column defaults)
    res.status(201).json({ message: 'Registered. Check your email to verify your account.' })
  } catch (err) {
    // 23505 = unique violation: the users_email_lower_idx index caught a duplicate
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already registered' })
    }
    console.error(err)
    res.status(500).json({ error: 'Could not register' })
  }
})

// ── Plans ─────────────────────────────────────────────────────────────────────

app.get('/api/plans', async (req, res) => {
  const plans = await pool.query('SELECT * FROM plans ORDER BY id')
  const exercises = await pool.query('SELECT * FROM plan_exercises ORDER BY order_index')
  const result = plans.rows.map(plan => ({
    ...plan,
    exercises: exercises.rows.filter(e => e.plan_id === plan.id)
  }))
  res.json(result)
})

app.post('/api/plans', async (req, res) => {
  const { name, label, exercises } = req.body
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const plan = await client.query(
      'INSERT INTO plans (name, label) VALUES ($1, $2) RETURNING id',
      [name, label]
    )
    const planId = plan.rows[0].id
    for (const [i, e] of exercises.entries()) {
      await client.query(
        'INSERT INTO plan_exercises (plan_id, exercise_name, muscle_group, order_index, rest_seconds) VALUES ($1, $2, $3, $4, $5)',
        [planId, e.exercise_name, e.muscle_group, i, e.rest_seconds ?? 120]
      )
    }
    await client.query('COMMIT')
    res.json({ id: planId })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'Could not save plan' })
  } finally {
    client.release()
  }
})

app.put('/api/plans/:id', async (req, res) => {
  const { name, label, exercises } = req.body
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('UPDATE plans SET name = $1, label = $2 WHERE id = $3', [name, label, req.params.id])
    await client.query('DELETE FROM plan_exercises WHERE plan_id = $1', [req.params.id])
    for (const [i, e] of exercises.entries()) {
      await client.query(
        'INSERT INTO plan_exercises (plan_id, exercise_name, muscle_group, order_index, rest_seconds) VALUES ($1, $2, $3, $4, $5)',
        [req.params.id, e.exercise_name, e.muscle_group, i, e.rest_seconds ?? 120]
      )
    }
    await client.query('COMMIT')
    res.json({ ok: true })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'Could not update plan' })
  } finally {
    client.release()
  }
})

// Adds ONE exercise at the end of an existing plan (PUT would rewrite the whole plan).
app.post('/api/plans/:id/exercises', async (req, res) => {
  const { exercise_name, muscle_group, rest_seconds } = req.body
  if (!exercise_name || !muscle_group) {
    return res.status(400).json({ error: 'exercise_name and muscle_group are required' })
  }
  // order_index = last position + 1; COALESCE(MAX(...), -1) makes the first exercise 0.
  const result = await pool.query(
    `INSERT INTO plan_exercises (plan_id, exercise_name, muscle_group, order_index, rest_seconds)
     SELECT $1, $2, $3, COALESCE(MAX(order_index), -1) + 1, $4
     FROM plan_exercises WHERE plan_id = $1
     RETURNING *`,
    [req.params.id, exercise_name, muscle_group, rest_seconds ?? 120]
  )
  res.json(result.rows[0])
})

// Removes ONE exercise from a plan. Logged sets stay: they keep the exercise name.
// plan_id in WHERE: an id from another plan cannot be deleted through this plan's URL.
app.delete('/api/plans/:planId/exercises/:id', async (req, res) => {
  const result = await pool.query(
    'DELETE FROM plan_exercises WHERE id = $1 AND plan_id = $2 RETURNING id',
    [req.params.id, req.params.planId]
  )
  if (result.rowCount === 0) return res.status(404).json({ error: 'Exercise not in this plan' })
  res.json({ ok: true })
})

app.delete('/api/plans/:id', async (req, res) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // children first: plan_exercises.plan_id references plans(id)
    await client.query('DELETE FROM plan_exercises WHERE plan_id = $1', [req.params.id])
    await client.query('DELETE FROM plans WHERE id = $1', [req.params.id])
    await client.query('COMMIT')
    res.json({ ok: true })
  } catch (err) {
    await client.query('ROLLBACK')
    console.error(err)
    res.status(500).json({ error: 'Could not delete plan' })
  } finally {
    client.release()
  }
})

// ── Sessions ──────────────────────────────────────────────────────────────────

app.get('/api/sessions', async (req, res) => {
  const { from, to } = req.query
  let query = 'SELECT * FROM sessions'
  const params = []
  if (from && to) {
    query += ' WHERE date BETWEEN $1 AND $2'
    params.push(from, to)
  }
  query += ' ORDER BY date DESC'
  const result = await pool.query(query, params)
  res.json(result.rows)
})

app.post('/api/sessions', async (req, res) => {
  const { date, plan_id, started_at } = req.body
  const result = await pool.query(
    'INSERT INTO sessions (date, plan_id, started_at) VALUES ($1, $2, $3) RETURNING id',
    [date, plan_id || null, started_at]
  )
  res.json({ id: result.rows[0].id })
})

app.put('/api/sessions/:id', async (req, res) => {
  const { finished_at, feeling, notes } = req.body
  await pool.query(
    'UPDATE sessions SET finished_at = COALESCE($1, finished_at), feeling = COALESCE($2, feeling), notes = COALESCE($3, notes) WHERE id = $4',
    [finished_at, feeling, notes, req.params.id]
  )
  res.json({ ok: true })
})

// ── Exercise library ──────────────────────────────────────────────────────────

// Filters (all optional, but give at least muscle or q):
//   ?muscle=chest        only exercises where this muscle is the PRIMARY one (factor = 1)
//   &equipment=dumbbell  exact equipment name from the dataset ("body only" = bodyweight)
//   &q=press             part of the name, upper/lower case ignored
// Each row also lists all its muscles, so the plan builder can show the helpers.
app.get('/api/exercises', async (req, res) => {
  const { muscle, equipment, q } = req.query
  if (!muscle && !q) return res.status(400).json({ error: 'muscle or q is required' })

  const result = await pool.query(
    `SELECT e.id, e.name, e.equipment, e.level, e.mechanic,
            json_agg(json_build_object('muscle', m.muscle, 'factor', m.factor)
                     ORDER BY m.factor DESC) AS muscles
     FROM exercises e
     JOIN exercise_muscles m ON m.exercise_id = e.id
     WHERE ($1::text IS NULL OR EXISTS (
             SELECT 1 FROM exercise_muscles p
             WHERE p.exercise_id = e.id AND p.muscle = $1 AND p.factor = 1))
       AND ($2::text IS NULL OR e.equipment = $2)
       AND ($3::text IS NULL OR e.name ILIKE '%' || $3 || '%')
     GROUP BY e.id
     ORDER BY e.name
     LIMIT 100`,
    [muscle ?? null, equipment ?? null, q ?? null]
  )
  res.json(result.rows)
})

// Instructions for one exercise, found by name (plans and sets store the name, not an id).
app.get('/api/exercise-info/:name', async (req, res) => {
  const result = await pool.query(
    `SELECT e.name, e.equipment, e.level, e.instructions, e.common_mistakes, e.images,
            json_agg(json_build_object('muscle', m.muscle, 'factor', m.factor)
                     ORDER BY m.factor DESC) AS muscles
     FROM exercises e
     JOIN exercise_muscles m ON m.exercise_id = e.id
     WHERE lower(e.name) = lower($1)
     GROUP BY e.id`,
    [req.params.name]
  )
  if (result.rows.length === 0) return res.status(404).json({ error: 'Exercise not found' })
  res.json(result.rows[0])
})

// ── Measurements ──────────────────────────────────────────────────────────────

app.get('/api/measurements', async (req, res) => {
  const result = await pool.query('SELECT * FROM measurements ORDER BY date DESC')
  res.json(result.rows)
})

// One row per date: a second save on the same day updates the row.
// COALESCE keeps the old value when the new one is empty, so saving only
// weight on Monday does not erase Sunday's tape measurements (same date).
app.put('/api/measurements/:date', async (req, res) => {
  const { weight, neck, chest, under_chest, arms, thighs, hips, belly, calf, waist } = req.body
  const result = await pool.query(
    `INSERT INTO measurements (date, weight, neck, chest, under_chest, arms, thighs, hips, belly, calf, waist)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (date) DO UPDATE SET
       weight = COALESCE(EXCLUDED.weight, measurements.weight),
       neck = COALESCE(EXCLUDED.neck, measurements.neck),
       chest = COALESCE(EXCLUDED.chest, measurements.chest),
       under_chest = COALESCE(EXCLUDED.under_chest, measurements.under_chest),
       arms = COALESCE(EXCLUDED.arms, measurements.arms),
       thighs = COALESCE(EXCLUDED.thighs, measurements.thighs),
       hips = COALESCE(EXCLUDED.hips, measurements.hips),
       belly = COALESCE(EXCLUDED.belly, measurements.belly),
       calf = COALESCE(EXCLUDED.calf, measurements.calf),
       waist = COALESCE(EXCLUDED.waist, measurements.waist)
     RETURNING *`,
    [req.params.date, weight ?? null, neck ?? null, chest ?? null, under_chest ?? null, arms ?? null, thighs ?? null, hips ?? null, belly ?? null, calf ?? null, waist ?? null]
  )
  res.json(result.rows[0])
})

// ── Sets ──────────────────────────────────────────────────────────────────────

app.get('/api/sessions/:id/sets', async (req, res) => {
  const result = await pool.query('SELECT * FROM sets WHERE session_id = $1 ORDER BY logged_at', [req.params.id])
  res.json(result.rows)
})

app.post('/api/sessions/:id/sets', async (req, res) => {
  const { exercise_name, muscle_group, is_rehab, weight, weight_label, reps, duration_seconds, rest_seconds, notes, side = 'both' } = req.body
  if (!['both', 'left', 'right'].includes(side)) return res.status(400).json({ error: 'side must be both, left or right' })
  const result = await pool.query(`
    INSERT INTO sets (session_id, exercise_name, muscle_group, is_rehab, weight, weight_label, reps, duration_seconds, rest_seconds, notes, logged_at, side)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING id
  `, [req.params.id, exercise_name, muscle_group, is_rehab ? 1 : 0, weight, weight_label, reps, duration_seconds, rest_seconds, notes, new Date().toISOString(), side])
  res.json({ id: result.rows[0].id })
})

// Only weight and reps can be corrected; the exercise and session stay the same.
app.put('/api/sets/:id', async (req, res) => {
  const { weight, reps } = req.body
  const result = await pool.query(
    'UPDATE sets SET weight = $1, reps = $2 WHERE id = $3 RETURNING id',
    [weight, reps, req.params.id]
  )
  if (result.rowCount === 0) return res.status(404).json({ error: 'Set not found' })
  res.json({ id: result.rows[0].id })
})

app.delete('/api/sets/:id', async (req, res) => {
  await pool.query('DELETE FROM sets WHERE id = $1', [req.params.id])
  res.json({ ok: true })
})

// ── Progress & volume ─────────────────────────────────────────────────────────

app.get('/api/volume', async (req, res) => {
  const { from, to } = req.query
  // COUNT(*) is a bigint in Postgres and pg returns it as a string, so cast to int
  const result = await pool.query(`
    SELECT muscle_group, COUNT(*)::int AS sets
    FROM sets
    JOIN sessions ON sets.session_id = sessions.id
    WHERE sets.is_rehab = 0 AND sessions.date BETWEEN $1 AND $2
    GROUP BY muscle_group
  `, [from, to])
  res.json(result.rows)
})

// Weekly sets per MUSCLE (not per muscle_group text), with secondary muscles counted by factor:
// a squat adds 1 to quadriceps, 0.5 to glutes ... A left or right set counts half,
// because left + right together are one set. ?from=2026-12-20&to=2026-12-26 (Sunday-Saturday)
app.get('/api/weekly-volume', async (req, res) => {
  const { from, to } = req.query
  if (!from || !to) return res.status(400).json({ error: 'from and to are required' })
  const result = await pool.query(`
    SELECT m.muscle,
           SUM(m.factor * CASE WHEN s.side = 'both' THEN 1 ELSE 0.5 END)::float AS sets
    FROM sets s
    JOIN sessions se ON se.id = s.session_id
    JOIN exercises e ON lower(e.name) = lower(s.exercise_name)
    JOIN exercise_muscles m ON m.exercise_id = e.id
    WHERE s.is_rehab = 0 AND se.date BETWEEN $1 AND $2
    GROUP BY m.muscle
    ORDER BY m.muscle
  `, [from, to])
  res.json(result.rows)
})

app.get('/api/progress/:exercise', async (req, res) => {
  const result = await pool.query(`
    SELECT sets.*, sessions.date
    FROM sets
    JOIN sessions ON sets.session_id = sessions.id
    WHERE sets.exercise_name = $1
    ORDER BY sessions.date ASC
  `, [req.params.exercise])
  res.json(result.rows)
})

// ?before=YYYY-MM-DD skips that day and later, so today's sets don't count as "last time"
app.get('/api/last-performance/:exercise', async (req, res) => {
  const { before } = req.query
  if (!before) return res.status(400).json({ error: 'before is required' })

  const sessionResult = await pool.query(`
    SELECT sessions.id, sessions.date
    FROM sets
    JOIN sessions ON sets.session_id = sessions.id
    WHERE sets.exercise_name = $1 AND sessions.date < $2
    ORDER BY sessions.date DESC, sets.logged_at DESC
    LIMIT 1
  `, [req.params.exercise, before])

  const session = sessionResult.rows[0]
  if (!session) return res.json(null)

  const setsResult = await pool.query(`
    SELECT * FROM sets
    WHERE session_id = $1 AND exercise_name = $2
    ORDER BY logged_at
  `, [session.id, req.params.exercise])

  res.json({ date: session.date, sets: setsResult.rows })
})

// ── Export CSV ────────────────────────────────────────────────────────────────

app.get('/api/export/sets', async (req, res) => {
  const result = await pool.query(`
    SELECT sessions.date, sets.*
    FROM sets
    JOIN sessions ON sets.session_id = sessions.id
    ORDER BY sessions.date, sets.logged_at
  `)
  const rows = result.rows

  const headers = ['date', 'exercise_name', 'muscle_group', 'is_rehab', 'weight', 'weight_label', 'reps', 'duration_seconds', 'rest_seconds', 'notes']
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => JSON.stringify(r[h] ?? '')).join(','))
  ].join('\n')

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="on-track-sets.csv"')
  res.send(csv)
})

// ── Start ─────────────────────────────────────────────────────────────────────

const PORT = 3001
app.listen(PORT, '0.0.0.0', () => {
  console.log(`on-track server running on http://localhost:${PORT}`)
})
