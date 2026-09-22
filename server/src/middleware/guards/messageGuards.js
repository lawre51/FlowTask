/* 
  Fonction loadMessage()
  1. vérifie que l'id est valid sinon err 400
  2. appelle findById 
  3. vérifie que le résultat n'est pas vide, sinon err 404
  Factorisé car réutilisé par les 3 guards.
*/

const mongoose = require('mongoose');
const Message = require('../../models/message.model');

async function loadMessage(messageId) {
  if (!mongoose.Types.ObjectId.isValid(messageId)) {
    const err = new Error('Identifiant de message invalide.');
    err.status = 400;
    throw err;
  }
  const message = await Message.findById(messageId);
  if (!message) {
    const err = new Error('Message introuvable.');
    err.status = 404;
    throw err;
  }
  return message;
}

/**
 * updateMessage, deleteMessage : autorisé uniquement pour l'auteur du message.
 */
exports.isMessageSender = async (req, res, next) => {
  try {
    const message = await loadMessage(req.params.messageId);
    const userId = req.user._id;

    if (message.sender.toString() !== userId.toString()) {
      const err = new Error('Seul l\'auteur du message peut effectuer cette action.');
      err.status = 403;
      throw err;
    }

    req.message = message;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * markMessageAsRead : autorisé uniquement pour un destinataire du message (pas l'auteur).
 */
exports.isMessageReceiver = async (req, res, next) => {
  try {
    const message = await loadMessage(req.params.messageId);
    const userId = req.user._id;

    const isReceiver = message.receivers.some(r => r.userId.toString() === userId.toString());
    if (!isReceiver) {
      const err = new Error('Vous n\'êtes pas destinataire de ce message.');
      err.status = 403;
      throw err;
    }

    req.message = message;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * getMessageThread : autorisé pour l'auteur OU un destinataire du message cliqué
 * (pas de vérif sur toute la discussion : si on a l'id du message, c'est qu'on l'a
 * forcément reçu ou envoyé).
 */
exports.isMessageParticipant = async (req, res, next) => {
  try {
    const message = await loadMessage(req.params.messageId);
    const userId = req.user._id;

    const isSender = message.sender.toString() === userId.toString();
    const isReceiver = message.receivers.some(r => r.userId.toString() === userId.toString());

    if (!isSender && !isReceiver) {
      const err = new Error('Vous n\'êtes pas autorisé à consulter cette discussion.');
      err.status = 403;
      throw err;
    }

    req.message = message;
    next();
  } catch (err) {
    next(err);
  }
};