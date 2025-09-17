const mongoose = require('mongoose');

const facturaSchema = new mongoose.Schema({

  idFactura: {
    type: mongoose.Schema.Types.ObjectId,
    auto: true
  },
  clienteNumero: {
    type: String,
    required: true,
    trim: true
  },
  rfc: {
    type: String,
    required: true,
    trim: true,
    match: [/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/, 'RFC inválido']
  },
  descripcionServicio: {
    type: String,
    required: true,
    trim: true
  },
  regimenFiscal: {
    type: String,
    required: true,
    trim: true
  },
  direccionFiscal: {
    type: String,
    required: true,
    trim: true
  },
  serie: {
    type: String,
    required: true,
    trim: true
  },
  folio: {
    type: String,
    required: true,
    trim: true
  },
  lugarExpedicion: {
    type: String,
    required: true,
    trim: true
  },
  fechaEmision: {
    type: Date,
    required: true
  },
  fechaCertificacion: {
    type: Date,
    required: true
  },
  noCertificado: {
    type: String,
    required: true,
    trim: true
  },
  noCertificadoSAT: {
    type: String,
    required: true,
    trim: true
  },
  fechaCreacion: {
    type: Date,
    default: Date.now
  },
  fechaActualizacion: {
    type: Date,
    default: Date.now
  },
  pdf: {
    data: Buffer,
    contentType: String
  },
  excel: {
    data: Buffer,
    contentType: String
  }
}, {
  timestamps: true,
  toJSON: { getters: true }
});

facturaSchema.path('clienteNumero').validate(async function (value) {
  const FacturaModel = mongoose.models.factura || this.constructor;
  const factura = await FacturaModel.findOne({ clienteNumero: value });
  return !factura || factura._id.equals(this._id);
}, 'Este número de factura ya existe');

module.exports = mongoose.model('factura', facturaSchema);