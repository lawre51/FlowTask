// middleware/Validators/messageValidator/messageValidator.js

const { Validator } = require('node-input-validator');
const sanitizeInput = require('../Validators/sanitizeHtml.validator');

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
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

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