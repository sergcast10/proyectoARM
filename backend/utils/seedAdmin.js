const Usuario = require('../models/usuario');

/**
 * Siembras un administrador por defecto en la base de datos si no existe.
 */
exports.seedAdmin = async () => {
  try {
    const adminData = {
      nombre: 'Administrador Maestro',
      nickname: 'admin',
      email: 'admin@hospital.com',
      password: 'Admin1234!', // Se cifrará automáticamente por el hook pre-save del modelo
      rol: 'admin',
      activo: true
    };

    const existe = await Usuario.findOne({ nickname: 'admin' });
    if (existe) {
      // Nos aseguramos que tenga el rol de admin y esté activo
      if (existe.rol !== 'admin' || !existe.activo) {
        existe.rol = 'admin';
        existe.activo = true;
        await existe.save();
        console.log('ℹ️ Usuario "admin" ya existe. Se han asegurado sus permisos de administrador.');
      }
      return;
    }

    const nuevoAdmin = new Usuario(adminData);
    await nuevoAdmin.save();

    console.log('\n' + '='.repeat(40));
    console.log('✅ USUARIO ADMIN CREADO AUTOMÁTICAMENTE');
    console.log('='.repeat(40));
    console.log('Nickname: admin');
    console.log('Password: Admin1234!');
    console.log('='.repeat(40) + '\n');
  } catch (error) {
    console.error('❌ Error al sembrar usuario administrador automáticamente:', error);
  }
};
