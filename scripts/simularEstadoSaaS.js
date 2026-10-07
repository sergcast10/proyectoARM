const mongoose = require('../backend/node_modules/mongoose');
const Organizacion = require('../backend/models/Organizacion');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dashboardDB';

const estado = process.argv[2] || 'activa';

async function simular() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('📦 Conectado a MongoDB...');

    const org = await Organizacion.findOne();
    if (!org) {
      console.error('❌ No se encontró ninguna organización en la base de datos.');
      process.exit(1);
    }

    const hoy = new Date();
    let nuevaFecha;
    let nuevoEstado = 'activa';

    switch (estado.toLowerCase()) {
      case 'por-vencer':
        // Vence en 2 días: Debería activar el banner preventivo amarillo en Layout.jsx
        nuevaFecha = new Date(hoy.getTime() + (2 * 24 * 60 * 60 * 1000));
        nuevoEstado = 'activa';
        console.log('🟡 Simulando: Membresía POR VENCER (vence en 2 días)...');
        break;

      case 'gracia':
        // Venció hace 1 día: Está en periodo de gracia (le quedan 2 de los 3 días de gracia)
        // Debería activar el banner de advertencia rojo en Layout.jsx
        nuevaFecha = new Date(hoy.getTime() - (1 * 24 * 60 * 60 * 1000));
        nuevoEstado = 'periodo_gracia';
        console.log('🟠 Simulando: Membresía en PERIODO DE GRACIA (venció ayer, 2 días de gracia restantes)...');
        break;

      case 'vencida':
        // Venció hace 10 días: Superó el periodo de gracia
        // Debería BLOQUEAR con HTTP 402 y redirigir a /membresia-vencida
        nuevaFecha = new Date(hoy.getTime() - (10 * 24 * 60 * 60 * 1000));
        nuevoEstado = 'vencida';
        console.log('🔴 Simulando: Membresía EXPIRADA (Bloqueo total 402 activado)...');
        break;

      case 'activa':
      default:
        // Vigente normal por 30 días
        nuevaFecha = new Date(hoy.getTime() + (30 * 24 * 60 * 60 * 1000));
        nuevoEstado = 'activa';
        console.log('🟢 Simulando: Membresía ACTIVA y normal (+30 días)...');
        break;
    }

    if (!org.suscripcion) org.suscripcion = {};
    org.suscripcion.estado = nuevoEstado;
    org.suscripcion.fechaVencimiento = nuevaFecha;
    org.suscripcion.diasGracia = 3;

    await org.save();

    console.log(`✅ Organización "${org.nombre}" actualizada:`);
    console.log(`   - Estado: ${nuevoEstado}`);
    console.log(`   - Fecha Vencimiento: ${nuevaFecha.toLocaleString('es-MX')}`);
    console.log('\n👉 Abre tu navegador en http://localhost:5173 para ver el efecto.');
    process.exit(0);
  } catch (error) {
    console.error('Error al simular estado:', error);
    process.exit(1);
  }
}

simular();
