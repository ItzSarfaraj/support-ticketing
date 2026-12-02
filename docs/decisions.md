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

## Decision 2: JWT in the Authorization header, not cookies

**Date / session:** Session 1

**Context**

After login the server has to give the browser something that proves who the
user is on later requests. My React app will be hosted on Vercel and my API on
Render, so they will sit on different domains.

**What I chose**

On login the server returns a signed JWT (valid for 8 hours). The React app
sends it on every request as `Authorization: Bearer <token>`. The server checks
the signature in the `authenticate` middleware.

**What I rejected**

- **Session cookies.** Cookies are the safer place to store a login in a
  browser, because JavaScript can't read an HttpOnly cookie. I rejected them
  because the frontend and API are on different domains. Cross-site cookies need
  exact CORS, `SameSite=None; Secure` and credentials settings on both sides,
  and they behave differently across browsers. That is a lot of fiddly setup
  with a real chance of breaking after deployment.

**Why**

A header token works the same on localhost and in production, with no
cross-site cookie settings to get right. That keeps the time for the ten goals,
not for debugging browser cookie rules.

**Trade-offs I accept**

- A token kept in browser storage can be stolen if the site has a cross-site
  scripting (XSS) bug. A HttpOnly cookie would be safer here. I reduce the risk
  with an 8-hour expiry, but I haven't removed it.
- Logging out only deletes the token in the browser. The token itself stays
  valid until it expires, because the server keeps no list of tokens.
- The JWT secret must be in an environment variable. If it leaked, anyone could
  forge a token.
- _(Update after building the frontend: where I stored the token and what I did
  about expiry.)_

**Status:** Active.

---

## Decision 3: No public signup, supervisors create accounts

**Date / session:** Session 1

**Context**

The brief needs accounts with an email and password and two roles. Supervisors
have powers agents don't, such as reassigning any ticket and closing tickets.
I had to decide how accounts come into existence.

**What I chose**

There is no registration endpoint open to the public. Accounts are created by a
supervisor through `POST /users`, which requires the supervisor role. The first
users (one supervisor and two agents) come from `seed.js`.

**What I rejected**

- **Open registration** with a role field or a default role. Anyone could sign
  up, and if the role came from the request body they could simply send
  `"role": "supervisor"` and give themselves supervisor powers. Even with
  everyone defaulting to agent, strangers would get into a queue of customer
  data.

**Why**

This is an internal tool for a company's own support staff, so the people who
should have accounts are known in advance. Closing signup removes a whole class
of privilege problems, and it matches the brief's idea that supervisors
control who works on what.

**Trade-offs I accept**

- A supervisor has to create every account by hand, and there is no self-service
  signup or password reset. For a small team that is fine, but it would not scale.
- The demo accounts and their shared demo password live in the seed script. That
  is acceptable for a demo, where only hashes are stored, but a real deployment
  would need unique passwords and a change-password flow.
- Because the first supervisor comes from the seed, the seed script must be run
  before anyone can log in.

**Status:** Active.

---

## Decision 4: Load the user from the database on every request

**Date / session:** Session 1

**Context**

A JWT can carry data, so I could put the user's role inside the token and read
it straight from there. That saves a database query per request. I had to decide
whether to trust the token's contents or to look the user up each time.

**What I chose**

The token only carries the user's id. The `authenticate` middleware reads the
current name, email and role from the `users` table on every request and puts
them on `req.user`. Permission checks use that fresh row.

**What I rejected**

- **Trusting the role stored in the token.** It is faster, but a token stays
  valid until it expires. If a supervisor were demoted to agent, or an account
  were deleted, the old token would keep its old powers for up to 8 hours.

**Why**

The role decides what a person may do on the server, and the brief says that
difference must be enforced there. I preferred that a role change takes effect
on the next request, not whenever the token expires. The cost of one small
indexed lookup on the primary key is tiny at this scale.

**Trade-offs I accept**

- One extra query on every authenticated request. At much higher traffic I would
  add short-lived caching or put the role in a short-lived token.
- Every request depends on the database being reachable, even for a simple check.
- This design only works because I have a way to change a role or remove a user.
  _(Note: I have not yet built a user edit or delete endpoint, so right now this
  protects against a manual database change. Update this when that changes.)_

**Status:** Active.

## Decision 5: A ticket created by an agent is assigned to that agent

**What I chose:** when an agent creates a ticket, they become its primary
assignee. When a supervisor creates one, they pick the assignee or leave it
unassigned.

**What I rejected:** leaving agent-created tickets unassigned, or making the
agent choose an assignee.

**Why:** agents only see tickets where they are the assignee or a collaborator.
An unassigned ticket would disappear from the creator's own list the moment they
made it.

**Trade-offs:** an agent can't create a ticket for a colleague, and a supervisor
has to do that. An unassigned ticket made by a supervisor is visible only to
supervisors until someone is assigned.

**Status:** Active.

---

## Decision 6: Each change and its timeline event in one transaction, with a row lock

**What I chose:** every action that changes a ticket opens a transaction, locks
that ticket's row with `FOR UPDATE`, makes the change, writes the timeline event,
and commits. If any step fails, everything rolls back.

**What I rejected:**
- Saving the change and the event as separate statements. A failure in between
  would leave a change with no history, and the timeline can't be edited later
  to repair it.
- No lock. Two requests on the same ticket at the same moment could both pass
  the lifecycle check and overwrite each other.

**Why:** the timeline must never disagree with the real state, and the history
can't be rewritten, so it has to be right the first time.

**Trade-offs:** requests on the same ticket wait for each other, and each
transaction holds one connection from a small free-tier pool. Events saved in
one transaction share a timestamp (`now()` is the transaction start), so I sort
the timeline by time and then by id.

**Status:** Active.

---

## Decision: Tailwind for page styling, with common styles in index.css

**What I chose:** `index.css` holds the design tokens, base styles and shared
pieces (buttons, form fields, notices, chips, panels). Individual pages and
components are styled with Tailwind utility classes. The tokens are exposed to
Tailwind through `@theme`, so there is one source of truth for colours and
fonts.

**What I rejected:** plain CSS for everything (my first choice), where each new
page added more rules to one growing file.

**Why:** page styles live next to the markup they affect, so deleting a page
deletes its styles, and there is no stale CSS left behind in a shared file.

**Trade-offs:** longer class lists in the markup, and I paid to restyle screens I
had already built. I migrated one screen at a time, using a temporary
`legacy.css` so the two systems never styled the same element.

**Status:** **Reversed** from "plain CSS only".
