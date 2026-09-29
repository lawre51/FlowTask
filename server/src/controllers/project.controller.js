// controllers/project.controller.js
const mongoose = require('mongoose');
const Project = require('../models/project.model');
const ProjectMember = require('../models/projectMember.model');
const Membership = require('../models/membership.model');
const Task = require('../models/task.model');
const Message = require('../models/message.model');

// CREATE — n'importe quel membre de l'organisation peut créer un projet.
// orgId vient de req.membership (posé par le guard isOrgMember), jamais du body client.
const createProject = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const project = await Project.create(
      [{ name: req.body.name, notes: req.body.notes, orgId: req.membership.orgId }],
      { session }
    );

    // Le créateur devient manager d'office
    const creatorMembership = await ProjectMember.create(
      [{ projectId: project[0]._id, userId: req.user._id, role: 'manager' }],
      { session }
    );

    await session.commitTransaction();
    res.status(201).json({ message: 'Projet créé', project: project[0], creatorMembership: creatorMembership[0] });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

// Liste des projets où je suis membre actif (tous rôles, toutes organisations)
const getMyProjects = async (req, res) => {
  try {
    const projectMember = await ProjectMember.find({ userId: req.user._id, isRemoved: false })
      .populate({
        path: 'projectId',//Peuple avec les propriétés de project
        populate: {
          path: 'orgId' // Charge l'organisation associée à chaque projet ! Affiche le nom de l'organisation dans home
        }
      })
      .lean();

    // A partir des projectMember peuplés, on crée un tableau avec uniquement le datas de project et le role  
    const projects = projectMember
      .filter((m) => m.projectId) // ignore les entrées orphelines si le projet a été supprimé
      .map((m) => ({ ...m.projectId, myRole: m.role }));
    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Détail d'un projet (réservé à isProjectMember)
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('orgId')
      .lean();
    if (!project) {
      return res.status(404).json({ message: 'Projet non trouvé' });
    }
    res.status(200).json({ ...project, myRole: req.projectMembership.role });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE — réservé à isProjectManager. orgId jamais modifiable (retiré par le validator).
const updateProject = async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!project) {
      return res.status(404).json({ message: 'Projet non trouvé' });
    }

    res.status(200).json({ message: 'Projet mis à jour', project });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE — réservé à isProjectManager. Cascade sur ProjectMember.
const deleteProject = async (req, res) => {

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const project = await Project.findById(req.params.id).session(session);
    if (!project) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(404).json({ message: 'Projet non trouvé' });
    }

    //On vérifie si l'user est seul sur le projet à supprimer.
    const otherMembers = await ProjectMember.countDocuments({
      projectId: req.params.id,
      userId: { $ne: req.user._id },
      isRemoved: { $ne: true },
    }).session(session);

    if (otherMembers > 0) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(400).json({
        message: "Impossible de supprimer ce projet : d'autres membres y sont encore rattachés.",
      });
    }

    // supprimer également les Task et messages liés à ce projet, les projets membres et le projet lui-même.
    await Task.deleteMany({ project: req.params.id }).session(session);
    await Message.deleteMany({ project: req.params.id }).session(session);
    await ProjectMember.deleteMany({ projectId: req.params.id }).session(session);
    await Project.findByIdAndDelete(req.params.id).session(session);

    await session.commitTransaction();
    res.status(200).json({ message: 'Projet supprimé' });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    res.status(500).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

// Liste des membres d'un projet (réservé à isProjectMember)
const getProjectMembers = async (req, res) => {
  try {
    const members = await ProjectMember.find({ projectId: req.params.id, isRemoved: false })
      .populate('userId', 'firstname lastname email function')
      .lean();

    res.status(200).json(members);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Ajouter un membre au projet (réservé à isProjectManager)
// Le user ajouté doit appartenir à l'organisation du projet.
const addMember = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) {
      return res.status(404).json({ message: 'Projet non trouvé' });
    }
    const membership = await Membership.findOne({
      userId: req.body.userId,
      orgId: project.orgId,
    });

    if (!membership) {
      return res.status(400).json({
        message: "Ce user n'appartient pas à l'organisation de ce projet."
      });
    }

    //Avant d'ajouter un nouveau membre au projet , on s'assure qu'il n'a pas été au préalable déjà enlevé (isRemoved)
    // 1. On cherche s'il existe DÉJÀ une ligne pour cet utilisateur dans ce projet
    let projectMember = await ProjectMember.findOne({
      projectId: req.params.id,
      userId: req.body.userId,
    });

    if (!projectMember) {
      // S'il n'existe pas du tout, on le crée
      projectMember = await ProjectMember.create({
        projectId: req.params.id,
        userId: req.body.userId,
        role: req.body.role || 'contributeur'
      })
    } else if (projectMember.isRemoved) {
      // S'il existe et était supprimé (soft-delete), on le réactive avec son nouveau rôle
      projectMember = await ProjectMember.updateOne(
        { _id: projectMember.id },
        {
          $set: {
            isRemoved: false,
            role: req.body.role || 'contributeur'
          },
          $unset: { removedAt: "" }
        }
      );
    } else {
      // Cas 3 : Déjà membre actif
      return res.status(409).json({ message: 'Ce user est déjà membre de ce projet.' });
    }

    res.status(201).json({ message: 'Membre ajouté ou actualisé au projet', projectMember });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Ce user est déjà membre de ce projet.' });
    }
    res.status(400).json({ message: error.message });
  }
};

// Changer le rôle d'un membre (réservé à isProjectManager)
// Bloque si ça retire le dernier manager du projet.
const changeMemberRole = async (req, res) => {
  try {
    const target = await ProjectMember.findOne({
      _id: req.params.memberId,
      projectId: req.params.id,
      isRemoved: false
    });

    if (!target) {
      return res.status(404).json({ message: 'Membre non trouvé dans ce projet' });
    }

    if (target.role === 'manager' && req.body.role === 'contributeur') {
      const managerCount = await ProjectMember.countDocuments({
        projectId: req.params.id,
        role: 'manager',
        isRemoved: false
      });
      if (managerCount <= 1) {
        return res.status(400).json({
          message: 'Impossible : ce projet doit conserver au moins un manager.'
        });
      }
    }

    target.role = req.body.role;
    await target.save();

    res.status(200).json({ message: 'Rôle mis à jour', projectMember: target });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Retirer un membre du projet (réservé à isProjectManager)
// Soft-delete : le membre ne peut plus contribuer, mais ses tâches restent
// (traçabilité). Bloque si ça retire le dernier manager.
const removeMember = async (req, res) => {
  try {
    const target = await ProjectMember.findOne({
      _id: req.params.memberId,
      projectId: req.params.id,
      isRemoved: false
    });

    if (!target) {
      return res.status(404).json({ message: 'Membre non trouvé dans ce projet' });
    }

    if (target.role === 'manager') {
      const managerCount = await ProjectMember.countDocuments({
        projectId: req.params.id,
        role: 'manager',
        isRemoved: false
      });
      if (managerCount <= 1) {
        return res.status(400).json({
          message: 'Impossible : ce projet doit conserver au moins un manager.'
        });
      }
    }

    // On bloque le retrait tant que ce membre a une tâche non terminée sur ce projet. Une fois isRemoved=true, les guards
    // isTaskParticipant / isTaskAssignee exigent une adhésion active, donc plus personne (même un manager) ne pourrait 
    // agir sur cette tâche.
    const activeTaskCount = await Task.countDocuments({
      project: req.params.id,
      assigned: target.userId,
      status: { $ne: 'completed' }
    });
    if (activeTaskCount > 0) {
      return res.status(400).json({
        message: 'Impossible : ce membre a encore une tâche non terminée sur ce projet. Réaffectez-la avant de le retirer.'
      });
    }

    //On exécute l'action
    target.isRemoved = true;
    target.removedAt = new Date();
    await target.save();

    res.status(200).json({ message: 'Membre retiré du projet' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  createProject,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getProjectMembers,
  addMember,
  changeMemberRole,
  removeMember
};