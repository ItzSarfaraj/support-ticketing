const pool = require('../db');
const { ALLOWED_MOVES } = require('../utils/lifecycle');
const { targetSecondsSql, elapsedSecondsSql } = require('../utils/sla');
const { accessCondition } = require('../utils/accessFilter');

const STATUSES = Object.keys(ALLOWED_MOVES);
const TARGET = targetSecondsSql('t');
const ELAPSED = elapsedSecondsSql('t');

async function getDashboard(req, res, next) {
  try {
    const access = accessCondition(req.user);
    const where = access.sql;
    const values = access.values;

    // 1. Headline numbers
    const headlineResult = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE t.archived_at IS NULL AND t.status IN ('new', 'open'))::int AS open_tickets,
         COUNT(*) FILTER (WHERE t.archived_at IS NULL AND t.status = 'pending')::int AS pending_tickets,
         COUNT(*) FILTER (WHERE t.resolved_at >= date_trunc('week', now()))::int AS resolved_this_week,
         COUNT(*) FILTER (WHERE t.archived_at IS NULL
                            AND t.sla_running_since IS NOT NULL
                            AND ${ELAPSED} >= ${TARGET})::int AS breaching
       FROM tickets t
       WHERE ${where}`,
      values
    );
    const h = headlineResult.rows[0];

    // 2. By status. Fill in zero for any status with no tickets.
    const statusResult = await pool.query(
      `SELECT t.status, COUNT(*)::int AS count
         FROM tickets t
        WHERE t.archived_at IS NULL AND ${where}
        GROUP BY t.status`,
      values
    );
    const byStatus = [];
    for (const status of STATUSES) {
      let count = 0;
      for (const row of statusResult.rows) {
        if (row.status === status) count = row.count;
      }
      byStatus.push({ status: status, count: count });
    }

    // 3. By agent (supervisors only) and the unassigned count
    let byAgent = [];
    let unassigned = 0;
    if (req.user.role === 'supervisor') {
      const agentResult = await pool.query(
        `SELECT u.id, u.name,
                COUNT(t.id) FILTER (WHERE t.status = 'new')::int AS new_count,
                COUNT(t.id) FILTER (WHERE t.status = 'open')::int AS open_count,
                COUNT(t.id) FILTER (WHERE t.status = 'pending')::int AS pending_count,
                COUNT(t.id) FILTER (WHERE t.status = 'resolved')::int AS resolved_count,
                COUNT(t.id) FILTER (WHERE t.status = 'closed')::int AS closed_count,
                COUNT(t.id)::int AS total
           FROM users u
           LEFT JOIN tickets t ON t.primary_assignee_id = u.id AND t.archived_at IS NULL
          WHERE u.role = 'agent'
          GROUP BY u.id, u.name
          ORDER BY u.name`
      );
      byAgent = agentResult.rows;

      const unassignedResult = await pool.query(
        'SELECT COUNT(*)::int AS n FROM tickets WHERE primary_assignee_id IS NULL AND archived_at IS NULL'
      );
      unassigned = unassignedResult.rows[0].n;
    }

    // 4. Resolved per week, last 8 weeks. generate_series makes a row for every
    //    week, so a week with zero resolved tickets still shows up as 0.
    const weeklyResult = await pool.query(
      `SELECT w.week_start::date AS week_start, COUNT(t.id)::int AS resolved
         FROM generate_series(
                date_trunc('week', now()) - interval '7 weeks',
                date_trunc('week', now()),
                interval '1 week') AS w(week_start)
         LEFT JOIN tickets t
                ON t.resolved_at >= w.week_start
               AND t.resolved_at < w.week_start + interval '1 week'
               AND ${where}
        GROUP BY w.week_start
        ORDER BY w.week_start`,
      values
    );

    res.json({
      headline: {
        openTickets: h.open_tickets,
        pendingTickets: h.pending_tickets,
        resolvedThisWeek: h.resolved_this_week,
        breaching: h.breaching,
      },
      byStatus: byStatus,
      byAgent: byAgent,
      unassigned: unassigned,
      resolvedPerWeek: weeklyResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard };