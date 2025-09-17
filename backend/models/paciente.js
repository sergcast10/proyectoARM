const mongoose = require('mongoose');

const pacienteSchema = new mongoose.Schema({
  cliente: new mongoose.Schema({
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'Cliente', required: false },
    nombre: { type: String, required: true }
  }, { _id: false }),
  nombre: { type: String, required: true, trim: true },
  apellido: { type: String, required: true, trim: true },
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
  email: { type: String, trim: true, lowercase: true, match: [/.+@.+\..+/, 'Correo inválido'] },
  padreTutor: { type: String, trim: true },
  comentarios: { type: String, trim: true },
  ofertas: { type: Boolean, default: false },
  activo: { type: Boolean, default: true }
}, {
  timestamps: true,
  strict: false
});

module.exports = mongoose.model('Paciente', pacienteSchema);
 