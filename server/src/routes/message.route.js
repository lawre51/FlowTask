// routes/message.route.js
const router = require('express').Router();
const messageController = require('../controllers/message.controller');
const isProjectMember = require('../middleware/guards/isProjectMember');
const { isMessageReceiver, isMessageParticipant } = require('../middleware/guards/messageGuards');
const { requireAuth } = require('../middleware/guards/auth.middleware');
const { createMessageValidator} = require('../middleware/Validators/messageValidator');


// ─── ROUTES GLOBALES (rxResource) ─────────────────────────
router.get('/messages/received', requireAuth, messageController.getReceivedMessages);
router.get('/messages/sent', requireAuth, messageController.getSentMessages);
router.get('/:messageId/thread',requireAuth, isMessageParticipant, messageController.getMessageThread);

// ─── ROUTES PAR PROJET ET ACTIONS ──────────────────────────
router.get('/projects/:id/messages/mine', requireAuth, isProjectMember, messageController.getMyMessagesByProject);
router.post('/projects/:id/messages', requireAuth, isProjectMember, createMessageValidator, messageController.createMessage);

router.patch('/messages/:messageId/read', requireAuth, isMessageReceiver, messageController.markMessageAsRead);


module.exports = router;