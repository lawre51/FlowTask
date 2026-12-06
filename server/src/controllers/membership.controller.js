// controllers/membership.controller.js
const Membership = require('../models/membership.model');
const ProjectMember = require('../models/projectMember.model');
const Project = require('../models/project.model');
const User = require('../models/user.model');
//const Task = require('../models/task.model');
const mongoose = require('mongoose'); // nécessaire pour ouvrir la transaction

// Liste des membres d'une organisation (accessible à tout membre actif)
const getOrgMembers = async (req, res) => {
  try {
    const members = await Membership.find({ orgId: req.params.orgId })
      .populate('userId', 'firstname lastname email function avatar')
      .lean();

    //Pas de mise en cache cette liste de membres par le client, car elle peut changer à tout moment (révocation, changement de rôle, etc.)    
    res.set('Cache-Control', 'no-store');
    res.status(200).json(members);
  } catch (error) {
    res.status(500).json({ message: 'errors.server.internal' });
  }
};

// Révocation d'un membre (soft-delete du Membership, jamais du User)
// Réservé à isOrgAdmin. Bloque si ça retire le dernier admin de l'organisation.
const revokeMember = async (req, res) => {
  try {
    const target = await Membership.findOne({
      _id: req.params.membershipId,
      orgId: req.params.orgId,
    });

    if (!target) {
      return res.status(404).json({ message: 'errors.controllers.membership.memberNotFound' });
    }

    /*Etape 1: On recherche s'il existe d'autres admins dans l'organisation de l'user qu'on révoque*/
    if (target.role === 'admin') {
      const adminCount = await Membership.countDocuments({
        orgId: req.params.orgId,
        role: 'admin',
      });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: 'errors.controllers.membership.lastAdmin'
        });
      }
    }

    /* Etape2: On bloque uniquement si le membre est L'UNIQUE manager actif d'au moins 
    un projet de cette organisation (s'il y a un co-manager, pas de souci). */

    // 1. On récupère TOUS les projets où il est manager actif (1 seule requête). Les manager retirés ne bloquent pas.
    const managerships = await ProjectMember.find({
      userId: target.userId,
      role: 'manager',
      isRemoved: false
    });

    const projectIds = managerships.map(m => m.projectId);

    // 2. On filtre pour ne garder QUE ceux qui appartiennent à cette organisation (1 seule requête)
    const activeOrgProjects = await Project.find({
      _id: { $in: projectIds },
      orgId: req.params.orgId
    }, '_id name'); // On ne récupère que l'ID et le Name pour être léger

    // 3. On ne boucle QUE sur les projets validés de l'organisation
    // Autres managers ACTIFS seulement : un manager retiré ne compte pas
    for (const project of activeOrgProjects) {
      const otherActiveManagers = await ProjectMember.countDocuments({
        projectId: project._id,
        role: 'manager',
        isRemoved: false,
        userId: { $ne: target.userId }
      });

      if (otherActiveManagers === 0) {
        // On envoie la clé ET le nom du projet (le front remplira {{ name }})
        return res.status(400).json({
          message: 'errors.controllers.membership.soleManagerOfProject',
          params: { name: project.name }
        });
      }
    }

    /********************Suppression en cascade des tâches assignées ou tâches propre************************ */
    //Recherche des projectmembers via l'userId à révoquer et enfin les projets
    /*const memberProjects = await ProjectMember.find({ userId: target.userId }, 'projectId');
    const memberProjects_projetId = memberProjects.map(mp => mp.projectId.toString());
    const projectResult = await Project.find({ _id: { $in: memberProjects_projetId } });
    const taskToDelete = await Task.deleteMany({ project: { $in: projectResult }, assigned: target.userId });
    const orgProjectIds = await Project.find({ orgId: req.params.orgId }).distinct('_id');
    await Task.deleteMany({ project: { $in: orgProjectIds }, assigned: target.userId });
    await Membership.findByIdAndDelete(target._id);
    await deleteRelationProjectMember(target.userId, req.params.orgId);*/

    // Les tâches ne sont plus supprimées : celles du membre révoqué deviennent orphelines et le manager les gère dans sa vue dédiée.
    // Membership et ProjectMember sont supprimés dans une transaction : tout ou rien.
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await Membership.deleteOne({ _id: target._id }, { session });
        await deleteRelationProjectMember(target.userId, req.params.orgId, session);
      });
    } finally {
      session.endSession();
    }
    return res.status(200).json({ message: 'success.controllers.membership.revoked', membership: target });

  } catch (error) {
    return res.status(500).json({ message: 'errors.server.internal' });
  }
};

// Nettoie ProjectMember lors d'une révocation : Retire le user de tous les projets de CETTE organisation (les projets restent).
// Reçoit la session pour participer à la transaction de revokeMember.
const deleteRelationProjectMember = async (userId, orgId, session) => {
  const orgProjectIds = await Project.find({ orgId }).session(session).distinct('_id');
  await ProjectMember.deleteMany(
    { userId, projectId: { $in: orgProjectIds } },
    { session }
  );
};

// Changer le rôle d'un membre (admin <-> membre)
// Réservé à isOrgAdmin. Bloque si ça retire le dernier admin de l'organisation.
const changeMemberRole = async (req, res) => {
  try {
    const target = await Membership.findOne({
      _id: req.params.membershipId,
      orgId: req.params.orgId,
    });

    if (!target) {
      return res.status(404).json({ message: 'errors.controllers.membership.memberNotFound' });
    }

    if (target.role === 'admin' && req.body.role === 'membre') {
      const adminCount = await Membership.countDocuments({
        orgId: req.params.orgId,
        role: 'admin',
      });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: 'errors.controllers.membership.lastAdmin'
        });
      }
    }

    target.role = req.body.role;
    await target.save();

    res.status(200).json({ message: 'success.controllers.membership.roleUpdated', membership: target });
  } catch (error) {
    res.status(500).json({ message: 'errors.server.internal' });
  }
};

module.exports = { getOrgMembers, revokeMember, changeMemberRole };