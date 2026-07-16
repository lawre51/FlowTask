const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const createProjectValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.orgId; // orgId vient de req.params/route, jamais du body client

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:100',
    notes: 'sometimes|string|maxLength:2000',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

const updateProjectValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // orgId n'est jamais modifiable, même par un manager
  delete req.body.orgId;

  const formIsValid = new Validator(req.body, {
    name: 'sometimes|string|minLength:2|maxLength:100',
    notes: 'sometimes|string|maxLength:2000',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { createProjectValidator, updateProjectValidator };