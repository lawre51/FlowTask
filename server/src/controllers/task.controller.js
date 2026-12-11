// controllers/taskController.js
const mongoose = require('mongoose');
const Task = require('../models/task.model');
const ProjectMember = require('../models/projectMember.model');
const User = require('../models/user.model'); // pour savoir si le compte de l'assigné est supprimé
const DUE_WINDOW_MS = 24 * 60 * 60 * 1000;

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
            const err = new Error('errors.controllers.task.previousTaskNotFound');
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
            const err = new Error('errors.controllers.task.nextTaskNotFound');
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
        const err = new Error('errors.controllers.task.invalidDates');
        err.status = 400;
        throw err;
    }

    if (due <= start) {
        const err = new Error('errors.controllers.task.dueBeforeStart');
        err.status = 400;
        throw err;
    }
}

/**
Vérifie qu'un user assigné est bien membre du projet (a un ProjectMember valide).
Retourne le ProjectMember correspondant.
*/
async function validateAssignedUser(userId, projectId) {
    const member = await ProjectMember.findOne({ userId: userId, projectId: projectId, isRemoved: false }); // un membre retiré ne peut plus recevoir de tâche
    if (!member) {
        const err = new Error('errors.controllers.task.assignedNotMember');
        err.status = 400;
        throw err;
    }
    return member;
}

// ---------------------------------------------------------------------------
// Situation des assignés d'un projet, en une seule lecture.
// ---------------------------------------------------------------------------
// Renvoie une Map : id de l'assigné -> 'deleted' | 'revoked' | 'removed' | null (null = membre actif).
// Priorité : compte supprimé, puis révoqué (aucun ProjectMember), puis retiré du projet.
async function getAssigneeSituations(projectId, userIds, session = null) {
    const ids = [...new Set(userIds.map(id => id.toString()))];

    const users = await User.find({ _id: { $in: ids } }).select('isDeleted').session(session).lean();
    const members = await ProjectMember.find({ projectId, userId: { $in: ids } }).select('userId isRemoved').session(session).lean();

    const userMap = new Map(users.map(u => [u._id.toString(), u]));
    const memberMap = new Map(members.map(m => [m.userId.toString(), m]));

    const situationByUserId = new Map();
    for (const id of ids) {
        const user = userMap.get(id);
        const member = memberMap.get(id);
        if (!user || user.isDeleted) situationByUserId.set(id, 'deleted');
        else if (!member) situationByUserId.set(id, 'revoked');
        else if (member.isRemoved) situationByUserId.set(id, 'removed');
        else situationByUserId.set(id, null);//Actif
    }
    return situationByUserId;
}

// ---------------------------------------------------------------------------
// Situation de l'assigné d'une seule tâche (null = tâche non orpheline).
// ---------------------------------------------------------------------------
async function getTaskAssigneeSituation(task, session = null) {
    const assignedId = task.assigned[0];
    const situations = await getAssigneeSituations(task.project, [assignedId], session);
    return situations.get(assignedId.toString());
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
        const projectId = req.params.id;
        const userId = req.user._id;
        const requesterMember = req.projectMembership;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'errors.controllers.task.invalidProjectId' });
        }
        const {
            name,
            type,
            priority,
            startAt,
            dueAt,
            duration,
            notes,
            recurrence
        } = req.body;

        // Toute tâche est créée dans la colonne 'to do' : le status n'est
        // jamais accepté depuis req.body, il ne change que via moveTask.
        //const status = recurrence ? 'scheduled' : 'to do';
        const status = 'to do';

        // Un contributeur ne peut créer que pour lui-même : toute valeur d'assigned envoyée par un contributeur est écrasée.
        let { assigned } = req.body;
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
            return res.status(403).json({ message: 'errors.controllers.task.roleCannotCreate' });
        }

        if (!mongoose.Types.ObjectId.isValid(assigned)) {
            return res.status(400).json({ message: 'errors.controllers.task.invalidAssigned' });
        }
        // Vérifie que l'assigné est bien membre du projet
        await validateAssignedUser(assigned, projectId);
        // Validation des dates
        validateDates(startAt, dueAt);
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
            recurrence
        });
        await task.save();
        const populatedTask = await Task.findById(task._id)
            .populate('assigned', 'firstname lastname email')
            .populate('createdBy', 'firstname lastname email');
        return res.status(201).json(populatedTask);

    } catch (error) {
        console.error('Erreur createTask:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            //ValidationError est un objet Mongoose, on traduit le message en clé i18n pour le front
            return res.status(400).json({ message: 'errors.controllers.task.invalidData' });
        }
        return res.status(500).json({ message: 'errors.server.internal' });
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
            recurrence
        } = req.body;

        const updateData = {};

        if (name !== undefined) updateData.name = name;
        if (type !== undefined) updateData.type = type;
        if (priority !== undefined) updateData.priority = priority;
        if (duration !== undefined) updateData.duration = duration;
        if (notes !== undefined) updateData.notes = notes;
        if (progress !== undefined) updateData.progress = progress;

        if (assigned !== undefined && assigned.toString() !== task.assigned.toString()) {
            if (!mongoose.Types.ObjectId.isValid(assigned)) {
                return res.status(400).json({ message: 'errors.controllers.task.invalidAssigned' });
            }

            //Ce bloc décide s'il accepte ou refuse la réassignation selon le rôle du user connecté et l'assigné.
            if (requesterMember.role !== 'manager') { //Si c'est un manager, on ne vérifie rien, il peut tout faire
                const isOwnTask = task.createdBy.toString() === req.user._id.toString(); //On compare le créateur de la tâche à la personne connectée
                const targetIsManager = await ProjectMember.exists({ //On cherche dans la base si la personne choisie est bien manager actif du projet
                    userId: assigned,
                    projectId: task.project,
                    role: 'manager',
                    isRemoved: false
                });
                if (isOwnTask || !targetIsManager) { //Refus
                    return res.status(403).json({ message: 'errors.controllers.task.assignedForbidden' });
                }
            }

            await validateAssignedUser(assigned, task.project);//Renvoie une erreur 400 si l'assigné n'est pas membre du projet
            updateData.assigned = assigned;
            updateData.reminderSentAt = null;
        }

        const nextStartAt = startAt !== undefined ? startAt : task.startAt;
        const nextDueAt = dueAt !== undefined ? dueAt : task.dueAt;
        if (startAt !== undefined || dueAt !== undefined) {
            validateDates(nextStartAt, nextDueAt);
            updateData.startAt = nextStartAt;
            updateData.dueAt = nextDueAt;
            // Le formulaire renvoie toujours les dates : on ne remet à zéro que si l'échéance change vraiment
            if (new Date(nextDueAt).getTime() !== task.dueAt.getTime()) {
                updateData.reminderSentAt = null;
            }
        }

        if (recurrence !== undefined) updateData.recurrence = recurrence;

        const updatedTask = await Task.findByIdAndUpdate(
            task._id,
            { $set: updateData },
            { new: true, runValidators: true }
        )
            .populate('assigned', 'firstName lastname email')
            .populate('createdBy', 'firstName lastname email')
            .populate('approvedBy', 'firstName lastname email');

        return res.status(200).json(updatedTask);

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'errors.controllers.task.invalidData' });
        }
        console.error('Erreur updateTask:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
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
            return res.status(400).json({ message: 'errors.controllers.task.statusRequired' });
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
            .populate('assigned', 'firstname lastname email')
            .populate('createdBy', 'firstname lastname email')
            .populate('approvedBy', 'firstname lastname email');

        return res.status(200).json(updatedTask);

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'errors.controllers.task.invalidData' });
        }
        console.error('Erreur moveTask:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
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
            .populate('assigned', 'firstname lastname email')
            .populate('createdBy', 'firstname lastname email')
            .populate('approvedBy', 'firstname lastname email');

        return res.status(200).json(populatedTask);

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        console.error('Erreur approveTask:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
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
 */
exports.deleteTask = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        const task = req.task;

        await session.withTransaction(async () => {
            await Task.deleteOne({ _id: task._id }, { session });
        });

        return res.status(200).json({ message: 'success.controllers.task.deleted' });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        console.error('Erreur deleteTask:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
    } finally {
        session.endSession();
    }
};

// ---------------------------------------------------------------------------
//DELETE d'une tâche orpheline.
// ---------------------------------------------------------------------------
// Le garde a déjà contrôlé, mais la situation a pu changer entre-temps (assigné réintégré,
// manager retiré...) : on revérifie tout dans la transaction juste avant de supprimer.
exports.deleteOrphanTask = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            const task = await Task.findById(req.task._id).session(session);
            if (!task) {
                const err = new Error('errors.guards.taskNotFound');
                err.status = 404;
                throw err;
            }

            // Le manager est-il toujours manager actif du projet ?
            const stillManager = await ProjectMember.exists({
                userId: req.user._id,
                projectId: task.project,
                role: 'manager',
                isRemoved: false
            }).session(session);
            if (!stillManager) {
                const err = new Error('errors.guards.taskOrphanManagerOnly');
                err.status = 403;
                throw err;
            }

            // La tâche est-elle toujours orpheline ? (null = son assigné est actif)
            const situation = await getTaskAssigneeSituation(task, session);
            if (situation === null) {
                const err = new Error('errors.controllers.task.notOrphan');
                err.status = 409;
                throw err;
            }

            await Task.deleteOne({ _id: task._id }, { session });
        });

        return res.status(200).json({ message: 'success.controllers.task.deleted' });

    } catch (error) {
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        console.error('Erreur deleteOrphanTask:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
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
        const projectId = req.params.id;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'errors.controllers.task.invalidProjectId' });
        }

        const tasks = await Task.find({
            project: projectId,
            assigned: userId
        })
            .sort({ status: 1, order: 1 })
            .populate('assigned', 'firstname lastname email')
            .populate('createdBy', 'firstname lastname email')
            .populate('approvedBy', 'firstname lastname email');

        return res.status(200).json(tasks);

    } catch (error) {
        console.error('Erreur getTasksByProjectAndUser:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'errors.server.internal' });
    }
};

/*Récupère toutes les tâches de l'user connecté quelque soit le projet, tant que l'user y est actif*/
exports.getAllTasks = async (req, res) => {
    try {
        const userId = req.user._id;

        // Fenêtre glissante : de maintenant jusqu'à maintenant + 24h (instants UTC)
        const now = new Date();
        const in24h = new Date(now.getTime() + DUE_WINDOW_MS);
        // Seuls les projets où l'utilisateur est encore membre actif comptent
        // (révoqué, retiré ou compte supprimé : plus de badge d'échéance).
        const activeProjectIds = await ProjectMember.find({ userId, isRemoved: false }).distinct('projectId');

        const tasks = await Task.find({
            assigned: userId,
            project: { $in: activeProjectIds },
            dueAt: { $gte: now, $lte: in24h },
            status: { $ne: 'completed' }
        })
        return res.status(200).json(tasks);
    } catch (error) {
        console.error('Erreur getAllTasksFinish:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'errors.server.internal' });
    }

}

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
        const { id: projectId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'errors.controllers.task.invalidProjectId' });
        }

        // isProjectManager a déjà vérifié que req.user est manager actif de ce projet.
        const tasks = await Task.find({
            project: projectId,
            createdBy: req.user._id,
            assigned: { $ne: req.user._id }
        })
            .sort({ dueAt: 1 })
            .populate('assigned', 'firstname lastname email')
            .populate('createdBy', 'firstname lastname email')
            .populate('approvedBy', 'firstname lastname email');

        return res.status(200).json(tasks);
    } catch (error) {
        console.error('Erreur getTasksByProjectAndByAssigne:', error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: 'errors.server.internal' });
    }
};

// GET /api/tasks/projects/:id/tasks/all (route dans task.route.js, réservée aux managers)
// Toutes les tâches du projet, chacune avec la situation de son assigné dans `assigneeSituation` :
// 'deleted' | 'revoked' | 'removed' | null (null = assigné actif).
// Les filtres collaborateur et statut se font côté client.
exports.getAllProjectTasks = async (req, res) => {
    try {
        const { id: projectId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: 'errors.controllers.task.invalidProjectId' });
        }

        const tasks = await Task.find({ project: projectId })
            .sort({ status: 1, dueAt: 1 })
            .populate('assigned', 'firstname lastname email')
            .populate('createdBy', 'firstname lastname email')
            .lean();

        // Retourne un dictionnaire : id de l'assigné -> sa situation (une seule lecture pour tout le projet)
        const situationByUserId = await getAssigneeSituations(projectId, tasks.map(t => t.assigned[0]._id));

        // Chaque tâche est copiée avec un champ en plus : la situation de son assigné
        const tasksWithSituation = tasks.map(task => ({
            ...task,
            assigneeSituation: situationByUserId.get(task.assigned[0]._id.toString())
        }));

        return res.status(200).json(tasksWithSituation);
    } catch (error) {
        console.error('Erreur getAllProjectTasks:', error);
        return res.status(500).json({ message: 'errors.server.internal' });
    }
};

exports.getProjectTaskStats = async (req, res) => {
    try {
        const { id: projectId } = req.params;

        const [total, completed] = await Promise.all([
            Task.countDocuments({ project: projectId }),
            Task.countDocuments({ project: projectId, status: 'completed' })
        ]);
        return res.status(200).json({ completed, total });
    } catch (error) {
        return res.status(500).json({ message: 'errors.server.internal' });
    }
};


// Rend la fonction accessible aux fichiers externes TOUT en la conservant utilisable en local :
exports.computeOrder = computeOrder;
exports.getAssigneeSituations = getAssigneeSituations;
exports.getTaskAssigneeSituation = getTaskAssigneeSituation;
exports.DUE_WINDOW_MS = DUE_WINDOW_MS;
