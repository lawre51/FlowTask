// controllers/organization.controller.js
const mongoose = require('mongoose');
const Organization = require('../models/organization.model');
const Membership = require('../models/membership.model');
const Project = require('../models/project.model');

// CREATE — un membre déjà connecté crée une organisation supplémentaire
const createOrganization = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const organization = await Organization.create(
      [{ name: req.body.name, createdBy: req.user._id }],
      { session }
    );

    await Membership.create(
      [{ userId: req.user._id, orgId: organization[0]._id, role: 'admin' }],
      { session }
    );

    await session.commitTransaction();
    res.status(201).json({ message: 'Organisation créée', organization: organization[0] });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

// RENAME — orgId ne change jamais, aucune cascade nécessaire
const renameOrganization = async (req, res) => {
  try {
    const organization = await Organization.findByIdAndUpdate(
      req.params.orgId,
      { name: req.body.name },
      { new: true, runValidators: true }
    );

    if (!organization) {
      return res.status(404).json({ message: 'Organisation non trouvée' });
    }

    res.status(200).json({ message: 'Organisation renommée', organization });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


const deleteOrganization = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const organization = await Organization.findById(req.params.orgId).session(session);
    if (!organization) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(404).json({ message: 'Organisation non trouvée' });
    }

    // TODO (étape Project) : supprimer également les Project / ProjectMember /
    // Task liés à cette organisation une fois ces collections migrées vers orgId.

    //On recherche s'il existe des membres ou projects pour cette organisation à supprimer
    const existMember = await Membership.find({orgId:req.params.orgId, userId: {$ne: req.user._id}}).session(session)
    const existProject = await Project.find({orgId:req.params.orgId}).session(session)
    if(existMember.length > 0 || existProject.length > 0){
      return res.status(400).json({ message: 'Cette organisation ne peut être supprimer car il existe au moins un membre ou projet associé !' });
    }

    await Membership.deleteMany({ orgId: req.params.orgId }).session(session);
    await Organization.findByIdAndDelete(req.params.orgId).session(session);

    await session.commitTransaction();
    res.status(200).json({ message: 'Organisation supprimée' });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    res.status(500).json({ message: error.message });
  } finally {
    session.endSession();
  }
};

// Liste des organisations de l'utilisateur connecté
const getMyOrganizations = async (req, res) => {
  try {
    const memberships = await Membership.find({ userId: req.user._id })
      .populate('orgId')
      .lean();

    const organizations = memberships.map((m) => ({
      ...m.orgId,//ici on récupère les infos de l'organisation, pas seulement l'id (populate)
      myRole: m.role
    }));

    res.status(200).json(organizations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createOrganization, renameOrganization, getMyOrganizations, deleteOrganization };