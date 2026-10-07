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

const recetaSchema = Joi.object({
  paciente: mongoIdOrOption.required().messages({
    'string.pattern.base': 'El ID del paciente no es un ObjectId de MongoDB válido',
    'any.required': 'El paciente es obligatorio',
    'string.empty': 'El paciente es obligatorio'
  }),
  medico: mongoIdOrOption.required().messages({
    'string.pattern.base': 'El ID del médico no es un ObjectId de MongoDB válido',
    'any.required': 'El médico es obligatorio',
    'string.empty': 'El médico es obligatorio'
  }),
  fecha: Joi.date().optional(),
  diagnostico: Joi.string().trim().allow('', null).optional(),
  medicamentos: Joi.array().items(
    Joi.object({
      nombre: Joi.string().trim().required().messages({
        'string.empty': 'El nombre del fármaco es obligatorio'
      }),
      dosis: Joi.string().trim().required().messages({
        'string.empty': 'La dosis del fármaco es obligatoria'
      }),
      valorDosis: Joi.number().optional(),
      unidadDosis: Joi.string().allow('', null).optional(),
      frecuencia: Joi.string().trim().required().messages({
        'string.empty': 'La frecuencia del fármaco es obligatoria'
      }),
      periodoFrecuencia: Joi.number().optional(),
      unidadPeriodo: Joi.string().allow('', null).optional(),
      duracion: Joi.string().trim().required().messages({
        'string.empty': 'La duración del fármaco es obligatoria'
      }),
      indicaciones: Joi.string().trim().allow('', null).optional(),
      claveInsumo: Joi.string().trim().allow('', null).optional()
    })
  ).min(1).required().messages({
    'array.min': 'Debe agregar al menos un medicamento a la receta',
    'any.required': 'La lista de medicamentos es obligatoria'
  })
}).unknown(true);

module.exports = recetaSchema;
module.exports.recetaSchema = recetaSchema;
