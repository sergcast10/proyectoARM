const Joi = require('joi');

const stringOrOption = Joi.custom((value) => {
  if (value === null || value === undefined || value === '') return value;
  if (typeof value === 'object') {
    const str = value.nombre || value.label || value.value || value._id || value.id;
    if (str) return String(str);
  }
  return String(value);
}, 'String or Option');

const cotizacionSchemaJoi = Joi.object({
  fechaCotizacion: Joi.date().required(),
  cliente: stringOrOption.required(),

  modoCaptura: Joi.string().valid('paciente', 'cantidad').required(),
  medico: stringOrOption.allow('', null).optional(),

  productos: Joi.array().items(
    Joi.object({
      paciente: Joi.when(Joi.ref('...modoCaptura'), {
        is: 'paciente',
        then: stringOrOption.required(),
        otherwise: stringOrOption.optional().allow('')
      }),
      medico: stringOrOption.required(),
      servicio: stringOrOption.required(),
      precioUnitario: Joi.number().min(0).required(),
      cantidad: Joi.number().min(1).required(),
      total: Joi.number().min(0).required(),
      iva: Joi.number().min(0).optional()
    })
  ).min(1).required(),

  subtotales: Joi.number().min(0).required(),
  iva: Joi.number().min(0).required(),
  ivaPorcentaje: Joi.alternatives().try(
    Joi.number().valid(0, 7, 8, 16),
    Joi.string().valid('0', '7', '8', '16')
  ).required(),
  total: Joi.number().min(0).required(),
  observaciones: Joi.string().allow('', null).optional(),
  activo: Joi.boolean().optional(),
  validada: Joi.boolean().optional(),
  fechaValidacion: Joi.date().allow(null).optional(),

  fechaCreacion: Joi.date().optional(),
  fechaActualizacion: Joi.date().optional(),
  fechaEliminacion: Joi.date().allow(null).optional(),

  pdf: Joi.object({
    data: Joi.binary().optional(),
    contentType: Joi.string().optional()
  }).optional(),

  ticket: Joi.string().optional(),
  estado: Joi.string().valid('borrador', 'validada', 'facturada', 'cancelada').optional(),
  motivoModificacion: Joi.string().allow('', null).optional(),
  motivoCancelacion: Joi.string().allow('', null).optional()
});

const cancelarCotizacionSchemaJoi = Joi.object({
  motivo: Joi.string().trim().min(4).max(500).required().messages({
    'string.empty': 'El motivo de cancelación es obligatorio para auditoría clínica.',
    'string.min': 'El motivo debe tener al menos 4 caracteres explicando la justificación.',
    'any.required': 'El motivo de cancelación es obligatorio para auditoría clínica.'
  })
});

exports.cotizacionSchemaJoi = cotizacionSchemaJoi;
exports.cancelarCotizacionSchemaJoi = cancelarCotizacionSchemaJoi;