// models/Project.js
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  society: {
    type: String,
    required: true,
    trim: true
  },
  notes: {
    type: String,
    default: ''
  },
  assigned: [
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['manager', 'contributor'],
      default: 'contributor',
      required: true
    }
  }
]
}, {
  timestamps: true // crée automatiquement createdAt et updatedAt
});

module.exports = mongoose.model('Project', projectSchema);