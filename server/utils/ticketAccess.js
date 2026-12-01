const HttpError = require('./httpError');

// 1. Is the id from the URL a real, positive whole number?
function parseId(value) {
  const id = Number(value);

  if (Number.isInteger(id) === false || id <= 0) {
    throw new HttpError(400, 'Invalid id.');
  }

  return id;
}

// 2. Is this user allowed to act on this ticket? Answer: true or false
async function canActOnTicket(db, user, ticket) {
  // Supervisors can act on every ticket
  if (user.role === 'supervisor') {
    return true;
  }

  // The primary assignee can act only on their own ticket
  if (ticket.primary_assignee_id === user.id) {
    return true;
  }

  // Otherwise: is this user listed as a collaborator on this ticket?
  const result = await db.query(
    'SELECT 1 FROM ticket_collaborators WHERE ticket_id = $1 AND user_id = $2',
    [ticket.id, user.id]
  );

  if (result.rows.length > 0) {
    return true;
  }

  return false;
}

// 3. Load the ticket, or refuse
async function loadTicketForUser(db, ticketId, user, options) {
  let sql = 'SELECT * FROM tickets WHERE id = $1';

  // If the caller asked for a lock, add FOR UPDATE to the query
  if (options && options.lock === true) {
    sql = sql + ' FOR UPDATE';
  }

  const result = await db.query(sql, [ticketId]);
  const ticket = result.rows[0];

  if (!ticket) {
    throw new HttpError(404, 'Ticket not found.');
  }

  const allowed = await canActOnTicket(db, user, ticket);

  if (allowed === false) {
    throw new HttpError(403, 'You can only act on tickets you are assigned to or collaborate on.');
  }

  return ticket;
}

module.exports = { parseId, canActOnTicket, loadTicketForUser };