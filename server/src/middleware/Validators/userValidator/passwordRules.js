// utils/passwordRules.js
// Règle unique de complexité du mot de passe, réutilisable partout côté serveur
// (createUser, resetPassword). Retourne un message d'erreur, ou null si le mot de passe est valide.

const validatePassword = (password) => {
  // Garde-fou : le champ doit exister et être une chaîne
  if (typeof password !== 'string') {
     return 'errors.validators.passwordRequired'; 
  }
  if (password.length < 8) {
    return 'errors.validators.passwordTooShort';
  }
  // Flag "u" : permet \p{...} (lettres Unicode), donc "é" compte comme une lettre et non un caractère spécial
  if (!/\p{Ll}/u.test(password)) {
    return 'errors.validators.passwordNoLower';
  }
  if (!/\p{Lu}/u.test(password)) {
    return 'errors.validators.passwordNoUpper'; 
  }
  if (!/\p{N}/u.test(password)) {
    return 'errors.validators.passwordNoNumber';
  }
  // Caractère spécial = ni lettre, ni chiffre, ni espace
  if (!/[^\p{L}\p{N}\s]/u.test(password)) {
    return 'errors.validators.passwordNoSpecial';
  }
  return null;
};

module.exports = { validatePassword };