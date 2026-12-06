// guards/taskGuards.js
/* 
  Fonction loadTask()
  1. vérifie que l'id est valid sinon err 400
  2. appelle findById 
  3. vérifie que le résultat n'est pas vide, sinon err 404
  Factorisé car réutilisé par les 3 guards.
*/


const mongoose = require('mongoose');
const Task = require('../../models/task.model');
const ProjectMember = require('../../models/projectMember.model');
const { getTaskAssigneeSituation } = require('../../controllers/task.controller'); // situation de l'assigné

async function loadTask(taskId) {
  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    const err = new Error('errors.guards.taskIdInvalid');
    err.status = 400;
    throw err;
  }

  const task = await Task.findById(taskId);
  if (!task) {
    const err = new Error('errors.guards.taskNotFound');
    err.status = 404;
    throw err;
  }

  return task;
}

/**
 * updateTask, deleteTask : autorisé si assigné OU créateur.
 * Vérifie aussi que l'user est toujours membre actif du projet (couvre le cas
 * d'un assigné/créateur ayant quitté le projet depuis la création de la tâche).
 * Attache req.task et req.projectMembership pour éviter un second fetch dans le controller.
 */
exports.isTaskParticipant = async (req, res, next) => {
  try {
    const task = await loadTask(req.params.taskId);
    const userId = req.user._id;

    const isAssigned = task.assigned.toString() === userId.toString();
    const isCreator = task.createdBy.toString() === userId.toString();

    if (!isAssigned && !isCreator) {
      const err = new Error('errors.guards.taskParticipantOnly');
      err.status = 403;
      throw err;
    }

    const membership = await ProjectMember.findOne({ userId, projectId: task.project, isRemoved: false });
    if (!membership) {
      const err = new Error('errors.guards.projectMemberRemoved');
      err.status = 403;
      throw err;
    }

    req.task = task;
    req.projectMembership = membership;
    next();

  } catch (err) {
    next(err);
  }
};

/**
 * moveTask : autorisé uniquement si assigné. Ni créateur, ni manager —
 * le flux Kanban appartient exclusivement à celui qui exécute le travail.
 */
exports.isTaskAssignee = async (req, res, next) => {
  try {
    const task = await loadTask(req.params.taskId);
    const userId = req.user._id;

    if (task.assigned.toString() !== userId.toString()) {
      const err = new Error('errors.guards.taskAssigneeOnly');
      err.status = 403;
      throw err;
    }

    const membership = await ProjectMember.findOne({ userId, projectId: task.project, isRemoved: false });
    if (!membership) {
      const err = new Error('errors.guards.projectMemberRemoved');
      err.status = 403;
      throw err;
    }

    req.task = task;
    req.projectMembership = membership;
    next();

  } catch (err) {
    next(err);
  }
};

/**
 * approveTask : autorisé si manager actif du projet auquel appartient la tâche,
 * sans autre condition (même en tant que créateur ou assigné de cette tâche).
 */
exports.isTaskProjectManager = async (req, res, next) => {
  try {
    const task = await loadTask(req.params.taskId);
    const userId = req.user._id;

    const membership = await ProjectMember.findOne({ userId, projectId: task.project, role: 'manager', isRemoved: false });
    if (!membership) {
      const err = new Error('errors.guards.taskManagerOnly');
      err.status = 403;
      throw err;
    }

    req.task = task;
    req.projectMembership = membership;
    next();

  } catch (err) {
    next(err);
  }
};

/**
 * deleteOrphanTask : autorisé si manager actif du projet ET tâche orpheline (assigné supprimé, révoqué ou retiré)(controller Task).
 * Aucune condition sur le statut de la tâche.
 */
exports.isOrphanTaskProjectManager = async (req, res, next) => {
  try {
    const task = await loadTask(req.params.taskId);

    // 1. L'utilisateur doit être manager actif du projet de la tâche
    const membership = await ProjectMember.findOne({ userId: req.user._id, projectId: task.project, role: 'manager', isRemoved: false });
    if (!membership) {
      const err = new Error('errors.guards.taskOrphanManagerOnly');
      err.status = 403;
      throw err;
    }

    // 2. La tâche doit être orpheline (null = assigné actif, donc suppression refusée)
    const situation = await getTaskAssigneeSituation(task);
    if (situation === null) {
      const err = new Error('errors.controllers.task.notOrphan');
      err.status = 409;
      throw err;
    }

    req.task = task;
    req.projectMembership = membership;
    next();

  } catch (err) {
    next(err);
  }
};