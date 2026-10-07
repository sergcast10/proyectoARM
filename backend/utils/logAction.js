// utils/logAction.js
const Log = require('../models/log');

/**
 * Registra una acción en la bitácora y notifica vía socket.io
 * @param {Object} params
 * @param {string} params.userId - ID del usuario
 * @param {string} params.nickname - Nickname del usuario
 * @param {string} params.action - Descripción de la acción
 * @param {Object} params.req - Objeto request de Express (opcional para IP/UA)
 * @param {Object} params.io - Instancia de Socket.io (opcional)
 */
const logAction = async ({ userId, nickname, action, req, io }) => {
  try {
    const mongoose = require('mongoose');
    
    const logData = {
      nickname: nickname || 'Sistema',
      action: action || 'Acción desconocida',
      timestamp: new Date(),
      ip: req?.ip || 'N/A',
      userAgent: req?.headers ? req.headers['user-agent'] : 'N/A'
    };

    // Validar si el userId es un ObjectId de MongoDB válido
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      logData.userId = userId;
    }

    // 1. Guardar en Base de Datos
    const newLog = await Log.create(logData);

    // 2. Notificar vía Socket.io de forma segmentada por Tenant
    if (io) {
      const payload = {
        ...logData,
        _id: newLog._id
      };
      const tenantId = req?.tenantId || req?.user?.tenantId;
      if (tenantId) {
        io.to(`tenant:${tenantId}`).emit('new-activity', payload);
      } else {
        io.emit('new-activity', payload);
      }
    }

  } catch (err) {
    console.error('❌ Error crítico en logAction:', err.message);
  }
};

module.exports = logAction;
