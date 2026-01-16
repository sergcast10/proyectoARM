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
const logRouter = require('./logRoutes');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
// Rutas para usuarios
router.get('/usuarios', usuarioController.obtenerUsuarios);
router.post('/usuarios', usuarioController.crearUsuario);
router.put('/usuarios/:id', usuarioController.actualizarUsuario);
router.delete('/usuarios/:id',usuarioController.eliminarUsuario);
// Rutas de validación
 
// Rutas para facturas
router.get('/facturas', facturaController.listarFacturas);
router.post('/facturas',  facturaController.crearFactura);
router.put('/facturas/:id', facturaController.actualizarFactura);
router.delete('/facturas/:id', facturaController.eliminarFactura);
router.get('/facturas/:id/pdf', facturaController.descargarPDF);
router.get('/facturas/:id/excel', facturaController.descargarExcel);
router.get('/facturas/vistaprevia/:id', facturaController.vistaPreviaArchivo);

// Rutas para pacientes
router.get('/pacientes', pacienteController.listaPacientes);
router.post('/pacientes', pacienteController.crearPaciente);
router.put('/pacientes/:id', pacienteController.actualizarPaciente);
router.delete('/pacientes/:id', pacienteController.eliminarPaciente);
// Rutas de logs
router.use('/logs', logRouter);
// Rutas de autenticación
router.post('/login', authController.login);
// Rutas para clientes
router.get('/clientes', clienteController.listaClientes);
router.post('/clientes', clienteController.crearCliente);
router.put('/clientes/:id', clienteController.actualizarCliente);
router.delete('/clientes/:id', clienteController.eliminarCliente);
// Rutas para cotizaciones
router.get('/cotizaciones', cotizacionController.listarCotizaciones);
router.post('/cotizaciones', cotizacionController.crearCotizacion);
router.put('/cotizaciones/:id', cotizacionController.actualizarCotizacion);
router.delete('/cotizaciones/:id', cotizacionController.eliminarCotizacion);
router.get('/clientes/:clienteId/pacientes', cotizacionController.listarPacientesPorCliente);
router.get('/cotizaciones/:id/pdf', cotizacionController.descargarPDF);
router.get('/cotizaciones/vistaprevia/:id', cotizacionController.vistaPreviaPDF);
 
// Rutas para médicos
router.get('/medicos', medicoController.listarMedicos);
router.post('/medicos', medicoController.crearMedico);
router.put('/medicos/:id',medicoController.actualizarMedico);
router.delete('/medicos/:id', medicoController.eliminarMedico);

router.get('/ordenes', ordenesController.obtenerOrdenes);
router.post('/ordenes', ordenesController.crearOrden);
router.put('/ordenes/:id', ordenesController.actualizarOrden);
router.delete('/ordenes/:id', ordenesController.eliminarOrden);
router.get('/ordenes/filtrar-servicios', ordenesController.filtrarServiciosOrdenados);

// Rutas para configuración
router.get('/configuracion', configuracionController.obtenerConfiguracion);
router.put('/configuracion', upload.single('logo'), configuracionController.actualizarConfiguracion);
module.exports = router;