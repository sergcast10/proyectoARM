const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const organizacionController = require('../controllers/organizacionController');
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');
const validate = require('../middleware/validateMiddleware');
const { crearOrganizacionSchema, actualizarOrganizacionSchema } = require('../validators/organizacionValidator');

router.get('/organizaciones/mi-clinica', auth, organizacionController.obtenerMiOrganizacion);
router.put('/organizaciones/mi-clinica', auth, upload.single('logo'), validate(actualizarOrganizacionSchema), organizacionController.actualizarMiOrganizacion);
router.get('/organizaciones', auth, permitirRoles('superadmin'), organizacionController.listarOrganizaciones);
router.post('/organizaciones', auth, permitirRoles('superadmin'), upload.single('logo'), validate(crearOrganizacionSchema), organizacionController.crearOrganizacion);
router.patch('/organizaciones/:id/estado', auth, permitirRoles('superadmin'), organizacionController.cambiarEstadoOrganizacion);

module.exports = router;
