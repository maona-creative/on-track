# On Track

A mobile-first workout tracker. You pick exercises from a weekly plan, log every set during the workout, and see your progress and weekly volume per muscle.

Built with React, Vite, Tailwind CSS, Express and PostgreSQL.

> **Status:** works for one person on their own phone. Login is not active yet (see [Not done yet](#not-done-yet)), so do not put it on the public internet.

## Features

**Workout (Today)**
- Pick a plan, then one exercise per screen. Tap the exercise name to jump to any exercise.
- Log sets with weight and reps. Left and right sets count as half a set each; edit or delete a set.
- Rest timer starts after every set (default 150 s for compound, 90 s for isolation exercises), adjustable by ±15 s, with a sound and a screen wake lock.
- "Last time" shows your previous sets for the exercise and a suggested next target.
- Start time and elapsed minutes are shown during the workout. **Finish** (2 taps) saves the end time and shows the duration. A workout with no new set for 3 hours closes itself at its last set.
- A refresh keeps your workout: it resumes the unfinished session of today.
- Muscle bars in the exercise list show the sets done this week (Sunday to Saturday).

**Plans**
- A plan is a weekly pool of exercises, grouped from head to toe.
- Add exercises from the library (filter by muscle, equipment, or name), remove them with a 2-tap confirm.

**Exercise library**
- About 640 exercises imported from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), plus your own in `server/seedMyExercises.js`.
- Each exercise lists the muscles it trains with a factor: 1 = primary, 0.5 or 0.25 = helper. The factor decides how much a set counts for that muscle.
- The ⓘ sheet shows two photos, the muscles, the steps and the common mistakes. Photos are loaded from GitHub, so they need internet.

**Progress**
- Weight chart (last 30 days).
- Tape measurements (neck, chest, under chest, arms, waist, belly, hips, thighs, calf) as one chart with a button per body part, one point per week.
- "Last 7 days" bars: sets per muscle. Grey under 4 sets, gold 4–7.5, green 8+. There is no red on purpose: it is information, not pressure.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Radix UI (dialog), lucide-react icons. Charts are plain SVG.
- **Backend:** Node.js, Express 5, `pg`, `bcrypt`.
- **Database:** PostgreSQL 17 (Docker). Tables are defined in `server/schema.sql` and created on server start.

## Getting started

You need Node.js and Docker.

```bash
# 1. Database (data is kept in the named volume `pgdata`)
docker compose up db -d

# 2. Backend, http://localhost:3001
cd server
cp .env.example .env        # DATABASE_URL for the Docker database
npm install
npm run dev

# 3. Frontend, http://localhost:5173 (second terminal)
cd client
npm install
npm run dev
```

Fill the exercise library once (safe to run again):

```bash
cd server
node --env-file=.env importExercises.js    # downloads ~640 exercises + photo paths
node --env-file=.env seedMyExercises.js    # your own exercises (edit the file to add more)
```

The first start also creates one starter plan if there are no plans.

`docker compose down` keeps your data. `docker compose down -v` **deletes** it.

## Phone access

- **Tailscale** (private, HTTPS): see [TAILSCALE.md](TAILSCALE.md). HTTPS is needed for the screen wake lock.
- ngrok works too, but the link is public.

## Project structure

```
client/src/
  pages/        Today, Plans, Progress (+ auth pages, paused)
  components/   ExercisePicker, ExerciseInfo, MuscleBar, WeeklyMuscles, Navigation
  services/     api.js (all fetch calls)
  utils/        muscles.js (body order, labels), week.js, progression.js
server/
  index.js              all API routes
  schema.sql            tables
  database.js           pg pool, runs schema.sql
  importExercises.js    library import
  seedMyExercises.js    your own exercises
```

## API

| Area | Routes |
|---|---|
| Plans | `GET /api/plans`, `POST /api/plans`, `PUT /api/plans/:id`, `DELETE /api/plans/:id`, `POST /api/plans/:id/exercises`, `DELETE /api/plans/:planId/exercises/:id` |
| Sessions | `GET /api/sessions?from&to`, `POST /api/sessions`, `PUT /api/sessions/:id` (end time) |
| Sets | `GET` / `POST /api/sessions/:id/sets`, `PUT` / `DELETE /api/sets/:id` |
| Library | `GET /api/exercises?muscle&equipment&q`, `GET /api/exercise-info/:name` |
| Volume | `GET /api/weekly-volume?from&to` (sum of set × muscle factor), `GET /api/volume` |
| History | `GET /api/last-performance/:exercise?before`, `GET /api/progress/:exercise`, `GET /api/export/sets` |
| Measurements | `GET /api/measurements`, `PUT /api/measurements/:date` (one row per date) |
| Auth | `POST /api/auth/register` |

## Not done yet

- **Login:** only `register` exists. The main routes are not protected and rows have no `user_id`, so there is one shared user. This comes before other people use the app.
- Own exercises through a form (today: edit `seedMyExercises.js`), private per user.
- Exercise performance charts and a date range selector on Progress.
- Plan volume check and an AI-built weekly plan (idea, not started).

Task list: [KANBAN_on_track.md](KANBAN_on_track.md).
