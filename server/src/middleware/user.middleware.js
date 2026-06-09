// middleware/userMiddleware.js
const bcrypt = require('bcrypt');
const User = require('../models/user.model');

const saltRounds = 10;

// Hash password avant création
const hashPasswordCreate = async (req, res, next) => {
  if (req.body.password) {
    req.body.password = await bcrypt.hash(req.body.password, saltRounds);
  }
  next();
};

// Hash password avant mise à jour
const hashPasswordUpdate = async (req, res, next) => {
  if (req.body.password) {
    req.body.password = await bcrypt.hash(req.body.password, saltRounds);
  }
  next();
};

// Vérifier si email existe déjà
const checkEmailExists = async (req, res, next) => {
  const existingUser = await User.findOne({ email: req.body.email });
  if (existingUser) {
    return res.status(400).json({ message: 'Cet email existe déjà' });
  }
  next();
};

// Vérifier si user existe pour update/delete
const checkUserExists = async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'Utilisateur non trouvé' });
  }
  req.user = user;
  next();
};

module.exports = {
  hashPasswordCreate,
  hashPasswordUpdate,
  checkEmailExists,
  checkUserExists
};