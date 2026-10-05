// server/src/middleware/loginLimiter.js
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const FIFTEEN_MIN = 15 * 60 * 1000;

// Réponse commune quand une limite est atteinte (et trace dans le terminal pour repérer les attaques)
const tooManyAttempts = (label) => (req, res, next, options) => {
  console.warn(`[RATE LIMIT] ${label} | ip=${req.ip} | email=${req.body?.email ?? '-'}`);
  res.status(options.statusCode).json({ message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' });
};

// COUCHE 1 : 3 échecs par couple IP + email.
// skipSuccessfulRequests : une connexion réussie ne compte pas, seuls les échecs (401) sont comptés.
const loginLimiterByIpAndEmail = rateLimit({
  windowMs: FIFTEEN_MIN,
  limit: 3,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // ipKeyGenerator normalise les adresses IPv6 (sinon une IPv6 pourrait changer d'adresse à chaque essai)
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase()}`,
  handler: tooManyAttempts('IP+email'),
});

// COUCHE 2 : 20 échecs par IP, tous emails confondus (une IP qui teste beaucoup de comptes différents).
const loginLimiterByIp = rateLimit({
  windowMs: FIFTEEN_MIN,
  limit: 20,
  skipSuccessfulRequests: true, //ON ne compte pas les connexions réussies, seulement les échecs (401)
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooManyAttempts('IP'),
});

module.exports = { loginLimiterByIpAndEmail, loginLimiterByIp };