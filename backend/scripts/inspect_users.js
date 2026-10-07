const mongoose = require('mongoose');
const Usuario = require('../models/usuario');

async function testUsers() {
  const uri = 'mongodb://127.0.0.1:27017/dashboardDB';
  console.log('Conectando a MongoDB en:', uri);
  try {
    await mongoose.connect(uri);
    console.log('✅ Conectado a MongoDB');
    const usuarios = await Usuario.find({});
    console.log(`📋 Total de usuarios registrados: ${usuarios.length}`);
    for (const u of usuarios) {
      console.log(`- Nickname: "${u.nickname}" | Email: "${u.email}" | Rol: "${u.rol}" | Activo: ${u.activo}`);
    }
  } catch (err) {
    console.error('Error conectando:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

testUsers();
