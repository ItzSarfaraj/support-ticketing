# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** https://github.com/ItzSarfaraj/support-ticketing
- **Live application:** https://support-ticketing-kappa.vercel.app/

## Notes for the reviewer

<Anything we should know before opening the link — e.g. your host sleeps when idle and the first
request can take up to a minute.>

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| supervisor | siddiqui@gmail.com | raja786921|
| <agent> |sarfaraj@gmail.com |12345678 |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React (Vite), CSS | Fast development, reusable components, and responsive UI. |
| Backend | Node.js, Express.js | To build REST APIs and handle authentication, ticket operations, and business logic. |
| Database | PostgreSQL (Supabase) | Relational database suitable for managing tickets, users, replies, and ticket history. |
| Hosting | Vercel (Frontend), Render (Backend), Supabase (Database) | Free-tier hosting with managed database services and easy deployment. | 

## Goal checklist

Mark each honestly. Partial is fine — say what is partial.

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Implemented authentication with supervisor and agent roles, including role-based permissions. |
| 2 | Tickets | Done | Ticket creation, editing, archiving, and restoration implemented. |
| 3 | Replies inside tickets | Done | Added customer-visible replies and internal notes with author and timestamp. |
| 4 | Ticket lifecycle | Done | Implemented ticket status transitions, SLA clock handling, and reopening restrictions. |
| 5 | Collaborators | Done | Supports primary assignees and multiple collaborators per ticket. |
| 6 | Finding tickets | Done | Server-side search, filtering, sorting, and pagination implemented. |
| 7 | Bulk actions and CSV export | Done | Supports bulk reassignment, bulk closing, per-ticket results, and CSV export. |
| 8 | Dashboard | Done | Displays ticket statistics, status breakdown, agent workload, and weekly resolution chart. |
| 9 | History you cannot rewrite | Done | Maintains a timeline of status changes, reassignments, and replies. |
| 10 | SLA alerts | Done | Displays approaching and breached SLA alerts with acknowledgement support. |

## How much time did you actually spend?

I initially planned to complete the project in around 12 hours, divided into six sessions of approximately 2 hours each. However, the actual development took longer than expected, especially during backend implementation, database configuration, frontend integration, and deployment.

The backend implementation and testing required more time because I wanted to understand and verify the business rules rather than just make the endpoints work. Deployment and final testing also took additional time.

Overall, I spent approximately **13hours** completing the application, including development, testing, deployment, and documentation.

## What would you do next, with another 12 hours?

I would focus on improving reliability, testing, and maintainability rather than adding too many new features.

1. **Automated testing:** Add unit and integration tests for ticket lifecycle transitions, role permissions, SLA calculations, and bulk operations.
2. **Better error handling:** Standardize API error responses and improve frontend error messages.
3. **Performance improvements:** Review database queries, add indexes where needed, and optimize dashboard and ticket queue responses.
4. **Real-time updates:** Add WebSockets so agents can see ticket updates and SLA alerts without refreshing the page.
5. **Account management:** Add features for supervisors to manage agent accounts, including deactivation and password changes.
6. **Security review:** Review authentication, authorization, input validation, and API protection.

I would prioritize automated testing and security before working on optional features.

## What are you least happy with in this codebase, and why?

The area I am least happy with is automated testing. Most of my verification was done manually using API testing tools and by checking workflows through the browser.

Although I tested the major features with both supervisor and agent accounts, automated tests would make it easier to catch regressions when changing existing functionality.

I also think the frontend could be organized further as the number of pages and reusable components has increased. Some components could be split into smaller units to make future changes easier.

Given more time, I would first improve test coverage and then refactor the frontend without changing the existing business logic.
