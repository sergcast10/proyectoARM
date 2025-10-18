const Joi = require('joi');

const cotizacionSchemaJoi = Joi.object({
  fechaCotizacion: Joi.date().required(),
  cliente: Joi.string().required(),
  paciente: Joi.string().required(),
  medico: Joi.string().required(),

  productos: Joi.array().items(
    Joi.object({
      servicio: Joi.string().required(),
      precioUnitario: Joi.number().min(0).required(),
      total: Joi.number().min(0).required(),
      iva: Joi.number().min(0).required()
    })
  ).min(1).required(),

  subtotales: Joi.number().min(0).required(),
  iva: Joi.number().min(0).required(),
  ivaPorcentaje: Joi.number().valid(0, 8, 16).required(),
  total: Joi.number().min(0).required(),

  activo: Joi.boolean().required(),
  fechaCreacion: Joi.date().optional(),
  fechaActualizacion: Joi.date().optional(),
  fechaEliminacion: Joi.date().allow(null).optional(),

  pdf: Joi.object({
    data: Joi.binary().optional(),
    contentType: Joi.string().optional()
  }).optional(),

  ticket: Joi.string().optional()
});