//On s'assure que l'utilisateur est soit l'utilisateur lui-même, soit un administrateur
// middleware/guards/isSelfOrAdmin.js
const isSelfOrAdmin = (req, res, next) => {
  console.log('req.user:', req.user);
  const isSelf = req.user._id.toString() === req.params.id;
  const isAdmin = req.user.role === 'admin';

  if (!isSelf && !isAdmin) {
    return res.status(403).json({ message: "Accès refusé." });
  }
  next();
};

module.exports = isSelfOrAdmin;