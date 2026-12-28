const express = require('express');
const router = express.Router();
const estudiosClinicosController = require('../controllers/estudiosClinicosController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const estudioClinicoSchema = require('../validators/estudioClinicoValidator');

router.get('/estudios-clinicos', auth, estudiosClinicosController.listarEstudiosClinicos);
router.post('/estudios-clinicos/sembrar', auth, estudiosClinicosController.sembrarCatalogo);
router.post('/estudios-clinicos', auth, validate(estudioClinicoSchema), estudiosClinicosController.crearEstudioClinico);
router.put('/estudios-clinicos/:id', auth, validate(estudioClinicoSchema), estudiosClinicosController.actualizarEstudioClinico);
router.delete('/estudios-clinicos/:id', auth, estudiosClinicosController.eliminarEstudioClinico);

module.exports = router;
