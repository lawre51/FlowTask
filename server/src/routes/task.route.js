// routes/taskRoutes.js
const router = require('express').Router();
const taskController = require('../controllers/taskController');
const { isTaskParticipant, isTaskAssignee, isTaskProjectManager } = require('../guards/taskGuards');
const { isProjectMember, isProjectManager } = require('../guards/projectGuards'); // tes guards existants

router.post('/projects/:projectId/tasks', isProjectMember, taskController.createTask);
router.get('/projects/:projectId/tasks/mine', isProjectMember, taskController.getTasksByProjectAndUser);
router.get('/projects/:projectId/tasks/assigned-by-manager', isProjectManager, taskController.getTasksByProjectAndByAssigne);

router.put('/tasks/:taskId', isTaskParticipant, taskController.updateTask);
router.delete('/tasks/:taskId', isTaskParticipant, taskController.deleteTask);
router.patch('/tasks/:taskId/move', isTaskAssignee, taskController.moveTask);
router.patch('/tasks/:taskId/approve', isTaskProjectManager, taskController.approveTask);