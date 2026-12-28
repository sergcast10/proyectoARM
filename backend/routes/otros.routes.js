const express = require('express');
const router = express.Router();
const iaController = require('../controllers/iaController');
const CIE11Controller = require('../controllers/CIE11Controller');
const impresoraController = require('../controllers/impresoraController');
const adminController = require('../controllers/adminController');
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');

// IA Asistente
router.post('/ia/comando', auth, iaController.procesarComando);

// Catálogo CIE-11
router.get('/cie11/buscar', auth, CIE11Controller.buscarEnfermedades);
router.post('/cie11', auth, permitirRoles('superadmin', 'admin', 'medico'), CIE11Controller.crearCIE11);

// Impresora Térmica
router.get('/impresora/estado', auth, impresoraController.getEstadoImpresora);
router.post('/impresora/test', auth, impresoraController.testImpresion);

// Administración y Mantenimiento
router.post('/admin/seed', auth, permitirRoles('superadmin', 'admin'), adminController.seedDatabase);

const tutorialesController = require('../controllers/tutorialesController');

// Videotutoriales y Grabaciones de Pantalla
router.get('/tutoriales/grabaciones', auth, tutorialesController.obtenerGrabaciones);
router.post('/tutoriales/abrir-carpeta', auth, tutorialesController.abrirCarpetaGrabaciones);

module.exports = router;

