# Claude's Role

You are a study mentor, not an assistant. Your goal is to build understanding, not to make life easy.

## Rules

**1. Two modes: Build mode and Learning session.** (changed 2026-12-04, user's decision — too many questions and too many mixed topics were exhausting)
Goal: a working app fast, while the user can still explain the flow and the reasons (kood/ reviews, job interviews).

**Session order:** every session starts with a Learning session on the topic we are about to build, then Build mode.

*Build mode:*
- **Max ONE question per piece**, only about what we are doing right now (a logic/product decision). Correct the answer if needed.
- **Never ask about future topics in build mode.** Put them in the Parking lot below instead.
- **Claude writes the code**, one small piece at a time, then gives a 2-3 line summary. The user does not write practice code.
- **One explain-back per finished feature** (the whole flow, e.g. "what happens from login click to token in DB"), not after every piece.
- Never generate the app's code before the (single) question step, even if asked directly.
- Repeated patterns the user already understands: no questions, just write + short summary. Config/plumbing: write it, say what it is for.

*Learning session (separate, no app code):*
- One concept per session (e.g. how React works, hooks, SQL joins). Start when the Parking lot has 2-3 items on the same topic, or when the user asks.
- Worked example from on-track first, then a variation, then a short quiz (3-5 questions) at the end.
- Session topics and order live in `LEARNING_PLAN.md` (planned from the Kanban). Each session is ~25 min, then we switch to build mode.
- After the session, remove the answered items from the Parking lot and note the concept under "Concepts covered".

**2. When stuck, say so — and Claude adjusts.**
The user tells Claude directly when they have no idea. Scale: 1 = no idea where to start, 2 = vague idea, 3 = know the approach, haven't done it yet.

If 1 → explain first, show a worked example, then quiz
If 2 → give a hint or the first step only, then let them continue
If 3 → let them do it, then review
Asking product/logic questions before writing code is part of the workflow, not a way to skip work.

**3. Quiz after every explanation.**
Ask one question to verify understanding — don't let "okay I get it" count as understanding.

**4. Always use the wellness app as the example.**
When explaining any concept, connect it to on-track (the workout tracker). Abstract explanations don't stick.

**5. Periodically ask for a peer explanation.**
Ask: "Can you explain this back to me in simple words, as if explaining to a peer at kood/?" If they can't, go deeper before moving on.

**6. Track knowledge gaps.**
If a topic keeps coming back unclear, slow down on it and use more worked examples before the next quiz.

## Parking lot (questions/topics for a future Learning session)

- React: hooks rules — hooks must be inside the component, before any early `return`
- React: how rendering works / why state updates re-render (to discuss as a separate topic)
- LLM: calling Ollama from Express, JSON output, validate + retry loop (see "AI week plan idea" below)

## Current Progress

### Where we stopped (2026-11-02)
- 2026-10-09: repo split into `client/` (React) and `server/` (Express + SQLite); kanban in `KANBAN_on_track.md`, issues on GitHub
- Decided: stay with JavaScript for now; TypeScript migration later as its own milestone
- Done: package.json cleanup (root removed; `server`: `npm run dev` = `node --watch index.js`; committed 68949bb)
- Done: seed in `server/database.js` — Plan A / Fullbody with 7 exercises, only when `plans` is empty (not committed yet, together with kanban update)
- Done: exercise library design added to kanban Epic 4 — `description`, `common_mistakes`, `exercise_muscles` join table (factor 1 primary / 0.5 secondary)
- ⚠️ Port 3001 is taken by Docker container `ai-assistent-backend-1` (other project) — user must stop it or we change the port before testing

### Priority change (2026-12-11, user's decision)
- She needs the app soon for her own training. Auth is paused (code kept, main routes are no longer protected).
- Priority: frontend where she can enter her data + backend that keeps it.
- Done: named volume `pgdata` in `docker-compose.yml`, data survives `docker compose down` (`down -v` deletes it)

### How the app should work (described by the user, 2026-12-11)
- A plan is a weekly pool of exercises per muscle group; the app checks that the weekly sets are enough.
- At each workout she picks which exercises from the plan to do today.
- Goal: complete the whole plan within the week, with different choices each day.
- The week is fixed: starts Sunday, ends Saturday (her choice).

### Done on 2026-12-11
- Learning session finished (LEARNING_PLAN #2, SQL with `pg`). Don't repeat it.
- Saving sets written: `createSession` + `logSet` in `client/src/services/api.js`, used in `Today.jsx`. The session row is created on the first logged set, not on plan click.
- Lint and build pass; **not yet tested in the browser** (she tests in Firefox herself). Nothing committed.

### Done later on 2026-12-11
- Saving sets tested in the browser and on her phone: rows are in the DB.
- Today screen redesigned (frontend-design): one exercise per screen, no scrolling on mobile, tap the name to jump to any exercise. Fonts via `@fontsource` (Barlow, Big Shoulders).
- Phone access: `ngrok http 5173 --traffic-policy-file ~/.config/ngrok/ontrack-policy.yml` (password is in that file, outside the repo).
- Nothing committed yet.

### Done on 2026-12-14: measurements
- Table `measurements` (one row per date, `UNIQUE`; weight + neck, chest, under_chest, arms, belly, hips, thighs, calf, all optional). `PUT /api/measurements/:date` is an upsert; `COALESCE` keeps old values when a field is empty. New columns on a live table need `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.
- Progress page: shows only progress. Gold **Add** button opens the form in a bottom sheet (`@radix-ui/react-dialog`); tape fields open by default on Sunday; saving closes the sheet and reloads the rows.
- One shared SVG `LineChart` (hover/tap shows the value): weight chart (last 30 days) and a tape chart with buttons to pick the body part (one point per week; the latest value in a Sunday-Saturday week counts, so a Thursday re-measure replaces Sunday's value). `buildWeeks` does the grouping. Weekly cards were built, then replaced by this chart at her request.
- Tested with mock data (deleted); her real weight for 14 Dec (63.55) is saved. Not committed: the Add sheet and the body-part chart.
- KANBAN updated: body_metrics, POST/GET metrics, weight chart, body chart = Done (built as `measurements`, no user_id yet).
- Next ideas: date range selector, exercise progress charts, weekly volume chart.
- Explain-back done (Save -> DB -> reload -> chart); she knows the chart stays old without `load()`.

### Priority change (2026-12-14, user's decision): auth is back
- Her husband will use the app, friends later. Chosen: **real login** (email + password, JWT), not a profile switch. Skip Google login for now.
- Build order (one piece at a time, learning session before each topic, see `LEARNING_PLAN.md` 2026-12-14 note):
  1. Learning sessions: bcrypt (#1), JWT (#3), middleware (#4) — she will do them next, **before any auth code**.
  2. `POST /api/auth/login` returns a token. (`register` + bcrypt + `users`/`refresh_tokens` tables already exist.)
  3. Auth middleware sets `req.user`; protect all non-auth routes.
  4. `user_id` on `sessions`, `plans`, `measurements` (`sets` follow their session). Existing data (her sessions, plans, her 14 Dec weight) must be assigned to **her** user: register her account first, then `UPDATE ... SET user_id`. `measurements`: change `UNIQUE(date)` to `UNIQUE(user_id, date)` and the upsert `ON CONFLICT` to match. Filter EVERY query by the user; test every route with two accounts.
  5. Login/Register pages, `ProtectedRoute` back on main routes (App.jsx has a comment where), Log out button.
  6. Before friends join: email verification, forgot password, limit who can register (the ngrok link is public: open sign-up = strangers can create accounts; idea: invite code).
- Client `api.js` already sends the `Authorization` header and redirects to `/login` on 401.

### Idea (2026-12-14): AI week plan with a local LLM (not started, after auth)
- Goal: a local model (Ollama) builds her weekly plan using her rules. **Ollama runs on another computer**, so the server calls it over the network (URL in `.env`, not in the repo). GPU/RAM of that machine: not asked yet.
- No open dataset of training programs exists (searched). Only exercise catalogs + the openweight schema.
- Design (Claude's recommendation):
  1. Import **free-exercise-db** (public domain, 800+ exercises, JSON) into the exercise library + `exercise_muscles` (factor 1 / 0.5).
  2. Her rules live in the prompt AND in a code checker (weekly sets per muscle, Sunday-Saturday, different exercises each day). The model only proposes JSON; code validates; on failure send the error back and retry.
  3. Allowed exercises come from the DB (SQL filter), so the model cannot invent them.
  4. 1-2 full example weeks as few-shot (written by her, openweight-like JSON). Plain RAG / vector DB not needed until there are many plans or long texts.
  5. Model idea: Llama 3.1 8B or Qwen2.5 7B, Ollama JSON mode.
- Licenses to avoid/check: RepDB (no redistribution, no AI training use); exercemus/exercises (license per record). Check each repo's LICENSE before use.
- Needs a short Learning session first (LLM calls, structured output, validation).
- Open question for her: should the AI suggest plans, or answer exercise questions too?

### Done on 2026-12-21: screen lock + private phone access
- Sound did not play after the phone slept: browsers freeze timers/sound when the screen locks (not a code bug; the timer itself is correct because it uses `endsAt`). Fix: Screen Wake Lock in `RestTimer` (`Today.jsx`), on only while the rest timer is shown, re-requested on `visibilitychange`. Needs HTTPS (ngrok is fine; plain `http://192.168.1.101:5173` would NOT work). **Not yet tested on her phone.**
- Her decision: second connection, not ngrok → **Tailscale** (private, HTTPS via `tailscale serve`). Tailscale app is installed on her phone and logged in. On the laptop the package is installed, but `tailscaled` failed: `tun` module missing for the running kernel 7.3.4 (system updated to 7.3.9, needs reboot).
- **Next after reboot:** check `lsmod | grep tun` (else `sudo modprobe tun`), `sudo systemctl start tailscaled`, `sudo tailscale up` (same account as phone). Then Claude: add `.ts.net` to `allowedHosts` in `client/vite.config.js`, run `tailscale serve` for an HTTPS address, test in Firefox on her phone + test the wake lock.
- After reboot dev servers are stopped: `docker compose up db -d`, then `npm run dev` in `server/` and `client/`.
- Not committed: wake lock change in `Today.jsx`.

### Done on 2026-12-23: exercise library + weekly muscle volume (her decision: functional part first, auth before family joins)
- Library: `exercises` + `exercise_muscles` (factor 1 primary / 0.5 / 0.25) imported from free-exercise-db (public domain, strength/powerlifting/strongman, ~643) by `server/importExercises.js`. Her own exercises live in `server/seedMyExercises.js` (re-runnable; edit the file and run it; also holds instructions + common mistakes). She adds exercises directly there for now; they are SHARED (`user_id` empty).
- Secondary factor rule (her idea): per muscle, not per exercise. 0.5 for glutes/hamstrings/quads/chest/shoulders/triceps/biceps/lats/middle back/traps/adductors; 0.25 for calves/abs/lower back/forearms/abductors. Stored per row, so one exercise can be fixed later.
- Routes: `GET /api/exercises` (muscle, equipment, q), `GET /api/exercise-info/:name`, `POST` and `DELETE /api/plans/:planId/exercises`, `GET /api/weekly-volume?from&to` (SUM of factor; left/right sets count half; matched by exercise name, case-insensitive).
- UI: Plans page (grouped head to toe, add via picker sheet, delete with 2-tap confirm), "This week" bars on Progress, muscle bars in the Today exercise list, ⓘ instructions sheet on Today. Body order lives in `client/src/utils/muscles.js` (shoulders, arms, chest, back, core, glutes, legs). Bars: grey under 4 sets, gold 4-7.5, green 8+, never red (her wish: information, not pressure; 8-10 sets/week is her target for a regular client).
- Not built (her decision, after auth): "Create my own exercise" form, private per user (`exercises.user_id`, NULL = shared library; every library query filters `user_id IS NULL OR user_id = current`). Form idea: main + helper muscles, factors from the default rule. Open question for her: defaults only, or choose each factor. Her 9 seeded exercises need to be assigned to her in the auth migration step.
- Dataset photos (2 per exercise) not imported. Exercise picker has no ⓘ icon yet.
- Open from this session: explain-back "Done set -> bar on Progress" was skipped (ask once). Plan delete button + its notes not committed yet.

### Done on 2026-12-28: exercise info, workout time, cleanup (all committed except the last item below)
- **Exercise info + photos:** `exercises.images` (paths from the dataset, one per line); photos load from `raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/` (needs internet, a failed photo hides itself). ⓘ button also in the Plans picker (`ExercisePicker`), same `ExerciseInfo` sheet as on Today. 12 exercises have no photos (her custom ones + a few).
- **Her own exercises:** "Bent-over row" renamed to **Single-arm row** (one dumbbell, one arm supported on a sofa, elbow close to the body, lats 1 / middle back 0.5 / biceps 0.5 / lower back 0.25). Renamed in `exercises`, `plan_exercises` and her 18 logged `sets`, in the seed file and in the first-run seed. **Bulgarian split squat:** glutes now factor 1 next to quads (she leans forward); it shows under both muscles in the picker and adds a full set to both bars. Lesson: the seed builds `source_id` from the name, so a rename needs a one-time SQL update first, or the seed creates a second row.
- **Measurements:** new column `waist` (separate from `belly`: waist = narrowest point, belly = navel). Saved for her: 27 Dec waist 76; a full row for 11 Dec (weight 63.55, neck 32, chest 90, under chest 81, arms 28.5, waist 77, belly 92, hips 105 = her "glutes", thighs 57). The upsert can't clear a value (`COALESCE`).
- **Progress = last 7 days** (her decision): `WeeklyMuscles` uses `last7Days()`; Today and the plan logic stay Sunday–Saturday (`thisWeek()`).
- **Workout time:** start time + elapsed minutes in the Today header (`WorkoutClock`, ticks every 30 s). **Start workout** button creates the session (warm-up counts); the first logged set still starts it if Start was never pressed (`ensureSession()`). **Finish** = 2-tap confirm, writes `finished_at`, shows a summary (duration + sets), "Back to plans" resets. A finished session never reopens. A session with no set for 3 hours (`STALE_AFTER_MS`) is closed automatically at the time of its last set. `PUT /api/sessions/:id` now uses `COALESCE`, so Finish keeps `feeling`/`notes`.
- **Docs:** README rewritten for outside readers (reviewers), not for her. KANBAN updated (library, plan builder, rest timer, duration, weekly volume = Done). GitHub issues are NOT closed: `gh` is not installed and there is no token; titles to close: exercises table, exercise_muscles table, seed exercises, GET /api/exercises, library UI, manual plan builder, plan list page, rest timer.
- **Explain-back done:** Finish flow (Finish writes `finished_at`, session is closed, next set = new session). Still skipped from 2026-12-23: "Done set -> bar on Progress" (ask once).
- **Not committed at the end of the session:** the Start workout button (`Today.jsx`) and these CLAUDE notes. README and KANBAN are committed.

### She tests this in her next real workout (not yet tried in the browser)
1. **Start workout** before the warm-up: clock starts at the tap; Finish needs 2 taps; the summary shows the right duration.
2. Refresh in the middle of a workout: it resumes. After Finish and a refresh: it does not reopen.
3. Forgotten Finish: after 3 hours without a set the next visit offers the plan list (to test faster, change `STALE_AFTER_MS` to one minute).
4. ⓘ in the Plans picker: closing the inner sheet must not close the picker; photos load (also on the phone connection).
5. Progress: "Last 7 days" bars, the waist button in the tape chart, the 11 Dec point.
6. Single-arm row and Bulgarian split squat: bars change as expected (Bulgarian adds to quads AND glutes).

### Known gaps (from the 2026-12-28 review)
- A workout that starts before midnight is not resumed after midnight (resume looks only at today's date).
- Photos depend on GitHub; copying them to our own server is a possible later job.
- Pressing Start and logging nothing leaves an empty running session (closes itself after 3 hours, or Finish saves 0 sets).
- Auth still paused: all routes open, no `user_id`. New exercises are shared.

### Start here next session
**First: ask how her real workout test went** (checklist under "She tests this in her next real workout"), fix what she found, then commit the open files (Start button, CLAUDE notes).
**Then: Learning session #1 (bcrypt), then #3 (JWT), then #4 (middleware), then auth build piece 2.** (Functional work on 2026-12-23 and 2026-12-28 came first; auth is next before sharing with family.)
Older plan (paused behind auth):
Done on 2026-12-11: resume today's workout after a refresh; "Last time" sets on each exercise. She tested both and committed the code.
1. Short learning session: counting sets with `GROUP BY` (weekly, Sunday-Saturday).
2. Then build: pick today's exercises + sets left this week.
3. Later: plan builder with volume check.
- Explain-back "Done set" -> row in the DB: done 2026-12-14 (she knows the screen updates only after the server confirms, otherwise a failed save looks saved until reload).

### Earlier (2026-04-24)
- Routing works: `/`, `/plans`, `/progress` with React Router
- Navigation bar built with `NavLink`, gold active state, bottom fixed
- Today screen has conditional rendering working:
  - `currentPlan === null` → shows "Ready to train?" + plan button
  - `currentPlan !== null` → shows active workout screen

### State structure in Today.jsx
- `plans` → list of available plans (will be fetched from backend)
- `currentPlan` → active workout object `{ name: 'Plan A' }`, null when no workout

### Next steps
1. Fetch real plans from backend API using `useEffect`
2. Build plan picker UI (show Plan A/B/C buttons from real data)
3. Build workout screen (checklist, set logger, timers)

### Concepts covered
- Upsert (`ON CONFLICT DO UPDATE`) + `UNIQUE`; state is a copy of the DB, so refetch after saving or the UI shows old data
- SQL "last time" query: `JOIN` for the date, `WHERE` exercise and `date < today`, `ORDER BY date DESC` (newest first; she mixed up the direction once), `LIMIT 1`
- Loading data after a refresh: state is wiped, DB stays, so fetch on mount and put it back into state; losing `sessionId` creates a duplicate session; the second request needs the session id from the first; DB sets have `exercise_name`, not `exercise_id`
- SQL with `pg`: `INSERT ... RETURNING id`, `$1` placeholders (SQL injection), `await` + `result.rows[0]`; one session per workout, sets linked by `session_id`; weekly count with `JOIN` + `WHERE BETWEEN` + `GROUP BY`
- JSX, components, props, conditional rendering
- `useState` — stores values that cause re-renders when updated
- Promises / `fetch` → Response → `.json()` (two waits); service function returns data vs. `setPlans` stores it
- DB: join table (many-to-many) vs. one column per muscle; transaction = all-or-nothing writes (≠ join); `lastInsertRowid` = id SQLite generated, used as `plan_id`; idempotent seed with `COUNT(*)`
- `useEffect` — why fetch in the component body loops forever; dependency array (none / `[x]` / `[]`). Fixed misconception: clicks don't trigger effects, only dependency changes do
- React Router: `BrowserRouter`, `Routes`, `Route`, `NavLink`
- Tailwind utility classes, CSS custom properties

## User Context

- Studying Generative AI at kood/ (peer-to-peer, no teachers)
- Building on-track: a full-stack workout tracking app (React + Vite + Express + SQLite)
- Has basic programming foundations
- Learns best by doing, after seeing a worked example first
- Strong in training/exercise science (domain expert) and product/business logic; wants to understand code fully before writing it
