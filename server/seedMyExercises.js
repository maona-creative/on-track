// Our own exercises that are not in free-exercise-db (or have another name there).
// Re-runnable: node --env-file=.env seedMyExercises.js
// Names must be exactly the names used in plans and logged sets.
// instructions: steps separated by a new line. commonMistakes: short sentences.
// Muscles: [muscle, factor]  1 = primary, 0.5 = real helper, 0.25 = small helper.
import pool from './database.js'

const MY_EXERCISES = [
  { name: 'Lateral raise',
    instructions: 'Stand tall with a dumbbell in each hand at your sides, a slight bend in the elbows.\nRaise your arms out to the sides until they are about shoulder height.\nPause for a moment, then lower slowly in 2-3 seconds.',
    commonMistakes: 'Swinging the body to lift the weight. Lifting above shoulder height with shrugged shoulders. Dropping the weights fast.', equipment: 'dumbbell', mechanic: 'isolation',
    muscles: [['shoulders', 1]] },
  { name: 'Overhead triceps extension',
    instructions: 'Hold one dumbbell with both hands overhead, arms straight.\nKeep the upper arms close to your ears and bend only at the elbows, lowering the weight behind your head.\nStraighten the arms back to the start.',
    commonMistakes: 'Elbows flaring out to the sides. Arching the lower back. Moving the upper arms instead of only the forearms.', equipment: 'dumbbell', mechanic: 'isolation',
    muscles: [['triceps', 1]] },
  { name: 'Single-arm row',
    instructions: 'Support yourself with one hand (and a knee, if you like) on a sofa or bench, back flat and almost parallel to the floor. Hold a dumbbell in the other hand, arm hanging straight down.\nKeep the elbow close to your body and pull the dumbbell up toward your hip.\nPause for a moment, then lower slowly until the arm is straight. Finish all reps, then switch sides.',
    commonMistakes: 'Rounding the back. Twisting the torso to swing the weight up. Letting the elbow flare out instead of staying close to the body. Pulling with the arm and shrugging instead of pulling the elbow back.', equipment: 'dumbbell', mechanic: 'compound',
    muscles: [['lats', 1], ['middle back', 0.5], ['biceps', 0.5], ['lower back', 0.25]] },
  { name: 'Push-up',
    instructions: 'Place your hands slightly wider than the shoulders, body in one straight line from head to heels.\nLower your chest toward the floor with the elbows at about 45 degrees to the body.\nPress back up until the arms are straight.',
    commonMistakes: 'Hips sagging or sticking up. Elbows flaring out to 90 degrees. Not going down far enough.', equipment: 'body only', mechanic: 'compound',
    muscles: [['chest', 1], ['triceps', 0.5], ['shoulders', 0.5], ['abdominals', 0.25]] },
  { name: 'Single-leg RDL',
    instructions: 'Stand on one leg with a slight bend in the knee, a dumbbell in the opposite or the same hand.\nHinge at the hip, send the free leg back and lower the weight along the standing leg, back flat.\nPush the hip forward to stand up again.',
    commonMistakes: 'Rounding the back. Turning the hips open instead of keeping them square. Bending the knee into a squat.', equipment: 'dumbbell', mechanic: 'compound',
    muscles: [['hamstrings', 1], ['glutes', 0.5], ['lower back', 0.25]] },
  { name: 'Bulgarian split squat',
    instructions: 'Stand a step or two in front of a bench and put the top of one foot on it behind you. Hold dumbbells at your sides.\nLean the torso forward from the hips, back flat. This puts more work on the glutes.\nLower straight down until the front thigh is about parallel to the floor.\nPush through the front heel to stand up.',
    commonMistakes: 'Standing too close to the bench, so the knee goes far over the toes. Rounding the back when leaning forward. Pushing off with the back foot.', equipment: 'dumbbell', mechanic: 'compound',
    muscles: [['quadriceps', 1], ['glutes', 1], ['hamstrings', 0.25], ['adductors', 0.25]] },
  { name: 'Dumbbell chest fly press',
    instructions: 'Lie on a bench with a dumbbell in each hand over your chest.\nOpen the arms wide in a fly with a soft bend in the elbows, then bring the weights back together.\nFinish by pressing the dumbbells up, as in a chest press.',
    commonMistakes: 'Straight arms in the fly. Lowering too deep and straining the shoulders. Lifting the hips off the bench.', equipment: 'dumbbell', mechanic: 'compound',
    muscles: [['chest', 1], ['shoulders', 0.5], ['triceps', 0.25]] },
  { name: 'Biceps curl',
    instructions: 'Stand with a dumbbell in each hand, arms at your sides, palms forward.\nCurl the weights up by bending only the elbows.\nLower slowly in 2-3 seconds.',
    commonMistakes: 'Swinging the body. Letting the elbows drift forward. Dropping the weight fast.', equipment: 'dumbbell', mechanic: 'isolation',
    muscles: [['biceps', 1], ['forearms', 0.25]] },
  { name: 'Hip thrust',
    instructions: 'Sit on the floor with your upper back against a bench, feet flat, knees bent. Put a weight on your hips if you use one.\nPush through the heels and lift your hips until the body is a straight line from shoulders to knees.\nSqueeze the glutes at the top, then lower with control.',
    commonMistakes: 'Arching the lower back at the top instead of squeezing the glutes. Feet too far away or too close. Pushing with the toes.', equipment: 'body only', mechanic: 'compound',
    muscles: [['glutes', 1], ['hamstrings', 0.5]] },
]

const client = await pool.connect()
try {
  await client.query('BEGIN')
  for (const e of MY_EXERCISES) {
    const sourceId = 'custom-' + e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    // The same name from the dataset: leave it alone, two rows with one name would count every set twice.
    const fromDataset = await client.query(
      'SELECT 1 FROM exercises WHERE lower(name) = lower($1) AND source_id <> $2', [e.name, sourceId])
    if (fromDataset.rowCount > 0) { console.log(`skip (in dataset): ${e.name}`); continue }

    // Our own exercise: insert it, or update it, so a changed factor in this file takes effect.
    const { rows } = await client.query(
      `INSERT INTO exercises (source_id, name, equipment, mechanic, category, instructions, common_mistakes)
       VALUES ($1, $2, $3, $4, 'strength', $5, $6)
       ON CONFLICT (source_id) DO UPDATE SET equipment = EXCLUDED.equipment, mechanic = EXCLUDED.mechanic,
         instructions = EXCLUDED.instructions, common_mistakes = EXCLUDED.common_mistakes
       RETURNING id`,
      [sourceId, e.name, e.equipment, e.mechanic, e.instructions, e.commonMistakes]
    )
    await client.query('DELETE FROM exercise_muscles WHERE exercise_id = $1', [rows[0].id])
    for (const [muscle, factor] of e.muscles) {
      await client.query('INSERT INTO exercise_muscles VALUES ($1, $2, $3)', [rows[0].id, muscle, factor])
    }
    console.log(`saved: ${e.name}`)
  }
  await client.query('COMMIT')
} catch (err) {
  await client.query('ROLLBACK')
  throw err
} finally {
  client.release()
  await pool.end()
}
