const express = require('express');
const router = express.Router();
const whatsappController = require('../controllers/whatsappController');
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');

router.get('/whatsapp/status', auth, whatsappController.obtenerEstado);
router.post('/whatsapp/conectar', auth, whatsappController.conectarWhatsApp);
router.post('/whatsapp/desconectar', auth, whatsappController.desconectarWhatsApp);
router.post('/whatsapp/enviar', auth, whatsappController.enviarMensajePrueba);
router.put('/whatsapp/config', auth, whatsappController.actualizarConfiguracionBot);
router.get('/whatsapp/chats', auth, whatsappController.obtenerChats);
router.get('/whatsapp/chats/:telefono', auth, whatsappController.obtenerMensajesChat);
router.post('/whatsapp/atencion-humana', auth, whatsappController.toggleAtencionHumana);
router.post('/whatsapp/difusion', auth, permitirRoles('admin', 'superadmin'), whatsappController.enviarDifusionMasiva);

module.exports = router;
