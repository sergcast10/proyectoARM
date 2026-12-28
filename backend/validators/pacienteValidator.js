const joi = require('joi');

const pacienteSchema = joi.object({
  clienteId: joi.custom((value, helpers) => {
    if (!value) return value;
    if (typeof value === 'object') {
      const extracted = value._id || value.value || value.id;
      if (extracted && /^[0-9a-fA-F]{24}$/.test(String(extracted))) return String(extracted);
    }
    if (typeof value === 'string' && (/^[0-9a-fA-F]{24}$/.test(value) || value === '')) return value;
    return helpers.error('string.length');
  }).allow('', null).optional().messages({
    'string.base': 'El ID del cliente debe ser una cadena',
    'string.length': 'El ID del cliente debe tener 24 caracteres'
  }),
  nombre: joi.string().required().messages({ 'any.required': 'Nombre es obligatorio' }),
  apellidoPaterno: joi.string().required().messages({ 'any.required': 'Apellido Paterno es obligatorio' }),
  apellidoMaterno: joi.string().allow('', null).optional(),
  curp: joi.string().allow('', null).optional(),
  genero: joi.string().valid('Masculino', 'Femenino', 'Otro').required().messages({
    'any.only': 'Selecciona un género válido',
    'any.required': 'Género es obligatorio'
  }),
  fechaNacimiento: joi.date().less('now').required().messages({
    'date.base': 'La fecha de nacimiento debe ser válida',
    'date.less': 'La fecha de nacimiento no puede ser futura',
    'any.required': 'Fecha de nacimiento es obligatoria'
  }),
  telefono: joi.alternatives().try(joi.string(), joi.number()).allow('', null).optional(),
  direccion: joi.string().allow('', null).optional(),
  entidadFederativa: joi.string().allow('', null).optional(),
  municipio: joi.string().allow('', null).optional(),
  email: joi.string().email().allow('', null).optional().messages({ 'string.email': 'Correo inválido' }),
  padreTutor: joi.string().allow('', null).optional(),
  tipoSangre: joi.string().allow('', null).optional(),
  alergias: joi.string().allow('', null).optional(),
  avisosMedicos: joi.string().allow('', null).optional(),
  comentarios: joi.string().allow('', null).optional(),
  ofertas: joi.boolean().default(false),
  activo: joi.boolean().default(true)
}).options({ stripUnknown: true });

module.exports = pacienteSchema;