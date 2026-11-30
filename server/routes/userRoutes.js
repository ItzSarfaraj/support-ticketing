const router = require('express').Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { listUsers, createUser } = require('../controllers/userController');

router.get('/', authenticate, listUsers);
router.post('/', authenticate, requireRole('supervisor'), createUser);

module.exports = router;