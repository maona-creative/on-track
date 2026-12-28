# On Track

A mobile-first workout tracker for strength training. A plan is a weekly pool of exercises. At each workout the user picks what to do today, logs every set, and sees how many sets each muscle has received.

**Stack:** React · Vite · Tailwind CSS · Express · PostgreSQL

> **Status:** work in progress, built as a single-user app. Authentication (register, login, JWT) is partly built but not enabled, so the API is open. Do not expose it to the public internet. See [Roadmap](#roadmap).

## Features

### Workout
- One exercise per screen, built for a phone with no scrolling. The exercise name opens a list to jump to any exercise.
- Log sets with weight and reps. Single-side exercises are logged left and right, and the two sides count as one set. Sets can be edited or deleted.
- Rest timer starts after each set (150 s for compound, 90 s for isolation exercises by default). It can be adjusted by ±15 s, plays a sound, and keeps the screen awake (Screen Wake Lock API, needs HTTPS).
- "Last time" shows the previous sets of the exercise with a suggested next target (progressive overload).
- Start time and elapsed time are shown while training. Finishing a workout stores the end time and shows the duration. A workout with no new set for 3 hours closes itself at its last set, so durations stay accurate.
- A page refresh resumes the unfinished workout of the day.

### Plans and exercise library
- A plan groups exercises by muscle, from head to toe.
- About 640 exercises come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain). Custom exercises can be added with a seed file.
- Exercises can be filtered by muscle, equipment, or name.
- Every exercise has an info sheet: photos, trained muscles, steps and common mistakes.

### Muscle volume
- Each exercise trains several muscles with a **factor**: 1 for the primary muscle, 0.5 or 0.25 for helper muscles. A set adds its factor to every muscle it trains.
- Weekly volume per muscle is shown as bars (grey under 4 sets, gold 4–7.5, green 8 or more). There is no red on purpose: the bars inform and do not pressure.
- The workout screen counts a fixed week (Sunday to Saturday). The Progress page shows the last 7 days.

### Progress
- Body weight chart (last 30 days).
- Tape measurements (neck, chest, under chest, arms, waist, belly, hips, thighs, calf): one chart with a button per body part, one point per week.
- Charts are plain SVG with tap and hover values, with no chart library.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS 4, Radix UI (dialog), lucide-react |
| Backend | Node.js, Express 5, `pg`, `bcrypt` |
| Database | PostgreSQL 17 (Docker) |

The schema is in `server/schema.sql` and is applied when the server starts.

## Getting started

Requirements: Node.js 20+ and Docker.

```bash
# 1. Database (data is kept in the Docker volume `pgdata`)
docker compose up db -d

# 2. Backend, http://localhost:3001
cd server
cp .env.example .env
npm install
npm run dev

# 3. Frontend, http://localhost:5173 (second terminal)
cd client
npm install
npm run dev
```

Fill the exercise library once. Both scripts can be run again safely:

```bash
cd server
node --env-file=.env importExercises.js   # ~640 exercises with muscles and photo paths
node --env-file=.env seedMyExercises.js   # custom exercises defined in the file
```

Without any plan, the first start creates one starter plan.

`docker compose down` keeps the data. `docker compose down -v` deletes it.

## Project structure

```
client/src/
  pages/        Today, Plans, Progress (auth pages exist but are not enabled)
  components/   ExercisePicker, ExerciseInfo, MuscleBar, WeeklyMuscles, Navigation
  services/     api.js: every request to the server
  utils/        muscles.js, week.js, progression.js
server/
  index.js              API routes
  schema.sql            tables
  database.js           connection pool, applies the schema
  importExercises.js    imports the exercise library
  seedMyExercises.js    custom exercises
```

## API

| Area | Routes |
|---|---|
| Plans | `GET/POST /api/plans`, `PUT/DELETE /api/plans/:id`, `POST /api/plans/:id/exercises`, `DELETE /api/plans/:planId/exercises/:id` |
| Sessions | `GET /api/sessions?from&to`, `POST /api/sessions`, `PUT /api/sessions/:id` |
| Sets | `GET/POST /api/sessions/:id/sets`, `PUT/DELETE /api/sets/:id` |
| Library | `GET /api/exercises?muscle&equipment&q`, `GET /api/exercise-info/:name` |
| Volume | `GET /api/weekly-volume?from&to`, `GET /api/volume` |
| History | `GET /api/last-performance/:exercise`, `GET /api/progress/:exercise`, `GET /api/export/sets` |
| Measurements | `GET /api/measurements`, `PUT /api/measurements/:date` |
| Auth | `POST /api/auth/register` |

## Design notes

- **Muscle factors are stored per row** (`exercise_muscles`), so one exercise can be corrected without changing the rule for the others.
- **State is a copy of the database.** The screen changes only after the server confirms a save, so a failed save never looks saved.
- **The workout session is created at the first logged set**, not when a plan is opened, so abandoned plan screens leave no empty sessions.
- **Rest timer uses an end timestamp**, not a countdown counter, so it stays correct when the browser freezes timers on a locked screen.

## Roadmap

- Login with email and password (JWT), data separated per user.
- Custom exercises through a form, private per user.
- Exercise performance charts and a date range selector on Progress.
- Plan volume check, and a weekly plan suggested by a local LLM that is validated by code.

The task board is in [KANBAN_on_track.md](KANBAN_on_track.md).

## Data and licenses

Exercise data and photos come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), released into the public domain.
