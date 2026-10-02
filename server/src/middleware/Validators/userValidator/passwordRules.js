// utils/passwordRules.js
// Règle unique de complexité du mot de passe, réutilisable partout côté serveur
// (createUser, resetPassword). Retourne un message d'erreur, ou null si le mot de passe est valide.

const validatePassword = (password) => {
  // Garde-fou : le champ doit exister et être une chaîne
  if (typeof password !== 'string') {
    return 'Mot de passe requis';
  }
  if (password.length < 8) {
    return 'Le mot de passe doit contenir au moins 8 caractères';
  }
  // Flag "u" : permet \p{...} (lettres Unicode), donc "é" compte comme une lettre et non un caractère spécial
  if (!/\p{Ll}/u.test(password)) {
    return 'Le mot de passe doit contenir au moins une minuscule';
  }
  if (!/\p{Lu}/u.test(password)) {
    return 'Le mot de passe doit contenir au moins une majuscule';
  }
  if (!/\p{N}/u.test(password)) {
    return 'Le mot de passe doit contenir au moins un chiffre';
  }
  // Caractère spécial = ni lettre, ni chiffre, ni espace
  if (!/[^\p{L}\p{N}\s]/u.test(password)) {
    return 'Le mot de passe doit contenir au moins un caractère spécial';
  }
  return null;
};

module.exports = { validatePassword };