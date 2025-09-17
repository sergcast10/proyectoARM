const Joi = require('joi');

const clienteSchema = Joi.object({

  nombre: Joi.string().trim().min(2).required()
    .messages({
      'string.empty': 'El nombre es obligatorio',
      'string.min': 'El nombre debe tener al menos 2 caracteres'
    }),

  email: Joi.string().trim().email({ tlds: { allow: false } }).required()
    .messages({
      'string.email': 'Correo electrónico inválido',
      'string.empty': 'El correo es obligatorio'
    }),

  telefono: Joi.string().trim().pattern(/^[0-9+\-()\s]{7,20}$/).required()
    .messages({
      'string.pattern.base': 'Formato de teléfono inválido',
      'string.empty': 'El teléfono es obligatorio'
    }),

  direccion: Joi.string().trim().max(200).required()
    .messages({
      'string.empty': 'La dirección es obligatoria',
      'string.max': 'La dirección no puede exceder 200 caracteres'
    }),

  tipoPago: Joi.string().valid('Efectivo', 'Transferencia', 'Tarjeta', 'Otro').required()
    .messages({
      'any.only': 'Tipo de pago inválido',
      'string.empty': 'El tipo de pago es obligatorio'
    }),

  rfc: Joi.string().trim().pattern(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i).required()
    .messages({
      'string.pattern.base': 'RFC inválido',
      'string.empty': 'El RFC es obligatorio'
    }),

  ocultarTicket: Joi.boolean(),

  metodoEnvio: Joi.string().valid('avion', 'logistica', 'correo').required()
    .messages({
      'any.only': 'Método de envío inválido',
      'string.empty': 'El método de envío es obligatorio'
    })
});

module.exports = clienteSchema;