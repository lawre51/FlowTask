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

    //set: élimine les doublons et le sender.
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
        const { content, receivers, parentMessage } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ message: 'Le contenu du message est requis.' });
        }

        

        const validReceivers = await validateReceivers(receivers, projectId, senderId);

        const message = new Message({
            sender: senderId,
            receivers: validReceivers.map(userId => ({ userId })),
            content: content.trim(),
            project: projectId,
            parentMessage: parentMessage || null
        });

        await message.save();

        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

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
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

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

        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

        return res.status(200).json(populatedMessage);

    } catch (error) {
        console.error('Erreur markMessageAsRead:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors du marquage du message.' });
    }

};

// ---------------------------------------------------------------------------
// Obtenir tous les messages reçus tout projets confondus
// ---------------------------------------------------------------------------

/**
 * GET /messages/received
 * Alimente la liste globale et les badges par projet (ne liste que les messages racine pour éviter les doublons).
 */
exports.getReceivedMessages = async (req, res) => {
    try {
        const userId = req.user._id;

        const messages = await Message.find({
            'receivers.userId': userId,
            parentMessage: null
        })
            .sort({ createdAt: -1 })
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

        return res.status(200).json(messages);

    } catch (error) {
        console.error('Erreur getReceivedMessages:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des messages reçus.' });
    }
};

// ---------------------------------------------------------------------------
// Obtenir tous les messages envoyés tout projets confondus
// ---------------------------------------------------------------------------

/**
 * GET /messages/sent
 */
exports.getSentMessages = async (req, res) => {
    try {
        const userId = req.user._id;

        const messages = await Message.find({
            sender: userId
        })
            .sort({ createdAt: -1 })
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

        return res.status(200).json(messages);

    } catch (error) {
        console.error('Erreur getSentMessages:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des messages envoyés.' });
    }
};

//Charge les messages racines et ses réponses.
/*S'exécute quand l'utilisateur clique sur un message (reçu ou envoyé) pour afficher la discussion 
complète avec toutes ses réponses chronologiques.*/
exports.getMessageThread = async (req, res) => {
    try {
        const { messageId } = req.params;

        // Récupération du message initial
        const parent = await Message.findById(messageId)
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

        if (!parent) {
            return res.status(404).json({ message: 'Message introuvable.' });
        }

        // Récupération de toutes les réponses liées à ce message
        const replies = await Message.find({ parentMessage: messageId })
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name')
            .sort({ createdAt: 1 });

        return res.status(200).json({ parent, replies });

    } catch (error) {
        console.error('Erreur getMessageThread:', error);
        return res.status(500).json({ message: 'Erreur serveur lors du chargement de la discussion.' });
    }
};


