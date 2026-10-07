const Joi = require('joi');

const tunelConfigSchema = Joi.object({
  modo: Joi.string().valid('abierto', 'protegido').required().messages({
    'any.only': 'El modo debe ser "abierto" o "protegido"',
    'any.required': 'El modo del túnel es obligatorio'
  }),
  correos: Joi.array().items(
    Joi.string().email().trim().lowercase().messages({
      'string.email': 'Uno o más correos no tienen un formato válido'
    })
  ).default([])
}).unknown(true);

module.exports = {
  tunelConfigSchema
};
