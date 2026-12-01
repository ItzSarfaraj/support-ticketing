# Plan

Answer each of these, in your own words.

- How did you break the work into sessions?
- What order did you build in, and why that order?
- What did you estimate versus what it actually took?
- What did you cut when you ran short?

# Plan

## Approach

The brief gives about 12 hours, so I split the work into 6 sessions of roughly
2 hours each. I built the backend rules first and added a minimal UI for each
feature as I went, instead of leaving the whole frontend for the end.

I started with the parts that are hardest to change later (the schema and the
ticket lifecycle) and left the easiest parts (dashboard, polish) for last.

## Stack (decided in Session 1)

- Backend: Node.js + Express, plain `pg` (raw SQL)
- Database: PostgreSQL on Supabase
- Frontend: React (Vite)
- Hosting: Supabase (DB), Render (API), Vercel (UI)

Reason: I already know JavaScript on both sides, so my time goes into the ten
goals, not into learning a new tool. See `decisions.md` for the trade-offs.

## Sessions

| # | Focus | Why this order | Estimated | Actual |
|---|-------|----------------|-----------|--------|
| 1 | Repo setup, docs stubs, DB schema, auth, roles middleware, seed script, first deploy | Everything depends on users, roles and the schema. Deploying early surfaces hosting problems while there is still time to fix them. | 2h | _fill in_ |
| 2 | Tickets CRUD, archive/restore, replies, writing timeline events | The core data. The timeline events are written from the start so history is never missing. | 2h | _fill in_ |
| 3 | Lifecycle transition table, SLA clock, reopen window, collaborators | The hardest logic. Done early so the other features can rely on it. | 2h | _fill in_ |
| 4 | Queue: search, filters, sorting, pagination, "my tickets", bulk reassign/close, CSV export | Needs tickets, roles and collaborators to already exist. | 2h | _fill in_ |
| 5 | Dashboard, SLA alerts, nav badge, acknowledgement | Reads data produced by earlier sessions, so it comes last among features. | 2h | _fill in_ |
| 6 | Tests for the lifecycle and permissions, UI polish, final deploy, SUBMISSION.md, finishing docs | Buffer for things that went wrong, plus the submission requirements. | 2h | _fill in_ |

## Build order and reasoning

1. Schema and auth first, because every other feature needs users and tables.
2. Lifecycle before the queue and dashboard, because status and SLA fields drive
   the filters, the alerts and the dashboard counts.
3. Server-side rules before UI, so permissions are enforced on the server and
   not only hidden in the interface.
4. Deployment in Session 1, not at the end, to avoid a last-minute surprise.

## Estimated vs actual

_Fill in after each session: what took longer than expected, what was faster,
and why._

- Session 1:
 | 1 | Repo setup, docs stubs, database schema, login and roles, seed script, minimal UI | Everything else depends on users, roles and the schema, so they came first. | 2h:30 |

## Estimated vs actual

- **Session 1:** took longer than the 2 hours I planned.
  - **What went as planned:** the repo and folders, the schema (six tables with
    constraints, indexes and append-only triggers), login with bcrypt and JWT,
    the supervisor-only role check, and the seed script.
  - **What took extra time:** connecting to Supabase (a `#` in my password broke
    `.env`, I left square brackets in the connection string, and my username was
    missing the project reference), a CORS error caused by an old dev server
    holding port 5173, and finding that my seed script didn't exist, so there
    were no users to log in with.
  - **What I added that wasn't in the plan:** a small login UI and an organised
    client folder structure. I did these now so I could test login from a real
    browser and catch CORS problems early.
  - **What I moved:** the first deploy was in my Session 1 plan, but I didn't do
    it. It moves to session 3.

## What I cut or postponed (add these lines)

- Postponed the first deploy (see above).
- No password reset, change-password or refresh tokens. They aren't needed for
  the ten goals.

## What I learned

- Re-running `migrate.js` wipes all data, so the reset routine is always
  `node migrate.js` then `node seed.js`. I will put this in the README.

- Session 2:
- Session 3:
- Session 4:
- Session 5:
- Session 6:
