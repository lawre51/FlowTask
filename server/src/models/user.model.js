/*
models/User.js
isDeleted + deletedAt (nécessaires pour le soft-delete qu'on a défini dans le cahier des charges)
*/
const mongoose = require('mongoose');
const passportLocalMongooseModule = require('passport-local-mongoose');
const passportLocalMongoose = passportLocalMongooseModule.default || passportLocalMongooseModule;
const { IANAZone } = require('luxon'); // Sert à vérifier qu'un nom de fuseau existe vraiment

const userSchema = new mongoose.Schema({
  firstname: { type: String, required: true, trim: true },
  lastname: { type: String, required: true, trim: true },
  function: { type: String, required: true },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String },
  resetPasswordToken: { type: String, default: null },
  resetPasswordExpires: { type: Date, default: null },
  avatar: { type: String },
  timezone: {
    type: String,
    default: 'Europe/Paris',
    validate: {
      validator: (value) => IANAZone.isValidZone(value), // refuse un nom inventé, Mongoose lance une erreur de type ValidationError
      message: 'Fuseau horaire invalide.'
    }
  },
  lang: {
    type: String,
    enum: ['fr', 'en'],
    default: 'fr'
  },
}, { timestamps: true });


// Couche 3, limitation des échecs par compte (enregistrée dans MongoDB, donc elle survit aux redémarrages)
userSchema.plugin(passportLocalMongoose, {
  usernameField: 'email',           // le champ email est utilisé comme identifiant pour la connexion
  limitAttempts: true,              // active le comptage des échecs (champs attempts et last ajoutés au schéma)
  maxAttempts: 10,                  // le compte est verrouillé après 10 échecs
  unlockInterval: 15 * 60 * 1000,   // déverrouillage automatique 15 min après le dernier essai
  //Les clés d'erreur sont renvoyées par passport-local-mongoose, elles sont définie par la librairie
  errorMessages: {                  // messages en français (par défaut ils sont en anglais)
    AttemptTooSoonError: 'Compte temporairement verrouillé. Patientez quelques instants avant de réessayer.',
    TooManyAttemptsError: 'Compte verrouillé suite à trop de tentatives échouées. Réessayez dans 15 minutes.',
  },
});

module.exports = mongoose.model('User', userSchema);