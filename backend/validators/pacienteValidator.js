const joi = require('joi');

const pacienteSchema = joi.object({
  clienteId: joi.string().length(24).required().messages({
    'string.base': 'El ID del cliente debe ser una cadena',
    'string.length': 'El ID del cliente debe tener 24 caracteres',
    'any.required': 'Debes seleccionar un cliente'
  }),
  nombre: joi.string().required().messages({ 'any.required': 'Nombre es obligatorio' }),
  apellido: joi.string().required().messages({ 'any.required': 'Apellido es obligatorio' }),
  genero: joi.string().valid('Masculino', 'Femenino', 'Otro').required().messages({
    'any.only': 'Selecciona un género válido',
    'any.required': 'Género es obligatorio'
  }),
  fechaNacimiento: joi.date().less('now').required().messages({
    'date.base': 'La fecha de nacimiento debe ser válida',
    'date.less': 'La fecha de nacimiento no puede ser futura',
    'any.required': 'Fecha de nacimiento es obligatoria'
  }),
  telefono: joi.string().pattern(/^\d{10}$/).required().messages({
    'string.pattern.base': 'Teléfono debe tener 10 dígitos',
    'any.required': 'Teléfono es obligatorio'
  }),
  direccion: joi.string().required().messages({ 'any.required': 'Dirección es obligatoria' }),
  email: joi.string().email().required().messages({ 'string.email': 'Correo inválido', 'any.required': 'Correo es obligatorio' }),
  padreTutor: joi.string().required().messages({ 'any.required': 'Padre/Tutor es obligatorio' }),
  comentarios: joi.string().allow('').optional(),
  ofertas: joi.boolean().default(false),
  activo: joi.boolean().default(true)
});

module.exports = pacienteSchema;