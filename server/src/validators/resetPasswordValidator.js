const { body, validationResult } = require('express-validator');

const resetPasswordValidator = [
  body('token').notEmpty().withMessage('Le token est requis.').isString(),
  body('password').isLength({ min: 8 }).withMessage('Le mot de passe doit contenir au moins 8 caractères.'),
  
  (req, res, next) => {
    /*validationResult(req) est une fonction d'express-validator qui rassemble toutes les erreurs de validation 
     qui ont pu être levées par body('token') ou body('password').*/
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }
    next();
  }
];

module.exports = { resetPasswordValidator };