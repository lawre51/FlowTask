const mongoose = require('mongoose');
const Membership = require('../models/membership.model');
const Organization = require('../models/organization.model');
const User = require('../models/user.model');
const ProjectMember = require('../models/projectMember.model');
const Project = require('../models/project.model');
const Task = require('../models/task.model');
const Message = require('../models/message.model');
const { deleteAvatarFile } = require('./avatarFile.service');

/**
 On évalue si l'user n'est pas le seul admin dans une organisation multi membres  et s'il n'est pas 
 seul manager dans un projet collaboratif.
 On évalue egalement si l'user est seul dans l'organisation (admin) et donc forcément seul dans les projets (manager)
 pour supprimer en cascade l'organisation et les projets
 On s'attache à nettoyer membership et projectMember.
 */

async function evaluateOrgDeletionImpact(userId, session) {
    // --- Organisations (Règles 2, 3, 5) ---
    const adminMemberships = await Membership.find({ userId, role: 'admin' })
        .session(session)
        .lean();

    const orgsToCascadeDelete = [];

    for (const { orgId } of adminMemberships) {
        const otherAdmins = await Membership.countDocuments({
            orgId,
            role: 'admin',
            userId: { $ne: userId },
        }).session(session);

        if (otherAdmins > 0) continue; // un autre admin existe, org OK

        const otherMembers = await Membership.countDocuments({
            orgId,
            userId: { $ne: userId },
        }).session(session);

        if (otherMembers > 0) { // seul admin, mais pas seul membre → bloqué
            return { allowed: false, reason: 'SOLE_ADMIN_SHARED_ORG', blockingOrgId: orgId };
        }

        orgsToCascadeDelete.push(orgId); // seul membre de l'org → cascade
    }

    // --- Projets (Règle 2, volet manager) ---
        // Seuls les projets où il est encore manager actif comptent (un manager retiré n'a plus d'enjeu)
        const managerProjectMembers = await ProjectMember.find({ userId, role: 'manager', isRemoved: false })
        .session(session)
        .lean();

    const projectsToCascadeDelete = [];
    for (const { projectId } of managerProjectMembers) {
        const otherManagers = await ProjectMember.countDocuments({
            projectId,
            role: 'manager',
            isRemoved: false,
            userId: { $ne: userId },
        }).session(session);

        if (otherManagers > 0) continue; // un autre manager existe, projet OK

        const otherMembers = await ProjectMember.countDocuments({
            projectId,
            isRemoved: false,
            userId: { $ne: userId },
        }).session(session);

        if (otherMembers > 0) { //seul manager, mais pas seul membre → bloqué
            return { allowed: false, reason: 'SOLE_MANAGER_SHARED_PROJECT', blockingProjectId: projectId };
        }

        projectsToCascadeDelete.push(projectId); // seul manager du projet → cascade

    }

    return { allowed: true, orgsToCascadeDelete, projectsToCascadeDelete };
}


// Supprime toutes les sessions actives d'un utilisateur (tous ses appareils et navigateurs).
// connect-mongo enregistre chaque session dans la collection "sessions", avec son contenu en texte JSON.
// Passport y range l'email de l'utilisateur sous la forme : "passport":{"user":"email"}.
const deleteUserSessions = async (email) => {
    if (!email) return;
    try {
        // On échappe les caractères spéciaux de l'email (le point, le +...) pour qu'ils soient lus comme du texte simple
        const safeEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        await mongoose.connection.collection('sessions').deleteMany({
            session: { $regex: `"passport":\\{"user":"${safeEmail}"\\}` }
        });
    } catch (err) {
        // Le compte est déjà supprimé : on trace l'erreur sans faire échouer la suppression
        console.error('Suppression des sessions impossible :', err.message);
    }
};


/**
 * Supprime (soft-delete) le compte userId, nettoie ses Membership/ProjectMember,
 * et supprime en cascade les organisations devenues orphelines ainsi que leur projet et tâches.
 */
async function deleteUserAccount(userId) {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        //On mémorise l'avatar actuel pour supprimer son fichier APRÈS le succès de la transaction
        // On lit aussi l'email, qui sert à retrouver les sessions
        const current = await User.findById(userId).select('avatar email').session(session).lean();
        const oldAvatar = current?.avatar;
        
        const impact = await evaluateOrgDeletionImpact(userId, session);
        if (!impact.allowed) {
            const messages = {
                SOLE_ADMIN_SHARED_ORG:
                    'errors.controllers.user.soleAdminSharedOrg',
                SOLE_MANAGER_SHARED_PROJECT:
                    'errors.controllers.user.soleManagerSharedProject',
            };
            const error = new Error(messages[impact.reason] ?? 'errors.controllers.user.deleteImpossible');
            error.status = 400;
            error.code = impact.reason;
            throw error;
        }
        /******************************************************************************************* */
        //On autorise la suppression soft-delete de l'user et en cascade Membership et ProjectMember. 
        /******************************************************************************************* */
        await User.updateOne({ _id: userId }, { $set: { isDeleted: true, avatar: 'avatar/default-avatar.jpg' } }).session(session);
        // Les tâches du compte supprimé ne sont plus effacées : elles deviennent orphelines
        // (assigné supprimé) et le manager les gère dans sa vue dédiée.
        //await Task.deleteMany({ assigned: userId }).session(session);
        await Membership.deleteMany({ userId }).session(session);
        await ProjectMember.deleteMany({ userId }).session(session);

        /******************************************************************************************* */
        //On autorise la suppression des organisations et projets de l'user supprimé. 
        /******************************************************************************************* */
        // Deux sources de projets à supprimer : ceux des orgs cascadées, et les projets
        // isolés (org non concernée) où l'user était seul. Fusion avant le deleteMany.

        //Récupère les projets où l'user est seul (sans tenir compte de l'organisation)
        let projectIdsToDelete = [...impact.projectsToCascadeDelete];

        // Si orgsToCascadeDelete contient au moins une organisation, c'est que l'user est seul sur celle-ci.
        if (impact.orgsToCascadeDelete.length > 0) {

            //orphanedProjects = tableau d'objets allégés (id de project): [{ _id: ObjectId("a") }, { _id: ObjectId("b") }]
            const orphanedProjects = await Project.find({ orgId: { $in: impact.orgsToCascadeDelete } })
                .select('_id')
                .session(session)
                .lean();

            //On fusionne projectIdsToDelete (projet seul) avec orphanedProjects (projets d'organisation seul)
            //map: On transforme en vrai tableau: [ObjectId("a"), ObjectId("b")] necessaire pour Project.deleteMany...
            //Il y a doublon de projet car, tous les projets de orphanedProjects sont déjà dans projectIdsToDelete.
            //Mongoose gère ce cas sans soucis.
            projectIdsToDelete = projectIdsToDelete.concat(orphanedProjects.map((p) => p._id));
        }
        //S'il existe au moins un projet où l'user est seul
        if (projectIdsToDelete.length > 0) {
            await Task.deleteMany({ project: { $in: projectIdsToDelete } }).session(session);
            await Message.deleteMany({ project: { $in: projectIdsToDelete } }).session(session);
            // Supprime aussi les lignes des membres retirés, sinon elles pointeraient vers un projet disparu
            await ProjectMember.deleteMany({ projectId: { $in: projectIdsToDelete } }).session(session);
            await Project.deleteMany({ _id: { $in: projectIdsToDelete } }).session(session);
        }

        //S'il existe au moins une organisation où l'user est seul
        if (impact.orgsToCascadeDelete.length > 0) {
            await Organization.deleteMany({ _id: { $in: impact.orgsToCascadeDelete } }).session(session);
        }

        await session.commitTransaction();

        // La base est à jour, on peut supprimer le fichier.
        // Un système de fichiers n'est pas annulable : si la transaction avait échoué, on aurait perdu la photo pour rien.
        // deleteAvatarFile ignore l'avatar par défaut et ne lève jamais d'erreur.
        await deleteAvatarFile(oldAvatar)

        await deleteUserSessions(current?.email); // Toutes les sessions du compte supprimé sont détruites

        return { success: true, cascadedOrgIds: impact.orgsToCascadeDelete, cascadedProjectIds: projectIdsToDelete, };
    } catch (err) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        throw err;
    } finally {
        session.endSession();
    }
}

module.exports = { evaluateOrgDeletionImpact, deleteUserAccount };