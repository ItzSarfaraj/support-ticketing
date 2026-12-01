# Architecture

Answer each of these, in your own words, once the system has taken real shape.

- What are the moving pieces, and how do they talk to each other?
- Where does each piece run?
- What is the request path for one representative user action, end to end?
- What did you decide *not* to build, and why?



## The moving pieces

| Piece | Technology | Job | Where it runs |
|---|---|---|---|
| Browser app | React (Vite) | Shows screens, collects input, calls the API | Locally on port 5173. _(Planned: Vercel. Update after deploying.)_ |
| API server | Node.js + Express | Logs people in, checks permissions, applies the ticket rules, talks to the database | Locally on port 4000. _(Planned: Render. Update after deploying.)_ |
| Database | PostgreSQL on Supabase | Stores users, tickets, replies and the timeline | Supabase free tier, connected through the session pooler |

The rule that shapes everything: **the browser is not trusted.** It displays
things and asks for actions. The server decides whether an action is allowed.

## How they talk to each other

```
Browser (React)  --HTTP + JSON, Bearer token-->  Express API  --SQL (pg)-->  PostgreSQL
```

- The browser calls the API with `fetch`, always through one helper
  (`client/src/api/client.js`) that attaches the login token.
- The API answers with JSON. Errors carry a plain-language `error` message that
  the screen shows as it is.
- The API uses the `pg` library with a connection pool and parameterised SQL.
  There is no ORM.
- Login uses a signed JWT sent in the `Authorization` header. The React app and
  the API will be on different domains, so I avoided cookies.

## Folder layout

```
server/
  server.js          starts Express and mounts the routes
  db.js              the shared connection pool
  migrate.js         rebuilds the tables from db/schema.sql (wipes data)
  seed.js            creates the demo users (safe to re-run)
  db/schema.sql      the tables, constraints, triggers and indexes
  middleware/        authenticate and requireRole
  routes/            which URL and method goes to which controller
  controllers/       the logic: validate, query, respond
client/src/
  main.jsx, App.jsx  entry point and the route table
  api/               the only code that talks to the server
  context/           shared state (who is logged in)
  components/        reusable pieces (layout, protected route, notice)
  pages/             one file per screen
```

The server and client mirror each other by feature. When tickets are added, there
will be `ticketRoutes.js` and `ticketController.js` on the server and
`api/tickets.js` on the client.

## One request, end to end: logging in

This is the request path I have actually built and tested. _(Replace it with
"an agent resolves a ticket" once the lifecycle exists, since that shows the
permission and transaction path properly.)_

1. The user types an email and password on the login page and presses Log in.
2. `LoginPage` calls `login()` from `AuthContext`, which calls
   `api('/auth/login', ...)`.
3. `fetch` sends `POST /auth/login` to the API. The browser first checks CORS:
   the server only allows the origin listed in `CLIENT_URL`.
4. `server.js` parses the JSON and routes the request to `authRoutes.js`, which
   hands it to `authController.login`. Login has no auth middleware because it
   is the step that gives the user a token.
5. The controller looks the user up by email (case-insensitive) with a
   parameterised query and compares the password to the stored bcrypt hash.
6. If either the email or the password is wrong, the response is the same
   `401 Invalid email or password`, so it doesn't reveal which emails exist.
7. If both are right, the server signs a JWT containing only the user id
   (valid for 8 hours) and returns it with the user's name, email and role.
8. The browser stores the token and the user in React state. On later requests
   the `authenticate` middleware verifies the token, **re-reads the user from
   the database** and puts it on `req.user`.
9. `requireRole('supervisor')` then allows or refuses supervisor-only routes with
   a `403` and a message. The 401 vs 403 split is: 401 means "I don't know who
   you are", 403 means "I know who you are, but you can't do this".

## What I decided not to build (and why)

- **Public signup.** Anyone could create themselves a supervisor. Supervisors
  create accounts instead.
- **Cookie sessions.** Cross-domain cookies are fiddly; I use a header token.
- **An ORM.** The hard queries need raw SQL anyway.
- **Password reset, change password, refresh tokens, logout on the server.**
  Not needed for the ten goals. Logout only deletes the token in the browser.
- **Real-time updates.** The queue refreshes when the user acts. No websockets.
- **A separate customers table or customer login.** Customers are just a name and
  email on the ticket. A customer reply is logged by staff.
- **Email intake.** Tickets are created in the app, not read from an inbox.
