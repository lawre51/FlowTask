/* 
models/membership.model.js
L'index unique { userId, orgId } empêche un doublon de Membership pour le même couple user/organisation — 
protection au niveau base de données, pas juste applicative
*/
const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  role: {
    type: String,
    enum: ['admin', 'membre'],
    default: 'membre',
    required: true
  },
}, {
  timestamps: true
});

// Un même user ne peut avoir qu'un seul Membership actif par organisation
membershipSchema.index({ userId: 1, orgId: 1 }, { unique: true });

module.exports = mongoose.model('Membership', membershipSchema);