// controllers/user.controller.js
const passport = require('passport');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const bcrypt = require('bcrypt');
const Project = require('../models/project.model');
const crypto = require('crypto'); //génère le token
const nodemailer = require('nodemailer');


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


const getUsersBySociety = async (req, res) => {
  try {
    const users = await User.find({ society: req.params.society }).select('-hash -salt').lean();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// UPDATE avec transaction
const updateUser = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    //Recherche de l'user en bdd
    const oldUser = await User.findById(req.params.id).session(session);
    const user = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true, session }
    ).select('-hash -salt');
    
    if (!user) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    
    /* Mise à jour de la société dans les projets de cet user si society est dans le body 
    et differente de celle de l'user d'origine et si le nom de la société change */
    if (req.body.society && req.body.society !== oldUser.society && req.body.updateProjects) {
      await Project.updateMany(
        { 'assigned.user': req.params.id },
        { society: req.body.society },
        { session }
      );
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

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Chercher si l'utilisateur existe
    const user = await User.findOne({ email });
    
    // Logique de sécurité : Si l'utilisateur n'existe pas, on s'arrête ici
    // mais on renvoie TOUJOURS un statut 200 avec le même message pour éviter l'énumération d'emails.
    if (!user) {
      return res.status(200).json({ message: "Un email de réinitialisation vous a été envoyé." });
    }

    // 2. L'utilisateur existe : on génère un token aléatoire de 20 octets (converti en hexadécimal)
    const token = crypto.randomBytes(20).toString('hex');

    // 3. On enregistre le token et sa date d'expiration (Heure actuelle + 1 heure)
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 3 600 000 millisecondes = 1 heure

    // 4. Sauvegarde en base de données via Mongoose
    await user.save();

    // 5. Configuration du transporteur Nodemailer (utilise tes variables d'environnement .env)
    const transporter = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      /*port: 587,
      secure: false,*/// Doit rester false pour le port 587...
      port: 465,
      secure: true,
      tls: {
        rejectUnauthorized:  process.env.NODE_ENV === 'production'//En dev, certificat non vérifé
      },
      auth: {
        user: process.env.BREVO_USER,
        pass: process.env.BREVO_PASS
      }
    });

    // L'URL de ton application Angular (qui contiendra le token dans la route)
    const resetUrl = `http://localhost:4200/auth/reset-password/${token}`;

    // 6. Préparation du contenu de l'email en HTML
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe',
      html: `
        <h3>Demande de réinitialisation de mot de passe</h3>
        <p>Vous recevez cet email car vous (ou quelqu'un d'autre) avez demandé la réinitialisation du mot de passe de votre compte.</p>
        <p>Veuillez cliquer sur le lien ci-dessous pour finaliser le processus. Ce lien est valide pendant 1 heure :</p>
        <p><a href="http://localhost:4200/change-password/${token}" target="_blank" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Réinitialiser mon mot de passe</a></p>
        <p>Si vous n'avez pas demandé cela, veuillez ignorer cet email et votre mot de passe restera inchangé.</p>
      `
    };

    // 7. Envoi réel de l'email
    await transporter.sendMail(mailOptions);

    // 8. Réponse positive retournée au composant Angular
    return res.status(200).json({ message: "Un email de réinitialisation vous a été envoyé." });

  } catch (error) {
    console.error("Erreur dans forgotPassword:", error);
    return res.status(500).json({ message: "Une erreur interne est survenue lors de la demande." });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body; // 'password' arrive ici en clair, c'est parfait

    // 1. On cherche l'utilisateur avec un token valide et non expiré
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Le lien de réinitialisation est invalide ou a expiré.' });
    }

    // 2. On confie le mot de passe en clair à Passport pour qu'il recalcule le 'hash' et le 'salt'
    await user.setPassword(password);

    // 3. On nettoie les champs liés à la réinitialisation
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    // 4. On sauvegarde les modifications en BDD
    await user.save();

    res.status(200).json({ message: 'Mot de passe mis à jour avec succès.' });
  } catch (error) {
    console.error("Erreur resetPassword:", error);
    res.status(500).json({ message: 'Erreur lors de la réinitialisation du mot de passe.' });
  }
};


 module.exports = { loginUser, createUser, getUsers, getUserById, updateUser, 
  deleteUser, getUsersBySociety,forgotPassword, resetPassword };
