/* Vérifie si l'utilisateur est connecté via la session Passport*/
const requireAuth = (req, res, next) => {

  /*app.use(passport.session())), Passport modifie l'objet de la requête HTTP (req) d'Express et 
  y ajoute automatiquement plusieurs méthodes utiles, dont :  isAuthenticated() */
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }
  return res.status(401).json({ message: 'errors.guards.authRequired' }); // ← clé au lieu du texte
};


module.exports = { requireAuth };