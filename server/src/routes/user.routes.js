const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/guards/auth.middleware');
const isSelf = require('../middleware/guards/isSelf');
const registerValidator = require('../middleware/Validators/userValidator/registerValidator');
const updateProfileValidator = require('../middleware/Validators/userValidator/updateProfileValidator');
const forgotPasswordValidator = require('../middleware/Validators/userValidator/forgotPasswordValidator');
const resetPasswordValidator = require('../middleware/Validators/userValidator/resetPasswordValidator');

//Routes publiques
router.post('/', registerValidator, userController.createUser);
router.post('/signin', userController.loginUser);

//Routes sécurisées par session (auth) — self uniquement, plus de notion d'admin ici
router.get('/:id', requireAuth, isSelf, userController.getUserById);
router.put('/:id', requireAuth, isSelf, updateProfileValidator, userController.updateUser);
router.delete('/:id', requireAuth, isSelf, userController.deleteUser);//appel  le servie

//Mot de passe oublié et réinitialisation
router.post('/forgot-password', forgotPasswordValidator, userController.forgotPassword);
router.post('/reset-password', resetPasswordValidator, userController.resetPassword);

module.exports = router;