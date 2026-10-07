const Joi = require('joi');

const medicoValidator = Joi.object({
  nombre: Joi.string().trim().required().messages({
    'string.empty': 'El nombre es obligatorio',
    'any.required': 'El nombre es obligatorio'
  }),
  apellidoPaterno: Joi.string().trim().required().messages({
    'string.empty': 'El apellido paterno es obligatorio',
    'any.required': 'El apellido paterno es obligatorio'
  }),
  apellidoMaterno: Joi.string().trim().allow('', null),
  curp: Joi.string().trim().uppercase().pattern(/^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/).allow('', null).messages({
    'string.pattern.base': 'CURP no tiene un formato válido de 18 caracteres'
  }),
  rfc: Joi.string().trim().uppercase().allow('', null),
  especialidad: Joi.string().trim().required().messages({
    'string.empty': 'La especialidad es obligatoria',
    'any.required': 'La especialidad es obligatoria'
  }),
  cedulaProfesional: Joi.alternatives().try(Joi.string().trim(), Joi.number()).allow('', null),
  telefono: Joi.alternatives().try(Joi.string().trim(), Joi.number()).allow('', null),
  email: Joi.string().trim().lowercase().email().allow('', null).messages({
    'string.email': 'Debe ingresar un email válido'
  }),
  direccionConsultorio: Joi.string().trim().allow('', null),
  calle: Joi.string().trim().allow('', null),
  numeroExterior: Joi.string().trim().allow('', null),
  numeroInterior: Joi.string().trim().allow('', null),
  colonia: Joi.string().trim().allow('', null),
  codigoPostal: Joi.alternatives().try(
    Joi.string().trim().pattern(/^\d{5}$/),
    Joi.number().integer()
  ).allow('', null).messages({
    'string.pattern.base': 'El código postal debe tener 5 dígitos'
  }),
  claveEntidadFederativa: Joi.string().trim().allow('', null),
  porcentajeComision: Joi.number().min(0).max(100).default(0).messages({
    'number.min': 'El porcentaje de comisión mínimo es 0%',
    'number.max': 'El porcentaje de comisión máximo es 100%'
  }),
  activo: Joi.boolean().default(true)
}).unknown(true);

module.exports = medicoValidator;
