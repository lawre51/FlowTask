// models/Task.js
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  type: {
    type: String,
    enum: ['tâche', 'bug', 'amélioration', 'depoiement', 'relance', 'facturation', 'suivi commande'],
    required: true
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true
  },
  status: {
    type: String,
    enum: ['to do', 'in progress', 'completed', 'on hold', 'scheduled'],
    required: true
  },
  assigned: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }],
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  order: {
    type: Number,
    required: true
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  completedAt: {
    type: Date
  },
  startAt: {
    type: Date,
    required: true
  },
  dueAt: {
    type: Date,
    required: true
  },
  duration: {
    type: Number,
  },
  progress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  approvedAt: {
    type: Date
  },

  notes: {
    type: String,
    maxlength: 5000
  },
  // Présent uniquement sur la tâche d'origine ; absent = tâche normale
  recurrence: {
    frequency: { type: String },
    endDate: { type: Date }
  },
  // Présent uniquement sur les tâches générées par le job ; relie à la tâche d'origine
  recurrenceParentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
  //Mémorise l'envoie du rappel de tâche qui arrive à échéance.
  reminderSentAt: { type: Date, default: null },
}, {
  timestamps: true
});

// Index pour les 3 endpoints de listing prévus
taskSchema.index({ project: 1, status: 1, order: 1 }); // Kanban
taskSchema.index({ project: 1, assigned: 1 });          // tâches d'un projet + d'un user
taskSchema.index({ assigned: 1 });                       // toutes les tâches d'un user
taskSchema.index({ dueAt: 1 }); // pour la recherche des tâches à échéance dans le job de rappel

module.exports = mongoose.model('Task', taskSchema);