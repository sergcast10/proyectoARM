const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  collectionName: { type: String, required: true },
  documentId: { type: mongoose.Schema.Types.ObjectId, required: true },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organizacion', required: false, index: true },
  action: { type: String, enum: ['CREATE', 'UPDATE', 'DELETE'], required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'usuario', required: false },
  oldData: { type: mongoose.Schema.Types.Mixed },
  newData: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now },
  ip: { type: String }
});

auditLogSchema.index({ collectionName: 1, documentId: 1 });
auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ tenantId: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
