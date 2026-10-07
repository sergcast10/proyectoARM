const mongoose = require('mongoose');

const pacienteSchema = new mongoose.Schema({
  cliente: new mongoose.Schema({
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'Cliente', required: false },
    nombre: { type: String, required: false }
  }, { _id: false }),
  nombre: { type: String, required: true, trim: true },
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
  genero: { type: String, enum: ['Masculino', 'Femenino', 'Otro'], required: true },
  fechaNacimiento: {type: Date,required: true,validate: {
    validator: function (value) {
      return value instanceof Date && !isNaN(value) && value <= new Date();
    },
    message: 'La fecha de nacimiento no puede ser futura'
  }
},
  telefono: { type: String, trim: true, match: [/^\d{10}$/, 'Teléfono inválido'] },
  direccion: { type: String, trim: true },
  entidadFederativa: { type: String, trim: true }, // Catálogo INEGI
  municipio: { type: String, trim: true }, // Catálogo INEGI
  email: { type: String, trim: true, lowercase: true, match: [/.+@.+\..+/, 'Correo inválido'] },
  padreTutor: { type: String, trim: true },
  comentarios: { type: String, trim: true },
  ofertas: { type: Boolean, default: false },
  activo: { type: Boolean, default: true }
}, {
  timestamps: true,
  strict: false
});

// 🧹 Sanitizar campos opcionales para evitar colisiones con índices únicos sparse (vacío "" vs undefined)
pacienteSchema.pre('validate', function(next) {
  const camposOpcionales = [
    'curp', 'email', 'telefono', 'direccion', 'entidadFederativa',
    'municipio', 'padreTutor', 'comentarios', 'apellidoMaterno'
  ];

  camposOpcionales.forEach(campo => {
    if (this[campo] !== undefined && (this[campo] === null || (typeof this[campo] === 'string' && this[campo].trim() === ''))) {
      this[campo] = undefined;
    }
  });

  next();
});

// 🚀 Índices para búsquedas rápidas de pacientes
pacienteSchema.index({ nombre: 1 });
pacienteSchema.index({ apellidoPaterno: 1 });
pacienteSchema.index({ email: 1 });

const auditPlugin = require('../utils/auditPlugin');
const tenantPlugin = require('../utils/tenantPlugin');
pacienteSchema.plugin(auditPlugin);
pacienteSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Paciente', pacienteSchema);
 