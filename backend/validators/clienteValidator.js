const Joi = require('joi');

const servicioSchema = Joi.object({
  servicio_id: Joi.string().length(24).required()
    .messages({ 'string.length': 'ID de servicio inválido' }),
  nombre: Joi.string().trim().min(1).required()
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

  email: Joi.string().trim().required().custom((value, helpers) => {
    const emails = value.split(',');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const email of emails) {
      if (!emailRegex.test(email.trim())) {
        return helpers.message('Debe ser un correo válido o varios separados por coma');
      }
    }
    return value;
  }).messages({
    'string.empty': 'El correo es obligatorio'
  }),

  telefono: Joi.alternatives().try(
    Joi.string().trim().pattern(/^\d{10}$/),
    Joi.number().integer().min(1000000000).max(9999999999)
  ).required()
    .messages({
      'string.pattern.base': 'El teléfono debe tener 10 dígitos',
      'string.empty': 'El teléfono es obligatorio',
      'any.required': 'El teléfono es obligatorio'
    }),

  calle: Joi.string().trim().min(1).required()
    .messages({ 'string.empty': 'La calle es obligatoria' }),

  colonia: Joi.string().trim().allow('', null),
  ciudad: Joi.string().trim().allow('', null),
  pais: Joi.string().trim().allow('', null),
  estado: Joi.string().trim().allow('', null),
  codigoPostal: Joi.alternatives().try(
    Joi.string().trim().min(4),
    Joi.number().integer()
  ).required()
    .messages({ 'string.empty': 'El código postal es obligatorio', 'any.required': 'El código postal es obligatorio' }),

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

  // ✅ Nuevos campos CFDI 4.0
  regimenFiscal: Joi.string().optional()
    .messages({ 'string.empty': 'El régimen fiscal es obligatorio' }),
  
  usoCFDI: Joi.string().optional()
    .messages({ 'string.empty': 'El uso de CFDI es obligatorio' }),

  cuentasBancarias: Joi.array().items(Joi.object({
    tipo: Joi.string().valid('Cuenta', 'Tarjeta Débito', 'Tarjeta Crédito').required(),
    banco: Joi.string().trim().min(1).required(),
    numero: Joi.string().trim().min(1).required()
  })).optional(),

  cfdi: Joi.string().trim().allow('', null), // Ahora opcional si se usa usoCFDI

  ticket: Joi.string().trim().min(1).optional(),

  ocultarTicket: Joi.boolean(),
  activo: Joi.boolean(),
  metodoEnvio: Joi.string().valid('avion', 'logistica', 'correo').optional()
    .messages({
      'any.only': 'Método de envío inválido',
      'string.empty': 'El método de envío es obligatorio'
    }),

  clienteNumero: Joi.string().trim().allow('', null).optional(),

  servicios: Joi.array().items(servicioSchema).optional()
}).unknown(true);

module.exports = clienteSchema;