// middleware/upload.middleware.js
const multer = require('multer');
const fs = require('fs'); // nécessaire pour créer le dossier de destination s'il n'existe pas
const { AVATAR_DIR } = require('../services/avatarFile.service');
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Écrit dans server/public/avatar. Express sert ce dossier via express.static → accessible sur le port 3000.
    // Multer n'écrit jamais dans un dossier absent : il faut le créer nous-mêmes.
    // recursive: true crée aussi les dossiers parents manquants et ne lève pas d'erreur si le dossier existe déjà

    //const uploadDir = path.join(__dirname, '../public/avatar');
    const uploadDir = AVATAR_DIR;
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    // fileFilter ne laisse passer que ces deux types, donc ext est toujours défini
    const ext = EXTENSIONS[file.mimetype];
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (['image/jpeg', 'image/png'].includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Format non supporté. Uniquement JPG et PNG.');
    error.status = 400; // permet au gestionnaire d'erreurs dans index.js de renvoyer un 400 avec ce message
    cb(error, false);
  }
};

// 2 Mo maximum et un seul fichier par requête
const upload = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

module.exports = upload;