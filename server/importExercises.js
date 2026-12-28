// One-time (re-runnable) import: node --env-file=.env importExercises.js
// Source: https://github.com/yuhonas/free-exercise-db (public domain)
import pool from './database.js'

const URL_JSON =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'

// Only exercises that count as weekly sets (no stretching, cardio, plyometrics).
const CATEGORIES = ['strength', 'powerlifting', 'strongman']

// Primary muscle = 1. A secondary muscle counts by how much work it really does.
const SECONDARY_FACTOR = {
  glutes: 0.5, hamstrings: 0.5, quadriceps: 0.5, chest: 0.5, shoulders: 0.5,
  triceps: 0.5, biceps: 0.5, lats: 0.5, 'middle back': 0.5, traps: 0.5, adductors: 0.5,
  calves: 0.25, abdominals: 0.25, 'lower back': 0.25, forearms: 0.25, abductors: 0.25,
}

const res = await fetch(URL_JSON)
if (!res.ok) throw new Error(`Download failed: ${res.status}`)
const all = await res.json()
const list = all.filter((e) => CATEGORIES.includes(e.category))

const client = await pool.connect()
try {
  await client.query('BEGIN')
  for (const e of list) {
    // Upsert: re-running updates the row instead of creating a duplicate.
    const { rows } = await client.query(
      `INSERT INTO exercises (source_id, name, equipment, level, mechanic, category, instructions, images)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (source_id) DO UPDATE SET
         name = EXCLUDED.name, equipment = EXCLUDED.equipment, level = EXCLUDED.level,
         mechanic = EXCLUDED.mechanic, category = EXCLUDED.category, instructions = EXCLUDED.instructions,
         images = EXCLUDED.images
       RETURNING id`,
      [e.id, e.name, e.equipment, e.level, e.mechanic, e.category, e.instructions.join('\n'), (e.images ?? []).join('\n')]
    )
    const id = rows[0].id
    // Rebuild the muscles of this exercise from scratch.
    await client.query('DELETE FROM exercise_muscles WHERE exercise_id = $1', [id])
    for (const m of e.primaryMuscles) {
      await client.query('INSERT INTO exercise_muscles VALUES ($1, $2, 1)', [id, m])
    }
    for (const m of e.secondaryMuscles) {
      // ON CONFLICT: a muscle listed as primary and secondary keeps the primary factor.
      await client.query(
        'INSERT INTO exercise_muscles VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [id, m, SECONDARY_FACTOR[m] ?? 0.25]
      )
    }
  }
  await client.query('COMMIT')
  console.log(`Imported ${list.length} exercises`)
} catch (err) {
  await client.query('ROLLBACK')
  throw err
} finally {
  client.release()
  await pool.end()
}
