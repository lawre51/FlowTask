/* On vérifie si l'utilisateur connecté est le même que celui dont l'ID est passé en paramètre de la requête.*/
// middleware/guards/isSelf.js
const isSelf = (req, res, next) => {
  if (req.user._id.toString() !== req.params.id) {
    return res.status(403).json({ message: 'errors.guards.selfOnly' });
  }
  next();
};

module.exports = isSelf;