// controllers/taskController.js
const mongoose = require('mongoose');
const Task = require('../models/task.model');
const ProjectMember = require('../models/projectMember.model');

// ---------------------------------------------------------------------------
// Helpers internes (non exportés)
// ---------------------------------------------------------------------------

/**
Récupère le ProjectMember de l'utilisateur pour un projet donné.
Retourne null si l'utilisateur n'est pas membre du projet.
*/
//async function getProjectMember(userId, projectId) {
    //return ProjectMember.findOne({ userId: userId, projectId: projectId });
//}

/**

Vérifie que l'utilisateur est bien membre du projet, peu importe le rôle.
Lève une erreur 403 sinon.
*/
//async function requireProjectMember(userId, projectId) {
    //const member = await getProjectMember(userId, projectId);
    //if (!member) {
        //const err = new Error('Vous n\'êtes pas membre de ce projet.');
       // err.status = 403;
       // throw err;
    //}
    //return member;
//}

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

    /* 
    Bloc appelé par createTask ou updateTask (drag & drop): si colonne vide ou aucun voisin,tâche fin de la colonne (order = GAP) 
    Bloc appelé par createTask : si voisin, on récupère le dernier order existant pour placer la nouvelle tâche après.
    Bloc appelé par updateTask (drag & drop) : si les voisins sont préciser, on calcule le placement .
    */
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
    //console.log('validateAssignedUser : userId =', userId, 'projectId =', projectId);
    const member = await ProjectMember.findOne({ userId: userId, projectId: projectId });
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
    // 1. dependencyIds.map(id => id.toString()):array de strings (avec doublons possibles)
    // 2. new Set() = mêmes valeurs, doublons éliminés (évite de fausser la comparaison de longueur) 
    // Set n'est pas un array ({...,...,...}), donc on le convertit en array avec spread operator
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
        const  projectId  = req.params.id;
        const userId = req.user._id;
        const requesterMember = req.projectMembership;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'Identifiant de projet invalide.' });
        }
        //const requesterMember = await requireProjectMember(userId, projectId);
        const {
            name,
            type,
            priority,
            startAt,
            dueAt,
            duration,
            notes,
            dependencies
        } = req.body;

        // Toute tâche est créée dans la colonne 'to do' : le status n'est
        // jamais accepté depuis req.body, il ne change que via moveTask.
        const status = 'to do';

        //console.log('createTask :', projectId, userId, name, type, priority, startAt, dueAt, duration, notes, dependencies);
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
        }

        if (!mongoose.Types.ObjectId.isValid(assigned)) {
            return res.status(400).json({ message: 'Utilisateur assigné invalide.' });
        } 
        //console.log('createTask : assigned =', assigned, 'projectId =', projectId);
        // Vérifie que l'assigné est bien membre du projet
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
// UPDATE (attributs uniquement, hors déplacement Kanban)
// ---------------------------------------------------------------------------

/**
 * PUT /api/tasks/:taskId
 * Modifie les attributs d'une tâche (hors déplacement Kanban).
 * Guard isTaskParticipant : req.task et req.projectMembership déjà chargés.
 *
 * Whitelist stricte : createdBy, project, approvedBy, approvedAt, status,
 * order ne sont JAMAIS acceptés depuis req.body.
 * Réassignation (assigned) : réservée aux managers du projet.
 */
exports.updateTask = async (req, res) => {
    try {
        const task = req.task;
        const requesterMember = req.projectMembership;//user connecté, membre du projet (manager ou contributeur)

        const {
            name,
            type,
            priority,
            assigned,
            startAt,
            dueAt,
            duration,
            progress,
            notes,
            dependencies
        } = req.body;

        const updateData = {};

        if (name !== undefined) updateData.name = name;
        if (type !== undefined) updateData.type = type;
        if (priority !== undefined) updateData.priority = priority;
        if (duration !== undefined) updateData.duration = duration;
        if (notes !== undefined) updateData.notes = notes;
        if (progress !== undefined) updateData.progress = progress;

        if (assigned !== undefined && assigned.toString() !== task.assigned.toString()) {
            if (requesterMember.role !== 'manager') {
                return res.status(403).json({ message: 'Seul un manager peut réassigner une tâche.' });
            }
            if (!mongoose.Types.ObjectId.isValid(assigned)) {
                return res.status(400).json({ message: 'Utilisateur assigné invalide.' });
            }
            await validateAssignedUser(assigned, task.project);//Renvoie une erreur 400 si l'assigné n'est pas membre du projet
            updateData.assigned = assigned;
        }

        const nextStartAt = startAt !== undefined ? startAt : task.startAt;
        const nextDueAt = dueAt !== undefined ? dueAt : task.dueAt;
        if (startAt !== undefined || dueAt !== undefined) {
            validateDates(nextStartAt, nextDueAt);
            updateData.startAt = nextStartAt;
            updateData.dueAt = nextDueAt;
        }

        if (dependencies !== undefined) {
            updateData.dependencies = await validateDependencies(dependencies, task.project, task._id);
        }

        const updatedTask = await Task.findByIdAndUpdate(
            task._id,
            { $set: updateData },
            { new: true, runValidators: true }
        )
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email');

        return res.status(200).json(updatedTask);

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        console.error('Erreur updateTask:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la modification de la tâche.' });
    }
};

// ---------------------------------------------------------------------------
// MOVE (déplacement Kanban : changement de colonne et/ou de position)
// ---------------------------------------------------------------------------

/**
 * PATCH /api/tasks/:taskId/move
 * Déplace une tâche dans le Kanban.
 * Guard isTaskAssignee : req.task déjà chargé.
 *
 * status : colonne cible (identique à l'actuelle pour un simple
 * réordonnancement au sein de la même colonne)
 * prevTaskId / nextTaskId : voisins cibles, transmis par le front
 * completedAt géré automatiquement selon la transition de status
 */
exports.moveTask = async (req, res) => {
    try {
        const task = req.task;
        const { status, prevTaskId, nextTaskId } = req.body;

        if (!status) {
            return res.status(400).json({ message: 'Le status cible est requis.' });
        }

        const updateData = {
            status,
            order: await computeOrder(
                task.project,
                status,
                prevTaskId || null,
                nextTaskId || null,
                task._id
            )
        };

        if (status === 'completed' && task.status !== 'completed') {
            updateData.completedAt = new Date();
        } else if (status !== 'completed' && task.status === 'completed') {
            updateData.completedAt = null;
        }

        const updatedTask = await Task.findByIdAndUpdate(
            task._id,
            { $set: updateData },
            { new: true, runValidators: true }
        )
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email');

        return res.status(200).json(updatedTask);

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        console.error('Erreur moveTask:', error);
        return res.status(500).json({ message: 'Erreur serveur lors du déplacement de la tâche.' });
    }
};


// ---------------------------------------------------------------------------
// APPROVE (action dédiée, séparée de updateTask)
// ---------------------------------------------------------------------------

/**
 * PATCH /api/tasks/:taskId/approve
 * Seul un manager du projet approuve une tâche.
 * Guard isTaskProjectManager : req.task déjà chargé, rôle manager déjà vérifié.
 *
 * Écrit approvedBy = userConnecté, approvedAt = Date.now()
 */
exports.approveTask = async (req, res) => {
    try {
        const task = req.task;
        const userId = req.user._id;

        task.approvedBy = userId;
        task.approvedAt = new Date();
        await task.save();

        const populatedTask = await Task.findById(task._id)
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email');

        return res.status(200).json(populatedTask);

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        console.error('Erreur approveTask:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de l\'approbation de la tâche.' });
    }
};

// ---------------------------------------------------------------------------
// DELETE
// ---------------------------------------------------------------------------

/**
 * DELETE /api/tasks/:taskId
 * Supprime une tâche.
 * Guard isTaskParticipant : req.task déjà chargé.
 *
 * Nettoyage des références orphelines dans les tâches qui dépendaient de celle-ci (updateMany + $pull), dans une transaction 
 * pour garantir la cohérence.
 */
exports.deleteTask = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        const task = req.task;

        await session.withTransaction(async () => {
            await Task.updateMany(
                { project: task.project, dependencies: task._id },
                { $pull: { dependencies: task._id } },
                { session }
            );

            await Task.deleteOne({ _id: task._id }, { session });
        });

        return res.status(200).json({ message: 'Tâche supprimée avec succès.' });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        console.error('Erreur deleteTask:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la suppression de la tâche.' });
    } finally {
        session.endSession();
    }
};


// ---------------------------------------------------------------------------
// READ - Tâches propres d'un membre ou manager sur un projet (assignées ou créées par lui)
// ---------------------------------------------------------------------------

/**
 * GET /api/projects/:projectId/tasks/mine
 * Affiche les tâches assignées à l'utilisateur connecté sur un projet donné 
 * (manager ou contributeur pour lui-même ou assigné au collabaorateur.)
 * (vue Kanban personnelle — uniquement les tâches qu'il peut lui-même déplacer via moveTask).
 * Les tâches créées par l'utilisateur pour un tiers relèvent de getTasksByProjectAndByAssigne, pas de cette vue.
 */
exports.getTasksByProjectAndUser = async (req, res) => {
    try {
        const  projectId  = req.params.id;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'Identifiant de projet invalide.' });
        }

        //await requireProjectMember(userId, projectId);

        const tasks = await Task.find({
            project: projectId,
            assigned: userId
        })
            .sort({ status: 1, order: 1 })
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email');

        //console.log('getTasksByProjectAndUser :', tasks.length, 'tâches trouvées pour le projet', projectId, 'et l\'utilisateur', userId);    
        return res.status(200).json(tasks);

    } catch (error) {
        console.error('Erreur getTasksByProjectAndUser:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des tâches.' });
    }
};

// ---------------------------------------------------------------------------
// READ - Tâches déléguées dans un projet (vue "cards", tous managers)
// ---------------------------------------------------------------------------

/**
 * GET /api/projects/:projectId/tasks/assigned-by-manager
 * Affiche toutes les tâches d'un projet où l'assigné est différent du
 * créateur (délégation manager → collaborateur), tous managers confondus.
 * Le filtrage par manager créateur (A ou B) se fait côté front.
 *
 * Accès réservé aux managers du projet.
 */
exports.getTasksByProjectAndByAssigne = async (req, res) => {
    try {
        const { projectId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'Identifiant de projet invalide.' });
        }

        //const requesterMember = await requireProjectMember(userId, projectId);

        if (requesterMember.role !== 'manager') {
            return res.status(403).json({ message: 'Réservé aux managers du projet.' });
        }

        // Comparaison de deux champs du même document : nécessite $expr
        // (assigned: { $ne: ... } ne compare qu'à une valeur littérale, pas à un autre champ)
        // Le $ est donc un marqueur syntaxique qui signifie "ceci est une référence à un champ", pas une chaîne à comparer telle quelle.
        // Pour chaque document, compare la VALEUR du champ assigned à la VALEUR du champ createdBy, document par document.
        // Si les valeurs sont différentes, le document est retenu dans le résultat.
        const tasks = await Task.find({
            project: projectId,
            $expr: { $ne: ['$assigned', '$createdBy'] }
        })
            .sort({ dueAt: 1 })
            .populate('assigned', 'firstName lastName email')
            .populate('createdBy', 'firstName lastName email')
            .populate('approvedBy', 'firstName lastName email');

        return res.status(200).json(tasks);

    } catch (error) {
        console.error('Erreur getTasksByProjectAndByAssigne:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Erreur serveur lors de la récupération des tâches.' });
    }
};