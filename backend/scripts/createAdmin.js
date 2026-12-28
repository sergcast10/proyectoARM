const mongoose = require('mongoose');
const path = require('path');
// Importar configuración y conexión usando rutas relativas
const CONFIG = require('../config/env');
const connectDB = require('../config/db');
require('../models/Organizacion');
const Usuario = require('../models/usuario');

async function createAdmin() {
  try {
    // 1. Conectar a la DB
    await connectDB(CONFIG.MONGO_URI);

    // 2. Datos del Admin
    const adminData = {
      nombre: 'Administrador Maestro',
      nickname: 'admin',
      email: 'admin@hospital.com',
      password: 'Admin1234!', // Se cifrará automáticamente por el middleware 'pre-save' del modelo
      rol: 'superadmin',
      activo: true
    };

    // 3. Verificar si ya existe
    const existe = await Usuario.findOne({ nickname: 'admin' });
    if (existe) {
      existe.password = 'Admin1234!';
      await existe.save();
      console.log('⚠️ El usuario "admin" ya existe. Su contraseña ha sido actualizada a Admin1234!');
      process.exit(0);
    }

    // 4. Crear y Guardar
    const nuevoAdmin = new Usuario(adminData);
    await nuevoAdmin.save();

    console.log('\n' + '='.repeat(40));
    console.log('✅ USUARIO ADMIN CREADO EXITOSAMENTE');
    console.log('='.repeat(40));
    console.log('Nickname: admin');
    console.log('Password: Admin1234!');
    console.log('='.repeat(40) + '\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error al crear el admin:', error);
    process.exit(1);
  }
}

createAdmin();
