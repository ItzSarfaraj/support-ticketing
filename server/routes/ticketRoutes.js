const router = require('express').Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  createTicket,
  getTicket,
  updateTicket,
  archiveTicket,
  restoreTicket,
  addReply,
  addCollaborator,
  reassignTicket,
  changeTicketStatus,
  logCustomerReply,
} = require('../controllers/ticketController');
const { listTickets, exportTickets } = require('../controllers/queueController');
const { bulkClose, bulkReassign } = require('../controllers/bulkController');

// Every ticket route needs a logged-in user
router.use(authenticate);

// Fixed paths first
router.get('/', listTickets);
router.get('/export', exportTickets);
router.post('/bulk/reassign', requireRole('supervisor'), bulkReassign);
router.post('/bulk/close', requireRole('supervisor'), bulkClose);

// Then the paths with an :id
router.post('/', createTicket);
router.get('/:id', getTicket);
router.patch('/:id', updateTicket);
router.post('/:id/archive', archiveTicket);
router.post('/:id/restore', restoreTicket);
router.post('/:id/replies', addReply);
router.post('/:id/customer-reply', logCustomerReply);
router.post('/:id/status', changeTicketStatus);
router.post('/:id/collaborators', addCollaborator);
router.post('/:id/reassign', requireRole('supervisor'), reassignTicket);

module.exports = router;