const mongoose = require('mongoose');

const ResultadoSchema = new mongoose.Schema({
  folioOrden: {
    type: String,
    required: true,
    index: true
  },
  idMaquina: {
    type: String,
    required: true
  },
  paciente: {
    type: String, // Nombre del paciente para referencia rápida
    required: false
  },
  resultados: [{
    codigoPrueba: { type: String, required: true },
    nombrePrueba: { type: String, required: false },
    valor: { type: String, required: true },
    unidades: { type: String, required: false },
    rangoReferencia: { type: String, required: false },
    flag: { type: String, enum: ['Normal', 'Alto', 'Bajo', 'Crítico', 'H', 'L', 'N', 'PANIC'], default: 'Normal' }
  }],
  estado: {
    type: String,
    enum: ['PENDIENTE_VALIDACION', 'VALIDADO', 'CORREGIDO', 'RECHAZADO', 'ALERTA_CRITICA'],
    default: 'PENDIENTE_VALIDACION'
  },
  validadoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    default: null
  },
  fechaValidacion: {
    type: Date,
    default: null
  },
  rawOutput: {
    type: String, // Almacena el mensaje original por si acaso
    required: false
  }
}, {
  timestamps: true
});

const tenantPlugin = require('../utils/tenantPlugin');
ResultadoSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Resultado', ResultadoSchema);
