const bcrypt = require('bcryptjs');
const pool = require('./db');

const DEMO_PASSWORD = 'Password123';

const users = [
  { name: 'Sam Supervisor', email: 'supervisor@example.com', role: 'supervisor' },
  { name: 'Asha Agent', email: 'asha@example.com', role: 'agent' },
  { name: 'Ravi Agent', email: 'ravi@example.com', role: 'agent' },
];

(async () => {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const u of users) {
    // Safe to run again: if the email exists, reset it to the known demo state
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             name = EXCLUDED.name,
             role = EXCLUDED.role`,
      [u.name, u.email, hash, u.role]
    );
  }

  console.log('Seeded users. Demo password:', DEMO_PASSWORD);
  await pool.end();
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});