const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');;


const registerValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.role;
  delete req.body.resetPasswordToken;
  delete req.body.resetPasswordExpires;

  const formIsValid = new Validator(req.body, {
    firstname: 'required|string|minLength:2|maxLength:50',
    lastname: 'required|string|minLength:2|maxLength:50',
    function: 'required|string|maxLength:100',
    society: 'required|string|maxLength:100',
    email: 'required|email',
    password: 'required|string|minLength:8',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = registerValidator;