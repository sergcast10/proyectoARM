const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/clienteController');
const auth = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const clienteSchema = require('../validators/clienteValidator');

router.get('/clientes/export/excel', auth, clienteController.exportarExcel);
router.get('/clientes/template/excel', auth, clienteController.descargarPlantilla);
router.get('/clientes', auth, clienteController.listaClientes);
router.post('/clientes', auth, validate(clienteSchema), clienteController.crearCliente);
router.put('/clientes/:id', auth, validate(clienteSchema), clienteController.actualizarCliente);
router.delete('/clientes/:id', auth, clienteController.eliminarCliente);

module.exports = router;
