const express = require('express');
const session = require('express-session');
const cors = require('cors');
require('dotenv').config();
const mongoose = require('mongoose');

const app = express();

// Connexion DB
mongoose.connect(process.env.MONGODB_URI);

// Middlewares
app.use(cors({
  origin: 'http://localhost:4200',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(session({
  secret: process.env.SESSION_SECRET ,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: false }
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Routes - PAS besoin de router séparé
app.get('/', (req, res) => {
  res.send('API fonctionne');
});

// Vos routes utilisateur
const userRoutes = require('./routes/user.routes');
app.use('/api/users', userRoutes);

app.listen(3000, () => console.log('Serveur démarré sur port 3000'));