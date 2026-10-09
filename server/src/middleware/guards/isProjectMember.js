// middleware/guards/isProjectMember.js
// Vérifie que l'utilisateur connecté est membre actif du projet ciblé
// (manager ou contributeur). Utilisé pour : consulter le détail du projet.
const ProjectMember = require('../../models/projectMember.model');

const isProjectMember = async (req, res, next) => {
  try {
    
    const projectId = req.params.id;

    if (!projectId) {
      return res.status(400).json({ message: "projectId manquant." });
    }

    const membership = await ProjectMember.findOne({
      projectId,
      userId: req.user._id,
      isRemoved: false
    });

    console.log('RESULT', membership, '| projet', projectId, '| utilisateur', req.user._id);
    if (!membership) {
      return res.status(403).json({
        message: "Accès interdit : vous n'êtes pas membre de ce projet."
      });
    }

    req.projectMembership = membership;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = isProjectMember;