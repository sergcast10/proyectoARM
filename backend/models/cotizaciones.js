// backend/models/cotizaciones.js
const mongoose = require('mongoose');

const cotizacionesSchema = new mongoose.Schema({
  fechaCotizacion: { type: Date, required: true },
  cliente: { type: String, required: true },
  medico: { type: String, required: false }, // ✅ Se agrega para filtrado global y PDF

  modoCaptura: { type: String, required: true, enum: ['paciente','cantidad'] },
  productos: [
    {
      paciente: { type: String, required: false },
      medico: { type: String, required: true },
      servicio: { type: String, required: true },
      precioUnitario: { type: Number, required: true },
      cantidad: { type: Number, required: true },
      total: { type: Number, required: true }
    }
  ],

  subtotales: { type: Number, required: true },
  ivaPorcentaje: { type: Number, required: true, enum: [0, 7, 8, 16] }, // ✅ porcentaje (16%, 8%, 7%, 0%)
  iva: { type: Number, required: true }, // ✅ monto monetario

  total: { type: Number, required: true },

  fechaCreacion: { type: Date, default: Date.now },
  fechaActualizacion: { type: Date, default: Date.now },
  fechaEliminacion: { type: Date, default: null },

  pdf: {
    data: { type: Buffer, required: false },
    contentType: { type: String, required: false }
  },
  ticket: { type: String, required: false },
  observaciones: { type: String, required: false, trim: true },
  activo: { type: Boolean, default: true },
  facturada: { type: Boolean, default: false },
  facturaId: { type: mongoose.Schema.Types.ObjectId, ref: 'factura', default: null },

  validada: { type: Boolean, default: false },
  fechaValidacion: { type: Date, default: null },
  validadaPor: { type: mongoose.Schema.Types.ObjectId, ref: 'usuario', default: null },

  // 🛡️ Campos de Auditoría y Control Clínico
  estado: { 
    type: String, 
    enum: ['borrador', 'validada', 'facturada', 'cancelada'], 
    default: 'borrador' 
  },
  motivoModificacion: { type: String, trim: true, default: null },
  modificadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'usuario', default: null },
  motivoCancelacion: { type: String, trim: true, default: null },
  canceladaPor: { type: mongoose.Schema.Types.ObjectId, ref: 'usuario', default: null },
  fechaCancelacion: { type: Date, default: null },

  // 📜 Bitácora Interna de Eventos de la Cotización (Timeline Inmutable)
  historialAuditoria: [
    {
      accion: { 
        type: String, 
        enum: ['CREACION', 'MODIFICACION', 'VALIDACION', 'DESVALIDACION', 'ENVIO_CORREO', 'ENVIO_WHATSAPP', 'FACTURACION', 'CANCELACION'],
        required: true 
      },
      descripcion: { type: String, required: true },
      usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'usuario', default: null },
      usuarioNombre: { type: String, default: 'Sistema' },
      usuarioRol: { type: String, default: 'operador' },
      fecha: { type: Date, default: Date.now },
      motivo: { type: String, default: null },
      ip: { type: String, default: null },
      detalles: { type: mongoose.Schema.Types.Mixed, default: null }
    }
  ]
}, { timestamps: true });

const tenantPlugin = require('../utils/tenantPlugin');
cotizacionesSchema.plugin(tenantPlugin);

module.exports = mongoose.model('cotizaciones', cotizacionesSchema);