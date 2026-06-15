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
  ivaPorcentaje: { type: Number, required: true, enum: [0, 8, 16] }, // ✅ porcentaje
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

}, { timestamps: true });

module.exports = mongoose.model('cotizaciones', cotizacionesSchema);