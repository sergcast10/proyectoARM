const mongoose = require('mongoose');

const WhatsAppMensajeSchema = new mongoose.Schema({
  telefono: {
    type: String,
    required: true,
    index: true,
    trim: true
  },
  nombreContacto: {
    type: String,
    trim: true,
    default: ''
  },
  direccion: {
    type: String,
    enum: ['entrante', 'saliente'],
    required: true
  },
  emisor: {
    type: String,
    enum: ['paciente', 'bot', 'asesor', 'sistema'],
    default: 'paciente'
  },
  usuarioAsesor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'usuario',
    default: null
  },
  mensaje: {
    type: String,
    required: true,
    trim: true
  },
  tipoMensaje: {
    type: String,
    enum: ['texto', 'documento', 'imagen', 'audio'],
    default: 'texto'
  },
  archivoUrl: {
    type: String,
    default: ''
  },
  leido: {
    type: Boolean,
    default: false
  },
  atencionHumanaActiva: {
    type: Boolean,
    default: false
  },
  pausaBotHasta: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

WhatsAppMensajeSchema.index({ telefono: 1, createdAt: -1 });
WhatsAppMensajeSchema.index({ leido: 1, direccion: 1 });

const tenantPlugin = require('../utils/tenantPlugin');
WhatsAppMensajeSchema.plugin(tenantPlugin);

module.exports = mongoose.model('WhatsAppMensaje', WhatsAppMensajeSchema);
