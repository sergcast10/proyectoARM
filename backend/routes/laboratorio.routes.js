const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const laboratorioController = require('../controllers/laboratorioController');
const auth = require('../middleware/validar');

router.post('/laboratorio', auth, laboratorioController.crearReporte);
router.get('/laboratorio', auth, laboratorioController.obtenerReportes);
router.get('/laboratorio/:id', auth, laboratorioController.obtenerReportePorId);
router.put('/laboratorio/:id', auth, laboratorioController.actualizarReporte);
router.post('/laboratorio/:id/firmar', auth, upload.fields([{ name: 'key', maxCount: 1 }, { name: 'cer', maxCount: 1 }]), laboratorioController.firmarReporte);

module.exports = router;
