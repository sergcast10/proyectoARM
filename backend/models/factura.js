const mongoose = require('mongoose');

const facturaSchema = new mongoose.Schema({

  idFactura: {
    type: mongoose.Schema.Types.ObjectId,
    auto: true
  },
  // parte de datos de factura de llenar parte 1
  cliente: {
    type: String,
    required: true,
    trim: true
  },
  oficina: {
    type: String,
    required: true,
    trim: true
  },
  regimen:{
    type: String,
    required: true,
    trim: true
  },
  metodoPago: {
    type: String,
    required: true,
    trim: true
  },
  Moneda: {
    type: String,
    required: true,
    trim: true
  },
  cveExportacion:{
    type: String,
    required: true,
    trim: true
  },
  comentarios: {
    type: String,
    required: true,
    trim: true
  },
  TipoRelacion: {
    type: String,
    required: true,
    trim: true
  },
  cveConfirmacion: {
    type: String,
    required: true,
    trim: true
  },
  // si es factura o recibo
  Tipo:{
    type: String,
    required: true,
    trim: true
  },

  //  si es serie a o serie b
  serie:{
    type: String,
    required: true,
    trim: true
  },

  Plazo_vencimiento: {
    type: String,
    required: true,
    trim: true
  },

  // numero que aparece en la factura
  folio: {
    type: String,
    required: true,
    trim: true
  },

  TipoCambio: {
    type: String,
    required: true,
    trim: true
  },

  fechaEmision: {
    type: String,
    required: true,
    trim: true
  },

  // numero que aparece en la factura
  clienteNumero: {
    type: String,
    required: true,
    trim: true
  },
  // Campo único compuesto por serie-folio
  numero: {
    type: String,
    unique: true,
    trim: true
  },
  // partes de datos del cliente que se llenan automaticamente por parte de CLIENTES
  Nombre: {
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
 
  CFDI: {
    type: String,
    required: true,
    trim: true
  },
  CuentasBancarias: {
    type: String,
    required: true,
    trim: true
  },
  Calle: {
    type: String,
    required: true,
    trim: true
  },
  Colonia: {
    type: String,
    required: true,
    trim: true
  },
  Ciudad: {
    type: String,
    required: true,
    trim: true
  },
  Estado: {
    type: String,
    required: true,
    trim: true
  },
  Pais: {
    type: String,
    required: true,
    trim: true
  },
  correo: {
    type: String,
    required: true,
    trim: true
  },
  corresponsal: {
    type: String,
    required: true,
    trim: true
  },

  descripcionServicio: {
    type: String,
    required: false, // Ahora opcional si hay conceptos
    trim: true
  },
  // ✅ Nuevo: Lista de conceptos/productos para la tabla
  conceptos: [
    {
      id: String,
      servicio: { type: String, required: true },
      cantidad: { type: Number, required: true, default: 1 },
      precioUnitario: { type: Number, required: true },
      iva: { type: Number, default: 16 },
      total: { type: Number, required: true }
    }
  ],
  // ✅ Totales calculados
  subtotal: { type: Number, default: 0 },
  ivaTotal: { type: Number, default: 0 },
  totalFactura: { type: Number, default: 0 },

  // si es regimen fisico o moral
  regimenFiscal: {
    type: String,
    required: true,
    trim: true
  },
  CodigoPostal: {
    type: String,
    required: true,
    trim: true
  },

  lugarExpedicion: {
    type: String,
    required: true,
    trim: true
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

facturaSchema.path('numero').validate(async function (value) {
  if (!value) return true;
  const FacturaModel = mongoose.models.factura || this.constructor;
  const factura = await FacturaModel.findOne({ numero: value });
  return !factura || factura._id.equals(this._id);
}, 'Este número de factura (Serie-Folio) ya existe');

module.exports = mongoose.model('factura', facturaSchema);