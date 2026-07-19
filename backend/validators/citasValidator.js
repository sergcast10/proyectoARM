const Joi = require('joi');

const crearCitaSchema = Joi.object({
  paciente: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow('', null).messages({
    'string.pattern.base': 'El ID del paciente no es un formato válido de MongoDB'
  }),
  medico: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required().messages({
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

module.exports = {
  crearCitaSchema,
  cambiarEstadoCitaSchema
};
