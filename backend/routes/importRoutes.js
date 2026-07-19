const express = require('express');
const router = express.Router();
const multer = require('multer');
const importController = require('../controllers/importController');

// Multer configuration for memory storage
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.includes('excel') || file.mimetype.includes('spreadsheetml')) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos Excel (.xlsx)'), false);
        }
    }
});

// Import endpoints
router.post('/clientes', upload.single('file'), importController.importClientes);
router.post('/pacientes', upload.single('file'), importController.importPacientes);
router.post('/validar', upload.single('file'), importController.validateColumns);

module.exports = router;
