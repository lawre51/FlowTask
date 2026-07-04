const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

const updateProfileValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  // password et tokens de reset : jamais modifiables via cette route, pour personne
  delete req.body.password;
  delete req.body.resetPasswordToken;
  delete req.body.resetPasswordExpires;

  // role : seul un admin peut le modifier, et jamais sur son propre compte
  const isAdmin = req.user?.role === 'admin';
  const isEditingSelf = req.user?._id?.toString() === req.params.id;
  if (!isAdmin || isEditingSelf) {
    delete req.body.role;
  }

  const formIsValid = new Validator(req.body, {
    firstname: 'sometimes|string|minLength:2|maxLength:50',
    lastname: 'sometimes|string|minLength:2|maxLength:50',
    email: 'sometimes|email|maxLength:100',
    function: 'sometimes|string|maxLength:100',
    society: 'sometimes|string|maxLength:100',
    role: 'sometimes|in:admin,contributeur,manager',
  });

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = updateProfileValidator;