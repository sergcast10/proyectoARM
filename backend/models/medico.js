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
  cedulaEspecialidad: { type: String, trim: true },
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

  // 🔒 SAT e.firma y Antifraude (MEDIXTAL Bloque 1 MVP)
  eFirmaVinculada: { type: Boolean, default: false },
  eFirmaRFC: { type: String, uppercase: true, trim: true },
  eFirmaNumeroCertificado: { type: String, trim: true },
  eFirmaFechaVinculacion: { type: Date },
  eFirmaValidoHasta: { type: Date },
  fotografiaIdentificacionUrl: { type: String, trim: true },

  activo: { type: Boolean, default: true },
  fechaCreacion: { type: Date, default: Date.now },
  fechaActualizacion: { type: Date, default: Date.now },
});

// 🧹 Sanitizar campos opcionales para evitar colisiones con índices únicos sparse (vacío "" vs undefined)
medicoSchema.pre('validate', function(next) {
  const camposOpcionales = [
    'curp', 'rfc', 'email', 'cedulaProfesional', 'cedulaEspecialidad',
    'telefono', 'codigoPostal', 'claveEntidadFederativa', 'direccionConsultorio',
    'calle', 'numeroExterior', 'numeroInterior', 'colonia'
  ];

  camposOpcionales.forEach(campo => {
    if (this[campo] !== undefined && (this[campo] === null || (typeof this[campo] === 'string' && this[campo].trim() === ''))) {
      this[campo] = undefined;
    }
  });

  next();
});

const tenantPlugin = require('../utils/tenantPlugin');
medicoSchema.plugin(tenantPlugin);

module.exports = mongoose.model('medico', medicoSchema);