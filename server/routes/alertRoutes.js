const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { listAlerts, alertCount, acknowledgeAlert } = require('../controllers/alertController');

router.use(authenticate);

router.get('/', listAlerts);
router.get('/count', alertCount);
router.post('/:ticketId/acknowledge', acknowledgeAlert);

module.exports = router;