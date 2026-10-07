const mongoose = require('mongoose');

const ProcesoMaquinaSchema = new mongoose.Schema({
  idMaquina: {
    type: String,
    required: true
  },
  folioOrden: {
    type: String,
    required: false
  },
  paciente: {
    type: String,
    required: true
  },
  analisis: {
    type: String,
    default: 'Análisis General'
  },
  progreso: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  parametrosSolicitados: [{
    codigo: String,
    nombre: String,
    unidad: String,
    low: Number,
    high: Number
  }],
  tiempoEstimado: {
    type: Number, // Tiempo en segundos
    default: 0
  },
  estado: {
    type: String,
    enum: ['PENDIENTE', 'INICIADO', 'ANALIZANDO', 'COMPLETADO', 'ERROR'],
    default: 'PENDIENTE'
  }
}, {
  timestamps: true
});

const tenantPlugin = require('../utils/tenantPlugin');
ProcesoMaquinaSchema.plugin(tenantPlugin);

module.exports = mongoose.model('ProcesoMaquina', ProcesoMaquinaSchema);
