const jwt = require('jsonwebtoken');

// Middleware para validar el token JWT
const validarToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader) {
    // Limpiar prefijo 'Bearer ' sin importar mayúsculas o repeticiones
    token = authHeader.replace(/^(Bearer\s+)+/i, '').trim();
  } else if (req.query?.token) {
    token = String(req.query.token).replace(/^(Bearer\s+)+/i, '').trim();
  }
  
  if (!token) {
    console.warn(`🛑 Acceso denegado: Token no proporcionado para [${req.method}] ${req.originalUrl}`);
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('❌ ERROR CRÍTICO: JWT_SECRET no configurado en variables de entorno');
      return res.status(500).json({ error: 'Configuración interna de seguridad incompleta en el servidor' });
    }
    const payload = jwt.verify(token, secret, { clockTolerance: 10 });
    req.usuario = payload;
    req.user = payload; // Para compatibilidad
    req.isSuperAdmin = payload.rol === 'superadmin';
    const headerTenant = req.headers['x-tenant-id'];
    
    // 🛡️ Auto-sanación de Tenant para Superadmin:
    // Si la cabecera viene con un tenant viejo o inexistente, verificar contra BD
    const Organizacion = require('../models/Organizacion');
    let tenantIdFinal = payload.tenantId || null;
    if (req.isSuperAdmin && headerTenant) {
      try {
        const existe = await Organizacion.exists({ _id: headerTenant, activo: true });
        if (existe) {
          tenantIdFinal = headerTenant;
        }
      } catch (_) {}
    }

    // Si el tenant está huérfano en la base de datos, asociar a la clínica activa principal
    if (req.isSuperAdmin && tenantIdFinal) {
      try {
        const orgValida = await Organizacion.exists({ _id: tenantIdFinal, activo: true });
        if (!orgValida) {
          const primeraOrg = await Organizacion.findOne({ activo: true });
          if (primeraOrg) tenantIdFinal = primeraOrg._id;
        }
      } catch (_) {}
    } else if (req.isSuperAdmin && !tenantIdFinal) {
      try {
        const primeraOrg = await Organizacion.findOne({ activo: true });
        if (primeraOrg) tenantIdFinal = primeraOrg._id;
      } catch (_) {}
    }

    req.tenantId = tenantIdFinal;

    const { runWithTenant } = require('../utils/tenantContext');
    const verificarMembresia = require('./verificarMembresia');
    return runWithTenant(req.tenantId, () => {
      verificarMembresia(req, res, next);
    });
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

// Middleware para restringir acceso según rol de usuario
const permitirRoles = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario || !req.usuario.rol) {
      return res.status(403).json({ error: 'Acceso denegado: Usuario no autenticado o sin rol asignado' });
    }
    const userRole = req.usuario.rol.toLowerCase();
    const rolesNormalizados = rolesPermitidos.map(r => r.toLowerCase());
    
    if (!rolesNormalizados.includes(userRole)) {
      return res.status(403).json({ error: `Acceso denegado: El rol '${req.usuario.rol}' no tiene permisos para esta acción` });
    }
    next();
  };
};

// Middleware opcional (permite el paso si no hay token, ej: Kiosco autoservicio)
const validarTokenOpcional = (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader) {
    token = authHeader.replace(/^(Bearer\s+)+/i, '').trim();
  } else if (req.query?.token) {
    token = String(req.query.token).replace(/^(Bearer\s+)+/i, '').trim();
  }

  if (!token) {
    req.usuario = null;
    req.user = null;
    return next();
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return next();
    const payload = jwt.verify(token, secret, { clockTolerance: 10 });
    req.usuario = payload;
    req.user = payload;
    req.isSuperAdmin = payload.rol === 'superadmin';
    const headerTenant = req.headers['x-tenant-id'];
    req.tenantId = (req.isSuperAdmin && headerTenant) ? headerTenant : (payload.tenantId || null);

    const { runWithTenant } = require('../utils/tenantContext');
    const verificarMembresia = require('./verificarMembresia');
    return runWithTenant(req.tenantId, () => {
      verificarMembresia(req, res, next);
    });
  } catch (error) {
    req.usuario = null;
    req.user = null;
    next();
  }
};

module.exports = validarToken;
module.exports.validarToken = validarToken;
module.exports.validarTokenOpcional = validarTokenOpcional;
module.exports.permitirRoles = permitirRoles;