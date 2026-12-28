const express = require('express');
const router = express.Router();
const facturaController = require('../controllers/facturaController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const { facturaValidator } = require('../validators/facturaValidator');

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
router.get('/facturas/:id/diagnostico', auth, facturaController.diagnosticarFactura);
router.post('/facturas/diagnostico', auth, facturaController.diagnosticarPayloadFactura);
router.post('/facturas/:id/enviar-correo', auth, facturaController.enviarFacturaPorCorreo);
router.post('/facturas/:id/enviar-whatsapp', auth, facturaController.enviarFacturaWhatsApp);

module.exports = router;
