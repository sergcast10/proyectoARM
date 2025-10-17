const mongoose = require('mongoose');
 
const medicoSchema = new mongoose.Schema({
  idMedico: { type: mongoose.Schema.Types.ObjectId, auto: true },
  nombre: { type: String, required: true },
  especialidad: { type: String },
  telefono: { type: String },
  email: { type: String },
  activo: { type: Boolean, default: true },
  // cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'cliente', required: true },
  fechaCreacion: { type: Date, default: Date.now },
  fechaActualizacion: { type: Date, default: Date.now },
});

module.exports = mongoose.model('medico', medicoSchema);