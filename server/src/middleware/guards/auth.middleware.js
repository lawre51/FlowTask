// Vérifie si l'utilisateur est connecté via la session Passport
const requireAuth = (req, res, next) => {
   
  /*app.use(passport.session())), Passport modifie l'objet de la requête HTTP (req) d'Express et 
  y ajoute automatiquement plusieurs méthodes utiles, dont :  isAuthenticated() */
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({ message: 'Accès non autorisé : Veuillez vous connecter' });
};

// Vérifie si l'utilisateur connecté est admin
const requireAdmin = (req, res, next) => {
  // Passport stocke le user dans req.user après authentification
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès interdit : Droits administrateur requis' });
  }
  next();
};

module.exports = { requireAuth, requireAdmin };