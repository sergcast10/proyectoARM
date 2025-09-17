const express = require('express');
const router = express.Router();
const usuario = require('../models/usuario'); // modelo que ya compartiste

router.post('/login', async (req, res) => {
  const { nickname } = req.body;

  try 
  {
    const user = await usuario.findOne({ nickname, activo: true });
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado o inactivo' });

    res.json({ message: 'Login exitoso', user });
  } 
  catch (err) 
  {
    console.error(err);
    res.status(500).json({ message: 'Error en servidor' });
  }
});

module.exports = router;