const pool = require("../db");
const withTransaction = require("../utils/withTransaction");
const HttpError = require("../utils/httpError");
const { recordEvent } = require("../utils/events");
const { parseId, loadTicketForUser } = require("../utils/ticketAccess");
const { PRIORITIES, CATEGORIES } = require("../utils/constants");
const {
  ALLOWED_MOVES,
  assertMoveAllowed,
  changeStatus,
} = require("../utils/lifecycle");
const { getSlaInfo } = require("../utils/sla");

// ---------- small validators ----------
function requireText(value, name) {
  if (typeof value !== "string" || !value.trim())
    throw new HttpError(400, `${name} is required.`);
  return value.trim();
}
// For edits: undefined means "leave unchanged"
function optionalText(value, name) {
  return value === undefined ? null : requireText(value, name);
}
function checkChoice(value, allowed, name) {
  if (!allowed.includes(value))
    throw new HttpError(400, `${name} must be one of: ${allowed.join(", ")}.`);
}
async function findAgent(db, id) {
  const { rows } = await db.query(
    "SELECT id, name FROM users WHERE id = $1 AND role = 'agent'",
    [Number(id)],
  );
  if (!rows[0]) throw new HttpError(400, "That user is not an existing agent.");
  return rows[0];
}

// ---------- create ----------
async function createTicket(req, res, next) {
  try {
    const b = req.body || {};
    const subject = requireText(b.subject, "subject");
    const description = requireText(b.description, "description");
    const requesterName = requireText(b.requesterName, "requesterName");
    const requesterEmail = requireText(b.requesterEmail, "requesterEmail");
    checkChoice(b.priority, PRIORITIES, "priority");
    checkChoice(b.category, CATEGORIES, "category");

    const ticket = await withTransaction(async (db) => {
      let assigneeId = null;
      if (req.user.role === "agent")
        assigneeId = req.user.id; // creator keeps access
      else if (b.primaryAssigneeId)
        assigneeId = (await findAgent(db, b.primaryAssigneeId)).id;

      const { rows } = await db.query(
        `INSERT INTO tickets
           (subject, description, requester_name, requester_email, priority, category,
            primary_assignee_id, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [
          subject,
          description,
          requesterName,
          requesterEmail,
          b.priority,
          b.category,
          assigneeId,
          req.user.id,
        ],
      );
      await recordEvent(db, {
        ticketId: rows[0].id,
        type: "created",
        actorId: req.user.id,
        newValue: "new",
      });
      return rows[0];
    });

    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
}

// ---------- read one (ticket + collaborators + timeline) ----------
async function getTicket(req, res, next) {
  try {
    const id = parseId(req.params.id);
    await loadTicketForUser(pool, id, req.user);

    const [ticket, collaborators, timeline] = await Promise.all([
      pool.query(
        `SELECT t.*, a.name AS assignee_name
           FROM tickets t LEFT JOIN users a ON a.id = t.primary_assignee_id
          WHERE t.id = $1`,
        [id],
      ),
      pool.query(
        `SELECT u.id, u.name FROM ticket_collaborators c
           JOIN users u ON u.id = c.user_id WHERE c.ticket_id = $1 ORDER BY u.name`,
        [id],
      ),
      // id as tie-breaker: events saved in one transaction share the same timestamp
      pool.query(
        `SELECT e.id, e.type, e.old_value, e.new_value, e.created_at,
                u.name AS actor_name, r.body, r.is_internal, r.author_type
           FROM ticket_events e
           LEFT JOIN users u ON u.id = e.actor_id
           LEFT JOIN replies r ON r.id = e.reply_id
          WHERE e.ticket_id = $1
          ORDER BY e.created_at, e.id`,
        [id],
      ),
    ]);

    const ticketRow = ticket.rows[0];

    // Which status buttons to offer. The server still checks every move.
    const allowedMoves = ALLOWED_MOVES[ticketRow.status].filter(
      function (status) {
        if (ticketRow.status === "pending" && status === "open") return false; // only via customer reply
        if (status === "closed" && req.user.role !== "supervisor") return false;
        return true;
      },
    );

    res.json({
      ticket: ticketRow,
      sla: getSlaInfo(ticketRow),
      allowedMoves: allowedMoves,
      collaborators: collaborators.rows,
      timeline: timeline.rows,
    });
  } catch (err) {
    next(err);
  }
}

// ---------- edit ----------
async function updateTicket(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const b = req.body || {};
    if (b.priority !== undefined)
      checkChoice(b.priority, PRIORITIES, "priority");
    if (b.category !== undefined)
      checkChoice(b.category, CATEGORIES, "category");

    const ticket = await withTransaction(async (db) => {
      await loadTicketForUser(db, id, req.user, { lock: true });
      const { rows } = await db.query(
        `UPDATE tickets SET
           subject = COALESCE($2, subject),
           description = COALESCE($3, description),
           requester_name = COALESCE($4, requester_name),
           requester_email = COALESCE($5, requester_email),
           priority = COALESCE($6, priority),
           category = COALESCE($7, category),
           updated_at = now()
         WHERE id = $1 RETURNING *`,
        [
          id,
          optionalText(b.subject, "subject"),
          optionalText(b.description, "description"),
          optionalText(b.requesterName, "requesterName"),
          optionalText(b.requesterEmail, "requesterEmail"),
          b.priority ?? null,
          b.category ?? null,
        ],
      );
      return rows[0];
    });

    res.json({ ticket });
  } catch (err) {
    next(err);
  }
}

// ---------- archive / restore ----------
function setArchived(archive) {
  return async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      const ticket = await withTransaction(async (db) => {
        const current = await loadTicketForUser(db, id, req.user, {
          lock: true,
        });
        if (archive && current.archived_at)
          throw new HttpError(409, "This ticket is already archived.");
        if (!archive && !current.archived_at)
          throw new HttpError(409, "This ticket is not archived.");

        const { rows } = await db.query(
          `UPDATE tickets SET archived_at = ${archive ? "now()" : "NULL"}, updated_at = now()
           WHERE id = $1 RETURNING *`,
          [id],
        );
        await recordEvent(db, {
          ticketId: id,
          type: archive ? "archived" : "restored",
          actorId: req.user.id,
        });
        return rows[0];
      });
      res.json({ ticket });
    } catch (err) {
      next(err);
    }
  };
}

// ---------- replies ----------
async function addReply(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const body = requireText(req.body?.body, "body");
    const isInternal = req.body?.isInternal === true;

    const reply = await withTransaction(async (db) => {
      await loadTicketForUser(db, id, req.user, { lock: true });
      const { rows } = await db.query(
        `INSERT INTO replies (ticket_id, author_id, author_type, body, is_internal)
         VALUES ($1, $2, 'staff', $3, $4) RETURNING *`,
        [id, req.user.id, body, isInternal],
      );
      await recordEvent(db, {
        ticketId: id,
        type: "reply",
        actorId: req.user.id,
        replyId: rows[0].id,
      });
      await db.query("UPDATE tickets SET updated_at = now() WHERE id = $1", [
        id,
      ]);
      return rows[0];
    });

    res.status(201).json({ reply });
  } catch (err) {
    next(err);
  }
}

// ---------- collaborators ----------
async function addCollaborator(req, res, next) {
  try {
    const id = parseId(req.params.id);
    await withTransaction(async (db) => {
      const ticket = await loadTicketForUser(db, id, req.user, { lock: true });
      if (
        req.user.role !== "supervisor" &&
        ticket.primary_assignee_id !== req.user.id
      ) {
        throw new HttpError(
          403,
          "Only a supervisor or the primary assignee can add collaborators.",
        );
      }
      const agent = await findAgent(db, req.body?.userId);
      if (agent.id === ticket.primary_assignee_id) {
        throw new HttpError(409, "That agent is already the primary assignee.");
      }
      const inserted = await db.query(
        `INSERT INTO ticket_collaborators (ticket_id, user_id) VALUES ($1, $2)
         ON CONFLICT DO NOTHING RETURNING user_id`,
        [id, agent.id],
      );
      if (!inserted.rowCount)
        throw new HttpError(409, "That agent is already a collaborator.");
      await recordEvent(db, {
        ticketId: id,
        type: "collaborator_added",
        actorId: req.user.id,
        newValue: agent.name,
      });
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// ---------- reassign (supervisor only: enforced in the route) ----------
// Exported separately so the bulk action in the next step can reuse it.
async function reassignWithin(db, actor, ticketId, assigneeId) {
  const ticket = await loadTicketForUser(db, ticketId, actor, { lock: true });
  const agent = await findAgent(db, assigneeId);
  if (ticket.primary_assignee_id === agent.id) {
    throw new HttpError(409, `Ticket is already assigned to ${agent.name}.`);
  }

  let oldName = "Unassigned";
  if (ticket.primary_assignee_id) {
    const old = await db.query("SELECT name FROM users WHERE id = $1", [
      ticket.primary_assignee_id,
    ]);
    oldName = old.rows[0]?.name || "Unassigned";
  }

  await db.query(
    "UPDATE tickets SET primary_assignee_id = $2, updated_at = now() WHERE id = $1",
    [ticketId, agent.id],
  );
  // the new primary should not also sit in the collaborator list
  await db.query(
    "DELETE FROM ticket_collaborators WHERE ticket_id = $1 AND user_id = $2",
    [ticketId, agent.id],
  );
  await recordEvent(db, {
    ticketId,
    type: "reassigned",
    actorId: actor.id,
    oldValue: oldName,
    newValue: agent.name,
  });
}

async function reassignTicket(req, res, next) {
  try {
    const id = parseId(req.params.id);
    await withTransaction((db) =>
      reassignWithin(db, req.user, id, req.body?.assigneeId),
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// ---------- change status ----------
async function changeTicketStatus(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const newStatus = req.body && req.body.status;

    const ticket = await withTransaction(async (db) => {
      const current = await loadTicketForUser(db, id, req.user, { lock: true });
      assertMoveAllowed(current, newStatus, req.user, false);
      return await changeStatus(db, current, newStatus, req.user.id);
    });

    res.json({ ticket: ticket });
  } catch (err) {
    next(err);
  }
}

// ---------- log a reply from the customer ----------
// Customers don't log in, so staff record what the customer wrote.
async function logCustomerReply(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const body = requireText(req.body && req.body.body, "body");

    const result = await withTransaction(async (db) => {
      let ticket = await loadTicketForUser(db, id, req.user, { lock: true });

      const replyResult = await db.query(
        `INSERT INTO replies (ticket_id, author_id, author_type, body, is_internal)
         VALUES ($1, NULL, 'customer', $2, false) RETURNING *`,
        [id, body],
      );
      await recordEvent(db, {
        ticketId: id,
        type: "reply",
        actorId: null,
        replyId: replyResult.rows[0].id,
      });

      if (ticket.status === "pending") {
        // The customer answered: back to open, clock resumes
        assertMoveAllowed(ticket, "open", req.user, true);
        ticket = await changeStatus(db, ticket, "open", null);
      } else {
        await db.query("UPDATE tickets SET updated_at = now() WHERE id = $1", [
          id,
        ]);
      }

      return { reply: replyResult.rows[0], ticket: ticket };
    });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createTicket,
  getTicket,
  updateTicket,
  archiveTicket: setArchived(true),
  restoreTicket: setArchived(false),
  addReply,
  addCollaborator,
  reassignTicket,
  reassignWithin,
  changeTicketStatus,
  logCustomerReply,
};
