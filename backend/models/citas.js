const mongoose = require('mongoose');

const CitaSchema = new mongoose.Schema({
  paciente: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: false, default: null },
  pacienteNombre: { type: String, default: '', trim: true },
  pacienteTelefono: { type: String, default: '', trim: true },
  medico: { type: mongoose.Schema.Types.ObjectId, ref: 'medico', required: true },
  
  fechaHora: { type: Date, required: true },
  motivoVisita: { type: String, required: true, trim: true },
  
  estado: { 
    type: String, 
    enum: ['pendiente', 'confirmada', 'cancelada', 'atendida'], 
    default: 'pendiente' 
  },
  
  observaciones: { type: String, default: '' },
  recordatorio24hEnviado: { type: Boolean, default: false },
  
  creadaPor: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'usuario',
    required: true 
  }
}, {
  timestamps: true
});

CitaSchema.index({ medico: 1, fechaHora: 1 });
CitaSchema.index({ paciente: 1 });

const tenantPlugin = require('../utils/tenantPlugin');
CitaSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Cita', CitaSchema);
