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

  const formIsValid = new Validator(req.body, {
    firstname: 'sometimes|string|minLength:2|maxLength:50',
    lastname: 'sometimes|string|minLength:2|maxLength:50',
    email: 'sometimes|email|maxLength:100',
    function: 'sometimes|string|maxLength:100',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = updateProfileValidator;