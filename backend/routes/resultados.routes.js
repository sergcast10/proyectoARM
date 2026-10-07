const express = require('express');
const router = express.Router();
const resultadoController = require('../controllers/resultadoController');
const maquinaController = require('../controllers/maquinaController');
const auth = require('../middleware/validar');
const apiKeyAuth = require('../middleware/apiKeyMiddleware');

// Rutas para resultados de máquinas (Middleware & Dashboard)
router.post('/resultados/maquina', apiKeyAuth, resultadoController.recibirResultadoMaquina);
router.post('/resultados/extraer', auth, resultadoController.extraerDeTexto);
router.post('/resultados/hl7', auth, resultadoController.importarHL7);
router.get('/resultados', auth, resultadoController.listarResultados);
router.get('/resultados/portafolio/resumen', auth, resultadoController.getResumenPortafolio);
router.get('/resultados/historial/:paciente', auth, resultadoController.listarHistorialPaciente);
router.get('/resultados/:id/pdf', auth, resultadoController.descargarPDF);
router.get('/resultados/vistaprevia/:id', auth, resultadoController.vistaPreviaPDF);
router.put('/resultados/:id/validar', auth, resultadoController.validarResultado);

// Rutas para monitoreo de procesos de máquinas
router.get('/procesos/activos', auth, resultadoController.listarProcesosActivos);
router.get('/procesos/worklist', apiKeyAuth, resultadoController.obtenerWorklist);
router.post('/procesos/iniciar', auth, resultadoController.iniciarProceso);
router.put('/procesos/:id/progreso', auth, resultadoController.actualizarProgreso);

// Rutas de Detección Dinámica de Analizadores en Tiempo Real (LIS)
router.get('/equipos/detectados', auth, resultadoController.obtenerEquiposDetectados);
router.get('/equipos/info-servidor', auth, resultadoController.obtenerInfoServidor);
router.post('/equipos/escanear-red', auth, resultadoController.escanearRedLAN);
router.post('/equipos/probar-conexion', auth, resultadoController.probarYConectarEquipo);
router.post('/equipos/conectar', auth, resultadoController.conectarEquipo);
router.delete('/equipos/:id', auth, resultadoController.desconectarEquipo);

// Rutas para integración de maquinaria (LIS - Extracción y Selección)
router.get('/maquina/extraer', auth, maquinaController.extrarDatosMaquina);
router.post('/maquina/importar-reporte', auth, maquinaController.importarParametrosReporte);

module.exports = router;
