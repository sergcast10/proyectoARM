const Joi = require('joi');

const idMongoRegex = /^[0-9a-fA-F]{24}$/;

const mongoIdOrOption = Joi.custom((value, helpers) => {
  if (value === null || value === '' || value === undefined) return value;
  if (typeof value === 'object') {
    const extracted = value._id || value.value || value.id;
    if (extracted && idMongoRegex.test(String(extracted))) {
      return String(extracted);
    }
  }
  if (typeof value === 'string' && idMongoRegex.test(value)) {
    return value;
  }
  return helpers.error('string.pattern.base');
}, 'Mongo ID or Select Option');

const crearTurnoSchema = Joi.object({
  nombrePaciente: Joi.string().trim().min(2).max(150).required().messages({
    'string.min': 'El nombre del paciente debe tener al menos 2 caracteres',
    'any.required': 'El nombre del paciente es obligatorio',
    'string.empty': 'El nombre del paciente es obligatorio'
  }),
  paciente: mongoIdOrOption.allow('', null),
  medico: mongoIdOrOption.allow('', null),
  servicio: Joi.string().trim().default('Consulta General'),
  prioridad: Joi.string().valid('alta', 'normal', 'preferencial').default('normal'),
  consultorio: Joi.string().trim().default('Consultorio 1'),
  motivo: Joi.string().trim().allow('').max(500)
}).unknown(true);

const cambiarEstadoTurnoSchema = Joi.object({
  estado: Joi.string().valid('espera', 'llamando', 'atendiendo', 'completado', 'cancelado').required().messages({
    'any.only': 'El estado del turno no es válido',
    'any.required': 'El estado del turno es obligatorio'
  }),
  consultorio: Joi.string().trim().allow('')
}).unknown(true);

const activarKioscoSchema = Joi.object({
  pin: Joi.string().trim().required().messages({
    'any.required': 'El PIN de activación es obligatorio',
    'string.empty': 'El PIN de activación no puede estar vacío'
  }),
  nombre: Joi.string().trim().max(100).default('Tableta Kiosco')
}).unknown(true);

const actualizarPinKioscoSchema = Joi.object({
  pin: Joi.string().trim().min(4).max(10).required().messages({
    'string.min': 'El PIN debe tener al menos 4 caracteres',
    'string.max': 'El PIN no puede tener más de 10 caracteres',
    'any.required': 'El nuevo PIN es obligatorio'
  })
}).unknown(true);

module.exports = {
  crearTurnoSchema,
  cambiarEstadoTurnoSchema,
  activarKioscoSchema,
  actualizarPinKioscoSchema
};

