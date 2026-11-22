const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');
const { validatePassword } = require('./passwordRules');

const resetPasswordValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.role;
  delete req.body.resetPasswordExpires;//un client ne doit jamais pouvoir fixer lui-même la date d'expiration.

  // Messages d'erreur : à gauche le cas, à droite la clé de traduction
  const messages = {
    'token.required': 'errors.validators.tokenInvalid', // lien sans token
    'token.string': 'errors.validators.tokenInvalid',   // token pas du texte
    'password.required': 'errors.validators.passwordRequired',
    'password.string': 'errors.validators.passwordRequired',
    'password.minLength': 'errors.validators.passwordTooShort',
  };

  const formIsValid = new Validator(req.body, {
    token: 'required|string',
    password: 'required|string|minLength:8',}, messages);

  formIsValid.check().then((matched) => {
    // MODIF : on part des erreurs de node-input-validator (ou d'un objet vide si tout est OK)
    const errors = matched ? {} : formIsValid.errors;

    // AJOUT : règle de complexité, uniquement si le mot de passe n'a pas déjà une erreur
    // (required / string / minLength), pour ne pas écraser son message.
    if (!errors.password) {
      const passwordError = validatePassword(req.body.password);
      if (passwordError) {
        errors.password = { message: passwordError, rule: 'passwordStrength' };
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(422).json({ errors });
    }
    next();
  });
};

module.exports = resetPasswordValidator;