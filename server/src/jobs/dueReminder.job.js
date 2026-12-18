const nodemailer = require('nodemailer');
const { DateTime } = require('luxon');
const agenda = require('../agenda'); //Pour planifier le job de rappel d'échéance.
const Task = require('../models/task.model'); //ajoute reminderSentAt à Task.
const User = require('../models/user.model'); // pour récupérer le fuseau et la langue de l'assigné.
const { getAssigneeSituations, DUE_WINDOW_MS } = require('../controllers/task.controller');
const { dueReminder } = require('../i18n/emails');
const { safeZone } = require('../services/dates');

const JOB_NAME = 'send due task reminders';

function buildEmail(user, tasks) {
  const lang = user.lang === 'en' ? 'en' : 'fr';
  const t = dueReminder[lang];
  const zone = safeZone(user.timezone); // Récupère le fuseau de l'utilisateur, ou le fuseau par défaut si absent ou invalide
  const colon = lang === 'fr' ? ' :' : ':';

  const sorted = [...tasks].sort((a, b) => a.dueAt - b.dueAt);

  // Les textes (nom de tâche, de projet) sont déjà nettoyés par sanitize-html à l'enregistrement :
  // on les insère tels quels, un second échappement afficherait « &amp;amp; ».
  const rows = sorted.map((task) => {
    // L'instant UTC stocké en base est affiché à l'heure locale de la personne
    const due = DateTime.fromJSDate(task.dueAt, { zone })
      .setLocale(lang)
      .toLocaleString(DateTime.DATETIME_SHORT);
    return `<li style="margin-bottom: 12px;">
      <strong>${task.name}</strong><br>
      ${t.project}${colon} <a href="${process.env.CLIENT_URL}/kanban/${task.project._id}">${task.project.name}</a><br>
      ${t.dueAt}${colon} ${due}
    </li>`;
  }).join('');

  const html = `
    <p>${t.greeting(user.firstname)}</p>
    <p>${t.intro(sorted.length)}</p>
    <ul>${rows}</ul>
    <p><a href="${process.env.CLIENT_URL}/project_list" target="_blank" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; display: inline-block;">${t.button}</a></p>
  `;

  return { subject: t.subject(sorted.length), html };
}

agenda.define(JOB_NAME, async () => {
  const now = new Date();
  const limit = new Date(now.getTime() + DUE_WINDOW_MS);

  // reminderSentAt: null correspond aux tâches où le champ est vide OU absent (tâches créées avant l'ajout du champ)
  const tasks = await Task.find({
    dueAt: { $gte: now, $lte: limit },
    status: { $ne: 'completed' },
    reminderSentAt: null
  }).populate('project', 'name').lean();

  if (tasks.length === 0) return;

  // Assignés à vérifier, par projet (une seule vérification de situation par projet)
  const userIdsByProject = new Map(); //Map<projectId, Set<userId>>.Vérifie la situation que pour les assignés des tâches à échéance.
  for (const task of tasks) {
    if (!task.project || !task.assigned[0]) continue;
    const projectId = task.project._id.toString();
    if (!userIdsByProject.has(projectId)) userIdsByProject.set(projectId, new Set());
    userIdsByProject.get(projectId).add(task.assigned[0].toString());
  }

  const situationsByProject = new Map();
  for (const [projectId, userIds] of userIdsByProject) {
    //Rappel : getAssigneeSituations renvoie une Map<userId, situation> pour le projet donné.
    // Avec situation = null si l'assigné est actif, sinon 'revoked', 'removed' ou 'deleted'.
    situationsByProject.set(projectId, await getAssigneeSituations(projectId, [...userIds]));
  }

  // Regroupement par assigné ; on écarte les assignés supprimés, révoqués ou retirés du projet (situation non null)
  const tasksByUser = new Map();
  for (const task of tasks) {
    if (!task.project || !task.assigned[0]) continue;
    const userId = task.assigned[0].toString();
    //Format de situationsByProject : Map<projectId, Map<userId, situation>>.On récupère la situation (null si actif).
    const situation = situationsByProject.get(task.project._id.toString()).get(userId);
    if (situation !== null) continue;
    if (!tasksByUser.has(userId)) tasksByUser.set(userId, []);
    tasksByUser.get(userId).push(task); //Map<userId, Array<task>>. On regroupe les tâches par assigné pour envoyer un seul email.
  }

  if (tasksByUser.size === 0) return;

  const users = await User.find({ _id: { $in: [...tasksByUser.keys()] } })
    .select('firstname email timezone lang')
    .lean();

  const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 465,
    secure: true,
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production'
    },
    auth: {
      user: process.env.BREVO_USER,
      pass: process.env.BREVO_PASS
    }
  });

  for (const user of users) {
    const userTasks = tasksByUser.get(user._id.toString());//Récupère les tâches de l'user
    try {
      const { subject, html } = buildEmail(user, userTasks);
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject,
        html
      });

      // Marquage seulement après un envoi réussi. Le filtre reprend dueAt et l'assigné lus au début du job :
      // si la tâche a été modifiée pendant l'envoi, elle n'est pas marquée et sera rappelée à la prochaine exécution.
      await Task.bulkWrite(userTasks.map((task) => ({
        updateOne: {
          filter: { _id: task._id, dueAt: task.dueAt, assigned: user._id },
          update: { $set: { reminderSentAt: new Date() } }
        }
      })));
    } catch (error) {
      // Un échec pour une personne ne bloque pas les autres ; ses tâches ne sont pas marquées, retentées à l'heure suivante
      console.error(`Erreur rappel d'échéance (utilisateur ${user._id}) :`, error.message);
    }
  }
});

async function scheduleDueReminderJob() {
  return agenda.every('0 * * * *', JOB_NAME); // toutes les heures, à l'heure pile
  //return agenda.every('30 seconds', JOB_NAME);
}

module.exports = { scheduleDueReminderJob };