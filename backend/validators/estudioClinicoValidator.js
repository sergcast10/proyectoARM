const joi = require('joi');

const parametroSchema = joi.object({
  nombre: joi.string().required().messages({ 'any.required': 'El nombre del parámetro es requerido' }),
  unidad: joi.string().allow('', null).default(''),
  valorReferenciaMin: joi.number().allow(null).optional(),
  valorReferenciaMax: joi.number().allow(null).optional(),
  valorReferenciaTexto: joi.string().allow('', null).default('')
});

const objectIdHelper = (value, helpers) => {
  if (!value) return null;
  if (typeof value === 'object') {
    const extracted = value._id || value.value || value.id;
    if (extracted && /^[0-9a-fA-F]{24}$/.test(String(extracted))) return String(extracted);
  }
  if (typeof value === 'string' && (/^[0-9a-fA-F]{24}$/.test(value) || value === '')) {
    return value || null;
  }
  return helpers.error('any.invalid');
};

const estudioClinicoSchema = joi.object({
  codigoEstudio: joi.string().trim().uppercase().required().messages({
    'any.required': 'El código LIS es requerido',
    'string.empty': 'El código LIS no puede estar vacío'
  }),
  nombreAnalisis: joi.string().trim().required().messages({
    'any.required': 'El nombre del análisis es requerido',
    'string.empty': 'El nombre del análisis no puede estar vacío'
  }),
  area: joi.string().trim().default('Química Clínica'),
  tipoMuestra: joi.string().trim().default('Sangre Total (EDTA)'),
  descripcion: joi.string().allow('', null).default(''),
  parametros: joi.array().items(parametroSchema).default([]),
  pacienteNombre: joi.string().trim().required().messages({
    'any.required': 'El paciente es requerido para crear o editar la ficha técnica',
    'string.empty': 'El paciente es requerido para crear o editar la ficha técnica'
  }),
  pacienteTelefono: joi.alternatives().try(joi.string(), joi.number()).allow('', null).default(''),
  pacienteId: joi.custom(objectIdHelper).allow('', null).default(null),
  ordenId: joi.custom(objectIdHelper).allow('', null).default(null),
  folioOrden: joi.string().trim().allow('', null).default(''),
  servicioOrigen: joi.string().trim().allow('', null).default(''),
  precio: joi.number().min(0).default(0),
  iva: joi.number().min(0).default(0)
}).options({ stripUnknown: true });

module.exports = estudioClinicoSchema;
