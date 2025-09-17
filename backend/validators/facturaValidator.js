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

  descripcionServicio: Joi.string().trim().required().messages({
    'string.empty': 'La descripción del servicio es obligatoria'
  }),

  regimenFiscal: Joi.string()
    .valid('601', '603', '605', '606', '608', '609', '610', '611', '612', '614', '615', '616', '620', '621', '622', '623', '624', '625', '626')
    .required()
    .messages({
      'any.only': 'El régimen fiscal no es válido',
      'string.empty': 'El régimen fiscal es obligatorio'
    }),

  direccionFiscal: Joi.string().trim().required().messages({
    'string.empty': 'La dirección fiscal es obligatoria'
  }),

  serie: Joi.string().trim().required().messages({
    'string.empty': 'La serie es obligatoria'
  }),

  folio: Joi.string().trim().required().messages({
    'string.empty': 'El folio es obligatorio'
  }),

  lugarExpedicion: Joi.string().trim().required().messages({
    'string.empty': 'El lugar de expedición es obligatorio'
  }),

  fechaEmision: Joi.alternatives().try(
    Joi.date().less('now').messages({
      'date.less': 'La fecha de emisión no puede ser futura',
      'date.base': 'Fecha de emisión inválida'
    }),
    Joi.string().isoDate().messages({
      'string.isoDate': 'La fecha de emisión debe estar en formato ISO'
    })
  ).required(),

  fechaCertificacion: Joi.alternatives().try(
    Joi.date().less('now').messages({
      'date.less': 'La fecha de certificación no puede ser futura',
      'date.base': 'Fecha de certificación inválida'
    }),
    Joi.string().isoDate().messages({
      'string.isoDate': 'La fecha de certificación debe estar en formato ISO'
    })
  ).required(),

  noCertificado: Joi.string().trim().required().messages({
    'string.empty': 'El número de certificado es obligatorio'
  }),

  noCertificadoSAT: Joi.string().trim().required().messages({
    'string.empty': 'El número de certificado SAT es obligatorio'
  }),

  pdf: Joi.object({
    data: Joi.binary(),
    contentType: Joi.string()
  }).optional(),

  excel: Joi.object({
    data: Joi.binary(),
    contentType: Joi.string()
  }).optional()
});