const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');;


const forgotPasswordValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  const messages = {
    'email.required': 'errors.validators.emailRequired',
    'email.email': 'errors.validators.emailInvalid',
  };

  const formIsValid = new Validator(req.body, {
    email: 'required|email', }, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = forgotPasswordValidator;