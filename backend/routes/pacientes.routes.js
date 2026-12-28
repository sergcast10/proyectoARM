const express = require('express');
const router = express.Router();
const pacienteController = require('../controllers/pacienteController');
const auth = require('../middleware/validar');

router.get('/pacientes', auth, pacienteController.listaPacientes);
router.post('/pacientes/extraer-ine', auth, pacienteController.extraerDatosINE);
router.post('/pacientes/procesar-qr', auth, pacienteController.procesarQR);
router.get('/pacientes/consultar-curp/:curp', auth, pacienteController.consultarCurp);
router.post('/pacientes/lote', auth, pacienteController.crearPacientesLote);
router.post('/pacientes', auth, pacienteController.crearPaciente);
router.put('/pacientes/:id', auth, pacienteController.actualizarPaciente);
router.get('/pacientes/:id', auth, pacienteController.obtenerPacientePorId);
router.get('/pacientes/:id/historial-completo', auth, pacienteController.obtenerHistorialCompleto);
router.delete('/pacientes/:id', auth, pacienteController.eliminarPaciente);

module.exports = router;
