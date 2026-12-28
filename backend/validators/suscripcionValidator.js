const Joi = require('joi');

const simularPagoSchema = Joi.object({
  meses: Joi.number().integer().min(1).max(36).default(1),
  plan: Joi.string().valid('basico', 'profesional', 'enterprise').allow(null).optional(),
  metodoPago: Joi.string().valid('simulacion', 'tarjeta', 'transferencia', 'cortesia').default('simulacion'),
  monto: Joi.number().positive().optional(),
  tenantId: Joi.string().allow('', null).optional()
});

const cambiarPlanSchema = Joi.object({
  plan: Joi.string().valid('basico', 'profesional', 'enterprise').required().messages({
    'any.required': 'El plan a contratar es obligatorio',
    'any.only': 'El plan debe ser basico, profesional o enterprise'
  }),
  ciclo: Joi.string().valid('mensual', 'anual').default('mensual'),
  tenantId: Joi.string().allow('', null).optional()
});

module.exports = {
  simularPagoSchema,
  cambiarPlanSchema
};
