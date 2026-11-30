# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.

## Decision 1: PostgreSQL with plain `pg` (raw SQL)

**Date / session:** Session 1

**Context**

I needed to choose a database and a way for the Express server to talk to it.
The brief lets me use any stack, so I chose based on what this project needs.
It has a many-to-many relationship (collaborators), rules that must hold even
if my code has a bug (a timeline nobody can edit), bulk actions that must not
half-save, and dashboard queries that group and count.

**What I chose**

- PostgreSQL (hosted on Supabase's free tier)
- The `pg` library, writing SQL by hand (no ORM)

**What I rejected**

1. **MongoDB (with Mongoose).** I already know it from the MERN stack, so it
   was the fastest option on paper. I rejected it because:
   - Collaborators are many-to-many. In Mongo I would store arrays of IDs and
     keep both sides consistent myself, while in SQL it is a join table with a
     composite primary key.
   - The timeline must be impossible to edit or delete. In Postgres I can add a
     trigger so the database itself refuses the change. Mongo has no direct
     equivalent.
   - The dashboard needs group-by counts and a chart with the last 8 weeks,
     including empty weeks. That is simple in SQL (`GROUP BY`,
     `generate_series`) and clumsier with Mongo aggregation pipelines.
   - Constraints such as "status must be one of five values" can live in the
     database as `CHECK` constraints.
2. **Prisma (or another ORM).** It saves typing and gives migrations. I
   rejected it because:
   - The hard parts of this project (sorting priority by rank with `CASE`,
     zero-filled weeks, transactions per ticket in bulk actions, the trigger)
     need raw SQL anyway, so I would be fighting the ORM there.
   - Writing the SQL myself means I can explain exactly what every query does
     when asked about it.
   - It is one less tool to learn inside a 12 hour budget.

**Why**

The project's difficulty is in data rules, not in screens. A relational
database lets me put the safety net in the database and keep the lifecycle
rules in the application. Raw SQL keeps everything visible and explainable.

**Trade-offs I accept**

- More typing than an ORM, and I have to be careful about SQL injection. I will
  use parameterised queries everywhere (`$1, $2`) and never put user input
  directly into a query string.
- I lose automatic migrations, so I will keep my schema as plain `.sql` files
  in the repo.
- I am less practised with Postgres than with MongoDB, so some features may
  take longer than expected. _(Update this after you build, with the real
  result.)_

**Status:** Active. _(Change this to "Reversed" and explain, if it ever is.)_

---

## Decision 2

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 3

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 4

- **Chose:**
- **Rejected:**
- **Why:**

## Decision 5

- **Chose:**
- **Rejected:**
- **Why:**
