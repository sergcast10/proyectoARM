const express = require('express');
const router = express.Router();
const Log = require('../models/log');

// Ruta para obtener logs paginados
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      Log.find()
        .populate('userId', 'nickname email')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit),
      Log.countDocuments()
    ]);

    res.json({
      logs,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error al obtener logs:', error);
    res.status(500).json({ error: 'Error al obtener bitácora' });
  }
});

// Ruta para limpiar logs antiguos (opcional para admin)
router.delete('/clear', async (req, res) => {
    try {
        await Log.deleteMany({});
        res.json({ message: 'Bitácora limpiada correctamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al limpiar bitácora' });
    }
});

module.exports = router;
