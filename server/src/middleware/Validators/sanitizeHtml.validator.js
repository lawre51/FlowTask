const sanitizeHtml = require('sanitize-html');
// AJOUT : champs jamais nettoyés. Un mot de passe est haché, jamais affiché en HTML ;
// le nettoyer altère sa valeur (&amp;, balises supprimées).
const PASSWORD_FIELDS = ['password', 'confirmPassword'];

// Fonction qui nettoie les données des balises HTML
const sanitizeInput = (input) => {
  Object.keys(input).forEach(key => {
    // AJOUT : on laisse les mots de passe intacts
    if (PASSWORD_FIELDS.includes(key)) return;
    if (typeof input[key] === 'string') { // Vérifie que c'est bien une chaîne (évite les objets fichiers)
      input[key] = sanitizeHtml(input[key], {
        allowedTags: [], // Pas de balises autorisées
        allowedAttributes: {} // Pas d'attributs autorisés
      });
    }
  });
  return input;
};


module.exports = sanitizeInput;
