// 📁 backend/validators/usuarioValidator.js
const Joi = require('joi');

const usuarioSchema = Joi.object({
  nombre: Joi.string().min(2).max(50).required(),
  apellido: Joi.string().allow('', null).optional(),
  nickname: Joi.string().min(2).max(50).required(),
  password: Joi.string().min(6).required(),
  repetirPassword: Joi.string().optional(),
  email: Joi.string().email().required(),
  rol: Joi.string().valid('superadmin', 'admin', 'medico', 'contador', 'cliente', 'paciente').default('cliente'),
  tenantId: Joi.string().allow('', null).optional(),
  referenciaId: Joi.string().allow('', null).optional(),
  telefono: Joi.alternatives().try(Joi.string(), Joi.number()).allow('', null).optional(),
  activo: Joi.boolean().default(true)
});

module.exports = usuarioSchema;