// server/src/middleware/Validators/taskValidator/taskValidator.js
const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const TASK_TYPES = ['tâche', 'bug', 'amélioration', 'depoiement', 'relance', 'facturation', 'suivi commande'];
const TASK_PRIORITIES = ['high', 'medium', 'low'];
const TASK_STATUSES = ['to do', 'in progress', 'completed', 'on hold'];

// Messages d'erreur communs aux trois validators (création, modification, déplacement)
const messages = {
  'name.required': 'errors.validators.nameRequired',
  'name.sometimes': 'errors.validators.nameRequired',
  'name.string': 'errors.validators.nameString',
  'name.minLength': 'errors.validators.nameTooShort',
  'name.maxLength': 'errors.validators.taskNameTooLong',
  'type.required': 'errors.validators.typeRequired',
  'type.sometimes': 'errors.validators.typeRequired',
  'type.in': 'errors.validators.typeInvalid',
  'priority.required': 'errors.validators.priorityRequired',
  'priority.sometimes': 'errors.validators.priorityRequired',
  'priority.in': 'errors.validators.priorityInvalid',
  'status.required': 'errors.validators.statusRequired',
  'status.sometimes': 'errors.validators.statusRequired',
  'status.in': 'errors.validators.statusInvalid',
  'assigned.sometimes': 'errors.validators.assignedInvalid',
  'assigned.string': 'errors.validators.assignedInvalid',
  'startAt.required': 'errors.validators.startAtRequired',
  'dueAt.required': 'errors.validators.dueAtRequired',
  'duration.sometimes': 'errors.validators.durationNumeric',
  'duration.numeric': 'errors.validators.durationNumeric',
  'progress.sometimes': 'errors.validators.progressInvalid',
  'progress.integer': 'errors.validators.progressInvalid',
  'progress.between': 'errors.validators.progressInvalid',
  'notes.sometimes': 'errors.validators.notesRequired',
  'notes.string': 'errors.validators.notesString',
  'notes.maxLength': 'errors.validators.taskNotesTooLong',
  'recurrence.frequency.in': 'errors.validators.frequencyInvalid',
  'prevTaskId.string': 'errors.validators.taskIdInvalid',
  'nextTaskId.string': 'errors.validators.taskIdInvalid',
};

const createTaskValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // Champs jamais acceptés depuis le body client à la création
  delete req.body.project;      // vient de req.params (:id de la route)
  delete req.body.createdBy;    // vient de req.user (session)
  delete req.body.order;        // calculé côté serveur (computeOrder)
  delete req.body.approvedBy;
  delete req.body.approvedAt;
  delete req.body.completedAt;

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:200',
    type: `required|in:${TASK_TYPES.join(',')}`,
    priority: `required|in:${TASK_PRIORITIES.join(',')}`,
    // status retiré : jamais lu depuis req.body côté controller
    assigned: 'sometimes|string',   // plus 'required|array'
    startAt: 'required',
    dueAt: 'required',
    duration: 'sometimes|numeric',
    notes: 'sometimes|string|maxLength:5000',
    //dependencies: 'sometimes|array',
    //'dependencies.*': 'string',
    // Optionnel : absent si la tâche n'est pas récurrente
    'recurrence.frequency': 'in:daily,weekly,monthly,yearly',
   // 'recurrence.endDate': 'isValidDate', // même règle maison que dueAt/startAt — le rule "date" natif rejette l'ISO
  }, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

const updateTaskValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // Idem : jamais modifiables via ce endpoint
  delete req.body.project;
  delete req.body.createdBy;
  delete req.body.order;
  delete req.body.approvedBy;
  delete req.body.approvedAt;
  delete req.body.completedAt;

  const formIsValid = new Validator(req.body, {
    name: 'sometimes|string|minLength:2|maxLength:200',
    type: `sometimes|in:${TASK_TYPES.join(',')}`,
    priority: `sometimes|in:${TASK_PRIORITIES.join(',')}`,
    status: `sometimes|in:${TASK_STATUSES.join(',')}`,
    assigned: 'sometimes|string',
    startAt: 'required',
    dueAt: 'required',
    duration: 'sometimes|numeric',
    progress: 'sometimes|integer|between:0,100',
    notes: 'sometimes|string|maxLength:5000',
    //dependencies: 'sometimes|array',
    //'dependencies.*': 'string',
    // Optionnel : absent si la tâche n'est pas récurrente
    'recurrence.frequency': 'in:daily,weekly,monthly,yearly',
    //'recurrence.endDate': 'isValidDate', // même règle maison que dueAt/startAt — le rule "date" natif rejette l'ISO
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

// Validateur dédié pour PATCH /tasks/:taskId/move (payload différent : status, prevTaskId, nextTaskId)
const moveTaskValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  const formIsValid = new Validator(req.body, {
    status: `required|in:${TASK_STATUSES.join(',')}`,
    prevTaskId: 'nullable|string',
    nextTaskId: 'nullable|string',
  }, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { createTaskValidator, updateTaskValidator, moveTaskValidator };