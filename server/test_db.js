const pool = require('./db');

(async () => {
  const result = await pool.query('SELECT now() AS time');
  console.log('Connected! Server time:', result.rows[0].time);
  await pool.end();
})().catch((err) => {
  console.error('Connection failed:', err.message);
  process.exit(1);
});