// models/log.js
const mongoose = require('mongoose');
 
const logSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'usuario', required: false }, // Opcional para registros del sistema o anónimos
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizacion', required: false, index: true },
  nickname: { type: String, default: 'Sistema' },
  action: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  ip: { type: String, default: '0.0.0.0' },
  userAgent: { type: String, default: 'Unknown' }
});

// 🚀 Índices para optimizar consultas de bitácora
logSchema.index({ timestamp: -1 });
logSchema.index({ userId: 1 });
logSchema.index({ tenantId: 1, timestamp: -1 });

module.exports = mongoose.models.log || mongoose.model('log', logSchema);