const agenda = require('../agenda');
const Task = require('../models/task.model');
const { computeOrder } = require('../controllers/task.controller');

const JOB_NAME = 'generate recurring task occurrences';
const WINDOW_MONTHS = 1; // fenêtre glissante : garantir des occurrences jusqu'à aujourd'hui + 3 mois

// Ajoute `count` fois l'intervalle `frequency` à une date, en préservant l'heure
function addInterval(date, frequency, count) {
  const d = new Date(date);
  switch (frequency) {
    case 'daily': d.setDate(d.getDate() + count); break;
    case 'weekly': d.setDate(d.getDate() + count * 7); break;
    case 'monthly': d.setMonth(d.getMonth() + count); break;
    case 'yearly': d.setFullYear(d.getFullYear() + count); break;
  }
  return d;
}

agenda.define(JOB_NAME, async () => {
    console.log('--- 1. Début du job de récurrence ---');
  const windowEdge = addInterval(new Date(), 'monthly', WINDOW_MONTHS);

  // Tâches d'origine actives ; recurrence:null (désactivée) ou absente ne matche pas
  const origins = await Task.find({ 'recurrence.frequency': { $exists: true } });

  for (const origin of origins) {
    const { frequency, endDate } = origin.recurrence;
    const limit = endDate && new Date(endDate) < windowEdge ? new Date(endDate) : windowEdge;

    // startAt déjà générés pour cette série (comparaison ISO — génération déterministe donc fiable)
    const existing = await Task.find({ recurrenceParentId: origin._id }).select('startAt');
    const existingDates = new Set(existing.map(t => t.startAt.toISOString()));

    for (let k = 1; ; k++) {
      // startAt ET dueAt décalés du même intervalle : la durée de la tâche est préservée
      const newStartAt = addInterval(origin.startAt, frequency, k);
      if (newStartAt > limit) break;

      if (!existingDates.has(newStartAt.toISOString())) {
        await Task.create({
          name: origin.name,
          type: origin.type,
          priority: origin.priority,
          startAt: newStartAt,
          dueAt: addInterval(origin.dueAt, frequency, k),
          duration: origin.duration,
          notes: origin.notes,
          assigned: origin.assigned,
          project: origin.project,
          createdBy: origin.createdBy,
          status: 'scheduled', 
          order:  await computeOrder(origin.project, 'to do', null, null),
          recurrenceParentId: origin._id,
        });
      }
    }
  }
});

async function scheduleRecurrenceJob() {
  return agenda.every('0 2 * * *', JOB_NAME); // tous les jours à 2h
  //return await agenda.every('1 minute', JOB_NAME);
}

module.exports = { scheduleRecurrenceJob };