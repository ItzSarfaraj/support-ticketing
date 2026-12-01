const pool = require('../db');
const withTransaction = require('../utils/withTransaction');
const HttpError = require('../utils/httpError');
const { parseId, loadTicketForUser } = require('../utils/ticketAccess');
const { AT_RISK_FRACTION } = require('../utils/constants');
const { getSlaInfo, targetSecondsSql, elapsedSecondsSql } = require('../utils/sla');
const { accessCondition } = require('../utils/accessFilter');

const TARGET = targetSecondsSql('t');
const ELAPSED = elapsedSecondsSql('t');

// Which tickets have an active alert for this user?
function alertWhere(user) {
  const access = accessCondition(user);

  const sql =
    't.archived_at IS NULL ' +
    'AND t.sla_running_since IS NOT NULL ' +
    'AND ' + ELAPSED + ' >= ' + TARGET + ' * ' + AT_RISK_FRACTION + ' ' +
    // no acknowledgement yet for the ticket's CURRENT cycle
    'AND NOT EXISTS (SELECT 1 FROM sla_acknowledgements a ' +
    '                WHERE a.ticket_id = t.id AND a.cycle = t.sla_cycle) ' +
    'AND ' + access.sql;

  return { sql: sql, values: access.values };
}

// GET /alerts : the alert list, most urgent first
async function listAlerts(req, res, next) {
  try {
    const where = alertWhere(req.user);

    const result = await pool.query(
      `SELECT t.*, u.name AS assignee_name
         FROM tickets t
         LEFT JOIN users u ON u.id = t.primary_assignee_id
        WHERE ${where.sql}
        ORDER BY (${TARGET} - ${ELAPSED}) ASC, t.id`,
      where.values
    );

    const alerts = result.rows;
    for (const ticket of alerts) {
      ticket.sla = getSlaInfo(ticket);
    }

    res.json({ alerts: alerts, count: alerts.length });
  } catch (err) {
    next(err);
  }
}

// GET /alerts/count : the number for the badge in the navigation
async function alertCount(req, res, next) {
  try {
    const where = alertWhere(req.user);

    const result = await pool.query(
      `SELECT COUNT(*)::int AS count,
              COUNT(*) FILTER (WHERE ${ELAPSED} >= ${TARGET})::int AS breaching
         FROM tickets t
        WHERE ${where.sql}`,
      where.values
    );

    res.json({ count: result.rows[0].count, breaching: result.rows[0].breaching });
  } catch (err) {
    next(err);
  }
}

// POST /alerts/:ticketId/acknowledge
async function acknowledgeAlert(req, res, next) {
  try {
    const ticketId = parseId(req.params.ticketId);

    await withTransaction(async (db) => {
      const ticket = await loadTicketForUser(db, ticketId, req.user, { lock: true });

      if (req.user.role === 'agent' && ticket.primary_assignee_id !== req.user.id) {
        throw new HttpError(403, 'Only the agent this ticket is assigned to can acknowledge its alert.');
      }

      if (ticket.archived_at) {
        throw new HttpError(409, 'This ticket is archived, so it has no active alert.');
      }

      const info = getSlaInfo(ticket);
      if (info.state !== 'at_risk' && info.state !== 'breaching') {
        throw new HttpError(409, 'This ticket has no active alert.');
      }

      // One acknowledgement per ticket per cycle. A reopen starts a new cycle.
      const inserted = await db.query(
        `INSERT INTO sla_acknowledgements (ticket_id, cycle, user_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING
         RETURNING ticket_id`,
        [ticket.id, ticket.sla_cycle, req.user.id]
      );

      if (inserted.rowCount === 0) {
        throw new HttpError(409, 'This alert was already acknowledged.');
      }
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { listAlerts, alertCount, acknowledgeAlert };