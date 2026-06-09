// controllers/user.controller.js
const mongoose = require('mongoose');
const User = require('../models/user.model');
const bcrypt = require('bcrypt');

// CREATE avec transaction
exports.createUser = async (req, res) => {
  console.log('Données reçues pour création:', req.body);
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const user = new User(req.body);
    await user.save({ session });
    await session.commitTransaction();
    
    //Transforme le document mongoose en objet simple et enlève le pwd hashé
    const userWithoutPassword = user.toObject();
    delete userWithoutPassword.password;
    
    res.status(201).json({ message: 'Utilisateur créé', user: userWithoutPassword });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ error: error.message });
  } finally {
    session.endSession();
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').lean();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// UPDATE avec transaction
exports.updateUser = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true, session }
    ).select('-password');
    
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    
    await session.commitTransaction();
    res.status(200).json({ message: 'Utilisateur mis à jour', user });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ error: error.message });
  } finally {
    session.endSession();
  }
};

// DELETE avec transaction
exports.deleteUser = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const user = await User.findByIdAndDelete(req.params.id).session(session);
    
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    
    await session.commitTransaction();
    res.status(200).json({ message: 'Utilisateur supprimé' });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ error: error.message });
  } finally {
    session.endSession();
  }
};