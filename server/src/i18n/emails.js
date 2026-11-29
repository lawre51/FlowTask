//invitation = objet clé:valeur, valeur etant une fonction

const invitation = {
  fr: (org) => ({
    subject: `Invitation à rejoindre ${org} sur FlowTask`,
    title: `Vous êtes invité(e) à rejoindre ${org}`,
    text: 'Cliquez sur le lien ci-dessous pour créer votre compte. Ce lien est valide 72 heures :',
    button: "Rejoindre l'organisation"
  }),
  en: (org) => ({
    subject: `Invitation to join ${org} on FlowTask`,
    title: `You are invited to join ${org}`,
    text: 'Click the link below to create your account. This link is valid for 72 hours:',
    button: 'Join the organization'
  })
};

const forgotPassword = {
  fr: {
    subject: 'Réinitialisation de votre mot de passe',
    title: 'Demande de réinitialisation de mot de passe',
    intro: "Vous recevez cet email car vous (ou quelqu'un d'autre) avez demandé la réinitialisation du mot de passe de votre compte.",
    text: 'Veuillez cliquer sur le lien ci-dessous pour finaliser le processus. Ce lien est valide pendant 1 heure :',
    button: 'Réinitialiser mon mot de passe',
    ignore: "Si vous n'avez pas demandé cela, veuillez ignorer cet email et votre mot de passe restera inchangé."
  },
  en: {
    subject: 'Reset your password',
    title: 'Password reset request',
    intro: 'You are receiving this email because you (or someone else) requested a password reset for your account.',
    text: 'Please click the link below to complete the process. This link is valid for 1 hour:',
    button: 'Reset my password',
    ignore: 'If you did not request this, please ignore this email and your password will remain unchanged.'
  }
};

module.exports = { invitation, forgotPassword };