const express = require('express');
const router = express.Router();
const recetasController = require('../controllers/recetasController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const recetaSchema = require('../validators/recetaValidator');

router.get('/recetas', auth, recetasController.listarRecetas);
router.post('/recetas', auth, validate(recetaSchema), recetasController.crearReceta);
router.get('/recetas/:id/pdf', auth, recetasController.descargarPdf);
router.get('/recetas/:id/fhir', auth, recetasController.exportarFHIR);
router.post('/recetas/:id/enviar-whatsapp', auth, recetasController.enviarRecetaPorWhatsApp);
router.post('/recetas/recomendar-ia', auth, recetasController.obtenerRecomendacionIA);
router.post('/recetas/analisis-ambiental', auth, recetasController.analizarAudioAmbiental);
router.get('/recetas/validar/:hash', recetasController.verificarReceta); // Ruta pública de validación QR

module.exports = router;
