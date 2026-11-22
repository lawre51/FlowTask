const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const updateProfileValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // password, tokens de reset, role : jamais modifiables via cette route
  // (route protégée par isSelf : plus aucune notion d'admin ici)
  delete req.body.password;
  delete req.body.resetPasswordToken;
  delete req.body.resetPasswordExpires;
  delete req.body.role;
  delete req.body.isDeleted;
  delete req.body.deletedAt;

  // ("sometimes" = champ envoyé mais vide : même phrase que "obligatoire")
  const messages = {
    'firstname.sometimes': 'errors.validators.firstnameRequired',
    'firstname.string': 'errors.validators.firstnameInvalid',
    'firstname.minLength': 'errors.validators.firstnameTooShort',
    'firstname.maxLength': 'errors.validators.firstnameTooLong',
    'lastname.sometimes': 'errors.validators.lastnameRequired',
    'lastname.string': 'errors.validators.lastnameInvalid',
    'lastname.minLength': 'errors.validators.lastnameTooShort',
    'lastname.maxLength': 'errors.validators.lastnameTooLong',
    'email.sometimes': 'errors.validators.emailRequired',
    'email.email': 'errors.validators.emailInvalid',
    'email.maxLength': 'errors.validators.emailTooLong',
    'function.sometimes': 'errors.validators.functionRequired',
    'function.string': 'errors.validators.functionInvalid',
    'function.maxLength': 'errors.validators.functionTooLong',
  };

  const formIsValid = new Validator(req.body, {
    firstname: 'sometimes|string|minLength:2|maxLength:50',
    lastname: 'sometimes|string|minLength:2|maxLength:50',
    email: 'sometimes|email|maxLength:100',
    function: 'sometimes|string|maxLength:100',}, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = updateProfileValidator;