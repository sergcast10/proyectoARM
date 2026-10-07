const express = require('express');
const router = express.Router();
const farmacoController = require('../controllers/farmacoController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const { crearFarmacoSchema, registrarLoteSchema, ajustarStockSchema } = require('../validators/farmacoValidator');

router.get('/farmacos', auth, farmacoController.listarFarmacos);
router.get('/farmacos/resumen-inventario', auth, farmacoController.obtenerResumenInventario);
router.get('/farmacos/busqueda-inteligente', auth, farmacoController.busquedaInteligente);
router.get('/farmacos/localizar-externo', auth, farmacoController.localizarFarmacoExterno);
router.get('/farmacos/kardex', auth, farmacoController.obtenerKardex);
router.get('/farmacos/:id/kardex', auth, farmacoController.obtenerKardexFarmaco);
router.post('/farmacos', auth, validate(crearFarmacoSchema), farmacoController.crearFarmaco);
router.post('/farmacos/sync-ia', auth, farmacoController.syncFarmacosIA);
router.post('/farmacos/dispensar-receta', auth, farmacoController.dispensarReceta);
router.post('/farmacos/:id/lotes', auth, validate(registrarLoteSchema), farmacoController.registrarLote);
router.post('/farmacos/:id/ajuste-stock', auth, validate(ajustarStockSchema), farmacoController.ajustarStock);
router.put('/farmacos/:id', auth, farmacoController.actualizarFarmaco);
router.delete('/farmacos/:id', auth, farmacoController.eliminarFarmaco);

module.exports = router;
