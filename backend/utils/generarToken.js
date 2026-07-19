const jwt = require('jsonwebtoken');

const generarToken = (usuario) => {
  if (!process.env.JWT_SECRET) {
    console.error('❌ ERROR: JWT_SECRET no definido al generar token');
  }
  console.log(`🔑 Generando token... Secret: ${process.env.JWT_SECRET ? 'Presente' : 'MISSING'} (${(process.env.JWT_SECRET || '').substring(0,3)}...)`);
  const token = jwt.sign(
    { 
      id: usuario._id, 
      nickname: usuario.nickname,
      rol: usuario.rol,
      referenciaId: usuario.referenciaId
    },
    process.env.JWT_SECRET || 'clave_secreta_pro_backend',
    { expiresIn: '30d' }
  );
  console.log(`🎟️ Token generado (prefijo): ${token.substring(0, 15)}...`);
  return token;
};

module.exports = generarToken;