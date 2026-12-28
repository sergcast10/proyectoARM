const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/validar');

// 📦 Sub-módulos de rutas organizadas por dominio
const authRoutes = require('./auth.routes');
const usuariosRoutes = require('./usuarios.routes');
const pacientesRoutes = require('./pacientes.routes');
const medicosRoutes = require('./medicos.routes');
const clientesRoutes = require('./clientes.routes');
const cotizacionesRoutes = require('./cotizaciones.routes');
const ordenesRoutes = require('./ordenes.routes');
const facturasRoutes = require('./facturas.routes');
const estudiosClinicosRoutes = require('./estudiosClinicos.routes');
const laboratorioRoutes = require('./laboratorio.routes');
const resultadosRoutes = require('./resultados.routes');
const citasRoutes = require('./citas.routes');
const recetasRoutes = require('./recetas.routes');
const turnosRoutes = require('./turnos.routes');
const farmacosRoutes = require('./farmacos.routes');
const whatsappRoutes = require('./whatsapp.routes');
const organizacionesRoutes = require('./organizaciones.routes');
const configuracionRoutes = require('./configuracion.routes');
const suscripcionRoutes = require('./suscripcion.routes');
const otrosRoutes = require('./otros.routes');
const logRouter = require('./logRoutes');
const importRoutes = require('./importRoutes');
const backupRoutes = require('./backupRoutes');

// 🌐 1. Rutas del Sistema (Root y Health Check)
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'API del Dashboard activa y lista',
    version: '2.5.0'
  });
});

router.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'up' : 'down';
  if (dbStatus === 'down') {
    return res.status(500).json({ status: 'unhealthy', database: dbStatus });
  }
  res.status(200).json({ status: 'healthy', database: dbStatus });
});

// 🚀 2. Montaje de Enrutadores por Dominio
router.use('/', authRoutes);
router.use('/', usuariosRoutes);
router.use('/', pacientesRoutes);
router.use('/', medicosRoutes);
router.use('/', clientesRoutes);
router.use('/', cotizacionesRoutes);
router.use('/', ordenesRoutes);
router.use('/', facturasRoutes);
router.use('/', estudiosClinicosRoutes);
router.use('/', laboratorioRoutes);
router.use('/', resultadosRoutes);
router.use('/', citasRoutes);
router.use('/', recetasRoutes);
router.use('/', turnosRoutes);
router.use('/', farmacosRoutes);
router.use('/', whatsappRoutes);
router.use('/', organizacionesRoutes);
router.use('/', configuracionRoutes);
router.use('/', suscripcionRoutes);
router.use('/', otrosRoutes);

// 🔒 3. Módulos Auxiliares Protegidos
router.use('/logs', auth, logRouter);
router.use('/import', auth, importRoutes);
router.use('/backup', backupRoutes);

module.exports = router;
