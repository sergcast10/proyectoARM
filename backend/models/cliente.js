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
  codigoPostal: { type: String, required: true, trim: true }, // Obligatorio para CFDI 4.0
  estado: { type: String, required: false, trim: true },
  
  tipoPago: { type: String, required: true, trim: true },
  rfc: {type: String,required: true,uppercase: true,trim: true,
    match: [/^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/, 'RFC inválido']
  },

  // ✅ Campos obligatorios para CFDI 4.0
  regimenFiscal: { 
    type: String, 
    required: true, 
    trim: true,
    default: '601' // General de Ley Personas Morales como default
  },
  usoCFDI: { 
    type: String, 
    required: true, 
    trim: true,
    default: 'G03' // Gastos en general como default
  },

  // Nueva estructura para múltiples cuentas/tarjetas
  cuentasBancarias: [{

    tipo: { type: String, enum: ['Cuenta', 'Tarjeta Débito', 'Tarjeta Crédito'], required: true },
    banco: { type: String, required: true },
    numero: { type: String, required: true }
  }],
  
  cfdi: { type: String, required: false, trim: true },
  ticket: { type: String, required: false, trim: true },

  ocultarTicket: { type: Boolean, default: false },
  metodoEnvio: { type: String, required: true, trim: true, default: 'correo' },
  
  // ✅ Nuevo: Identificador numérico formateado (A-001, A-002...)
  clienteNumero: { type: String, unique: true }
}, {
  timestamps: true
});

// hook pre-save para generar clienteNumero
clienteSchema.pre('save', async function(next) {
  if (this.clienteNumero) return next();
  
  const Counter = require('./counter');
  try {
    const counterKey = this.tenantId ? `clienteId_${this.tenantId}` : 'clienteId';
    const counter = await Counter.findOneAndUpdate(
      { id: counterKey },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    
    // Formatear: A- seguido del número con pad de 3 dígitos (A-001)
    const formattedId = `A-${counter.seq.toString().padStart(3, '0')}`;
    this.clienteNumero = formattedId;
    next();
  } catch (error) {
    next(error);
  }
});

const tenantPlugin = require('../utils/tenantPlugin');
clienteSchema.plugin(tenantPlugin);

module.exports = mongoose.model('Cliente', clienteSchema);