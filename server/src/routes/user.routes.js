const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userMiddleware = require('../middleware/user.middleware');

router.post('/', userMiddleware.checkEmailExists, userMiddleware.hashPasswordCreate, userController.createUser);
router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.put('/:id', userMiddleware.hashPasswordUpdate, userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;