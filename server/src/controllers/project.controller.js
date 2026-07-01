const mongoose = require('mongoose');
const Project = require('../models/project.model');

const createProject = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const existing = await Project.findOne({ name: req.body.name });
    if (existing) {
      await session.abortTransaction();
      return res.status(409).json({ message: 'Un projet avec ce nom existe déjà' });
    }
    const project = new Project(req.body);
    await project.save({ session });
    await session.commitTransaction();
    res.status(201).json(project);
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ error: error.message });
  } finally {
    session.endSession();
  }
};

const getProjects = async (req, res) => {
  try {
    /*populate=> renvoie le nom et prénom (le document user sans hash et salt) au lieu de ObjectID*/
    const projects = await Project.find().populate('assigned.user', '-hash -salt').lean();
    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('assigned.user', '-hash -salt').lean();
    if (!project) return res.status(404).json({ message: 'Projet non trouvé' });
    res.status(200).json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateProject = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true, session }
    )
    if (!project) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Projet non trouvé' });
    }
    await session.commitTransaction();
    res.status(200).json(project);
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ error: error.message });
  } finally {
    session.endSession();
  }
};

const deleteProject = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const project = await Project.findByIdAndDelete(req.params.id).session(session);
    if (!project) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Projet non trouvé' });
    }
    await session.commitTransaction();
    res.status(200).json({ message: 'Projet supprimé' });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ error: error.message });
  } finally {
    session.endSession();
  }
};

const getProjectsByUser = async (req, res) => {
  try {
    const projects = await Project.find({ 'assigned.user': req.params.userId,'society': req.params.society })
      .populate('assigned.user', '-hash -salt')
      .lean();
    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { createProject, getProjects, getProjectById, updateProject, deleteProject, getProjectsByUser };

