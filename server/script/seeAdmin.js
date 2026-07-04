// scripts/seedAdmin.js - a executer avec node scripts/seedAdmin.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Un admin existe déjà :', existingAdmin.email);
      return;
    }

    const adminData = {
      firstname: 'Admin',
      lastname: 'FlowTask',
      function: 'Admin',
      society: 'FlowTask',
      email: 'admin@flowtask.local', // à personnaliser
      role: 'admin',
    };
    const plainPassword = 'ChangeMoiRapidement123'; // à personnaliser puis à changer après premier login

    const user = new User(adminData);
    await User.register(user, plainPassword);

    console.log('Admin créé avec succès :', adminData.email);
  } catch (error) {
    console.error('Erreur lors du seed admin :', error);
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();