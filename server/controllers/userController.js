const bcrypt = require('bcryptjs');
const pool = require('../db');

async function listUsers(req, res, next) {
  try {
    const { rows } = await pool.query('SELECT id, name, email, role FROM users ORDER BY name');
    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, password, role } = req.body || {};
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'name, email, password and role are required.' });
    }
    if (!['agent', 'supervisor'].includes(role)) {
      return res.status(400).json({ error: 'role must be "agent" or "supervisor".' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, lower($2), $3, $4)
       RETURNING id, name, email, role`,
      [name, email, hash, role]
    );
    res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A user with that email already exists.' });
    }
    next(err);
  }
}

module.exports = { listUsers, createUser };