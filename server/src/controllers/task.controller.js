// controllers/taskController.js
const mongoose = require('mongoose');
const Task = require('../models/Task');
const ProjectMember = require('../models/ProjectMember');

// ---------------------------------------------------------------------------
// Helpers internes (non exportés)
// ---------------------------------------------------------------------------

/**

Récupère le ProjectMember de l'utilisateur pour un projet donné.
Retourne null si l'utilisateur n'est pas membre du projet.
*/
async function getProjectMember(userId, projectId) {
    return ProjectMember.findOne({ user: userId, project: projectId });
}

/**

Vérifie que l'utilisateur est bien membre du projet, peu importe le rôle.
Lève une erreur 403 sinon.
*/
async function requireProjectMember(userId, projectId) {
    const member = await getProjectMember(userId, projectId);
    if (!member) {
        const err = new Error('Vous n\'êtes pas membre de ce projet.');
        err.status = 403;
        throw err;
    }
    return member;
}

/**

Calcule le nouvel order d'une tâche selon la formule de fractional indexing
(moyenne des voisins). Gère les cas de bord : colonne vide, insertion en tête,
insertion en fin.
@param {String} projectId
@param {String} status - colonne cible
@param {String|null} prevTaskId - id de la tâche précédente dans la colonne cible (ou null si tête)
@param {String|null} nextTaskId - id de la tâche suivante dans la colonne cible (ou null si fin)
@param {String|null} excludeTaskId - id de la tâche déplacée, à exclure des recherches de voisins
*/
async function computeOrder(projectId, status, prevTaskId, nextTaskId, excludeTaskId = null) {
    const GAP = 1000; // écart par défaut si aucun voisin n'existe

    let prevOrder = null;
    let nextOrder = null;

    if (prevTaskId) {
        const prevTask = await Task.findOne({
            _id: prevTaskId,
            project: projectId,
            status
        }).select('order');
        if (!prevTask) {
            const err = new Error('Tâche précédente introuvable dans cette colonne.');
            err.status = 400;
            throw err;
        }
        prevOrder = prevTask.order;
    }

    if (nextTaskId) {
        const nextTask = await Task.findOne({
            _id: nextTaskId,
            project: projectId,
            status
        }).select('order');
        if (!nextTask) {
            const err = new Error('Tâche suivante introuvable dans cette colonne.');
            err.status = 400;
            throw err;
        }
        nextOrder = nextTask.order;
    }

    /******************************************************************************************************* */
    // Colonne vide ou aucun voisin précisé : première tâche de la colonne
    if (prevOrder === null && nextOrder === null) {
        const lastTask = await Task.findOne({
            project: projectId,
            status,
            _id: { $ne: excludeTaskId }
        }).sort({ order: -1 }).select('order');

        return lastTask ? lastTask.order + GAP : GAP;

    }

    // Insertion en tête de colonne (pas de précédent)
    if (prevOrder === null) {
        return nextOrder / 2;
    }

    // Insertion en fin de colonne (pas de suivant)
    if (nextOrder === null) {
        return prevOrder + GAP;
    }

    // Insertion entre deux voisins : moyenne
    return (prevOrder + nextOrder) / 2;
}

/**

Valide que dueAt est bien postérieur à startAt.
Fait ici (controller) et non en validator Mongoose, car un validator
comparant deux champs n'est pas fiable sur un update partiel
(this ne référence pas le document complet avec findByIdAndUpdate).
*/
function validateDates(startAt, dueAt) {
    const start = new Date(startAt);
    const due = new Date(dueAt);

    if (isNaN(start.getTime()) || isNaN(due.getTime())) {
        const err = new Error('startAt ou dueAt invalide.');
        err.status = 400;
        throw err;
    }

    if (due <= start) {
        const err = new Error('dueAt doit être postérieur à startAt.');
        err.status = 400;
        throw err;
    }
}

/**

Vérifie qu'un user assigné est bien membre du projet (a un ProjectMember valide).
Retourne le ProjectMember correspondant.
*/
async function validateAssignedUser(userId, projectId) {
    const member = await ProjectMember.findOne({ user: userId, project: projectId });
    if (!member) {
        const err = new Error('L\'utilisateur assigné n\'est pas membre de ce projet.');
        err.status = 400;
        throw err;
    }
    return member;
}

/************************************************************************************************ */
/**

Vérifie que toutes les dépendances existent, appartiennent au même projet,
et qu'aucune ne référence la tâche elle-même.
*/
async function validateDependencies(dependencyIds, projectId, selfTaskId = null) {
    if (!dependencyIds || dependencyIds.length === 0) return [];

    // Dédoublonnage
    const uniqueIds = [...new Set(dependencyIds.map(id => id.toString()))];

    // Auto-référence interdite
    if (selfTaskId && uniqueIds.includes(selfTaskId.toString())) {
        const err = new Error('Une tâche ne peut pas dépendre d\'elle-même.');
        err.status = 400;
        throw err;
    }

    const foundTasks = await Task.find({
        _id: { $in: uniqueIds },
        project: projectId
    }).select('_id');

    if (foundTasks.length !== uniqueIds.length) {
        const err = new Error('Une ou plusieurs dépendances sont invalides ou n\'appartiennent pas à ce projet.');
        err.status = 400;
        throw err;
    }

    return uniqueIds;
}

// ---------------------------------------------------------------------------
// CREATE
// ---------------------------------------------------------------------------

/**

POST /api/projects/:projectId/tasks
Crée une tâche dans un projet.
Règles :
Contributeur : createdBy = userConnecté, assigned forcé à userConnecté
(toute valeur d'assigned envoyée dans le payload est ignorée)
Manager : createdBy = userConnecté, assigned = lui-même ou n'importe
quel membre du projet
Dans tous les cas, assigned doit être un ProjectMember valide du projet
*/
exports.createTask = async (req, res) => {
    try {
        const { projectId } = req.params;
        const userId = req.user._id;
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'Identifiant de projet invalide.' });
        }
        const requesterMember = await requireProjectMember(userId, projectId);
        const {
            name,
            type,
            priority,
            status,
            startAt,
            dueAt,
            duration,
            notes,
            dependencies
        } = req.body;
        let { assigned } = req.body; // Un contributeur ne peut créer que pour lui-même : toute valeur
        // d'assigned envoyée par un contributeur est écrasée.
        if (requesterMember.role === 'contributeur') {
            assigned = userId;
        } else if (requesterMember.role === 'manager') {
            // Le manager peut assigner à lui-même ou à un autre membre du projet.
            // Si aucune valeur n'est fournie, on assigne au manager lui-même.
            if (!assigned) {
                assigned = userId;
            }
        } else {
            // Rôle inattendu sur ce projet (ex: 'membre' seul, sans droits de création)
            return res.status(403).json({ message: 'Votre rôle ne permet pas de créer de tâche.' });
        } if (!mongoose.Types.ObjectId.isValid(assigned)) {
            return res.status(400).json({ message: 'Utilisateur assigné invalide.' });
        } // Vérifie que l'assigné est bien membre du projet
        await validateAssignedUser(assigned, projectId); // Validation des dates
        validateDates(startAt, dueAt); 
        // Validation des dépendances (aucune auto-référence possible à la création, puisque l'id de la tâche n'existe pas encore)
        const validDependencies = await validateDependencies(dependencies, projectId); 
        // Calcul de l'order : nouvelle tâche placée en fin de colonne par défaut
        const order = await computeOrder(projectId, status, null, null, null); 
        const task = new Task({
            name,
            type,
            priority,
            status,
            assigned,
            project: projectId,
            order,
            createdBy: userId,
            startAt,
            dueAt,
            duration,
            notes,
            dependencies: validDependencies
        }); 
        await task.save(); 
        const populatedTask = await Task.findById(task._id)
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email'); 
        return res.status(201).json(populatedTask);

    } catch (error) {
        console.error('Erreur createTask:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la création de la tâche.' });
    }
};

// ---------------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------------

/**

PUT /api/tasks/:taskId
Modifie une tâche.
Règles :
Autorisé si userConnecté === task.assigned OU userConnecté === task.createdBy
Whitelist stricte des champs modifiables : createdBy, project, approvedBy,
approvedAt ne sont JAMAIS acceptés depuis req.body
Si status change vers un statut différent : recalcul de l'order via
prevTaskId/nextTaskId fournis par le front (déplacement Kanban)
Si status passe à 'completed' : completedAt = Date.now() automatiquement
Si status quitte 'completed' : completedAt remis à null
Réassignation (assigned) : réservée aux managers du projet
*/
exports.updateTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user._id;
        if (!mongoose.Types.ObjectId.isValid(taskId)) {
            return res.status(400).json({ message: 'Identifiant de tâche invalide.' });
        } const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ message: 'Tâche introuvable.' });
        } const isAssigned = task.assigned.toString() === userId.toString();
        const isCreator = task.createdBy.toString() === userId.toString(); if (!isAssigned && !isCreator) {
            return res.status(403).json({ message: 'Vous n\'êtes pas autorisé à modifier cette tâche.' });
        } const requesterMember = await getProjectMember(userId, task.project);
        if (!requesterMember) {
            return res.status(403).json({ message: 'Vous n`\'êtes plus membre de ce projet.' });
        } // Whitelist explicite : on ne prend QUE ces champs depuis req.body.
        // createdBy, project, approvedBy, approvedAt sont volontairement exclus.
        const {
            name,
            type,
            priority,
            status,
            assigned,
            startAt,
            dueAt,
            duration,
            progress,
            notes,
            dependencies,
            prevTaskId,
            nextTaskId
        } = req.body; const updateData = {}; if (name !== undefined) updateData.name = name;
        if (type !== undefined) updateData.type = type;
        if (priority !== undefined) updateData.priority = priority;
        if (duration !== undefined) updateData.duration = duration;
        if (notes !== undefined) updateData.notes = notes;
        if (progress !== undefined) updateData.progress = progress; // Réassignation : réservée au manager du projet
        if (assigned !== undefined && assigned.toString() !== task.assigned.toString()) {
            if (requesterMember.role !== 'manager') {
                return res.status(403).json({ message: 'Seul un manager peut réassigner une tâche.' });
            }
            if (!mongoose.Types.ObjectId.isValid(assigned)) {
                return res.status(400).json({ message: 'Utilisateur assigné invalide.' });
            }
            await validateAssignedUser(assigned, task.project);
            updateData.assigned = assigned;
        } // Dates : si l'une des deux change, on revalide la paire complète
        const nextStartAt = startAt !== undefined ? startAt : task.startAt;
        const nextDueAt = dueAt !== undefined ? dueAt : task.dueAt;
        if (startAt !== undefined || dueAt !== undefined) {
            validateDates(nextStartAt, nextDueAt);
            updateData.startAt = nextStartAt;
            updateData.dueAt = nextDueAt;
        } // Dépendances
        if (dependencies !== undefined) {
            updateData.dependencies = await validateDependencies(dependencies, task.project, task._id);
        } // Changement de statut : recalcul de l'order + gestion de completedAt
        if (status !== undefined && status !== task.status) {
            updateData.status = status;
            updateData.order = await computeOrder(
                task.project,
                status,
                prevTaskId || null,
                nextTaskId || null,
                task._id
            ); if (status === 'completed') {
                updateData.completedAt = new Date();
            } else if (task.status === 'completed') {
                // La tâche quitte le statut 'completed' : on réinitialise
                updateData.completedAt = null;
            }
        } else if (
            status === task.status &&
            (prevTaskId !== undefined || nextTaskId !== undefined)
        ) {
            // Réordonnancement au sein de la même colonne (drag & drop sans
            // changement de statut)
            updateData.order = await computeOrder(
                task.project,
                task.status,
                prevTaskId || null,
                nextTaskId || null,
                task._id
            );
        } const updatedTask = await Task.findByIdAndUpdate(
            taskId,
            { $set: updateData },
            { new: true, runValidators: true }
        )
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email'); return res.status(200).json(updatedTask);

    } catch (error) {
        console.error('Erreur updateTask:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la modification de la tâche.' });
    }
};

// ---------------------------------------------------------------------------
// APPROVE (action dédiée, séparée de updateTask)
// ---------------------------------------------------------------------------

/**

PATCH /api/tasks/:taskId/approve
Approuve une tâche.
Règles :
Autorisé si userConnecté a role: 'manager' dans le ProjectMember du projet
Aucune restriction supplémentaire (même sur sa propre tâche)
Écrit approvedBy = userConnecté, approvedAt = Date.now()
*/
exports.approveTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const userId = req.user._id;
        if (!mongoose.Types.ObjectId.isValid(taskId)) {
            return res.status(400).json({ message: 'Identifiant de tâche invalide.' });
        } const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ message: 'Tâche introuvable.' });
        } const requesterMember = await getProjectMember(userId, task.project);
        if (!requesterMember || requesterMember.role !== 'manager') {
            return res.status(403).json({ message: 'Seul un manager du projet peut approuver une tâche.' });
        } task.approvedBy = userId;
        task.approvedAt = new Date();
        await task.save(); const populatedTask = await Task.findById(task._id)
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email'); return res.status(200).json(populatedTask);

    } catch (error) {
        console.error('Erreur approveTask:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de l\'approbation de la tâche.' });
    }
};

// ---------------------------------------------------------------------------
// DELETE
// ---------------------------------------------------------------------------

/**

DELETE /api/tasks/:taskId
Supprime une tâche.
Règles :
Autorisé si userConnecté === task.assigned OU userConnecté === task.createdBy
Nettoyage des références orphelines dans les tâches qui dépendaient
de celle-ci (updateMany + $pull), dans une transaction pour garantir
la cohérence.
*/
exports.deleteTask = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        const { taskId } = req.params;
        const userId = req.user._id;
        if (!mongoose.Types.ObjectId.isValid(taskId)) {
            return res.status(400).json({ message: 'Identifiant de tâche invalide.' });
        }

        const task = await Task.findById(taskId);
        if (!task) {
            return res.status(404).json({ message: 'Tâche introuvable.' });
        }

        const isAssigned = task.assigned.toString() === userId.toString();
        const isCreator = task.createdBy.toString() === userId.toString();

        if (!isAssigned && !isCreator) {
            return res.status(403).json({ message: 'Vous n\'êtes pas autorisé à supprimer cette tâche.' });
        }

        await session.withTransaction(async () => {
            // Nettoyage des références orphelines : toute tâche du même projet
            // qui dépendait de celle-ci perd cette dépendance.
            await Task.updateMany(
                { project: task.project, dependencies: task._id },
                { $pull: { dependencies: task._id } },
                { session }
            );

            await Task.deleteOne({ _id: task._id }, { session });
        });

        return res.status(200).json({ message: 'Tâche supprimée avec succès.' });

    } catch (error) {
        console.error('Erreur deleteTask:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la suppression de la tâche.' });
    } finally {
        session.endSession();
    }
};

// ---------------------------------------------------------------------------
// READ - Listing par colonne (Kanban)
// ---------------------------------------------------------------------------

/**

GET /api/projects/:projectId/tasks
Affiche la liste des tâches d'un projet, triées par status puis order
(usage Kanban : le front regroupe ensuite par colonne côté Angular).
Query params optionnels :
status : filtre sur une colonne précise
*/
exports.getTasksByProject = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { status } = req.query;
        const userId = req.user._id;
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'Identifiant de projet invalide.' });
        } // Seul un membre du projet peut consulter ses tâches
        await requireProjectMember(userId, projectId); const filter = { project: projectId };
        if (status) {
            filter.status = status;
        } const tasks = await Task.find(filter)
            .sort({ status: 1, order: 1 })
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email'); return res.status(200).json(tasks);

    } catch (error) {
        console.error('Erreur getTasksByProject:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des tâches.' });
    }
};

// ---------------------------------------------------------------------------
// READ - Tâches d'un projet ET d'un user précis
// ---------------------------------------------------------------------------

/**

GET /api/projects/:projectId/tasks/user/:targetUserId
Affiche toutes les tâches d'un projet donné assignées à un user donné.
Utilise l'index composé { project: 1, assigned: 1 }.
*/
exports.getTasksByProjectAndUser = async (req, res) => {
    try {
        const { projectId, targetUserId } = req.params;
        const userId = req.user._id; if (!mongoose.Types.ObjectId.isValid(projectId) || !mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({ message: 'Identifiant invalide.' });
        } // Seul un membre du projet peut consulter les tâches (y compris les siennes)
        await requireProjectMember(userId, projectId); const tasks = await Task.find({ project: projectId, assigned: targetUserId })
            .sort({ status: 1, order: 1 })
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email'); return res.status(200).json(tasks);

    } catch (error) {
        console.error('Erreur getTasksByProjectAndUser:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des tâches.' });
    }
};

// ---------------------------------------------------------------------------
// READ - Toutes les tâches d'un user, tous projets confondus
// ---------------------------------------------------------------------------

/**

GET /api/tasks/my-tasks
Affiche toutes les tâches assignées à l'utilisateur connecté,
tous projets confondus.
Utilise l'index { assigned: 1 }.
*/
exports.getTasksByUser = async (req, res) => {
    try {
        const userId = req.user._id; const tasks = await Task.find({ assigned: userId })
            .sort({ project: 1, status: 1, order: 1 })
            .populate('project', 'name')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email'); return res.status(200).json(tasks);

    } catch (error) {
        console.error('Erreur getTasksByUser:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération de vos tâches.' });
    }
};