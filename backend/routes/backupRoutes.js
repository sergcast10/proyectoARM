const express = require('express');
const router = express.Router();
const multer = require('multer');
const backupController = require('../controllers/backupController');
const auth = require('../middleware/validar');
const { permitirRoles } = require('../middleware/validar');

// Configuración de multer en memoria para subida de archivo de respaldo (límite 100MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

// Todas las rutas de backup requieren autenticación y rol de administrador
router.use(auth);
router.use(permitirRoles('admin', 'superadmin'));

// 📊 Métricas de Base de Datos
router.get('/stats', backupController.obtenerEstadisticas);

// 📜 Listar copias de seguridad en servidor
router.get('/list', backupController.listarBackups);

// 💾 Crear nueva copia de seguridad
router.post('/create', backupController.crearBackup);

// 📥 Descargar archivo de copia de seguridad
router.get('/download/:filename', backupController.descargarBackup);

// 🔄 Restaurar base de datos (por archivo subido o por nombre de archivo existente)
router.post('/restore', upload.single('backupFile'), backupController.restaurarBackup);

// 🗑️ Eliminar copia de seguridad del servidor
router.delete('/:filename', backupController.eliminarBackup);

module.exports = router;
