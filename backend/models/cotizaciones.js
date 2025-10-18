const mongoose = require('mongoose');

const cotizacionesSchema = new mongoose.Schema({
  fechaCotizacion: { type: Date, required: true },
  cliente: { type: String, required: true },
  paciente: { type: String, required: true },
  medico: { type: String, required: true },

  productos: [
    {
      servicio: { type: String, required: true },
      precioUnitario: { type: Number, required: true },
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
  ticket: { type: String, required: false }
}, { timestamps: true });

module.exports = mongoose.model('cotizaciones', cotizacionesSchema);