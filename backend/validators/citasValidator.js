const Joi = require('joi');

const idMongoRegex = /^[0-9a-fA-F]{24}$/;

// Validador flexible para IDs que tolera cadenas simples u objetos provenientes de Selects ({ _id, value, id })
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

const crearCitaSchema = Joi.object({
  paciente: mongoIdOrOption.allow('', null).messages({
    'string.pattern.base': 'El ID del paciente no es un formato válido de MongoDB'
  }),
  pacienteNombre: Joi.string().trim().allow('', null).max(200),
  pacienteTelefono: Joi.string().trim().allow('', null).max(50),
  medico: mongoIdOrOption.required().messages({
    'string.pattern.base': 'El ID del médico no es un formato válido de MongoDB',
    'any.required': 'El médico es obligatorio',
    'string.empty': 'El médico es obligatorio'
  }),
  fechaHora: Joi.date().min('now').required().messages({
    'date.base': 'La fecha y hora de la cita no es válida',
    'date.min': 'La fecha y hora de la cita debe ser futura',
    'any.required': 'La fecha y hora de la cita es obligatoria',
    'string.empty': 'La fecha y hora de la cita es obligatoria'
  }),
  motivoVisita: Joi.string().trim().min(5).max(500).required().messages({
    'string.min': 'El motivo de la visita debe tener al menos 5 caracteres',
    'string.max': 'El motivo de la visita no debe exceder los 500 caracteres',
    'any.required': 'El motivo de la visita es obligatorio',
    'string.empty': 'El motivo de la visita es obligatorio'
  }),
  estado: Joi.string().valid('pendiente', 'confirmada', 'cancelada', 'atendida').default('pendiente'),
  observaciones: Joi.string().trim().allow('').max(1000)
}).unknown(true);

const cambiarEstadoCitaSchema = Joi.object({
  estado: Joi.string().valid('pendiente', 'confirmada', 'cancelada', 'atendida').required().messages({
    'any.only': 'El estado de la cita no es válido',
    'any.required': 'El estado de la cita es obligatorio'
  }),
  observaciones: Joi.string().trim().allow('').max(1000)
}).unknown(true);

const reprogramarCitaSchema = Joi.object({
  fechaHora: Joi.date().required().messages({
    'date.base': 'La nueva fecha y hora de la cita no es válida',
    'any.required': 'La nueva fecha y hora de la cita es obligatoria'
  }),
  observaciones: Joi.string().trim().allow('').max(1000)
}).unknown(true);

module.exports = {
  crearCitaSchema,
  cambiarEstadoCitaSchema,
  reprogramarCitaSchema
};
