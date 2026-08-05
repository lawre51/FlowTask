// routes/taskRoutes.js
const router = require('express').Router();
const taskController = require('../controllers/task.controller');
const { isTaskParticipant, isTaskAssignee, isTaskProjectManager } = require('../middleware/guards/taskGuards');
const  isProjectMember  = require('../middleware/guards/isProjectMember'); 
const  isProjectManager  = require('../middleware/guards/isProjectManager');

router.post('/projects/:id/tasks', isProjectMember, taskController.createTask);
router.get('/projects/:id/tasks/mine', isProjectMember, taskController.getTasksByProjectAndUser);
router.get('/projects/:id/tasks/assigned-by-manager', isProjectManager, taskController.getTasksByProjectAndByAssigne);

router.put('/tasks/:taskId', isTaskParticipant, taskController.updateTask);
router.delete('/tasks/:taskId', isTaskParticipant, taskController.deleteTask);
router.patch('/tasks/:taskId/move', isTaskAssignee, taskController.moveTask);
router.patch('/tasks/:taskId/approve', isTaskProjectManager, taskController.approveTask);

module.exports = router;