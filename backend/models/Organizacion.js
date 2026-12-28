const mongoose = require('mongoose');

const organizacionSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: [true, 'El nombre de la organización o clínica es obligatorio'],
    trim: true
  },
  slug: {
    type: String,
    required: [true, 'El slug identificador es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true
  },
  razonSocial: {
    type: String,
    trim: true,
    default: ''
  },
  rfc: {
    type: String,
    trim: true,
    uppercase: true,
    default: 'XAXX010101000'
  },
  direccion: {
    type: String,
    trim: true,
    default: ''
  },
  telefono: {
    type: String,
    trim: true,
    default: ''
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: ''
  },
  logo: {
    data: Buffer,
    contentType: String
  },
  logoUrl: {
    type: String,
    default: ''
  },

  // 🧾 Configuración de Facturación y SAT
  seriePredeterminada: { type: String, default: 'A' },
  folioInicial: { type: Number, default: 1 },
  noCertificado: { type: String, default: '' },
  noCertificadoSAT: { type: String, default: '' },
  lugarExpedicion: { type: String, default: '88000' },
  regimenFiscalPredeterminado: { type: String, default: '601' },
  facturapiApiKey: { type: String, default: '' },

  // 🖨️ Configuración de Impresora Térmica
  modoImpresion: {
    type: String,
    enum: ['navegador', 'red', 'bluetooth', 'usb'],
    default: 'navegador'
  },
  ipImpresora: { type: String, default: '192.168.1.200' },
  puertoImpresora: { type: Number, default: 9100 },
  anchoPapel: { type: String, enum: ['80mm', '58mm'], default: '80mm' },
  autoImprimirKiosco: { type: Boolean, default: true },
  nombreDispositivoBT: { type: String, default: 'Impresora Termica' },
  kioscoPin: { type: String, default: '1234' },

  // 🏢 Estado y Plan SaaS de Membresía
  activo: {
    type: Boolean,
    default: true
  },
  plan: {
    type: String,
    enum: ['demo', 'basico', 'profesional', 'enterprise'],
    default: 'profesional'
  },
  limiteUsuarios: {
    type: Number,
    default: 50
  },

  // 💳 Control de Membresía y Suscripción Recurrente
  suscripcion: {
    estado: {
      type: String,
      enum: ['activa', 'periodo_gracia', 'vencida', 'cancelada'],
      default: 'activa'
    },
    plan: {
      type: String,
      enum: ['demo', 'basico', 'profesional', 'enterprise'],
      default: 'profesional'
    },
    ciclo: {
      type: String,
      enum: ['mensual', 'anual'],
      default: 'mensual'
    },
    precioMensual: {
      type: Number,
      default: 999 // MXN
    },
    fechaInicio: {
      type: Date,
      default: Date.now
    },
    fechaVencimiento: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 días de vigencia inicial
    },
    diasGracia: {
      type: Number,
      default: 3 // 3 días adicionales antes del corte total
    },
    stripeCustomerId: {
      type: String,
      default: ''
    },
    stripeSubscriptionId: {
      type: String,
      default: ''
    },
    ultimoPagoId: {
      type: String,
      default: ''
    },
    metodoPago: {
      type: String,
      enum: ['tarjeta', 'transferencia', 'simulacion', 'cortesia'],
      default: 'tarjeta'
    }
  }
}, {
  timestamps: true
});

organizacionSchema.index({ activo: 1 });

const auditPlugin = require('../utils/auditPlugin');
organizacionSchema.plugin(auditPlugin);

module.exports = mongoose.model('Organizacion', organizacionSchema);
