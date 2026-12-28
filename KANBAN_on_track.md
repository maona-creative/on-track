# on-track — Project Kanban
<!-- Format: | Status | Task | Milestone | Priority | -->
<!-- Status: Backlog / To Do / In Progress / Done     -->
<!-- Milestone: M0–M8                                  -->
<!-- Priority: 🔴 high  🟡 medium  🟢 low             -->

## Epic 0 — Scaffolding

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Backlog | Reorganize src/ into pages/, components/, hooks/, api/ folders | M0 | 🟡 |
| Done | Add protected route wrapper (redirect to /login if no token) | M0 | 🔴 |
| Done | Add auth pages to React Router (login, register, verify-email, forgot-password) | M0 | 🔴 |
| In Progress | Add onboarding page to router with redirect after first login (route done; `users.onboarding_completed` column added; redirect needs auth + `GET /api/me`) | M0 | 🟡 |
| Done | Create API client module with base URL and JWT header injection | M0 | 🔴 |

## Epic 1 — Infrastructure

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Done | Install pg, remove better-sqlite3 | M1 | 🔴 |
| Done | Create database.js with pg Pool and DATABASE_URL from .env | M1 | 🔴 |
| Done | Write schema.sql for PostgreSQL (migrate all existing tables) | M1 | 🔴 |
| Done | Update all route handlers in index.js to async/await with pg | M1 | 🔴 |
| Done | Add postgres service to docker-compose.yml (named volume `pgdata`: data survives down) | M1 | 🟡 |

## Epic 2 — Auth

> ▶️ Resumed 2026-12-14: her husband will use the app (friends later). Real login first; Google login, email verification and password reset can wait. New work: `user_id` on `sessions`, `plans`, `measurements` and filtering every query by user (see CLAUDE.md).

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Done | Create users and refresh_tokens tables in schema.sql | M2 | 🔴 |
| In Progress | POST /api/auth/register — hash password with bcrypt, create user | M2 | 🔴 |
| Backlog | Configure nodemailer with HostGator SMTP credentials | M2 | 🔴 |
| Backlog | Email verification token — send on register, verify on click | M2 | 🔴 |
| Backlog | POST /api/auth/login — validate credentials, return JWT + refresh token | M2 | 🔴 |
| Backlog | POST /api/auth/refresh — issue new access token from refresh token | M2 | 🔴 |
| Backlog | POST /api/auth/logout — invalidate refresh token in database | M2 | 🟡 |
| Backlog | Auth middleware to verify JWT and protect all non-auth API routes | M2 | 🔴 |
| Backlog | POST /api/auth/forgot-password and POST /api/auth/reset-password | M2 | 🟡 |
| Backlog | Google OAuth integration (passport-google-oauth20) | M2 | 🟡 |
| Backlog | Login page UI | M2 | 🔴 |
| Backlog | Register page UI | M2 | 🔴 |
| Backlog | Email verification page UI | M2 | 🟡 |
| Backlog | Forgot password and reset password pages UI | M2 | 🟡 |

## Epic 3 — Onboarding

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Backlog | Create user_profiles table (height, age, gender, experience, frequency, training_type) | M3 | 🔴 |
| Done | Create body_metrics table for history tracking (built as `measurements`: one row per date, one column per body part; no user_id until auth is back) | M3 | 🔴 |
| Backlog | Multi-step onboarding UI — step 1: body data (height, weight, age, gender) | M3 | 🔴 |
| Backlog | Multi-step onboarding UI — step 2: fitness profile (experience, frequency, duration, type) | M3 | 🔴 |
| Backlog | Multi-step onboarding UI — step 3: initial body measurements | M3 | 🟡 |
| Backlog | POST /api/profile and GET /api/profile endpoints | M3 | 🔴 |
| Done | POST /api/metrics — log weight and measurements over time (built as `PUT /api/measurements/:date`, upsert) | M3 | 🔴 |
| Backlog | Profile view and edit page | M3 | 🟡 |

## Epic 4 — Exercise Library

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Done | Create exercises table (built with name, equipment, level, mechanic, instructions, common_mistakes, images; rest time lives on `plan_exercises`; no optimal sets/reps) | M4 | 🔴 |
| Done | Create exercise_muscles join table (factor 1 primary, 0.5 / 0.25 secondary; Bulgarian split squat has two primaries) | M4 | 🔴 |
| Done | Seed default exercises (643 from free-exercise-db + 9 of her own in `seedMyExercises.js`; default rest 150 s compound / 90 s isolation, no rep ranges) | M4 | 🔴 |
| Done | GET /api/exercises with optional muscle filter (also equipment and name search) | M4 | 🔴 |
| Backlog | POST /api/exercises — add custom exercise (user-owned) | M4 | 🟡 |
| Done | Exercise library UI with filter by muscle group (built as the picker sheet on the Plans page, not a separate page) | M4 | 🟡 |
| Done | Exercise info sheet (ⓘ): photos, muscles, steps, common mistakes — on Today and in the picker | M4 | 🟡 |
| Backlog | Add custom exercise form UI | M4 | 🟡 |

## Epic 5 — Plan Builder

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Backlog | Migrate plans and plan_exercises tables — add user_id, link to exercises table | M5 | 🔴 |
| Backlog | Backend volume validator — check if plan covers all major muscle groups | M5 | 🔴 |
| Backlog | POST /api/plans/generate — AI plan generation with DeepSeek/Llama | M5 | 🟡 |
| Backlog | POST /api/plans/:id/feedback — AI feedback on existing plan balance | M5 | 🟢 |
| Done | Manual plan builder UI — add exercises from the library, delete with 2-tap confirm (sets/reps per plan not built) | M5 | 🔴 |
| Done | Plan list page UI (Plans page, exercises grouped head to toe) | M5 | 🔴 |
| In Progress | Plan detail page with exercise list and edit capability (add and delete on the Plans page; no reordering) | M5 | 🟡 |

## Epic 6 — Workout Session

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Done | POST /api/sessions — start session linked to plan | M6 | 🔴 |
| Done | GET /api/exercises/:name/last-performance — previous sets for this user | M6 | 🔴 |
| Done | Session screen UI — exercise list with set input (weight + reps) | M6 | 🔴 |
| Done | Rest timer component — auto-starts after a set, ±15 s, sound, screen wake lock (no pause/resume) | M6 | 🔴 |
| Done | Progressive overload indicator — show previous performance per exercise | M6 | 🔴 |
| In Progress | Session finish screen with summary (done: start time, Finish button, duration and set count; missing: total volume, sets per muscle group) | M6 | 🟡 |
| Done | Workout duration: start time on Today, 2-tap Finish, forgotten workouts close after 3 hours at their last set | M6 | 🔴 |

## Epic 7 — Tracking

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Done | GET /api/metrics — fetch weight and measurement history (built as `GET /api/measurements`; all rows, no date range yet, the client filters) | M7 | 🔴 |
| Done | Weight history chart UI (line chart, last 30 days, hover/tap shows the value) | M7 | 🔴 |
| Done | Body measurements history chart UI (per measurement type: one chart, buttons pick the body part, one point per week) | M7 | 🟡 |
| Backlog | Exercise performance chart (weight lifted over time, reps over time) | M7 | 🔴 |
| Done | Weekly training volume by muscle group (bars on Progress for the last 7 days; Today counts Sunday–Saturday; no history over weeks yet) | M7 | 🟡 |
| In Progress | Progress page — combine all charts with date range selector (weight + tape charts incl. waist, Add button with bottom sheet and last-7-days muscle bars done; exercise performance chart and date range selector missing) | M7 | 🔴 |

## Epic 8 — AI Insights

| Status | Task | Milestone | Priority |
|--------|------|-----------|----------|
| Backlog | Build user context prompt from profile + metrics + recent sessions | M8 | 🔴 |
| Backlog | POST /api/ai/insights — call Llama/DeepSeek with user context prompt | M8 | 🔴 |
| Backlog | AI insights page UI — display recommendations | M8 | 🔴 |
| Backlog | Custom question input on AI insights page | M8 | 🟢 |
