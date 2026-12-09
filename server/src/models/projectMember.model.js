// models/projectMember.model.js
const mongoose = require('mongoose');

const projectMemberSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['manager', 'contributeur'],
    default: 'contributeur',
    required: true
  },
  isRemoved: {
    type: Boolean,
    default: false
  },
  removedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Un même user ne peut avoir qu'un seul ProjectMember actif par projet
projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('ProjectMember', projectMemberSchema);