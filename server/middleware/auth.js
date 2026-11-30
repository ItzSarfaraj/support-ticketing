const jwt = require('jsonwebtoken');
const pool = require('../db');

// Works out who is calling. Puts the user on req.user.
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'You are not logged in.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Your session is invalid or has expired. Please log in again.' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [payload.userId]
    );
    if (!rows[0]) return res.status(401).json({ error: 'This account no longer exists.' });
    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

// Allows only certain roles. Use after authenticate.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `This action needs the role: ${roles.join(' or ')}.` });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };