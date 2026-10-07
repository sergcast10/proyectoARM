const express = require('express');
const router = express.Router();
const multer = require('multer');
const importController = require('../controllers/importController');

// Multer configuration for memory storage
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: { 
        fileSize: 10 * 1024 * 1024 // 🛡️ Máximo 10 MB para prevenir saturación de memoria RAM
    },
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
router.post('/ordenes', upload.single('file'), importController.importOrdenes);
router.post('/medicos', upload.single('file'), importController.importMedicos);
router.post('/validar', upload.single('file'), importController.validateColumns);

// Dynamic dispatcher endpoint for ImportModal (/api/import/ejecutar)
router.post('/ejecutar', upload.single('file'), (req, res, next) => {
    const type = req.body.type || req.query.type;
    if (type === 'clientes') {
        return importController.importClientes(req, res, next);
    } else if (type === 'pacientes') {
        return importController.importPacientes(req, res, next);
    } else if (type === 'ordenes') {
        return importController.importOrdenes(req, res, next);
    } else if (type === 'medicos') {
        return importController.importMedicos(req, res, next);
    } else {
        return res.status(400).json({ error: `Tipo de importación inválido: ${type}` });
    }
});

module.exports = router;
