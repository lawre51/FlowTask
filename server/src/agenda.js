const { Agenda } = require('@hokify/agenda');

// Instance partagée de l'app — réutilise la même base Mongo que mongoose
const agenda = new Agenda({ db: { address: process.env.MONGODB_URI, collection: 'agendaJobs' } });

module.exports = agenda;