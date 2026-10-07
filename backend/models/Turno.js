const mongoose = require('mongoose');

const TurnoSchema = new mongoose.Schema({
  numero: { 
    type: String, 
    required: true,
    trim: true 
  },
  paciente: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Paciente',
    default: null 
  },
  nombrePaciente: { 
    type: String, 
    required: true, 
    trim: true 
  },
  medico: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'medico',
    default: null 
  },
  servicio: { 
    type: String, 
    required: true, 
    default: 'Consulta General',
    trim: true 
  },
  prioridad: { 
    type: String, 
    enum: ['alta', 'normal', 'preferencial'], 
    default: 'normal' 
  },
  estado: { 
    type: String, 
    enum: ['espera', 'llamando', 'atendiendo', 'completado', 'cancelado'], 
    default: 'espera' 
  },
  consultorio: { 
    type: String, 
    default: 'Consultorio 1',
    trim: true 
  },
  motivo: {
    type: String,
    default: ''
  },
  fecha: { 
    type: Date, 
    default: Date.now 
  },
  llamadoAt: {
    type: Date,
    default: null
  },
  completadoAt: {
    type: Date,
    default: null
  },
  creadoPor: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'usuario',
    default: null 
  }
}, {
  timestamps: true
});

TurnoSchema.index({ fecha: 1, estado: 1 });
TurnoSchema.index({ numero: 1 });

const tenantPlugin = require('../utils/tenantPlugin');
TurnoSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Turno', TurnoSchema);
