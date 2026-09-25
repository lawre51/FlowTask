// middleware/upload.middleware.js
const multer = require('multer');
const path = require('path');
const fs = require('fs'); // nécessaire pour créer le dossier de destination s'il n'existe pas

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
    // Écrit dans server/public/avatar. Express sert ce dossier via express.static → accessible sur le port 3000.
    // Multer n'écrit jamais dans un dossier absent : il faut le créer nous-mêmes.
    // recursive: true crée aussi les dossiers parents manquants et ne lève pas d'erreur si le dossier existe déjà
    const uploadDir = path.join(__dirname, '../../public/avatar');
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },

   filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (['image/jpeg', 'image/png'].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format non supporté. Uniquement JPG et PNG.'), false);
  }
};

const upload = multer({ storage, fileFilter });

module.exports = upload;