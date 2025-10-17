const Usuario = require('../models/usuario');
const generarToken = require('../utils/generarToken');
const AuthValidator = require('../validators/authValidator');
const Log = require('../models/log');
const getClientIp = require('../utils/obtenerIp');

const login = async (req, res) => {
  const ip = getClientIp(req);
  console.log('🧪 Intento de login desde IP:', ip);

  // 🛡️ Validación de entrada
  const { error } = AuthValidator.login(req.body);
  if (error) 
  {
    console.warn('🔴 Validación fallida:', error.details[0].message);
    return res.status(400).json({ error: error.details[0].message });
  }

  try 
  {
    console.log('🧪 Buscando usuario...');
    const usuario = await Usuario.findOne({ nickname: req.body.nickname });

    if (!usuario) 
    {
      console.warn('🔴 Usuario no encontrado:', req.body.nickname);
      return res.status(400).json({ error: 'Usuario no encontrado' });
    }

    console.log('🧪 Validando contraseña...');
    const passwordValida = await usuario.compararPassword(req.body.password);

    if (!passwordValida) 
    {
      console.warn('🔴 Contraseña incorrecta para:', req.body.nickname);
      return res.status(400).json({ error: 'Contraseña incorrecta' });
    }

    console.log('🧪 Generando token...');
    const token = generarToken(usuario);

    console.log('🧪 Registrando login...');
    await Log.create({
      userId: usuario._id,
      nickname: usuario.nickname,
      action: 'login',
      ip: ip,
      userAgent: req.headers['user-agent']
    });

    console.log('✅ Login exitoso para:', usuario.nickname);
    res.json({ token });
  }
  
  catch (err) 
  {
    console.error('❌ Error interno en login:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { login };