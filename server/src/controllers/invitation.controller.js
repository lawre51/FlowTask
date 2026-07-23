// controllers/invitation.controller.js
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Invitation = require('../models/invitation.model');
const Organization = require('../models/organization.model');
const User = require('../models/user.model');
const Membership = require('../models/membership.model');

const EXPIRATION_MS = 72 * 3600000; // 72h

const transporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 465,
  secure: true,
  tls: {
    rejectUnauthorized: process.env.NODE_ENV === 'production'
  },
  auth: {
    user: process.env.BREVO_USER,
    pass: process.env.BREVO_PASS
  }
});

// Envoi d'une invitation (réservé à isOrgAdmin)
// createInvitation est appelée par invitationService.inviteMember (orgId en param et email dans le body) du composant organisation-member.
const createInvitation = async (req, res) => {
  let createdInvitation = null;
  try {
    const organization = await Organization.findById(req.params.orgId);
    if (!organization) {
      return res.status(404).json({ message: 'Organisation non trouvée' });
    }

    const token = crypto.randomBytes(20).toString('hex');

    createdInvitation = await Invitation.create({
      orgId: req.params.orgId,
      email: req.body.email,
      invitedBy: req.user._id,
      token,
      expiresAt: new Date(Date.now() + EXPIRATION_MS)
    });

    const inviteUrl = `http://localhost:4200/users/accept-invitation/${token}`;

    // 2. Envoi de l'email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: invitation.email,
        subject: `Invitation à rejoindre ${organization.name} sur FlowTask`,
        html: `
          <h3>Vous êtes invité(e) à rejoindre ${organization.name}</h3>
          <p>Cliquez sur le lien ci-dessous pour créer votre compte. Ce lien est valide 72 heures :</p>
          <p><a href="${inviteUrl}" target="_blank" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">Rejoindre l'organisation</a></p>
        `
      });
    } catch (mailError) {
      // Rollback : si le mail échoue, on supprime l'invitation créée
      if (createdInvitation) {
        await Invitation.findByIdAndDelete(createdInvitation._id);
      }
      throw new Error(`Échec de l'envoi de l'email : ${mailError.message}`);
    }
    res.status(201).json({ message: 'Invitation envoyée', invitation });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Vérification d'un token avant affichage du formulaire d'inscription.
// getInvitationByToken est appelée par invitationService.invitation() de signup-form.component.
const getInvitationByToken = async (req, res) => {
  try {
    const invitation = await Invitation.findOne({ token: req.params.token }).populate('orgId', 'name');

    if (!invitation) {
      return res.status(400).json({ message: 'Invitation invalide ou expirée' });
    }

    if (invitation.status === 'pending' && invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invitation invalide ou expirée' });
    }

    const existingUser = await User.findOne({ email: invitation.email, isDeleted: false });

    res.status(200).json({
      ...invitation.toObject(),
      emailAlreadyRegistered: !!existingUser
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Acceptation par un compte DÉJÀ EXISTANT (pas de création de User).
// Réservé aux users connectés, dont l'email correspond exactement à l'invitation.
// acceptInvitation est appelée par onJoinOrganization de signup-form.component.
const acceptInvitation = async (req, res) => {
  try {
    const invitation = await Invitation.findOne({ token: req.params.token });

    if (invitation && invitation.status === 'accepted') {
      return res.status(400).json({ message: 'Vous avez déjà rejoint cette organisation' });
    }

    if (!invitation || invitation.status !== 'pending' || invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invitation invalide ou expirée' });
    }

    if (req.user.email !== invitation.email) {
      return res.status(403).json({
        message: "Cette invitation a été envoyée à une autre adresse email. Déconnectez-vous et reconnectez-vous avec le bon compte."
      });
    }

    const existingMembership = await Membership.findOne({
      userId: req.user._id,
      orgId: invitation.orgId,
    });

    if (existingMembership) {
      invitation.status = 'accepted';
      await invitation.save();
      return res.status(200).json({ message: 'Vous êtes déjà membre de cette organisation', membership: existingMembership });
    }

    const membership = await Membership.create({
      userId: req.user._id,
      orgId: invitation.orgId,
      role: 'membre'
    });

    invitation.status = 'accepted';
    await invitation.save();

    res.status(200).json({ message: 'Organisation rejointe avec succès', membership });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = { createInvitation, getInvitationByToken, acceptInvitation };