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
  formaPago: {
    type: String,
    required: true,
    trim: true,
    default: '01' // Efectivo por defecto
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
    required: false,
    trim: true
  },
  TipoRelacion: {
    type: String,
    required: false,
    trim: true
  },
  cveConfirmacion: {
    type: String,
    required: false,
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
    required: false,
    trim: true
  },
  usoCFDI: {
    type: String,
    required: true,
    trim: true,
    default: 'G03'
  },
  CuentasBancarias: {
    type: String,
    required: false,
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
    required: false,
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
      paciente: { type: String, required: false, trim: true },
      cantidad: { type: Number, required: true, default: 1 },
      precioUnitario: { type: Number, required: true },
      iva: { type: Number, default: 16 },
      total: { type: Number, required: true },
      // ✅ Nuevos campos obligatorios SAT
      claveProdServ: { type: String, required: true, default: '85121500' }, // Ejemplo: Servicios de consulta médica
      claveUnidad: { type: String, required: true, default: 'E48' },      // Unidad de servicio
      objetoImp: { type: String, required: true, default: '02' }          // Sí objeto de impuesto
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
  pdfPath: { type: String, trim: true },
  excelPath: { type: String, trim: true },
  xmlPath: { type: String, trim: true },
  // 🏁 Campos de Timbrado SAT
  timbrada: {
    type: Boolean,
    default: false
  },
  uuid: {
    type: String,
    trim: true
  },
  selloCFDI: {
    type: String,
    trim: true
  },
  selloSAT: {
    type: String,
    trim: true
  },
  fechaTimbrado: {
    type: Date
  },
  modoPrueba: { type: Boolean, default: false },

  // 🚫 Campos de Cancelación
  cancelada: {
    type: Boolean,
    default: false
  },
  motivoCancelacion: {
    type: String,
    trim: true
  },
  fechaCancelacion: {
    type: Date
  },
  
  cotizacionId: { type: mongoose.Schema.Types.ObjectId, ref: 'cotizaciones', default: null }
}, {
  timestamps: true,
  toJSON: { getters: true }
});

// 🚀 Índices robustos para facturación
facturaSchema.index({ uuid: 1 });
facturaSchema.index({ rfc: 1 });
facturaSchema.index({ fechaEmision: -1 });
facturaSchema.index({ serie: 1, folio: 1 });
facturaSchema.index({ timbrada: 1 });

facturaSchema.path('numero').validate(async function (value) {
  if (!value) return true;
  const FacturaModel = mongoose.models.factura || this.constructor;
  const query = { numero: value };
  if (this.tenantId) {
    query.tenantId = this.tenantId;
  }
  const factura = await FacturaModel.findOne(query);
  return !factura || factura._id.equals(this._id);
}, 'Este número de factura (Serie-Folio) ya existe en su clínica');

const tenantPlugin = require('../utils/tenantPlugin');
facturaSchema.plugin(tenantPlugin);

module.exports = mongoose.model('factura', facturaSchema);