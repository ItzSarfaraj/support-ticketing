# Schema

Answer each of these, in your own words.

- Table by table: what columns and types does each one have?
- Which relationships are one-to-many, and which are many-to-many?
- Which constraints are enforced by the database, and which by application code — and why did you draw the line there?
- What did you deliberately denormalise?
- What would break first if this had 100x the data?

The database is PostgreSQL on Supabase. The full SQL is in `server/db/schema.sql`.

---

## 1. Table by table: columns and types

### users
The people who log in. Agents and supervisors share one table, and `role` tells
them apart.

| Column | Type | Notes |
|---|---|---|
| id | integer, auto-generated | primary key |
| name | text | |
| email | text | unique, used to log in |
| password_hash | text | bcrypt hash, never the real password |
| role | text | only `agent` or `supervisor` |
| created_at | timestamptz | |

### tickets
One row per customer problem. It holds the current state of the ticket.

| Column | Type | Notes |
|---|---|---|
| id | integer, auto-generated | primary key |
| subject, description | text | |
| requester_name, requester_email | text | who the customer is |
| priority | text | `low`, `medium`, `high`, `urgent` |
| category | text | `bug`, `billing`, `how-to`, `other` |
| status | text | `new`, `open`, `pending`, `resolved`, `closed`; default `new` |
| primary_assignee_id | integer | points to users; can be empty if unassigned |
| created_by | integer | points to users |
| sla_elapsed_seconds | integer | response time already used up |
| sla_running_since | timestamptz | when the stopwatch last started; empty when paused |
| sla_cycle | integer | starts at 1, goes up when a ticket is reopened |
| created_at, updated_at | timestamptz | |
| resolved_at, closed_at | timestamptz | filled when those moves happen |
| archived_at | timestamptz | empty means active; filled means archived |

### ticket_collaborators
Links tickets to the extra agents who help on them. Columns: `ticket_id`,
`user_id`, `added_at`. The primary key is the pair (ticket_id, user_id), so the
same person can't be added to the same ticket twice.

### replies
Messages inside a ticket.

| Column | Type | Notes |
|---|---|---|
| id | integer | primary key |
| ticket_id | integer | the one ticket it belongs to, required |
| author_id | integer | the staff member; empty for customers |
| author_type | text | `staff` or `customer` |
| body | text | the message |
| is_internal | boolean | true = team-only note, false = customer-visible |
| created_at | timestamptz | |

### ticket_events
The permanent timeline of a ticket.

| Column | Type | Notes |
|---|---|---|
| id | integer | primary key |
| ticket_id | integer | |
| type | text | `created`, `status_change`, `reassigned`, `reply`, `collaborator_added`, `archived`, `restored` |
| actor_id | integer | who did it; empty when the customer did |
| old_value, new_value | text | e.g. `open` to `pending`, or old and new assignee |
| reply_id | integer | set when the event is a reply |
| created_at | timestamptz | |

### sla_acknowledgements
Records that an agent dismissed an SLA alert. Columns: `ticket_id`, `cycle`,
`user_id`, `acknowledged_at`. The primary key is (ticket_id, cycle), so there is
one acknowledgement per ticket per cycle.

---

## 2. One-to-many and many-to-many relationships

**One-to-many**

- One user is primary assignee of many tickets.
- One ticket has many replies. Each reply belongs to exactly one ticket,
  because `replies.ticket_id` is required.
- One ticket has many timeline events.

**Many-to-many**

- Tickets and collaborators. A ticket can have many collaborators, and one
  agent can collaborate on many tickets. A single column can't hold that, so
  the link table `ticket_collaborators` sits in the middle, with one row per
  (ticket, agent) pair.

---

## 3. Database constraints vs application code

**Enforced by the database**, so they hold even if my code has a bug:

- Allowed values for role, priority, category, status and event type (CHECK).
- Unique email addresses.
- Foreign keys: a ticket can't point to a user that doesn't exist, and a reply
  can't point to a missing ticket.
- A staff reply must have an author, and a customer reply must not (CHECK).
- A customer can't write an internal note (CHECK).
- Replies and timeline events can never be updated or deleted. A trigger
  refuses it, even for supervisors.
- A collaborator can only be added once per ticket (composite primary key).

**Enforced by application code**, checked by the server before saving:

- Who may do what: agent vs supervisor, and primary assignee or collaborator.
- Which status changes are allowed (the lifecycle table) and the reopen window.
- The target response time for each priority and the "at risk" threshold.
- Working out whether a ticket is breaching.
- Bulk actions reporting success or refusal for each ticket.

**Why I drew the line there:** rules that must never be broken (history can't be
rewritten, only valid values) are the last safety net, so they live in the
database. Rules that are business decisions and likely to change (SLA times,
who can close, the reopen window) are easier to adjust and test in code, and
they need to produce a clear message explaining a refusal, which a database
error does poorly.

---

## 4. What I deliberately denormalised

Denormalised means storing something that could be worked out from other data,
to make reading simpler or faster.

- **`status` on tickets.** The history also exists in `ticket_events`, but the
  ticket holds the current state so the queue doesn't have to rebuild it from
  events.
- **`resolved_at` and `closed_at`.** They could be found in the events, but the
  dashboard's "resolved this week" and the reopen window check read them
  directly.
- **The SLA fields** (`sla_elapsed_seconds`, `sla_running_since`, `sla_cycle`).
  They store the stopwatch state instead of recalculating it from the whole
  timeline.
- **`requester_name` and `requester_email` on the ticket**, with no customers
  table. Customers never log in and the brief only asks for a requester, so a
  table would add joins I don't use. The cost is that the same customer's
  details repeat across tickets.

**Not stored on purpose:** whether a ticket is "breaching". It changes with
time, so a stored value would go stale. It is calculated when needed.

The risk with denormalised data is that copies disagree. To limit that, a
status change updates the ticket and writes its event inside one transaction.

---

## 5. What would break first at 100x the data

These are my expectations, not things I measured.

1. **Text search.** `ILIKE '%word%'` on subject and description can't use a
   normal index, so it scans every row. The fix would be Postgres full-text
   search or a trigram index.
2. **Deep pagination.** `OFFSET` gets slower the further the page number goes,
   because the database still counts past all the skipped rows. The fix would be
   keyset pagination.
3. **`ticket_events` and `replies` grow fastest**, since every action adds rows.
   Opening one ticket stays fast thanks to the index on (ticket_id, created_at),
   but dashboard queries that scan events would slow down. I could partition by
   date or keep summary counts.
4. **Dashboard and alert queries** recalculate every time. With many open
   tickets they would need caching or precomputed counts.
5. **The total match count** (`COUNT(*)` for "137 matches") gets slow on large
   filtered sets.
6. **Free-tier limits** on Supabase connections and storage would likely be hit
   before the SQL itself becomes the problem.

---

## Things I'd change with more time

_Fill this in honestly after building, for example a column that turned out
unused or a constraint that caused trouble._