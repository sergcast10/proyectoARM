const mongoose = require('mongoose');

const clienteSchema = new mongoose.Schema({
 
  nombre: { type: String, required: true, trim: true },
 
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: [/.+@.+\..+/, 'Correo electrónico inválido']
  },
  telefono: {
    type: String,
    required: true,
    trim: true,
    match: [/^\d{10}$/, 'Teléfono debe tener 10 dígitos']
  },
  direccion: { type: String, required: true, trim: true },
  tipoPago: { type: String, required: true, trim: true },
  rfc: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    match: [/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/, 'RFC inválido']
  },
  ocutarlTicket: { type: Boolean, default: false },
  metodoEnvio: { type: String, required: true, trim: true }
}, {
  timestamps: true
});

 

module.exports = mongoose.model('Cliente', clienteSchema);