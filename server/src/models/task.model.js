// models/Task.js
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true
  },
  status: {
    type: String,
    enum: ['à faire', 'en cours', 'terminée', 'en attente'],
    required: true
  },
  assigned: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  beginAt: {
    type: Date,
    required: true
  },
  echeanceAt: {
    type: Date,
    required: true
  },
  duration: {
    hours: Number,
    minutes: Number
  },
  progress: {
    type: Number,
    default: 0
  },
  approved: {
    type: Boolean,
    default: false
  },
  notes: String,
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  project_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Task', taskSchema);