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

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET,//Le serveur signe (empreinte HMAC) le cookie connect.sid pour garantir son intégrité
  resave: false, // ne sauvegarde pas les données de la session
  saveUninitialized: false,//sauvegarde des infos du client non initialisées pas le serveur
  cookie: {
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
    console.log("Agenda démarré");
    //return scheduleRecurrenceJob()
    return scheduleRecurrenceJob(); // Planifie la répétition toutes les minutes
    //return agenda.now('generate recurring task occurrences');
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


app.listen(3000, () => console.log('Serveur démarré sur port 3000'));