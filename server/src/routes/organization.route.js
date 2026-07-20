const express = require('express');
const router = express.Router();
const organizationController = require('../controllers/organization.controller');
const membershipController = require('../controllers/membership.controller');
const invitationController = require('../controllers/invitation.controller');
const { requireAuth } = require('../middleware/guards/auth.middleware');
const isOrgAdmin = require('../middleware/guards/isOrgAdmin');
const isOrgMember = require('../middleware/guards/isOrgMember');
const {
  createOrganizationValidator,
  renameOrganizationValidator
} = require('../middleware/Validators/organizationValidator/organizationValidator');
const { changeMemberRoleValidator } = require('../middleware/Validators/organizationValidator/membershipValidator');
const inviteValidator = require('../middleware/Validators/invitationValidator/inviteValidator');

// Organisations de l'utilisateur connecté
router.get('/mine', requireAuth, organizationController.getMyOrganizations);

// CRUD organisation
router.post('/', requireAuth, createOrganizationValidator, organizationController.createOrganization);
router.put('/:orgId', requireAuth, isOrgAdmin, renameOrganizationValidator, organizationController.renameOrganization);
//router.delete('/:orgId', requireAuth, isOrgAdmin, organizationController.deleteOrganization);

// Membres de l'organisation : lecture ouverte à tout membre, gestion réservée à isOrgAdmin
router.get('/:orgId/members', requireAuth, isOrgMember, membershipController.getOrgMembers);
router.put('/:orgId/members/:membershipId', requireAuth, isOrgAdmin, changeMemberRoleValidator, membershipController.changeMemberRole);
router.delete('/:orgId/members/:membershipId', requireAuth, isOrgAdmin, membershipController.revokeMember);

// Invitations (envoi réservé à isOrgAdmin)
router.post('/:orgId/invitations', requireAuth, isOrgAdmin, inviteValidator, invitationController.createInvitation);

module.exports = router;