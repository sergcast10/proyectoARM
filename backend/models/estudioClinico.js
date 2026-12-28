const mongoose = require('mongoose');

const ParametroSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  unidad: { type: String, default: '' },
  valorReferenciaMin: { type: Number, default: null },
  valorReferenciaMax: { type: Number, default: null },
  valorReferenciaTexto: { type: String, default: '' }
}, { _id: false });

const EstudioClinicoSchema = new mongoose.Schema({
  codigoEstudio: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  nombreAnalisis: {
    type: String,    
    required: true,
    trim: true
  },
  area: {
    type: String,
    default: 'Química Clínica',
    trim: true
  },
  tipoMuestra: {
    type: String,
    default: 'Sangre Total (EDTA)',
    trim: true
  },
  descripcion: {
    type: String,
    default: ''
  },
  parametros: [ParametroSchema],
  // Paciente asignado y contacto WhatsApp para la ficha técnica
  pacienteNombre: {
    type: String,
    default: '',
    trim: true
  },
  pacienteTelefono: {
    type: String,
    default: '',
    trim: true
  },
  pacienteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paciente',
    default: null
  },
  ordenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Orden',
    default: null
  },
  folioOrden: {
    type: String,
    default: '',
    trim: true
  },
  servicioOrigen: {
    type: String,
    default: '',
    trim: true
  },
  // Campos de compatibilidad comercial (opcionales)
  precio: {
    type: Number,
    default: 0
  },
  iva: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { getters: true }
});

const tenantPlugin = require('../utils/tenantPlugin');
EstudioClinicoSchema.plugin(tenantPlugin);

module.exports = mongoose.model('EstudioClinico', EstudioClinicoSchema);