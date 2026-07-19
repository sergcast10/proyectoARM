const jwt = require('jsonwebtoken');
// Middleware para validar el token JWT
module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    console.warn(`🛑 Acceso denegado: Token no proporcionado para [${req.method}] ${req.originalUrl}`);
    console.warn('Headers recibidos:', JSON.stringify(req.headers, null, 2));
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'clave_secreta_pro_backend';
    console.log(`🔍 Validando token... Secret: ${process.env.JWT_SECRET ? 'Presente' : 'MISSING'} (${secret.substring(0,3)}...)`);
    console.log(`🎟️ Token recibido (prefijo): ${token.substring(0, 15)}...`);
    const payload = jwt.verify(token, secret, { clockTolerance: 86400 });
    req.usuario = payload;
    req.user = payload; // Para compatibilidad
    next();
  } catch (error) {
    console.error(`❌ Error de validación JWT para ${req.originalUrl}:`, error.message);
    if (error.name === 'TokenExpiredError') {
      console.warn('⏰ El token ha expirado. Fecha de expiración:', error.expiredAt);
    } else if (error.name === 'JsonWebTokenError') {
      console.warn('🛡️ Error de firma o formato JWT:', error.message);
    }
    res.status(403).json({ error: 'Token inválido o expirado', detail: error.message });
  }
};