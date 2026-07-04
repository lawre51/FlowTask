const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userMiddleware = require('../middleware/user.middleware');
const {  requireAdmin, requireAuth } = require('../middleware/guards/auth.middleware');
const isSelfOrAdmin = require('../middleware/guards/isSelfOrAdmin');
const registerValidator = require('../middleware/Validators/userValidator/registerValidator');
const updateProfileValidator = require('../middleware/Validators/userValidator/updateProfileValidator');
const forgotPasswordValidator = require('../middleware/Validators/userValidator/forgotPasswordValidator');
const resetPasswordValidator = require('../middleware/Validators/userValidator/resetPasswordValidator');


// Routes Admin
router.get('/',requireAdmin,  userController.getUsers);

//Routes publiques
router.post('/',registerValidator,  userController.createUser);
router.post('/signin', userController.loginUser);

//Routes sécurisées par session (authGuard)
router.get('/:id',requireAuth, isSelfOrAdmin, userController.getUserById);
router.put('/:id',requireAuth, isSelfOrAdmin,updateProfileValidator, userController.updateUser);
router.delete('/:id',requireAuth, isSelfOrAdmin, userController.deleteUser);
router.get('/by-society/:society',requireAuth,  userController.getUsersBySociety);

//Mot de passe oublié et réinitialisation
router.post('/forgot-password', forgotPasswordValidator, userController.forgotPassword);
router.post('/reset-password',  resetPasswordValidator,  userController.resetPassword);

module.exports = router;