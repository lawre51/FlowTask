/*
Plutôt que de corriger chaque endroit où une requête peut échouer (validateurs, contrôleurs, erreurs), 
un seul petit middleware surveille la fin de la requête : si elle se termine en erreur, il supprime le fichier 
que multer vient d'écrire.
*/

// server/src/middleware/cleanupAvatarOnError.js
const { deleteAvatarFile } = require('../services/avatarFile.service');

// À placer juste APRÈS upload.single('avatar').
// Si la requête se termine en erreur (statut 400 et plus), le fichier que multer vient d'écrire est supprimé.
// Cela couvre d'un coup les refus des validateurs (422), ceux du contrôleur (400, 404...) et les erreurs serveur.
const cleanupAvatarOnError = (req, res, next) => {
  console.log('CLEANUP exécuté, fichier reçu :', req.file ? req.file.filename : 'AUCUN');
  // 'finish' est émis quand la réponse a été envoyée : à ce moment, res.statusCode est connu.
  res.on('finish', () => {
    console.log('CLEANUP fin de requête, statut :', res.statusCode, '| fichier :', req.file ? req.file.filename : 'AUCUN');
    if (req.file && res.statusCode >= 400) {
      // deleteAvatarFile ignore l'avatar par défaut et ne lève jamais d'erreur
      deleteAvatarFile(`avatar/${req.file.filename}`);
    }
  });
  next();
};

module.exports = cleanupAvatarOnError;