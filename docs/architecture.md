# Architecture

## The moving pieces

| Piece | Technology | Job |
|---|---|---|
| Browser app | React, Vite and Tailwind | Shows screens, collects input, and calls the API |
| API server | Node.js and Express | Logs people in, checks who may do what, applies the ticket rules, and talks to the database |
| Database | PostgreSQL on Supabase | Stores users, tickets, replies and the permanent timeline |

The rule that shapes everything: **the browser is not trusted.** It displays things
and asks for actions. The server decides whether an action is allowed, and the
database is the last safety net.

```mermaid
flowchart LR
  subgraph Browser["Browser: React, Vite, Tailwind"]
    Pages["pages/"] --> Api["api/ helpers"]
    Ctx["AuthContext and AlertCountContext"]
  end

  subgraph Server["API server: Node and Express"]
    Entry["server.js"] --> Routes["routes/"]
    Routes --> Mw["middleware: authenticate, requireRole"]
    Mw --> Ctrl["controllers/"]
    Ctrl --> Utils["utils: lifecycle, sla, ticketAccess, events, withTransaction"]
  end

  Db[("PostgreSQL on Supabase")]

  Api -- "HTTP and JSON, Bearer token" --> Entry
  Utils -- "SQL through pg pool, session pooler" --> Db
```

## How they talk to each other

- The browser calls the API with `fetch`, always through one helper
  (`client/src/api/client.js`) that attaches the login token. Screens never write
  their own `fetch`.
- The API answers with JSON. Refusals carry a plain-language `error` message that
  the screen shows as it is.
- The API uses the `pg` library with a connection pool and parameterised SQL
  (`$1`, `$2`), so user input is never part of the query text. There is no ORM.
- Login uses a signed JWT sent in the `Authorization` header. The token carries
  only the user id, and the server re-reads the user from the database on every
  request, so a role change takes effect immediately.
- The server and client mirror each other by feature. Tickets have
  `ticketRoutes.js` and `ticketController.js` on the server and `api/tickets.js`
  on the client.

## Where each one runs

| Piece | Locally | Deployed |
|---|---|---|
| React app | `http://localhost:5173` | FILL IN: host and URL |
| API server | `http://localhost:4000` | FILL IN: host and URL |
| Database | Supabase (same database for local and deployed use) | FILL IN: confirm whether the deployed app uses the same database |

Settings that differ between machines are environment variables and never in the
repository: `DATABASE_URL`, `JWT_SECRET`, `PORT` and `CLIENT_URL` for the server,
and `VITE_API_URL` for the client. The server only accepts browser requests from
the origin in `CLIENT_URL` (CORS).

## Folder layout

```
server/
  server.js            starts Express, mounts each routes file, holds the error handler
  db.js                the shared connection pool
  migrate.js           rebuilds the tables from db/schema.sql (wipes data)
  seed.js              demo users and 30 demo tickets (safe to re-run)
  db/schema.sql        tables, constraints, indexes and the append-only triggers
  middleware/          auth.js: authenticate and requireRole
  routes/              which URL and method goes to which controller
  controllers/         auth, user, ticket, queue, bulk, alert, dashboard
  utils/               lifecycle, sla, ticketAccess, accessFilter, events,
                       withTransaction, queueFilters, csv, constants, httpError
client/src/
  main.jsx, App.jsx    entry point and the route table
  index.css            design tokens, base styles and shared pieces only
  api/                 the only code that talks to the server
  context/             who is logged in, and the alert count for the badge
  hooks/               useCountUp
  utils/               labels and date formatting
  components/          layout, badges, pagination, timeline, reply box,
                       tilt card, charts
  pages/               login, dashboard, queue, ticket, ticket form, alerts, team
```

## One request, end to end: an agent resolves a ticket

This path shows each rule in the system: login, the permission check, the
lifecycle, the SLA clock, the transaction and the timeline.

```mermaid
sequenceDiagram
  actor Agent
  participant UI as TicketPage (React)
  participant API as api/client.js
  participant Auth as authenticate middleware
  participant Ctl as ticketController
  participant Rules as ticketAccess.js and lifecycle.js
  participant DB as PostgreSQL

  Agent->>UI: Click Resolve
  UI->>API: changeTicketStatus(id, resolved)
  API->>Auth: POST /tickets/:id/status with Bearer token
  Auth->>DB: Read the user from the id in the token
  DB-->>Auth: User row with role
  Auth->>Ctl: req.user is set
  Ctl->>DB: BEGIN
  Ctl->>Rules: loadTicketForUser
  Rules->>DB: SELECT ticket FOR UPDATE, check collaborator row
  alt not the assignee, a collaborator or a supervisor
    Rules-->>Ctl: throws HttpError 403
    Ctl->>DB: ROLLBACK
    Ctl-->>API: 403 with message
  else allowed
    Ctl->>Rules: assertMoveAllowed
    alt illegal move
      Rules-->>Ctl: throws HttpError 409 with the reason
      Ctl->>DB: ROLLBACK
      Ctl-->>API: 409 with message
    else legal move
      Ctl->>DB: UPDATE status, bank SLA time, stop the clock, set resolved_at
      Ctl->>DB: INSERT status_change event
      Ctl->>DB: COMMIT
      Ctl-->>API: 200 with the updated ticket
    end
  end
  API-->>UI: JSON or the error message
  UI-->>Agent: Reload the ticket and show the new timeline entry or the red message
```

In words:

1. The agent clicks Resolve. The page calls `changeTicketStatus`, which sends
   `POST /tickets/:id/status` with the token.
2. `authenticate` checks the token's signature, then reads the user from the
   database. No token or a bad one gives a 401.
3. The controller opens a transaction and loads the ticket with a row lock.
4. `canActOnTicket` allows a supervisor, the primary assignee or a collaborator.
   Anyone else gets a 403.
5. `assertMoveAllowed` looks the move up in the lifecycle table. An illegal move
   gets a 409 that names the allowed next statuses.
6. `changeStatus` saves the new status, adds the time used so far to the ticket's
   banked SLA time, stops the clock, and records `resolved_at`.
7. The timeline event is written in the same transaction, then everything commits.
   If any step failed, everything rolls back, so the history can never disagree
   with the data.
8. The page reloads the ticket and shows the new timeline entry, or the server's
   message in a red box.

## Who may do what

```mermaid
flowchart TD
  A["Request arrives"] --> B{"Valid token?"}
  B -- no --> X1["401: not logged in"]
  B -- yes --> C["Load the user from the database"]
  C --> D{"Supervisor-only route?"}
  D -- "yes, and the user is an agent" --> X2["403: needs the supervisor role"]
  D -- otherwise --> E{"Supervisor, primary assignee or collaborator of this ticket?"}
  E -- no --> X3["403: not your ticket"]
  E -- yes --> F["Run the action inside a transaction"]
```

The 401 and the 403 mean different things. 401 is "I don't know who you are".
403 is "I know who you are, but you can't do this".

## The ticket lifecycle

```mermaid
stateDiagram-v2
  [*] --> New
  New --> Open
  Open --> Pending
  Open --> Resolved
  Pending --> Open: customer reply only
  Pending --> Resolved
  Resolved --> Closed: supervisor only
  Resolved --> Open: reopen, new SLA cycle
  Closed --> Open: within 7 days, new SLA cycle
```

The allowed moves are plain data in `utils/lifecycle.js`, and the refusal messages
are built from that table. A pending ticket returns to open only through the
"log customer reply" action, so the clock can't be restarted by hand.

## The response clock and alerts

```mermaid
flowchart TD
  A["Status changes"] --> B{"Leaving new or open?"}
  B -- yes --> C["Add the time used to sla_elapsed_seconds and clear sla_running_since: the clock stops or pauses"]
  B -- no --> D{"Entering open?"}
  D -- "from pending" --> E["Set sla_running_since to now: the clock resumes"]
  D -- "from resolved or closed" --> F["sla_cycle plus 1, elapsed back to 0, clock starts"]
  D -- no --> G["Clock unchanged"]
```

```mermaid
flowchart TD
  A["Ticket"] --> B{"Clock running and not archived?"}
  B -- no --> N["No alert"]
  B -- yes --> C{"Used 80 percent or more of the target?"}
  C -- no --> N
  C -- yes --> D{"Acknowledged for the current cycle?"}
  D -- yes --> N
  D -- no --> Y["Shows in Alerts and in the badge count"]
```

Whether a ticket is breaching is worked out whenever it is read and is never
stored, because it changes with time. An acknowledgement belongs to one cycle, so
a reopened ticket that breaches again shows its alert again.

## What I decided not to build (and why)

- **Public signup.** Anyone could make themselves a supervisor. Supervisors create
  accounts on the Team page instead.
- **Editing or removing accounts.** The brief doesn't ask for it, so there is no
  password change, role change or deactivation.
- **Cookie sessions.** The app and the API will be on different domains, and
  cross-site cookies are fiddly, so I use a header token.
- **An ORM.** The difficult queries need raw SQL anyway, and it keeps every query
  visible and explainable.
- **Real-time updates.** The clock shows its state when the page loads, and the
  alert badge refreshes when the page changes and once a minute. No websockets.
- **A separate customers table, customer login or email intake.** Customers are a
  name and an email on the ticket, and staff record a customer's reply.
- **A chart library and an animation library.** The two charts are SVG components I
  wrote, and the motion is CSS.
- **Automated tests.** I tested by hand against a list of requests and expected
  results. FILL IN whether this is still true when you submit.
- **The stretch ideas.** None were started, since all ten goals came first.

## Deployment

FILL IN after deploying:

| Item | Value |
|---|---|
| Live app URL | |
| API URL | |
| Where the database is | |
| Environment variables set on the API host | |
| Environment variable set on the client host | |
| Anything that went wrong, and what fixed it | |
| Free tier sleeps? How long the first load takes | |