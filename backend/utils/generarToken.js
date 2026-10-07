const jwt = require('jsonwebtoken');

const generarToken = (usuario) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET no está configurado en las variables de entorno');
  }

  const token = jwt.sign(
    { 
      id: usuario._id, 
      nickname: usuario.nickname,
      rol: usuario.rol,
      referenciaId: usuario.referenciaId,
      tenantId: usuario.tenantId?._id ? String(usuario.tenantId._id) : (usuario.tenantId ? String(usuario.tenantId) : null)
    },
    secret,
    { expiresIn: '30d' }
  );
  return token;
};

module.exports = generarToken;