// validators/user.validator.js

/*
body est une fonction fournie par express-validator qui spécifie où chercher la donnée à valider dans la requête HTTP.
body('email') est l'inspecteur : Il regarde la valeur, fait ses tests (est-ce vide ? est-ce un email ?) 
et s'il trouve une erreur, il la note discrètement dans un coin caché de la requête (req). 
Mais il ne bloque pas la requête. Il la laisse passer.

validationResult(req) est le juge : C'est lui qui va ouvrir le carnet de notes secret de l'inspecteur. 
Il regarde si des erreurs ont été enregistrées à l'étape précédente. Si le carnet est vide, il dit "Tout est OK, 
passez au contrôleur". S'il y a des notes, il bloque tout et renvoie l'erreur 400 au client.
*/

const { body, validationResult } = require('express-validator');

const validateForgotPassword = [
  // 1. On applique les règles de validation sur le champ 'email'
  body('email')
    .notEmpty().withMessage('L\'adresse email est requise.')
    .isEmail().withMessage('Le format de l\'adresse email est invalide.')
    .trim()
    .normalizeEmail(), // Aligne les formats (ex: supprime les points inutiles pour Gmail, passe en minuscules)

  // 2. Le middleware qui intercepte les erreurs si les règles ci-dessus échouent
  (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      // On récupère le message de la première erreur rencontrée
      const firstError = errors.array()[0].msg;
      
      // On renvoie un statut 400 (Bad Request) avec le message d'erreur
      // Ton composant Angular interceptera ce message dans "err.error.message"
      return res.status(400).json({ message: firstError });
    }
    
    // Si tout est ok, on passe au middleware ou controller suivant
    next();
  }
];

module.exports = {
  validateForgotPassword
};