/*
 models/invitation.model.js
status en 4 états (pas juste pending/accepted) : expired permet de distinguer un token périmé d'un simplement en attente, 
revoked permet à l'admin d'annuler une invitation envoyée par erreur
invitedBy : traçabilité de qui a envoyé l'invitation, utile si jamais tu veux un jour un log d'audit
token unique au niveau base de données, en plus de la génération aléatoire côté contrôleur
*/


const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema({
  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'expired', 'revoked'],
    default: 'pending',
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Invitation', invitationSchema);