const sanitizeHtml = require('sanitize-html');

// Fonction qui nettoie les données des balises HTML
const sanitizeInput = (input) => {
    Object.keys(input).forEach(key => {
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
