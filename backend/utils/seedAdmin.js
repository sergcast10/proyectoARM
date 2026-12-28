const Organizacion = require('../models/Organizacion');
const Usuario = require('../models/usuario');

/**
 * Siembras un administrador y organización por defecto en la base de datos si no existen.
 */
exports.seedAdmin = async () => {
  try {
    // 1. Asegurar que exista al menos una Organización / Clínica activa
    let org = await Organizacion.findOne({ activo: true });
    if (!org) {
      org = await Organizacion.create({
        nombre: 'Clínica Principal',
        slug: 'clinica-principal',
        activo: true
      });
      console.log('🏥 Organización por defecto inicializada:', org.nombre);
    }

    const initialPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin1234!';
    const adminData = {
      nombre: 'Administrador Maestro',
      nickname: 'admin',
      email: 'admin@hospital.com',
      password: initialPassword, // Se cifrará automáticamente por el hook pre-save del modelo con Argon2
      rol: 'admin',
      tenantId: org._id,
      telefono: '8677502803',
      activo: true
    };

    const existe = await Usuario.findOne({ nickname: 'admin' });
    if (existe) {
      let modificado = false;
      if (!existe.telefono) {
        existe.telefono = '8677502803';
        modificado = true;
      }
      // Aseguramos que tenga su clínica/organización vinculada
      if (!existe.tenantId) {
        existe.tenantId = org._id;
        modificado = true;
      }
      if (!existe.activo) {
        existe.activo = true;
        modificado = true;
      }

      // 🔐 Verificar si la contraseña actual de admin coincide con initialPassword
      let passValida = false;
      try {
        passValida = await existe.compararPassword(initialPassword);
      } catch (errCheck) {
        passValida = false;
      }

      if (!passValida) {
        existe.password = initialPassword; // El hook pre-save de usuario.js lo cifrará con Argon2
        modificado = true;
        console.log(`🔑 Contraseña de 'admin' sincronizada y restablecida a la establecida por defecto (${initialPassword})`);
      }

      if (modificado) {
        await existe.save();
        console.log('ℹ️ Usuario "admin" actualizado con clínica, permisos activos y contraseña sincronizada.');
      }
      return;
    }

    const nuevoAdmin = new Usuario(adminData);
    await nuevoAdmin.save();

    console.log('✅ Usuario administrador maestro inicializado exitosamente con su clínica asignada.');
    if (!process.env.ADMIN_DEFAULT_PASSWORD && process.env.NODE_ENV === 'production') {
      console.warn('⚠️ ADVERTENCIA: Configure ADMIN_DEFAULT_PASSWORD en producción y cambie la contraseña predeterminada.');
    }
  } catch (error) {
    console.error('❌ Error al sembrar usuario administrador automáticamente:', error.message);
  }
};
