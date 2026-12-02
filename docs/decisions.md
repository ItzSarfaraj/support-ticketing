# Decisions

Log the decisions that actually shaped this codebase — the ones where a real alternative existed and
you picked one. At least five entries. For each: what you chose, what you rejected, and why. At least
one entry must be a decision you later reversed — say what changed your mind. It can be any entry
below, not necessarily the last one; add a **Later reversed:** line to whichever one it is.

## Decision 1: PostgreSQL with plain `pg` (raw SQL)

**Date / session:** Session 1

**Context**

I needed a database and a way for the Express server to talk to it. The project
has a many-to-many relationship (collaborators), a timeline nobody may edit, rules
that must hold even if my code has a bug, and dashboard queries that group and
count.

**What I chose**

- PostgreSQL on Supabase's free tier, reached through the **session pooler**
  connection string.
- The `pg` library with hand-written SQL and no ORM. The schema lives in
  `server/db/schema.sql` and is rebuilt with `migrate.js`.

**What I rejected**

1. **MongoDB with Mongoose.** I already know it from the MERN stack, so it was the
   fastest option on paper. I rejected it because collaborators would be arrays of
   ids that I must keep consistent myself, Mongo has nothing like a trigger that
   makes the timeline impossible to edit, and the eight-week chart with empty weeks
   is simple in SQL (`generate_series`) but clumsy in an aggregation pipeline.
2. **Prisma or another ORM.** The hard parts (sorting priority by rank, zero-filled
   weeks, a transaction per ticket in bulk actions, the trigger) need raw SQL anyway,
   and writing the SQL myself means I can explain every query.
3. **Supabase's direct connection.** On the free plan it works only over IPv6, and
   Render doesn't support outbound IPv6, so I expected it to work locally and then
   fail once deployed. The session pooler works over IPv4.

**Why**

The project's difficulty is in data rules, not in screens. A relational database
lets me put the safety net in the database (constraints, foreign keys, triggers)
and keep the business rules in the application.

**Trade-offs I accept**

- More typing than an ORM, and I must keep every query parameterised (`$1`, `$2`)
  so user input never becomes SQL.
- No automatic migrations. Re-running `migrate.js` wipes all data, so the reset
  routine is `node migrate.js` then `node seed.js`.
- My first connection attempts failed because of a `#` in the password, square
  brackets copied from the placeholder, and a username without the project
  reference.

**Status:** Active.

---

## Decision 2: JWT in the Authorization header, not cookies

**Date / session:** Session 1

**Context**

After login the server must give the browser something that proves who the user is.
My React app and my API will be on different domains.

**What I chose**

On login the server returns a signed JWT valid for 8 hours. The React app sends it
on every request as `Authorization: Bearer <token>`, and the `authenticate`
middleware checks the signature.

**What I rejected**

- **Session cookies.** An HttpOnly cookie is safer in a browser, because JavaScript
  can't read it. I rejected it because cookies across two domains need exact CORS,
  `SameSite=None; Secure` and credentials settings on both sides, and they behave
  differently between browsers. That is a lot of fiddly setup with a real chance of
  breaking after deployment.

**Why**

A header token behaves the same on localhost and in production, so my time goes into
the ten goals and not into cookie rules.

**Trade-offs I accept**

- The token is kept in `localStorage`, so a cross-site scripting bug could read it.
  A HttpOnly cookie would be safer. The 8-hour expiry limits the damage but does
  not remove the risk.
- Logging out only deletes the token in the browser. The token stays valid until it
  expires, because the server keeps no list of tokens.
- When the token expires, the pages show the server's error message and the person
  must log in again. I did not add an automatic redirect.

**Status:** Active.

---

## Decision 3: No public signup, supervisors create accounts

**Date / session:** Session 1 (the Team page was added in Session 4)

**Context**

Supervisors have powers agents don't, such as reassigning any ticket and closing
tickets. I had to decide how accounts come into existence.

**What I chose**

There is no open registration. A supervisor creates accounts through `POST /users`,
which requires the supervisor role, and the Team page in the app calls it. The first
users (one supervisor and two agents) come from `seed.js`.

**What I rejected**

- **Open registration.** Anyone could sign up, and if the role came from the request
  body they could send `"role": "supervisor"` and give themselves supervisor powers.
  Even with everyone defaulting to agent, strangers would reach customer data.

**Why**

This is an internal tool, so the people who should have accounts are known in
advance. Closing signup removes a whole class of privilege problems, and it matches
the brief's idea that supervisors control who works on what.

**Trade-offs I accept**

- A supervisor creates every account by hand, and there is no self-service signup,
  password reset, role change or removal. For a small team that is fine, and it
  would not scale.
- The demo accounts share one demo password in the seed script. That is acceptable
  for a demo because only hashes are stored, but a real deployment would need unique
  passwords.

**Status:** Active.

---

## Decision 4: Load the user from the database on every request

**Date / session:** Session 1

**Context**

A JWT can carry data, so I could put the user's role in the token and skip a
database query. I had to decide whether to trust the token's contents or look the
user up each time.

**What I chose**

The token only carries the user id. The `authenticate` middleware reads the current
name, email and role from the `users` table on every request and puts them on
`req.user`. Permission checks use that fresh row.

**What I rejected**

- **Trusting the role stored in the token.** It is faster, but a token stays valid
  until it expires, so a demoted or deleted account would keep its old powers for up
  to 8 hours.

**Why**

The role decides what a person may do, and the brief says that difference must be
enforced on the server. I would rather a role change take effect on the next
request. The cost is one small query on the primary key.

**Trade-offs I accept**

- One extra query on every authenticated request. At much higher traffic I would add
  short-lived caching.
- Every request depends on the database being reachable.
- Because the app has no screen to change a role or remove an account, the benefit
  today only applies to a manual change in the database.

**Status:** Active.

---

## Decision 5: Each change and its timeline event in one transaction, with a row lock

**Date / session:** Session 2

**Context**

The timeline can't be edited, so an event that is missing or wrong can never be
repaired afterwards. Two requests could also hit the same ticket at the same moment.

**What I chose**

Every action that changes a ticket opens a transaction, locks that ticket's row with
`FOR UPDATE`, makes the change, writes the timeline event, and commits. If any step
fails, everything rolls back. A database trigger also refuses any update or delete
on `ticket_events` and `replies`.

**What I rejected**

- **Saving the change and the event as separate statements.** A failure in between
  would leave a change with no history.
- **No lock.** Two requests could both pass the lifecycle check and overwrite each
  other.
- **Protecting the timeline in the application only.** A bug in my code could still
  edit history, so the database refuses it too.

**Why**

The timeline must never disagree with the real state, and it has to be right the
first time.

**Trade-offs I accept**

- Requests on the same ticket wait for each other, and each transaction holds one
  connection from a small free-tier pool.
- Events saved in one transaction share a timestamp (`now()` is the transaction
  start), so I sort the timeline by time and then by id.

**Status:** Active.

---

## Decision 6: The lifecycle is a table of allowed moves, and Pending returns to Open only through a customer reply

**Date / session:** Session 2

**Context**

The brief requires New, Open, Pending, Resolved and Closed, a clear message for every
illegal move, a reopen window for Closed tickets, and a clock that resumes when the
customer replies.

**What I chose**

The allowed moves are plain data in `lifecycle.js` (new to open; open to pending or
resolved; pending to open or resolved; resolved to closed or open; closed to open),
and the refusal message is built from that table. A pending ticket goes back to open
only through the "log customer reply" action. Only supervisors can close a ticket,
and a closed ticket can be reopened for 7 days, then it stays closed.

**What I rejected**

- **`if/else` checks spread across controllers**, which are hard to read and easy to
  make inconsistent.
- **Letting an agent move Pending to Open by hand**, which would restart the clock
  without the customer having replied.
- **Letting agents close their own tickets**, since the brief lists closing as a
  supervisor power.

**Why**

One table is easy to read, test and explain, and the same checks serve a single
ticket and bulk actions.

**Trade-offs I accept**

- Customers don't log in, so staff record a customer's reply through an endpoint. In
  a real system it would come from email.
- Seven days and "only supervisors close" are my own choices. Each is one line to
  change, and supervisors could become a bottleneck.

**Status:** Active.

---

## Decision 7: The response clock stores banked time and a cycle number, and alerts are acknowledged per cycle

**Date / session:** Session 2

**Context**

The clock must pause in Pending and resume on a customer reply. An acknowledged
alert must come back if a reopened ticket breaches again.

**What I chose**

Each ticket stores `sla_elapsed_seconds` (time already used), `sla_running_since`
(when the clock last started, empty when paused) and `sla_cycle`. The clock runs in
new and open, pauses in pending, and stops in resolved and closed. Reopening from
resolved or closed starts a new cycle with the clock back at zero. Targets are 1
hour urgent, 4 hours high, 8 hours medium and 24 hours low. A ticket shows an alert
once it has used 80% of its target, until someone acknowledges it for its current
cycle. Whether a ticket is breaching is worked out when it is read and is never
stored.

**What I rejected**

- **A stored deadline**, because pausing would force me to keep moving it.
- **Rebuilding the clock from the timeline on every read**, which is slower and more
  complicated.
- **A stored "breaching" flag**, which goes stale as time passes.
- **Deleting or flagging the ticket on acknowledgement**, which would lose the record
  and could not bring the alert back after a reopen.

**Why**

Banked time makes pausing easy, and an acknowledgement saved against (ticket, cycle)
means a new cycle has none, so the alert returns, which is the rule in the brief.

**Trade-offs I accept**

- I read the response clock as "time the ticket spends with the team until it is
  resolved", not "time until the first reply". That is my interpretation of the
  brief.
- Resetting on reopen forgives the time used before the reopen. The targets and the
  80% window are my own numbers.
- Acknowledging an alert doesn't change the dashboard's "breaching" count, because
  it clears the alert and does not fix the breach. The alert badge refreshes by
  polling (when the page changes and every minute), not by websockets.

**Status:** Active.

---

## Decision 8: Bulk actions run each ticket in its own transaction and reuse the single-ticket logic

**Date / session:** Session 2

**Context**

Some tickets in a selection may not be eligible, and the brief says the result must
report per ticket what succeeded and what was refused and why.

**What I chose**

Bulk close and bulk reassign loop over the selected tickets, run each one in its own
transaction, and return a report with success or refusal and the reason for every
ticket. Bulk close uses the same lifecycle checks as closing one ticket, and bulk
reassign calls the same `reassignWithin` function. A request is limited to 100
tickets, and the routes are supervisor-only.

**What I rejected**

- **One transaction around the whole batch**, where a single refusal would cancel the
  tickets that were fine or fail the whole request, which the brief rules out.
- **Separate bulk-only rules**, which could slowly drift away from the real ones.

**Why**

Reusing the same functions means a ticket is refused for the same reason in bulk as
on its own.

**Trade-offs I accept**

- Up to 100 transactions run one after another, so a big batch is slower.
- Partial success can surprise a user, which is why the page shows the report.

**Status:** Active.

---

## Decision 9: Queue filtering, sorting and paging happen in SQL, built safely

**Date / session:** Session 2

**Context**

The brief requires text search, four filters, three sorts and pagination with a
total, all on the server.

**What I chose**

One function builds the `WHERE`, `ORDER BY` and page numbers from the URL. Priority
sorts by a `CASE` rank (urgent, high, medium, low). Sort columns come from a fixed
list, and every filter value goes in through a `$1` placeholder after being checked
against the allowed values. Search uses `ILIKE` on subject and description, with `%`
and `_` escaped. Agents only ever see tickets where they are the assignee or a
collaborator, and archived tickets are hidden unless asked for.

**What I rejected**

- **Loading every ticket and filtering in the browser**, which the brief forbids and
  which wouldn't scale.
- **Sorting priority alphabetically**, which gives high, low, medium, urgent.
- **Putting the sort text from the URL straight into the SQL**, which allows SQL
  injection.

**Why**

The database is built for this work, and one builder keeps the list, the CSV export
and the access rule consistent.

**Trade-offs I accept**

- `ILIKE '%word%'` scans every row, and `OFFSET` paging slows down on deep pages.
  Both are listed in `schema.md` as what breaks first at 100 times the data.

**Status:** Active.

---

## Decision 10: Styling, first plain CSS, then Tailwind for page styles

**Date / session:** Session 1, reversed in Session 4

**Context**

I needed a styling approach for the client that I could explain line by line, without
spending time on tools I didn't need.

**What I chose**

At first, plain CSS with design tokens in a single `index.css`, with no Tailwind and
no UI library. Each new page added its rules to that file.

**What I rejected at the time**

- **Tailwind**, to avoid another tool and keep every style in one readable place.

**Later reversed:** in Session 4 I switched to Tailwind for page styling. `index.css`
now holds only common styling (the design tokens, the base styles, and the shared
buttons, form fields, notices, chips and panels), and the tokens are exposed to
Tailwind through `@theme` so there is one source of truth for colours and fonts.
Each page's own styling now sits next to its markup in utility classes. What changed
my mind: the single CSS file kept growing with every page, and I wanted common styles
in one file and page styles beside the page that uses them.

**What the switch cost**

I had already built the login page, queue and app shell with plain CSS. I replaced
`index.css` and restyled those pages with Tailwind in one pass.

**Trade-offs I accept**

- Longer class lists in the markup, and time spent restyling screens that already
  worked.

**Status:** Reversed from "plain CSS only".