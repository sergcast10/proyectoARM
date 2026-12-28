const express = require('express');
const router = express.Router();
const citasController = require('../controllers/citasController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const { crearCitaSchema, cambiarEstadoCitaSchema, reprogramarCitaSchema } = require('../validators/citasValidator');

router.get('/citas/hoy', auth, citasController.obtenerCitasHoy);
router.get('/citas/medico/:medicoId/historial', auth, citasController.obtenerHistorialPorMedico);
router.get('/citas/medico/historial', auth, citasController.obtenerHistorialPorMedico);
router.post('/citas', auth, validate(crearCitaSchema), citasController.crearCita);
router.get('/citas', auth, citasController.listarCitas);
router.put('/citas/:id/estado', auth, validate(cambiarEstadoCitaSchema), citasController.cambiarEstadoCita);
router.put('/citas/:id/reprogramar', auth, validate(reprogramarCitaSchema), citasController.reprogramarCita);
router.post('/citas/medico/:medicoId/agenda-whatsapp', auth, citasController.enviarAgendaDoctor);
router.post('/citas/agenda-whatsapp', auth, citasController.enviarAgendaDoctor);
router.post('/citas/:id/notificar-whatsapp', auth, citasController.reenviarNotificacionWhatsApp);
router.post('/citas/medico/:medicoId/imprevisto-whatsapp', auth, citasController.notificarImprevisto);
router.post('/citas/imprevisto-whatsapp', auth, citasController.notificarImprevisto);

module.exports = router;
