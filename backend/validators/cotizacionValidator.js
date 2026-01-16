const Joi = require('joi');

const cotizacionSchemaJoi = Joi.object({
  fechaCotizacion: Joi.date().required(),
  cliente: Joi.string().required(),

  modoCaptura: Joi.string().valid('paciente', 'cantidad').required(),
  medico: Joi.string().allow('', null).optional(),

  productos: Joi.array().items(
    Joi.object({
      paciente: Joi.when(Joi.ref('...modoCaptura'), {
        is: 'paciente',
        then: Joi.string().required(),
        otherwise: Joi.string().optional().allow('')
      }),
      medico: Joi.string().required(),
      servicio: Joi.string().required(),
      precioUnitario: Joi.number().min(0).required(),
      cantidad: Joi.number().min(1).required(), // siempre requerido
      total: Joi.number().min(0).required(),
      iva: Joi.number().min(0).optional()
    })
  ).min(1).required(),

  subtotales: Joi.number().min(0).required(),
  iva: Joi.number().min(0).required(),
  ivaPorcentaje: Joi.number().valid(0, 8, 16).required(),
  total: Joi.number().min(0).required(),
  observaciones: Joi.string().allow('', null).optional(),
  activo: Joi.boolean().optional(),

  fechaCreacion: Joi.date().optional(),
  fechaActualizacion: Joi.date().optional(),
  fechaEliminacion: Joi.date().allow(null).optional(),

  pdf: Joi.object({
    data: Joi.binary().optional(),
    contentType: Joi.string().optional()
  }).optional(),

  ticket: Joi.string().optional()
});

exports.cotizacionSchemaJoi = cotizacionSchemaJoi;