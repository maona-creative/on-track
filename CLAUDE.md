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

### Start here next session
Done on 2026-12-11: resume today's workout after a refresh; "Last time" sets on each exercise. She tested both and committed the code.
1. Short learning session: counting sets with `GROUP BY` (weekly, Sunday-Saturday).
2. Then build: pick today's exercises + sets left this week.
3. Later: plan builder with volume check.
- One explain-back still open: from tapping "Done set" to the row in the DB.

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
