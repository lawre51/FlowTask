const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const addMemberValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.isRemoved;
  delete req.body.removedAt;

  const formIsValid = new Validator(req.body, {
    userId: 'required|string',
    role: 'sometimes|in:manager,contributeur',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

const changeRoleValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.isRemoved;
  delete req.body.removedAt;
  delete req.body.userId; // le membre visé vient de req.params, pas du body

  const formIsValid = new Validator(req.body, {
    role: 'required|in:manager,contributeur',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { addMemberValidator, changeRoleValidator };