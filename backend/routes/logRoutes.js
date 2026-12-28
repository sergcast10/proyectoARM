// src/routes/log.routes.js
const express = require('express');
const router = express.Router();
const Log = require('../models/log');
const { permitirRoles } = require('../middleware/validar');

// Ruta para obtener logs paginados
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const { campo, valor } = req.query;
    const skip = (page - 1) * limit;
    let query = {};

    if (campo && valor) {
      query[campo] = new RegExp(valor, 'i');
    }

    const [logs, total] = await Promise.all([
      Log.find(query)
        .populate('userId', 'nickname email')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit),
      Log.countDocuments(query)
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

// Ruta para limpiar logs antiguos (solo admin / superadmin)
router.delete('/clear', permitirRoles('admin', 'superadmin'), async (req, res) => {
    try {
        await Log.deleteMany({});
        res.json({ message: 'Bitácora limpiada correctamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al limpiar bitácora' });
    }
});

module.exports = router;