const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const configuracionController = require('../controllers/configuracionController');
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');

router.get('/configuracion/logo', configuracionController.obtenerLogo);
router.get('/configuracion', auth, configuracionController.obtenerConfiguracion);
router.put('/configuracion', auth, upload.single('logo'), configuracionController.actualizarConfiguracion);

// 🌐 Acceso Remoto Seguro (Cloudflare Zero Trust) - Solo Administradores
router.get('/configuracion/tunel', auth, permitirRoles('admin', 'superadmin'), configuracionController.obtenerConfiguracionTunel);
router.post('/configuracion/tunel', auth, permitirRoles('admin', 'superadmin'), configuracionController.actualizarConfiguracionTunel);

module.exports = router;
