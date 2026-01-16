// models/Cliente.js
const mongoose = require('mongoose');
 

const clienteSchema = new mongoose.Schema({

  activo: { type: Boolean, default: true },
  nombre: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, match: [/.+@.+\..+/, 'Correo electrónico inválido']},
  telefono: { type: String, required: true, trim: true, match: [/^\d{10}$/, 'Teléfono debe tener 10 dígitos']},

  calle: { type: String, required: true, trim: true },
  ciudad: { type: String, required: false, trim: true },
  pais: { type: String, required: false, trim: true },
  colonia: { type: String, required: false, trim: true },
  codigoPostal: { type: String, required: false, trim: true },
  
  tipoPago: { type: String, required: true, trim: true },
  rfc: {type: String,required: true,uppercase: true,trim: true,
    match: [/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/, 'RFC inválido']
  },

  // Nueva estructura para múltiples cuentas/tarjetas
  cuentasBancarias: [{
    tipo: { type: String, enum: ['Cuenta', 'Tarjeta Débito', 'Tarjeta Crédito'], required: true },
    banco: { type: String, required: true },
    numero: { type: String, required: true }
  }],
  
  cfdi: { type: String, required: false, trim: true },
  ticket: { type: String, required: false, trim: true },

  ocutarlTicket: { type: Boolean, default: false },
  metodoEnvio: { type: String, required: true, trim: true }
}, {
  timestamps: true
});
 

module.exports = mongoose.model('Cliente', clienteSchema);