const express = require('express');
const router = express.Router();
const projectController = require('../controllers/project.controller');
const { requireAuth } = require('../middleware/guards/auth.middleware');
const isOrgMember = require('../middleware/guards/isOrgMember');
const isProjectManager = require('../middleware/guards/isProjectManager');
const isProjectMember = require('../middleware/guards/isProjectMember');
const {
  createProjectValidator,
  updateProjectValidator
} = require('../middleware/Validators/projectValidator/projectValidator');
const {
  addMemberValidator,
  changeRoleValidator
} = require('../middleware/Validators/projectValidator/projectMemberValidator');

// Mes projets (avant /:id pour éviter la collision de route)
router.get('/mine', requireAuth, projectController.getMyProjects);

// CRUD projet
router.post('/', requireAuth, isOrgMember, createProjectValidator, projectController.createProject);
router.get('/:id', requireAuth, isProjectMember, projectController.getProjectById);
router.put('/:id', requireAuth, isProjectManager, updateProjectValidator, projectController.updateProject);
router.delete('/:id', requireAuth, isProjectManager, projectController.deleteProject);

// Membres du projet
router.get('/:id/members', requireAuth, isProjectMember, projectController.getProjectMembers);
router.post('/:id/members', requireAuth, isProjectManager, addMemberValidator, projectController.addMember);
router.put('/:id/members/:memberId', requireAuth, isProjectManager, changeRoleValidator, projectController.changeMemberRole);
router.delete('/:id/members/:memberId', requireAuth, isProjectManager, projectController.removeMember);

module.exports = router;