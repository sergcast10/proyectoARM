// utils/logAction.js
const mongoose = require('mongoose');
const Log = require('../models/log');
const obtenerIp = require('./obtenerIp');

/**
 * Registra una acción en la bitácora y notifica vía socket.io
 * @param {Object} params
 * @param {string} [params.userId] - ID del usuario
 * @param {string} [params.tenantId] - ID del tenant
 * @param {string} [params.nickname] - Nickname del usuario
 * @param {string} params.action - Descripción de la acción
 * @param {Object} [params.req] - Objeto request de Express (opcional para IP/UA/tenant/usuario)
 * @param {Object} [params.io] - Instancia de Socket.io (opcional)
 */
const logAction = async ({ userId, tenantId, nickname, action, req, io }) => {
  try {
    const resolvedUserId = userId ?? req?.user?.id ?? req?.usuario?.id;
    const resolvedTenantId = tenantId ?? req?.tenantId ?? req?.user?.tenantId ?? req?.usuario?.tenantId;
    const resolvedNickname = nickname ?? req?.user?.nickname ?? req?.usuario?.nickname ?? 'Sistema';

    const logData = {
      nickname: resolvedNickname,
      action: action || 'Acción desconocida',
      timestamp: new Date(),
      ip: obtenerIp(req),
      userAgent: req?.headers?.['user-agent'] || 'N/A'
    };

    if (resolvedTenantId) {
      logData.tenantId = resolvedTenantId;
    }

    // Validar si el userId es un ObjectId de MongoDB válido
    if (resolvedUserId && mongoose.Types.ObjectId.isValid(resolvedUserId)) {
      logData.userId = resolvedUserId;
    }

    // 1. Guardar en Base de Datos
    const newLog = await Log.create(logData);

    // 2. Notificar vía Socket.io de forma segmentada por Tenant
    if (io) {
      const payload = {
        ...logData,
        _id: newLog._id
      };
      if (resolvedTenantId) {
        io.to(`tenant:${resolvedTenantId}`).emit('new-activity', payload);
      } else {
        io.emit('new-activity', payload);
      }
    }

  } catch (err) {
    console.error('❌ Error crítico en logAction:', err.message);
  }
};

module.exports = logAction;
