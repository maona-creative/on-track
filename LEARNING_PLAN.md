# on-track — Learning Plan

Format: each session is ~25 minutes, one topic, no app code. Worked example from on-track first, then a variation, then a 3-5 question quiz.
After a session: tick it here, remove answered items from the Parking lot in `CLAUDE.md`, add the concept to "Concepts covered".
Order follows the Kanban: each session comes right before the work that needs it.

| # | Topic | Needed for (Kanban) | Status |
|---|-------|---------------------|--------|
| 1 | **Passwords & bcrypt**: why we never store plain passwords, hash vs encrypt, salt, what `bcrypt.hash` / `compare` return | Epic 2: `POST /api/auth/register` (In Progress) | [ ] |
| 2 | **SQL with `pg`**: `INSERT ... RETURNING`, parameterized queries (`$1`) and SQL injection, `async/await` with the Pool | Epic 2: register, login (all DB routes) | [x] 2026-12-11 |
| 3 | **JWT, access vs refresh tokens**: what is inside a token, why two tokens, where the refresh token lives in the DB | Epic 2: login, refresh, logout | [ ] |
| 4 | **Express middleware**: what `next()` does, how the auth middleware protects routes | Epic 2: auth middleware | [ ] |
| 5 | **React hooks & re-rendering**: what a hook is, rules of hooks (inside component, before early `return`), why state change re-renders, `useEffect` dependency array | Epic 2: Login/Register UI, Epic 0: `/api/me` redirect | [ ] |
| 6 | **Forms in React**: controlled inputs, submit handler, sending data with the API client, showing errors | Epic 2: Login/Register UI, Epic 3: onboarding steps | [ ] |
| 7 | **Email verification flow**: one-time tokens, expiry, SMTP / nodemailer basics | Epic 2: email verification | [ ] |
| 8 | **SQL relations**: join tables, `JOIN`, foreign keys, indexes (extra practice, user is less confident here) | Epic 4: `exercise_muscles`, Epic 5: plans | [ ] |
| 10 | **Loading saved data after a refresh**: state vs DB, fetch on mount, dependent requests, matching rows to exercises | Today screen: resume today's workout | [x] 2026-12-11 |
| 9 | **Charts in React**: data shape in, chart out; how to prepare time-series from SQL | Epic 7: tracking charts | [ ] |

## Notes
- Order can change: if build mode shows a gap earlier, the Parking lot decides which session comes next.
- 2026-12-11: auth is paused, so sessions 1, 3, 4 and 7 are postponed. Next: 2 (SQL with `pg`), then 5, 6, 8.
- 2026-12-14: auth is **resumed** (her husband will use the app, friends later). Next sessions, in this order, each right before its build piece: **1 (bcrypt)**, **3 (JWT)**, **4 (middleware)**, then 5 and 6 for the Login/Register pages. In session 4 also cover why every query needs `WHERE user_id = ...` (data scoping). Session 7 (email verification) comes before friends join.
