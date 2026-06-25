const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userMiddleware = require('../middleware/user.middleware');
const { validateForgotPassword } = require('../validators/user.validator');

router.post('/',  userController.createUser);
router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.put('/:id', userMiddleware.hashPasswordUpdate, userController.updateUser);
router.delete('/:id', userController.deleteUser);

router.post('/signin', userController.loginUser);

router.get('/by-society/:society', userController.getUsersBySociety);

router.post('/forgot-password', validateForgotPassword, userController.forgotPassword);

module.exports = router;