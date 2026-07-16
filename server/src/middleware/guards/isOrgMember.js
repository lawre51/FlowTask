// middleware/guards/isOrgMember.js
// Vérifie que l'utilisateur connecté appartient à l'organisation ciblée,
// quel que soit son rôle (admin ou membre). Utilisé pour la création de
// projet : n'importe quel membre de l'organisation peut créer un projet.
const Membership = require('../../models/membership.model');

const isOrgMember = async (req, res, next) => {
  try {
    const orgId = req.params.orgId || req.body.orgId;

    if (!orgId) {
      return res.status(400).json({ message: "orgId manquant." });
    }

    const membership = await Membership.findOne({
      userId: req.user._id,
      orgId,
    });

    if (!membership) {
      return res.status(403).json({
        message: "Accès interdit : vous n'appartenez pas à cette organisation."
      });
    }

    req.membership = membership;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = isOrgMember;