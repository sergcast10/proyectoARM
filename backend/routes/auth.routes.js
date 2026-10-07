const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/validar');

// Rutas públicas de login
router.post('/login', authController.login);
router.post('/login-2fa', authController.login2FA);
router.post('/auth/2fa/solicitar-canal', authController.solicitarCodigoCanal);

// Rutas 2FA protegidas
router.get('/auth/2fa/estado', auth, authController.obtenerEstado2FA);
router.post('/auth/2fa/generar', auth, authController.generar2FA);
router.post('/auth/2fa/activar', auth, authController.activar2FA);
router.post('/auth/2fa/desactivar', auth, authController.desactivar2FA);

module.exports = router;
