const Joi = require('joi');

const servicioSchema = Joi.object({
  servicio_id: Joi.string().length(24).required()
    .messages({ 'string.length': 'ID de servicio inválido' }),
  nombreServicio: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'Nombre del servicio obligatorio' }),
  precio: Joi.number().min(0.01).required()
    .messages({ 'number.min': 'El precio debe ser mayor a 0' }),
  entidad: Joi.string().trim().allow('', null)
});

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

  telefono: Joi.string().trim().pattern(/^\d{10}$/).required()
    .messages({
      'string.pattern.base': 'El teléfono debe tener 10 dígitos',
      'string.empty': 'El teléfono es obligatorio'
    }),

  calle: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'La calle es obligatoria' }),

  colonia: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'La colonia es obligatoria' }),

  ciudad: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'La ciudad es obligatoria' }),

  pais: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'El país es obligatorio' }),

  codigoPostal: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'El código postal es obligatorio' }),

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

  cuentaBancaria: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'La cuenta bancaria es obligatoria' }),

  cfdi: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'El uso de CFDI es obligatorio' }),

  ticket: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'El número de ticket es obligatorio' }),

  ocultarTicket: Joi.boolean(),
  activo: Joi.boolean(),
  metodoEnvio: Joi.string().valid('avion', 'logistica', 'correo').required()
    .messages({
      'any.only': 'Método de envío inválido',
      'string.empty': 'El método de envío es obligatorio'
    }),

  servicios: Joi.array().items(servicioSchema).optional()
});

module.exports = clienteSchema;