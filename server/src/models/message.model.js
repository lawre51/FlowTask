const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    receivers: [{
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        isRead: {
            type: Boolean,
            default: false
        },
        readAt: {
            type: Date,
            default: null
        }
    }],
    content: {
        type: String,
        required: true,
        maxlength: 5000
    },
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    parentMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    // Toujours le premier message du fil (copié depuis le parent à la création).
    // Permet de retrouver toute la discussion en une seule requête même si
    // parentMessage forme une chaîne à plusieurs niveaux (fil imbriqué).
    rootMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    }
}, {
    timestamps: true
});

// Index pour getMyMessagesByProject (filtre project + tri par date)
//le filtre ET le tri utilisent le même index, MongoDB n'a pas besoin de trier en mémoire.
messageSchema.index({ project: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);