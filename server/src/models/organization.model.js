/* 
models/organization.model.js
Volontairement minimal — pas de isDeleted ici, car la suppression d'une organisation est une opération de suppression physique 
et en cascade (irréversible, comme défini au cahier des charges), pas un soft-delete.
*/
const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Organization', organizationSchema);