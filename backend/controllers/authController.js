const Usuario = require('../models/usuario');
const generarToken = require('../utils/generarToken');
const AuthValidator = require('../validators/authValidator');
const Log = require('../models/log');
const getClientIp = require('../utils/obtenerIp');

const login = async (req, res) => {
  // 📝 Validar campos de entrada
  const ip = getClientIp(req);
  const { error } = AuthValidator.login(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const usuario = await Usuario.findOne({ nickname: req.body.nickname });
    if (!usuario) return res.status(400).json({ error: 'Usuario no encontrado' });

    const passwordValida = await usuario.compararPassword(req.body.password);
    if (!passwordValida) return res.status(400).json({ error: 'Contraseña incorrecta' });

    const token = generarToken(usuario);

    // 📝 Registrar login
    await Log.create({
      userId: usuario._id,
      nickname: usuario.nickname,
      action: 'login',
      ip: ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ token });
  } catch (err) {
    console.error("Error en login:", err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { login };
