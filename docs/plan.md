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
| 1 | Repo setup, docs stubs, DB schema, auth, roles middleware, seed script, first deploy | Everything depends on users, roles and the schema. Deploying early surfaces hosting problems while there is still time to fix them. | 2h |
| 2 | Tickets CRUD, archive/restore, replies, writing timeline events | The core data. The timeline events are written from the start so history is never missing. | 2h |
| 3 | Lifecycle transition table, SLA clock, reopen window, collaborators | The hardest logic. Done early so the other features can rely on it. | 2h |
| 4 | Queue: search, filters, sorting, pagination, "my tickets", bulk reassign/close, CSV export | Needs tickets, roles and collaborators to already exist. | 2h |
| 5 | Dashboard, SLA alerts, nav badge, acknowledgement | Reads data produced by earlier sessions, so it comes last among features. | 2h |
| 6 | Tests for the lifecycle and permissions, UI polish, final deploy, SUBMISSION.md, finishing docs | Buffer for things that went wrong, plus the submission requirements. | 2h |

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
 | 1 | Repo setup, docs stubs, database schema, login and roles, seed script, minimal UI | Everything else depends on users, roles and the schema, so they came first. | 3h:00 |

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
 | 2 | Tickets, replies, collaborators, reassign, ticket lifecycle, SLA clock, queue with search and filters, bulk actions, CSV export, demo seed (server only, tested with Thunder Client) | The rules decide what every screen shows and what each role may do, so I built and tested the server first. | 4-HOURS |

## Estimated vs actual

- **Session 2:** took longer than the 2 hours I planned, and it covered the
  server work I had planned across Sessions 2, 3 and 4.
  - **What went as planned:** creating and editing tickets, archive and
    restore, replies (internal and customer-visible), collaborators and
    reassign, the lifecycle table with clear refusal messages, the SLA clock
    that pauses in Pending, the customer-reply endpoint, the queue with search,
    filters, sorting and pagination done in SQL, bulk close and reassign with a
    per-ticket report, CSV export, and a seed with 30 demo tickets. Every change
    and its timeline event are saved in one transaction.
  - **What took extra time:**  As the Ui is not built yet i Have to use demo datas to test the overall working.   Tested the endpoints using postamn . Some error occured due to wrong imports and wrong file names. Tracked the    file corrected the error.Checking the endpoints with postaman takes time that i have not planned for.
  - **What I changed from the plan:** I merged the server parts of Sessions 2,
    3 and 4 into one longer session because the lifecycle, the permissions and
    the queue depend on each other, and I wanted to test the rules before
    building any screen. The rows for Sessions 3 and 4 now only contain the
    screens.
  - **What I did not build yet:** no ticket screens exist. Everything in this
    session was tested through Thunder Client, and the queue page, ticket page,
    create form, bulk buttons, alerts and dashboard are still to do.
  - **What I moved:** the first deploy is still not done. It moves to Session 3.

## What I cut or postponed (add these lines)

- The first deploy is postponed again (see above).
- Alerts and the dashboard are not started; they come next.
- No automated tests yet. I tested by hand with a list of requests and the
  expected result for each, including the permission refusals and the
  per-ticket bulk report.
- Customers do not log in. A customer reply is recorded by staff through an
  endpoint, because I did not build email intake.

## What I learned

- A transaction saves a change and its timeline event together, so the history
  can never disagree with the data. I also lock the ticket row while changing it
  so two requests can't overwrite each other.
- User input goes into SQL through placeholders (`$1`, `$2`), never into the
  query text, which prevents SQL injection. Sort columns come from a fixed list
  because placeholders can't be used for column names.
- FILL IN one real thing you found out while testing, in your own words (for
  example about route order, timestamps, or the lifecycle rules). Delete this
  line if you have nothing to add.


- Session 3:
 | 3 | First screen: queue page with search, filters, sorting, pagination, CSV export and bulk actions | The queue is the main screen and tests the server rules in a real browser, so it came before the other pages. | 1h:00 |

## Estimated vs actual

- **Session 3:** took about 1 hour. It was the first session with screens, because
  Sessions 1 and 2 covered the rules on the server.
  - **What went as planned:** the queue page works end to end. Search, the
    status, priority, category and assignee filters, sorting, and pagination with
    the total number of matches are all done by the server and not in the
    browser. CSV export downloads the currently filtered queue. Supervisors can
    select tickets and bulk reassign or bulk close, and the page shows what
    succeeded and what was refused for each ticket.
  - **What took extra time:** FILL IN, or delete this line if nothing did.
  - **What I did not build yet:** the ticket page, the create and edit form, the
    alerts page with its navigation badge, and the dashboard.
  - **What I moved:** the first deploy, which is now planned for Session 4.

## What I cut or postponed (add these lines)

- The first deploy is postponed again (see above).
- No live-updating clock. The response time shows its state at the moment the page
  loads, and reloading refreshes it.
- No automated tests yet. I check each screen by hand against a list of actions
  and the expected result.

## What I learned

- When filters change, the page must go back to page 1, and a slow old response
  must not overwrite a newer one.
- I implemented the search,pagination and filtering feature step by step bcz i wanted to learn, how to create and implement searching, pagination and filter.

- Session 4:
 | 4 | Tailwind for page styling, ticket page, create and edit form, alerts page with navigation badge, dashboard with charts, Team page, top navbar, final visual polish | The ticket page is where agents spend their time and where most lifecycle rules show up, so it came first. The rest followed the order of the ten goals. | 3 HOURS |

## Estimated vs actual

- **Session 4:** took about 3hr, took  longer than planned, because it
  covered all the remaining screens".
  - **What went as planned:** every goal now has a screen.
    - *Ticket page:* a timeline of replies, status changes, reassignments and
      collaborators in time order, with internal notes and customer replies shown
      differently. Staff can reply, add an internal note, or log what the customer
      wrote, and a pending ticket goes back to open when the customer replies. The
      status buttons only show moves the server allows, and the server still
      refuses anything else. Supervisors can reassign and add collaborators, and
      any ticket can be archived and restored.
    - *Create and edit form:* one page serves both. An agent's new ticket is
      assigned to them, and a supervisor can choose the assignee.
    - *Alerts and dashboard:* an alerts page with a count badge in the navigation
      and an Acknowledge button for the assignee. The dashboard shows the four
      headline numbers, a donut for tickets by status, an area chart of tickets
      resolved per week over the last eight weeks, and a table by agent for
      supervisors. Both charts are drawn as SVG by my own components.
  - **What I changed from the plan:**
    - I decided that `index.css` would hold only common styling and that each
      page would use Tailwind. This reverses my earlier choice of plain CSS only
      and is recorded in `decisions.md`. I then restyled the login, queue and
      other pages to match.
    - I added a Team page so supervisors can create accounts, because the server
      endpoint existed but nothing in the interface used it.
    - I replaced the sidebar with a top navbar to give the queue table and the
      ticket page more width.
    - I did a final visual pass: a refined palette, page and card animations,
      tilting cards, and the hand-built charts.
  - **What I did not build yet:** the deploy, `SUBMISSION.md` and the README. These
    are planned for Session 5, together with the remaining documentation.
  - **What I moved:** the first deploy, again. It moves to Session 5.

## What I cut or postponed (add these lines)

- The first deploy is postponed again (see above).
- No screen to edit, deactivate or delete an account. A supervisor can only create
  one. The brief doesn't ask for more.
- The response clock shows its state when the page loads and doesn't tick live.
  The alert badge refreshes when the page changes and once a minute, not through
  websockets.
- No chart or animation library. Two charts did not justify a dependency.
- No automated tests. I check each screen by hand against a list of actions and
  the expected result. FILL IN whether the key checks have been run yet.

## What I learned

- The buttons only hide what the server would refuse. The server checks every
  move, so the interface is a convenience and not the security.
- A Tailwind utility cannot override a normal rule outside its layers, so shared
  styles go in the `components` layer and one-off styling goes in the markup.
- Two effects that both use `transform` on one element fight each other, so the
  page-entry animation sits on a wrapper and the tilt sits inside it.

  
- Session 5:
  | 5 | Deployment, environment configuration, database connection on production, demo data setup, and end-to-end testing | After completing all screens, I deployed the application and tested the complete workflow using both agent and supervisor accounts. | 1h:00 |

## Estimated vs actual

- **Session 5:** took around 1 hours.
  - **What went as planned:** deployed the frontend, backend, and database using their respective hosting services. Configured environment variables and connected the deployed frontend with the production API. Added demo data and tested the application using both roles.
  - **What took extra time:** configuring production environment variables, checking the database connection, and fixing deployment-related issues.
  - **What I tested:** login, ticket creation, replies, status transitions, permissions, collaborators, bulk actions, CSV export, dashboard, and SLA alerts.
  - **What I changed:** fixed issues discovered during testing and verified the main workflows on the deployed application.

## What I cut or postponed

- No additional stretch features were added.
- Focused on making the existing ten requirements work reliably rather than adding new functionality.

## What I learned

- Local and production environments can behave differently because of environment variables, CORS configuration, and database connection settings.
- Testing the complete workflow with different user roles helps identify issues that individual endpoint testing may miss.

- Session 6:
  | 6 | Final tuning, bug fixes, UI consistency, documentation review, README and SUBMISSION.md, final verification | The main features were already implemented, so this session was reserved for improving reliability and preparing the final submission. | 1 h:00 |

## Estimated vs actual

- **Session 6:** took around 1 hr.
  - **What went as planned:** reviewed the application, fixed remaining UI and functional issues, checked the main workflows again, and completed the project documentation.
  - **What I refined:** adjusted spacing, responsiveness, button states, loading indicators, and error messages. Made small improvements to the dashboard and ticket pages.
  - **Documentation:** reviewed `architecture.md`, `schema.md`, `plan.md`, `decisions.md`, and `ai-prompts.md`. Updated the README and completed `SUBMISSION.md`.
  - **Final verification:** checked the deployed application using both supervisor and agent accounts and verified that the main requirements were working.

## What I cut or postponed

- Did not implement optional stretch features.
- Did not add automated real-time updates using WebSockets.
- Left further performance optimization and additional automated testing for future improvements.

## What I learned

- A final review is important because features that work individually can still have integration issues.
- Keeping documentation updated alongside implementation makes it easier to explain technical decisions and project limitations.
