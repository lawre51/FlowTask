const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const inviteValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.token;
  delete req.body.status;
  delete req.body.invitedBy;
  delete req.body.orgId;

  const formIsValid = new Validator(req.body, {
    email: 'required|email',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = inviteValidator;