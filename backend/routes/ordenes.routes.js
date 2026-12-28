const express = require('express');
const router = express.Router();
const ordenesController = require('../controllers/ordenesController');
const auth = require('../middleware/validar');

router.get('/ordenes/export/excel', auth, ordenesController.exportarExcel);
router.get('/ordenes/template/excel', auth, ordenesController.descargarPlantilla);
router.get('/ordenes', auth, ordenesController.obtenerOrdenes);
router.post('/ordenes', auth, ordenesController.crearOrden);
router.put('/ordenes/:id', auth, ordenesController.actualizarOrden);
router.delete('/ordenes/:id', auth, ordenesController.eliminarOrden);
router.get('/ordenes/filtrar-servicios', auth, ordenesController.filtrarServiciosOrdenados);
router.get('/ordenes/:id/resultados', auth, ordenesController.obtenerResultadosDeOrden);
router.post('/ordenes/:id/resultados', auth, ordenesController.guardarResultadosOrden);
router.patch('/ordenes/:id/estado', auth, ordenesController.actualizarEstadoOrden);

module.exports = router;
