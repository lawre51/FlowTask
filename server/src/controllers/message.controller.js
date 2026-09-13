const mongoose = require('mongoose');
const Message = require('../models/message.model');
const ProjectMember = require('../models/projectMember.model');

// ---------------------------------------------------------------------------
// Helpers internes
// ---------------------------------------------------------------------------

/**
 * Vérifie que tous les destinataires sont membres actifs du projet, dédoublonne,
 * et exclut l'expéditeur de sa propre liste de destinataires.
 */
async function validateReceivers(receiverIds, projectId, senderId) {
    if (!Array.isArray(receiverIds) || receiverIds.length === 0) {
        const err = new Error('Au moins un destinataire est requis.');
        err.status = 400;
        throw err;
    }

    //set: élimine les doublons.
    const uniqueIds = [...new Set(receiverIds.map(id => id.toString()))]
        .filter(id => id !== senderId.toString());

    if (uniqueIds.length === 0) {
        const err = new Error('Vous ne pouvez pas vous envoyer un message à vous-même.');
        err.status = 400;
        throw err;
    }

    //.some() = méthode de tableau qui renvoie true dès qu'au moins un élément vérifie la condition (s'arrête au premier trouvé).
    //ObjectId.isValid(id) = vérifie que la string a le bon format d'un ObjectId Mongo.
    if (uniqueIds.some(id => !mongoose.Types.ObjectId.isValid(id))) {
        const err = new Error('Identifiant de destinataire invalide.');
        err.status = 400;
        throw err;
    }

    const members = await ProjectMember.find({
        projectId,
        userId: { $in: uniqueIds },
        isRemoved: false
    }).select('userId');

    if (members.length !== uniqueIds.length) {
        const err = new Error('Un ou plusieurs destinataires ne sont pas membres de ce projet.');
        err.status = 400;
        throw err;
    }

    return uniqueIds;
}

// ---------------------------------------------------------------------------
// CREATE
// ---------------------------------------------------------------------------

/**
 * POST /projects/:id/messages
 * Guard isProjectMember : req.projectMembership déjà chargé.
 */
exports.createMessage = async (req, res) => {
    try {
        const projectId = req.params.id;
        const senderId = req.user._id;
        const { content, receivers } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ message: 'Le contenu du message est requis.' });
        }

        const validReceivers = await validateReceivers(receivers, projectId, senderId);

        const message = new Message({
            sender: senderId,
            receivers: validReceivers.map(userId => ({ userId })),
            content: content.trim(),
            project: projectId
        });

        await message.save();

        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email');

        return res.status(201).json(populatedMessage);

    } catch (error) {
        console.error('Erreur createMessage:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de l\'envoi du message.' });
    }
};

// ---------------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------------

/**
 * PUT /messages/:messageId
 * Guard isMessageSender : req.message déjà chargé, auteur déjà vérifié.
 * Whitelist stricte : sender, receivers, project ne sont JAMAIS acceptés depuis req.body.
 */
exports.updateMessage = async (req, res) => {
    try {
        const message = req.message;//fournit par le guard.
        const { content } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ message: 'Le contenu du message est requis.' });
        }

        message.content = content.trim();
        await message.save();

        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email');

        return res.status(200).json(populatedMessage);

    } catch (error) {
        console.error('Erreur updateMessage:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la modification du message.' });
    }
};

// ---------------------------------------------------------------------------
// DELETE
// ---------------------------------------------------------------------------

/**
 * DELETE /messages/:messageId
 * Guard isMessageSender : req.message déjà chargé.
 */
exports.deleteMessage = async (req, res) => {
    try {
        const message = req.message;
        await Message.deleteOne({ _id: message._id });
        return res.status(200).json({ message: 'Message supprimé avec succès.' });

    } catch (error) {
        console.error('Erreur deleteMessage:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la suppression du message.' });
    }

};
    

/**
 * GET /projects/:id/messages/mine
 * Messages où je suis expéditeur OU destinataire, du plus récent au plus ancien.
 * Guard isProjectMember : req.projectMembership déjà chargé.
 */
exports.getMyMessagesByProject = async (req, res) => {
    try {
        const projectId = req.params.id;
        const userId = req.user._id;

        const messages = await Message.find({
            project: projectId,
            $or: [{ sender: userId }, { 'receivers.userId': userId }]
        })
            .sort({ createdAt: -1 })
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email');

        return res.status(200).json(messages);

    } catch (error) {
        console.error('Erreur getMyMessagesByProject:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des messages.' });
    }
};

/**
 * PATCH /messages/:messageId/read
 * Marque le message comme lu par l'utilisateur connecté.
 * Guard isMessageReceiver : req.message déjà chargé, destinataire déjà vérifié.
 */
exports.markMessageAsRead = async (req, res) => {
    try {
        const message = req.message;
        const userId = req.user._id;

        const receiverEntry = message.receivers.find(r => r.userId.toString() === userId.toString());
        if (!receiverEntry.isRead) {
            receiverEntry.isRead = true;
            receiverEntry.readAt = new Date();
            await message.save();
        }

        return res.status(200).json(message);

    } catch (error) {
        console.error('Erreur markMessageAsRead:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors du marquage du message.' });
    }
};
