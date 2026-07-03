// Vérifie si l'utilisateur est connecté (version dépanneuse / détection directe)
const requireAuth = (req, res, next) => {
  // 1. On vérifie si Passport a stocké le user dans la requête
  if (req.user) {
    return next();
  }

  // 2. Si req.user n'est pas là, on fouille directement dans la session brute
  if (req.session && req.session.passport && req.session.passport.user) {
    return next();
  }

  // 3. Si les deux échouent, alors il n'y a vraiment aucun utilisateur connecté
  return res.status(401).json({ message: 'Accès non autorisé : Aucun utilisateur détecté' });
};

// Vérifie si l'utilisateur connecté est admin
const requireAdmin = (req, res, next) => {
  // On utilise la même logique : soit req.user, soit on cherche dans la session
  const user = req.user || (req.session && req.session.passport && req.session.passport.user);

  if (!user || !user.isAdmin) {
    return res.status(403).json({ message: 'Accès interdit : Droits administrateur requis' });
  }
  next();
};

module.exports = { requireAuth, requireAdmin };