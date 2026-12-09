// server/src/utils/dates.js
const { DateTime, IANAZone } = require('luxon');

const DEFAULT_TIMEZONE = 'Europe/Paris';

// Renvoie le fuseau s'il est valide, sinon le fuseau par défaut (compte sans fuseau, nom inconnu...)
const safeZone = (zone) => (zone && IANAZone.isValidZone(zone) ? zone : DEFAULT_TIMEZONE);

// Début et fin (dates UTC) du jour situé à `offsetDays` jours d'aujourd'hui, selon l'horloge du fuseau.
// dayBounds('Europe/Paris', 1) = « demain » de minuit à 23:59:59.999 à Paris.
const dayBounds = (zone, offsetDays = 0, now = new Date()) => {
  const day = DateTime.fromJSDate(now).setZone(safeZone(zone)).plus({ days: offsetDays });
  return { start: day.startOf('day').toJSDate(), end: day.endOf('day').toJSDate() };
};

// Ajoute une durée à une date selon l'horloge du fuseau : l'heure locale est conservée à travers les changements d'heure.
// addInZone(date, 'Europe/Paris', { days: 1 })  ou  { weeks: 1 }  ou  { months: 1 }
const addInZone = (date, zone, duration) =>
  DateTime.fromJSDate(date).setZone(safeZone(zone)).plus(duration).toJSDate();

module.exports = { DEFAULT_TIMEZONE, safeZone, dayBounds, addInZone };