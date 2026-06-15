// controllers/user.controller.js

const passport = require('passport');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const bcrypt = require('bcrypt');

const loginUser = async (req, res,next) => {
  try {
    
    const user = await new Promise((resolve, reject) => {
      passport.authenticate('local', (err, user, info) => {
        if (err) reject(err);
        if (!user) reject(new Error(info?.message ));
        resolve(user);
      })(req, res, next);
    });

    await new Promise((resolve, reject) => {
      req.logIn(user, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    const { hash, salt, ...userWithoutPassword } = user.toObject();
    console.log('Utilisateur connecté:', userWithoutPassword);
    res.status(200).json(userWithoutPassword);

  } catch (error) {
    res.status(401).json({ message: error.message });
  }
};


 /*const loginUser = async (req, res, next) => {
        try {
            const user = await new Promise((resolve, reject) => {
                const authMiddleware = passport.authenticate('local', (err, user, info) => {
                    if (err) {
                        console.error('Erreur d\'authentification:', err);
                        return reject(new Error('Une erreur technique est survenue. Veuillez réessayer.'));
                    }
                    if (!user) {
                        return reject(new Error('Échec de l\'authentification. Vérifiez vos informations.'));
                    }
                    resolve(user);
                });
                authMiddleware(req, res, next);
            });

            const csrfSecret = req.session.csrfSecret;

            const loginAsync = util.promisify(req.login).bind(req);
            await loginAsync(user);

            req.session.csrfSecret = csrfSecret; 

            res.status(200).json(userWithoutPassword);

        } catch (err) {
           res.status(401).json({ message: error.message });
        }
    }*/

// CREATE avec transaction
 const createUser = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { password, ...userData } = req.body;
    const user = new User(userData);
    
    const registeredUser = await User.register(user, password);
    
    // Connexion automatique après inscription
    await new Promise((resolve, reject) => {
      req.login(registeredUser, (err) => {
        if (err) reject(err);
        resolve();
      });
    });
    
    await session.commitTransaction();
    res.status(201).json({ message: 'Utilisateur créé et connecté', user: registeredUser });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ error: error.message });
  } finally {
    session.endSession();
  }
};
const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').lean();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// UPDATE avec transaction
const updateUser = async (req, res) => {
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
const deleteUser = async (req, res) => {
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

  module.exports = { loginUser, createUser, getUsers, getUserById, updateUser, deleteUser }
