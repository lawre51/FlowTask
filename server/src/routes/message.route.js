// routes/message.route.js
const router = require('express').Router();
const messageController = require('../controllers/message.controller');
const isProjectMember = require('../middleware/guards/isProjectMember');
const { isMessageSender, isMessageReceiver } = require('../middleware/guards/messageGuards');
const { requireAuth } = require('../middleware/guards/auth.middleware');
const { createMessageValidator, updateMessageValidator } = require('../middleware/Validators/messageValidator');

router.post('/projects/:id/messages', requireAuth, isProjectMember, createMessageValidator, messageController.createMessage);
router.get('/projects/:id/messages/mine', requireAuth, isProjectMember, messageController.getMyMessagesByProject);

router.put('/messages/:messageId', requireAuth, isMessageSender, updateMessageValidator, messageController.updateMessage);
router.delete('/messages/:messageId', requireAuth, isMessageSender, messageController.deleteMessage);
router.patch('/messages/:messageId/read', requireAuth, isMessageReceiver, messageController.markMessageAsRead);

module.exports = router;