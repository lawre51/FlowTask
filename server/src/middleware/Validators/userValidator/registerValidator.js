const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');
const { validatePassword } = require('./passwordRules');


const registerValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.role;
  delete req.body.resetPasswordToken;
  delete req.body.resetPasswordExpires;

    // Messages d'erreur : à gauche le cas, à droite la clé de traduction
  const messages = {
    'firstname.required': 'errors.validators.firstnameRequired',
    'firstname.string': 'errors.validators.firstnameInvalid',
    'firstname.minLength': 'errors.validators.firstnameTooShort',
    'firstname.maxLength': 'errors.validators.firstnameTooLong',
    'lastname.required': 'errors.validators.lastnameRequired',
    'lastname.string': 'errors.validators.lastnameInvalid',
    'lastname.minLength': 'errors.validators.lastnameTooShort',
    'lastname.maxLength': 'errors.validators.lastnameTooLong',
    'function.required': 'errors.validators.functionRequired',
    'function.string': 'errors.validators.functionInvalid',
    'function.maxLength': 'errors.validators.functionTooLong',
    'email.required': 'errors.validators.emailRequired',
    'email.email': 'errors.validators.emailInvalid',
    'password.required': 'errors.validators.passwordRequired',
    'password.string': 'errors.validators.passwordRequired', // pas du texte : même phrase que "requis"
    'password.minLength': 'errors.validators.passwordTooShort',
  };

  const formIsValid = new Validator(req.body, {
    firstname: 'required|string|minLength:2|maxLength:50',
    lastname: 'required|string|minLength:2|maxLength:50',
    function: 'required|string|maxLength:100',
    email: 'required|email',
    password: 'required|string|minLength:8',
  }, messages);

  formIsValid.check().then((matched) => {
  // MODIF : on part des erreurs de node-input-validator (ou d'un objet vide si tout est OK)
  const errors = matched ? {} : formIsValid.errors;

  // AJOUT : règle de complexité, uniquement si le mot de passe n'a pas déjà une erreur
  // (required / string / minLength), pour ne pas écraser son message.
  if (!errors.password) {
    const passwordError = validatePassword(req.body.password);
    if (passwordError) {
      // Même forme que les erreurs de la librairie : { message, rule }
      errors.password = { message: passwordError, rule: 'passwordStrength' };
    }
  }

  if (Object.keys(errors).length > 0) {
    return res.status(422).json({ errors });
  }
  next();
});
};

module.exports = registerValidator;