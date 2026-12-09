const agenda = require('../agenda');
const { DateTime } = require('luxon');
const Task = require('../models/task.model');
const { computeOrder, getAssigneeSituations  } = require('../controllers/task.controller');

const JOB_NAME = 'generate recurring task occurrences';
const WINDOW_MONTHS = 1; // fenêtre glissante : garantir des occurrences jusqu'à aujourd'hui + 1 mois

// Fuseau utilisé si la personne assignée n'en a pas
const DEFAULT_ZONE = 'Europe/Paris';

// Unité Luxon correspondant à chaque fréquence
const UNITS = { daily: 'days', weekly: 'weeks', monthly: 'months', yearly: 'years' };

// Ajoute `count` fois l'intervalle dans le fuseau donné (garde l'heure locale)
function addInterval(date, frequency, count, zone = DEFAULT_ZONE) {
  return DateTime
    .fromJSDate(new Date(date), { zone }) // on se place dans le fuseau choisi, Luxon prend l'instant (07:00 UTC) et l'affiche dans le fuseau demandé : 20/10 à 09:00 Paris.
    .plus({ [UNITS[frequency]]: count })  // Luxon gère le changement d'heure, Luxon ajoute x periodes (periode:count) sur l'heure de Paris : 20/10 09:00 devient 26/10 09:00 Paris. Il garde 9h, même si le 25/10 le décalage avec UTC a changé.
    .toJSDate();                          // retour en Date (instant UTC pour la BDD)
}

agenda.define(JOB_NAME, async () => {
  console.log('--- 1. Début du job de récurrence ---');
  const windowEdge = addInterval(new Date(), 'monthly', WINDOW_MONTHS);

    const now = new Date(); // sert à ne générer que des dates futures

  // Tâches d'origine actives ; recurrence:null (désactivée) ou absente ne matche pas
  // populate : on charge aussi le fuseau de la personne assignée
  const origins = await Task.find({ 'recurrence.frequency': { $exists: true } })
    .populate('assigned', 'timezone');

  for (const origin of origins) {

    // Série orpheline (assigné supprimé, révoqué ou retiré) : on ne génère plus rien.
    // situationByUserId : id de l'assigné -> sa situation (null = assigné actif).
    const assignedId = origin.assigned[0]._id;
    const situationByUserId = await getAssigneeSituations(origin.project, [assignedId]);
    if (situationByUserId.get(assignedId.toString()) !== null) continue;

    const { frequency, endDate } = origin.recurrence;

    // Fuseau de la personne assignée, sinon fuseau par défaut
    const zone = origin.assigned?.[0]?.timezone || DEFAULT_ZONE;

    const limit = endDate && new Date(endDate) < windowEdge ? new Date(endDate) : windowEdge;

    // startAt déjà générés pour cette série (comparaison ISO — génération déterministe donc fiable)
    const existing = await Task.find({ recurrenceParentId: origin._id }).select('startAt');
    const existingDates = new Set(existing.map(t => t.startAt.toISOString()));

    for (let k = 1; ; k++) {
      // startAt ET dueAt décalés du même intervalle : la durée de la tâche est préservée
      const newStartAt = addInterval(origin.startAt, frequency, k, zone);
      if (newStartAt > limit) break;

      // Dates futures seulement : on saute les occurrences passées (jamais regénérées, même si supprimées)
      if (newStartAt <= now) continue;

      if (!existingDates.has(newStartAt.toISOString())) {
        await Task.create({
          name: origin.name,
          type: origin.type,
          priority: origin.priority,
          startAt: newStartAt,
          dueAt: addInterval(origin.dueAt, frequency, k, zone),
          duration: origin.duration,
          notes: origin.notes,
          assigned: origin.assigned.map(u => u._id), // ids seulement (assigned est peuplé)
          project: origin.project,
          createdBy: origin.createdBy,
          status: 'to do',
          order: await computeOrder(origin.project, 'to do', null, null),
          recurrenceParentId: origin._id,
        });
      }
    }
  }
});

async function scheduleRecurrenceJob() {
  return agenda.every('0 2 * * *', JOB_NAME); // tous les jours à 2h
}

module.exports = { scheduleRecurrenceJob };