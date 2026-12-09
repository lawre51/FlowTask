const { Validator } = require('node-input-validator');
const sanitizeInput = require('./sanitizeHtml.validator');

const messages = {
  'name.required': 'errors.validators.nameRequired',
  'name.string': 'errors.validators.nameString',
  'name.minLength': 'errors.validators.nameTooShort',
  'name.maxLength': 'errors.validators.nameTooLong',
  'email.required': 'errors.validators.emailRequired',
  'email.email': 'errors.validators.emailInvalid',
  'subject.required': 'errors.validators.subjectRequired',
  'message.required': 'errors.validators.contentRequired',
  'message.string': 'errors.validators.contentInvalid',
  'message.minLength': 'errors.validators.messageTooShort',
  'message.maxLength': 'errors.validators.messageTooLong',
};

const contactValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:100',
    email: 'required|email',
    subject: 'required',
    message: 'required|string|minLength:10|maxLength:3000',
  }, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = contactValidator;