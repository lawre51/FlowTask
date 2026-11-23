// middleware/guards/isProjectManager.js
// Vérifie que l'utilisateur connecté est manager actif du projet ciblé.
// Utilisé pour : modifier/supprimer le projet, gérer les membres, changer les rôles.
const ProjectMember = require('../../models/projectMember.model');

const isProjectManager = async (req, res, next) => {
  try {
    const projectId = req.params.id || req.params.projectId;

    if (!projectId) {
       return res.status(400).json({ message: 'errors.guards.projectIdMissing' }); 
    }

    const membership = await ProjectMember.findOne({
      projectId,
      userId: req.user._id,
      role: 'manager',
      isRemoved: false
    });

    if (!membership) {
            return res.status(403).json({
        message: 'errors.guards.projectManagerRequired' 
      });
    }

    req.projectMembership = membership;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = isProjectManager;