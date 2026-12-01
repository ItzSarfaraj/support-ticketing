const bcrypt = require('bcryptjs');
const pool = require('./db');
const withTransaction = require('./utils/withTransaction');

const DEMO_PASSWORD = 'Password123';

const users = [
  { name: 'Sam Supervisor', email: 'supervisor@example.com', role: 'supervisor' },
  { name: 'Asha Agent', email: 'asha@example.com', role: 'agent' },
  { name: 'Ravi Agent', email: 'ravi@example.com', role: 'agent' },
];

const subjects = [
  'Refund not received', 'Cannot log in after password reset', 'Invoice shows wrong amount',
  'App crashes on export', 'How do I add a team member?', 'Charged twice this month',
  'Dashboard not loading', 'Need to change billing email', 'Feature request: dark mode',
  'Email notifications stopped', 'Cannot upload attachment', 'How to cancel subscription',
];
const requesters = ['Meera Shah', 'John Carter', 'Priya Nair', 'Liam Walker', 'Ananya Rao', 'Omar Hassan'];
const priorities = ['low', 'medium', 'high', 'urgent'];
const categories = ['billing', 'bug', 'how-to', 'other'];
const statuses = ['new', 'open', 'open', 'pending', 'resolved', 'closed'];

// The status changes a ticket went through to reach its current status
const PATHS = {
  new: [],
  open: [['new', 'open']],
  pending: [['new', 'open'], ['open', 'pending']],
  resolved: [['new', 'open'], ['open', 'resolved']],
  closed: [['new', 'open'], ['open', 'resolved'], ['resolved', 'closed']],
};

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function ago(milliseconds) {
  return new Date(Date.now() - milliseconds);
}

// Inserts a timeline event with a chosen time
async function insertEvent(db, ticketId, type, actorId, oldValue, newValue, replyId, when) {
  await db.query(
    `INSERT INTO ticket_events (ticket_id, type, actor_id, old_value, new_value, reply_id, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [ticketId, type, actorId, oldValue, newValue, replyId, when]
  );
}

async function insertReply(db, ticketId, authorId, body, isInternal, when) {
  const result = await db.query(
    `INSERT INTO replies (ticket_id, author_id, author_type, body, is_internal, created_at)
     VALUES ($1, $2, 'staff', $3, $4, $5) RETURNING id`,
    [ticketId, authorId, body, isInternal, when]
  );
  await insertEvent(db, ticketId, 'reply', authorId, null, null, result.rows[0].id, when);
}

async function seedTickets(db, agents, supervisor) {
  for (let i = 0; i < 30; i++) {
    const status = statuses[i % statuses.length];
    const priority = priorities[(i * 3) % priorities.length];
    const category = categories[i % categories.length];
    const assignee = agents[i % agents.length];
    const otherAgent = agents[(i + 1) % agents.length];
    const subject = subjects[i % subjects.length];
    const requester = requesters[i % requesters.length];
    const isDone = status === 'resolved' || status === 'closed';

    let createdAt;
    let resolvedAt = null;
    let closedAt = null;
    let runningSince = null;
    let elapsed = 0;

    if (isDone) {
      // Spread resolved dates over about seven weeks, for the dashboard chart
      const resolvedDaysAgo = (i * 5) % 50;
      resolvedAt = ago(resolvedDaysAgo * DAY);
      createdAt = ago(resolvedDaysAgo * DAY + 3 * HOUR);
      if (status === 'closed') closedAt = resolvedAt;
      elapsed = 3000;
    } else {
      // Clock running since creation, so older high-priority tickets are breaching
      const ageHours = ((i * 7) % 40) + 1;
      createdAt = ago(ageHours * HOUR);
      if (status === 'pending') {
        elapsed = 1800;
      } else {
        runningSince = createdAt;
      }
    }

    const archivedAt = i % 11 === 10 ? ago(30 * MINUTE) : null;

    const inserted = await db.query(
      `INSERT INTO tickets
         (subject, description, requester_name, requester_email, priority, category, status,
          primary_assignee_id, created_by, sla_elapsed_seconds, sla_running_since,
          created_at, updated_at, resolved_at, closed_at, archived_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12,$13,$14,$15) RETURNING id`,
      [
        subject + ' (' + requester + ')',
        'Customer reports: ' + subject.toLowerCase() + '. Please look into it.',
        requester,
        requester.toLowerCase().replace(' ', '.') + '@example.com',
        priority, category, status,
        assignee.id, supervisor.id,
        elapsed, runningSince,
        createdAt, resolvedAt, closedAt, archivedAt,
      ]
    );
    const ticketId = inserted.rows[0].id;

    // Timeline
    await insertEvent(db, ticketId, 'created', supervisor.id, null, 'new', null, createdAt);

    const moves = PATHS[status];
    for (let step = 0; step < moves.length; step++) {
      const when = new Date(createdAt.getTime() + (step + 1) * 10 * MINUTE);
      await insertEvent(db, ticketId, 'status_change', assignee.id, moves[step][0], moves[step][1], null, when);
    }

    if (i % 2 === 0) {
      await insertReply(db, ticketId, assignee.id, 'Internal note: checking the account history.', true,
        new Date(createdAt.getTime() + 5 * MINUTE));
      await insertReply(db, ticketId, assignee.id, 'Thanks for getting in touch. We are looking into this now.', false,
        new Date(createdAt.getTime() + 6 * MINUTE));
    }

    if (i % 3 === 0) {
      await db.query('INSERT INTO ticket_collaborators (ticket_id, user_id) VALUES ($1, $2)', [ticketId, otherAgent.id]);
      await insertEvent(db, ticketId, 'collaborator_added', assignee.id, null, otherAgent.name, null,
        new Date(createdAt.getTime() + 7 * MINUTE));
    }

    if (archivedAt !== null) {
      await insertEvent(db, ticketId, 'archived', supervisor.id, null, null, null, archivedAt);
    }
  }
}

(async () => {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const u of users) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, role = EXCLUDED.role`,
      [u.name, u.email, hash, u.role]
    );
  }
  console.log('Seeded users. Demo password:', DEMO_PASSWORD);

  const demoEmails = users.map((u) => u.email);
  const userRows = await pool.query(
    'SELECT id, name, email, role FROM users WHERE email = ANY($1) ORDER BY id',
    [demoEmails]
  );
  const supervisor = userRows.rows.find((u) => u.role === 'supervisor');
  const agents = userRows.rows.filter((u) => u.role === 'agent');

  const existing = await pool.query('SELECT COUNT(*)::int AS n FROM tickets');
  if (existing.rows[0].n > 0) {
    console.log('Tickets already exist, skipping ticket seed.');
  } else {
    await withTransaction((db) => seedTickets(db, agents, supervisor));
    console.log('Seeded 30 demo tickets.');
  }

  await pool.end();
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});