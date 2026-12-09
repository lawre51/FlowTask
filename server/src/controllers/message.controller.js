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
        const err = new Error('errors.controllers.message.receiversRequired');
        err.status = 400;
        throw err;
    }

    //set: élimine les doublons et le sender.
    const uniqueIds = [...new Set(receiverIds.map(id => id.toString()))]
        .filter(id => id !== senderId.toString());

    if (uniqueIds.length === 0) {
        const err = new Error('errors.controllers.message.cannotMessageSelf');
        err.status = 400;
        throw err;
    }

    //.some() = méthode de tableau qui renvoie true dès qu'au moins un élément vérifie la condition (s'arrête au premier trouvé).
    //ObjectId.isValid(id) = vérifie que la string a le bon format d'un ObjectId Mongo.
    if (uniqueIds.some(id => !mongoose.Types.ObjectId.isValid(id))) {
        const err = new Error('errors.controllers.message.invalidReceiverId');
        err.status = 400;
        throw err;
    }

    const members = await ProjectMember.find({
        projectId,
        userId: { $in: uniqueIds },
        isRemoved: false
    }).select('userId');

    if (members.length !== uniqueIds.length) {
        const err = new Error('errors.controllers.message.receiversNotMembers');
        err.status = 400;
        throw err;
    }

    return uniqueIds;
}

/**
 * Les destinataires sont fixés par le message racine. Appelée uniquement quand parentMessageId est fourni : 
 * vérifie que ce parent existe et appartient au MÊME projet, calcule rootMessage (celui du parent, ou le parent lui-même 
 * s'il est déjà la racine), puis va chercher les sender/receivers de la RACINE pour en déduire les destinataires 
 * de cette réponse (tout le monde sauf l'auteur de la réponse).
 */
async function resolveReplyContext(parentMessageId, projectId, senderId) {
    if (!mongoose.Types.ObjectId.isValid(parentMessageId)) {
        const err = new Error('errors.controllers.message.invalidParentId');
        err.status = 400;
        throw err;
    }

    const parent = await Message.findById(parentMessageId).select('project rootMessage sender receivers');
    if (!parent) {
        const err = new Error('errors.controllers.message.parentNotFound');
        err.status = 404;
        throw err;
    }
    if (parent.project.toString() !== projectId.toString()) {
        const err = new Error('errors.controllers.message.parentWrongProject');
        err.status = 400;
        throw err;
    }

    const rootMessage = parent.rootMessage || parent._id;

    // Le parent est déjà la racine (rootMessage null) : on a déjà son sender/receivers.
    // Sinon (le parent est lui-même une réponse), il faut aller chercher la racine.
    const root = parent.rootMessage
        ? await Message.findById(rootMessage).select('sender receivers')
        : parent;

    const participantIds = new Set([
        root.sender.toString(),
        ...root.receivers.map(r => r.userId.toString())
    ]);
    participantIds.delete(senderId.toString());

    return {
        parentMessage: parent._id,
        rootMessage,
        receivers: Array.from(participantIds)
    };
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
            return res.status(400).json({ message: 'errors.controllers.message.contentRequired' });
        }

        //une réponse hérite tout du fil (destinataires, racine); un nouveau message garde le choix manuel des destinataires 
        // fait dans le formulaire.
        const { parentMessage: resolvedParent, rootMessage, receivers: resolvedReceivers } = parentMessage
            ? await resolveReplyContext(parentMessage, projectId, senderId)
            : { parentMessage: null, rootMessage: null, receivers: await validateReceivers(receivers, projectId, senderId) };

        const message = new Message({
            sender: senderId,
            receivers: resolvedReceivers.map(userId => ({ userId })),
            content: content.trim(),
            project: projectId,
            parentMessage: resolvedParent,
            rootMessage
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
            //error.message = les erreurs jetées par throw err ci-avant et placé dans l'objet error de JS
            //Donc ici, on envoie une clé, car message= clé (ex:errors.controllers.message.parentWrongProject)
            //le front traitera cela dans err.message.message
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'errors.controllers.message.invalidData' });
        }
        return res.status(500).json({ message: 'errors.server.internal' });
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
        return res.status(500).json({ message: 'errors.server.internal' });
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
        return res.status(500).json({ message: 'errors.server.internal' });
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
            'receivers.userId': userId
        })
            .sort({ createdAt: -1 })
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name');

        return res.status(200).json(messages);

    } catch (error) {
        console.error('Erreur getReceivedMessages:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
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
        return res.status(500).json({ message: 'errors.server.internal' });
    }
};

//Charge les messages racines et ses réponses.
/*S'exécute quand l'utilisateur clique sur un message (reçu ou envoyé) pour afficher la discussion 
complète avec toutes ses réponses chronologiques.*/
exports.getMessageThread = async (req, res) => {
    try {
        const { messageId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({ message: 'errors.controllers.message.invalidMessageId' });
        }

        const clicked = await Message.findById(messageId).select('rootMessage');
        if (!clicked) {
            return res.status(404).json({ message: 'errors.controllers.message.notFound' });
        }

        const rootId = clicked.rootMessage || clicked._id;

        const messages = await Message.find({
            $or: [{ _id: rootId }, { rootMessage: rootId }]
        })
            .populate('sender', 'firstname lastname email')
            .populate('receivers.userId', 'firstname lastname email')
            .populate('project', 'name')
            .sort({ createdAt: 1 });

        const parent = messages.find(m => m._id.toString() === rootId.toString());
        const replies = messages.filter(m => m._id.toString() !== rootId.toString());

        return res.status(200).json({ parent, replies });

    } catch (error) {
        console.error('Erreur getMessageThread:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
    }
};


