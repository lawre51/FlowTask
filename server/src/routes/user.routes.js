const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/guards/auth.middleware');
const isSelf = require('../middleware/guards/isSelf');
const registerValidator = require('../middleware/Validators/userValidator/registerValidator');
const updateProfileValidator = require('../middleware/Validators/userValidator/updateProfileValidator');
const forgotPasswordValidator = require('../middleware/Validators/userValidator/forgotPasswordValidator');
const resetPasswordValidator = require('../middleware/Validators/userValidator/resetPasswordValidator');
const upload = require('../middleware/upload.middleware'); // Import de Multer
const cleanupAvatarOnError = require('../middleware/cleanupAvatarOnError');
const { loginLimiterByIp, loginLimiterByIpAndEmail } = require('../middleware/loginLimiter'); 
const { forgotPasswordLimiterByIp, forgotPasswordLimiterByEmail, signupLimiterByIp } = require('../middleware/emailLimiters');

//Routes publiques
//upload.single('avatar') DOIT être avant registerValidator afin d'extraire le fichier et remplisse le req.body
router.post('/', signupLimiterByIp, upload.single('avatar'), cleanupAvatarOnError, registerValidator, userController.createUser);
router.post('/signin', loginLimiterByIp, loginLimiterByIpAndEmail, userController.loginUser);
// Déconnexion (POST car elle modifie l'état du serveur).
// Pas de requireAuth : un client dont la session a expiré doit pouvoir se déconnecter sans recevoir de 401.
// Le nom '/signout' suit celui de '/signin'.
router.post('/signout', userController.logoutUser);

//Routes sécurisées par session (auth) — self uniquement, plus de notion d'admin ici
// "qui suis-je ?" : renvoie l'utilisateur de la session en cours (401 si personne n'est connecté).
// DOIT être déclarée AVANT '/:id', sinon Express prendrait "me" pour un identifiant.
router.get('/me', requireAuth, userController.getCurrentUser);
router.get('/:id', requireAuth, isSelf,  userController.getUserById);
router.put('/:id',  requireAuth, isSelf, upload.single('avatar'), cleanupAvatarOnError, updateProfileValidator, userController.updateUser);
router.delete('/:id', requireAuth, isSelf, userController.deleteUser);

//Mot de passe oublié et réinitialisation
router.post('/forgot-password',forgotPasswordLimiterByIp, forgotPasswordLimiterByEmail, forgotPasswordValidator, userController.forgotPassword);
router.post('/reset-password', resetPasswordValidator, userController.resetPassword);

module.exports = router;