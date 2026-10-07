const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const medicoController = require('../controllers/medicoController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const medicoValidator = require('../validators/medicoValidator');

router.get('/medicos/export/excel', auth, medicoController.exportarExcel);
router.get('/medicos/template/excel', auth, medicoController.descargarPlantilla);
router.get('/medicos', auth, medicoController.listarMedicos);
router.post('/medicos/lote', auth, medicoController.crearMedicosLote);
router.post('/medicos', auth, validate(medicoValidator), medicoController.crearMedico);
router.put('/medicos/:id', auth, validate(medicoValidator), medicoController.actualizarMedico);
router.delete('/medicos/:id', auth, medicoController.eliminarMedico);
router.post('/medicos/:id/vincular-efirma', auth, upload.fields([{ name: 'key', maxCount: 1 }, { name: 'cer', maxCount: 1 }]), medicoController.vincularEFirma);
router.get('/medicos/:id/estado-efirma', auth, medicoController.obtenerEstadoEFirma);

module.exports = router;
