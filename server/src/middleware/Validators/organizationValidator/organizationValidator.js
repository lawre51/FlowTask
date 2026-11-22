const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

// Messages d'erreur communs aux deux validators (création et renommage)
// à gauche le cas, à droite la clé de traduction
const messages = {
  'name.required': 'errors.validators.nameRequired',   // nom absent ou vide
  'name.string': 'errors.validators.nameString',       // nom pas du texte
  'name.minLength': 'errors.validators.nameTooShort',  // moins de 2 caractères
  'name.maxLength': 'errors.validators.nameTooLong',   // plus de 100 caractères
};


const createOrganizationValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.createdBy;

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:100',}, messages);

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
    name: 'required|string|minLength:2|maxLength:100',}, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { createOrganizationValidator, renameOrganizationValidator };