const pool = require('./db');

(async () => {
  const u = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Test', 'test@example.com', 'x', 'supervisor') RETURNING id`);
  const t = await pool.query(
    `INSERT INTO tickets (subject, description, requester_name, requester_email, priority, category, created_by)
     VALUES ('s', 'd', 'r', 'r@example.com', 'low', 'bug', $1) RETURNING id`, [u.rows[0].id]);
  await pool.query(
    `INSERT INTO ticket_events (ticket_id, type, actor_id, new_value) VALUES ($1, 'created', $2, 'new')`,
    [t.rows[0].id, u.rows[0].id]);
  console.log('Event inserted. Now trying to edit it...');
  try {
    await pool.query(`UPDATE ticket_events SET new_value = 'hacked'`);
    console.log('PROBLEM: the update succeeded!');
  } catch (err) {
    console.log('Good, the database refused:', err.message);
  }
  await pool.end();
})();