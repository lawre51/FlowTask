// routes/taskRoutes.js
const router = require('express').Router();
const taskController = require('../controllers/task.controller');
const { isTaskParticipant, isTaskAssignee, isTaskProjectManager, isOrphanTaskProjectManager } = require('../middleware/guards/taskGuards');
const  isProjectMember  = require('../middleware/guards/isProjectMember'); 
const  isProjectManager  = require('../middleware/guards/isProjectManager');
const { createTaskValidator,moveTaskValidator, updateTaskValidator } = require('../middleware/Validators/taskValidator/taskValidator');
const { requireAuth } = require('../middleware/guards/auth.middleware');


router.post('/projects/:id/tasks',requireAuth, isProjectMember, createTaskValidator, taskController.createTask);
router.get('/projects/:id/tasks/mine',requireAuth, isProjectMember, taskController.getTasksByProjectAndUser);
router.get('/projects/:id/tasks/assigned-by-manager',requireAuth, isProjectManager, taskController.getTasksByProjectAndByAssigne);
// Vue manager : toutes les tâches du projet avec la situation de chaque assigné (réservé aux managers)
router.get('/projects/:id/tasks/all',requireAuth, isProjectManager, taskController.getAllProjectTasks);
// stats : réservé aux membres du projet (avant, n'importe qui pouvait lire ces chiffres, même sans être connecté)
router.get('/projects/:id/tasks/stats',requireAuth, isProjectMember, taskController.getProjectTaskStats);
// all : sans session, req.user n'existe pas et le contrôleur plantait en 500 ; requireAuth renvoie un 401 propre
router.get('/all',requireAuth, taskController.getAllTasks);

router.put('/tasks/:taskId',requireAuth, isTaskParticipant, updateTaskValidator, taskController.updateTask);
router.delete('/tasks/:taskId',requireAuth, isTaskParticipant, taskController.deleteTask);
// Suppression d'une tâche orpheline, une à la fois (réservée au manager, le garde vérifie l'orphelinat)
router.delete('/tasks/:taskId/orphan',requireAuth, isOrphanTaskProjectManager, taskController.deleteOrphanTask);
router.patch('/tasks/:taskId/move',requireAuth, isTaskAssignee, moveTaskValidator, taskController.moveTask);
router.patch('/tasks/:taskId/approve',requireAuth, isTaskProjectManager, taskController.approveTask);


module.exports = router;