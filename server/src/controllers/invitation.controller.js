// controllers/invitation.controller.js
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Invitation = require('../models/invitation.model');
const Organization = require('../models/organization.model');
const User = require('../models/user.model');
const Membership = require('../models/membership.model');
//Le nom invitationTexts évite le conflit avec la variable invitation qui existe déjà dans createInvitation.
const { invitation: invitationTexts } = require('../i18n/emails');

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
  try {
    const organization = await Organization.findById(req.params.orgId);
    if (!organization) {
      return res.status(404).json({ message: 'errors.controllers.organization.notFound' });
    }

    const token = crypto.randomBytes(20).toString('hex');

    const invitation = await Invitation.create({
      orgId: req.params.orgId,
      email: req.body.email,
      invitedBy: req.user._id,
      token,
      expiresAt: new Date(Date.now() + EXPIRATION_MS)
    });

    //On récupère la langue du client, et on appelle la fonction en lui passant un paramètre organisation.name
    const lang = req.body.lang;
    const fn = invitationTexts[lang] || invitationTexts.fr;
    const t = fn(organization.name);

    //const inviteUrl = `${process.env.CLIENT_URL}/users/accept-invitation/${token}`;
    const inviteUrl = `${process.env.CLIENT_URL}/users/accept-invitation/${token}?lang=${lang === 'en' ? 'en' : 'fr'}`;

    // 2. Envoi de l'email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: invitation.email,
        subject: t.subject,
        html: `
          <h3>${t.title}</h3>
          <p>${t.text}</p>
          <p><a href="${inviteUrl}" target="_blank" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">${t.button}</a></p>
        `
      });
    } catch (mailError) {
      // Rollback : si le mail échoue, on supprime l'invitation créée
      if (invitation) {
        await Invitation.findByIdAndDelete(invitation._id);
      }
      // Le texte technique reste dans la console du serveur, il n'est plus envoyé au front
      console.error('Erreur envoi email invitation:', mailError);
      const sendError = new Error('errors.controllers.invitation.emailSendFailed');
      sendError.status = 500;
      throw sendError;
    }
    res.status(201).json({ message: 'success.controllers.invitation.sent', invitation });
  } catch (error) {
    // Erreur lancée volontairement ci-dessus (échec d'envoi de l'email) : on renvoie sa clé
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    res.status(500).json({ message: 'errors.server.internal' });
  }
};

// Vérification d'un token avant affichage du formulaire d'inscription.
// getInvitationByToken est appelée par invitationService.invitation() de signup-form.component.
const getInvitationByToken = async (req, res) => {
  try {
    const invitation = await Invitation.findOne({ token: req.params.token }).populate('orgId', 'name');

    if (!invitation) {
      return res.status(400).json({ message: 'errors.controllers.user.invitationInvalid' });
    }

    if (invitation.status === 'pending' && invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'errors.controllers.user.invitationInvalid' });
    }

    const existingUser = await User.findOne({ email: invitation.email, isDeleted: false });

    res.status(200).json({
      ...invitation.toObject(),
      emailAlreadyRegistered: !!existingUser
    });
  } catch (error) {
    res.status(500).json({ message: 'errors.server.internal' });
  }
};

// Acceptation par un compte DÉJÀ EXISTANT (pas de création de User).
// Réservé aux users connectés, dont l'email correspond exactement à l'invitation.
// acceptInvitation est appelée par onJoinOrganization de signup-form.component.
const acceptInvitation = async (req, res) => {
  try {
    const invitation = await Invitation.findOne({ token: req.params.token });

    if (invitation && invitation.status === 'accepted') {
      return res.status(400).json({ message: 'errors.controllers.invitation.alreadyJoined' });
    }

    if (!invitation || invitation.status !== 'pending' || invitation.expiresAt < new Date()) {
      return res.status(400).json({ message: 'errors.controllers.user.invitationInvalid' });
    }

    if (req.user.email !== invitation.email) {
      return res.status(403).json({
        message: 'errors.controllers.invitation.wrongAccount'
      });
    }

    const existingMembership = await Membership.findOne({
      userId: req.user._id,
      orgId: invitation.orgId,
    });

    if (existingMembership) {
      invitation.status = 'accepted';
      await invitation.save();
      return res.status(200).json({ message: 'success.controllers.invitation.alreadyMember', membership: existingMembership });
    }

    const membership = await Membership.create({
      userId: req.user._id,
      orgId: invitation.orgId,
      role: 'membre'
    });

    invitation.status = 'accepted';
    await invitation.save();

    res.status(200).json({ message: 'success.controllers.invitation.joined', membership });
  } catch (error) {
    res.status(500).json({ message: 'errors.server.internal' });
  }
};

module.exports = { createInvitation, getInvitationByToken, acceptInvitation };