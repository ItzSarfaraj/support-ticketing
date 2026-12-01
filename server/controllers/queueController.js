const pool = require('../db');
const { buildQueueQuery } = require('../utils/queueFilters');
const { getSlaInfo } = require('../utils/sla');
const { toCsv } = require('../utils/csv');

const SELECT_TICKETS =
  'SELECT t.*, a.name AS assignee_name FROM tickets t LEFT JOIN users a ON a.id = t.primary_assignee_id';

// GET /tickets : one page of the queue, plus the total number of matches
async function listTickets(req, res, next) {
  try {
    const q = buildQueueQuery(req.query, req.user);

    const countResult = await pool.query(
      'SELECT COUNT(*)::int AS total FROM tickets t ' + q.whereSql,
      q.values
    );
    const total = countResult.rows[0].total;

    // page and pageSize are whole numbers we checked ourselves, so they are safe here
    const offset = (q.page - 1) * q.pageSize;
    const listResult = await pool.query(
      SELECT_TICKETS + ' ' + q.whereSql + ' ' + q.orderSql +
        ' LIMIT ' + q.pageSize + ' OFFSET ' + offset,
      q.values
    );

    const tickets = listResult.rows;
    for (const ticket of tickets) {
      ticket.sla = getSlaInfo(ticket);
    }

    res.json({
      tickets: tickets,
      total: total,
      page: q.page,
      pageSize: q.pageSize,
      totalPages: Math.ceil(total / q.pageSize),
    });
  } catch (err) {
    next(err);
  }
}

// GET /tickets/export : the same filtered queue as a CSV file (no pagination)
async function exportTickets(req, res, next) {
  try {
    const q = buildQueueQuery(req.query, req.user);

    const result = await pool.query(
      SELECT_TICKETS + ' ' + q.whereSql + ' ' + q.orderSql + ' LIMIT 5000',
      q.values
    );

    const rows = result.rows;
    for (const row of rows) {
      row.sla_state = getSlaInfo(row).state;
    }

    const columns = [
      { header: 'Id', key: 'id' },
      { header: 'Subject', key: 'subject' },
      { header: 'Description', key: 'description' },
      { header: 'Requester', key: 'requester_name' },
      { header: 'Requester email', key: 'requester_email' },
      { header: 'Priority', key: 'priority' },
      { header: 'Category', key: 'category' },
      { header: 'Status', key: 'status' },
      { header: 'Assignee', key: 'assignee_name' },
      { header: 'Created', key: 'created_at' },
      { header: 'Last update', key: 'updated_at' },
      { header: 'Response clock', key: 'sla_state' },
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="tickets.csv"');
    res.send(toCsv(rows, columns));
  } catch (err) {
    next(err);
  }
}

module.exports = { listTickets, exportTickets };