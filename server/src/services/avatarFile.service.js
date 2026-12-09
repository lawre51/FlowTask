// server/src/services/avatarFile.service.js
const path = require('path');
const fs = require('fs/promises');

// Dossier physique des avatars : server/src/public/avatar (servi par express.static)
const AVATAR_DIR = path.join(__dirname, '../public/avatar');

// Avatar attribué par défaut à chaque nouveau compte : ne doit JAMAIS être supprimé
const DEFAULT_AVATAR_FILENAME = 'default-avatar.jpg';

// Supprime le fichier d'un avatar à partir du chemin stocké en base (ex : "avatar/avatar-123-456.jpg")
const deleteAvatarFile = async (avatarPath) => {
  if (!avatarPath) return;

  // basename : ne garde que le nom du fichier, ce qui empêche de sortir du dossier (ex : "../../.env")
  const filename = path.basename(avatarPath);
  if (filename === DEFAULT_AVATAR_FILENAME) return;

  try {
    await fs.unlink(path.join(AVATAR_DIR, filename));
  } catch (err) {
    // Fichier déjà absent : rien à faire. Autre erreur : on la trace sans faire échouer la requête.
    if (err.code !== 'ENOENT') {
      console.error('Suppression avatar impossible :', err.message);
    }
  }
};

module.exports = { AVATAR_DIR, deleteAvatarFile };