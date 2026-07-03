const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userMiddleware = require('../middleware/user.middleware');
const { resetPasswordValidator } = require('../validators/resetPasswordValidator');
const { forgotPasswordValidator } = require('../validators/forgotPasswordValidator');

router.post('/',  userController.createUser);
router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

router.post('/signin', userController.loginUser);

router.get('/by-society/:society', userController.getUsersBySociety);

router.post('/forgot-password', forgotPasswordValidator, userController.forgotPassword);
router.post('/reset-password',  resetPasswordValidator,  userController.resetPassword);

module.exports = router;