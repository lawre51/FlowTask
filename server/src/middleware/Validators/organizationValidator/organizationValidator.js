const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const createOrganizationValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.createdBy;

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:100',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

const renameOrganizationValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.createdBy;

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:100',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { createOrganizationValidator, renameOrganizationValidator };