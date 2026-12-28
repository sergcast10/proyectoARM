const express = require('express');
const router = express.Router();
const cotizacionController = require('../controllers/cotizacionController');
const auth = require('../middleware/validar');

router.get('/cotizaciones', auth, cotizacionController.listarCotizaciones);
router.post('/cotizaciones', auth, cotizacionController.crearCotizacion);
router.put('/cotizaciones/:id', auth, cotizacionController.actualizarCotizacion);
router.delete('/cotizaciones/:id', auth, cotizacionController.eliminarCotizacion);
router.get('/clientes/:clienteId/pacientes', auth, cotizacionController.listarPacientesPorCliente);
router.get('/cotizaciones/:id/pdf', auth, cotizacionController.descargarPDF);
router.get('/cotizaciones/:id/excel', auth, cotizacionController.descargarExcel);
router.get('/cotizaciones/vistaprevia/:id', auth, cotizacionController.vistaPreviaPDF);
router.post('/cotizaciones/:id/enviar-correo', auth, cotizacionController.enviarCotizacionPorCorreo);
router.post('/cotizaciones/:id/enviar-whatsapp', auth, cotizacionController.enviarCotizacionWhatsApp);
router.patch('/cotizaciones/:id/validar', auth, cotizacionController.cambiarValidacionCotizacion);

// 🛡️ Rutas de Auditoría Clínica y Cancelación
router.get('/cotizaciones/auditoria/resumen', auth, cotizacionController.obtenerResumenAuditoria);
router.get('/cotizaciones/:id/auditoria', auth, cotizacionController.obtenerAuditoriaCotizacion);
router.post('/cotizaciones/:id/cancelar', auth, cotizacionController.cancelarCotizacion);

module.exports = router;
