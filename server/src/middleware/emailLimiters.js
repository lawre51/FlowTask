// server/src/middleware/emailLimiters.js
/*
Infos: Le limiter, en cas d'abus, envoie un 429 avec un message générique dans le corps de la réponse, 
et Angular attrape l'erreur et place le message dans err.error.message . 
*/
const { rateLimit } = require('express-rate-limit');

const ONE_HOUR = 60 * 60 * 1000;

// Réponse commune quand une limite est atteinte (et trace dans le terminal pour repérer les abus)
const tooMany = (label, message) => (req, res, next, options) => {
  console.warn(`[RATE LIMIT] ${label} | ip=${req.ip} | email=${req.body?.email ?? '-'}`);
  res.status(options.statusCode).json({ message });
};

// Contrairement aux limiteurs de connexion, ceux-ci comptent TOUTES les requêtes (réussies ou non) :
// forgotPassword répond toujours 200, donc skipSuccessfulRequests ne compterait rien.

// forgot-password, par email : protège la boîte mail de la personne visée, quelle que soit l'IP de l'attaquant.
// La clé est l'email saisi, qu'il ait un compte ou non : le blocage ne révèle donc pas si un compte existe.
const forgotPasswordLimiterByEmail = rateLimit({
  windowMs: ONE_HOUR,
  limit: 3,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => !req.body?.email,   // sans email la requête est invalide : le validateur s'en charge
  keyGenerator: (req) => String(req.body.email).trim().toLowerCase(),
  // forgotPasswordLimiterByEmail
  handler: tooMany('forgot-password email', 'errors.limiters.forgotPasswordEmail'),
});

// forgot-password, par IP : protège ton quota d'envoi (Brevo) contre quelqu'un qui testerait de nombreuses adresses.
const forgotPasswordLimiterByIp = rateLimit({
  windowMs: ONE_HOUR,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // forgotPasswordLimiterByIp
  handler: tooMany('forgot-password IP', 'errors.limiters.forgotPasswordIp')
});

// Inscription, par IP : limite la création de comptes en masse (base de données et disque pour les avatars).
const signupLimiterByIp = rateLimit({
  windowMs: ONE_HOUR,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // signupLimiterByIp
  handler: tooMany('inscription IP', 'errors.limiters.signupIp'),
});

//Limite d'email contact par IP
const contactLimiterByIp = rateLimit({
  windowMs: ONE_HOUR,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooMany('contact IP', 'errors.limiters.contactIp'),
});

module.exports = { forgotPasswordLimiterByEmail, forgotPasswordLimiterByIp, signupLimiterByIp, contactLimiterByIp };