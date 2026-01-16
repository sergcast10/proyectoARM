const Joi = require('joi');

exports.facturaValidator = Joi.object({
  clienteNumero: Joi.string().trim().required().messages({
    'string.empty': 'El número de cliente es obligatorio'
  }),

  rfc: Joi.string()
    .trim()
    .pattern(/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/)
    .required()
    .messages({
      'string.pattern.base': 'RFC inválido',
      'string.empty': 'El RFC es obligatorio'
    }),

  descripcionServicio: Joi.string().trim().allow('', null),

  conceptos: Joi.array().items(
    Joi.object({
      id: Joi.any().optional(),
      servicio: Joi.string().required(),
      cantidad: Joi.number().min(1).required(),
      precioUnitario: Joi.number().min(0).required(),
      iva: Joi.number().default(16),
      total: Joi.number().required()
    })
  ).min(1).required().messages({
    'array.min': 'Debe agregar al menos un concepto a la factura'
  }),

  subtotal: Joi.number().required(),
  ivaTotal: Joi.number().required(),
  totalFactura: Joi.number().required(),

  regimenFiscal: Joi.string()
    .valid('601', '603', '605', '606', '608', '609', '610', '611', '612', '614', '615', '616', '620', '621', '622', '623', '624', '625', '626')
    .required(),

  direccionFiscal: Joi.string().trim().optional(), // Opcional si se usan campos individuales

  serie: Joi.string().trim().required(),
  folio: Joi.string().trim().required(),
  lugarExpedicion: Joi.string().trim().required(),
  
  fechaEmision: Joi.alternatives().try(Joi.date(), Joi.string().isoDate()).required(),
  fechaCertificacion: Joi.alternatives().try(Joi.date(), Joi.string().isoDate()).required(),

  noCertificado: Joi.string().trim().required(),
  noCertificadoSAT: Joi.string().trim().required(),
  
  // Otros campos requeridos por el esquema pero no en el validador original
  cliente: Joi.string().required(),
  oficina: Joi.string().required(),
  regimen: Joi.string().required(),
  metodoPago: Joi.string().required(),
  Moneda: Joi.string().required(),
  cveExportacion: Joi.string().required(),
  comentarios: Joi.string().allow(''),
  TipoRelacion: Joi.string().required(),
  cveConfirmacion: Joi.string().required(),
  Tipo: Joi.string().required(),
  Plazo_vencimiento: Joi.string().required(),
  TipoCambio: Joi.string().required(),
  Nombre: Joi.string().required(),
  CFDI: Joi.string().required(),
  CuentasBancarias: Joi.string().allow(''),
  Calle: Joi.string().required(),
  Colonia: Joi.string().required(),
  Ciudad: Joi.string().required(),
  Estado: Joi.string().required(),
  Pais: Joi.string().required(),
  correo: Joi.string().email().required(),
  corresponsal: Joi.string().allow(''),
  CodigoPostal: Joi.string().required(),

  pdf: Joi.object({
    data: Joi.binary(),
    contentType: Joi.string()
  }).optional(),

  excel: Joi.object({
    data: Joi.binary(),
    contentType: Joi.string()
  }).optional()
});