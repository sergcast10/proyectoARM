// src/routes/log.routes.js
const express = require('express');
const router = express.Router();
const Log = require('../models/log'); // Ajusta la ruta según tu estructura

router.get('/', async (req, res) => {
  try {
    const logs = await Log.find().sort({ timestamp: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener logs' });
  }
});

module.exports = router;