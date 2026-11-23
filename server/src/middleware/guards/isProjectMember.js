// middleware/guards/isProjectMember.js
// Vérifie que l'utilisateur connecté est membre actif du projet ciblé
// (manager ou contributeur). Utilisé pour : consulter le détail du projet.
const ProjectMember = require('../../models/projectMember.model');

const isProjectMember = async (req, res, next) => {
  try {

    const projectId = req.params.id;

    if (!projectId) {
      return res.status(400).json({ message: 'errors.guards.projectIdMissing' });
    }

    const membership = await ProjectMember.findOne({
      projectId,
      userId: req.user._id,
      isRemoved: false
    });

    if (!membership) {
      return res.status(403).json({
        message: 'errors.guards.projectMemberRequired'
      });
    }

    req.projectMembership = membership;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = isProjectMember;