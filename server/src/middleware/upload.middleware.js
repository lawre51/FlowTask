// middleware/upload.middleware.js
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(
      __dirname,
      '../../../client/public/avatar'
    );
  //Dossier sur le server
  cb(null, path.join(__dirname, '../../../client/public/avatar'));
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