const mongoose = require('mongoose');
 
const medicoSchema = new mongoose.Schema({
  idMedico: { type: mongoose.Schema.Types.ObjectId, auto: true },
  nombre: { type: String, required: true },
  apellidoPaterno: { type: String, required: true, trim: true },
  apellidoMaterno: { type: String, trim: true },
  curp: { 
    type: String, 
    unique: true, 
    sparse: true, 
    uppercase: true,
    trim: true,
    match: [/^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/, 'CURP no tiene un formato válido']
  },
  rfc: { type: String, trim: true, uppercase: true },
  especialidad: { type: String, required: true },
  cedulaProfesional: { type: String, trim: true },
  telefono: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true },
  direccionConsultorio: { type: String, trim: true },
  calle: { type: String, trim: true },
  numeroExterior: { type: String, trim: true },
  numeroInterior: { type: String, trim: true },
  colonia: { type: String, trim: true },
  codigoPostal: { type: String, trim: true, match: [/^\d{5}$/, 'CP debe ser de 5 dígitos'] },
  claveEntidadFederativa: { type: String, trim: true }, // Clave INEGI (ej. 09)
  porcentajeComision: { type: Number, default: 0, min: 0, max: 100 },
  activo: { type: Boolean, default: true },
  fechaCreacion: { type: Date, default: Date.now },
  fechaActualizacion: { type: Date, default: Date.now },
});

module.exports = mongoose.model('medico', medicoSchema);