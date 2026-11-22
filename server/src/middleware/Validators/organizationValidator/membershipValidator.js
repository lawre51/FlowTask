const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const changeMemberRoleValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.userId; // le membre visé vient de req.params, pas du body

  const messages = {
    'role.required': 'errors.validators.roleRequired', // rôle absent ou vide
    'role.in': 'errors.validators.roleInvalid',        // rôle ni admin ni membre
  };

  const formIsValid = new Validator(req.body, {
    role: 'required|in:admin,membre',}, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { changeMemberRoleValidator };