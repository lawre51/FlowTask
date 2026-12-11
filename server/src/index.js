require('dotenv').config();

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const passport = require('passport');
const mongoose = require('mongoose');
const LocalStrategy = require('passport-local').Strategy;
const favicon = require('serve-favicon');
const cookieParser = require('cookie-parser');
const User = require('./models/user.model');
const path = require('path');
const agenda = require('./agenda');
const { scheduleRecurrenceJob } = require('./jobs/recurrence.job');
const { scheduleDueReminderJob } = require('./jobs/dueReminder.job');
const multer = require('multer'); // AJOUT : pour reconnaître les erreurs de multer (taille, etc.)
const { MongoStore } = require('connect-mongo'); // Stocke les sessions dans MongoDB

const app = express();

//cookieParser: permets de lire les cookies envoyé par le client via req.cookie
//app.use(cookieParser());inutile car express-session le fait déjà. 

/* 
Gestion et init des sessions - 
Le serveur stocke les infos dans la session du client côté serveur, comme les messages d'erreur ou de succès qu'il va lire et exploiter.
Le navigateur ne reçoit qu'un cookie (connect.sid) contenant un ID qui permet au serveur de retrouver la bonne session.
Installer le package express-session
*/
app.set('trust proxy', 1); // 👈 OBLIGATOIRE derrière le tunnel VS Code pour valider le cookie secure

const isTunnel = process.env.IS_TUNNEL;//true si on est en https via le tunnel

// Durée de vie de la connexion : 7 jours. Elle se renouvelle à chaque requête de l'utilisateur (rolling),
const SESSION_DURATION_MS = 63 * 60 * 1000;

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET,//Le serveur signe (empreinte HMAC) le cookie connect.sid pour garantir son intégrité
  resave: false, // ne sauvegarde pas les données de la session
  saveUninitialized: false,//sauvegarde des infos du client non initialisées pas le serveur
  rolling: true, // à chaque réponse, le cookie repart pour la durée complète (session prolongée tant que l'utilisateur est actif)
  // Les sessions sont enregistrées dans MongoDB (collection "sessions") : un redémarrage du serveur ne les efface plus.
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: SESSION_DURATION_MS / 1000,   // durée en secondes ; MongoDB supprime lui-même les sessions expirées
    touchAfter: 10               // met à jour la date d'expiration en base au plus une fois par 10 secondes et par session
  }),
  cookie: {
    maxAge: SESSION_DURATION_MS, // Durée de vie du cookie (il disparaît à la fermeture du navigateur seulement si on retire cette ligne)
    httpOnly: true, // Protège contre les attaques XSS (vole de connect.sid)
    secure: isTunnel,      // 👈 Forcer true car le tunnel VS Code utilise le HTTPS, false en local
    sameSite: isTunnel ? 'none' : 'lax'// 👈 Obligatoire pour autoriser le cookie entre le port 4200 et 3000, 'none' avec le tunnel, 'lax' en local pur
    //secure: process.env.NODE_ENV === 'production', // true en prod si HTTPS
    //sameSite: 'Lax' // Évite les problèmes de CSRF sans empêcher les navigations normales 
  }
});
app.use(sessionMiddleware);//Sert les requêtes HTTP. 


// Connexion DB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("Connexion à MongoDB réussie"))
  .catch((err) => console.log("Echec de connexion à MongoDB", err));
// Démarrage du scheduler (tâches récurrentes)
agenda.start()
  .then(() => {
    console.log("Job démarré"); 
    return scheduleDueReminderJob()}) // Planifie la répétition toutes les heures
  .then(() => {
    console.log("Agenda démarré");
    return scheduleRecurrenceJob(); // Planifie la répétition toutes les minutes
  })
  .catch((err) => console.log("Echec démarrage Agenda", err));

// Middlewares
app.use(cors({
  origin: process.env.CLIENT_URL,
  //origin: 'http://localhost:4200',
  //origin: 'https://0dxztn3r-4200.uks1.devtunnels.ms',
  credentials: true,// INDISPENSABLE pour que Express reçoive le cookie de session
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
//app.use(favicon(path.join(__dirname, 'public', 'favicon.ico')));
app.use(express.static(path.join(__dirname, 'public')));

app.use(passport.initialize());
app.use(passport.session());

/*Init passport-local-mongoose*/
/*Va reconnaître le schema user afin de permettre à passport d'enregistrer en bdd ou de se connecter via fbx, .... 
Les méthodes createStrategy, serializeUser, et deserializeUser fournies par passport-local-mongoose.*/
//passport.use(User.createStrategy());
passport.use(new LocalStrategy({ usernameField: 'email' }, User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());


const userRoutes = require('./routes/user.routes');
app.use('/api/users', userRoutes);
const projectRoutes = require('./routes/project.route');
app.use('/api/projects', projectRoutes);
const organizationRoutes = require('./routes/organization.route');
app.use('/api/organizations', organizationRoutes);
const invitationRoutes = require('./routes/invitation.route');
app.use('/api/invitations', invitationRoutes);
const taskRoutes = require('./routes/task.route');
app.use('/api/tasks', taskRoutes);
const messageRoutes = require('./routes/message.route');
app.use('/api/messages', messageRoutes);
const contactRoutes = require('./routes/contact.route');
app.use('/api/contact', contactRoutes);

// Gestionnaire d'erreurs global. Attrape les erreurs qui arrivent AVANT les contrôleurs
// (multer, lecture du JSON...) et que les try/catch des contrôleurs ne voient jamais.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err); // la réponse est déjà partie : on laisse Express gérer

  // Erreur de multer (ex : fichier trop gros)
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'errors.index.fileTooLarge'
      : 'errors.index.uploadFailed';
    return res.status(400).json({ message });
  }

  //On envoie une erreur traductible si format json envoyé invalide
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'errors.index.invalidJson' });
  }

  // Autres erreurs : celles qui portent un status 4xx (ex : format refusé, JSON invalide) gardent leur message.
  // Les erreurs 500 sont tracées dans le terminal, mais leur détail n'est pas renvoyé au client.
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status < 500 ? err.message : 'errors.index.serverError' });
});

app.listen(3000, () => console.log('Serveur démarré sur port 3000'));