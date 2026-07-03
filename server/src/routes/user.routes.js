const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userMiddleware = require('../middleware/user.middleware');
const { resetPasswordValidator } = require('../validators/resetPasswordValidator');
const { forgotPasswordValidator } = require('../validators/forgotPasswordValidator');
const {  requireAdmin, requireAuth } = require('../middleware/guards/auth.middleware');


// Routes Admin
router.get('/',requireAdmin,  userController.getUsers);
//Routes publiques
router.post('/',  userController.createUser);
router.post('/signin', userController.loginUser);
//Routes sécurisées par session (authGuard)
router.get('/:id',requireAuth, userController.getUserById);
router.put('/:id',requireAuth, userController.updateUser);
router.delete('/:id',requireAuth, userController.deleteUser);
router.get('/by-society/:society',requireAuth,  userController.getUsersBySociety);
//Mot de passe oublié et réinitialisation
router.post('/forgot-password', forgotPasswordValidator, userController.forgotPassword);
router.post('/reset-password',  resetPasswordValidator,  userController.resetPassword);

module.exports = router;