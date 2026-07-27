const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const facturaController = require('../controllers/facturaController');
const authController = require('../controllers/authController');
const pacienteController = require('../controllers/pacienteController');
const clienteController = require('../controllers/clienteController');
const cotizacionController = require('../controllers/cotizacionController');
const medicoController = require('../controllers/medicoController');
const ordenesController = require('../controllers/ordenesController');
const configuracionController = require('../controllers/configuracionController');
const estudiosClinicosController = require('../controllers/estudiosClinicosController');
const resultadoController = require('../controllers/resultadoController');
const laboratorioController = require('../controllers/laboratorioController');
const recetasController = require('../controllers/recetasController');
const citasController = require('../controllers/citasController');
const farmacoController = require('../controllers/farmacoController');
const CIE11Controller = require('../controllers/CIE11Controller');
const adminController = require('../controllers/adminController');
const maquinaController = require('../controllers/maquinaController');
const iaController = require('../controllers/iaController');
const logRouter = require('./logRoutes');
const importRoutes = require('./importRoutes');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const auth = require('../middleware/validar');
const apiKeyAuth = require('../middleware/apiKeyMiddleware');
const validate = require('../middleware/validateMiddleware');
const usuarioSchema = require('../validators/usuarioValidator');
const { crearCitaSchema, cambiarEstadoCitaSchema } = require('../validators/citasValidator');
const medicoValidator = require('../validators/medicoValidator');
const clienteSchema = require('../validators/clienteValidator');
const { facturaValidator } = require('../validators/facturaValidator');
const recetaSchema = require('../validators/recetaValidator');

const mongoose = require('mongoose');

// Ruta raíz para evitar errores 404 al consultar el prefijo de la API
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'API del Dashboard activa y lista',
    version: '1.0.0'
  });
});

// Ruta pública de Health Check para Docker
router.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'up' : 'down';
  if (dbStatus === 'down') {
    return res.status(500).json({ status: 'unhealthy', database: dbStatus });
  }
  res.status(200).json({ status: 'healthy', database: dbStatus });
});

// Rutas para usuarios (Protegidas)
router.get('/usuarios', auth, usuarioController.obtenerUsuarios);
router.post('/usuarios', auth, validate(usuarioSchema), usuarioController.crearUsuario);
router.put('/usuarios/:id', auth, usuarioController.actualizarUsuario);
router.delete('/usuarios/:id', auth, usuarioController.eliminarUsuario);

// Rutas para facturas (Protegidas)
router.get('/facturas', auth, facturaController.listarFacturas);
router.post('/facturas', auth, validate(facturaValidator), facturaController.crearFactura);
router.put('/facturas/:id', auth, validate(facturaValidator), facturaController.actualizarFactura);
router.delete('/facturas/:id', auth, facturaController.eliminarFactura);
router.post('/facturas/:id/timbrar', auth, facturaController.timbrarFactura);
router.post('/facturas/:id/cancelar', auth, facturaController.cancelarFactura);
router.get('/facturas/:id/pdf', auth, facturaController.descargarPDF);
router.get('/facturas/:id/excel', auth, facturaController.descargarExcel);
router.get('/facturas/vistaprevia/:id', auth, facturaController.vistaPreviaArchivo);
router.post('/facturas/test-facturapi', auth, facturaController.testFacturapi);

// Rutas para pacientes (Protegidas)
router.get('/pacientes', auth, pacienteController.listaPacientes);
router.post('/pacientes', auth, pacienteController.crearPaciente);
router.put('/pacientes/:id', auth, pacienteController.actualizarPaciente);
router.get('/pacientes/:id', auth, pacienteController.obtenerPacientePorId);
router.get('/pacientes/:id/historial-completo', auth, pacienteController.obtenerHistorialCompleto);
router.delete('/pacientes/:id', auth, pacienteController.eliminarPaciente);

// Rutas de logs (Protegidas)
router.use('/logs', auth, logRouter);

// Rutas de autenticación (Públicas)
router.post('/login', authController.login);

// Rutas para clientes (Protegidas)
router.get('/clientes', auth, clienteController.listaClientes);
router.post('/clientes', auth, validate(clienteSchema), clienteController.crearCliente);
router.put('/clientes/:id', auth, validate(clienteSchema), clienteController.actualizarCliente);
router.delete('/clientes/:id', auth, clienteController.eliminarCliente);

// Rutas para cotizaciones (Protegidas)
router.get('/cotizaciones', auth, cotizacionController.listarCotizaciones);
router.post('/cotizaciones', auth, cotizacionController.crearCotizacion);
router.put('/cotizaciones/:id', auth, cotizacionController.actualizarCotizacion);
router.delete('/cotizaciones/:id', auth, cotizacionController.eliminarCotizacion);
router.get('/clientes/:clienteId/pacientes', auth, cotizacionController.listarPacientesPorCliente);
router.get('/cotizaciones/:id/pdf', auth, cotizacionController.descargarPDF);
router.get('/cotizaciones/:id/excel', auth, cotizacionController.descargarExcel);
router.get('/cotizaciones/vistaprevia/:id', auth, cotizacionController.vistaPreviaPDF);

// Rutas para médicos (Protegidas)
router.get('/medicos', auth, medicoController.listarMedicos);
router.post('/medicos', auth, validate(medicoValidator), medicoController.crearMedico);
router.put('/medicos/:id', auth, validate(medicoValidator), medicoController.actualizarMedico);
router.delete('/medicos/:id', auth, medicoController.eliminarMedico);

// Rutas para órdenes (Protegidas)
router.get('/ordenes', auth, ordenesController.obtenerOrdenes);
router.post('/ordenes', auth, ordenesController.crearOrden);
router.put('/ordenes/:id', auth, ordenesController.actualizarOrden);
router.delete('/ordenes/:id', auth, ordenesController.eliminarOrden);
router.get('/ordenes/filtrar-servicios', auth, ordenesController.filtrarServiciosOrdenados);

// Rutas para laboratorio (Protegidas)
router.get('/estudios-clinicos', auth, estudiosClinicosController.listarEstudiosClinicos);
router.post('/estudios-clinicos', auth, estudiosClinicosController.crearEstudioClinico);
router.put('/estudios-clinicos/:id', auth, estudiosClinicosController.actualizarEstudioClinico);
router.delete('/estudios-clinicos/:id', auth, estudiosClinicosController.eliminarEstudioClinico);

// Rutas para resultados de máquinas (Middleware & Dashboard)
router.post('/resultados/maquina', apiKeyAuth, resultadoController.recibirResultadoMaquina); // Protegida por API Key
router.post('/resultados/extraer', auth, resultadoController.extraerDeTexto);
router.post('/resultados/hl7', auth, resultadoController.importarHL7);
router.get('/resultados', auth, resultadoController.listarResultados);
router.get('/resultados/portafolio/resumen', auth, resultadoController.getResumenPortafolio);
router.get('/resultados/historial/:paciente', auth, resultadoController.listarHistorialPaciente);
router.get('/resultados/:id/pdf', auth, resultadoController.descargarPDF);
router.get('/resultados/vistaprevia/:id', auth, resultadoController.vistaPreviaPDF);
router.put('/resultados/:id/validar', auth, resultadoController.validarResultado);

// Rutas para monitoreo de procesos de máquinas
router.get('/procesos/activos', auth, resultadoController.listarProcesosActivos);
router.post('/procesos/iniciar', auth, resultadoController.iniciarProceso);
router.put('/procesos/:id/progreso', auth, resultadoController.actualizarProgreso);

// Rutas para integración de maquinaria (LIS - Extracción y Selección)
router.get('/maquina/extraer', auth, maquinaController.extrarDatosMaquina);
router.post('/maquina/importar-reporte', auth, maquinaController.importarParametrosReporte);

// Rutas para configuración (Protegidas)
router.get('/configuracion', auth, configuracionController.obtenerConfiguracion);
router.put('/configuracion', auth, upload.single('logo'), configuracionController.actualizarConfiguracion);

// Rutas de Importación (Protegidas)
router.use('/import', auth, importRoutes);

// --- NUEVAS RUTAS INTEGRADAS ---

// Rutas de Laboratorio (Reportes y Firmado)
router.post('/laboratorio', auth, laboratorioController.crearReporte);
router.get('/laboratorio', auth, laboratorioController.obtenerReportes);
router.get('/laboratorio/:id', auth, laboratorioController.obtenerReportePorId);
router.put('/laboratorio/:id', auth, laboratorioController.actualizarReporte);
router.post('/laboratorio/:id/firmar', auth, upload.fields([{ name: 'key', maxCount: 1 }, { name: 'cer', maxCount: 1 }]), laboratorioController.firmarReporte);

// Rutas de Recetas
router.get('/recetas', auth, recetasController.listarRecetas);
router.post('/recetas', auth, validate(recetaSchema), recetasController.crearReceta);
router.get('/recetas/:id/pdf', auth, recetasController.descargarPdf);
router.get('/recetas/:id/fhir', auth, recetasController.exportarFHIR);
router.post('/recetas/recomendar-ia', auth, recetasController.obtenerRecomendacionIA);
router.post('/recetas/analisis-ambiental', auth, recetasController.analizarAudioAmbiental);
router.get('/recetas/validar/:hash', recetasController.verificarReceta); // Pública

// Rutas de IA Asistente (J.A.R.V.I.S)
router.post('/ia/comando', auth, iaController.procesarComando);

// Rutas de Citas
router.post('/citas', auth, validate(crearCitaSchema), citasController.crearCita);
router.get('/citas', auth, citasController.listarCitas);
router.put('/citas/:id/estado', auth, validate(cambiarEstadoCitaSchema), citasController.cambiarEstadoCita);

// Rutas de Fármacos (Vademécum)
router.get('/farmacos', auth, farmacoController.listarFarmacos);
router.post('/farmacos', auth, farmacoController.crearFarmaco);
router.post('/farmacos/sync-ia', auth, farmacoController.syncFarmacosIA);
router.put('/farmacos/:id', auth, farmacoController.actualizarFarmaco);
router.delete('/farmacos/:id', auth, farmacoController.eliminarFarmaco);

// Rutas de CIE-11
router.get('/cie11/buscar', auth, CIE11Controller.buscarEnfermedades);
router.post('/cie11', auth, CIE11Controller.crearCIE11);

// --- ADMINISTRACIÓN Y MANTENIMIENTO ---
router.post('/admin/seed', auth, adminController.seedDatabase);

module.exports = router;
