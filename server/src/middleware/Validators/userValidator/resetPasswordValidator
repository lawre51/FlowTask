const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const resetPasswordValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.role;
  delete req.body.resetPasswordExpires;//un client ne doit jamais pouvoir fixer lui-même la date d'expiration.

  const formIsValid = new Validator(req.body, {
    token: 'required|string',
    password: 'required|string|minLength:8',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = resetPasswordValidator;