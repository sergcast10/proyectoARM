// utils/logAction.js
const Log = require('../models/log');

const logAction = async ({ userId, nickname, action, req }) => {
  try {
    await Log.create({
      userId,
      nickname,
      action,
      ip: req.ip,
      userAgent: req.headers['user-agent']
    });
  } catch (err) {
    console.error('Error al registrar acción:', err);
  }
};

module.exports = logAction;