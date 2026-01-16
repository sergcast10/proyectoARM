const mongoose = require('mongoose');
 
const medicoSchema = new mongoose.Schema({
  idMedico: { type: mongoose.Schema.Types.ObjectId, auto: true },
  nombre: { type: String, required: true },
  especialidad: { type: String, required: true },
  cedulaProfesional: { type: String, trim: true },
  telefono: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true },
  direccionConsultorio: { type: String, trim: true },
  porcentajeComision: { type: Number, default: 0, min: 0, max: 100 },
  activo: { type: Boolean, default: true },
  fechaCreacion: { type: Date, default: Date.now },
  fechaActualizacion: { type: Date, default: Date.now },
});

module.exports = mongoose.model('medico', medicoSchema);