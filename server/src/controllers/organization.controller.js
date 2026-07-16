// controllers/organization.controller.js
const mongoose = require('mongoose');
const Organization = require('../models/organization.model');
const Membership = require('../models/membership.model');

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
    res.status(400).json({ error: error.message });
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
    res.status(400).json({ error: error.message });
  }
};

// DELETE — cascade complète, irréversible. Ne supprime jamais les comptes User.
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

    await Membership.deleteMany({ orgId: req.params.orgId }).session(session);
    await Organization.findByIdAndDelete(req.params.orgId).session(session);

    await session.commitTransaction();
    res.status(200).json({ message: 'Organisation supprimée' });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    res.status(500).json({ error: error.message });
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
    res.status(500).json({ error: error.message });
  }
};

module.exports = { createOrganization, renameOrganization, deleteOrganization, getMyOrganizations };