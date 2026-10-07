const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const usuarioSchema = require('../validators/usuarioValidator');

router.get('/usuarios', auth, permitirRoles('superadmin', 'admin'), usuarioController.obtenerUsuarios);
router.post('/usuarios', auth, permitirRoles('superadmin', 'admin'), validate(usuarioSchema), usuarioController.crearUsuario);
router.put('/usuarios/:id', auth, usuarioController.actualizarUsuario);
router.delete('/usuarios/:id', auth, permitirRoles('superadmin', 'admin'), usuarioController.eliminarUsuario);

module.exports = router;
