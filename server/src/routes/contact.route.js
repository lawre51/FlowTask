const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contact.controller');
const contactValidator = require('../middleware/Validators/contactValidator');
const { contactLimiterByIp } = require('../middleware/emailLimiters');
const { verifyTurnstile } = require('../middleware/turnstile.middleware');

router.post('/', contactLimiterByIp, contactValidator, verifyTurnstile, contactController.sendContactMessage);

module.exports = router;