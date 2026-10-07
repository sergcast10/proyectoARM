const express = require('express');
const router = express.Router();
const suscripcionController = require('../controllers/suscripcionController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const { simularPagoSchema, cambiarPlanSchema } = require('../validators/suscripcionValidator');

router.get('/suscripcion/estado', auth, suscripcionController.obtenerEstado);
router.post('/suscripcion/simular-pago', auth, validate(simularPagoSchema), suscripcionController.simularPago);
router.post('/suscripcion/simular-estado', auth, suscripcionController.simularEstado);
router.put('/suscripcion/cambiar-plan', auth, validate(cambiarPlanSchema), suscripcionController.cambiarPlan);
router.post('/suscripcion/webhook', suscripcionController.webhookPasarela); // Webhook público de pasarela

module.exports = router;
