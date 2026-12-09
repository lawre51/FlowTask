/*
Note : sometimes
sometimes signifie « vérifie ce champ seulement s’il est présent dans la requête ». S’il est absent, il est ignoré 
et les règles suivantes ne sont pas vérifiées. S’il est présent, elles le sont, et un champ présent mais vide est refusé.
La différence avec required : si le champ est absent, required refuse la requête et sometimes l’accepte.

Depuis le formulaire, notes est obligatoire, donc il ne peut jamais partir vide : la règle 'sometimes'
n’est atteinte qu’en cas d’appel direct à l’API (Postman) ou de balises HTML (<b></b>), 2 cas où le champ peut-être absent.
Ces deux cas justifient quand même la règle côté serveur : le serveur ne doit pas supposer que la requête vient 
du formulaire, car n’importe qui peut lui envoyer une requête sans passer par Angular. 
Les contrôles du front servent au confort de l’utilisateur, ceux du serveur à la sécurité.
*/

const { Validator } = require('node-input-validator');
const sanitizeInput = require('../sanitizeHtml.validator');

// Messages d'erreur communs aux deux validators (création et modification)
const messages = {
  'name.required': 'errors.validators.nameRequired',
  'name.sometimes': 'errors.validators.nameRequired',   // nom envoyé mais vide
  'name.string': 'errors.validators.nameString',
  'name.minLength': 'errors.validators.nameTooShort',
  'name.maxLength': 'errors.validators.nameTooLong',
  'notes.sometimes': 'errors.validators.notesRequired', // notes envoyées mais vides ("") Attention différent de absent
  'notes.string': 'errors.validators.notesString',
  'notes.maxLength': 'errors.validators.notesTooLong',
};


const createProjectValidator = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeInput(req.body);
  }

  delete req.body.orgId; // orgId vient de req.params/route, jamais du body client

  const formIsValid = new Validator(req.body, {
    name: 'required|string|minLength:2|maxLength:100',
    notes: 'sometimes|string|maxLength:2000', //sometimes: voir note
  }, messages);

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
  }, messages);

  formIsValid.check().then((matched) => {
    if (!matched) {
      return res.status(422).json({ errors: formIsValid.errors });
    }
    next();
  });
};

module.exports = { createProjectValidator, updateProjectValidator };