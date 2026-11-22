// middleware/Validators/messageValidator/messageValidator.js

const { Validator } = require('node-input-validator');
const sanitizeInput = require('../Validators/sanitizeHtml.validator');

// Messages d'erreur : à gauche le cas, à droite la clé de traduction
const messages = {
  'content.required': 'errors.validators.contentRequired',
  'content.minLength': 'errors.validators.contentRequired',   // jamais atteint (required passe avant), par sécurité
  'content.string': 'errors.validators.contentInvalid',
  'content.maxLength': 'errors.validators.contentTooLong',
  'receivers.required': 'errors.validators.receiversRequired',
  'receivers.minLength': 'errors.validators.receiversRequired', // idem
  'receivers.array': 'errors.validators.receiversInvalid',
  'receivers.*.string': 'errors.validators.receiversInvalid',   // un destinataire n'est pas du texte
  'parentMessage.string': 'errors.validators.parentMessageInvalid',
};

const createMessageValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // Champs jamais acceptés depuis le body client
  delete req.body.sender;    // vient de req.user (session)
  delete req.body.project;   // vient de req.params (:id de la route)

  const formIsValid = new Validator(req.body, {
    content: 'required|string|minLength:1|maxLength:5000',
    receivers: 'required|array|minLength:1',
    'receivers.*': 'string',
    parentMessage: 'string', // optionnel : présent seulement pour une réponse
  }, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

//Ne sert pas
const updateMessageValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // Idem : jamais modifiables via ce endpoint
  delete req.body.sender;
  delete req.body.receivers;
  delete req.body.project;

  const formIsValid = new Validator(req.body, {
    content: 'required|string|minLength:1|maxLength:5000',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { createMessageValidator, updateMessageValidator };