const HttpError = require('./httpError');
const { recordEvent } = require('./events');
const { REOPEN_WINDOW_DAYS } = require('./constants');

// The map of allowed moves: from each status, where can a ticket go?
const ALLOWED_MOVES = {
  new: ['open'],
  open: ['pending', 'resolved'],
  pending: ['open', 'resolved'],
  resolved: ['closed', 'open'],
  closed: ['open'],
};

const STATUSES = Object.keys(ALLOWED_MOVES);

// Throws an error with a clear message if this move is not allowed.
// viaCustomerReply is true only when the customer-reply endpoint calls it.
function assertMoveAllowed(ticket, newStatus, user, viaCustomerReply) {
  const oldStatus = ticket.status;

  if (STATUSES.includes(newStatus) === false) {
    throw new HttpError(400, `status must be one of: ${STATUSES.join(', ')}.`);
  }

  if (newStatus === oldStatus) {
    throw new HttpError(409, `This ticket is already ${oldStatus}.`);
  }

  const allowed = ALLOWED_MOVES[oldStatus];
  if (allowed.includes(newStatus) === false) {
    throw new HttpError(
      409,
      `Cannot move a ${oldStatus} ticket to ${newStatus}. Allowed next status: ${allowed.join(', ')}.`
    );
  }

  if (oldStatus === 'pending' && newStatus === 'open' && viaCustomerReply === false) {
    throw new HttpError(
      409,
      'A pending ticket goes back to open only when the customer replies. Use "Log customer reply".'
    );
  }

  if (newStatus === 'closed' && user.role !== 'supervisor') {
    throw new HttpError(403, 'Only a supervisor can close a ticket.');
  }

  if (oldStatus === 'closed') {
    const closedAt = new Date(ticket.closed_at).getTime();
    const daysAgo = (Date.now() - closedAt) / (24 * 60 * 60 * 1000);
    if (daysAgo > REOPEN_WINDOW_DAYS) {
      throw new HttpError(
        409,
        `This ticket was closed ${Math.floor(daysAgo)} days ago. A closed ticket can only be reopened within ${REOPEN_WINDOW_DAYS} days, so it stays closed.`
      );
    }
  }
}

// Saves the new status, updates the SLA clock, and writes the timeline event.
// Must run inside a transaction. actorId is null when the customer caused it.
async function changeStatus(db, ticket, newStatus, actorId) {
  const oldStatus = ticket.status;
  const wasRunning = oldStatus === 'new' || oldStatus === 'open';
  const willRun = newStatus === 'new' || newStatus === 'open';

  // These strings are written by us, never taken from the user, so they are safe.
  let clockSql = '';

  if (wasRunning && willRun === false) {
    // Leaving a running state: save the time used so far, stop the stopwatch
    clockSql = `, sla_elapsed_seconds = sla_elapsed_seconds
                  + COALESCE(EXTRACT(EPOCH FROM (now() - sla_running_since)), 0)::int,
                  sla_running_since = NULL`;
  } else if (wasRunning === false && newStatus === 'open') {
    if (oldStatus === 'pending') {
      // Customer replied: resume from where we paused
      clockSql = ', sla_running_since = now()';
    } else {
      // Reopened from resolved or closed: a brand new cycle
      clockSql = ', sla_cycle = sla_cycle + 1, sla_elapsed_seconds = 0, sla_running_since = now()';
    }
  }

  let dateSql = '';
  if (newStatus === 'resolved') {
    dateSql = ', resolved_at = now()';
  } else if (newStatus === 'closed') {
    dateSql = ', closed_at = now()';
  } else if (newStatus === 'open' && (oldStatus === 'resolved' || oldStatus === 'closed')) {
    dateSql = ', resolved_at = NULL, closed_at = NULL';
  }

  const result = await db.query(
    `UPDATE tickets SET status = $2, updated_at = now() ${clockSql} ${dateSql}
     WHERE id = $1 RETURNING *`,
    [ticket.id, newStatus]
  );

  await recordEvent(db, {
    ticketId: ticket.id,
    type: 'status_change',
    actorId: actorId,
    oldValue: oldStatus,
    newValue: newStatus,
  });

  return result.rows[0];
}

module.exports = { ALLOWED_MOVES, assertMoveAllowed, changeStatus };