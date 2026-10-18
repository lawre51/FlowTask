// controllers/user.controller.js
const passport = require('passport');
const mongoose = require('mongoose');
const User = require('../models/user.model');
const Organization = require('../models/organization.model');
const Membership = require('../models/membership.model');
const bcrypt = require('bcrypt');
const crypto = require('crypto'); //génère le token
const nodemailer = require('nodemailer');
const Invitation = require('../models/invitation.model');
const { deleteUserAccount } = require('../services/userDeletion.service');
const { deleteAvatarFile } = require('../services/avatarFile.service');
const { IANAZone } = require('luxon');

const loginUser = async (req, res, next) => {
  try {

    const user = await new Promise((resolve, reject) => {
      passport.authenticate('local', (err, user, info) => {
        if (err) reject(err);
        if (!user) reject(new Error(info?.message));
        resolve(user);
      })(req, res, next);
    });

    if (user.isDeleted === true) {
      return res.status(400).json({ message: "Ce compte a été supprimé" })
    }

    await new Promise((resolve, reject) => {
      req.logIn(user, (err) => {
        if (err) reject(err);
        resolve();
      });
    });

    // Fuseau envoyé par le navigateur, mis à jour s'il est valide et différent
    const tz = req.body.timezone;
    if (tz && IANAZone.isValidZone(tz) && tz !== user.timezone) {
      user.timezone = tz;
      await user.save();
    }
    // Absent ou invalide : on ignore, la connexion continue normalement

    const { hash, salt, ...userWithoutPassword } = user.toObject();
    //console.log('Utilisateur connecté:', userWithoutPassword);
    res.status(200).json({ message: 'Utilisateur connecté', ...userWithoutPassword });

  } catch (error) {
    res.status(401).json({ message: error.message });
  }
};

// DÉCONNEXION : invalide la session côté serveur pour que le cookie connect.sid ne serve plus à rien.
// Route volontairement SANS requireAuth : si la session a déjà expiré, le client doit quand même pouvoir se déconnecter.
const logoutUser = (req, res) => {
  // On mémorise les attributs du cookie AVANT de détruire la session :
  // clearCookie() n'efface le cookie que si ses attributs sont identiques à ceux d'origine (secure, sameSite...).
  const { secure, sameSite, httpOnly, path } = req.session.cookie;

  // 1. Passport 0.7 : req.logout() est asynchrone et exige un callback.
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ message: 'Erreur lors de la déconnexion' });
    }

    // 2. On détruit la session côté serveur (la session n'existe plus, même avec le cookie).
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur lors de la déconnexion' });
      }

      // 3. On demande au navigateur de supprimer le cookie.
      res.clearCookie('connect.sid', { secure, sameSite, httpOnly, path });
      res.status(200).json({ message: 'Utilisateur déconnecté' });
    });
  });
};

// CREATE avec transaction
const createUser = async (req, res) => {
  try {
    const { password, invitationToken, ...userData } = req.body;
    //userData = {...req.body};

    //userData récupère le chemin relatif de l'image uploadée par Multer
    //Lors de l'exécution de const user = new User(userData);, 
    // Mongoose enregistre automatiquement ce chemin dans la propriété avatar de ton modèle.
    if (req.file) {
      userData.avatar = `avatar/${req.file.filename}`;
    } else {
      // AJOUT : aucun fichier envoyé → avatar par défaut
      userData.avatar = 'avatar/default-avatar.jpg';
    }
    // Si un token est fourni, on valide l'invitation AVANT de créer le compte
    // (on ne veut jamais créer un User si l'invitation s'avère invalide)
    let invitation = null;
    if (invitationToken) {
      invitation = await Invitation.findOne({ token: invitationToken });

      if (!invitation || invitation.status !== 'pending' || invitation.expiresAt < new Date()) {
        return res.status(400).json({ message: 'Invitation invalide ou expirée' });
      }
      /*Sécurité ajoutée : invitation.email !== userData.email bloque quelqu'un qui intercepterait un token d'invitation 
      mais essaierait de créer un compte avec une autre adresse email.*/
      if (invitation.email !== userData.email) {
        return res.status(400).json({ message: "Cette invitation a été envoyée à une autre adresse email" });
      }
    }

    // Fuseau invalide ou absent : on le retire, le modèle mettra 'Europe/Paris' par défaut
    if (!userData.timezone || !IANAZone.isValidZone(userData.timezone)) {
      delete userData.timezone;
    }

    const user = new User(userData);
    const registeredUser = await User.register(user, password);//register->passport-locale-monggose(hash+salt)

    let organization = null;
    try {
      if (invitation) {
        // Rejoint l'organisation existante en tant que simple membre
        await Membership.create({
          userId: registeredUser._id,
          orgId: invitation.orgId,
          role: 'membre'
        });
        invitation.status = 'accepted';
        await invitation.save();
      } else {
        // Organisation personnelle créée automatiquement et silencieusement
        // (usage solo natif, sans étape manuelle côté user)
        organization = await Organization.create({
          name: `Espace personnel de ${registeredUser.firstname}`,
          createdBy: registeredUser._id
        });
        await Membership.create({
          userId: registeredUser._id,
          orgId: organization._id,
          role: 'admin'
        });
      }
    } catch (error) {
      // Rollback manuel : on ne laisse jamais un compte sans organisation
      await User.findByIdAndDelete(registeredUser._id);
      throw error; // L'erreur remonte au catch principal qui renvoie res.status(400).json({ message: error.message })
    }

    // Connexion automatique après inscription
    await new Promise((resolve, reject) => {
      req.login(registeredUser, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.status(201).json({ message: 'Utilisateur créé et connecté', user: registeredUser, organization });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


// UPDATE
const updateUser = async (req, res) => {
  try {

    // 1. On copie req.body dans un objet modifiable
    const updateData = { ...req.body };

    // 2. Si Multer a réceptionné un fichier, on met à jour le champ avatar avec son chemin
    if (req.file) {
      updateData.avatar = `avatar/${req.file.filename}`;
    }

    // On lit l'ancien chemin de l'avatar AVANT la mise à jour (après, il serait écrasé).
    // Seulement si un nouveau fichier est envoyé : sinon l'avatar ne change pas.
    let oldAvatar = null;
    if (req.file) {
      const current = await User.findOne({ _id: req.params.id, isDeleted: false }).select('avatar').lean();
      oldAvatar = current?.avatar;
    }

    //new:true renvoie le document modifié, runValidators:true éxécute le validator,.select(...) exclut les champs
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, isDeleted: false },
      updateData,
      { new: true, runValidators: true }
    ).select('-hash -salt');

    if (!user) {
      // Mise à jour impossible, le fichier que multer vient d'écrire serait orphelin
      // on supprime le nouveau fichier via le middlewrae cleanupAvatarOnError qui intercepte l'erreur 404.
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    // On peut supprimer l'ancien fichier.deleteAvatarFile ignore l'avatar par défaut et ne lève jamais d'erreur.
    if (req.file) await deleteAvatarFile(oldAvatar);
    res.status(200).json({ message: 'Utilisateur mis à jour', user });
  } catch (error) {
    // Echec (validation Mongoose, doublon d'email...) : 
    // on supprime le nouveau fichier via le middlewrae cleanupAvatarOnError qui intercepte l'erreur 400.
    res.status(400).json({ message: error.message });
  }
};


const deleteUser = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const userId = req.user._id;
    const result = await deleteUserAccount(userId);
    await session.commitTransaction();
    return res.status(200).json({ message: 'Compte supprimé.', ...result });
  }
  catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    if (err.status) {
      return res.status(err.status).json({ message: err.message, code: err.code });
    }
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
}

const getUsers = async (req, res) => {
  console.log('Récupération de tous les utilisateurs');
  try {
    const users = await User.find({ isDeleted: false }).select('-password').lean();
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, isDeleted: false }).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Renvoie l'utilisateur de la session en cours : permet au client de savoir "qui est connecté" selon le serveur.
// requireAuth (sur la route) a déjà vérifié qu'une session existe ; Passport a rempli req.user.
const getCurrentUser = async (req, res) => {
  try {
    // On relit l'utilisateur en base : le compte a pu être supprimé depuis (soft-delete) alors que la session existe encore.
    const user = await User.findOne({ _id: req.user._id, isDeleted: false })
      .select('-hash -salt -attempts -last') // jamais de données d'authentification dans la réponse
      .lean();

    if (!user) {
      // Compte supprimé : la session ne doit plus servir, on la détruit puis on répond 401
      return req.session.destroy(() => res.status(401).json({ message: 'Session invalide' }));
    }

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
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
      port: 465,
      secure: true,
      tls: {
        rejectUnauthorized: process.env.NODE_ENV === 'production'//En dev, certificat non vérifé
      },
      auth: {
        user: process.env.BREVO_USER,
        pass: process.env.BREVO_PASS
      }
    });


    // 6. Préparation du contenu de l'email en HTML
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe',
      html: `
        <h3>Demande de réinitialisation de mot de passe</h3>
        <p>Vous recevez cet email car vous (ou quelqu'un d'autre) avez demandé la réinitialisation du mot de passe de votre compte.</p>
        <p>Veuillez cliquer sur le lien ci-dessous pour finaliser le processus. Ce lien est valide pendant 1 heure :</p>
        <p><a href="${process.env.CLIENT_URL}/change-password/${token}" target="_blank" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Réinitialiser mon mot de passe</a></p>
        <p>Si vous n'avez pas demandé cela, veuillez ignorer cet email et votre mot de passe restera inchangé.</p>
      `
    };

    // 7. Envoi réel de l'email
    await transporter.sendMail(mailOptions);

    // 8. Réponse positive retournée au composant Angular
    return res.status(200).json({ message: "Un email de réinitialisation vous a été envoyé." });

  } catch (error) {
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




module.exports = {
  loginUser, logoutUser, createUser, getUsers, getUserById, getCurrentUser, updateUser,
  deleteUser, forgotPassword, resetPassword
};