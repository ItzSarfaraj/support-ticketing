-- DEVELOPMENT RESET: drops everything so this file can be re-run.
-- Never run this against real data.
DROP TABLE IF EXISTS sla_acknowledgements CASCADE;
DROP TABLE IF EXISTS ticket_events CASCADE;
DROP TABLE IF EXISTS replies CASCADE;
DROP TABLE IF EXISTS ticket_collaborators CASCADE;
DROP TABLE IF EXISTS tickets CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP FUNCTION IF EXISTS forbid_modification() CASCADE;

CREATE TABLE users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('agent', 'supervisor')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tickets (
  id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  subject             TEXT NOT NULL,
  description         TEXT NOT NULL,
  requester_name      TEXT NOT NULL,
  requester_email     TEXT NOT NULL,
  priority            TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  category            TEXT NOT NULL CHECK (category IN ('bug', 'billing', 'how-to', 'other')),
  status              TEXT NOT NULL DEFAULT 'new'
                      CHECK (status IN ('new', 'open', 'pending', 'resolved', 'closed')),
  primary_assignee_id INTEGER REFERENCES users(id),
  created_by          INTEGER NOT NULL REFERENCES users(id),

  -- SLA stopwatch (see lifecycle notes)
  sla_elapsed_seconds INTEGER NOT NULL DEFAULT 0,
  sla_running_since   TIMESTAMPTZ DEFAULT now(),
  sla_cycle           INTEGER NOT NULL DEFAULT 1,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at         TIMESTAMPTZ,
  closed_at           TIMESTAMPTZ,
  archived_at         TIMESTAMPTZ
);

CREATE TABLE ticket_collaborators (
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id   INTEGER NOT NULL REFERENCES users(id),
  added_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (ticket_id, user_id)
);

CREATE TABLE replies (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id   INTEGER NOT NULL REFERENCES tickets(id),
  author_id   INTEGER REFERENCES users(id),
  author_type TEXT NOT NULL CHECK (author_type IN ('staff', 'customer')),
  body        TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- staff replies need an author, customer replies have none
  CHECK ((author_type = 'staff' AND author_id IS NOT NULL)
      OR (author_type = 'customer' AND author_id IS NULL)),
  -- a customer cannot write an internal note
  CHECK (NOT (author_type = 'customer' AND is_internal))
);

CREATE TABLE ticket_events (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id  INTEGER NOT NULL REFERENCES tickets(id),
  type       TEXT NOT NULL CHECK (type IN
             ('created', 'status_change', 'reassigned', 'reply', 'collaborator_added', 'archived', 'restored')),
  actor_id   INTEGER REFERENCES users(id),   -- NULL when the customer acted
  old_value  TEXT,
  new_value  TEXT,
  reply_id   INTEGER REFERENCES replies(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sla_acknowledgements (
  ticket_id       INTEGER NOT NULL REFERENCES tickets(id),
  cycle           INTEGER NOT NULL,
  user_id         INTEGER NOT NULL REFERENCES users(id),
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (ticket_id, cycle)
);

-- History cannot be rewritten: the database itself refuses UPDATE and DELETE.
CREATE FUNCTION forbid_modification() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '% on % is not allowed: history is append-only', TG_OP, TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ticket_events_append_only
  BEFORE UPDATE OR DELETE ON ticket_events
  FOR EACH ROW EXECUTE FUNCTION forbid_modification();

CREATE TRIGGER replies_append_only
  BEFORE UPDATE OR DELETE ON replies
  FOR EACH ROW EXECUTE FUNCTION forbid_modification();

-- Indexes for the queue's filters, sorts and joins
CREATE INDEX idx_tickets_status      ON tickets(status);
CREATE INDEX idx_tickets_assignee    ON tickets(primary_assignee_id);
CREATE INDEX idx_tickets_created_at  ON tickets(created_at);
CREATE INDEX idx_tickets_archived    ON tickets(archived_at);
CREATE INDEX idx_collab_user         ON ticket_collaborators(user_id);
CREATE INDEX idx_replies_ticket      ON replies(ticket_id, created_at);
CREATE INDEX idx_events_ticket       ON ticket_events(ticket_id, created_at);