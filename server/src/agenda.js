const { Agenda } = require('@hokify/agenda');

// Instance partagée de l'app — réutilise la même base Mongo que mongoose
const agenda = new Agenda({ db: { address: process.env.MONGODB_URI, collection: 'agendaJobs' } });

// Écoute les erreurs d'Agenda (ex. coupure de connexion à MongoDB).
// Sans cet écouteur, Node arrête tout le serveur à la moindre erreur.
// Avec lui, l'erreur s'affiche dans la console et le serveur continue.
agenda.on('error', (err) => {
  console.error('Erreur Agenda :', err.message);
});

module.exports = agenda;