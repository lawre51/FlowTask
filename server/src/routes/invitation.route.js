const express = require('express');
const router = express.Router();
const invitationController = require('../controllers/invitation.controller');
const { requireAuth } = require('../middleware/guards/auth.middleware');

// Route publique : consultée avant la création du compte (pas encore de session)
router.get('/:token', invitationController.getInvitationByToken);

// Acceptation par un compte déjà existant (nécessite d'être connecté)
router.post('/:token/accept', requireAuth, invitationController.acceptInvitation);

module.exports = router;