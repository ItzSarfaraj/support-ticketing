const pool = require('../db');
const withTransaction = require('../utils/withTransaction');
const HttpError = require('../utils/httpError');
const { parseId, loadTicketForUser } = require('../utils/ticketAccess');
const { assertMoveAllowed, changeStatus } = require('../utils/lifecycle');
const { reassignWithin } = require('./ticketController');

// Reads and checks the list of ticket ids from the request
function readTicketIds(body) {
  const list = body && body.ticketIds;

  if (Array.isArray(list) === false || list.length === 0) {
    throw new HttpError(400, 'ticketIds must be a non-empty list.');
  }
  if (list.length > 100) {
    throw new HttpError(400, 'You can select at most 100 tickets at a time.');
  }

  const ids = [];
  for (const item of list) {
    const id = parseId(item);
    if (ids.includes(id) === false) {
      ids.push(id);
    }
  }
  return ids;
}

// Runs the action on each ticket in its OWN transaction and builds the report.
// One refusal never cancels the tickets that worked.
async function runBulk(ids, action) {
  const results = [];

  for (const id of ids) {
    try {
      await withTransaction((db) => action(db, id));
      results.push({ ticketId: id, status: 'success' });
    } catch (err) {
      if (err.status) {
        // An expected refusal: wrong status, no permission, not found...
        results.push({ ticketId: id, status: 'refused', reason: err.message });
      } else {
        console.error(err);
        results.push({ ticketId: id, status: 'refused', reason: 'Unexpected server error.' });
      }
    }
  }

  return results;
}

function summarise(results) {
  let succeeded = 0;
  for (const r of results) {
    if (r.status === 'success') succeeded = succeeded + 1;
  }
  return { succeeded: succeeded, refused: results.length - succeeded };
}

async function bulkClose(req, res, next) {
  try {
    const ids = readTicketIds(req.body);

    const results = await runBulk(ids, async (db, id) => {
      const ticket = await loadTicketForUser(db, id, req.user, { lock: true });
      assertMoveAllowed(ticket, 'closed', req.user, false);
      await changeStatus(db, ticket, 'closed', req.user.id);
    });

    res.json({ results: results, summary: summarise(results) });
  } catch (err) {
    next(err);
  }
}

async function bulkReassign(req, res, next) {
  try {
    const ids = readTicketIds(req.body);
    const assigneeId = parseId(req.body && req.body.assigneeId);

    // If the target agent is invalid, every ticket would fail the same way: refuse up front
    const agent = await pool.query("SELECT id FROM users WHERE id = $1 AND role = 'agent'", [assigneeId]);
    if (agent.rows.length === 0) {
      throw new HttpError(400, 'assigneeId must be an existing agent.');
    }

    const results = await runBulk(ids, (db, id) => reassignWithin(db, req.user, id, assigneeId));

    res.json({ results: results, summary: summarise(results) });
  } catch (err) {
    next(err);
  }
}

module.exports = { bulkClose, bulkReassign };