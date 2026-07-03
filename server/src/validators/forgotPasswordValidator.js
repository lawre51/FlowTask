const { body, validationResult } = require('express-validator');

const forgotPasswordValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage("L'adresse email est obligatoire.")
    .isEmail().withMessage("Le format de l'adresse email est invalide.")
    .normalizeEmail(), // Optionnel : nettoie l'email (ex: passe en minuscules)

  // 2. Middleware pour intercepter et retourner les erreurs
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    next(); 
  }
];

module.exports = {forgotPasswordValidator};