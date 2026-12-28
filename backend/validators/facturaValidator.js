const Joi = require('joi');

exports.facturaValidator = Joi.object({
  clienteNumero: Joi.string().trim().required().min(1).messages({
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
      paciente: Joi.string().trim().allow('', null).optional(),
      cantidad: Joi.number().min(1).required(),
      precioUnitario: Joi.number().min(0).required(),
      iva: Joi.number().default(16),
      total: Joi.number().required(),
      claveProdServ: Joi.string().required(),
      claveUnidad: Joi.string().required(),
      objetoImp: Joi.alternatives().try(
        Joi.string().valid('01', '02', '03', '04'),
        Joi.number().valid(1, 2, 3, 4)
      ).required()
    })
  ).min(1).required().messages({
    'array.min': 'Debe agregar al menos un concepto a la factura'
  }),

  subtotal: Joi.number().required(),
  ivaTotal: Joi.number().required(),
  totalFactura: Joi.number().required(),

  regimenFiscal: Joi.alternatives().try(
    Joi.string().valid('601', '603', '605', '606', '608', '609', '610', '611', '612', '614', '615', '616', '620', '621', '622', '623', '624', '625', '626'),
    Joi.number().valid(601, 603, 605, 606, 608, 609, 610, 611, 612, 614, 615, 616, 620, 621, 622, 623, 624, 625, 626)
  ).required().messages({
    'any.only': 'El régimen fiscal seleccionado no es válido',
    'any.required': 'El régimen fiscal es obligatorio'
  }),
  
  usoCFDI: Joi.string().trim().required().min(1).messages({
    'string.empty': 'El Uso de CFDI es obligatorio'
  }),

  direccionFiscal: Joi.string().trim().optional(),

  serie: Joi.string().trim().required(),
  folio: Joi.string().trim().required(),
  lugarExpedicion: Joi.string().trim().required(),
  
  fechaEmision: Joi.alternatives().try(Joi.date(), Joi.string().isoDate()).required(),
  fechaCertificacion: Joi.alternatives().try(Joi.date(), Joi.string().isoDate()).required(),

  noCertificado: Joi.string().trim().required(),
  noCertificadoSAT: Joi.string().trim().required(),
  
  cliente: Joi.string().required(),
  oficina: Joi.string().required(),
  regimen: Joi.string().required(),
  metodoPago: Joi.string().required(),
  formaPago: Joi.string().required().messages({
    'string.empty': 'La forma de pago es obligatoria'
  }),
  Moneda: Joi.string().required(),
  cveExportacion: Joi.string().required(),
  comentarios: Joi.string().allow(''),
  TipoRelacion: Joi.string().allow('', null).optional(),
  cveConfirmacion: Joi.string().allow('', null).optional(),
  Tipo: Joi.string().required(),
  Plazo_vencimiento: Joi.alternatives().try(Joi.string(), Joi.number()).required(),
  TipoCambio: Joi.alternatives().try(Joi.string(), Joi.number()).required(),
  Nombre: Joi.string().required(),
  CFDI: Joi.string().allow('', null).optional(),
  CuentasBancarias: Joi.string().allow('', null).optional(),
  Calle: Joi.string().required(),
  Colonia: Joi.string().required(),
  Ciudad: Joi.string().required(),
  Estado: Joi.string().required(),
  Pais: Joi.string().required(),
  correo: Joi.string().required().custom((value, helpers) => {
    const emails = value.split(',');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const email of emails) {
      if (!emailRegex.test(email.trim())) {
        return helpers.message('Debe ser un correo válido o varios separados por coma');
      }
    }
    return value;
  }),
  corresponsal: Joi.string().allow('').optional(),
  
  CodigoPostal: Joi.alternatives().try(
    Joi.string().trim().min(5),
    Joi.number().integer()
  ).required().messages({
    'string.empty': 'El Código Postal es obligatorio',
    'string.min': 'El Código Postal debe tener 5 dígitos'
  }),
  cotizacionId: Joi.string().allow('', null).optional(),

  pdf: Joi.object({
    data: Joi.binary(),
    contentType: Joi.string()
  }).optional(),

  excel: Joi.object({
    data: Joi.binary(),
    contentType: Joi.string()
  }).optional()
}).unknown(true);